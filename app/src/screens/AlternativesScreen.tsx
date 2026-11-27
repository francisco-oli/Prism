import React, { useCallback, useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  LayoutAnimation,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Alternative, findAlternatives } from '../api';
import { getUserProfile, saveFoodEntry } from '../storage';
import { Button, Chip, MacroRow, ScreenHeader } from '../components/ui';
import { colors, fonts, radius, shadow, type } from '../theme';

// "en:sweetened-beverages" -> "Sweetened beverages"
const formatTag = (tag?: string | null) => {
  if (!tag) return 'Unknown';
  const text = tag.replace(/^[a-z]{2}:/, '').replace(/-/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
};

function AlternativeCard({ alternative }: { alternative: Alternative }) {
  const [expanded, setExpanded] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const { macros } = alternative;

  const toggle = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded(!expanded);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await saveFoodEntry({
        name: alternative.name,
        calories: macros.calories,
        protein_g: macros.protein_g,
        carbs_g: macros.carbs_g,
        fat_g: macros.fat_g,
        ingredients: [],
        aiAnalysis: alternative.reason,
        isRecommended: true,
        category: alternative.category || undefined,
        subcategory: alternative.subcategory || undefined,
      });
      setIsSaved(true);
    } catch (err) {
      console.error('Failed to save alternative:', err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <View style={styles.card}>
      <TouchableOpacity onPress={toggle} activeOpacity={0.8}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>{alternative.name}</Text>
          <View style={styles.chevron}>
            <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={colors.forest} />
          </View>
        </View>

        <MacroRow macros={macros} />
        <Text style={styles.perUnit}>per 100 g · {macros.sugar_g} g sugar</Text>
      </TouchableOpacity>

      {expanded && (
        <View style={styles.details}>
          <View style={styles.tagRow}>
            <Chip label={formatTag(alternative.category)} icon="grid-outline" tone="cream" />
            <Chip label={formatTag(alternative.subcategory)} icon="pricetag-outline" tone="cream" />
          </View>

          <Text style={styles.detailLabel}>Why it's a better fit</Text>
          <Text style={styles.reasonText}>{alternative.reason}</Text>

          <Button
            title={isSaved ? 'Saved to my foods' : 'Save to my foods'}
            icon={isSaved ? 'checkmark' : 'bookmark-outline'}
            onPress={handleSave}
            loading={isSaving}
            disabled={isSaved}
          />
        </View>
      )}
    </View>
  );
}

export default function AlternativesScreen({ route }: any) {
  const { product } = route.params;

  const [alternatives, setAlternatives] = useState<Alternative[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setAlternatives(null);
    setError(null);
    try {
      const userProfile = await getUserProfile();
      const result = await findAlternatives({
        name: product.name,
        calories: product.calories,
        protein_g: product.protein_g,
        carbs_g: product.carbs_g,
        fat_g: product.fat_g,
        ingredients: product.ingredients || [],
        userProfile,
        // Blank for manual entries; undefined is left out of the JSON, so the backend gets None
        category: product.category || undefined,
        subcategory: product.subcategory || undefined,
      });
      setAlternatives(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to find alternatives.');
    }
  }, [product]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <SafeAreaView style={styles.container} edges={['bottom', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <ScreenHeader eyebrow="Alternatives to" title={product.name} />

        {!alternatives && !error && (
          <View style={styles.centered}>
            <View style={styles.loadingBadge}>
              <ActivityIndicator size="large" color={colors.forest} />
            </View>
            <Text style={styles.loadingText}>Finding healthier options for you…</Text>
            <Text style={styles.loadingHint}>This can take a minute or two.</Text>
          </View>
        )}

        {error && (
          <View style={styles.centered}>
            <Ionicons name="cloud-offline-outline" size={36} color={colors.danger} />
            <Text style={styles.errorText}>{error}</Text>
            <Button title="Try again" icon="refresh" onPress={load} style={styles.retryButton} />
          </View>
        )}

        {alternatives && alternatives.length === 0 && (
          <Text style={styles.loadingText}>No alternatives found for this food.</Text>
        )}

        {alternatives?.map((alternative, index) => (
          <AlternativeCard key={`${alternative.name}-${index}`} alternative={alternative} />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingHorizontal: 24, paddingBottom: 40, paddingTop: 4 },
  centered: { alignItems: 'center', paddingVertical: 40 },
  loadingBadge: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: { ...type.heading, fontSize: 16, marginTop: 20, textAlign: 'center' },
  loadingHint: { ...type.caption, marginTop: 6 },
  errorText: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 22, color: colors.danger, textAlign: 'center', marginTop: 12, marginBottom: 20 },
  retryButton: { alignSelf: 'stretch' },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 18, marginBottom: 14, ...shadow },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  cardTitle: { flex: 1, fontFamily: fonts.semibold, fontSize: 17, lineHeight: 23, color: colors.text, marginRight: 10 },
  chevron: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  perUnit: { ...type.caption, fontSize: 12, color: colors.textFaint, marginTop: 10, textAlign: 'right' },
  details: { borderTopWidth: 1, borderTopColor: colors.border, marginTop: 14, paddingTop: 16 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  detailLabel: { ...type.eyebrow, marginBottom: 6 },
  reasonText: { ...type.body, marginBottom: 18 },
});
