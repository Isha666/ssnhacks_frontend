/** Static ink-and-watercolor sketches. No images, filters or extra canvas. */
export function TreasureMapArtwork() {
  return <div className="map-artwork" aria-hidden="true">
    <svg className="map-sketch map-ship" viewBox="0 0 240 180">
      <g className="sketch-sea"><path d="M6 156q18-9 36 0t36 0t36 0t36 0t36 0t36 0M20 168q18-9 36 0t36 0t36 0t36 0t36 0" /><path d="M14 147q35-16 81-3t132-1" /></g>
      <path d="M26 123Q116 148 217 116L191 150Q119 174 45 148Z" fill="#a66c3d" />
      <path d="M35 135q81 29 165-5M44 144q75 25 151-4" fill="none" />
      <path d="M27 123L15 106 46 116M215 117l16-19-6 30" fill="#7c4e32" />
      <path d="M66 30v110M123 8v139M180 35v102" fill="none" strokeWidth="3" />
      <path d="M65 44Q43 65 38 91Q53 88 78 99Q67 72 79 44Z" fill="#c3d7bf" />
      <path d="M66 52Q55 66 52 90M66 62q-5 19 1 33" fill="none" stroke="#4c8174" strokeWidth="5" />
      <path d="M121 24Q85 50 83 80Q107 73 144 84Q124 52 145 24Z" fill="#f4e2bc" />
      <path d="M123 34Q103 52 99 77M123 51q-10 16-10 26" fill="none" stroke="#a95544" strokeWidth="8" />
      <path d="M123 88Q92 96 88 124Q117 119 153 130Q134 107 145 88Z" fill="#b5c5d1" />
      <path d="M122 91q-14 15-14 32M136 91q-9 14-6 34" fill="none" stroke="#6b7f9e" strokeWidth="6" />
      <path d="M179 48Q158 67 154 103Q178 97 201 110Q183 77 199 48Z" fill="#ddc9e0" />
      <path d="M181 53q-13 22-12 48M191 55q-8 27-4 49" fill="none" stroke="#937da5" strokeWidth="6" />
      <path d="M123 9q23-13 43 0v23q-21-15-43-1Z" fill="#343c32" />
      <path d="M140 12q8-5 10 3q2 6-4 8l-5-1q-6-4-1-10Z" fill="#f5e9cb" strokeWidth=".7" />
      <circle cx="142" cy="16" r="1" fill="#343c32" /><circle cx="147" cy="16" r="1" fill="#343c32" />
      <path d="m137 25 17 5m-17 0 17-5" stroke="#f5e9cb" />
      <path d="M67 29q10-8 19-1l-19 7M181 35q11-8 19-1l-19 8" fill="#ad4c3f" />
      <path d="M67 34 29 120M122 12 34 128M122 13l93 109M181 42l28 81" fill="none" strokeWidth=".8" />
      {[68, 94, 120, 146, 172].map((x, i) => <g key={x}><circle cx={x} cy={144 + (i === 2 ? 5 : 2)} r="4" fill="#3b483d" /><circle cx={x} cy={144 + (i === 2 ? 5 : 2)} r="5.5" fill="none" stroke="#d8b46e" /></g>)}
    </svg>
    <svg className="map-sketch map-island-large" viewBox="0 0 220 175">
      <path d="M15 132q-3-24 31-30l137-9q40 7 29 37q-25 37-98 34Q31 163 15 132Z" fill="#a8c1b0" />
      <path d="M27 127q1-16 29-19l113-8q31 7 29 25q-24 26-82 23Q52 149 27 127Z" fill="#ead498" />
      <path d="m57 117 38-75 25 34 20-54 45 96Z" fill="#ad9c78" />
      <path d="m95 42 8 22-8-4-8 17M140 22l8 26-9-6-10 24" fill="#e9dbbb" />
      <path d="M95 66 75 114m68-64 22 65M113 90l10 29m-31-14-6 14m63-25 9 26" fill="none" />
      <path d="M40 126q12-42 4-68m138 69q-7-37 3-59" fill="none" stroke="#81613b" strokeWidth="4" />
      <path d="M44 60Q15 37 6 59q21-2 38 1Q32 28 21 31q13 8 23 29Q56 26 73 36q-17 8-29 24Q80 37 85 61q-21-7-41-1Q63 56 67 83q-15-18-23-23Z" fill="#789361" />
      <path d="M185 68q-24-27-36-9q22-1 36 9q-8-30 5-37q0 19-5 37q23-25 35-8q-18 0-35 8q21 0 24 20q-15-13-24-20Z" fill="#819c6a" />
      <path d="M4 138q10 8 21 2M29 158q19 7 35 1m101-4q19-4 24-12M66 165l14 2m106-44 15 1" fill="none" className="sketch-sea" />
    </svg>
    <svg className="map-sketch map-island-small" viewBox="0 0 160 130">
      <path d="M11 88q4-21 30-24l73-4q35 7 33 31q-18 25-69 23Q26 117 11 88Z" fill="#aec3b0" />
      <path d="M24 86q7-17 29-13l51-5q22 3 28 19q-17 19-56 15q-37 1-52-16Z" fill="#e3c98e" />
      <path d="M67 90q8-32-4-57" fill="none" stroke="#7f5a35" strokeWidth="5" />
      <path d="M63 36Q37 16 18 35q25-4 45 1Q44 6 38 11q8 11 25 25Q71 4 92 13q-15 7-29 23Q98 13 117 35q-31-6-54 1Q89 38 87 61q-10-16-24-25Z" fill="#6c8b5b" />
      <path d="m98 84 12-17 12 15-8 7Z" fill="#a28b67" /><path d="M14 113q22 9 40 3m55 0 24-8M16 64q12-9 23-6" fill="none" className="sketch-sea" />
      <path d="M126 45q8-8 14 0m-97 8q7-8 14-1" fill="none" />
    </svg>
    <svg className="map-sketch map-chest" viewBox="0 0 180 140">
      <ellipse cx="91" cy="123" rx="82" ry="11" fill="#987139" fillOpacity=".16" stroke="none" />
      <path d="M38 53 139 36 151 101 51 122Z" fill="#b98543" />
      <path d="m139 36 26 19-4 65-10-19Z" fill="#805736" />
      <path d="M38 53Q24 22 41 10L141 4q25 8 24 51l-26-19Z" fill="#9c663b" />
      <path d="M42 40Q37 16 46 16l88-5q13 5 16 26l-11-1Z" fill="#e2c378" />
      <path d="m49 66 7 43m12-48 7 43m44-52 9 42M45 82l97-20m-91 38 94-20" fill="none" stroke="#8a5e35" />
      <path d="m52 51 11 69 11-3-11-69m51-8 11 68 11-3-12-68" fill="#d5b366" />
      <path d="m79 57 19-4 4 27-19 4Z" fill="#e4c77d" /><path d="m89 62 3 12" stroke="#59462a" strokeWidth="3" />
      <g fill="#ecc66a"><ellipse cx="48" cy="53" rx="9" ry="4" /><ellipse cx="65" cy="48" rx="9" ry="4" /><ellipse cx="92" cy="44" rx="10" ry="4" /><ellipse cx="117" cy="39" rx="10" ry="5" /><ellipse cx="130" cy="46" rx="8" ry="4" /><ellipse cx="105" cy="51" rx="9" ry="4" /></g>
      <path d="m75 39 8-14 12 7-5 16Z" fill="#77a78d" /><path d="m103 33 7-12 11 5-5 15Z" fill="#a28ab7" />
      <g fill="#e7bc62"><ellipse cx="25" cy="119" rx="15" ry="6" /><ellipse cx="23" cy="113" rx="15" ry="6" /><ellipse cx="158" cy="128" rx="11" ry="5" /><ellipse cx="153" cy="119" rx="11" ry="5" /></g>
    </svg>
    <svg className="map-sketch map-coins" viewBox="0 0 150 90">
      <g fill="#d6a94f"><ellipse cx="48" cy="65" rx="24" ry="10" /><ellipse cx="48" cy="59" rx="24" ry="10" /><ellipse cx="48" cy="53" rx="24" ry="10" /><ellipse cx="100" cy="72" rx="23" ry="9" /></g>
      <g fill="#e9c56b"><ellipse cx="48" cy="47" rx="24" ry="10" /><ellipse cx="100" cy="66" rx="23" ry="9" /><circle cx="91" cy="36" r="25" /></g>
      <circle cx="91" cy="36" r="20" fill="none" stroke="#a87a38" />
      <path d="m91 20 4 11 12 1-9 7 3 12-10-7-10 7 3-12-9-7 12-1Z" fill="#b78b3d" />
      <path d="m35 46 26 1m28 18 23 1" fill="none" stroke="#b78b3d" />
    </svg>
    <svg className="map-sketch map-ocean-marks" viewBox="0 0 1000 720" preserveAspectRatio="none">
      <g fill="none" className="sketch-sea">
        <path d="M230 155q10-7 20 0t20 0M77 369q10-7 20 0t20 0M728 434q10-7 20 0t20 0M609 630q10-7 20 0t20 0M505 220q10-7 20 0t20 0M396 629q10-7 20 0t20 0" />
        <path d="M75 339q10-7 20 0m646 80q10-7 20 0m-144 230q10-7 20 0" />
      </g>
      <path d="M277 165q7-8 14 0q7-8 14 0M628 168q7-8 14 0q7-8 14 0M120 519q7-8 14 0q7-8 14 0" fill="none" />
    </svg>
  </div>;
}
