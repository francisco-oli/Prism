import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { saveFoodEntry } from '../storage';
import { Button, MacroGrid, ScreenHeader, VerdictCard } from '../components/ui';
import { colors, radius, type } from '../theme';

export default function ProductOverviewScreen({ route, navigation }: any) {
  const { product } = route.params;

  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  const handleSaveFood = async () => {
    setIsSaving(true);
    try {
      await saveFoodEntry({
        name: product.name,
        calories: product.calories,
        protein_g: product.protein_g,
        carbs_g: product.carbs_g,
        fat_g: product.fat_g,
        ingredients: product.ingredients,
        aiAnalysis: product.aiAnalysis,
        isRecommended: product.isRecommended,
        category: product.category,
        subcategory: product.subcategory,
      });
      setIsSaved(true);
    } catch (err) {
      console.error('Failed to save to device storage:', err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        <ScreenHeader eyebrow="Product overview" title={product.name} />

        <VerdictCard isRecommended={product.isRecommended} analysis={product.aiAnalysis} />

        <MacroGrid macros={product} />

        {product.ingredients && product.ingredients.length > 0 && (
          <View style={styles.ingredientsSection}>
            <Text style={styles.sectionTitle}>Ingredients</Text>
            <Text style={styles.ingredientsText}>{product.ingredients.join(', ')}</Text>
          </View>
        )}

        <View style={styles.buttonColumn}>
          <Button
            title={isSaved ? 'Saved to my foods' : 'Save to my foods'}
            icon={isSaved ? 'checkmark' : 'bookmark-outline'}
            onPress={handleSaveFood}
            loading={isSaving}
            disabled={isSaved}
          />
          <Button
            title="Find alternatives"
            variant="secondary"
            icon="swap-horizontal"
            onPress={() => navigation.navigate('Alternatives', { product })}
          />
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingHorizontal: 24, paddingBottom: 40, paddingTop: 4 },
  ingredientsSection: {
    backgroundColor: colors.cream,
    borderRadius: radius.lg,
    padding: 18,
    marginBottom: 24,
  },
  sectionTitle: { ...type.eyebrow, marginBottom: 8 },
  ingredientsText: { ...type.body, fontSize: 14, lineHeight: 21, color: colors.textMuted },
  buttonColumn: { gap: 12 },
});
