import React, { useState, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation, NavigationProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { getFoodHistory, deleteFoodEntry, FoodEntry } from '../storage';
import { Chip, MacroRow, ScreenHeader } from '../components/ui';
import Logo from '../components/Logo';
import { colors, fonts, radius, shadow, type } from '../theme';

type RootStackParamList = {
  FoodDetail: { food: FoodEntry };
};

export default function HistoryScreen() {
  const [history, setHistory] = useState<FoodEntry[]>([]);
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();

  useFocusEffect(
    useCallback(() => {
      const loadHistory = async () => {
        const savedFoods = await getFoodHistory();

        savedFoods.sort((a, b) => {
          const nameA = a.name || 'Unnamed Food';
          const nameB = b.name || 'Unnamed Food';
          return nameA.localeCompare(nameB);
        });

        setHistory(savedFoods);
      };
      loadHistory();
    }, [])
  );

  const handleDelete = (id: string, name: string) => {
    Alert.alert(
      "Forget Food ?",
      `Are you sure you want to remove "${name}" from your history?`,
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        {
          text: "Remove",
          style: "destructive", // Renders as a red/destructive action on iOS
          onPress: async () => {
            await deleteFoodEntry(id);
            setHistory(prev => prev.filter(item => item.id !== id));
          }
        }
      ]
    );
  };

  const renderItem = ({ item }: { item: FoodEntry }) => {
    const dateSubtitle = new Date(item.date).toLocaleDateString(undefined, {
      month: 'short', day: 'numeric', year: 'numeric'
    });

    return (
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => navigation.navigate('FoodDetail', { food: item })}
        onLongPress={() => handleDelete(item.id, item.name || 'Unnamed Food')}
      >
        <View style={styles.card}>

          <View style={styles.cardHeader}>
            <View style={styles.titleContainer}>
              <Text style={styles.foodNameText} numberOfLines={1}>
                {item.name || 'Unnamed Food'}
              </Text>
              <Text style={styles.dateSubtitle}>{dateSubtitle}</Text>
            </View>

            {item.isRecommended ? (
              <Chip label="Good fit" icon="heart" tone="green" />
            ) : (
              <Chip label="Not ideal" icon="alert-circle" tone="danger" />
            )}
          </View>

          <MacroRow macros={item} />

        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <ScreenHeader eyebrow="Your foods" title="History" subtitle={history.length > 0 ? 'Tap for details, hold to remove.' : undefined} />
      </View>

      {history.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Logo variant="monoSymbol" height={72} color={colors.sage} />
          <Text style={styles.emptyTitle}>Nothing here yet</Text>
          <Text style={styles.emptyText}>Foods you save after a scan will show up here.</Text>
        </View>
      ) : (
        <FlatList
          data={history}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { paddingHorizontal: 24, paddingTop: 20 },
  listContent: { paddingHorizontal: 24, paddingBottom: 40 },

  card: { padding: 18, borderRadius: radius.lg, marginBottom: 14, backgroundColor: colors.surface, ...shadow },

  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 },
  titleContainer: { flex: 1, paddingRight: 10 },
  foodNameText: { fontFamily: fonts.semibold, fontSize: 17, color: colors.text, marginBottom: 3 },
  dateSubtitle: { ...type.caption, fontSize: 12, color: colors.textFaint },

  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40, paddingBottom: 60 },
  emptyTitle: { ...type.heading, marginTop: 20 },
  emptyText: { ...type.caption, fontSize: 15, lineHeight: 22, textAlign: 'center', marginTop: 6 },
});
