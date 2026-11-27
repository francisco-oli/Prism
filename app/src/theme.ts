// Prism visual identity: calm greens on warm cream, coral as the accent, Sora type.
// Every screen takes its colors, type and shapes from here.
import { Platform, TextStyle, ViewStyle } from 'react-native';

export const colors = {
  // Surfaces
  background: '#FAF6EE', // warm cream page
  surface: '#FFFFFF', // cards
  cream: '#F3ECDD', // soft cream cards and chips
  mint: '#E7F1DE', // light green cards
  mintStrong: '#D3E6C4',
  sage: '#B6CFA3',
  butter: '#F7EDCF', // tips

  // Greens
  forest: '#2E4A2B', // primary buttons, dark cards, active states
  forestDeep: '#1F2D1A', // the logo's ink; headings
  leaf: '#4E8A3E', // secondary green, eyebrows, success

  // Accent
  coral: '#EE8A5F',
  coralSoft: '#FBE7DD',

  // Text
  text: '#1F2D1A',
  textMuted: '#5F6E58',
  textFaint: '#9AA593',
  onDark: '#FAF6EE',
  onDarkMuted: 'rgba(250, 246, 238, 0.72)',

  // Lines and states
  border: '#E8E1D2',
  borderGreen: '#D3E6C4',
  danger: '#C8553D',
  dangerSoft: '#FBE9E3',
  dangerBorder: '#F3CFC4',
  disabled: '#D9D3C4',
};

// One color per macro, used for the dots and rings next to each value
export const macroColors = {
  calories: colors.forest,
  protein: colors.leaf,
  carbs: colors.coral,
  fat: '#E0B94F',
  sugar: colors.sage,
};

export const fonts = {
  regular: 'Sora_400Regular',
  medium: 'Sora_500Medium',
  semibold: 'Sora_600SemiBold',
  bold: 'Sora_700Bold',
  extrabold: 'Sora_800ExtraBold',
};

export const radius = {
  sm: 12,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999,
};

export const spacing = {
  screen: 24,
};

// A soft, low shadow for raised cards (the mock's cards float only slightly)
export const shadow: ViewStyle = Platform.select({
  ios: {
    shadowColor: '#2E4A2B',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
  },
  default: { elevation: 2 },
}) as ViewStyle;

export const type = {
  eyebrow: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    letterSpacing: 1.2,
    color: colors.leaf,
    textTransform: 'uppercase',
  } as TextStyle,
  display: { fontFamily: fonts.bold, fontSize: 32, lineHeight: 40, color: colors.text, letterSpacing: -0.6 } as TextStyle,
  title: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 33, color: colors.text, letterSpacing: -0.4 } as TextStyle,
  heading: { fontFamily: fonts.semibold, fontSize: 18, lineHeight: 24, color: colors.text } as TextStyle,
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 23, color: colors.text } as TextStyle,
  bodyMedium: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 22, color: colors.text } as TextStyle,
  caption: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.textMuted } as TextStyle,
  label: { fontFamily: fonts.medium, fontSize: 12, color: colors.textMuted } as TextStyle,
};
