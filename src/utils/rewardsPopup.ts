export type RewardsPopupIllustrationKey =
  | 'placement_kit'
  | 'ats_resume'
  | 'interview_questions';

export interface RewardsPopupCard {
  key: RewardsPopupIllustrationKey;
  title: string;
  description: string;
}

export interface RewardsPopupSettings {
  enabled: boolean;
  eyebrow: string;
  heading: string;
  subheading: string;
  cards: [RewardsPopupCard, RewardsPopupCard, RewardsPopupCard];
  bottomBanner: string;
  updatedAt?: string;
}

export const REWARDS_POPUP_SESSION_KEY = 'codex_rewards_popup_seen_v1';

export const DEFAULT_REWARDS_POPUP_CARDS: [
  RewardsPopupCard,
  RewardsPopupCard,
  RewardsPopupCard,
] = [
  {
    key: 'placement_kit',
    title: 'TOP COMPANY PLACEMENT KIT',
    description: 'Everything you need to prepare for your career opportunities.',
  },
  {
    key: 'ats_resume',
    title: 'RESUME ATS TEMPLATES',
    description:
      'Professional, ATS-friendly resume templates to help your profile stand out.',
  },
  {
    key: 'interview_questions',
    title: 'TOP INTERVIEW QUESTIONS',
    description:
      'Prepare with curated interview questions and helpful tips.',
  },
];

export const DEFAULT_REWARDS_POPUP_SETTINGS: RewardsPopupSettings = {
  enabled: true,
  eyebrow: 'LEARN. COMPLETE. UNLOCK.',
  heading: 'UNLOCK YOUR REWARDS',
  subheading: 'Advance Your Career with Exclusive Rewards',
  cards: [
    { ...DEFAULT_REWARDS_POPUP_CARDS[0] },
    { ...DEFAULT_REWARDS_POPUP_CARDS[1] },
    { ...DEFAULT_REWARDS_POPUP_CARDS[2] },
  ],
  bottomBanner: 'THE MORE YOU LEARN, THE MORE YOU UNLOCK!',
};

const CARD_KEYS: readonly RewardsPopupIllustrationKey[] = [
  'placement_kit',
  'ats_resume',
  'interview_questions',
];

function sanitizePopupText(
  raw: unknown,
  fallback: string,
  maxLength: number
): string {
  if (typeof raw !== 'string') return fallback;
  // Remove ASCII control characters while preserving printable text and spaces
  const cleaned = raw.replace(/[\u0000-\u001F\u007F]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (cleaned.length < 2) return fallback;
  return cleaned.slice(0, maxLength);
}

export function cloneDefaultRewardsPopupSettings(): RewardsPopupSettings {
  return {
    enabled: DEFAULT_REWARDS_POPUP_SETTINGS.enabled,
    eyebrow: DEFAULT_REWARDS_POPUP_SETTINGS.eyebrow,
    heading: DEFAULT_REWARDS_POPUP_SETTINGS.heading,
    subheading: DEFAULT_REWARDS_POPUP_SETTINGS.subheading,
    cards: [
      { ...DEFAULT_REWARDS_POPUP_CARDS[0] },
      { ...DEFAULT_REWARDS_POPUP_CARDS[1] },
      { ...DEFAULT_REWARDS_POPUP_CARDS[2] },
    ],
    bottomBanner: DEFAULT_REWARDS_POPUP_SETTINGS.bottomBanner,
  };
}

export function normalizeRewardsPopupSettings(
  raw: unknown
): RewardsPopupSettings {
  const defaults = cloneDefaultRewardsPopupSettings();
  if (!raw || typeof raw !== 'object') {
    return defaults;
  }

  const obj = raw as Record<string, unknown>;
  const enabled =
    typeof obj.enabled === 'boolean' ? obj.enabled : defaults.enabled;

  const rawCards = Array.isArray(obj.cards) ? obj.cards : [];
  const normalizedCards = CARD_KEYS.map((key, idx) => {
    const defaultCard = DEFAULT_REWARDS_POPUP_CARDS[idx];
    const candidate =
      rawCards[idx] && typeof rawCards[idx] === 'object'
        ? (rawCards[idx] as Record<string, unknown>)
        : {};
    return {
      key,
      title: sanitizePopupText(candidate.title, defaultCard.title, 80),
      description: sanitizePopupText(
        candidate.description,
        defaultCard.description,
        240
      ),
    };
  }) as [RewardsPopupCard, RewardsPopupCard, RewardsPopupCard];

  return {
    enabled,
    eyebrow: sanitizePopupText(obj.eyebrow, defaults.eyebrow, 80),
    heading: sanitizePopupText(obj.heading, defaults.heading, 100),
    subheading: sanitizePopupText(obj.subheading, defaults.subheading, 180),
    cards: normalizedCards,
    bottomBanner: sanitizePopupText(
      obj.bottomBanner,
      defaults.bottomBanner,
      120
    ),
    ...(typeof obj.updatedAt === 'string' && obj.updatedAt.trim()
      ? { updatedAt: obj.updatedAt.trim() }
      : {}),
  };
}

let inMemoryPopupSeen = false;

export function hasSeenRewardsPopupInSession(): boolean {
  if (inMemoryPopupSeen) return true;
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(REWARDS_POPUP_SESSION_KEY) === '1';
  } catch {
    return inMemoryPopupSeen;
  }
}

export function markRewardsPopupSeenInSession(): void {
  inMemoryPopupSeen = true;
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(REWARDS_POPUP_SESSION_KEY, '1');
  } catch {
    // Ignore storage quota or private-mode restrictions; in-memory fallback remains active
  }
}

export function resetRewardsPopupSeenInMemoryForTests(): void {
  inMemoryPopupSeen = false;
}
