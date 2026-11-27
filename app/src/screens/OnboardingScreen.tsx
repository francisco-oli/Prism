import React, { useState } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TouchableOpacity, 
  ScrollView, 
  Platform,
  TextInput,
  KeyboardAvoidingView
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { saveUserProfile } from '../storage';
import Logo from '../components/Logo';
import { Button, OptionCard } from '../components/ui';
import { ACTIVITY_OPTIONS, DEPTH_OPTIONS, GOAL_OPTIONS } from '../options';
import { colors, fonts, radius, type } from '../theme';


interface OnboardingProps {
  onComplete: () => void;
}

export default function OnboardingScreen({ onComplete }: OnboardingProps) {
  const [currentStep, setCurrentStep] = useState(0);

  const [language, setLanguage] = useState<string | null>(null);
  const [name, setName] = useState(''); 
  const [goals, setGoals] = useState<string[]>([]);
  const [activityLevel, setActivityLevel] = useState<string | null>(null);
  const [explanationDepth, setExplanationDepth] = useState<string | null>(null);

  const handleNext = () => {
    if (currentStep < 4) { 
      setCurrentStep(currentStep + 1);
    } else if (currentStep === 4) {
      finishOnboarding();
    }
  };

  const finishOnboarding = async () => {
    try {
      await saveUserProfile({
        name: name.trim() || 'User', 
        language: language || 'English',
        goals: goals,
        activityLevel: activityLevel || 'Active',
        explanationDepth: explanationDepth || 'Give me some context',
        dailyCalories: 2000,
        dailyProtein: 150,
        dailyCarbs: 200,
        dailyFat: 65,
        hasOnboarded: true,
      });
      // Move to the final "Nice to meet you" screen instead of closing immediately
      setCurrentStep(5); 
    } catch (err) {
      console.error('Error saving onboarding data', err);
    }
  };

  const toggleGoal = (goal: string) => {
    if (goals.includes(goal)) {
      setGoals(goals.filter(g => g !== goal));
    } else {
      setGoals([...goals, goal]);
    }
  };


  const renderProgressBar = () => (
    <View style={styles.progressContainer}>
      {[1, 2, 3, 4].map(step => (
        <View key={step} style={[styles.progressDot, currentStep >= step && currentStep < 5 ? styles.progressActive : null]} />
      ))}
    </View>
  );

  const renderWelcome = () => (
    <View style={styles.stepContainer}>
      <View style={styles.welcomeHeader}>
        <Logo variant="stacked" height={190} />
        <Text style={styles.tagline}>Small steps.{'\n'}Better nutrition.</Text>
        <Text style={styles.welcomeSubtitle}>
          Your personal guide to eating well, feeling great, and understanding food.
        </Text>
      </View>

      <Text style={styles.sectionLabel}>Choose your language</Text>
      
      {/* We reduce the bottom margin here so the note fits nicely below it */}
      <View style={[styles.languageRow, language === 'Português' ? { marginBottom: 16 } : {}]}>
        {[
          { id: 'English', flag: '🇬🇧' },
          { id: 'Português', flag: '🇵🇹' },
        ].map(lang => {
          const isSelected = language === lang.id;
          return (
            <TouchableOpacity 
              key={lang.id}
              style={[styles.languageCard, isSelected && styles.cardActive]}
              onPress={() => setLanguage(lang.id)}
              activeOpacity={0.85}
            >
              <Text style={styles.flagIcon}>{lang.flag}</Text>
              <Text style={[styles.cardTitle, isSelected && styles.textOnDark]}>{lang.id}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {language === 'Português' && (
        <View style={styles.portugueseNoticeBox}>
          <Text style={styles.portugueseNoticeText}>
            Nesta versão antecipada, o Português está disponível apenas nas informações dos produtos. A tradução completa do menu estará disponível em breve.
          </Text>
        </View>
      )}

      <Button title="Get started" icon="arrow-forward" onPress={handleNext} disabled={!language} style={styles.nextButton} />
    </View>
  );

  const renderStep1 = () => (
    <View style={styles.stepContainer}>
      {renderProgressBar()}
      <Text style={styles.stepIndicator}>Step 1 of 4</Text>
      <Text style={styles.stepTitle}>What should we call you?</Text>
      <Text style={styles.stepSubtitle}>Your preferred name or nickname.</Text>

      <TextInput 
        style={styles.textInputFull} 
        value={name} 
        onChangeText={setName} 
        placeholder="e.g. Alex" 
        placeholderTextColor={colors.textFaint}
        autoFocus
      />

      <Button title="Continue" icon="arrow-forward" onPress={handleNext} disabled={!name.trim()} style={styles.nextButton} />
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContainer}>
      {renderProgressBar()}
      <Text style={styles.stepIndicator}>Step 2 of 4</Text>
      <Text style={styles.stepTitle}>What are you hoping food can help you with?</Text>
      <Text style={styles.stepSubtitle}>Pick one or more.</Text>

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

      <Button title="Continue" icon="arrow-forward" onPress={handleNext} disabled={goals.length === 0} style={styles.nextButton} />
    </View>
  );

  const renderStep3 = () => (
    <View style={styles.stepContainer}>
      {renderProgressBar()}
      <Text style={styles.stepIndicator}>Step 3 of 4</Text>
      <Text style={styles.stepTitle}>How active are you on a typical week?</Text>
      <Text style={styles.stepSubtitle}>Pick the one closest to you.</Text>

      <View style={styles.optionsList}>
        {ACTIVITY_OPTIONS.map(item => (
          <OptionCard
            key={item.id}
            label={item.id}
            icon={item.icon}
            description={item.desc}
            selected={activityLevel === item.id}
            onPress={() => setActivityLevel(item.id)}
          />
        ))}
      </View>

      <Button title="Continue" icon="arrow-forward" onPress={handleNext} disabled={!activityLevel} style={styles.nextButton} />
    </View>
  );

  const renderStep4 = () => (
    <View style={styles.stepContainer}>
      {renderProgressBar()}
      <Text style={styles.stepIndicator}>Step 4 of 4</Text>
      <Text style={styles.stepTitle}>How do you want us to explain things?</Text>
      <Text style={styles.stepSubtitle}>We'll adjust how deep we go on each topic.</Text>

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

      <Button title="Complete setup" icon="checkmark" onPress={handleNext} disabled={!explanationDepth} style={styles.nextButton} />
    </View>
  );

  const renderStep5 = () => (
    <View style={[styles.stepContainer, styles.doneContainer]}>
      <View style={styles.doneBadge}>
        <Logo variant="monoSymbol" height={88} color={colors.onDark} />
      </View>
      <Text style={styles.welcomeTitle}>Nice to meet you,</Text>
      <Text style={[styles.welcomeTitle, { color: colors.leaf }]}>{name.trim() || 'User'}!</Text>
      <Text style={[styles.welcomeSubtitle, { marginTop: 12 }]}>
        Your profile is all set. Let's start with your first food.
      </Text>

      <Button title="Go to dashboard" icon="arrow-forward" onPress={onComplete} style={[styles.nextButton, { width: '100%', marginTop: 48 }]} />
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {currentStep === 0 && renderWelcome()}
          {currentStep === 1 && renderStep1()}
          {currentStep === 2 && renderStep2()}
          {currentStep === 3 && renderStep3()}
          {currentStep === 4 && renderStep4()}
          {currentStep === 5 && renderStep5()} 
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingHorizontal: 24, paddingBottom: 32, paddingTop: 20, flexGrow: 1 },
  stepContainer: { flex: 1 },

  progressContainer: { flexDirection: 'row', justifyContent: 'center', marginBottom: 28, gap: 6 },
  progressDot: { width: 12, height: 6, borderRadius: 3, backgroundColor: colors.mintStrong },
  progressActive: { width: 28, backgroundColor: colors.forest },

  welcomeHeader: { alignItems: 'center', marginTop: 24, marginBottom: 36 },
  tagline: { ...type.display, fontSize: 28, lineHeight: 36, textAlign: 'center', marginTop: 28 },
  welcomeTitle: { ...type.display, textAlign: 'center' },
  welcomeSubtitle: { ...type.caption, fontSize: 15, lineHeight: 23, textAlign: 'center', marginTop: 12, paddingHorizontal: 12 },
  
  sectionLabel: { ...type.eyebrow, color: colors.textFaint, textAlign: 'center', marginBottom: 16 },
  
  stepIndicator: { ...type.eyebrow, marginBottom: 8 },
  stepTitle: { ...type.title, fontSize: 28, lineHeight: 36, marginBottom: 8 },
  stepSubtitle: { ...type.caption, fontSize: 15, marginBottom: 24 },

  languageRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 14, marginBottom: 36 },
  optionsList: { gap: 10, marginBottom: 32 },

  textInputFull: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingHorizontal: 20,
    paddingVertical: 18,
    fontFamily: fonts.medium,
    fontSize: 18,
    color: colors.text,
    marginTop: 8,
    marginBottom: 32,
  },
  languageCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    padding: 20,
    alignItems: 'center',
    minHeight: 120,
    justifyContent: 'center',
  },
  cardActive: { backgroundColor: colors.forest, borderColor: colors.forest },
  flagIcon: { fontSize: 32, marginBottom: 10 },
  cardTitle: { fontFamily: fonts.semibold, fontSize: 16, color: colors.text },
  textOnDark: { color: colors.onDark },

  nextButton: { marginTop: 'auto' },

  doneContainer: { justifyContent: 'center', alignItems: 'center', marginTop: 40 },
  doneBadge: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: colors.forest,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
  },

  portugueseNoticeBox: {
    backgroundColor: colors.mint,
    padding: 16,
    borderRadius: radius.md,
    marginBottom: 24,
  },
  portugueseNoticeText: {
    fontFamily: fonts.medium,
    color: colors.forest,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
  },
});
