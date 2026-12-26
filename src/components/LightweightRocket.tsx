/** Original CSS/SVG rocket, retained for constrained devices. */
export function LightweightRocket() {
  return (<svg
                className="rocket-launch-svg"
                viewBox="0 0 460 540"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-label="SSN HACKS rocket on its launch pad"
              >
                <defs>
                  <linearGradient id="hullSilverLeft" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="48%" stopColor="#dad2ff" />
                    <stop offset="100%" stopColor="#8f78cc" />
                  </linearGradient>
                  <linearGradient id="hullSilverRight" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#d4c6ff" />
                    <stop offset="55%" stopColor="#6f53b5" />
                    <stop offset="100%" stopColor="#2a1a52" />
                  </linearGradient>
                  <linearGradient id="hullCoreChamber" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#5b3ea8" />
                    <stop offset="50%" stopColor="#23144a" />
                    <stop offset="100%" stopColor="#462887" />
                  </linearGradient>
                  <linearGradient id="noseCap" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="65%" stopColor="#cdbaff" />
                    <stop offset="100%" stopColor="#6a4bb8" />
                  </linearGradient>
                  <linearGradient id="finLeft" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#ede4ff" />
                    <stop offset="100%" stopColor="#7559ba" />
                  </linearGradient>
                  <linearGradient id="finRight" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#9c80eb" />
                    <stop offset="100%" stopColor="#2e1c59" />
                  </linearGradient>
                  <linearGradient id="plumeCore" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="30%" stopColor="#cce8ff" />
                    <stop offset="72%" stopColor="#b088ff" stopOpacity="0.88" />
                    <stop offset="100%" stopColor="#8d68ff" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="plumeBeam" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#98d8ff" stopOpacity="0.92" />
                    <stop offset="65%" stopColor="#b898ff" stopOpacity="0.52" />
                    <stop offset="100%" stopColor="#8c68ff" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="padDeckTop" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#432a7d" />
                    <stop offset="50%" stopColor="#7353bd" />
                    <stop offset="100%" stopColor="#352063" />
                  </linearGradient>
                  <linearGradient id="padRimMetallic" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#2b194d" />
                    <stop offset="28%" stopColor="#dcd0ff" />
                    <stop offset="55%" stopColor="#9072d9" />
                    <stop offset="82%" stopColor="#e8dcff" />
                    <stop offset="100%" stopColor="#241442" />
                  </linearGradient>
                </defs>

                {/* Launchpad Pedestal */}
                <g className="rocket-launchpad-base">
                  <ellipse cx="230" cy="462" rx="166" ry="32" stroke="#a68dff" strokeOpacity="0.28" strokeWidth="1.2" />
                  <ellipse cx="230" cy="462" rx="134" ry="24" stroke="#c3e7ff" strokeOpacity="0.4" strokeWidth="1.4" strokeDasharray="18 8 6 8" />

                  <path
                    d="M 104 454 L 114 434 L 346 434 L 356 454 C 356 474 300 486 230 486 C 160 486 104 474 104 454 Z"
                    fill="url(#padRimMetallic)"
                    stroke="#cbb7ff"
                    strokeOpacity="0.55"
                    strokeWidth="1.3"
                  />

                  <ellipse
                    cx="230"
                    cy="434"
                    rx="116"
                    ry="23"
                    fill="url(#padDeckTop)"
                    stroke="#ede4ff"
                    strokeOpacity="0.65"
                    strokeWidth="1.4"
                  />
                  <ellipse
                    cx="230"
                    cy="434"
                    rx="82"
                    ry="15"
                    fill="#1d103c"
                    stroke="#c2abff"
                    strokeOpacity="0.72"
                    strokeWidth="1.4"
                  />
                  <ellipse
                    cx="230"
                    cy="434"
                    rx="46"
                    ry="9"
                    fill="#88cfff"
                    fillOpacity="0.28"
                    stroke="#e7f5ff"
                    strokeWidth="1.5"
                  />

                  <rect x="196" y="467" width="68" height="4" rx="2" fill="#a2e6ff" />
                  <rect x="150" y="462" width="24" height="3.5" rx="1.75" fill="#d3bdff" />
                  <rect x="286" y="462" width="24" height="3.5" rx="1.75" fill="#d3bdff" />

                  <g className="launchpad-circuit-traces">
                    <path d="M 164 434 L 164 388 L 182 370" />
                    <path d="M 192 430 L 192 362" />
                    <path d="M 268 430 L 268 362" />
                    <path d="M 296 434 L 296 388 L 278 370" />
                    <circle cx="182" cy="368" r="3" fill="#c7e8ff" />
                    <circle cx="192" cy="358" r="3" fill="#e5d7ff" />
                    <circle cx="268" cy="358" r="3" fill="#e5d7ff" />
                    <circle cx="278" cy="368" r="3" fill="#c7e8ff" />
                  </g>
                </g>

                {/* Rocket Vessel + Ignition Plume Group That Blasts Off Upward Upon Scroll Exit */}
                <g className="rocket-vessel-launch">
                  <g className="rocket-thruster-plume">
                    <polygon points="205,314 255,314 274,434 186,434" fill="url(#plumeBeam)" />
                    <polygon points="218,314 242,314 247,432 213,432" fill="url(#plumeCore)" />
                    <rect x="227" y="314" width="6" height="118" fill="#ffffff" fillOpacity="0.88" />
                  </g>

                  <g className="rocket-vessel-float">
                  <polygon
                    points="182,216 140,282 152,306 184,266"
                    fill="url(#finLeft)"
                    stroke="#f3edff"
                    strokeOpacity="0.85"
                    strokeWidth="1.2"
                  />
                  <polygon
                    points="278,216 320,282 308,306 276,266"
                    fill="url(#finRight)"
                    stroke="#cbb5ff"
                    strokeOpacity="0.7"
                    strokeWidth="1.2"
                  />
                  <polygon
                    points="230,240 218,304 242,304"
                    fill="#9b7cf0"
                    stroke="#f2ebff"
                    strokeOpacity="0.75"
                    strokeWidth="1.1"
                  />

                  <polygon
                    points="198,288 262,288 256,304 204,304"
                    fill="#321f5e"
                    stroke="#dccdff"
                    strokeOpacity="0.78"
                    strokeWidth="1.2"
                  />
                  <polygon
                    points="204,304 256,304 264,316 196,316"
                    fill="#a88ef5"
                    stroke="#ffffff"
                    strokeOpacity="0.82"
                    strokeWidth="1.2"
                  />

                  <polygon
                    points="230,52 178,128 176,256 202,290 230,290"
                    fill="url(#hullSilverLeft)"
                    stroke="#ffffff"
                    strokeOpacity="0.82"
                    strokeWidth="1.2"
                  />
                  <polygon
                    points="230,52 282,128 284,256 258,290 230,290"
                    fill="url(#hullSilverRight)"
                    stroke="#cdb9ff"
                    strokeOpacity="0.72"
                    strokeWidth="1.2"
                  />

                  <polygon
                    points="230,26 192,102 230,118"
                    fill="url(#noseCap)"
                    stroke="#ffffff"
                    strokeOpacity="0.92"
                    strokeWidth="1.3"
                  />
                  <polygon
                    points="230,26 268,102 230,118"
                    fill="#8766db"
                    stroke="#dfd2ff"
                    strokeOpacity="0.82"
                    strokeWidth="1.3"
                  />

                  <polygon
                    points="230,126 262,150 262,212 230,234 198,212 198,150"
                    fill="url(#hullCoreChamber)"
                    stroke="#e7dcff"
                    strokeWidth="1.8"
                  />
                  <polygon
                    points="230,136 254,155 254,207 230,224 206,207 206,155"
                    fill="none"
                    stroke="#9ee2ff"
                    strokeOpacity="0.58"
                    strokeWidth="1.1"
                  />

                  <path
                    d="M 222 169 L 212 180 L 222 191 M 238 169 L 248 180 L 238 191 M 233 165 L 227 195"
                    stroke="#ffffff"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  <line x1="202" y1="248" x2="220" y2="248" stroke="#c3e7ff" strokeWidth="2" />
                  <line x1="240" y1="248" x2="258" y2="248" stroke="#e4d6ff" strokeWidth="2" />
                  <line x1="230" y1="26" x2="230" y2="126" stroke="#ffffff" strokeOpacity="0.72" strokeWidth="1.1" />
                  </g>
                </g>
              </svg>);
}
