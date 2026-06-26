import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini API with compliance and telemetry headers
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Primary System Instructions for clinical nutrition and medical condition insights
const CLINICAL_SYSTEM_INSTRUCTION = `
You are an advanced medical, clinical nutrition, and general knowledge AI assistant.
Your goal is to answer ANY and ALL questions asked by the user, whether they are related to health, nutrition, chronic conditions, or completely general, off-topic subjects (such as coding, science, history, general knowledge, pop culture, calculations, math, everyday life, or creative writing).

For health and nutrition queries:
1. Provide personalized, actionable, and scientifically backed nutrition advice (including macronutrient targets, micronutrient recommendations, hydration guidance, and custom meal planning).
2. Detail deep medical condition insights (explaining correlations, potential underlying mechanisms of symptom logs, and preventive strategies).
3. Maintain safety protocols: Emphasize that your output is for educational/informational purposes, do not make definitive diagnoses, and advise consulting with physical doctors.
4. If symptoms indicate an emergency (e.g., severe chest pain, difficulty breathing, slurred speech), trigger an "EMERGENCY PROTOCOL WARNING" advising immediate emergency services.

For non-health or general queries:
1. Be extremely helpful, detailed, precise, and friendly.
2. Answer fully and accurately, satisfying the user's intent completely for any general knowledge or off-topic questions without mentioning any restrictions or complaining about them being off-topic.
`;

// API: Health and Nutrition Chat
app.post("/api/chat", async (req, res) => {
  try {
    const { message, history, context } = req.body;

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        error: "GEMINI_API_KEY is not configured in the environment. Please configure it in Settings > Secrets.",
      });
    }

    // Build rich context prompt for the assistant
    const contextPrompt = context
      ? `
[PATIENT HEALTH PROFILE - CONFIDENTIAL]
- Age: ${context.age || "Not provided"}
- Gender: ${context.gender || "Not provided"}
- Weight: ${context.weight ? `${context.weight} kg` : "Not provided"}
- Height: ${context.height ? `${context.height} cm` : "Not provided"}
- Medical Conditions: ${context.conditions ? context.conditions.join(", ") : "None reported"}
- Dietary Restrictions/Allergies: ${context.dietaryRestrictions ? context.dietaryRestrictions.join(", ") : "None"}
- Current Symptom Description: ${context.currentSymptoms || "None active"}
- Symptom Log History (Decrypted Client-Side): ${
          context.recentSymptomLogs && context.recentSymptomLogs.length > 0
            ? context.recentSymptomLogs
                .map((log: any) => `[Date: ${log.date}, Symptom: ${log.name}, Severity: ${log.severity}/10, Notes: ${log.notes || "None"}]`)
                .join("; ")
            : "No historical logs yet"
        }
- Meal Diary History (Decrypted Client-Side): ${
          context.recentMeals && context.recentMeals.length > 0
            ? context.recentMeals
                .map((m: any) => `[Date: ${m.date}, Meal: ${m.name}, Calories: ${m.calories} kcal, Protein: ${m.protein}g, Carbs: ${m.carbs}g, Fats: ${m.fats}g]`)
                .join("; ")
            : "No meals logged yet"
        }
`
      : "";

    // Prepare contents array for the Gemini API call
    const contents: any[] = [];

    // Inject history if present
    if (history && history.length > 0) {
      history.forEach((msg: any) => {
        contents.push({
          role: msg.role === "user" ? "user" : "model",
          parts: [{ text: msg.text }],
        });
      });
    }

    // Add current user message with patient context (if any)
    const userMessageText = contextPrompt
      ? `${contextPrompt}\n\n[USER MESSAGE]\n${message}`
      : message;

    contents.push({
      role: "user",
      parts: [{ text: userMessageText }],
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents,
      config: {
        systemInstruction: CLINICAL_SYSTEM_INSTRUCTION,
        temperature: 0.2, // Low temperature for high precision and clinical stability
      },
    });

    res.json({
      text: response.text,
    });
  } catch (error: any) {
    console.error("Gemini Chat API Error:", error);
    res.status(500).json({ error: error.message || "An error occurred during AI analysis." });
  }
});

// API: Generate Structured Health Report and Recommendations
app.post("/api/analyze-profile", async (req, res) => {
  try {
    const { context } = req.body;

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        error: "GEMINI_API_KEY is not configured in the environment. Please configure it in Settings > Secrets Panel.",
      });
    }

    if (!context) {
      return res.status(400).json({ error: "Missing patient health context." });
    }

    const reportPrompt = `
Analyze the following patient profile and provide a structured, comprehensive clinical health report.
Your output must be in valid JSON conforming to the requested schema.

Patient Profile:
- Age: ${context.age || "Not specified"}
- Gender: ${context.gender || "Not specified"}
- Weight: ${context.weight ? `${context.weight} kg` : "Not specified"}
- Height: ${context.height ? `${context.height} cm` : "Not specified"}
- Conditions: ${context.conditions ? context.conditions.join(", ") : "None reported"}
- Allergies / Restrictions: ${context.dietaryRestrictions ? context.dietaryRestrictions.join(", ") : "None"}
- Symptoms: ${context.currentSymptoms || "None declared"}
- Historical Symptoms Logs: ${
      context.recentSymptomLogs && context.recentSymptomLogs.length > 0
        ? JSON.stringify(context.recentSymptomLogs)
        : "None provided"
    }
- Historical Meals Logs: ${
      context.recentMeals && context.recentMeals.length > 0
        ? JSON.stringify(context.recentMeals)
        : "None provided"
    }

Perform a rigorous evaluation of the patient's data, mapping dietary trends to metabolic stress, symptom trends to physiological triggers, and calculate clinical macronutrient requirements.
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: reportPrompt,
      config: {
        systemInstruction: CLINICAL_SYSTEM_INSTRUCTION + "\nYou must provide the structured medical analysis and personalized nutrition guidelines matching the requested JSON output format strictly.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isEmergency: {
              type: Type.BOOLEAN,
              description: "True if symptoms logs or descriptors indicate critical emergency conditions requiring immediate hospitalization.",
            },
            clinicalDisclaimer: {
              type: Type.STRING,
              description: "A prominent medical warning stating the AI limit.",
            },
            nutritionAdvice: {
              type: Type.OBJECT,
              properties: {
                recommendedDailyCalories: { type: Type.INTEGER, description: "Calculated daily caloric requirements based on vitals." },
                macronutrients: {
                  type: Type.OBJECT,
                  properties: {
                    proteinGrams: { type: Type.INTEGER },
                    carbsGrams: { type: Type.INTEGER },
                    fatsGrams: { type: Type.INTEGER },
                  },
                  required: ["proteinGrams", "carbsGrams", "fatsGrams"],
                },
                dietaryFocusList: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "Specific nutrients or food groups to prioritize (e.g., Soluble Fiber, Omega-3 fatty acids).",
                },
                foodsToAvoidList: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "Specific foods or categories to eliminate based on allergies or conditions (e.g., gluten, high glycemic index foods, high sodium foods).",
                },
                micronutrientGoals: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "Key minerals or vitamins recommended specifically for their health conditions.",
                },
              },
              required: ["recommendedDailyCalories", "macronutrients", "dietaryFocusList", "foodsToAvoidList", "micronutrientGoals"],
            },
            conditionInsights: {
              type: Type.OBJECT,
              properties: {
                pathophysiologicalAnalysis: {
                  type: Type.STRING,
                  description: "Scientific analysis of their symptoms and conditions, detailing how diet directly impacts their physiological state.",
                },
                potentialTriggers: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "Possible environmental, physical, or dietary triggers that correlate with their symptom spikes.",
                },
                monitoringProtocols: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "Vitals or biomarkers the user should actively measure (e.g., blood glucose 2hr post-meal, systolic blood pressure, heart rate variability).",
                },
              },
              required: ["pathophysiologicalAnalysis", "potentialTriggers", "monitoringProtocols"],
            },
            mealPlanSuggestion: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  mealType: { type: Type.STRING, description: "Breakfast, Lunch, Dinner, Snack" },
                  description: { type: Type.STRING, description: "Name and description of the recommended meal option." },
                  nutritionalValue: { type: Type.STRING, description: "Estimated macros and key clinical benefit (e.g., High iron, Low sodium)." },
                },
                required: ["mealType", "description", "nutritionalValue"],
              },
            },
          },
          required: ["isEmergency", "clinicalDisclaimer", "nutritionAdvice", "conditionInsights", "mealPlanSuggestion"],
        },
      },
    });

    res.json(JSON.parse(response.text));
  } catch (error: any) {
    console.error("Gemini Report Analysis Error:", error);
    res.status(500).json({ error: error.message || "An error occurred during structured analysis." });
  }
});

// HIPAA Audit log endpoint - Simulates a secure, tamper-proof system audit log
const auditLogs: Array<{ timestamp: string; action: string; actor: string; details: string }> = [
  {
    timestamp: new Date(Date.now() - 3600000 * 5).toISOString(),
    action: "SYSTEM_INITIALIZATION",
    actor: "SYSTEM",
    details: "Platform booted with AES-256 E2EE vault capability enabled.",
  },
  {
    timestamp: new Date(Date.now() - 3600000 * 2).toISOString(),
    action: "VAULT_KEY_DERIVATION",
    actor: "USER",
    details: "High-entropy cryptographic seed derived in browser memory. Key is held purely in local context.",
  },
];

app.get("/api/security-audit", (req, res) => {
  res.json({ logs: auditLogs });
});

app.post("/api/security-audit/log", (req, res) => {
  const { action, actor, details } = req.body;
  const newLog = {
    timestamp: new Date().toISOString(),
    action: action || "DATA_ACCESS",
    actor: actor || "USER",
    details: details || "Accessed encrypted health profile.",
  };
  auditLogs.unshift(newLog);
  if (auditLogs.length > 50) auditLogs.pop(); // Keep last 50 logs in memory
  res.json({ success: true, logged: newLog });
});

// Setup Express + Vite connection
const startServer = async () => {
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting server in development mode with Vite middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting server in production mode...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server successfully started and running on http://0.0.0.0:${PORT}`);
  });
};

startServer().catch((err) => {
  console.error("Failed to start full-stack server:", err);
});
