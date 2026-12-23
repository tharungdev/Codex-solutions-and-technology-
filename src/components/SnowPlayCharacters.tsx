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
        </defs>

        <circle
          cx="182"
          cy="28"
          r="26"
          fill="url(#codexStarGlow)"
          className="codex-tree-twinkle"
        />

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
            <circle
              cx={light.cx}
              cy={light.cy}
              r={light.r * 0.75}
              fill="#FFFBEB"
            />
          </g>
        ))}
      </svg>

      {/* Full-bleed sculpted rolling snow bank (stretches cleanly across ANY width without clipping characters) */}
      <svg
        viewBox="0 0 800 130"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-0 h-[108px] w-full sm:h-[120px]"
      >
        <defs>
          <linearGradient id="codexBankFar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.96" />
            <stop offset="55%" stopColor="#CBD5E1" stopOpacity="0.98" />
            <stop offset="100%" stopColor="#94A3B8" />
          </linearGradient>
          <linearGradient id="codexBankNear" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="48%" stopColor="#EFF6FF" />
            <stop offset="100%" stopColor="#BFDBFE" />
          </linearGradient>
          <radialGradient id="codexTreeSpill" cx="50%" cy="22%" r="45%">
            <stop offset="0%" stopColor="#FEF3C7" stopOpacity="0.52" />
            <stop offset="60%" stopColor="#FDE68A" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#FDE68A" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Distant rolling snow drift */}
        <path
          d="M0 54 Q130 22 270 46 T540 40 Q680 26 800 50 L800 130 L0 130 Z"
          fill="url(#codexBankFar)"
        />
        {/* Soft golden tree-light reflection pooled on the center snow */}
        <ellipse cx="400" cy="48" rx="190" ry="30" fill="url(#codexTreeSpill)" />

        {/* Foreground fluffy snow drift */}
        <path
          d="M0 78 Q125 58 265 76 T535 72 Q670 60 800 76 L800 130 L0 130 Z"
          fill="url(#codexBankNear)"
        />
        {/* Crisp sunlit top rim highlight */}
        <path
          d="M0 78 Q125 58 265 76 T535 72 Q670 60 800 76"
          stroke="#FFFFFF"
          strokeWidth="3.2"
          fill="none"
          opacity="0.95"
        />
        {/* Tiny footprints & sparkling ice crystals */}
        <ellipse cx="328" cy="96" rx="8" ry="3" fill="#BFDBFE" opacity="0.6" />
        <ellipse cx="358" cy="103" rx="8" ry="3" fill="#BFDBFE" opacity="0.5" />
        <ellipse cx="446" cy="101" rx="8" ry="3" fill="#BFDBFE" opacity="0.5" />
        <ellipse cx="476" cy="94" rx="8" ry="3" fill="#BFDBFE" opacity="0.6" />
        <circle cx="96" cy="96" r="2.6" fill="#FFFFFF" opacity="0.95" />
        <circle cx="295" cy="110" r="2.2" fill="#FFFFFF" opacity="0.88" />
        <circle cx="515" cy="108" r="2.6" fill="#FFFFFF" opacity="0.94" />
        <circle cx="712" cy="94" r="2.3" fill="#FFFFFF" opacity="0.9" />
      </svg>

      {/* Subtle wrapped holiday gift boxes nestled at the base of the tree */}
      <svg
        viewBox="0 0 110 56"
        preserveAspectRatio="xMidYMax meet"
        className="absolute bottom-[36px] left-1/2 h-[38px] w-auto -translate-x-1/2 sm:bottom-[42px] sm:h-[44px]"
      >
        {/* Shadow */}
        <ellipse cx="55" cy="50" rx="44" ry="5" fill="#1E3A5F" opacity="0.2" />
        {/* Warm gold gift box */}
        <g transform="translate(18, 16)">
          <rect x="0" y="6" width="32" height="27" rx="4" fill="#FDE68A" />
          <rect x="0" y="6" width="32" height="27" rx="4" fill="url(#codexGiftShade1)" opacity="0.3" />
          <rect x="12" y="6" width="7" height="27" fill="#DC2626" />
          <rect x="-2" y="3" width="36" height="8" rx="3" fill="#FCD34D" />
          <rect x="12" y="3" width="7" height="8" fill="#B91C1C" />
          <path d="M15.5 4 C10 -3 4 1 11 5 Z" fill="#EF4444" />
          <path d="M15.5 4 C21 -3 27 1 20 5 Z" fill="#DC2626" />
        </g>
        {/* Sky-blue gift box */}
        <g transform="translate(56, 22)">
          <rect x="0" y="5" width="26" height="22" rx="3.5" fill="#7DD3FC" />
          <rect x="10" y="5" width="6" height="22" fill="#E11D48" />
          <rect x="-2" y="2" width="30" height="7" rx="2.5" fill="#38BDF8" />
          <rect x="10" y="2" width="6" height="7" fill="#BE123C" />
          <path d="M13 3 C8 -3 3 1 9 4 Z" fill="#FB7185" />
          <path d="M13 3 C18 -3 23 1 17 4 Z" fill="#E11D48" />
        </g>
        <defs>
          <linearGradient id="codexGiftShade1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#92400E" stopOpacity="0.55" />
          </linearGradient>
        </defs>
      </svg>

      {/* LEFT VIGNETTE: Joyful 3D-shaded Winter Boy (rainbow beanie, puffer jacket, scarf) + Chubby Mini Snowman */}
      <svg
        viewBox="0 0 185 190"
        preserveAspectRatio="xMidYMax meet"
        className="absolute bottom-[16px] left-[2%] h-[146px] w-auto overflow-visible sm:bottom-[22px] sm:left-[4%] sm:h-[202px] lg:left-[2%] lg:h-[186px]"
      >
        <defs>
          <radialGradient id="cBoySkin" cx="42%" cy="36%" r="62%">
            <stop offset="0%" stopColor="#FDE2C4" />
            <stop offset="68%" stopColor="#F4BA8E" />
            <stop offset="100%" stopColor="#DF976B" />
          </radialGradient>
          <radialGradient id="cBoyEar" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#F5BA8C" />
            <stop offset="100%" stopColor="#CF8155" />
          </radialGradient>
          <radialGradient id="cMiniSnow" cx="35%" cy="28%" r="68%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="62%" stopColor="#EFF6FF" />
            <stop offset="100%" stopColor="#B8D4F4" />
          </radialGradient>
          <radialGradient id="cPomGrad" cx="36%" cy="30%" r="65%">
            <stop offset="0%" stopColor="#FF6B6B" />
            <stop offset="65%" stopColor="#DC2626" />
            <stop offset="100%" stopColor="#991B1B" />
          </radialGradient>
          <radialGradient id="cBallGlow" cx="35%" cy="30%" r="68%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="58%" stopColor="#F0F9FF" />
            <stop offset="100%" stopColor="#93C5FD" />
          </radialGradient>
          <linearGradient id="cScarfRed" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F43F5E" />
            <stop offset="48%" stopColor="#DC2626" />
            <stop offset="100%" stopColor="#991B1B" />
          </linearGradient>
          <linearGradient id="cBootBrown" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#A16236" />
            <stop offset="100%" stopColor="#5C3419" />
          </linearGradient>
          <linearGradient id="cPantsBlue" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#1D4ED8" />
            <stop offset="55%" stopColor="#1E40AF" />
            <stop offset="100%" stopColor="#172554" />
          </linearGradient>
          <linearGradient id="cJacketTeal" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#0284C7" />
            <stop offset="55%" stopColor="#0369A1" />
            <stop offset="100%" stopColor="#0C4A6E" />
          </linearGradient>
          <linearGradient id="cJacketGreen" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#22C55E" />
            <stop offset="55%" stopColor="#16A34A" />
            <stop offset="100%" stopColor="#14532D" />
          </linearGradient>
          <linearGradient id="cJacketYellow" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#FDE047" />
            <stop offset="55%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
          <linearGradient id="cJacketRed" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#F87171" />
            <stop offset="52%" stopColor="#DC2626" />
            <stop offset="100%" stopColor="#7F1D1D" />
          </linearGradient>
          <linearGradient id="cCarrotGrad" x1="0" y1="0" x2="1" y2="0.4">
            <stop offset="0%" stopColor="#FDBA74" />
            <stop offset="55%" stopColor="#F97316" />
            <stop offset="100%" stopColor="#C2410C" />
          </linearGradient>
        </defs>

        {/* Ground shadows */}
        <ellipse cx="42" cy="176" rx="22" ry="5.5" fill="#1E3A5F" opacity="0.22" />
        <ellipse
          cx="114"
          cy="177"
          rx="36"
          ry="7"
          fill="#1E3A5F"
          className="codex-snow-shadow"
        />

        {/* Cute Chubby Mini Snowman Buddy beside the boy (matches reference) */}
        <g transform="translate(42, 173)">
          {/* Lower snowball body */}
          <ellipse cx="0" cy="-16" rx="20" ry="18" fill="url(#cMiniSnow)" />
          {/* Tiny pebble buttons */}
          <circle cx="2" cy="-19" r="1.8" fill="#1E293B" />
          <circle cx="2" cy="-12" r="1.8" fill="#1E293B" />
          {/* Upper snowball head */}
          <ellipse cx="0" cy="-42" rx="14.5" ry="13.5" fill="url(#cMiniSnow)" />
          {/* Rosy cheeks */}
          <ellipse cx="-6.5" cy="-40" rx="2.7" ry="1.6" fill="#FDA4AF" opacity="0.65" />
          <ellipse cx="8" cy="-40" rx="2.7" ry="1.6" fill="#FDA4AF" opacity="0.65" />
          {/* Glossy coal eyes */}
          <circle cx="-4.2" cy="-45.2" r="2.2" fill="#0F172A" />
          <circle cx="-3.5" cy="-46" r="0.8" fill="#FFFFFF" />
          <circle cx="5.2" cy="-45.2" r="2.2" fill="#0F172A" />
          <circle cx="5.9" cy="-46" r="0.8" fill="#FFFFFF" />
          {/* Cute carrot nose */}
          <path d="M0 -42.5 L-11.5 -38.8 L1 -38.2 Z" fill="url(#cCarrotGrad)" />
          {/* Sweet tiny smile */}
          <path
            d="M-3.2 -35.8 Q0.8 -33 4.8 -35.8"
            stroke="#334155"
            strokeWidth="1.4"
            strokeLinecap="round"
            fill="none"
          />
          {/* Cozy subtle head highlight */}
          <ellipse
            cx="-4.5"
            cy="-51"
            rx="5"
            ry="2.1"
            transform="rotate(-18 -4.5 -51)"
            fill="#FFFFFF"
            opacity="0.85"
          />
        </g>

        {/* JOYFUL WINTER BOY (3D-shaded claymation style from reference) */}
        <g transform="translate(114, 174)">
          <g className="codex-char-left">
            {/* Flowing red knitted scarf tail behind shoulder */}
            <g className="codex-scarf-flutter">
              <path
                d="M16 -86 Q39 -88 54 -80 Q58 -76 54 -69 Q42 -71 16 -76 Z"
                fill="url(#cScarfRed)"
              />
              {/* Scarf texture stripes */}
              <path
                d="M28 -84 L26 -75 M36 -83 L34 -73 M44 -82 L42 -72"
                stroke="#FCA5A5"
                strokeWidth="1.2"
                opacity="0.35"
              />
              {/* Red fringe tassels */}
              <g stroke="#B91C1C" strokeWidth="2.1" strokeLinecap="round">
                <line x1="54" y1="-78" x2="61" y2="-79" />
                <line x1="55" y1="-75" x2="62" y2="-74" />
                <line x1="54" y1="-71" x2="60" y2="-68" />
              </g>
            </g>

            {/* Blue snow pants legs */}
            <path
              d="M-19 -43 L-6 -43 L-9 -12 L-22 -12 Z"
              fill="url(#cPantsBlue)"
            />
            <path
              d="M6 -43 L19 -43 L22 -12 L9 -12 Z"
              fill="url(#cPantsBlue)"
            />
            {/* Pant seam shadow */}
            <path d="M-2 -43 L2 -43 L0 -32 Z" fill="#172554" opacity="0.7" />

            {/* Left chunky brown laced winter boot */}
            <g transform="translate(-24, -14)">
              <rect x="0" y="0" width="16" height="9" rx="3.5" fill="#6B3F22" />
              <path
                d="M-4 8 Q-4 4 4 4 L15 4 Q18 4 18 9 L18 13 Q18 15 15 15 L-3 15 Q-6 15 -6 12 Z"
                fill="url(#cBootBrown)"
              />
              <rect x="-5" y="13" width="23" height="3.2" rx="1.5" fill="#F8FAFC" />
              <line x1="3" y1="6.5" x2="10" y2="6.5" stroke="#FEF3C7" strokeWidth="1.3" strokeLinecap="round" />
              <line x1="2" y1="9.5" x2="9" y2="9.5" stroke="#FEF3C7" strokeWidth="1.3" strokeLinecap="round" />
            </g>

            {/* Right chunky brown laced winter boot */}
            <g transform="translate(8, -14)">
              <rect x="0" y="0" width="16" height="9" rx="3.5" fill="#6B3F22" />
              <path
                d="M-1 4 Q2 4 2 4 L12 4 Q20 4 21 10 L21 13 Q21 15 18 15 L1 15 Q-2 15 -2 13 L-2 8 Q-2 4 -1 4 Z"
                fill="url(#cBootBrown)"
              />
              <rect x="-2" y="13" width="23" height="3.2" rx="1.5" fill="#F8FAFC" />
              <line x1="6" y1="6.5" x2="13" y2="6.5" stroke="#FEF3C7" strokeWidth="1.3" strokeLinecap="round" />
              <line x1="7" y1="9.5" x2="14" y2="9.5" stroke="#FEF3C7" strokeWidth="1.3" strokeLinecap="round" />
            </g>

            {/* Lower right relaxed arm (blue sleeve + blue mitten) */}
            <g transform="translate(20, -76) rotate(-18)">
              <rect x="-5" y="0" width="15" height="24" rx="7.5" fill="#0284C7" />
              <path d="M-4 8 Q3 11 9 8" stroke="#0369A1" strokeWidth="1.5" fill="none" />
              <rect x="-4" y="21" width="13" height="5" rx="2.5" fill="#DC2626" />
              <circle cx="3" cy="30" r="8" fill="#1D4ED8" />
              <circle cx="-3" cy="27" r="3.6" fill="#2563EB" />
            </g>

            {/* Colorful 4-band puffer jacket torso (teal / green / yellow / red) */}
            <defs>
              <clipPath id="cJacketClip">
                <rect x="-23" y="-82" width="46" height="44" rx="14" />
              </clipPath>
            </defs>
            <g>
              <g clipPath="url(#cJacketClip)">
                <rect x="-24" y="-84" width="48" height="15" fill="url(#cJacketTeal)" />
                <rect x="-24" y="-71" width="48" height="12" fill="url(#cJacketGreen)" />
                <rect x="-24" y="-60" width="48" height="12" fill="url(#cJacketYellow)" />
                <rect x="-24" y="-49" width="48" height="13" fill="url(#cJacketRed)" />
                <path d="M-24 -71 Q0 -67 24 -71" stroke="#0C4A6E" strokeWidth="1.3" fill="none" opacity="0.45" />
                <path d="M-24 -60 Q0 -56 24 -60" stroke="#14532D" strokeWidth="1.3" fill="none" opacity="0.4" />
                <path d="M-24 -49 Q0 -45 24 -49" stroke="#92400E" strokeWidth="1.3" fill="none" opacity="0.4" />
              </g>
              {/* Metallic zipper down the center */}
              <line x1="0" y1="-81" x2="0" y2="-39" stroke="#E2E8F0" strokeWidth="2.2" />
              <line x1="0" y1="-81" x2="0" y2="-39" stroke="#475569" strokeWidth="0.7" strokeDasharray="2 1.8" />
              <rect x="-2" y="-77" width="4" height="5.5" rx="1.2" fill="#CBD5E1" />
              {/* Cozy red pocket slits */}
              <line x1="-15" y1="-48" x2="-9" y2="-44" stroke="#991B1B" strokeWidth="1.8" strokeLinecap="round" />
              <line x1="15" y1="-48" x2="9" y2="-44" stroke="#991B1B" strokeWidth="1.8" strokeLinecap="round" />
              {/* Soft puffer rim highlight */}
              <ellipse cx="-11" cy="-64" rx="5" ry="2.2" fill="#FFFFFF" opacity="0.24" />
              <ellipse cx="-11" cy="-54" rx="5" ry="2.2" fill="#FFFFFF" opacity="0.28" />
            </g>

            {/* RAISED THROWING ARM lifting a glowing snowball high */}
            <g className="codex-arm-left" transform="translate(-20, -75)">
              {/* Shoulder puff */}
              <path
                d="M6 -6 C-6 -8 -18 -18 -24 -34 L-11 -39 C-6 -27 2 -19 10 -17 Z"
                fill="url(#cJacketTeal)"
              />
              {/* Striped cuff band */}
              <path
                d="M-24 -32 L-10 -37 L-12 -42 L-26 -37 Z"
                fill="#16A34A"
              />
              <path
                d="M-26 -37 L-12 -42 L-14 -46 L-28 -41 Z"
                fill="#DC2626"
              />
              {/* Raised blue mitten cupping the snowball */}
              <ellipse cx="-21" cy="-47" rx="9" ry="7.5" transform="rotate(-15 -21 -47)" fill="#1D4ED8" />
              <circle cx="-13" cy="-46" r="4" fill="#2563EB" />
              {/* Bright volumetric snowball held high */}
              <circle cx="-23" cy="-58" r="12" fill="url(#cBallGlow)" />
              <ellipse cx="-27" cy="-63" rx="4.2" ry="2.5" transform="rotate(-24 -27 -63)" fill="#FFFFFF" opacity="0.92" />
            </g>

            {/* Thick plush red scarf wrapped around neck */}
            <rect x="-21" y="-92" width="42" height="14" rx="7" fill="url(#cScarfRed)" />
            <path
              d="M-16 -85 Q0 -80 16 -85"
              stroke="#FCA5A5"
              strokeWidth="1.4"
              fill="none"
              opacity="0.45"
            />

            {/* Boy Head (ears, warm clay skin, dark brown hair, huge expressive eyes, big happy smile) */}
            <g transform="translate(0, -112)">
              {/* Ears */}
              <circle cx="-22.5" cy="2" r="5.8" fill="url(#cBoyEar)" />
              <circle cx="-22.5" cy="2.3" r="3" fill="#D98A60" opacity="0.6" />
              <circle cx="22.5" cy="2" r="5.8" fill="url(#cBoyEar)" />
              <circle cx="22.5" cy="2.3" r="3" fill="#D98A60" opacity="0.6" />

              {/* Head base */}
              <ellipse cx="0" cy="0" rx="22" ry="21" fill="url(#cBoySkin)" />

              {/* Side hair puffs + sculpted bangs peeking under beanie */}
              <path
                d="M-21 -3 Q-20 -18 0 -19 Q20 -18 21 -3 Q15 -9 7 -9 Q1 -13 -6 -9 Q-14 -8 -21 -3 Z"
                fill="#4B2E1E"
              />
              <path
                d="M-12 -13 Q-6 -6 0 -11 Q5 -6 11 -12"
                stroke="#361F12"
                strokeWidth="2.4"
                strokeLinecap="round"
                fill="none"
              />

              {/* Expressive dark eyebrows */}
              <path d="M-12 -6 Q-8 -9.5 -4 -7" stroke="#3B2314" strokeWidth="2.2" strokeLinecap="round" fill="none" />
              <path d="M4 -7 Q8 -9.5 12 -6" stroke="#3B2314" strokeWidth="2.2" strokeLinecap="round" fill="none" />

              {/* Big warm expressive eyes (white sclera + rich brown iris + double sparkle catchlight) */}
              <g>
                <ellipse cx="-8.2" cy="1" rx="5.2" ry="5.8" fill="#FFFFFF" />
                <circle cx="-8" cy="1.3" r="3.6" fill="#5B3418" />
                <circle cx="-8" cy="1.4" r="2" fill="#1C1008" />
                <circle cx="-6.6" cy="-0.4" r="1.45" fill="#FFFFFF" />
                <circle cx="-9.3" cy="2.7" r="0.65" fill="#FFFFFF" opacity="0.8" />
              </g>
              <g>
                <ellipse cx="8.2" cy="1" rx="5.2" ry="5.8" fill="#FFFFFF" />
                <circle cx="8" cy="1.3" r="3.6" fill="#5B3418" />
                <circle cx="8" cy="1.4" r="2" fill="#1C1008" />
                <circle cx="9.4" cy="-0.4" r="1.45" fill="#FFFFFF" />
                <circle cx="6.7" cy="2.7" r="0.65" fill="#FFFFFF" opacity="0.8" />
              </g>

              {/* Rosy winter cheeks */}
              <ellipse cx="-14.5" cy="7.5" rx="4.2" ry="2.6" fill="#FB7185" opacity="0.48" />
              <ellipse cx="14.5" cy="7.5" rx="4.2" ry="2.6" fill="#FB7185" opacity="0.48" />

              {/* Cute button nose */}
              <ellipse cx="0" cy="5.8" rx="2.9" ry="2" fill="#E39772" />
              <ellipse cx="-0.7" cy="5.2" rx="1" ry="0.6" fill="#FDE8D7" opacity="0.7" />

              {/* Big joyful open smile with white teeth & cute tongue */}
              <path
                d="M-9.5 10.5 Q0 19.5 9.5 10.5 Q0 12.8 -9.5 10.5 Z"
                fill="#7F1D1D"
              />
              <path
                d="M-8.2 10.9 Q0 13 8.2 10.9 L7.4 13.4 Q0 14.5 -7.4 13.4 Z"
                fill="#FFFFFF"
              />
              <ellipse cx="0" cy="15.8" rx="4.2" ry="2" fill="#FB7185" />

              {/* Rainbow-striped Knit Beanie (matches reference!) */}
              <defs>
                <clipPath id="cBeanieClip">
                  <path d="M-23 -3 Q-22 -30 0 -31 Q22 -30 23 -3 Z" />
                </clipPath>
              </defs>
              <g transform="translate(0, -10)">
                <g clipPath="url(#cBeanieClip)">
                  <rect x="-25" y="-32" width="50" height="31" fill="#DC2626" />
                  <path d="M-25 -14 Q0 -21 25 -14 L25 -6 Q0 -13 -25 -6 Z" fill="#FACC15" />
                  <path d="M-25 -8 Q0 -15 25 -8 L25 0 Q0 -7 -25 0 Z" fill="#16A34A" />
                </g>
                {/* Deep teal/blue ribbed knit cuff */}
                <rect x="-25" y="-5" width="50" height="12" rx="6" fill="#1E4E79" />
                <g stroke="#0F2D4A" strokeWidth="1.4" opacity="0.65">
                  <line x1="-18" y1="-4.5" x2="-18" y2="6.5" />
                  <line x1="-12" y1="-4.5" x2="-12" y2="6.5" />
                  <line x1="-6" y1="-4.5" x2="-6" y2="6.5" />
                  <line x1="0" y1="-4.5" x2="0" y2="6.5" />
                  <line x1="6" y1="-4.5" x2="6" y2="6.5" />
                  <line x1="12" y1="-4.5" x2="12" y2="6.5" />
                  <line x1="18" y1="-4.5" x2="18" y2="6.5" />
                </g>
                {/* Big fluffy red pom-pom on top */}
                <circle cx="0" cy="-35" r="8.8" fill="url(#cPomGrad)" />
                <circle cx="-3" cy="-38" r="3" fill="#FCA5A5" opacity="0.55" />
              </g>
            </g>
          </g>
        </g>
      </svg>

      {/* RIGHT VIGNETTE: Unique Expressive Claymation Snowman Character with Velvet Top Hat & Glowing Snowball */}
      <svg
        viewBox="0 0 175 190"
        preserveAspectRatio="xMidYMax meet"
        className="absolute bottom-[16px] right-[2%] h-[142px] w-auto overflow-visible sm:bottom-[22px] sm:right-[4%] sm:h-[198px] lg:right-[2%] lg:h-[182px]"
      >
        <defs>
          <radialGradient id="cHeroSnow" cx="35%" cy="28%" r="68%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="56%" stopColor="#F0F9FF" />
            <stop offset="86%" stopColor="#CBE4FA" />
            <stop offset="100%" stopColor="#9BC1E8" />
          </radialGradient>
          <linearGradient id="cTopHat" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#1E293B" />
            <stop offset="38%" stopColor="#334155" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
          <linearGradient id="cGoldBand" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#F59E0B" />
            <stop offset="50%" stopColor="#FEF08A" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
          <linearGradient id="cSnowScarf" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#EF4444" />
            <stop offset="55%" stopColor="#DC2626" />
            <stop offset="100%" stopColor="#991B1B" />
          </linearGradient>
          <linearGradient id="cHeroCarrot" x1="0" y1="0" x2="1" y2="0.45">
            <stop offset="0%" stopColor="#FDBA74" />
            <stop offset="48%" stopColor="#F97316" />
            <stop offset="100%" stopColor="#C2410C" />
          </linearGradient>
          <radialGradient id="cHeroBall" cx="35%" cy="30%" r="68%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="60%" stopColor="#E0F2FE" />
            <stop offset="100%" stopColor="#7DD3FC" />
          </radialGradient>
        </defs>

        {/* Ground contact shadow */}
        <ellipse
          cx="92"
          cy="176"
          rx="36"
          ry="7.2"
          fill="#1E3A5F"
          className="codex-snow-shadow"
          style={{ animationDelay: '0.35s' }}
        />

        {/* Animated joyful snowman tossing back */}
        <g transform="translate(92, 174)">
          <g className="codex-char-right">
            {/* Back twig arm waving happily */}
            <g transform="translate(26, -68) rotate(-30)">
              <path
                d="M0 0 L22 -12 M12 -6 L17 -16 M18 -10 L26 -8"
                stroke="#6D4428"
                strokeWidth="4.2"
                strokeLinecap="round"
              />
              <circle cx="24" cy="-14" r="6.8" fill="#0284C7" />
              <circle cx="20" cy="-19" r="3" fill="#38BDF8" />
            </g>

            {/* Bottom plump snowball body */}
            <ellipse cx="0" cy="-26" rx="31" ry="27" fill="url(#cHeroSnow)" />
            {/* Soft icy rim highlight */}
            <ellipse
              cx="-13"
              cy="-38"
              rx="8"
              ry="4"
              transform="rotate(-28 -13 -38)"
              fill="#FFFFFF"
              opacity="0.72"
            />
            {/* Glossy coal buttons */}
            <circle cx="-1" cy="-29" r="3.4" fill="#1E293B" />
            <circle cx="-2" cy="-30" r="1" fill="#94A3B8" />
            <circle cx="-1" cy="-16" r="3.4" fill="#1E293B" />
            <circle cx="-2" cy="-17" r="1" fill="#94A3B8" />

            {/* Middle plump chest snowball */}
            <ellipse cx="0" cy="-64" rx="26" ry="23" fill="url(#cHeroSnow)" />
            <circle cx="-1" cy="-66" r="3.2" fill="#1E293B" />
            <circle cx="-2" cy="-67" r="0.95" fill="#94A3B8" />
            <circle cx="-1" cy="-54" r="3.2" fill="#1E293B" />
            <circle cx="-2" cy="-55" r="0.95" fill="#94A3B8" />

            {/* Fluttering red & gold striped knit scarf tail */}
            <g className="codex-scarf-flutter-r">
              <path
                d="M14 -82 Q36 -80 48 -67 Q42 -59 35 -64 Q26 -72 10 -75 Z"
                fill="url(#cSnowScarf)"
              />
              <path
                d="M25 -77 L23 -69 M34 -72 L30 -64"
                stroke="#FDE047"
                strokeWidth="2.8"
              />
              <g stroke="#B91C1C" strokeWidth="2" strokeLinecap="round">
                <line x1="47" y1="-65" x2="52" y2="-61" />
                <line x1="44" y1="-62" x2="48" y2="-56" />
              </g>
            </g>

            {/* Front throwing arm holding snowball */}
            <g className="codex-arm-right" transform="translate(-25, -67)">
              <path
                d="M0 0 L-22 -14"
                stroke="#6D4428"
                strokeWidth="4.4"
                strokeLinecap="round"
              />
              <circle cx="-25" cy="-17" r="7.2" fill="#0284C7" />
              <circle cx="-20" cy="-21" r="3.2" fill="#38BDF8" />
              <circle cx="-30" cy="-28" r="10.5" fill="url(#cHeroBall)" />
              <ellipse
                cx="-33.5"
                cy="-32"
                rx="3.4"
                ry="2"
                transform="rotate(-24 -33.5 -32)"
                fill="#FFFFFF"
                opacity="0.92"
              />
            </g>

            {/* Thick red knit scarf wrapped around neck */}
            <rect x="-22" y="-92" width="44" height="12.5" rx="6.2" fill="url(#cSnowScarf)" />
            <rect x="-12" y="-91.5" width="4.5" height="11.5" fill="#FDE047" opacity="0.9" />
            <rect x="6" y="-91.5" width="4.5" height="11.5" fill="#FDE047" opacity="0.9" />

            {/* Expressive, Unmistakable Snowman Face */}
            <g transform="translate(0, -110)">
              <ellipse cx="0" cy="0" rx="23.5" ry="22" fill="url(#cHeroSnow)" />
              {/* Soft icy side shadow & top brow highlight */}
              <ellipse
                cx="-9"
                cy="-12"
                rx="7"
                ry="3.4"
                transform="rotate(-20 -9 -12)"
                fill="#FFFFFF"
                opacity="0.88"
              />

              {/* Warm joyful arched eyebrows */}
              <path d="M-13 -9 Q-8 -13 -3.5 -9.5" stroke="#334155" strokeWidth="2.1" strokeLinecap="round" fill="none" />
              <path d="M3.5 -9.5 Q8 -13 13 -9" stroke="#334155" strokeWidth="2.1" strokeLinecap="round" fill="none" />

              {/* Big sparkling dark button eyes */}
              <circle cx="-8.5" cy="-2.2" r="4.2" fill="#0F172A" />
              <circle cx="-7" cy="-3.8" r="1.55" fill="#FFFFFF" />
              <circle cx="-9.8" cy="-0.8" r="0.65" fill="#FFFFFF" opacity="0.8" />
              <circle cx="8.5" cy="-2.2" r="4.2" fill="#0F172A" />
              <circle cx="10" cy="-3.8" r="1.55" fill="#FFFFFF" />
              <circle cx="7.2" cy="-0.8" r="0.65" fill="#FFFFFF" opacity="0.8" />

              {/* Glowing rosy winter cheeks */}
              <ellipse cx="-14.5" cy="4.2" rx="4.6" ry="2.8" fill="#FB7185" opacity="0.58" />
              <ellipse cx="14.5" cy="4.2" rx="4.6" ry="2.8" fill="#FB7185" opacity="0.58" />

              {/* Signature sculpted 3D carrot nose */}
              <path
                d="M-1 -1.5 L-22 3.8 L-1 6.2 Q3.5 3.5 -1 -1.5 Z"
                fill="url(#cHeroCarrot)"
              />
              <path d="M-7 1.2 L-8 4.2 M-13 2.4 L-13.5 4.4" stroke="#9A3412" strokeWidth="1" opacity="0.45" />

              {/* Big happy coal-pebble grin */}
              <g fill="#1E293B">
                <circle cx="-10" cy="10.2" r="1.9" />
                <circle cx="-5.2" cy="13.2" r="2" />
                <circle cx="0" cy="14.2" r="2.1" />
                <circle cx="5.2" cy="13.2" r="2" />
                <circle cx="10" cy="10.2" r="1.9" />
              </g>

              {/* Stylish Tilted Navy Velvet Top Hat with Gold Band & Holly */}
              <g transform="translate(2, -18) rotate(8)">
                {/* Hat brim */}
                <ellipse cx="0" cy="0" rx="28" ry="6.2" fill="#0F172A" />
                <ellipse cx="0" cy="-1.2" rx="26" ry="4.5" fill="#1E293B" />
                {/* Crown */}
                <rect x="-17" y="-31" width="34" height="31" rx="5" fill="url(#cTopHat)" />
                {/* Golden satin band */}
                <rect x="-17.5" y="-11" width="35" height="7" rx="1.5" fill="url(#cGoldBand)" />
                {/* Cute evergreen holly leaves + red berries */}
                <path d="M-14 -7 Q-22 -14 -24 -6 Q-18 -2 -14 -7 Z" fill="#16A34A" />
                <path d="M-12 -8 Q-12 -18 -5 -16 Q-5 -9 -12 -8 Z" fill="#15803D" />
                <circle cx="-14" cy="-7" r="2.8" fill="#EF4444" />
                <circle cx="-10.5" cy="-5" r="2.4" fill="#DC2626" />
                <circle cx="-12.5" cy="-10" r="2.2" fill="#B91C1C" />
                {/* Subtle hat sheen */}
                <rect x="-11" y="-27" width="4.5" height="14" rx="2" fill="#FFFFFF" opacity="0.14" />
              </g>
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
}
