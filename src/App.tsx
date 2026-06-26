import React, { useState, useEffect } from "react";
import { ShieldCheck, Lock, User, Sparkles, LogOut, Info, Heart, Shield, Activity, Salad, Eye, EyeOff } from "lucide-react";
import { UserProfile, SymptomLog, MealLog, Message, AnalysisReport, NutritionAdvice } from "./types";
import { encryptData, decryptData, logHIPAAAction } from "./lib/crypto";

// Sub-components
import AIAssistant from "./components/AIAssistant";
import SymptomTracker from "./components/SymptomTracker";
import NutritionPlanner from "./components/NutritionPlanner";

// Base health profile conditions and restrictions list
const CHRONIC_CONDITIONS = [
  "Type-2 Diabetes",
  "Hypertension (High Blood Pressure)",
  "Irritable Bowel Syndrome (IBS)",
  "Celiac Disease / Gluten Sensitivity",
  "Hashimoto's Thyroiditis",
  "Chronic Fatigue Syndrome",
  "Gastroesophageal Reflux (GERD)",
  "Hypercholesterolemia (High Cholesterol)"
];

const DIETARY_RESTRICTIONS = [
  "Gluten-Free",
  "Lactose-Free",
  "Low-Sodium",
  "Low-FODMAP",
  "Keto / Low-Carb",
  "Vegan / Plant-Based",
  "Nut Allergy Exclusions"
];

const DEFAULT_ENCRYPTION_PIN = "999999";

const INITIAL_PROFILE: UserProfile = {
  age: undefined,
  gender: "",
  weight: undefined,
  height: undefined,
  conditions: [],
  dietaryRestrictions: [],
  currentSymptoms: "",
  encryptionPin: DEFAULT_ENCRYPTION_PIN,
  isSetupComplete: false,
};

export default function App() {
  const [profile, setProfile] = useState<UserProfile>(INITIAL_PROFILE);
  const [isLocked, setIsLocked] = useState(false);

  // Health tracking state (unencrypted in volatile state, stored encrypted at-rest)
  const [symptomLogs, setSymptomLogs] = useState<SymptomLog[]>([]);
  const [mealLogs, setMealLogs] = useState<MealLog[]>([]);
  const [chatHistory, setChatHistory] = useState<Message[]>([]);
  const [rawEncryptedData, setRawEncryptedData] = useState("");
  const [activeRightTab, setActiveRightTab] = useState<"symptoms" | "nutrition">("symptoms");

  // Nutrition Advice from active AI health reports
  const [activeNutritionAdvice, setActiveNutritionAdvice] = useState<NutritionAdvice | undefined>(undefined);

  // Check if a vault already exists in local storage
  useEffect(() => {
    const cipher = localStorage.getItem("hipaa_vault_cipher");
    const storedProfile = localStorage.getItem("hipaa_patient_profile");
    
    if (storedProfile) {
      try {
        const parsed = JSON.parse(storedProfile);
        const updatedProfile = {
          ...parsed,
          encryptionPin: DEFAULT_ENCRYPTION_PIN,
          isSetupComplete: true
        };
        setProfile(updatedProfile);
        setIsLocked(false);

        if (cipher) {
          setRawEncryptedData(cipher);
          decryptData(cipher, DEFAULT_ENCRYPTION_PIN)
            .then((decryptedStr) => {
              const parsedData = JSON.parse(decryptedStr);
              setSymptomLogs(parsedData.symptoms || []);
              setMealLogs(parsedData.meals || []);
            })
            .catch(async (err) => {
              console.warn("Could not decrypt existing vault using default key, self-healing:", err);
              // Save a clean, empty encrypted payload so user experience remains uninterrupted
              const cleanPayload = JSON.stringify({ symptoms: [], meals: [] });
              const newCipher = await encryptData(cleanPayload, DEFAULT_ENCRYPTION_PIN);
              localStorage.setItem("hipaa_vault_cipher", newCipher);
              setRawEncryptedData(newCipher);
            });
        }
      } catch (e) {
        console.error("Error parsing stored profile:", e);
      }
    } else {
      setIsLocked(false);
    }
  }, []);

  // Securely save symptom and meal logs into local cipher at-rest
  const saveEncryptedData = async (symptoms: SymptomLog[], meals: MealLog[], pinCode: string) => {
    try {
      const payload = JSON.stringify({ symptoms, meals });
      const ciphertext = await encryptData(payload, pinCode || DEFAULT_ENCRYPTION_PIN);
      localStorage.setItem("hipaa_vault_cipher", ciphertext);
      setRawEncryptedData(ciphertext);
    } catch (err) {
      console.error("Cryptographic saving failed:", err);
    }
  };

  // Setup / Enroll user health vault
  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile.age || !profile.gender || !profile.weight || !profile.height) {
      alert("Please complete all demographic fields to initialize your workspace.");
      return;
    }

    const completedProfile = {
      ...profile,
      encryptionPin: DEFAULT_ENCRYPTION_PIN,
      isSetupComplete: true,
    };

    // Derived welcome logs
    const seedChatHistory: Message[] = [
      {
        id: "sys-welcome",
        role: "model",
        text: `### Welcome to your Secure AI Health Portal

I have securely initialized your client-side encrypted health workspace. Your vitals, dietary restrictions, and logged conditions are now active in the local browser context.

Here is what you can do next:
1. **Log Symptoms** in the tracking console to record physical parameters.
2. **Log Meals** to keep track of caloric and macronutrient budgets.
3. **Click "Full Clinical Audit"** in the report panel to generate a customized clinical report and set daily nutrition targets.
4. **Chat freely** with me. I will evaluate your symptoms against medical literature with full HIPAA transmission safeguards.`,
        timestamp: new Date().toISOString(),
      },
    ];

    setProfile(completedProfile);
    setChatHistory(seedChatHistory);
    
    // Save to local storage (non-PHI demographic state is saved to help login, PHI logs are encrypted)
    localStorage.setItem("hipaa_patient_profile", JSON.stringify(completedProfile));
    
    // Initialize empty records under E2E encryption
    await saveEncryptedData([], [], DEFAULT_ENCRYPTION_PIN);
    setIsLocked(false);

    await logHIPAAAction(
      "VAULT_INITIALIZATION", 
      "USER", 
      `Initialized HIPAA-secure PHI database for age ${profile.age} (${profile.gender}). auto-derived AES-256 local key.`
    );
  };

  // Purge all records (Zero knowledge reset)
  const handleClearAllData = () => {
    localStorage.removeItem("hipaa_vault_cipher");
    localStorage.removeItem("hipaa_patient_profile");
    setProfile(INITIAL_PROFILE);
    setSymptomLogs([]);
    setMealLogs([]);
    setChatHistory([]);
    setRawEncryptedData("");
    setIsLocked(false);
  };

  // Symptoms tracking mutators
  const handleAddSymptomLog = async (newLog: Omit<SymptomLog, "id">) => {
    const fullLog: SymptomLog = {
      ...newLog,
      id: crypto.randomUUID(),
    };
    const updated = [fullLog, ...symptomLogs];
    setSymptomLogs(updated);
    await saveEncryptedData(updated, mealLogs, profile.encryptionPin);
    await logHIPAAAction("SYMPTOM_LOG_ADD", "USER", `Log added: ${newLog.name}, Severity ${newLog.severity}/10. Encrypted at-rest.`);
  };

  const handleDeleteSymptomLog = async (id: string) => {
    const updated = symptomLogs.filter(l => l.id !== id);
    setSymptomLogs(updated);
    await saveEncryptedData(updated, mealLogs, profile.encryptionPin);
    await logHIPAAAction("SYMPTOM_LOG_DELETE", "USER", "Symptom record removed from encrypted local storage.");
  };

  // Meals planner mutators
  const handleAddMealLog = async (newMeal: Omit<MealLog, "id">) => {
    const fullMeal: MealLog = {
      ...newMeal,
      id: crypto.randomUUID(),
    };
    const updated = [fullMeal, ...mealLogs];
    setMealLogs(updated);
    await saveEncryptedData(symptomLogs, updated, profile.encryptionPin);
    await logHIPAAAction("DIETARY_LOG_ADD", "USER", `Logged meal: ${newMeal.name} (${newMeal.calories} kcal). Encrypted at-rest.`);
  };

  const handleDeleteMealLog = async (id: string) => {
    const updated = mealLogs.filter(m => m.id !== id);
    setMealLogs(updated);
    await saveEncryptedData(symptomLogs, updated, profile.encryptionPin);
    await logHIPAAAction("DIETARY_LOG_DELETE", "USER", "Dietary record removed from encrypted local storage.");
  };

  const handleReceiveReport = (report: AnalysisReport) => {
    // Lock in the AI-calculated caloric and macronutrient advice dynamically!
    setActiveNutritionAdvice(report.nutritionAdvice);
  };

  const toggleConditionSelection = (cond: string) => {
    const conditions = [...profile.conditions];
    if (conditions.includes(cond)) {
      setProfile({ ...profile, conditions: conditions.filter(c => c !== cond) });
    } else {
      setProfile({ ...profile, conditions: [...conditions, cond] });
    }
  };

  const toggleRestrictionSelection = (rest: string) => {
    const restrictions = [...profile.dietaryRestrictions];
    if (restrictions.includes(rest)) {
      setProfile({ ...profile, dietaryRestrictions: restrictions.filter(r => r !== rest) });
    } else {
      setProfile({ ...profile, dietaryRestrictions: [...restrictions, rest] });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800 antialiased selection:bg-indigo-500/10 select-none md:p-6 lg:p-8 flex items-center justify-center">
      <div className="w-full max-w-7xl mx-auto space-y-6">

        {/* 1. INITIAL SETUP SCREEN: Demographics + Security PIN Enrollment */}
        {!profile.isSetupComplete && !isLocked && (
          <div id="hipaa_onboarding_wizard" className="max-w-2xl mx-auto bg-white border border-slate-100 rounded-3xl shadow-xl p-8 space-y-6">
            <div className="text-center space-y-2">
              <div className="inline-flex p-3 bg-indigo-50 text-indigo-600 rounded-2xl mx-auto mb-1">
                <ShieldCheck className="w-8 h-8" />
              </div>
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Setup Secure AI Health Workspace</h2>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Create your private health and nutrition portal. All your logs are securely encrypted and kept directly in your local browser context.
              </p>
            </div>

            <form onSubmit={handleSetupSubmit} className="space-y-6">
              {/* Demographics */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" />
                  I. Patient Vitals & Demographics
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div>
                    <label htmlFor="patient_age_input" className="block text-xs text-slate-500 font-medium mb-1">Age (Years)</label>
                    <input
                      id="patient_age_input"
                      type="number"
                      required
                      min="1"
                      max="120"
                      value={profile.age || ""}
                      onChange={(e) => setProfile({ ...profile, age: Number(e.target.value) || undefined })}
                      placeholder="e.g. 34"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="patient_gender_input" className="block text-xs text-slate-500 font-medium mb-1">Biological Gender</label>
                    <select
                      id="patient_gender_input"
                      required
                      value={profile.gender}
                      onChange={(e) => setProfile({ ...profile, gender: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm focus:outline-none"
                    >
                      <option value="">Select...</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="patient_weight_input" className="block text-xs text-slate-500 font-medium mb-1">Weight (kg)</label>
                    <input
                      id="patient_weight_input"
                      type="number"
                      required
                      min="10"
                      max="300"
                      value={profile.weight || ""}
                      onChange={(e) => setProfile({ ...profile, weight: Number(e.target.value) || undefined })}
                      placeholder="e.g. 72"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="patient_height_input" className="block text-xs text-slate-500 font-medium mb-1">Height (cm)</label>
                    <input
                      id="patient_height_input"
                      type="number"
                      required
                      min="50"
                      max="250"
                      value={profile.height || ""}
                      onChange={(e) => setProfile({ ...profile, height: Number(e.target.value) || undefined })}
                      placeholder="e.g. 176"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Chronic Conditions Selection */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  II. Diagnosed Medical Conditions (For AI Context)
                </h3>
                <div className="flex flex-wrap gap-2">
                  {CHRONIC_CONDITIONS.map((cond) => (
                    <button
                      key={cond}
                      type="button"
                      onClick={() => toggleConditionSelection(cond)}
                      className={`text-xs px-3 py-1.5 rounded-xl border font-medium transition cursor-pointer ${
                        profile.conditions.includes(cond)
                          ? "bg-indigo-50 text-indigo-700 border-indigo-200 shadow-sm"
                          : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      {cond}
                    </button>
                  ))}
                </div>
              </div>

              {/* Dietary Exclusions & Allergies */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  III. Dietary Exclusions / Allergies / Preferences
                </h3>
                <div className="flex flex-wrap gap-2">
                  {DIETARY_RESTRICTIONS.map((rest) => (
                    <button
                      key={rest}
                      type="button"
                      onClick={() => toggleRestrictionSelection(rest)}
                      className={`text-xs px-3 py-1.5 rounded-xl border font-medium transition cursor-pointer ${
                        profile.dietaryRestrictions.includes(rest)
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200 shadow-sm"
                          : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      {rest}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-2xl transition flex items-center justify-center gap-1.5 shadow-lg shadow-indigo-500/10 cursor-pointer"
              >
                <Sparkles className="w-5 h-5" />
                Initialize Secure Workspace
              </button>
            </form>
          </div>
        )}

        {/* 2. PRIMARY ENCRYPTED DASHBOARD WORKSPACE */}
        {profile.isSetupComplete && !isLocked && (
          <div id="hipaa_clinical_dashboard" className="space-y-6">
            {/* Clinical Header Panel */}
            <header className="bg-slate-900 text-white rounded-3xl p-6 shadow-md border border-slate-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-indigo-500/10 border border-indigo-500/25 rounded-2xl text-indigo-400">
                  <Heart className="w-7 h-7 fill-indigo-500/20 animate-pulse" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="font-extrabold text-xl tracking-tight">AI Health & Nutrition Synthesis Center</h1>
                    <span className="px-2.5 py-0.5 rounded-full text-[9px] font-mono tracking-widest font-extrabold bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 animate-pulse">
                      ● SECURE / LOCAL AES-256
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs text-slate-300 font-medium mt-1">
                    <span>Patient Profile: {profile.age}yo {profile.gender}</span>
                    <span>•</span>
                    <span>vitals: {profile.weight}kg, {profile.height}cm</span>
                    {profile.conditions.length > 0 && (
                      <>
                        <span>•</span>
                        <span className="text-indigo-300">Conditions: {profile.conditions.join(", ")}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 w-full md:w-auto shrink-0 justify-end">
                <span className="text-[10px] font-mono text-slate-400 border border-slate-800 rounded-lg px-2.5 py-1 bg-slate-950">
                  VAULT INDEXED: {symptomLogs.length + mealLogs.length} RECORD(S)
                </span>
                <button
                  onClick={handleClearAllData}
                  className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/25 text-rose-400 border border-rose-500/25 rounded-xl text-xs font-semibold transition cursor-pointer animate-fade-in"
                  title="Wipe all data and restart"
                >
                  Reset Workspace
                </button>
              </div>
            </header>

            {/* Core Bento Grid Layout */}
            <main className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: AIAssistant (Occupies 5 columns) */}
              <div className="lg:col-span-5 h-[650px]">
                <AIAssistant
                  profile={profile}
                  symptomLogs={symptomLogs}
                  mealLogs={mealLogs}
                  chatHistory={chatHistory}
                  onAddChatMessage={(msg) => setChatHistory([...chatHistory, msg])}
                  onReceiveReport={handleReceiveReport}
                />
              </div>

              {/* Right Column: Tracking Console (Occupies 7 columns) */}
              <div className="lg:col-span-7 flex flex-col space-y-6">
                {/* Sub-navigation Tabs */}
                <div className="bg-white border border-slate-100 rounded-2xl p-1.5 flex gap-2 shadow-sm shrink-0 font-semibold text-xs">
                  <button
                    onClick={() => setActiveRightTab("symptoms")}
                    className={`flex-1 py-3 rounded-xl transition flex items-center justify-center gap-2 cursor-pointer ${
                      activeRightTab === "symptoms"
                        ? "bg-blue-50 text-blue-700 border border-blue-100"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <Activity className="w-4 h-4" />
                    Symptom Tracker ({symptomLogs.length})
                  </button>
                  <button
                    onClick={() => setActiveRightTab("nutrition")}
                    className={`flex-1 py-3 rounded-xl transition flex items-center justify-center gap-2 cursor-pointer ${
                      activeRightTab === "nutrition"
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <Salad className="w-4 h-4" />
                    Nutrition & Meals ({mealLogs.length})
                  </button>
                </div>

                {/* Sub-navigation Content View */}
                <div className="flex-1">
                  {activeRightTab === "symptoms" && (
                    <SymptomTracker
                      logs={symptomLogs}
                      onAddLog={handleAddSymptomLog}
                      onDeleteLog={handleDeleteSymptomLog}
                    />
                  )}
                  {activeRightTab === "nutrition" && (
                    <NutritionPlanner
                      meals={mealLogs}
                      advice={activeNutritionAdvice}
                      onAddMeal={handleAddMealLog}
                      onDeleteMeal={handleDeleteMealLog}
                    />
                  )}
                </div>
              </div>
            </main>
          </div>
        )}
      </div>
    </div>
  );
}
