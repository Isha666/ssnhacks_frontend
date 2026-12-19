import { describe, expect, it } from 'vitest';
import { createPageMesh, createSectionMap, projectHead } from '../src/scene/beamPath';

const anchors = [450, 1320, 2460, 3190, 4780, 5650, 7290, 8060, 9430, 10300];
describe('continuous desktop beam route', () => {
  it('passes every section center exactly without reversing on unequal sections', () => {
    for (const points of [anchors, [10, 11, 10000, 10001, 10002, 30000]]) {
      const map = createSectionMap(points, 900);
      points.forEach((point, index) => expect(map(point)).toBeCloseTo(index + .5, 9));
      for (let i = 0; i < points.length - 1; i++) {
        let previous = map(points[i]);
        for (let sample = 1; sample <= 1000; sample++) {
          const next = map(points[i] + (points[i + 1] - points[i]) * sample / 1000);
          expect(next).toBeGreaterThan(previous);
          previous = next;
        }
      }
    }
  });
  it('matches direction and curvature on both sides of each join', () => {
    const map = createSectionMap(anchors, 900);
    const h = .1;
    for (const center of anchors) {
      const left = (map(center) - map(center - h)) / h;
      const right = (map(center + h) - map(center)) / h;
      expect(Math.abs(left - right)).toBeLessThan(1e-9);
      const curvatureLeft = (map(center) - 2 * map(center - h) + map(center - 2 * h)) / h ** 2;
      const curvatureRight = (map(center + 2 * h) - 2 * map(center + h) + map(center)) / h ** 2;
      expect(Math.abs(curvatureLeft - curvatureRight)).toBeLessThan(1e-8);
    }
  });
  it('regresses the previous curvature discontinuity', () => {
    const before = createSectionMap(anchors, 900, false);
    const after = createSectionMap(anchors, 900);
    const x = anchors[3], h = .1;
    const jump = (map: (pixel: number) => number) => Math.abs(
      (map(x) - 2 * map(x - h) + map(x - 2 * h)) / h ** 2
      - (map(x + 2 * h) - 2 * map(x + h) + map(x)) / h ** 2);
    expect(jump(before)).toBeGreaterThan(1e-7);
    expect(jump(after)).toBeLessThan(1e-8);
  });
  it('keeps the same page geometry across slow, fast and reverse scroll offsets', () => {
    const map = createSectionMap(anchors, 900);
    const mesh = createPageMesh(map, 12000);
    for (const doc of [1.5, 2.5, 3.72, 4.5, 5.5, 7.72, 9.5]) {
      const original = projectHead(mesh.vertices, mesh.rows, doc, 0, 900, true).y;
      for (const scroll of [0, 16, 500, 7000, 1500, 300]) {
        expect(projectHead(mesh.vertices, mesh.rows, doc, scroll, 900, true).y + scroll).toBeCloseTo(original, 9);
      }
    }
  });
});
