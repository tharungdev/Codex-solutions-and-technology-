import { useId } from 'react';

interface CodexEmployeeEmblemProps {
  /** Optional employee ID used to subtly imprint the unique badge code around the seal rim */
  employeeId?: string;
  size?: number;
  className?: string;
}

/**
 * Unique official black-and-metallic-gold circular corporate emblem for
 * Codex Skills and Technologies employee ID cards and public verification pages.
 * Used in place of personal photographs to protect employee privacy.
 */
export function CodexEmployeeEmblem({
  employeeId,
  size = 110,
  className = '',
}: CodexEmployeeEmblemProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const goldGradId = `codexGold_${uid}`;
  const darkGradId = `codexDark_${uid}`;
  const topArcId = `codexTopArc_${uid}`;
  const botArcId = `codexBotArc_${uid}`;

  // Clean short code for the bottom seal arc (e.g. "ID • 847" or "OFFICIAL SEAL")
  const suffixMatch = employeeId?.match(/(\d{3})$/);
  const bottomText = suffixMatch
    ? `OFFICIAL ID • ${suffixMatch[1]}`
    : 'VERIFIED PERSONNEL';

  // Deterministic subtle rotation of security micro-ticks per employee ID
  const seedNum = suffixMatch ? Number(suffixMatch[1]) : 0;
  const tickCount = 36;

  return (
    <div
      className={`relative shrink-0 rounded-full flex items-center justify-center select-none ${className}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label="Official Codex Skills and Technologies company emblem"
    >
      <svg
        viewBox="0 0 200 200"
        width={size}
        height={size}
        className="w-full h-full drop-shadow-[0_0_16px_rgba(212,175,55,0.28)]"
      >
        <defs>
          <linearGradient id={goldGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FBF0B7" />
            <stop offset="28%" stopColor="#E5C158" />
            <stop offset="55%" stopColor="#B38728" />
            <stop offset="82%" stopColor="#F5D77A" />
            <stop offset="100%" stopColor="#8E6A1C" />
          </linearGradient>
          <radialGradient id={darkGradId} cx="42%" cy="32%" r="72%">
            <stop offset="0%" stopColor="#1D222D" />
            <stop offset="55%" stopColor="#0D1016" />
            <stop offset="100%" stopColor="#050608" />
          </radialGradient>
          <path
            id={topArcId}
            d="M 28,100 A 72,72 0 1,1 172,100"
            fill="none"
          />
          <path
            id={botArcId}
            d="M 172,100 A 72,72 0 1,1 28,100"
            fill="none"
          />
        </defs>

        {/* Outer metallic gold rim */}
        <circle cx="100" cy="100" r="97" fill={`url(#${goldGradId})`} />
        {/* Deep obsidian border groove */}
        <circle cx="100" cy="100" r="91" fill="#07090C" />
        {/* Secondary hairline gold ring */}
        <circle
          cx="100"
          cy="100"
          r="86.5"
          fill="none"
          stroke={`url(#${goldGradId})`}
          strokeWidth="1.2"
          strokeOpacity="0.7"
        />

        {/* Security radial micro-ticks */}
        <g transform={`rotate(${(seedNum % 10) * 1} 100 100)`}>
          {Array.from({ length: tickCount }).map((_, idx) => {
            const angle = (idx * 360) / tickCount;
            const isMajor = idx % 3 === 0;
            return (
              <line
                key={idx}
                x1="100"
                y1={isMajor ? '15.5' : '17.5'}
                x2="100"
                y2="21"
                stroke="#E5C158"
                strokeOpacity={isMajor ? '0.68' : '0.32'}
                strokeWidth={isMajor ? '1.3' : '0.8'}
                transform={`rotate(${angle} 100 100)`}
              />
            );
          })}
        </g>

        {/* Inner dark medallion face */}
        <circle cx="100" cy="100" r="61" fill={`url(#${darkGradId})`} />
        <circle
          cx="100"
          cy="100"
          r="59"
          fill="none"
          stroke={`url(#${goldGradId})`}
          strokeWidth="1.6"
        />
        <circle
          cx="100"
          cy="100"
          r="53.5"
          fill="none"
          stroke="#D4AF37"
          strokeWidth="0.7"
          strokeOpacity="0.45"
          strokeDasharray="2 3"
        />

        {/* Curved top & bottom seal text */}
        <text
          fill="#F5D77A"
          fontSize="10.2"
          fontWeight="800"
          letterSpacing="2.2"
          fontFamily="ui-sans-serif, system-ui, -apple-system, sans-serif"
        >
          <textPath href={`#${topArcId}`} startOffset="50%" textAnchor="middle">
            CODEX SKILLS &amp; TECH
          </textPath>
        </text>
        <text
          fill="#E5C158"
          fontSize="8.8"
          fontWeight="700"
          letterSpacing="2.0"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        >
          <textPath href={`#${botArcId}`} startOffset="50%" textAnchor="middle">
            {bottomText}
          </textPath>
        </text>

        {/* Left & right gold diamond separators */}
        <polygon points="27,96 31,100 27,104 23,100" fill="#F5D77A" />
        <polygon points="173,96 177,100 173,104 169,100" fill="#F5D77A" />

        {/* Hexagonal metallic shield accent behind the C monogram */}
        <polygon
          points="100,56 135,76 135,116 100,136 65,116 65,76"
          fill="#090B0F"
          fillOpacity="0.75"
          stroke={`url(#${goldGradId})`}
          strokeWidth="1.4"
          strokeOpacity="0.55"
        />

        {/* Official Codex 'C' Monogram rendered in metallic gold */}
        <path
          d="M121.5 81.5c-4.9-6.6-12.9-10.4-22.4-10.4-17.2 0-29.5 12.6-29.5 30.1s12.3 30.1 29.5 30.1c9.8 0 18-4.1 23-11.2l11.9 9c-7.9 11.2-20.5 17.5-35.5 17.5-26.8 0-45.9-18.9-45.9-45.4s19.1-45.4 45.9-45.4c14.8 0 27.1 6 35 16.7l-12 9z"
          transform="translate(100 100) scale(0.62) translate(-96 -101)"
          fill={`url(#${goldGradId})`}
        />

        {/* Crisp mini brand caption inside lower medallion */}
        <text
          x="100"
          y="129.5"
          textAnchor="middle"
          fill="#FBF0B7"
          fontSize="6.6"
          fontWeight="800"
          letterSpacing="2.4"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        >
          CODEX
        </text>
      </svg>
    </div>
  );
}
