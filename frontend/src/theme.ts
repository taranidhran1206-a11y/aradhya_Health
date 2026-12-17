import { Platform } from 'react-native';

/** Colours from the concept screens: near-black, warm gold, calm green. */
export const colors = {
  background: '#0F1115',
  card: '#181B21',
  cardRaised: '#1F232A',
  border: '#2A2F38',
  text: '#F2F1EC',
  muted: '#A3A8B2',
  faint: '#6E7480',
  gold: '#E8C25F',
  onGold: '#1A1406',
  green: '#4CC38A',
  greenTrack: '#2F6B4F',
  amber: '#E8A33D',
  danger: '#F06A6A',
  dangerBg: '#3A1518',
  dangerBorder: '#7A2A2E',
};

export const fonts = {
  serif: Platform.select({
    ios: 'Georgia',
    android: 'serif',
    default: 'Georgia, "Times New Roman", serif',
  }),
  mono: Platform.select({
    ios: 'Menlo',
    android: 'monospace',
    default: 'ui-monospace, Menlo, Consolas, monospace',
  }),
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

export const radius = { sm: 8, md: 14, lg: 20, pill: 999 };
