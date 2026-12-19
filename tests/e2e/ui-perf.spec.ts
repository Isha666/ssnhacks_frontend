import { appendFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const SECTION_IDS = [
  'hero',
  'about',
  'brochure',
  'prizes',
  'tracks',
  'timeline',
  'register',
  'submit',
  'faq',
  'contact',
];

const IS_CI = Boolean(process.env.CI);

const PERF_BUDGETS = {
  domContentLoadedMs: 3000,
  loadEventMs: 5000,
  initialMaxLongTaskMs: IS_CI ? 5500 : 1200,
  cls: 0.15,
  rafSamplesMin: IS_CI ? 8 : 10,
  rafMedianMs: IS_CI ? 380 : 65,
  initialSameOriginTransferKb: 1200,
};

function attachErrorCollectors(page: Page) {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const sameOriginFailures: string[] = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const text = msg.text();
      if (!text.includes('fonts.googleapis.com') && !text.includes('fonts.gstatic.com')) {
        consoleErrors.push(text);
      }
    }
  });

  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });

  page.on('response', (res) => {
    const url = res.url();
    if ((url.startsWith('http://127.0.0.1') || url.startsWith('http://localhost')) && res.status() >= 400) {
      sameOriginFailures.push(`${res.status()} ${url}`);
    }
  });

  page.on('requestfailed', (req) => {
    const url = req.url();
    const errText = req.failure()?.errorText || 'unknown';
    // Closing the brochure modal cancels the in-flight PDF iframe fetch cleanly.
    if (url.endsWith('.pdf') && errText === 'net::ERR_ABORTED') return;
    if (url.startsWith('http://127.0.0.1') || url.startsWith('http://localhost')) {
      sameOriginFailures.push(`FAILED ${url}: ${errText}`);
    }
  });

  return {
    assertClean: () => {
      expect(consoleErrors, `Console errors: ${consoleErrors.join('; ')}`).toEqual([]);
      expect(pageErrors, `Uncaught page errors: ${pageErrors.join('; ')}`).toEqual([]);
      expect(sameOriginFailures, `Failed requests: ${sameOriginFailures.join('; ')}`).toEqual([]);
    },
  };
}

async function installPerfObservers(page: Page) {
  await page.addInitScript(() => {
    const state = {
      cls: 0,
      longTasks: [] as number[],
    };
    (window as unknown as { __ciPerf: typeof state }).__ciPerf = state;

    if ('PerformanceObserver' in window) {
      try {
        const clsObs = new PerformanceObserver((list) => {
          for (const entry of list.getEntries() as Array<PerformanceEntry & { hadRecentInput?: boolean; value?: number }>) {
            if (!entry.hadRecentInput && typeof entry.value === 'number') {
              state.cls += entry.value;
            }
          }
        });
        clsObs.observe({ type: 'layout-shift', buffered: true });
      } catch {
        // Ignore unsupported entry types
      }

      try {
        const ltObs = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            state.longTasks.push(entry.duration);
          }
        });
        ltObs.observe({ type: 'longtask', buffered: true });
      } catch {
        // Ignore unsupported entry types
      }
    }
  });
}

test.describe('UI, Accessibility & Performance Gates', () => {
  test('desktop load, section rendering, and runtime performance thresholds', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await installPerfObservers(page);
    const errors = attachErrorCollectors(page);

    const requestedUrls: string[] = [];
    page.on('request', (req) => requestedUrls.push(req.url()));

    await page.goto('/', { waitUntil: 'load' });
    await expect(page.locator('#hero h1')).toBeVisible();
    await page.waitForTimeout(800);

    // Ensure heavy brochure PDF is never eagerly fetched on initial page load
    expect(requestedUrls.some((url) => url.endsWith('.pdf'))).toBe(false);

    // Ensure every section exists and initial navbar renders cleanly
    await expect(page.locator('header nav[aria-label="Primary"]')).toBeVisible();
    for (const id of SECTION_IDS) {
      await expect(page.locator(`section#${id}`)).toBeAttached();
    }

    const initialMetrics = await page.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
      const origin = window.location.origin;
      const sameOriginResources = (performance.getEntriesByType('resource') as PerformanceResourceTiming[]).filter(
        (entry) => entry.name.startsWith(origin),
      );
      const totalTransferBytes = sameOriginResources.reduce(
        (sum, entry) => sum + (entry.transferSize || entry.encodedBodySize || 0),
        nav?.transferSize || 0,
      );
      const perf = (window as unknown as { __ciPerf?: { cls: number; longTasks: number[] } }).__ciPerf || {
        cls: 0,
        longTasks: [],
      };
      return {
        domContentLoadedMs: nav ? Math.round(nav.domContentLoadedEventEnd) : 0,
        loadEventMs: nav ? Math.round(nav.loadEventEnd) : 0,
        initialTransferKb: Number((totalTransferBytes / 1024).toFixed(1)),
        initialMaxLongTaskMs: perf.longTasks.length ? Math.round(Math.max(...perf.longTasks)) : 0,
      };
    });

    // Scroll through Hero -> About -> Brochure while measuring live compositor frame pacing
    const scrollMetrics = await page.evaluate(async () => {
      const timestamps: number[] = [];
      let active = true;

      const tick = (now: number) => {
        timestamps.push(now);
        if (active) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);

      for (let y = 0; y <= 1800; y += 300) {
        window.scrollTo({ top: y, behavior: 'instant' });
        await new Promise((r) => setTimeout(r, 120));
      }
      await new Promise((r) => setTimeout(r, 180));
      active = false;

      const deltas: number[] = [];
      for (let i = 1; i < timestamps.length; i++) {
        deltas.push(timestamps[i] - timestamps[i - 1]);
      }
      const sorted = deltas.sort((a, b) => a - b);
      const p = (ratio: number) =>
        sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * ratio))] : 0;

      const perf = (window as unknown as { __ciPerf?: { cls: number; longTasks: number[] } }).__ciPerf || {
        cls: 0,
        longTasks: [],
      };
      return {
        cls: Number(perf.cls.toFixed(4)),
        rafSamples: sorted.length,
        rafMedianMs: Number(p(0.5).toFixed(1)),
        rafP95Ms: Number(p(0.95).toFixed(1)),
        horizontalOverflowPx: Math.max(
          0,
          document.documentElement.scrollWidth - window.innerWidth,
        ),
      };
    });

    const summaryRows = [
      ['DOMContentLoaded', `${initialMetrics.domContentLoadedMs} ms`, `<= ${PERF_BUDGETS.domContentLoadedMs} ms`],
      ['Load Event', `${initialMetrics.loadEventMs} ms`, `<= ${PERF_BUDGETS.loadEventMs} ms`],
      ['Initial Max Long Task', `${initialMetrics.initialMaxLongTaskMs} ms`, `<= ${PERF_BUDGETS.initialMaxLongTaskMs} ms`],
      ['Initial Transfer (same-origin)', `${initialMetrics.initialTransferKb} kB`, `<= ${PERF_BUDGETS.initialSameOriginTransferKb} kB`],
      ['CLS', `${scrollMetrics.cls}`, `<= ${PERF_BUDGETS.cls}`],
      ['Scroll rAF Samples', `${scrollMetrics.rafSamples}`, `>= ${PERF_BUDGETS.rafSamplesMin}`],
      ['Scroll rAF p50', `${scrollMetrics.rafMedianMs} ms`, `<= ${PERF_BUDGETS.rafMedianMs} ms`],
      ['Scroll rAF p95 (telemetry)', `${scrollMetrics.rafP95Ms} ms`, 'info'],
      ['Desktop Overflow', `${scrollMetrics.horizontalOverflowPx} px`, '0 px'],
    ];

    console.log('Desktop Runtime Performance Metrics:');
    for (const [label, actual, limit] of summaryRows) {
      console.log(`  • ${label.padEnd(32)} ${actual.padStart(10)}  (${limit})`);
    }

    if (process.env.GITHUB_STEP_SUMMARY) {
      const md = [
        '### Runtime UI & Performance Metrics (1440x900)',
        '',
        '| Metric | Actual | Threshold |',
        '| --- | ---: | ---: |',
        ...summaryRows.map(([label, actual, limit]) => `| ${label} | ${actual} | ${limit} |`),
        '',
      ].join('\n');
      appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${md}\n`, 'utf8');
    }

    expect(initialMetrics.domContentLoadedMs).toBeLessThanOrEqual(PERF_BUDGETS.domContentLoadedMs);
    expect(initialMetrics.loadEventMs).toBeLessThanOrEqual(PERF_BUDGETS.loadEventMs);
    expect(initialMetrics.initialMaxLongTaskMs).toBeLessThanOrEqual(
      PERF_BUDGETS.initialMaxLongTaskMs,
    );
    expect(initialMetrics.initialTransferKb).toBeLessThanOrEqual(
      PERF_BUDGETS.initialSameOriginTransferKb,
    );
    expect(scrollMetrics.cls).toBeLessThanOrEqual(PERF_BUDGETS.cls);
    expect(scrollMetrics.rafSamples).toBeGreaterThanOrEqual(PERF_BUDGETS.rafSamplesMin);
    expect(scrollMetrics.rafMedianMs).toBeLessThanOrEqual(PERF_BUDGETS.rafMedianMs);
    expect(scrollMetrics.horizontalOverflowPx).toBe(0);

    errors.assertClean();
  });

  test('interactive UI controls update DOM state cleanly', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const errors = attachErrorCollectors(page);

    await page.goto('/', { waitUntil: 'load' });

    // Prizes tab switching
    const prizeTabs = page.locator('#prizes [role="tablist"] [role="tab"]');
    const tabCount = await prizeTabs.count();
    expect(tabCount).toBeGreaterThanOrEqual(2);
    await prizeTabs.nth(1).scrollIntoViewIfNeeded();
    await prizeTabs.nth(1).click();
    await expect(prizeTabs.nth(1)).toHaveAttribute('aria-selected', 'true');

    // Track card selection
    const trackCard = page.locator('#tracks [aria-pressed]').nth(1);
    await trackCard.scrollIntoViewIfNeeded();
    await trackCard.click();
    await expect(trackCard).toHaveAttribute('aria-pressed', 'true');

    // Timeline milestone stepper
    const nextMilestoneBtn = page.locator('#timeline button', { hasText: 'Turn the rollers' });
    await nextMilestoneBtn.scrollIntoViewIfNeeded();
    const beforeDetail = await page.locator('#milestone-details').innerText();
    await nextMilestoneBtn.click();
    await expect(page.locator('#milestone-details')).not.toHaveText(beforeDetail);

    // FAQ accordion toggle
    const firstFaqBtn = page.locator('#faq button[aria-expanded]').first();
    await firstFaqBtn.scrollIntoViewIfNeeded();
    const initialExpanded = await firstFaqBtn.getAttribute('aria-expanded');
    await firstFaqBtn.click();
    await expect(firstFaqBtn).toHaveAttribute(
      'aria-expanded',
      initialExpanded === 'true' ? 'false' : 'true',
    );

    // Brochure modal open & close
    const brochureTrigger = page.locator('#brochure button', { hasText: 'View Brochure' }).first();
    await brochureTrigger.click();
    const dialog = page.locator('[aria-modal="true"]');
    await expect(dialog).toBeVisible();
    await dialog.locator('button').first().click();
    await expect(dialog).toBeHidden();

    errors.assertClean();
  });

  test('responsive layout has zero horizontal overflow on tablet and phone', async ({ page }) => {
    const viewports = [
      { name: 'tablet', width: 768, height: 1024 },
      { name: 'phone', width: 390, height: 844 },
    ];

    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const errors = attachErrorCollectors(page);
      await page.goto('/', { waitUntil: 'load' });
      await expect(page.locator('#hero h1')).toBeVisible();

      for (const id of ['hero', 'about', 'prizes', 'tracks', 'timeline', 'faq', 'contact']) {
        await page.evaluate((elId) => {
          document.getElementById(elId)?.scrollIntoView({ behavior: 'instant' });
        }, id);
        await page.waitForTimeout(120);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(overflow, `${vp.name} horizontal overflow in #${id}`).toBeLessThanOrEqual(0);
      }

      if (vp.name === 'phone') {
        const menuToggle = page.locator('button[aria-label="Toggle navigation menu"]');
        await page.evaluate(() => window.scrollTo(0, 0));
        await expect(menuToggle).toBeVisible();
        await menuToggle.click();
        await expect(menuToggle).toHaveAttribute('aria-expanded', 'true');
        await expect(page.locator('nav[aria-label="Mobile navigation"]')).toBeVisible();
        await menuToggle.click();
      }

      errors.assertClean();
    }
  });

  test('reduced motion and axe WCAG accessibility check', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const errors = attachErrorCollectors(page);

    await page.goto('/', { waitUntil: 'load' });
    await expect(page.locator('#hero h1')).toBeVisible();

    const axeResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    const blocking = axeResults.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious',
    );
    if (blocking.length > 0) {
      console.error(
        'Axe critical/serious violations:\n' +
          blocking
            .map(
              (v) =>
                `- [${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} nodes, e.g. ${v.nodes[0]?.target.join(' ')})`,
            )
            .join('\n'),
      );
    }
    expect(blocking, `Found ${blocking.length} critical/serious a11y violations`).toEqual([]);

    errors.assertClean();
  });
});
