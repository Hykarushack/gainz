import { Platform } from 'react-native';

// Couleurs
export const C = {
  bg: '#0a0a0a',
  bgCard: '#141414',
  bgCardAlt: '#1a1a1a',
  border: '#242424',
  primary: '#ff4500',
  primaryDark: '#cc3700',
  green: '#22c55e',
  yellow: '#f59e0b',
  text: '#e5e5e5',
  textSub: '#a3a3a3',
  textDim: '#525252',
  white: '#ffffff',
  black: '#000000',
  textBright: '#ffffff',
  error: '#ef4444',
};

// Typographie
export const FONT = Platform.OS === 'android' ? 'monospace' : 'Courier New';
export const T = {
  mono: FONT,
  xs: 11,
  sm: 13,
  md: 15,
  lg: 18,
  xl: 24,
  xxl: 32,
  hero: 42,
};

// Helpers
export const SEP = '────────────────────────────────';
export const PREFIX = '> ';
export const OK = '[OK]';
export const WAIT = '[...]';
export const ERR = '[ERR]';
