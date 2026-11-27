import React, { useState, useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import 'react-native-gesture-handler';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator, StackNavigationOptions } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import {
  useFonts,
  Sora_400Regular,
  Sora_500Medium,
  Sora_600SemiBold,
  Sora_700Bold,
  Sora_800ExtraBold,
} from '@expo-google-fonts/sora';

import HomeScreen from './src/screens/HomeScreen';
import LogFoodScreen from './src/screens/LogFoodScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import FoodDetailScreen from './src/screens/FoodDetailScreen';
import ProductOverviewScreen from './src/screens/ProductOverviewScreen';
import AlternativesScreen from './src/screens/AlternativesScreen';
import OnboardingScreen from './src/screens/OnboardingScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import Logo from './src/components/Logo';
import { getUserProfile } from './src/storage';
import { colors, fonts } from './src/theme';


const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

const navTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: colors.background, primary: colors.forest, text: colors.text },
};

// Pushed screens: a plain cream header with only a back arrow
const pushedScreenOptions: StackNavigationOptions = {
  headerShown: true,
  headerTitle: '',
  headerBackTitle: 'Back',
  headerBackTitleStyle: { fontFamily: fonts.medium, fontSize: 15 },
  headerStyle: { backgroundColor: colors.background, elevation: 0, shadowOpacity: 0 },
  headerTintColor: colors.forest,
};

function TabNavigator() {
  return (
    <Tab.Navigator
      initialRouteName="Home"
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'home';
          if (route.name === 'Home') iconName = focused ? 'home' : 'home-outline';
          else if (route.name === 'LogFood') iconName = focused ? 'scan' : 'scan-outline';
          else if (route.name === 'History') iconName = focused ? 'time' : 'time-outline';
          else if (route.name === 'Profile') iconName = focused ? 'person' : 'person-outline';
          return <Ionicons name={iconName} size={22} color={color} />;
        },
        tabBarActiveTintColor: colors.forest,
        tabBarInactiveTintColor: colors.textFaint,
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 11 },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          paddingTop: 6,
          height: 64,
        },
        headerShown: false,
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ tabBarLabel: 'Home' }} />
      <Tab.Screen name="LogFood" component={LogFoodScreen} options={{ tabBarLabel: 'Scan' }} />
      <Tab.Screen name="History" component={HistoryScreen} options={{ tabBarLabel: 'History' }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ tabBarLabel: 'Profile' }} />
    </Tab.Navigator>
  );
}

export default function App() {
  const [isReady, setIsReady] = useState(false);
  const [hasOnboarded, setHasOnboarded] = useState(false);
  const [fontsLoaded, fontError] = useFonts({
    Sora_400Regular,
    Sora_500Medium,
    Sora_600SemiBold,
    Sora_700Bold,
    Sora_800ExtraBold,
  });

  useEffect(() => {
    const checkOnboarding = async () => {
      const profile = await getUserProfile();

      // if (profile && profile.hasOnboarded) {
      //   setHasOnboarded(true);
      // }

      setIsReady(true);
    };
    checkOnboarding();
  }, []);

  // If the fonts fail to load, carry on with the system font rather than hang here
  if (!isReady || (!fontsLoaded && !fontError)) {
    return (
      <View style={styles.loading}>
        <Logo variant="icon" height={96} />
        <ActivityIndicator size="small" color={colors.forest} style={{ marginTop: 24 }} />
      </View>
    );
  }

  if (!hasOnboarded) {
    return <OnboardingScreen onComplete={() => setHasOnboarded(true)} />;
  }

  return (
    <NavigationContainer theme={navTheme}>
      <Stack.Navigator>
        <Stack.Screen
          name="Tabs"
          component={TabNavigator}
          options={{ headerShown: false }}
        />
        <Stack.Screen name="FoodDetail" component={FoodDetailScreen} options={pushedScreenOptions} />
        <Stack.Screen name="ProductOverview" component={ProductOverviewScreen} options={pushedScreenOptions} />
        <Stack.Screen name="Alternatives" component={AlternativesScreen} options={pushedScreenOptions} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' },
});
