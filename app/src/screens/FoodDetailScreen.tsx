import React from 'react';
import { StyleSheet, Text, View, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MacroGrid, ScreenHeader, VerdictCard } from '../components/ui';
import { colors, radius, type } from '../theme';

export default function FoodDetailScreen({ route }: any) {
  const { food } = route.params;

  const date = new Date(food.date).toLocaleDateString(undefined, {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  });
  const time = new Date(food.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const name = food.name

  return (
    <SafeAreaView style={styles.container} edges={['bottom', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        <ScreenHeader eyebrow={`${date} · ${time}`} title={name} />

        <MacroGrid macros={food} />

        {food.ingredients && food.ingredients.length > 0 && (
          <View style={styles.ingredientsSection}>
            <Text style={styles.sectionTitle}>Ingredients</Text>
            <Text style={styles.ingredientsText}>{food.ingredients.join(', ')}</Text>
          </View>
        )}

        {food.aiAnalysis && (
          <VerdictCard isRecommended={food.isRecommended} analysis={food.aiAnalysis} />
        )}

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
    marginBottom: 20,
  },
  sectionTitle: { ...type.eyebrow, marginBottom: 8 },
  ingredientsText: { ...type.body, fontSize: 14, lineHeight: 21, color: colors.textMuted },
});
