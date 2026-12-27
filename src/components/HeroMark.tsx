const glyphs = {
  S: 'M100 0H16L0 16V38L12 50H74V59H0V80H84L100 64V42L88 30H26V21H88Z',
  N: 'M0 80V0H25L75 46V0H100V80H75L25 34V80Z',
  H: 'M0 0H25V29H74V0H99V80H74V51H25V80H0Z',
  A: 'M0 80L36 0H65L101 80H74L68 65H32L26 80ZM40 46H60L50 21Z',
  C: 'M100 0H19L0 19V63L17 80H100L86 58H26V22H86Z',
  K: 'M0 0H25V30H37L67 0H100L60 39L102 80H67L37 51H25V80H0Z',
};

export function HeroMark({ version }: { version: string }) {
  return (
    <h1 aria-label={`SSN HACKS ${version}`}>
      {(['SSN', 'HACKS'] as const).map((word, index) => (
        <span key={word} aria-hidden="true">
          <svg viewBox={`0 0 ${word.length * 108 - 8} 80`}>
            <defs>
              <linearGradient id={word} x2="0" y2="1">
                <stop stopColor="white" />
                <stop offset=".46" stopColor={index ? '#efeaff' : '#e3ffff'} />
                <stop offset=".49" stopColor={index ? '#b39de7' : '#77cbc9'} />
                <stop offset="1" stopColor={index ? '#e4d7ff' : '#bdfff1'} />
              </linearGradient>
            </defs>
            {[...word].map((letter, i) => (
              <path key={i} style={{ animationDelay: `${850 + (index * 3 + i) * 220}ms` }}
                transform={`translate(${108*i})`} fillRule="evenodd"
                fill={`url(#${word})`} d={glyphs[letter as keyof typeof glyphs]} />
            ))}
          </svg>
          {index === 1 && <sup>{version}</sup>}
        </span>
      ))}
    </h1>
  );
}
