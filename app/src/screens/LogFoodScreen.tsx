import React, { useState } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TextInput, 
  TouchableOpacity, 
  ActivityIndicator, 
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { analyzeFood } from '../api';
import { getUserProfile } from '../storage';
import { Button, ScreenHeader } from '../components/ui';
import { colors, fonts, macroColors, radius, shadow, type } from '../theme';

type RootStackParamList = {
  ProductOverview: {
    product: {
      name: string;
      calories: number;
      protein_g: number;
      carbs_g: number;
      fat_g: number;
      ingredients: string[];
      aiAnalysis: string;
      isRecommended: boolean;
      category: string;
      subcategory: string;
    };
  };
};

// Open Food Facts lists categories from general to specific, but the list also holds
// free-text tags that aren't in its taxonomy (e.g. "fr:Nutella"). The taxonomy API
// returns {} for those, and gives each real category's parents so that `category`
// is the actual parent of `subcategory` when the product sits in several branches.
const fetchProductCategories = async (hierarchy: string[] = []) => {
  try {
    if (hierarchy.length === 0) return { category: '', subcategory: '' };

    const response = await fetch(
      `https://world.openfoodfacts.org/api/v2/taxonomy?tagtype=categories&fields=name,parents&tags=${encodeURIComponent(hierarchy.join(','))}`
    );
    const taxonomy: Record<string, { parents?: string[] }> = await response.json();

    const known = hierarchy.filter((tag) => Object.keys(taxonomy[tag] || {}).length > 0);
    const subcategory = known[known.length - 1] || '';
    const parents = taxonomy[subcategory]?.parents || [];
    const broader = known.slice(0, -1);
    const category = [...broader].reverse().find((tag) => parents.includes(tag))
      || broader[broader.length - 1]
      || '';

    return { category, subcategory };
  } catch (err) {
    return { category: '', subcategory: '' };
  }
};

export default function LogFoodScreen() {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();

  const [foodName, setFoodName] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [ingredients, setIngredients] = useState('');
  const [category, setCategory] = useState('');
  const [subcategory, setSubcategory] = useState('');

  const [unknownMacros, setUnknownMacros] = useState(false);
  const [isFromBarcode, setIsFromBarcode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isManualExpanded, setIsManualExpanded] = useState(false);

  const [isScanning, setIsScanning] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();

  const resetForm = () => {
    setFoodName('');
    setCalories('');
    setProtein('');
    setCarbs('');
    setFat('');
    setIngredients('');
    setCategory('');
    setSubcategory('');
    setUnknownMacros(false);
    setIsFromBarcode(false); 
    setError(null);
    setIsManualExpanded(false);
  };

  const fetchProductData = async (barcode: string) => {
    try {
      setLoading(true);
      setIsScanning(false); 
      
      const response = await fetch(`https://world.openfoodfacts.org/api/v0/product/${barcode}.json`);
      const json = await response.json();

      if (json.status === 1 && json.product) {
        const p = json.product;
        const categories = await fetchProductCategories(p.categories_hierarchy);

        setFoodName(p.product_name || p.generic_name || '');
        setCalories(String(p.nutriments?.['energy-kcal_100g'] || 0));
        setProtein(String(p.nutriments?.proteins_100g || 0));
        setCarbs(String(p.nutriments?.carbohydrates_100g || 0));
        setFat(String(p.nutriments?.fat_100g || 0));
        setIngredients(p.ingredients_text || '');
        setCategory(categories.category);
        setSubcategory(categories.subcategory);

        setUnknownMacros(false);
        setIsFromBarcode(true);
        setIsManualExpanded(false);
        setError(null);
      } else {
        setError('Product not found in database. Please enter manually.');
      }
    } catch (err) {
      setError('Failed to fetch product data.');
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyze = async () => {
    if (!foodName && unknownMacros) {
      setError("Please enter a food name to search.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const userProfile = await getUserProfile();

      const scannedData = {
        name: foodName,
        calories: unknownMacros ? 0 : (parseInt(calories, 10) || 0),
        protein_g: unknownMacros ? 0 : (parseInt(protein, 10) || 0),
        carbs_g: unknownMacros ? 0 : (parseInt(carbs, 10) || 0),
        fat_g: unknownMacros ? 0 : (parseInt(fat, 10) || 0),
        ingredients: unknownMacros
          ? [foodName]
          : ingredients.split(',').map((item) => item.trim()).filter(Boolean),
        userProfile: userProfile,
        // Blank for manual entries; undefined is left out of the JSON, so the backend gets None
        category: category || undefined,
        subcategory: subcategory || undefined,
      };

      // @ts-ignore
      const data = await analyzeFood(scannedData);

      const finalName = foodName.trim() || 'Unnamed Food';
      const finalCalories = unknownMacros ? data.calories : (parseInt(calories, 10) || data.calories || 0);
      const finalProtein = unknownMacros ? data.protein_g : (parseInt(protein, 10) || data.protein_g || 0);
      const finalCarbs = unknownMacros ? data.carbs_g : (parseInt(carbs, 10) || data.carbs_g || 0);
      const finalFat = unknownMacros ? data.fat_g : (parseInt(fat, 10) || data.fat_g || 0);
      const finalIngredients = unknownMacros ? [finalName] : ingredients.split(',').map((item) => item.trim()).filter(Boolean);

      resetForm();
      setIsManualExpanded(false);

      navigation.navigate('ProductOverview', {
        product: {
          name: finalName,
          calories: finalCalories,
          protein_g: finalProtein,
          carbs_g: finalCarbs,
          fat_g: finalFat,
          ingredients: finalIngredients,
          aiAnalysis: data.sugar_translation,
          isRecommended: data.isRecommended,
          category,
          subcategory,
        }
      });
      
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Error connecting to server');
      }
    } finally {
      setLoading(false);
    }
  };

  
  if (isScanning) {
    if (!permission?.granted) {
      return (
        <SafeAreaView style={styles.permissionContainer}>
          <View style={styles.permissionIcon}>
            <Ionicons name="camera-outline" size={32} color={colors.forest} />
          </View>
          <Text style={[type.title, { textAlign: 'center' }]}>Camera access</Text>
          <Text style={styles.permissionText}>Prism needs your camera to read product barcodes.</Text>
          <Button title="Allow camera" onPress={requestPermission} style={styles.permissionButton} />
          <Button title="Cancel" variant="secondary" onPress={() => setIsScanning(false)} style={styles.permissionButton} />
        </SafeAreaView>
      );
    }
    return (
      <View style={styles.cameraContainer}>
        <CameraView 
          style={StyleSheet.absoluteFill}
          barcodeScannerSettings={{ barcodeTypes: ["ean13", "ean8", "upc_a", "upc_e"] }} 
          onBarcodeScanned={({ data }) => fetchProductData(data)} 
        />
        <View style={styles.cameraFrameWrap} pointerEvents="none">
          <View style={styles.cameraFrame} />
          <Text style={styles.cameraHint}>Line up the barcode inside the frame</Text>
        </View>
        <View style={styles.cameraOverlay}>
          <Button title="Cancel scan" variant="secondary" icon="close" iconPosition="left" onPress={() => setIsScanning(false)} />
        </View>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        
        <ScreenHeader eyebrow="Log food" title="What did you eat?" />

        {isFromBarcode ? (
          <View style={styles.scannedContainer}>
            <View style={styles.scannedHeaderRow}>
              <Text style={styles.fieldLabel}>Scanned product</Text>
              <TouchableOpacity onPress={resetForm} activeOpacity={0.7} style={styles.discardButton}>
                <Ionicons name="close" size={14} color={colors.danger} />
                <Text style={styles.discardText}>Discard</Text>
              </TouchableOpacity>
            </View>

            <TextInput 
              style={styles.textInputFull} 
              value={foodName} 
              onChangeText={setFoodName} 
              placeholder="Product Name" 
              placeholderTextColor={colors.textFaint}
            />

            <View style={[styles.grid, { marginTop: 16 }]}>
              <MacroCard title="Calories" color={macroColors.calories} unit="kcal" value={calories} onChange={setCalories} />
              <MacroCard title="Protein" color={macroColors.protein} unit="g" value={protein} onChange={setProtein} />
              <MacroCard title="Carbs" color={macroColors.carbs} unit="g" value={carbs} onChange={setCarbs} />
              <MacroCard title="Fat" color={macroColors.fat} unit="g" value={fat} onChange={setFat} />
            </View>

            <View style={styles.formCard}>
              <Text style={styles.fieldLabel}>Ingredients</Text>
              <TextInput 
                style={styles.textInputFull} 
                value={ingredients} 
                onChangeText={setIngredients} 
                placeholder="No ingredients found" 
                placeholderTextColor={colors.textFaint}
                multiline
              />
            </View>
          </View>
        ) : (
          <>
            <TouchableOpacity style={styles.scanCard} onPress={() => setIsScanning(true)} activeOpacity={0.88}>
              <View style={styles.scanIcon}>
                <Ionicons name="barcode-outline" size={30} color={colors.forest} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.scanTitle}>Scan a barcode</Text>
                <Text style={styles.scanSubtitle}>Point your camera at any packaged food.</Text>
              </View>
              <Ionicons name="arrow-forward" size={22} color={colors.onDark} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.manualToggleButton} onPress={() => setIsManualExpanded(!isManualExpanded)} activeOpacity={0.8}>
              <Ionicons name="create-outline" size={18} color={colors.forest} />
              <Text style={styles.manualToggleText}>Enter manually</Text>
              <Ionicons name={isManualExpanded ? 'chevron-up' : 'chevron-down'} size={16} color={colors.textMuted} />
            </TouchableOpacity>

            {isManualExpanded && (
              <View>
                <View style={styles.formCard}>
                  <Text style={styles.fieldLabel}>Food name</Text>
                  <TextInput 
                    style={styles.textInputFull} 
                    value={foodName} 
                    onChangeText={setFoodName} 
                    placeholder="e.g. Greek Yogurt, Apple" 
                    placeholderTextColor={colors.textFaint}
                  />
                  
                  <TouchableOpacity 
                    style={styles.checkboxRow} 
                    onPress={() => setUnknownMacros(!unknownMacros)}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.checkbox, unknownMacros && styles.checkboxActive]}>
                      {unknownMacros && <Ionicons name="checkmark" size={14} color={colors.onDark} />}
                    </View>
                    <Text style={styles.checkboxLabel}>I don't know the macros</Text>
                  </TouchableOpacity>
                </View>

                {!unknownMacros && (
                  <>
                    <View style={styles.grid}>
                      <MacroCard title="Calories" color={macroColors.calories} unit="kcal" value={calories} onChange={setCalories} />
                      <MacroCard title="Protein" color={macroColors.protein} unit="g" value={protein} onChange={setProtein} />
                      <MacroCard title="Carbs" color={macroColors.carbs} unit="g" value={carbs} onChange={setCarbs} />
                      <MacroCard title="Fat" color={macroColors.fat} unit="g" value={fat} onChange={setFat} />
                    </View>

                    <View style={styles.formCard}>
                      <Text style={styles.fieldLabel}>Ingredients</Text>
                      <TextInput 
                        style={styles.textInputFull} 
                        value={ingredients} 
                        onChangeText={setIngredients} 
                        placeholder="e.g. Brown rice, 150g" 
                        placeholderTextColor={colors.textFaint}
                      />
                    </View>
                  </>
                )}

                <TouchableOpacity style={styles.resetButton} onPress={resetForm} activeOpacity={0.7}>
                  <Ionicons name="refresh" size={14} color={colors.textMuted} />
                  <Text style={styles.resetButtonText}>Clear fields</Text>
                </TouchableOpacity>

              </View>
            )}
          </>
        )}

        <Button
          title={unknownMacros ? 'Search & explore' : 'Explore this food'}
          icon={unknownMacros ? 'search' : 'arrow-forward'}
          onPress={handleAnalyze}
          loading={loading}
          style={styles.exploreButton}
        />

        {error && (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle" size={18} color={colors.danger} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

// Defined outside the screen so its TextInput keeps focus while the screen re-renders
function MacroCard({ title, color, unit, value, onChange }: {
  title: string;
  color: string;
  unit: string;
  value: string;
  onChange: (text: string) => void;
}) {
  return (
    <View style={styles.macroCard}>
      <View style={styles.macroHeader}>
        <View style={[styles.dot, { backgroundColor: color }]} />
        <Text style={type.label}>{title}</Text>
      </View>
      <View style={styles.macroInputRow}>
        <TextInput 
          style={styles.macroInput} 
          keyboardType="numeric" 
          value={value} 
          onChangeText={onChange} 
          placeholder="0" 
          placeholderTextColor={colors.textFaint} 
        />
        <Text style={styles.macroUnit}>{unit}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingHorizontal: 24, paddingTop: 20, paddingBottom: 40 },
  
  scanCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.forest,
    borderRadius: radius.xl,
    padding: 20,
    gap: 16,
    marginBottom: 14,
    ...shadow,
  },
  scanIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanTitle: { fontFamily: fonts.semibold, fontSize: 17, color: colors.onDark },
  scanSubtitle: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.onDarkMuted, marginTop: 3 },

  manualToggleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingVertical: 14,
    borderRadius: radius.pill,
    marginBottom: 20,
  },
  manualToggleText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.forest },
  
  scannedContainer: { marginBottom: 6 },
  scannedHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  discardButton: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  discardText: { fontFamily: fonts.semibold, color: colors.danger, fontSize: 13 },

  fieldLabel: { ...type.eyebrow },
  textInputFull: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.text,
    marginTop: 10,
  },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', marginTop: 16 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: colors.sage,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    backgroundColor: colors.surface,
  },
  checkboxActive: { backgroundColor: colors.forest, borderColor: colors.forest },
  checkboxLabel: { fontFamily: fonts.medium, fontSize: 14, color: colors.text },

  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 2 },
  macroCard: {
    width: '48%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 16,
    marginBottom: 14,
    ...shadow,
  },
  macroHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, marginRight: 8 },
  macroInputRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  macroInput: { fontFamily: fonts.bold, fontSize: 26, color: colors.text, padding: 0, flex: 1 },
  macroUnit: { fontFamily: fonts.medium, fontSize: 13, color: colors.textFaint },
  formCard: { backgroundColor: colors.cream, borderRadius: radius.lg, padding: 16, marginBottom: 14 },
  
  resetButton: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, paddingVertical: 10, marginBottom: 6 },
  resetButtonText: { fontFamily: fonts.medium, color: colors.textMuted, fontSize: 14 },

  exploreButton: { marginTop: 8 },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
    padding: 16,
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    borderRadius: radius.md,
    marginBottom: 20,
  },
  errorText: { flex: 1, fontFamily: fonts.medium, color: colors.danger, fontSize: 14, lineHeight: 20 },
  
  permissionContainer: { flex: 1, backgroundColor: colors.background, justifyContent: 'center', padding: 32 },
  permissionIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 20,
  },
  permissionText: { ...type.caption, fontSize: 15, lineHeight: 22, textAlign: 'center', marginTop: 8, marginBottom: 28 },
  permissionButton: { marginBottom: 12 },

  cameraContainer: { flex: 1, backgroundColor: '#000' },
  cameraFrameWrap: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  cameraFrame: {
    width: '78%',
    height: 170,
    borderRadius: radius.lg,
    borderWidth: 3,
    borderColor: colors.mintStrong,
  },
  cameraHint: { fontFamily: fonts.medium, fontSize: 14, color: colors.onDark, marginTop: 18 },
  cameraOverlay: { position: 'absolute', bottom: 56, left: 40, right: 40 },
});
