// Profile choices shared by onboarding and the profile screen. The `id` strings are
// sent to the backend and feed the cache key, so don't rename them.
import { Ionicons } from '@expo/vector-icons';

type IconName = keyof typeof Ionicons.glyphMap;

export interface ProfileOption {
  id: string;
  icon: IconName;
  desc?: string;
}

export const GOAL_OPTIONS: ProfileOption[] = [
  { id: 'Eat more balanced meals', icon: 'nutrition-outline' },
  { id: 'Build muscle', icon: 'barbell-outline' },
  { id: 'Lose body fat', icon: 'trending-down-outline' },
  { id: 'Feel fuller', icon: 'restaurant-outline' },
  { id: 'Understand nutrition better', icon: 'bulb-outline' },
];

export const ACTIVITY_OPTIONS: ProfileOption[] = [
  { id: 'Mostly sedentary', icon: 'leaf-outline', desc: 'Mostly sitting, little intentional exercise.' },
  { id: 'Lightly active', icon: 'walk-outline', desc: 'I walk regularly and/or exercise occasionally.' },
  { id: 'Active', icon: 'bicycle-outline', desc: 'I exercise several times a week.' },
  { id: 'Very active', icon: 'flame-outline', desc: 'I train frequently or have a physically demanding lifestyle.' },
  { id: 'Highly active', icon: 'trophy-outline', desc: 'Training/performance is a major part of my life.' },
];

export const DEPTH_OPTIONS: ProfileOption[] = [
  { id: 'Keep it simple', icon: 'flash-outline' },
  { id: 'Give me some context', icon: 'chatbubble-ellipses-outline' },
  { id: 'Give me the hidden details', icon: 'search-outline' },
];
