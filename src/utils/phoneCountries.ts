export interface PhoneCountry {
  iso: string;
  name: string;
  dialCode: string;
  flag: string;
  minDigits: number;
  maxDigits: number;
  placeholder: string;
}

export const PHONE_COUNTRIES: PhoneCountry[] = [
  { iso: 'IN', name: 'India', dialCode: '+91', flag: '🇮🇳', minDigits: 10, maxDigits: 10, placeholder: '9876543210' },
  { iso: 'US', name: 'United States', dialCode: '+1', flag: '🇺🇸', minDigits: 10, maxDigits: 10, placeholder: '4155552671' },
  { iso: 'GB', name: 'United Kingdom', dialCode: '+44', flag: '🇬🇧', minDigits: 9, maxDigits: 10, placeholder: '7911123456' },
  { iso: 'AE', name: 'United Arab Emirates', dialCode: '+971', flag: '🇦🇪', minDigits: 9, maxDigits: 9, placeholder: '501234567' },
  { iso: 'SG', name: 'Singapore', dialCode: '+65', flag: '🇸🇬', minDigits: 8, maxDigits: 8, placeholder: '81234567' },
  { iso: 'MY', name: 'Malaysia', dialCode: '+60', flag: '🇲🇾', minDigits: 9, maxDigits: 10, placeholder: '123456789' },
  { iso: 'AU', name: 'Australia', dialCode: '+61', flag: '🇦🇺', minDigits: 9, maxDigits: 9, placeholder: '412345678' },
  { iso: 'CA', name: 'Canada', dialCode: '+1', flag: '🇨🇦', minDigits: 10, maxDigits: 10, placeholder: '4165550199' },
  { iso: 'DE', name: 'Germany', dialCode: '+49', flag: '🇩🇪', minDigits: 10, maxDigits: 11, placeholder: '15123456789' },
  { iso: 'FR', name: 'France', dialCode: '+33', flag: '🇫🇷', minDigits: 9, maxDigits: 9, placeholder: '612345678' },
  { iso: 'SA', name: 'Saudi Arabia', dialCode: '+966', flag: '🇸🇦', minDigits: 9, maxDigits: 9, placeholder: '501234567' },
  { iso: 'QA', name: 'Qatar', dialCode: '+974', flag: '🇶🇦', minDigits: 8, maxDigits: 8, placeholder: '33123456' },
  { iso: 'OM', name: 'Oman', dialCode: '+968', flag: '🇴🇲', minDigits: 8, maxDigits: 8, placeholder: '92123456' },
  { iso: 'KW', name: 'Kuwait', dialCode: '+965', flag: '🇰🇼', minDigits: 8, maxDigits: 8, placeholder: '50012345' },
  { iso: 'BH', name: 'Bahrain', dialCode: '+973', flag: '🇧🇭', minDigits: 8, maxDigits: 8, placeholder: '36001234' },
  { iso: 'LK', name: 'Sri Lanka', dialCode: '+94', flag: '🇱🇰', minDigits: 9, maxDigits: 9, placeholder: '712345678' },
  { iso: 'NP', name: 'Nepal', dialCode: '+977', flag: '🇳🇵', minDigits: 10, maxDigits: 10, placeholder: '9841234567' },
  { iso: 'BD', name: 'Bangladesh', dialCode: '+880', flag: '🇧🇩', minDigits: 10, maxDigits: 10, placeholder: '1712345678' },
  { iso: 'PK', name: 'Pakistan', dialCode: '+92', flag: '🇵🇰', minDigits: 10, maxDigits: 10, placeholder: '3012345678' },
  { iso: 'JP', name: 'Japan', dialCode: '+81', flag: '🇯🇵', minDigits: 10, maxDigits: 10, placeholder: '9012345678' },
  { iso: 'KR', name: 'South Korea', dialCode: '+82', flag: '🇰🇷', minDigits: 9, maxDigits: 10, placeholder: '1023456789' },
  { iso: 'CN', name: 'China', dialCode: '+86', flag: '🇨🇳', minDigits: 11, maxDigits: 11, placeholder: '13800138000' },
  { iso: 'ID', name: 'Indonesia', dialCode: '+62', flag: '🇮🇩', minDigits: 9, maxDigits: 12, placeholder: '81234567890' },
  { iso: 'PH', name: 'Philippines', dialCode: '+63', flag: '🇵🇭', minDigits: 10, maxDigits: 10, placeholder: '9171234567' },
  { iso: 'TH', name: 'Thailand', dialCode: '+66', flag: '🇹🇭', minDigits: 9, maxDigits: 9, placeholder: '812345678' },
  { iso: 'VN', name: 'Vietnam', dialCode: '+84', flag: '🇻🇳', minDigits: 9, maxDigits: 10, placeholder: '912345678' },
  { iso: 'HK', name: 'Hong Kong', dialCode: '+852', flag: '🇭🇰', minDigits: 8, maxDigits: 8, placeholder: '51234567' },
  { iso: 'TW', name: 'Taiwan', dialCode: '+886', flag: '🇹🇼', minDigits: 9, maxDigits: 9, placeholder: '912345678' },
  { iso: 'NZ', name: 'New Zealand', dialCode: '+64', flag: '🇳🇿', minDigits: 8, maxDigits: 10, placeholder: '211234567' },
  { iso: 'NL', name: 'Netherlands', dialCode: '+31', flag: '🇳🇱', minDigits: 9, maxDigits: 9, placeholder: '612345678' },
  { iso: 'ES', name: 'Spain', dialCode: '+34', flag: '🇪🇸', minDigits: 9, maxDigits: 9, placeholder: '612345678' },
  { iso: 'IT', name: 'Italy', dialCode: '+39', flag: '🇮🇹', minDigits: 9, maxDigits: 10, placeholder: '3123456789' },
  { iso: 'CH', name: 'Switzerland', dialCode: '+41', flag: '🇨🇭', minDigits: 9, maxDigits: 9, placeholder: '791234567' },
  { iso: 'SE', name: 'Sweden', dialCode: '+46', flag: '🇸🇪', minDigits: 7, maxDigits: 10, placeholder: '701234567' },
  { iso: 'IE', name: 'Ireland', dialCode: '+353', flag: '🇮🇪', minDigits: 9, maxDigits: 9, placeholder: '851234567' },
  { iso: 'PL', name: 'Poland', dialCode: '+48', flag: '🇵🇱', minDigits: 9, maxDigits: 9, placeholder: '512345678' },
  { iso: 'PT', name: 'Portugal', dialCode: '+351', flag: '🇵🇹', minDigits: 9, maxDigits: 9, placeholder: '912345678' },
  { iso: 'ZA', name: 'South Africa', dialCode: '+27', flag: '🇿🇦', minDigits: 9, maxDigits: 9, placeholder: '711234567' },
  { iso: 'NG', name: 'Nigeria', dialCode: '+234', flag: '🇳🇬', minDigits: 10, maxDigits: 10, placeholder: '8021234567' },
  { iso: 'KE', name: 'Kenya', dialCode: '+254', flag: '🇰🇪', minDigits: 9, maxDigits: 9, placeholder: '712345678' },
  { iso: 'EG', name: 'Egypt', dialCode: '+20', flag: '🇪🇬', minDigits: 10, maxDigits: 10, placeholder: '1001234567' },
  { iso: 'TR', name: 'Turkey', dialCode: '+90', flag: '🇹🇷', minDigits: 10, maxDigits: 10, placeholder: '5321234567' },
  { iso: 'BR', name: 'Brazil', dialCode: '+55', flag: '🇧🇷', minDigits: 10, maxDigits: 11, placeholder: '11912345678' },
  { iso: 'MX', name: 'Mexico', dialCode: '+52', flag: '🇲🇽', minDigits: 10, maxDigits: 10, placeholder: '5512345678' },
  { iso: 'IL', name: 'Israel', dialCode: '+972', flag: '🇮🇱', minDigits: 9, maxDigits: 9, placeholder: '501234567' },
];

export const DEFAULT_PHONE_COUNTRY = PHONE_COUNTRIES[0]; // India (+91)

const TIMEZONE_TO_ISO: Record<string, string> = {
  'Asia/Kolkata': 'IN',
  'Asia/Calcutta': 'IN',
  'Asia/Dubai': 'AE',
  'Asia/Singapore': 'SG',
  'Asia/Kuala_Lumpur': 'MY',
  'Asia/Riyadh': 'SA',
  'Asia/Qatar': 'QA',
  'Asia/Muscat': 'OM',
  'Asia/Kuwait': 'KW',
  'Asia/Bahrain': 'BH',
  'Asia/Colombo': 'LK',
  'Asia/Kathmandu': 'NP',
  'Asia/Dhaka': 'BD',
  'Asia/Karachi': 'PK',
  'Asia/Tokyo': 'JP',
  'Asia/Seoul': 'KR',
  'Asia/Shanghai': 'CN',
  'Asia/Jakarta': 'ID',
  'Asia/Manila': 'PH',
  'Asia/Bangkok': 'TH',
  'Asia/Ho_Chi_Minh': 'VN',
  'Asia/Hong_Kong': 'HK',
  'Asia/Taipei': 'TW',
  'Asia/Jerusalem': 'IL',
  'Europe/London': 'GB',
  'Europe/Berlin': 'DE',
  'Europe/Paris': 'FR',
  'Europe/Amsterdam': 'NL',
  'Europe/Madrid': 'ES',
  'Europe/Rome': 'IT',
  'Europe/Zurich': 'CH',
  'Europe/Stockholm': 'SE',
  'Europe/Dublin': 'IE',
  'Europe/Warsaw': 'PL',
  'Europe/Lisbon': 'PT',
  'Europe/Istanbul': 'TR',
  'Australia/Sydney': 'AU',
  'Australia/Melbourne': 'AU',
  'Australia/Brisbane': 'AU',
  'Australia/Perth': 'AU',
  'Pacific/Auckland': 'NZ',
  'Africa/Johannesburg': 'ZA',
  'Africa/Lagos': 'NG',
  'Africa/Nairobi': 'KE',
  'Africa/Cairo': 'EG',
  'America/Toronto': 'CA',
  'America/Vancouver': 'CA',
  'America/Sao_Paulo': 'BR',
  'America/Mexico_City': 'MX',
  'America/New_York': 'US',
  'America/Chicago': 'US',
  'America/Denver': 'US',
  'America/Los_Angeles': 'US',
};

export function findCountryByIso(iso?: string): PhoneCountry | undefined {
  if (!iso) return undefined;
  const upper = iso.trim().toUpperCase();
  return PHONE_COUNTRIES.find((c) => c.iso === upper);
}

/**
 * Synchronously determines the visitor's initial country.
 * Preselects India (+91) whenever detection is unavailable or uncertain.
 */
export function detectInitialPhoneCountry(): {
  country: PhoneCountry;
  confident: boolean;
} {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && TIMEZONE_TO_ISO[tz]) {
      const matched = findCountryByIso(TIMEZONE_TO_ISO[tz]);
      if (matched) return { country: matched, confident: true };
    }
    const lang =
      typeof navigator !== 'undefined'
        ? navigator.language || navigator.languages?.[0] || ''
        : '';
    // Only trust non-US explicit region locales when timezone wasn't matched,
    // because generic headless/cloud environments default to en-US.
    const parts = lang.split('-');
    if (parts.length === 2) {
      const region = parts[1].toUpperCase();
      if (region === 'IN') {
        return { country: DEFAULT_PHONE_COUNTRY, confident: true };
      }
      if (region !== 'US') {
        const matched = findCountryByIso(region);
        if (matched) return { country: matched, confident: true };
      }
    }
  } catch {
    // Fallback cleanly to India
  }
  return { country: DEFAULT_PHONE_COUNTRY, confident: false };
}

/**
 * Lightweight, non-blocking IP country lookup with a fast timeout.
 * Falls back cleanly to null when offline/blocked so UI stays on India (+91).
 */
export async function detectCountryFromNetwork(
  signal?: AbortSignal
): Promise<PhoneCountry | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2200);
  if (signal) {
    signal.addEventListener('abort', () => controller.abort(), { once: true });
  }
  try {
    const res = await fetch('https://api.country.is/', {
      method: 'GET',
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { country?: string };
    return findCountryByIso(data.country) || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Cleans raw user national phone input (handles pasted +91, duplicate country prefixes, leading 0)
 * so combining with country.dialCode never produces +91+91...
 */
export function sanitizeNationalMobileInput(
  country: PhoneCountry,
  rawInput: string
): { nationalDigits: string; matchedCountry?: PhoneCountry } {
  const trimmed = rawInput.trim();
  const hadPlus = trimmed.startsWith('+');
  let digits = trimmed.replace(/\D/g, '');
  const dialDigits = country.dialCode.replace(/\D/g, '');

  // If user pasted a full +<code> number matching another country, detect it
  if (hadPlus && digits.length > dialDigits.length) {
    const sorted = [...PHONE_COUNTRIES].sort(
      (a, b) => b.dialCode.length - a.dialCode.length
    );
    const matched = sorted.find((c) => {
      const code = c.dialCode.replace(/\D/g, '');
      return (
        digits.startsWith(code) &&
        digits.length - code.length >= Math.min(c.minDigits, 6)
      );
    });
    if (matched) {
      const code = matched.dialCode.replace(/\D/g, '');
      return {
        nationalDigits: digits.slice(code.length).replace(/^0+/, '').slice(0, 15),
        matchedCountry: matched,
      };
    }
  }

  // Strip repeated selected dial code if pasted without + or after +
  while (
    digits.startsWith(dialDigits) &&
    digits.length - dialDigits.length >= country.minDigits
  ) {
    digits = digits.slice(dialDigits.length);
  }

  // Strip single leading trunk zero (e.g. 09876543210 -> 9876543210)
  if (digits.startsWith('0') && digits.length > country.minDigits) {
    digits = digits.replace(/^0+/, '');
  }

  return {
    nationalDigits: digits.slice(0, 15),
  };
}

/**
 * Formats a stored E.164 or raw mobile number into a single consistent display string
 * without duplicated country codes (e.g., "+91 9876543210").
 */
export function formatCleanMobileDisplay(raw?: string): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return '';
  // Collapse accidentally repeated Indian country prefixes (+91+91... or 9191...)
  let clean = digits;
  while (clean.startsWith('91') && clean.length > 10) {
    clean = clean.slice(2);
  }
  if (clean.length === 10) {
    return `+91 ${clean}`;
  }
  return trimmed.startsWith('+') ? `+${digits}` : `+91 ${clean}`;
}

export function buildE164Phone(
  country: PhoneCountry,
  rawInput: string
): {
  countryCode: string;
  nationalMobile: string;
  e164: string;
  valid: boolean;
  error?: string;
} {
  const { nationalDigits } = sanitizeNationalMobileInput(country, rawInput);
  const countryCode = country.dialCode;

  if (!nationalDigits) {
    return {
      countryCode,
      nationalMobile: '',
      e164: '',
      valid: false,
      error: 'Please enter your mobile number.',
    };
  }

  if (
    nationalDigits.length < country.minDigits ||
    nationalDigits.length > country.maxDigits
  ) {
    const expected =
      country.minDigits === country.maxDigits
        ? `${country.minDigits} digits`
        : `${country.minDigits}–${country.maxDigits} digits`;
    return {
      countryCode,
      nationalMobile: nationalDigits,
      e164: `${countryCode}${nationalDigits}`,
      valid: false,
      error: `Enter a valid ${country.name} mobile number (${expected} without ${countryCode}).`,
    };
  }

  const e164 = `${countryCode}${nationalDigits}`;
  if (!/^\+[1-9][0-9]{7,15}$/.test(e164)) {
    return {
      countryCode,
      nationalMobile: nationalDigits,
      e164,
      valid: false,
      error: 'Enter a valid international mobile number.',
    };
  }

  return {
    countryCode,
    nationalMobile: nationalDigits,
    e164,
    valid: true,
  };
}
