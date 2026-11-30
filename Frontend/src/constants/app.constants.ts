export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME ?? 'HiCar';

export const STORAGE_KEYS = {
  AUTH_STORE: 'hicar-auth-storage',
} as const;

export const USER_ROLES = {
  OWNER: 'OWNER',
  DRIVER: 'DRIVER',
  ADMIN: 'ADMIN',
} as const;

export const USER_STATUSES = {
  PENDING_VERIFICATION: 'PENDING_VERIFICATION',
  ACTIVE: 'ACTIVE',
  SUSPENDED: 'SUSPENDED',
} as const;

export const OTP_PURPOSES = {
  EMAIL_VERIFICATION: 'EMAIL_VERIFICATION',
  PASSWORD_RESET: 'PASSWORD_RESET',
} as const;

export const FIGMA_THEME = {
  OWNER_PRIMARY: '#F58200',
  DRIVER_PRIMARY: '#146EB4',
  TEXT_MAIN: '#131313',
  TEXT_SUB: '#808080',
  BG_SOFT: '#FAF9F9',
  ERROR: '#E33629',
  SUCCESS: '#22BF3B',
} as const;

export const UNSPLASH_IMAGES = {
  AUTH_COASTAL_BG:
    'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1920&q=80',
  HERO_FLEET_CAR:
    'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=80',
  AUTH_SIDE_CAR:
    'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1200&q=80',
} as const;
