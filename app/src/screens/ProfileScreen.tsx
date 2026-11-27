import React, { useState, useCallback } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TouchableOpacity, 
  ScrollView, 
  Platform,
  Alert
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { getUserProfile, saveUserProfile, UserProfile } from '../storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, OptionCard, ScreenHeader } from '../components/ui';
import { ACTIVITY_OPTIONS, DEPTH_OPTIONS, GOAL_OPTIONS } from '../options';
import { colors, fonts, radius, shadow, type } from '../theme';

export default function ProfileScreen() {
  // Full profile state to ensure we don't overwrite unrelated data (like name or macros)
  const [fullProfile, setFullProfile] = useState<Partial<UserProfile>>({});
  
  const [language, setLanguage] = useState<string>('English');
  const [goals, setGoals] = useState<string[]>([]);
  const [activityLevel, setActivityLevel] = useState<string>('Active');
  const [explanationDepth, setExplanationDepth] = useState<string>('Give me some context');

  const [isGoalsExpanded, setIsGoalsExpanded] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useFocusEffect(
    useCallback(() => {
      const loadData = async () => {
        const profile = await getUserProfile();
        if (profile) {
          setFullProfile(profile);
          setLanguage(profile.language || 'English');
          setGoals(profile.goals || []);
          setActivityLevel(profile.activityLevel || 'Active');
          setExplanationDepth(profile.explanationDepth || 'Give me some context');
        }
      };
      loadData();
    }, [])
  );

  const toggleGoal = (goal: string) => {
    if (goals.includes(goal)) {
      setGoals(goals.filter(g => g !== goal));
    } else {
      setGoals([...goals, goal]);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await saveUserProfile({
        ...fullProfile, // Keep name, macros, and onboarding flags intact
        language,
        goals,
        activityLevel,
        explanationDepth
      });
      Alert.alert("Success", "Your preferences have been updated!");
    } catch (error) {
      Alert.alert("Error", "Could not save your preferences.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        
        <ScreenHeader eyebrow="Profile" title="Your preferences" />

        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{(fullProfile.name || 'U').charAt(0).toUpperCase()}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.profileName}>{fullProfile.name || 'User'}</Text>
            <Text style={styles.profileMeta}>{activityLevel} · {goals.length} {goals.length === 1 ? 'goal' : 'goals'}</Text>
          </View>
        </View>

        <View style={styles.cardSection}>
          <Text style={styles.sectionLabel}>Language</Text>
          <View style={styles.languageRow}>
            {[
              { id: 'English', flag: '🇬🇧' },
              { id: 'Português', flag: '🇵🇹' },
            ].map(lang => {
              const isSelected = language === lang.id;
              return (
                <TouchableOpacity 
                  key={lang.id}
                  style={[styles.langButton, isSelected && styles.langButtonActive]}
                  onPress={() => setLanguage(lang.id)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.langIcon}>{lang.flag}</Text>
                  <Text style={[styles.langText, isSelected && styles.textOnDark]}>{lang.id}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <TouchableOpacity
          style={[styles.accordionHeader, isGoalsExpanded && styles.accordionHeaderExpanded]} 
          onPress={() => setIsGoalsExpanded(!isGoalsExpanded)}
          activeOpacity={0.8}
        >
          <View style={styles.accordionTitleRow}>
            <View style={styles.accordionIcon}>
              <Ionicons name="flag-outline" size={20} color={colors.forest} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.accordionTitle}>Edit my goals</Text>
              <Text style={styles.accordionSubtitle}>Goals, activity and explanation depth</Text>
            </View>
            <Ionicons name={isGoalsExpanded ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textMuted} />
          </View>
        </TouchableOpacity>

        {isGoalsExpanded && (
          <View style={styles.accordionContent}>

            <Text style={styles.sectionLabelSmall}>My goals</Text>
            <View style={styles.optionsList}>
              {GOAL_OPTIONS.map(item => (
                <OptionCard
                  key={item.id}
                  label={item.id}
                  icon={item.icon}
                  selected={goals.includes(item.id)}
                  onPress={() => toggleGoal(item.id)}
                />
              ))}
            </View>

            <Text style={styles.sectionLabelSmall}>Activity level</Text>
            <View style={styles.optionsList}>
              {ACTIVITY_OPTIONS.map(item => (
                <OptionCard
                  key={item.id}
                  label={item.id}
                  icon={item.icon}
                  selected={activityLevel === item.id}
                  onPress={() => setActivityLevel(item.id)}
                />
              ))}
            </View>

            <Text style={styles.sectionLabelSmall}>Explanation depth</Text>
            <View style={styles.optionsList}>
              {DEPTH_OPTIONS.map(item => (
                <OptionCard
                  key={item.id}
                  label={item.id}
                  icon={item.icon}
                  selected={explanationDepth === item.id}
                  onPress={() => setExplanationDepth(item.id)}
                />
              ))}
            </View>

          </View>
        )}

        {/* Spacing for sticky button */}
        <View style={{ height: 100 }} />
      </ScrollView>

      <View style={styles.stickyFooter}>
        <Button title={isSaving ? 'Saving...' : 'Save changes'} onPress={handleSave} disabled={isSaving} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingHorizontal: 24, paddingTop: 20 },

  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: 18,
    gap: 14,
    marginBottom: 16,
    ...shadow,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.forest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontFamily: fonts.bold, fontSize: 22, color: colors.onDark },
  profileName: { ...type.heading },
  profileMeta: { ...type.caption, marginTop: 2 },
  
  cardSection: { backgroundColor: colors.mint, borderRadius: radius.xl, padding: 18, marginBottom: 16 },
  sectionLabel: { ...type.eyebrow, marginBottom: 14 },
  
  languageRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  langButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
  },
  langButtonActive: { backgroundColor: colors.forest },
  langIcon: { fontSize: 18, marginRight: 8 },
  langText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  textOnDark: { color: colors.onDark },
  
  accordionHeader: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: 18, marginBottom: 16, ...shadow },
  accordionHeaderExpanded: { marginBottom: 0 },
  accordionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  accordionIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accordionTitle: { fontFamily: fonts.semibold, fontSize: 16, color: colors.text },
  accordionSubtitle: { ...type.caption, marginTop: 2 },
  
  accordionContent: { paddingVertical: 20 },
  sectionLabelSmall: { ...type.eyebrow, marginBottom: 12, marginTop: 4 },
  optionsList: { gap: 10, marginBottom: 24 },

  stickyFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    paddingBottom: Platform.OS === 'ios' ? 24 : 16,
    paddingTop: 10,
    backgroundColor: 'rgba(250, 246, 238, 0.94)',
  },
});
