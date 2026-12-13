import { useEffect, useState } from 'react';
import { Globe, MapPin, Send } from 'lucide-react';
import { CODEX_ENTERPRISE } from '../data/curriculum';

const WORLD_MAP_SRC =
  '/assets/aistudio/istockphoto-1513137219-612x612_029b8b84.jpg';

interface DeliveryHub {
  id: string;
  code: string;
  country: string;
  x: number;
  y: number;
  labelDx: number;
  labelDy: number;
  solutionFocus: string;
  arcLift: number;
  durationSec: number;
  delaySec: number;
}

const INDIA_HQ = {
  x: 864,
  y: 398,
  title: 'INDIA · HQ',
  subtitle: 'Kanchipuram, Tamil Nadu',
};

const DELIVERY_HUBS: DeliveryHub[] = [
  {
    id: 'ca',
    code: 'CA',
    country: 'Canada',
    x: 220,
    y: 196,
    labelDx: 0,
    labelDy: -24,
    solutionFocus: 'Full-Stack Web & SaaS Engineering',
    arcLift: 120,
    durationSec: 4.4,
    delaySec: 0.2,
  },
  {
    id: 'us',
    code: 'US',
    country: 'United States',
    x: 188,
    y: 282,
    labelDx: 0,
    labelDy: 24,
    solutionFocus: 'AI Automation & Cloud Applications',
    arcLift: 155,
    durationSec: 4.8,
    delaySec: 1.1,
  },
  {
    id: 'gb',
    code: 'UK',
    country: 'United Kingdom',
    x: 536,
    y: 204,
    labelDx: -56,
    labelDy: -20,
    solutionFocus: 'Enterprise Portals & UI/UX Systems',
    arcLift: 98,
    durationSec: 3.6,
    delaySec: 0.6,
  },
  {
    id: 'de',
    code: 'DE',
    country: 'Germany',
    x: 594,
    y: 224,
    labelDx: 48,
    labelDy: -22,
    solutionFocus: 'Custom Software & Workflow Automation',
    arcLift: 88,
    durationSec: 3.5,
    delaySec: 1.9,
  },
  {
    id: 'fr',
    code: 'FR',
    country: 'France',
    x: 558,
    y: 248,
    labelDx: -50,
    labelDy: 24,
    solutionFocus: 'Digital Platforms & E-Commerce',
    arcLift: 74,
    durationSec: 3.8,
    delaySec: 2.5,
  },
  {
    id: 'ae',
    code: 'AE',
    country: 'UAE',
    x: 744,
    y: 352,
    labelDx: -38,
    labelDy: -20,
    solutionFocus: 'Business Systems & Mobile Apps',
    arcLift: 58,
    durationSec: 2.9,
    delaySec: 0.9,
  },
  {
    id: 'my',
    code: 'MY',
    country: 'Malaysia',
    x: 954,
    y: 436,
    labelDx: 54,
    labelDy: -18,
    solutionFocus: 'Web Engineering & Digital Growth',
    arcLift: 55,
    durationSec: 3.0,
    delaySec: 1.6,
  },
  {
    id: 'sg',
    code: 'SG',
    country: 'Singapore',
    x: 965,
    y: 454,
    labelDx: 56,
    labelDy: 24,
    solutionFocus: 'FinTech & Serverless Cloud APIs',
    arcLift: 68,
    durationSec: 3.1,
    delaySec: 0.4,
  },
  {
    id: 'jp',
    code: 'JP',
    country: 'Japan',
    x: 1062,
    y: 282,
    labelDx: 0,
    labelDy: -24,
    solutionFocus: 'Product Engineering & AI Integration',
    arcLift: 92,
    durationSec: 3.7,
    delaySec: 2.1,
  },
  {
    id: 'au',
    code: 'AU',
    country: 'Australia',
    x: 1070,
    y: 576,
    labelDx: 0,
    labelDy: 26,
    solutionFocus: 'End-to-End Web & Mobile Delivery',
    arcLift: 76,
    durationSec: 4.0,
    delaySec: 1.4,
  },
];

function buildRoutePath(hub: DeliveryHub): string {
  const midX = (INDIA_HQ.x + hub.x) / 2;
  const midY = Math.min(INDIA_HQ.y, hub.y) - hub.arcLift;
  return `M ${INDIA_HQ.x} ${INDIA_HQ.y} Q ${midX} ${midY} ${hub.x} ${hub.y}`;
}

export function GlobalDeliveryMap() {
  const [selectedHubId, setSelectedHubId] = useState<string | null>(null);
  const [spotlightIdx, setSpotlightIdx] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (selectedHubId || reducedMotion) return;
    const timer = window.setInterval(() => {
      setSpotlightIdx((prev) => (prev + 1) % DELIVERY_HUBS.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [selectedHubId, reducedMotion]);

  const activeHub =
    (selectedHubId
      ? DELIVERY_HUBS.find((h) => h.id === selectedHubId)
      : DELIVERY_HUBS[spotlightIdx]) ?? DELIVERY_HUBS[0];

  return (
    <section
      id="global-delivery"
      className="py-20 bg-[#F4F9FD] border-t border-[#D2E5F5]"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.18em] text-[#0F4C81] font-semibold mb-2.5">
            <Globe className="w-3.5 h-3.5 text-[#0284C7]" />
            <span>Global Delivery Network · 10+ Active Markets</span>
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0D1326] mb-3 [text-wrap:balance]">
            Delivering Technology Worldwide
          </h2>
          <p className="text-[#475569] text-base leading-relaxed">
            <strong className="text-[#0D1326]">
              {CODEX_ENTERPRISE.brand}
            </strong>{' '}
            delivers technology and digital solutions to clients across global
            markets from our Kanchipuram headquarters.
          </p>
        </div>

        <div className="rounded-3xl border border-[#DCE7F2] bg-white shadow-sm overflow-hidden">
          {/* Interactive Gray World Map + Live Animated Delivery Overlay */}
          <div className="relative w-full aspect-[3/2] bg-white select-none overflow-hidden">
            {/* Uploaded Gray World Map Base */}
            <img
              src={WORLD_MAP_SRC}
              alt="World map showing Codex Solutions and Technologies global delivery from India"
              loading="lazy"
              decoding="async"
              draggable={false}
              className="w-full h-full object-contain block pointer-events-none"
            />

            {/* Synchronized 1200x800 (3:2) SVG Live Delivery Overlay */}
            <svg
              viewBox="0 0 1200 800"
              className="absolute inset-0 w-full h-full"
              role="img"
              aria-label="Live global technology delivery routes from Codex Solutions Headquarters in Kanchipuram, India across 10 countries"
            >
              <defs>
                <linearGradient
                  id="codexActiveArcGrad"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="0%"
                >
                  <stop offset="0%" stopColor="#0F4C81" />
                  <stop offset="55%" stopColor="#0284C7" />
                  <stop offset="100%" stopColor="#F59E0B" />
                </linearGradient>
                <filter
                  id="codexGlowDot"
                  x="-60%"
                  y="-60%"
                  width="220%"
                  height="220%"
                >
                  <feGaussianBlur stdDeviation="3.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Base Curved Delivery Arcs */}
              {DELIVERY_HUBS.map((hub) => {
                const pathD = buildRoutePath(hub);
                const isActive = activeHub.id === hub.id;
                const dimmed = Boolean(selectedHubId && !isActive);

                return (
                  <g key={`route-${hub.id}`}>
                    {/* Soft background route track */}
                    <path
                      id={`codex-path-${hub.id}`}
                      d={pathD}
                      fill="none"
                      stroke={isActive ? 'url(#codexActiveArcGrad)' : '#1D6FA5'}
                      strokeWidth={isActive ? 3.2 : 1.7}
                      strokeDasharray={isActive ? '9 6' : '5 6'}
                      opacity={dimmed ? 0.22 : isActive ? 0.96 : 0.58}
                      className={reducedMotion ? undefined : 'codex-route-flow'}
                    />

                    {/* Live Travelling Delivery Signal Packet along each arc */}
                    {!reducedMotion && !dimmed && (
                      <>
                        <circle
                          r={isActive ? 5.5 : 3.6}
                          fill={isActive ? '#F59E0B' : '#0284C7'}
                          filter="url(#codexGlowDot)"
                        >
                          <animateMotion
                            dur={`${hub.durationSec}s`}
                            begin={`${hub.delaySec}s`}
                            repeatCount="indefinite"
                            path={pathD}
                            keyPoints="0;1"
                            keyTimes="0;1"
                            calcMode="spline"
                            keySplines="0.4 0 0.2 1"
                          />
                        </circle>
                        <circle
                          r={isActive ? 2.6 : 1.8}
                          fill="#FFFFFF"
                        >
                          <animateMotion
                            dur={`${hub.durationSec}s`}
                            begin={`${hub.delaySec}s`}
                            repeatCount="indefinite"
                            path={pathD}
                            keyPoints="0;1"
                            keyTimes="0;1"
                            calcMode="spline"
                            keySplines="0.4 0 0.2 1"
                          />
                        </circle>
                      </>
                    )}
                  </g>
                );
              })}

              {/* Destination Country Pins & Clean Non-Overlapping Labels */}
              {DELIVERY_HUBS.map((hub) => {
                const isActive = activeHub.id === hub.id;
                const dimmed = Boolean(selectedHubId && !isActive);
                const labelX = hub.x + hub.labelDx;
                const labelY = hub.y + hub.labelDy;
                const labelW = Math.max(82, hub.country.length * 6.8 + 30);

                return (
                  <g
                    key={`hub-${hub.id}`}
                    onMouseEnter={() => setSelectedHubId(hub.id)}
                    onMouseLeave={() => setSelectedHubId(null)}
                    onClick={() =>
                      setSelectedHubId((prev) =>
                        prev === hub.id ? null : hub.id
                      )
                    }
                    className="cursor-pointer"
                    opacity={dimmed ? 0.45 : 1}
                  >
                    {/* Live Arrival Ripple Ring */}
                    {!reducedMotion && (
                      <circle
                        cx={hub.x}
                        cy={hub.y}
                        r="6"
                        fill="none"
                        stroke={isActive ? '#F59E0B' : '#0284C7'}
                        strokeWidth={isActive ? 2.2 : 1.5}
                      >
                        <animate
                          attributeName="r"
                          from="6"
                          to={isActive ? '24' : '17'}
                          dur={isActive ? '1.9s' : '2.8s'}
                          begin={`${hub.delaySec}s`}
                          repeatCount="indefinite"
                        />
                        <animate
                          attributeName="opacity"
                          from="0.85"
                          to="0"
                          dur={isActive ? '1.9s' : '2.8s'}
                          begin={`${hub.delaySec}s`}
                          repeatCount="indefinite"
                        />
                      </circle>
                    )}

                    {/* Outer Halo + Pin Core */}
                    <circle
                      cx={hub.x}
                      cy={hub.y}
                      r={isActive ? 9 : 6.5}
                      fill={isActive ? '#0284C7' : '#0F4C81'}
                      opacity="0.22"
                    />
                    <circle
                      cx={hub.x}
                      cy={hub.y}
                      r={isActive ? 5.8 : 4.5}
                      fill={isActive ? '#0284C7' : '#0F4C81'}
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />

                    {/* Crisp Country Label Tag */}
                    <g transform={`translate(${labelX}, ${labelY})`}>
                      <rect
                        x={-labelW / 2}
                        y={-12}
                        width={labelW}
                        height={24}
                        rx="6"
                        fill={isActive ? '#06101F' : '#FFFFFF'}
                        stroke={isActive ? '#0284C7' : '#CBD5E1'}
                        strokeWidth={isActive ? '1.6' : '1.1'}
                      />
                      <text
                        x="0"
                        y="4"
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="700"
                        fill={isActive ? '#FFFFFF' : '#0D1326'}
                        style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
                      >
                        <tspan fill={isActive ? '#38BDF8' : '#0F4C81'}>
                          {hub.code}
                        </tspan>{' '}
                        {hub.country}
                      </text>
                    </g>
                  </g>
                );
              })}

              {/* INDIA · Kanchipuram Headquarters Anchor */}
              <g>
                {!reducedMotion && (
                  <>
                    <circle
                      cx={INDIA_HQ.x}
                      cy={INDIA_HQ.y}
                      r="8"
                      fill="none"
                      stroke="#0F4C81"
                      strokeWidth="2.4"
                    >
                      <animate
                        attributeName="r"
                        from="8"
                        to="34"
                        dur="2.4s"
                        repeatCount="indefinite"
                      />
                      <animate
                        attributeName="opacity"
                        from="0.85"
                        to="0"
                        dur="2.4s"
                        repeatCount="indefinite"
                      />
                    </circle>
                    <circle
                      cx={INDIA_HQ.x}
                      cy={INDIA_HQ.y}
                      r="8"
                      fill="none"
                      stroke="#F59E0B"
                      strokeWidth="2"
                    >
                      <animate
                        attributeName="r"
                        from="8"
                        to="26"
                        dur="2.4s"
                        begin="1.2s"
                        repeatCount="indefinite"
                      />
                      <animate
                        attributeName="opacity"
                        from="0.8"
                        to="0"
                        dur="2.4s"
                        begin="1.2s"
                        repeatCount="indefinite"
                      />
                    </circle>
                  </>
                )}

                <circle
                  cx={INDIA_HQ.x}
                  cy={INDIA_HQ.y}
                  r="11"
                  fill="#0284C7"
                  opacity="0.22"
                />
                <circle
                  cx={INDIA_HQ.x}
                  cy={INDIA_HQ.y}
                  r="7"
                  fill="#0F4C81"
                  stroke="#FFFFFF"
                  strokeWidth="2.4"
                />

                {/* HQ Callout Card positioned cleanly in the Indian Ocean */}
                <g transform={`translate(${INDIA_HQ.x - 10}, ${INDIA_HQ.y + 42})`}>
                  <rect
                    x="-76"
                    y="-19"
                    width="152"
                    height="40"
                    rx="9"
                    fill="#06101F"
                    stroke="#38BDF8"
                    strokeWidth="1.6"
                  />
                  <text
                    x="0"
                    y="-3"
                    textAnchor="middle"
                    fontSize="11.5"
                    fontWeight="800"
                    fill="#FFFFFF"
                    style={{ fontFamily: 'JetBrains Mono, monospace' }}
                  >
                    {INDIA_HQ.title}
                  </text>
                  <text
                    x="0"
                    y="13"
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="600"
                    fill="#BAE6FD"
                    style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
                  >
                    {INDIA_HQ.subtitle}
                  </text>
                </g>
              </g>
            </svg>
          </div>

          {/* Live Delivery Route Caption & Interactive Country Selector */}
          <div className="border-t border-[#DCE7F2] bg-[#F8FBFE] px-5 sm:px-7 py-4 sm:py-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-[#DCE7F2]">
              <div className="flex items-center gap-2.5 text-sm text-[#0D1326]">
                <span className="w-8 h-8 rounded-lg bg-[#EAF4FC] border border-[#D2E5F5] text-[#0F4C81] flex items-center justify-center shrink-0">
                  <Send className="w-4 h-4 text-[#0284C7]" />
                </span>
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#0F4C81] font-bold">
                    Active Delivery Corridor
                  </div>
                  <div className="font-semibold text-[#0D1326]">
                    Kanchipuram, India{' '}
                    <span className="text-[#0284C7] mx-1" aria-hidden="true">
                      →
                    </span>{' '}
                    {activeHub.country}{' '}
                    <span className="text-[#64748B] font-normal">
                      · {activeHub.solutionFocus}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs text-[#475569]">
                <MapPin className="w-3.5 h-3.5 text-[#0F4C81] shrink-0" />
                <span>Select any country to inspect its delivery route</span>
              </div>
            </div>

            <div className="mt-3.5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedHubId(null)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  selectedHubId === null
                    ? 'bg-[#0F4C81] text-white'
                    : 'bg-white text-[#475569] border border-[#DCE7F2] hover:border-[#1D6FA5] hover:text-[#0F4C81]'
                }`}
              >
                All Global Routes
              </button>
              {DELIVERY_HUBS.map((hub) => {
                const isSelected = selectedHubId === hub.id;
                const isHighlighted = !selectedHubId && activeHub.id === hub.id;
                return (
                  <button
                    key={hub.id}
                    type="button"
                    onClick={() =>
                      setSelectedHubId((prev) =>
                        prev === hub.id ? null : hub.id
                      )
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'bg-[#0284C7] text-white shadow-xs'
                        : isHighlighted
                          ? 'bg-[#EAF4FC] text-[#0F4C81] border border-[#38BDF8]/70'
                          : 'bg-white text-[#475569] border border-[#DCE7F2] hover:border-[#1D6FA5] hover:text-[#0F4C81]'
                    }`}
                  >
                    {hub.country}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
