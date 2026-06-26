export interface UserProfile {
  age?: number;
  gender?: string;
  weight?: number; // in kg
  height?: number; // in cm
  conditions: string[];
  dietaryRestrictions: string[];
  currentSymptoms?: string;
  encryptionPin: string; // Used client-side to derive local E2EE AES key
  isSetupComplete: boolean;
}

export interface SymptomLog {
  id: string;
  date: string; // ISO String or YYYY-MM-DD
  name: string; // e.g., Headache, Bloating, Joint Pain
  severity: number; // 1-10 scale
  notes?: string;
}

export interface MealLog {
  id: string;
  date: string;
  name: string;
  calories: number; // kcal
  protein: number; // g
  carbs: number; // g
  fats: number; // g
}

export interface Message {
  id: string;
  role: "user" | "model";
  text: string;
  timestamp: string;
}

export interface HIPAAAuditLog {
  timestamp: string;
  action: string;
  actor: string;
  details: string;
}

export interface NutritionAdvice {
  recommendedDailyCalories: number;
  macronutrients: {
    proteinGrams: number;
    carbsGrams: number;
    fatsGrams: number;
  };
  dietaryFocusList: string[];
  foodsToAvoidList: string[];
  micronutrientGoals: string[];
}

export interface ConditionInsights {
  pathophysiologicalAnalysis: string;
  potentialTriggers: string[];
  monitoringProtocols: string[];
}

export interface MealPlanSuggestion {
  mealType: string;
  description: string;
  nutritionalValue: string;
}

export interface AnalysisReport {
  isEmergency: boolean;
  clinicalDisclaimer: string;
  nutritionAdvice: NutritionAdvice;
  conditionInsights: ConditionInsights;
  mealPlanSuggestion: MealPlanSuggestion[];
}
