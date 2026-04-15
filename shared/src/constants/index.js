// === Roles ===
export const ROLES = {
  VISITOR: 'visitor',
  BUYER: 'buyer',
  BEATMAKER: 'beatmaker',
  PLATFORM_ADMIN: 'platform_admin',
}

// === Beat Status ===
export const BEAT_STATUS = {
  DRAFT: 'draft',
  PUBLISHED: 'published',
  SOLD_EXCLUSIVE: 'sold_exclusive',
  UNPUBLISHED: 'unpublished',
}

// === Reservation Status ===
export const RESERVATION_STATUS = {
  PENDING: 'pending',
  CONTACTED: 'contacted',
  CONFIRMED: 'confirmed',
  CANCELLED: 'cancelled',
}

// === License Types ===
export const LICENSE_TYPES = {
  BASIC: 'basic',
  PREMIUM: 'premium',
  EXCLUSIVE: 'exclusive',
}

// === Contact Channels ===
export const CONTACT_CHANNELS = {
  EMAIL: 'email',
  WHATSAPP: 'whatsapp',
}

// === Social Platforms ===
export const SOCIAL_PLATFORMS = {
  INSTAGRAM: 'instagram',
  TIKTOK: 'tiktok',
  YOUTUBE: 'youtube',
  SPOTIFY: 'spotify',
  TWITTER: 'twitter',
  OTHER: 'other',
}

// === Currencies ===
export const CURRENCIES = {
  ARS: 'ARS',
  USD: 'USD',
}

// === Default Categories (seed) ===
export const DEFAULT_CATEGORIES = [
  { slug: 'trap', label: 'Trap' },
  { slug: 'drill', label: 'Drill' },
  { slug: 'rkt', label: 'RKT' },
  { slug: 'reggaeton', label: 'Reggaeton' },
  { slug: 'boombap', label: 'Boom Bap' },
  { slug: 'rnb', label: 'R&B' },
  { slug: 'pop', label: 'Pop' },
  { slug: 'otros', label: 'Otros' },
]

// === Limits ===
export const LIMITS = {
  MAX_MASTER_FILE_SIZE_MB: 50,
  MAX_COVER_FILE_SIZE_MB: 5,
  MIN_PREVIEW_DURATION_SECONDS: 5,
  MAX_PREVIEW_DURATION_SECONDS: 15,
  PREVIEW_DURATION_SECONDS: 15,
  DEFAULT_PREVIEW_START_SECONDS: 30,
  MIN_MASTER_DURATION_SECONDS: 15,
  MIN_BPM: 40,
  MAX_BPM: 220,
  MAX_SOCIAL_LINKS: 6,
  MAX_PAGE_SIZE: 50,
  DEFAULT_PAGE_SIZE: 20,
}

// === Beatmaker Status ===
export const BEATMAKER_STATUS = {
  ACTIVE: 'active',
  SUSPENDED: 'suspended',
}

// === Sort Options ===
export const SORT_OPTIONS = {
  NEWEST: 'newest',
  PRICE_ASC: 'price_asc',
  PRICE_DESC: 'price_desc',
}
