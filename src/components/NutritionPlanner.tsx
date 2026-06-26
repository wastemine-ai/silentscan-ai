import React, { useState } from "react";
import { Salad, Plus, Trash2, Zap, Flame, Award, ChevronRight } from "lucide-react";
import { MealLog, NutritionAdvice } from "../types";

interface NutritionPlannerProps {
  meals: MealLog[];
  advice?: NutritionAdvice;
  onAddMeal: (meal: Omit<MealLog, "id">) => void;
  onDeleteMeal: (id: string) => void;
}

const DEFAULT_ADVICE: NutritionAdvice = {
  recommendedDailyCalories: 2000,
  macronutrients: {
    proteinGrams: 120,
    carbsGrams: 200,
    fatsGrams: 65,
  },
  dietaryFocusList: ["High fiber vegetables", "Lean proteins", "Anti-inflammatory fats (omega-3)"],
  foodsToAvoidList: ["Refined sugars", "Highly processed sodium snacks"],
  micronutrientGoals: ["Vitamin D3: 1000 IU", "Magnesium Glycinate: 350 mg"],
};

const MEAL_TEMPLATES = [
  { name: "Avocado & Egg Toast", calories: 350, protein: 18, carbs: 28, fats: 18 },
  { name: "Grilled Chicken & Brown Rice", calories: 550, protein: 42, carbs: 45, fats: 12 },
  { name: "Salmon with Asparagus", calories: 480, protein: 38, carbs: 10, fats: 26 },
  { name: "Berry Protein Shake", calories: 280, protein: 26, carbs: 20, fats: 4 }
];

export default function NutritionPlanner({ meals, advice = DEFAULT_ADVICE, onAddMeal, onDeleteMeal }: NutritionPlannerProps) {
  const [name, setName] = useState("");
  const [calories, setCalories] = useState<number | "">("");
  const [protein, setProtein] = useState<number | "">("");
  const [carbs, setCarbs] = useState<number | "">("");
  const [fats, setFats] = useState<number | "">("");

  // Calculate totals consumed today
  const totals = meals.reduce(
    (acc, meal) => {
      acc.calories += meal.calories;
      acc.protein += meal.protein;
      acc.carbs += meal.carbs;
      acc.fats += meal.fats;
      return acc;
    },
    { calories: 0, protein: 0, carbs: 0, fats: 0 }
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddMeal({
      date: new Date().toISOString().split("T")[0],
      name: name.trim(),
      calories: Number(calories) || 0,
      protein: Number(protein) || 0,
      carbs: Number(carbs) || 0,
      fats: Number(fats) || 0,
    });
    setName("");
    setCalories("");
    setProtein("");
    setCarbs("");
    setFats("");
  };

  const handleApplyTemplate = (temp: typeof MEAL_TEMPLATES[0]) => {
    onAddMeal({
      date: new Date().toISOString().split("T")[0],
      name: temp.name,
      calories: temp.calories,
      protein: temp.protein,
      carbs: temp.carbs,
      fats: temp.fats,
    });
  };

  // Percentages calculated with clinical targets
  const pctCalories = Math.min(Math.round((totals.calories / advice.recommendedDailyCalories) * 100), 150);
  const pctProtein = Math.min(Math.round((totals.protein / advice.macronutrients.proteinGrams) * 100), 150);
  const pctCarbs = Math.min(Math.round((totals.carbs / advice.macronutrients.carbsGrams) * 100), 150);
  const pctFats = Math.min(Math.round((totals.fats / advice.macronutrients.fatsGrams) * 100), 150);

  return (
    <div id="nutrition_planner" className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl">
            <Salad className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-800 text-lg">Personalized Nutrition Intake Planner</h3>
            <p className="text-xs text-slate-400">Match metabolic calories & daily macronutrient targets</p>
          </div>
        </div>
      </div>

      {/* Grid: Nutrition Target Circles/Progress & Quick Add */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Progress Display */}
        <div className="md:col-span-8 bg-slate-50/50 rounded-xl p-5 border border-slate-100 space-y-5">
          <div className="flex justify-between items-center">
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-orange-500" />
              Daily Intake Analysis
            </h4>
            <span className="text-xs font-semibold font-mono text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full">
              {totals.calories} / {advice.recommendedDailyCalories} kcal ({pctCalories}%)
            </span>
          </div>

          {/* Calorie Bar */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-slate-600">
              <span className="font-semibold text-slate-700">Caloric Target</span>
              <span>{Math.max(0, advice.recommendedDailyCalories - totals.calories)} kcal remaining</span>
            </div>
            <div className="w-full bg-slate-200 h-3 rounded-full overflow-hidden">
              <div 
                className={`h-full rounded-full transition-all duration-500 ${pctCalories > 100 ? "bg-amber-500" : "bg-emerald-500"}`}
                style={{ width: `${pctCalories}%` }}
              />
            </div>
          </div>

          {/* Grid of Macros */}
          <div className="grid grid-cols-3 gap-4">
            {/* Protein */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-slate-700">Protein</span>
                <span className="text-[10px] text-slate-500 font-mono">{totals.protein}g / {advice.macronutrients.proteinGrams}g</span>
              </div>
              <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-blue-500 rounded-full" 
                  style={{ width: `${pctProtein}%` }}
                />
              </div>
              <span className="text-[10px] text-slate-400 font-medium block">{pctProtein}% of target</span>
            </div>

            {/* Carbs */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-slate-700">Carbs</span>
                <span className="text-[10px] text-slate-500 font-mono">{totals.carbs}g / {advice.macronutrients.carbsGrams}g</span>
              </div>
              <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-amber-500 rounded-full" 
                  style={{ width: `${pctCarbs}%` }}
                />
              </div>
              <span className="text-[10px] text-slate-400 font-medium block">{pctCarbs}% of target</span>
            </div>

            {/* Fats */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-slate-700">Fats</span>
                <span className="text-[10px] text-slate-500 font-mono">{totals.fats}g / {advice.macronutrients.fatsGrams}g</span>
              </div>
              <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-rose-500 rounded-full" 
                  style={{ width: `${pctFats}%` }}
                />
              </div>
              <span className="text-[10px] text-slate-400 font-medium block">{pctFats}% of target</span>
            </div>
          </div>

          {/* Clinician Advice Details */}
          <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Recommended Clinically</span>
              <ul className="text-xs text-slate-600 space-y-1">
                {advice.dietaryFocusList.map((item, i) => (
                  <li key={i} className="flex items-start gap-1">
                    <span className="text-emerald-500 select-none">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <span className="text-[10px] font-semibold text-rose-400 uppercase tracking-wider block mb-1">Dietary Exclusions</span>
              <ul className="text-xs text-slate-600 space-y-1">
                {advice.foodsToAvoidList.map((item, i) => (
                  <li key={i} className="flex items-start gap-1">
                    <span className="text-rose-500 select-none">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Quick Add Meal Template */}
        <div className="md:col-span-4 space-y-3">
          <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-amber-500" />
            Quick Meal Templates
          </h4>
          
          <div className="space-y-2">
            {MEAL_TEMPLATES.map((temp) => (
              <button
                key={temp.name}
                type="button"
                onClick={() => handleApplyTemplate(temp)}
                className="w-full p-2.5 bg-white hover:bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between text-left transition group cursor-pointer"
              >
                <div>
                  <h5 className="text-xs font-semibold text-slate-700 group-hover:text-emerald-600 transition">{temp.name}</h5>
                  <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                    {temp.calories} kcal • P:{temp.protein}g • C:{temp.carbs}g • F:{temp.fats}g
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-emerald-500 transition" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Manual Input Form & Meal List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-4 border-t border-slate-100">
        {/* Custom Meal Form */}
        <form onSubmit={handleSubmit} className="lg:col-span-4 space-y-3 bg-slate-50/50 p-4 rounded-xl border border-slate-100">
          <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
            <Plus className="w-3.5 h-3.5 text-emerald-500" />
            Log Manual Meal
          </h4>

          <div>
            <label htmlFor="meal_name_input" className="block text-[10px] font-medium text-slate-500 mb-0.5">Meal Name</label>
            <input
              id="meal_name_input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Grilled Steak with Broccoli"
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="calories_input" className="block text-[10px] font-medium text-slate-500 mb-0.5">Calories (kcal)</label>
              <input
                id="calories_input"
                type="number"
                value={calories}
                onChange={(e) => setCalories(e.target.value === "" ? "" : Number(e.target.value))}
                placeholder="400"
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label htmlFor="protein_input" className="block text-[10px] font-medium text-slate-500 mb-0.5">Protein (g)</label>
              <input
                id="protein_input"
                type="number"
                value={protein}
                onChange={(e) => setProtein(e.target.value === "" ? "" : Number(e.target.value))}
                placeholder="25"
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label htmlFor="carbs_input" className="block text-[10px] font-medium text-slate-500 mb-0.5">Carbs (g)</label>
              <input
                id="carbs_input"
                type="number"
                value={carbs}
                onChange={(e) => setCarbs(e.target.value === "" ? "" : Number(e.target.value))}
                placeholder="30"
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label htmlFor="fats_input" className="block text-[10px] font-medium text-slate-500 mb-0.5">Fats (g)</label>
              <input
                id="fats_input"
                type="number"
                value={fats}
                onChange={(e) => setFats(e.target.value === "" ? "" : Number(e.target.value))}
                placeholder="12"
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={!name.trim()}
            className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg text-xs transition disabled:opacity-50 flex items-center justify-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Log Entry
          </button>
        </form>

        {/* Meal History Table */}
        <div className="lg:col-span-8 space-y-2">
          <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Daily Food Log
          </h4>
          
          <div className="max-h-48 overflow-y-auto border border-slate-100 rounded-xl overflow-hidden bg-white text-xs">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 border-b border-slate-100 font-semibold">
                  <th className="py-2 px-3">Meal Item</th>
                  <th className="py-2 px-3">Calories</th>
                  <th className="py-2 px-3">Macros (P / C / F)</th>
                  <th className="py-2 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-600">
                {meals.map((meal) => (
                  <tr key={meal.id} className="hover:bg-slate-50/50 group">
                    <td className="py-2 px-3 font-semibold text-slate-700">{meal.name}</td>
                    <td className="py-2 px-3 font-mono">{meal.calories} kcal</td>
                    <td className="py-2 px-3 font-mono text-slate-500">
                      P:{meal.protein}g • C:{meal.carbs}g • F:{meal.fats}g
                    </td>
                    <td className="py-2 px-3 text-right">
                      <button
                        onClick={() => onDeleteMeal(meal.id)}
                        className="p-1 text-slate-300 hover:text-rose-500 rounded hover:bg-slate-100 transition opacity-0 group-hover:opacity-100 cursor-pointer"
                        title="Delete meal log"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
                {meals.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-400 italic">
                      No dietary items logged today. Use templates or manual log above.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
