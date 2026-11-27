// Shared building blocks for the Prism look: pill buttons, chips, screen headers,
// macro tiles and selectable option cards.
import React from 'react';
import {
  ActivityIndicator,
  StyleProp,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, macroColors, radius, shadow, type } from '../theme';

type IconName = keyof typeof Ionicons.glyphMap;

// ---------- Buttons ----------

interface ButtonProps {
  title: string;
  onPress?: () => void;
  // primary: forest pill · secondary: outlined pill · accent: coral pill
  variant?: 'primary' | 'secondary' | 'accent';
  icon?: IconName;
  iconPosition?: 'left' | 'right';
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  iconPosition = 'right',
  loading,
  disabled,
  style,
}: ButtonProps) {
  const onDark = variant !== 'secondary';
  const fg = onDark ? colors.onDark : colors.forest;
  const iconEl = icon ? <Ionicons name={icon} size={18} color={fg} /> : null;
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.85}
      style={[
        styles.button,
        variant === 'primary' && styles.buttonPrimary,
        variant === 'secondary' && styles.buttonSecondary,
        variant === 'accent' && styles.buttonAccent,
        disabled && styles.buttonDisabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.buttonInner}>
          {iconPosition === 'left' && iconEl}
          <Text style={[styles.buttonText, { color: disabled ? colors.textFaint : fg }]}>{title}</Text>
          {iconPosition === 'right' && iconEl}
        </View>
      )}
    </TouchableOpacity>
  );
}

// ---------- Chip ----------

interface ChipProps {
  label: string;
  icon?: IconName;
  tone?: 'green' | 'cream' | 'butter' | 'danger';
  style?: StyleProp<ViewStyle>;
}

const chipTones = {
  green: { bg: colors.mint, fg: colors.forest, icon: colors.leaf },
  cream: { bg: colors.cream, fg: colors.text, icon: colors.textMuted },
  butter: { bg: colors.butter, fg: colors.text, icon: '#D9A62E' },
  danger: { bg: colors.dangerSoft, fg: colors.danger, icon: colors.danger },
};

export function Chip({ label, icon, tone = 'green', style }: ChipProps) {
  const t = chipTones[tone];
  return (
    <View style={[styles.chip, { backgroundColor: t.bg }, style]}>
      {icon && <Ionicons name={icon} size={14} color={t.icon} style={{ marginRight: 6 }} />}
      <Text style={[styles.chipText, { color: t.fg }]}>{label}</Text>
    </View>
  );
}

// ---------- Screen header ----------

export function ScreenHeader({ eyebrow, title, subtitle }: { eyebrow?: string; title: string; subtitle?: string }) {
  return (
    <View style={styles.header}>
      {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
      <Text style={type.title}>{title}</Text>
      {subtitle ? <Text style={styles.headerSubtitle}>{subtitle}</Text> : null}
    </View>
  );
}

// ---------- Macros ----------

export interface Macros {
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}

const MACRO_ROWS = [
  { key: 'calories', label: 'Calories', unit: 'kcal', color: macroColors.calories },
  { key: 'protein_g', label: 'Protein', unit: 'g', color: macroColors.protein },
  { key: 'carbs_g', label: 'Carbs', unit: 'g', color: macroColors.carbs },
  { key: 'fat_g', label: 'Fat', unit: 'g', color: macroColors.fat },
] as const;

const fmt = (n: number) => String(Math.round((Number(n) || 0) * 10) / 10);

// 2×2 grid of large macro tiles (product overview, food detail)
export function MacroGrid({ macros }: { macros: Macros }) {
  return (
    <View style={styles.macroGrid}>
      {MACRO_ROWS.map((m) => (
        <View key={m.key} style={styles.macroTile}>
          <View style={styles.macroTileHeader}>
            <View style={[styles.dot, { backgroundColor: m.color }]} />
            <Text style={type.label}>{m.label}</Text>
          </View>
          <Text style={styles.macroTileValue}>
            {fmt(macros[m.key])}
            <Text style={styles.macroTileUnit}> {m.unit}</Text>
          </Text>
        </View>
      ))}
    </View>
  );
}

// Compact single row of macros (history and alternatives cards)
export function MacroRow({ macros, style }: { macros: Macros; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.macroRow, style]}>
      {MACRO_ROWS.map((m) => (
        <View key={m.key} style={styles.macroRowItem}>
          <Text style={styles.macroRowValue}>
            {fmt(macros[m.key])}
            {m.unit === 'g' ? 'g' : ''}
          </Text>
          <View style={styles.macroRowLabelRow}>
            <View style={[styles.dotSmall, { backgroundColor: m.color }]} />
            <Text style={styles.macroRowLabel}>{m.unit === 'kcal' ? 'kcal' : m.label}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

// ---------- Verdict ----------

// The AI's recommendation with its explanation
export function VerdictCard({ isRecommended, analysis }: { isRecommended?: boolean; analysis?: string }) {
  return (
    <View style={[styles.verdict, isRecommended ? styles.verdictGood : styles.verdictBad]}>
      <View style={styles.verdictHeader}>
        <View style={[styles.verdictIcon, { backgroundColor: isRecommended ? colors.forest : colors.danger }]}>
          <Ionicons name={isRecommended ? 'leaf' : 'alert'} size={18} color={colors.onDark} />
        </View>
        <Text style={[styles.verdictTitle, { color: isRecommended ? colors.forest : colors.danger }]}>
          {isRecommended ? 'A good fit for you' : 'Not the best fit'}
        </Text>
      </View>
      {analysis ? <Text style={type.body}>{analysis}</Text> : null}
    </View>
  );
}

// ---------- Option card ----------

interface OptionCardProps {
  label: string;
  icon: IconName;
  description?: string;
  selected: boolean;
  onPress: () => void;
}

// A selectable row with an icon badge, used for goals, activity and depth choices
export function OptionCard({ label, icon, description, selected, onPress }: OptionCardProps) {
  return (
    <TouchableOpacity
      style={[styles.option, selected && styles.optionSelected]}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <View style={[styles.optionIcon, selected && styles.optionIconSelected]}>
        <Ionicons name={icon} size={20} color={selected ? colors.onDark : colors.forest} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.optionText, selected && { color: colors.onDark }]}>{label}</Text>
        {description ? (
          <Text style={[styles.optionDesc, selected && { color: colors.onDarkMuted }]}>{description}</Text>
        ) : null}
      </View>
      <View style={[styles.optionCheck, selected && styles.optionCheckSelected]}>
        {selected && <Ionicons name="checkmark" size={14} color={colors.forest} />}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 56,
    paddingHorizontal: 24,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPrimary: { backgroundColor: colors.forest },
  buttonSecondary: { backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border },
  buttonAccent: { backgroundColor: colors.coral },
  buttonDisabled: { backgroundColor: colors.disabled, borderColor: colors.disabled },
  buttonInner: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  buttonText: { fontFamily: fonts.semibold, fontSize: 16 },

  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  chipText: { fontFamily: fonts.medium, fontSize: 12 },

  header: { marginBottom: 24 },
  eyebrow: { ...type.eyebrow, marginBottom: 6 },
  headerSubtitle: { ...type.caption, fontSize: 15, lineHeight: 22, marginTop: 6 },

  macroGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 8 },
  macroTile: {
    width: '48%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 16,
    marginBottom: 14,
    ...shadow,
  },
  macroTileHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  dot: { width: 8, height: 8, borderRadius: 4, marginRight: 8 },
  macroTileValue: { fontFamily: fonts.bold, fontSize: 26, color: colors.text, letterSpacing: -0.5 },
  macroTileUnit: { fontFamily: fonts.medium, fontSize: 13, color: colors.textFaint, letterSpacing: 0 },

  macroRow: { flexDirection: 'row', gap: 8 },
  macroRowItem: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: radius.sm,
    paddingVertical: 10,
    alignItems: 'center',
  },
  macroRowValue: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  macroRowLabelRow: { flexDirection: 'row', alignItems: 'center', marginTop: 3 },
  dotSmall: { width: 6, height: 6, borderRadius: 3, marginRight: 4 },
  macroRowLabel: { fontFamily: fonts.regular, fontSize: 11, color: colors.textMuted },

  verdict: { borderRadius: radius.xl, padding: 20, marginBottom: 20 },
  verdictGood: { backgroundColor: colors.mint },
  verdictBad: { backgroundColor: colors.dangerSoft },
  verdictHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  verdictIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  verdictTitle: { fontFamily: fonts.bold, fontSize: 19, letterSpacing: -0.3 },

  option: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 14,
  },
  optionSelected: { backgroundColor: colors.forest, borderColor: colors.forest },
  optionIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionIconSelected: { backgroundColor: 'rgba(250, 246, 238, 0.16)' },
  optionText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  optionDesc: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.textMuted, marginTop: 3 },
  optionCheck: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionCheckSelected: { backgroundColor: colors.onDark, borderColor: colors.onDark },
});
