export interface ScannedData {
  name?: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  ingredients: string[];
  userProfile?: any;
  category?: string;
  subcategory?: string;
}

export interface AIAnalysisData {
  sugar_translation: string;
  isRecommended: boolean;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}

export interface AnalyzeResponse {
  success: boolean;
  source?: string;
  data?: AIAnalysisData;
  error?: string;
}

// Using your local IPv4 address
const BACKEND_BASE_URL = "http://192.168.68.113:8000";
const BACKEND_URL = `${BACKEND_BASE_URL}/api/analyze`;

export async function analyzeFood(scannedData: ScannedData): Promise<AIAnalysisData> {
  const response = await fetch(BACKEND_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ data: scannedData }),
  });

  const result: AnalyzeResponse = await response.json();

  if (result.success && result.data) {
    return result.data;
  } else {
    throw new Error(result.error || "Failed to analyze food product.");
  }
}

// Per 100 g, the same basis the barcode scan uses
export interface AlternativeMacros {
  calories: number;
  protein_g: number;
  carbs_g: number;
  sugar_g: number;
  fat_g: number;
}

export interface Alternative {
  name: string;
  // Open Food Facts tags, e.g. "en:sodas" / "en:colas"
  category?: string | null;
  subcategory?: string | null;
  macros: AlternativeMacros;
  reason: string;
}

// The alternatives agent makes several LLM and Open Food Facts calls and can take minutes.
// fetch has no timeout option, and on iOS a request without one is cut off after 60 s, so
// this uses XMLHttpRequest, whose timeout React Native passes through to the native request.
const ALTERNATIVES_TIMEOUT_MS = 5 * 60 * 1000;

export function findAlternatives(scannedData: ScannedData): Promise<Alternative[]> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${BACKEND_BASE_URL}/agent/alternatives`);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.timeout = ALTERNATIVES_TIMEOUT_MS;

    xhr.onload = () => {
      try {
        const result = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300 && Array.isArray(result.alternatives)) {
          resolve(result.alternatives);
        } else {
          reject(new Error(result.detail || result.error || "Failed to find alternatives."));
        }
      } catch {
        reject(new Error("Failed to find alternatives."));
      }
    };
    xhr.onerror = () => reject(new Error("Error connecting to server"));
    xhr.ontimeout = () => reject(new Error("Finding alternatives took too long. Please try again."));

    xhr.send(JSON.stringify({ data: scannedData }));
  });
}
