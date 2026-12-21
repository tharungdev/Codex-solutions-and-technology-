export function SnowPlayCharacters() {
  return (
    <div
      className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
      aria-hidden="true"
    >
      {/* Subtle twinkling golden fairy-light & star glints over the Christmas tree */}
      <svg
        viewBox="0 0 360 300"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
      >
        <defs>
          <radialGradient id="codexStarGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#F5C451" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#F5C451" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="codexGroundWarmGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.28" />
            <stop offset="65%" stopColor="#BAE6FD" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#BAE6FD" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Soft warm halo around the tree star */}
        <circle
          cx="182"
          cy="28"
          r="26"
          fill="url(#codexStarGlow)"
          className="codex-tree-twinkle"
        />

        {/* Twinkling fairy lights scattered across tree branches */}
        {[
          { cx: 158, cy: 76, delay: '0.2s', r: 3.1 },
          { cx: 204, cy: 84, delay: '0.9s', r: 2.8 },
          { cx: 138, cy: 118, delay: '1.5s', r: 3.2 },
          { cx: 186, cy: 110, delay: '0.5s', r: 2.6 },
          { cx: 222, cy: 126, delay: '1.9s', r: 3.0 },
          { cx: 124, cy: 162, delay: '1.1s', r: 2.9 },
          { cx: 170, cy: 154, delay: '0.4s', r: 3.3 },
          { cx: 234, cy: 166, delay: '1.4s', r: 2.8 },
          { cx: 146, cy: 196, delay: '2.1s', r: 2.7 },
          { cx: 208, cy: 198, delay: '0.8s', r: 3.0 },
        ].map((light, idx) => (
          <g
            key={idx}
            className="codex-tree-twinkle"
            style={{ animationDelay: light.delay }}
          >
            <circle
              cx={light.cx}
              cy={light.cy}
              r={light.r * 2.2}
              fill="url(#codexStarGlow)"
            />
            <circle cx={light.cx} cy={light.cy} r={light.r * 0.75} fill="#FFFBEB" />
          </g>
        ))}

        {/* Warm reflection cast onto the snowy ground */}
        <ellipse cx="180" cy="248" rx="120" ry="18" fill="url(#codexGroundWarmGlow)" />
      </svg>

      {/* Deep sculpted snow bank + two animated characters playing in the snow */}
      <svg
        viewBox="0 0 360 156"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-x-0 bottom-0 h-[156px] w-full sm:h-[172px]"
      >
        <defs>
          <linearGradient id="codexSnowFar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E0F2FE" />
            <stop offset="55%" stopColor="#CBD5E1" />
            <stop offset="100%" stopColor="#94A3B8" />
          </linearGradient>
          <linearGradient id="codexSnowNear" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="48%" stopColor="#EFF6FF" />
            <stop offset="100%" stopColor="#BFDBFE" />
          </linearGradient>
          <linearGradient id="codexCoatBlue" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0EA5E9" />
            <stop offset="100%" stopColor="#0F4C81" />
          </linearGradient>
          <linearGradient id="codexCoatRed" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#EF4444" />
            <stop offset="100%" stopColor="#991B1B" />
          </linearGradient>
          <radialGradient id="codexSnowballGrad" cx="35%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="70%" stopColor="#E0F2FE" />
            <stop offset="100%" stopColor="#93C5FD" />
          </radialGradient>
        </defs>

        {/* Distant rolling snow drift behind characters */}
        <path
          d="M0 108 Q64 84 134 99 T268 95 Q322 86 360 104 L360 156 L0 156 Z"
          fill="url(#codexSnowFar)"
        />
        {/* Subtle warm golden glow from the tree illuminating center drift */}
        <ellipse cx="180" cy="108" rx="92" ry="12" fill="#FEF3C7" opacity="0.3" />

        {/* Small snowball mounds resting near each character */}
        <g>
          <ellipse cx="122" cy="118" rx="14" ry="5.5" fill="#DBEAFE" />
          <circle cx="116" cy="115" r="5" fill="#FFFFFF" />
          <circle cx="125" cy="114" r="4.5" fill="#F0F9FF" />
          <circle cx="120" cy="109" r="4.2" fill="#FFFFFF" />
        </g>
        <g>
          <ellipse cx="238" cy="118" rx="14" ry="5.5" fill="#DBEAFE" />
          <circle cx="234" cy="115" r="4.6" fill="#F8FAFC" />
          <circle cx="243" cy="114" r="5" fill="#FFFFFF" />
          <circle cx="238" cy="109" r="4.3" fill="#FFFFFF" />
        </g>

        {/* Ground contact shadows beneath both characters */}
        <ellipse
          cx="94"
          cy="126"
          rx="22"
          ry="6"
          fill="#1E3A5F"
          className="codex-snow-shadow"
        />
        <ellipse
          cx="266"
          cy="126"
          rx="22"
          ry="6"
          fill="#1E3A5F"
          className="codex-snow-shadow"
          style={{ animationDelay: '0.35s' }}
        />

        {/* CHARACTER 1 (LEFT) — Blue winter jacket, red knit beanie, tossing snowball */}
        <g transform="translate(94, 124)">
          <g className="codex-char-left">
            {/* Back leg & snow boot */}
            <rect x="-11" y="-17" width="8.5" height="14" rx="4" fill="#1E293B" />
            <path d="M-13 -4 Q-13 -8 -7 -8 L-1 -8 Q2 -8 2 -4 L2 1 Q2 3 -2 3 L-11 3 Q-14 3 -14 0 Z" fill="#0F172A" />
            {/* Front leg & snow boot */}
            <rect x="2" y="-17" width="8.5" height="14" rx="4" fill="#334155" />
            <path d="M1 -4 Q1 -8 7 -8 L13 -8 Q16 -8 16 -4 L16 1 Q16 3 12 3 L3 3 Q0 3 0 0 Z" fill="#0F172A" />

            {/* Back arm waving out for balance */}
            <g transform="translate(-14, -40) rotate(26)">
              <rect x="-5" y="0" width="9" height="20" rx="4.5" fill="#0369A1" />
              <circle cx="-0.5" cy="21" r="5" fill="#DC2626" />
              <circle cx="3.5" cy="19" r="2.2" fill="#EF4444" />
            </g>

            {/* Puffer jacket torso */}
            <rect x="-15.5" y="-44" width="31" height="30" rx="13" fill="url(#codexCoatBlue)" />
            {/* Jacket zipper & quilted bands */}
            <line x1="2" y1="-42" x2="2" y2="-16" stroke="#E0F2FE" strokeWidth="1.6" strokeOpacity="0.65" />
            <path d="M-14 -33 Q0 -30 14 -33" stroke="#0C4A6E" strokeWidth="1.2" fill="none" opacity="0.45" />
            <path d="M-14 -24 Q0 -21 14 -24" stroke="#0C4A6E" strokeWidth="1.2" fill="none" opacity="0.45" />
            {/* White fluffy hem trim */}
            <rect x="-15.5" y="-19" width="31" height="5" rx="2.5" fill="#F8FAFC" />

            {/* Fluttering cream scarf */}
            <g className="codex-scarf-flutter">
              <path d="M-6 -41 Q-22 -37 -29 -28 Q-24 -24 -19 -27 Q-12 -33 -3 -35 Z" fill="#FEF3C7" />
              <line x1="-22" y1="-30" x2="-19" y2="-27" stroke="#DC2626" strokeWidth="2.2" strokeLinecap="round" />
            </g>
            {/* Scarf collar */}
            <rect x="-12.5" y="-47" width="25" height="9" rx="4.5" fill="#FFFBEB" />
            <rect x="-11" y="-44" width="22" height="2" rx="1" fill="#F59E0B" opacity="0.45" />

            {/* Head */}
            <circle cx="0" cy="-60" r="14.5" fill="#FDE2C8" />
            {/* Rosy winter cheeks */}
            <ellipse cx="-6.5" cy="-56.5" rx="3" ry="1.8" fill="#FB7185" opacity="0.55" />
            <ellipse cx="8" cy="-56.5" rx="3" ry="1.8" fill="#FB7185" opacity="0.55" />
            {/* Cheerful eyes & smile */}
            <circle cx="-3.5" cy="-60.5" r="1.7" fill="#0F172A" />
            <circle cx="5.5" cy="-60.5" r="1.7" fill="#0F172A" />
            <circle cx="-2.9" cy="-61.2" r="0.6" fill="#FFFFFF" />
            <circle cx="6.1" cy="-61.2" r="0.6" fill="#FFFFFF" />
            <path d="M-2 -55 Q2 -51 6 -55" stroke="#9A3412" strokeWidth="1.7" strokeLinecap="round" fill="none" />

            {/* Crimson knit beanie + fluffy pom-pom */}
            <path d="M-15 -63 Q-14 -81 0 -82 Q14 -81 15 -63 Z" fill="#DC2626" />
            <path d="M-10 -67 Q-7 -76 0 -78" stroke="#FCA5A5" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.45" />
            <rect x="-16" y="-66" width="32" height="7" rx="3.5" fill="#F8FAFC" />
            <circle cx="0" cy="-84" r="5.2" fill="#FFFFFF" />

            {/* Throwing front arm holding snowball */}
            <g className="codex-arm-left" transform="translate(11, -39)">
              <rect x="-4" y="-3" width="9" height="21" rx="4.5" fill="#0284C7" />
              <circle cx="1" cy="19" r="5" fill="#DC2626" />
              <circle cx="5.5" cy="20" r="4.8" fill="url(#codexSnowballGrad)" />
            </g>
          </g>
        </g>

        {/* CHARACTER 2 (RIGHT) — Crimson parka, glacier-sky knit beanie, playing & tossing back */}
        <g transform="translate(266, 124)">
          <g className="codex-char-right">
            {/* Back leg & snow boot */}
            <rect x="2.5" y="-17" width="8.5" height="14" rx="4" fill="#1E293B" />
            <path d="M0 -4 Q0 -8 6 -8 L12 -8 Q15 -8 15 -4 L15 1 Q15 3 11 3 L2 3 Q-1 3 -1 0 Z" fill="#0F172A" />
            {/* Front leg & snow boot */}
            <rect x="-10.5" y="-17" width="8.5" height="14" rx="4" fill="#334155" />
            <path d="M-15 -4 Q-15 -8 -9 -8 L-3 -8 Q0 -8 0 -4 L0 1 Q0 3 -4 3 L-13 3 Q-16 3 -16 0 Z" fill="#0F172A" />

            {/* Back arm raised cheerfully */}
            <g transform="translate(14, -40) rotate(-28)">
              <rect x="-4" y="0" width="9" height="20" rx="4.5" fill="#B91C1C" />
              <circle cx="0.5" cy="21" r="5" fill="#38BDF8" />
              <circle cx="-3.5" cy="19" r="2.2" fill="#7DD3FC" />
            </g>

            {/* Festive red winter coat torso */}
            <path
              d="M-14.5 -44 Q0 -48 14.5 -44 L17.5 -17 Q0 -13 -17.5 -17 Z"
              fill="url(#codexCoatRed)"
            />
            {/* Buttons & snowy fur trim */}
            <circle cx="-2" cy="-34" r="1.7" fill="#FEF3C7" />
            <circle cx="-2" cy="-26" r="1.7" fill="#FEF3C7" />
            <path d="M-18 -18 Q0 -14 18 -18 L18 -13 Q0 -9 -18 -13 Z" fill="#F8FAFC" />

            {/* Fluttering glacier-white scarf */}
            <g className="codex-scarf-flutter-r">
              <path d="M6 -41 Q22 -37 29 -27 Q24 -23 18 -27 Q12 -33 3 -35 Z" fill="#E0F2FE" />
              <line x1="22" y1="-29" x2="19" y2="-26" stroke="#0284C7" strokeWidth="2.2" strokeLinecap="round" />
            </g>
            <rect x="-12.5" y="-47" width="25" height="9" rx="4.5" fill="#F0F9FF" />

            {/* Head */}
            <circle cx="0" cy="-60" r="14.5" fill="#FCD9BD" />
            {/* Dark hair curls peeking beneath hat */}
            <circle cx="11.5" cy="-56" r="4.5" fill="#1E293B" />
            <circle cx="-11.5" cy="-56" r="4" fill="#1E293B" />
            {/* Rosy winter cheeks */}
            <ellipse cx="-8" cy="-56.5" rx="3" ry="1.8" fill="#FB7185" opacity="0.58" />
            <ellipse cx="6.5" cy="-56.5" rx="3" ry="1.8" fill="#FB7185" opacity="0.58" />
            {/* Joyful laughing eyes & grin */}
            <path d="M-7.5 -60.5 Q-5.5 -63 -3.5 -60.5" stroke="#0F172A" strokeWidth="1.8" strokeLinecap="round" fill="none" />
            <path d="M1.5 -60.5 Q3.5 -63 5.5 -60.5" stroke="#0F172A" strokeWidth="1.8" strokeLinecap="round" fill="none" />
            <path d="M-5.5 -54.5 Q-1.5 -50 2.5 -54.5" stroke="#9A3412" strokeWidth="1.8" strokeLinecap="round" fill="none" />

            {/* Sky-blue knit beanie + white pom-pom */}
            <path d="M-15 -63 Q-14 -81 0 -82 Q14 -81 15 -63 Z" fill="#0284C7" />
            <path d="M10 -67 Q7 -76 0 -78" stroke="#BAE6FD" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.55" />
            <rect x="-16" y="-66" width="32" height="7" rx="3.5" fill="#FFFFFF" />
            <circle cx="0" cy="-84" r="5.2" fill="#FFFBEB" />

            {/* Throwing front arm holding snowball */}
            <g className="codex-arm-right" transform="translate(-11, -39)">
              <rect x="-5" y="-3" width="9" height="21" rx="4.5" fill="#DC2626" />
              <circle cx="-1" cy="19" r="5" fill="#38BDF8" />
              <circle cx="-5.5" cy="20" r="4.8" fill="url(#codexSnowballGrad)" />
            </g>
          </g>
        </g>

        {/* Flying snowball Left -> Right */}
        <g className="codex-snowball-ltr">
          <circle cx="109" cy="84" r="5.5" fill="url(#codexSnowballGrad)" />
          <circle cx="107.2" cy="82.2" r="1.6" fill="#FFFFFF" />
        </g>

        {/* Flying snowball Right -> Left */}
        <g className="codex-snowball-rtl">
          <circle cx="251" cy="84" r="5.5" fill="url(#codexSnowballGrad)" />
          <circle cx="249.2" cy="82.2" r="1.6" fill="#FFFFFF" />
        </g>

        {/* Bursting snow puffs when snowballs land */}
        <g className="codex-snow-puff-right" transform="translate(244, 88)">
          <circle cx="-6" cy="-5" r="3" fill="#FFFFFF" />
          <circle cx="5" cy="-8" r="2.5" fill="#E0F2FE" />
          <circle cx="8" cy="2" r="2.8" fill="#FFFFFF" />
          <circle cx="-2" cy="5" r="2.2" fill="#BAE6FD" />
        </g>
        <g className="codex-snow-puff-left" transform="translate(116, 88)">
          <circle cx="6" cy="-5" r="3" fill="#FFFFFF" />
          <circle cx="-5" cy="-8" r="2.5" fill="#E0F2FE" />
          <circle cx="-8" cy="2" r="2.8" fill="#FFFFFF" />
          <circle cx="2" cy="5" r="2.2" fill="#BAE6FD" />
        </g>

        {/* Foreground fluffy snow drift covering boots slightly so they stand IN the snow */}
        <path
          d="M0 130 Q58 117 118 128 T236 125 Q302 118 360 129 L360 156 L0 156 Z"
          fill="url(#codexSnowNear)"
        />
        {/* Crisp snow rim highlight */}
        <path
          d="M0 130 Q58 117 118 128 T236 125 Q302 118 360 129"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          fill="none"
          opacity="0.95"
        />
        {/* Sparkling tiny snow crystals resting on foreground drift */}
        <circle cx="42" cy="136" r="1.6" fill="#FFFFFF" opacity="0.9" />
        <circle cx="136" cy="139" r="1.4" fill="#FFFFFF" opacity="0.85" />
        <circle cx="212" cy="135" r="1.8" fill="#FFFFFF" opacity="0.95" />
        <circle cx="318" cy="138" r="1.5" fill="#FFFFFF" opacity="0.88" />
        {/* Tiny footprints in the snow */}
        <ellipse cx="148" cy="134" rx="4" ry="1.8" fill="#BFDBFE" opacity="0.65" />
        <ellipse cx="162" cy="138" rx="4" ry="1.8" fill="#BFDBFE" opacity="0.55" />
        <ellipse cx="204" cy="137" rx="4" ry="1.8" fill="#BFDBFE" opacity="0.55" />
        <ellipse cx="218" cy="133" rx="4" ry="1.8" fill="#BFDBFE" opacity="0.65" />
      </svg>
    </div>
  );
}
