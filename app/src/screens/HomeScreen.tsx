import React, { useState, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  StatusBar
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { getFoodHistory, getUserProfile } from '../storage';
import Logo from '../components/Logo';
import { colors, fonts, radius, shadow, type } from '../theme';

const TIPS = [
  'Try adding more fruit to your day.',
  'A glass of water before a meal helps you notice when you are full.',
  'Pair carbs with protein to stay full for longer.',
  'Colourful plates usually mean a wider mix of nutrients.',
  'Check the sugar line on drinks: it adds up fast.',
];

const greetingFor = (hour: number) =>
  hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

const isToday = (iso: string) => new Date(iso).toDateString() === new Date().toDateString();

export default function HomeScreen({ navigation }: any) {
  const [userName, setUserName] = useState('User');
  const [dailyGoal, setDailyGoal] = useState(2000);
  const [loggedToday, setLoggedToday] = useState(0);
  const [tipIndex, setTipIndex] = useState(() => new Date().getDate() % TIPS.length);

  useFocusEffect(
    useCallback(() => {
      const loadProfile = async () => {
        const [profile, history] = await Promise.all([getUserProfile(), getFoodHistory()]);
        if (profile && profile.name) {
          setUserName(profile.name);
        }
        if (profile?.dailyCalories) setDailyGoal(profile.dailyCalories);
        setLoggedToday(
          history.filter((f) => isToday(f.date)).reduce((sum, f) => sum + (Number(f.calories) || 0), 0)
        );
      };
      loadProfile();
    }, [])
  );

  const progress = Math.min(loggedToday / dailyGoal, 1);
  const left = Math.max(Math.round(dailyGoal - loggedToday), 0);

  const quickActions: { label: string; icon: keyof typeof Ionicons.glyphMap; route: string }[] = [
    { label: 'Scan food', icon: 'scan-outline', route: 'LogFood' },
    { label: 'History', icon: 'time-outline', route: 'History' },
    { label: 'My goals', icon: 'flag-outline', route: 'Profile' },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Logo variant="horizontal" height={40} style={styles.logo} />

        <View style={styles.header}>
          <Text style={type.display}>{greetingFor(new Date().getHours())},{'\n'}{userName}!</Text>
          <Text style={styles.subtitle}>Nourish your day, one choice at a time.</Text>
        </View>

        <View style={styles.goalCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.goalLabel}>Your daily goal</Text>
            <Text style={styles.goalValue}>
              {dailyGoal.toLocaleString()} <Text style={styles.goalUnit}>kcal</Text>
            </Text>
          </View>
          <Logo variant="monoSymbol" height={64} color={colors.onDark} style={styles.goalMascot} />
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
          </View>
          <View style={styles.goalFooter}>
            <Text style={styles.goalFootText}>{Math.round(loggedToday)} logged today</Text>
            <Text style={styles.goalFootText}>{left.toLocaleString()} left</Text>
          </View>
        </View>

        <View style={styles.streakCard}>
          <View style={styles.streakHeader}>
            <View style={styles.streakTitleRow}>
              <Ionicons name="flame" size={18} color={colors.coral} style={{ marginRight: 8 }} />
              <Text style={styles.streakTitle}>4-day streak</Text>
            </View>
            <Text style={styles.keepItUp}>Keep it up</Text>
          </View>
          <View style={styles.daysRow}>
            {['M', 'T', 'W', 'T'].map((day, index) => (
              <View key={`completed-${index}`} style={styles.dayContainer}>
                <View style={[styles.dayBox, styles.dayBoxCompleted]}>
                  <Ionicons name="checkmark" size={16} color={colors.onDark} />
                </View>
                <Text style={styles.dayLabel}>{day}</Text>
              </View>
            ))}
            <View style={styles.dayContainer}>
              <View style={[styles.dayBox, styles.dayBoxToday]} />
              <Text style={[styles.dayLabel, styles.dayLabelFaded]}>F</Text>
            </View>
            {['S', 'S'].map((day, index) => (
              <View key={`future-${index}`} style={styles.dayContainer}>
                <View style={[styles.dayBox, styles.dayBoxFuture]} />
                <Text style={[styles.dayLabel, styles.dayLabelFaded]}>{day}</Text>
              </View>
            ))}
          </View>
        </View>

        <Text style={styles.sectionTitle}>Quick actions</Text>
        <View style={styles.actionsRow}>
          {quickActions.map((action) => (
            <TouchableOpacity
              key={action.route}
              style={styles.action}
              activeOpacity={0.8}
              onPress={() => navigation.navigate(action.route)}
            >
              <View style={styles.actionIcon}>
                <Ionicons name={action.icon} size={24} color={colors.forest} />
              </View>
              <Text style={styles.actionLabel}>{action.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.tipCard} activeOpacity={0.85} onPress={() => setTipIndex((i) => (i + 1) % TIPS.length)}>
          <View style={styles.tipIcon}>
            <Ionicons name="bulb" size={20} color="#D9A62E" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.tipTitle}>Tip for you</Text>
            <Text style={styles.tipText}>{TIPS[tipIndex]}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 32 },
  logo: { marginBottom: 24, marginLeft: -4 },
  header: { marginBottom: 24 },
  subtitle: { ...type.caption, fontSize: 15, marginTop: 8 },

  goalCard: {
    backgroundColor: colors.forest,
    borderRadius: radius.xl,
    padding: 22,
    marginBottom: 16,
    flexDirection: 'row',
    flexWrap: 'wrap',
    ...shadow,
  },
  goalLabel: { fontFamily: fonts.medium, fontSize: 14, color: colors.onDarkMuted },
  goalValue: { fontFamily: fonts.bold, fontSize: 34, color: colors.onDark, marginTop: 6, letterSpacing: -0.8 },
  goalUnit: { fontFamily: fonts.medium, fontSize: 18, letterSpacing: 0 },
  goalMascot: { marginTop: -4 },
  progressTrack: {
    width: '100%',
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(250, 246, 238, 0.18)',
    marginTop: 18,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', borderRadius: 4, backgroundColor: colors.mintStrong },
  goalFooter: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  goalFootText: { fontFamily: fonts.regular, fontSize: 12, color: colors.onDarkMuted },

  streakCard: { backgroundColor: colors.mint, borderRadius: radius.xl, padding: 20, marginBottom: 28 },
  streakHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 },
  streakTitleRow: { flexDirection: 'row', alignItems: 'center' },
  streakTitle: { fontFamily: fonts.semibold, fontSize: 16, color: colors.text },
  keepItUp: { fontFamily: fonts.medium, fontSize: 13, color: colors.leaf },
  daysRow: { flexDirection: 'row', justifyContent: 'space-between' },
  dayContainer: { alignItems: 'center' },
  dayBox: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  dayBoxCompleted: { backgroundColor: colors.forest },
  dayBoxToday: { backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.leaf },
  dayBoxFuture: { backgroundColor: 'rgba(255, 255, 255, 0.6)' },
  dayLabel: { fontFamily: fonts.semibold, fontSize: 12, color: colors.forest },
  dayLabelFaded: { color: colors.textFaint },

  sectionTitle: { ...type.heading, marginBottom: 14 },
  actionsRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  action: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingVertical: 16,
    alignItems: 'center',
    ...shadow,
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  actionLabel: { fontFamily: fonts.medium, fontSize: 13, color: colors.text },

  tipCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.butter,
    borderRadius: radius.lg,
    padding: 16,
    gap: 14,
  },
  tipIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipTitle: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
  tipText: { ...type.caption, marginTop: 2 },
});
