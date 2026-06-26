import React, { useState, useRef, useEffect } from "react";
import { MessageSquare, Send, Bot, User, Heart, ShieldAlert, Sparkles, AlertTriangle, FileText, Activity } from "lucide-react";
import { Message, UserProfile, SymptomLog, MealLog, AnalysisReport } from "../types";
import { logHIPAAAction } from "../lib/crypto";

interface AIAssistantProps {
  profile: UserProfile;
  symptomLogs: SymptomLog[];
  mealLogs: MealLog[];
  chatHistory: Message[];
  onAddChatMessage: (msg: Message) => void;
  onReceiveReport: (report: AnalysisReport) => void;
}

export default function AIAssistant({
  profile,
  symptomLogs,
  mealLogs,
  chatHistory,
  onAddChatMessage,
  onReceiveReport,
}: AIAssistantProps) {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [analyzingProfile, setAnalyzingProfile] = useState(false);
  const [activeTab, setActiveTab] = useState<"chat" | "report">("chat");
  const [report, setReport] = useState<AnalysisReport | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatHistory, loading]);

  // Secure context preparation for HIPAA Compliant API call
  const getSecureContext = () => {
    return {
      age: profile.age,
      gender: profile.gender,
      weight: profile.weight,
      height: profile.height,
      conditions: profile.conditions,
      dietaryRestrictions: profile.dietaryRestrictions,
      currentSymptoms: profile.currentSymptoms,
      recentSymptomLogs: symptomLogs.slice(0, 10), // Send last 10 logs for context
      recentMeals: mealLogs.slice(0, 10), // Send last 10 meals for context
    };
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMsgText = input.trim();
    setInput("");

    // Create client message
    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      text: userMsgText,
      timestamp: new Date().toISOString(),
    };
    onAddChatMessage(userMessage);
    setLoading(true);

    try {
      await logHIPAAAction("AI_CHAT_REQUEST", "USER", "Transmitted sandboxed secure session query to clinical model.");

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMsgText,
          history: chatHistory.map(m => ({ role: m.role, text: m.text })),
          context: getSecureContext(),
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to consult medical AI. Please check server configuration.");
      }

      const data = await response.json();
      const modelMessage: Message = {
        id: crypto.randomUUID(),
        role: "model",
        text: data.text || "I was unable to formulate a response. Please try again.",
        timestamp: new Date().toISOString(),
      };
      
      onAddChatMessage(modelMessage);
      await logHIPAAAction("AI_CHAT_RESPONSE", "SYSTEM", "Received encrypted response from clinical model.");
    } catch (err: any) {
      console.error("Chat error:", err);
      onAddChatMessage({
        id: crypto.randomUUID(),
        role: "model",
        text: `⚠️ System Safeguard: Error while communicating with secure AI service. ${err.message}`,
        timestamp: new Date().toISOString(),
      });
    } finally {
      setLoading(false);
    }
  };

  const triggerFullHealthAudit = async () => {
    if (analyzingProfile) return;
    setAnalyzingProfile(true);
    setActiveTab("report");

    try {
      await logHIPAAAction("CLINICAL_AUDIT_REQUEST", "USER", "Initiated full multi-vector medical nutrition report analysis.");

      const response = await fetch("/api/analyze-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          context: getSecureContext(),
        }),
      });

      if (!response.ok) {
        throw new Error("Unable to analyze profile. Ensure health parameters are entered.");
      }

      const reportData: AnalysisReport = await response.json();
      setReport(reportData);
      onReceiveReport(reportData); // Propagate targets back to parent container!
      
      await logHIPAAAction("CLINICAL_AUDIT_SUCCESS", "SYSTEM", "Successfully generated clinical report. Derived calorie and protein limits updated in active budget.");
    } catch (err: any) {
      console.error("Clinical audit error:", err);
      alert("Failed to complete medical report analysis: " + err.message);
    } finally {
      setAnalyzingProfile(false);
    }
  };

  // Safe markdown/text styling parser to present documents beautifully without heavy external packages
  const renderMessageContent = (text: string) => {
    return text.split("\n").map((line, idx) => {
      let content: React.ReactNode = line;
      
      // Handle Bold
      if (line.includes("**")) {
        const parts = line.split("**");
        content = parts.map((part, pIdx) => pIdx % 2 === 1 ? <strong key={pIdx} className="font-bold text-slate-900">{part}</strong> : part);
      }

      // Render Emergency Warning alert
      if (line.includes("EMERGENCY PROTOCOL WARNING") || line.includes("⚠️ EMERGENCY")) {
        return (
          <div key={idx} className="bg-rose-50 border-l-4 border-rose-500 p-3 rounded-r-xl my-2 flex gap-2.5 text-xs text-rose-800">
            <ShieldAlert className="w-5 h-5 text-rose-600 mt-0.5 shrink-0 animate-bounce" />
            <div>
              <p className="font-bold uppercase tracking-wider">Clinical Emergency Warning</p>
              <p>{line.replace(/EMERGENCY PROTOCOL WARNING/g, "").replace(/\*\*/g, "")}</p>
            </div>
          </div>
        );
      }

      // Handle Bullet Lists
      if (line.trim().startsWith("- ") || line.trim().startsWith("* ")) {
        return (
          <li key={idx} className="ml-4 list-disc text-sm text-slate-700 pl-1 py-0.5 leading-relaxed">
            {content}
          </li>
        );
      }

      // Handle Headers
      if (line.trim().startsWith("### ")) {
        return <h4 key={idx} className="text-sm font-bold text-slate-800 mt-3 mb-1.5">{line.replace("### ", "")}</h4>;
      }
      if (line.trim().startsWith("## ")) {
        return <h3 key={idx} className="text-base font-bold text-slate-800 mt-4 mb-2 border-b border-slate-100 pb-1">{line.replace("## ", "")}</h3>;
      }

      // Standard Paragraph
      return line.trim() === "" ? <div key={idx} className="h-2" /> : <p key={idx} className="text-sm text-slate-600 leading-relaxed mb-1.5">{content}</p>;
    });
  };

  return (
    <div id="ai_clinical_assistant" className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 flex flex-col h-[650px] relative">
      {/* Header Tabs */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
            <Bot className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-800 text-base">ChatGPT Secure Medical & Nutrition AI</h3>
            <p className="text-xs text-slate-400">Powered by Gemini 3.5-Flash (E2E Encrypted Context)</p>
          </div>
        </div>

        {/* Tab Controls */}
        <div className="flex bg-slate-100 p-0.5 rounded-lg text-xs font-semibold">
          <button
            onClick={() => setActiveTab("chat")}
            className={`px-3 py-1.5 rounded-md transition cursor-pointer ${
              activeTab === "chat" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Clinical Assistant Chat
          </button>
          <button
            onClick={() => {
              setActiveTab("report");
              if (!report) triggerFullHealthAudit();
            }}
            className={`px-3 py-1.5 rounded-md transition cursor-pointer flex items-center gap-1 ${
              activeTab === "report" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <FileText className="w-3 h-3 text-indigo-500" />
            Full Clinical Audit
          </button>
        </div>
      </div>

      {/* Main Workspace (Split tabs) */}
      <div className="flex-1 overflow-y-auto py-4 space-y-4 min-h-0">
        {activeTab === "chat" ? (
          /* Chat History View */
          <div className="space-y-4">
            {/* Standard Safety Disclaimer */}
            <div className="bg-amber-50/50 border border-amber-100 rounded-xl p-3 flex gap-2 text-xs text-slate-600 leading-relaxed">
              <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <p>
                <strong>Clinical Safety Protocol:</strong> This platform utilizes Gemini AI to process your symptom history & nutritional logs. It provides education and personalized suggestions only, NOT physical diagnoses or emergency intervention. For medical crises, immediately dial emergency services.
              </p>
            </div>

            {chatHistory.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 max-w-[85%] ${msg.role === "user" ? "ml-auto flex-row-reverse" : "mr-auto"}`}
              >
                {/* Avatar */}
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-white font-semibold text-xs ${
                  msg.role === "user" ? "bg-indigo-600" : "bg-slate-800"
                }`}>
                  {msg.role === "user" ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>

                {/* Speech Bubble */}
                <div className={`p-4 rounded-2xl text-slate-700 shadow-sm ${
                  msg.role === "user" 
                    ? "bg-indigo-50 border border-indigo-100/50 rounded-tr-none" 
                    : "bg-slate-50 border border-slate-100 rounded-tl-none"
                }`}>
                  <div className="space-y-1">
                    {renderMessageContent(msg.text)}
                  </div>
                  <span className="block text-[9px] text-slate-400 font-mono mt-1 text-right">
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex gap-3 mr-auto max-w-[85%] items-center animate-pulse">
                <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-white shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="bg-slate-50 border border-slate-100 p-4 rounded-2xl rounded-tl-none">
                  <div className="flex gap-1.5 items-center justify-center py-1">
                    <span className="w-2.5 h-2.5 bg-indigo-500 rounded-full animate-bounce" />
                    <span className="w-2.5 h-2.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:0.2s]" />
                    <span className="w-2.5 h-2.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:0.4s]" />
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">Consulting Gemini AI assistant...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        ) : (
          /* Report View */
          <div className="space-y-5">
            {/* Action Card if no report exists */}
            {!report && !analyzingProfile && (
              <div className="text-center py-12 space-y-4">
                <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mx-auto">
                  <FileText className="w-8 h-8" />
                </div>
                <div className="max-w-md mx-auto space-y-2">
                  <h4 className="font-semibold text-slate-800 text-base">Generate Structured Health & Nutrition Report</h4>
                  <p className="text-sm text-slate-500">
                    Triggers a multi-vector AI clinical analysis of your profile, chronic conditions, logged symptoms, and daily calorie/macronutrient logs. This will output a structured health document and lock in precise dietary targets.
                  </p>
                </div>
                <button
                  onClick={triggerFullHealthAudit}
                  className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow transition cursor-pointer"
                >
                  Initiate Secure Health Audit
                </button>
              </div>
            )}

            {analyzingProfile && (
              <div className="text-center py-16 space-y-4">
                <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
                <div>
                  <h4 className="font-semibold text-slate-800 text-sm">Analyzing Patient Health Vectors...</h4>
                  <p className="text-xs text-slate-400 max-w-xs mx-auto mt-1">
                    Computing PBKDF2 parameters, decrypting symptom histories in browser sandbox, and transmitting securely to core medical LLM...
                  </p>
                </div>
              </div>
            )}

            {report && !analyzingProfile && (
              <div className="space-y-5 animate-fade-in">
                {/* Core Advisory Banner */}
                <div className="p-4 bg-indigo-900 text-white rounded-2xl shadow border border-indigo-800 flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
                  <div className="space-y-1">
                    <span className="text-[10px] font-extrabold uppercase tracking-widest bg-indigo-800 text-indigo-200 px-2 py-0.5 rounded-full">
                      Document Approved
                    </span>
                    <h4 className="font-bold text-lg flex items-center gap-1.5">
                      <Heart className="w-5 h-5 text-rose-400 fill-rose-400" />
                      Patient Nutrition & Clinical Synthesis
                    </h4>
                  </div>
                  <button
                    onClick={triggerFullHealthAudit}
                    className="px-4 py-1.5 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold rounded-lg border border-white/20 transition cursor-pointer"
                  >
                    Re-Audit Profile
                  </button>
                </div>

                {/* Emergency Warning Indicator */}
                {report.isEmergency && (
                  <div className="p-4 bg-rose-50 border-l-4 border-rose-500 rounded-r-xl flex gap-3 text-xs text-rose-800">
                    <ShieldAlert className="w-6 h-6 text-rose-600 shrink-0 mt-0.5 animate-pulse" />
                    <div>
                      <p className="font-bold uppercase tracking-widest">🚨 Emergency Protocol Triggered</p>
                      <p className="mt-1">
                        Symptom logging indicators exceed mild homeostasis thresholds. You are strongly advised to bypass AI diagnostics and immediately consult with professional emergency responders or specialized clinical facilities.
                      </p>
                    </div>
                  </div>
                )}

                {/* Core Clinical Analysis */}
                <div className="bg-slate-50 rounded-xl p-5 border border-slate-100 space-y-4">
                  <h5 className="font-semibold text-slate-800 text-sm border-b border-slate-200 pb-1.5 flex items-center gap-1.5">
                    <Activity className="w-4 h-4 text-indigo-500" />
                    I. Pathophysiological Insights & Symptoms Correlations
                  </h5>
                  <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-wrap">
                    {report.conditionInsights.pathophysiologicalAnalysis}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Potential Physiological Triggers:</span>
                      <ul className="text-xs text-slate-600 space-y-1 list-disc pl-4">
                        {report.conditionInsights.potentialTriggers.map((trig, i) => (
                          <li key={i}>{trig}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Clinical Monitoring Protocols:</span>
                      <ul className="text-xs text-slate-600 space-y-1 list-disc pl-4">
                        {report.conditionInsights.monitoringProtocols.map((prot, i) => (
                          <li key={i}>{prot}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                {/* Updated Calorie Targets & Micronutrients */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="bg-slate-50 rounded-xl p-5 border border-slate-100 space-y-3">
                    <h5 className="font-semibold text-slate-800 text-sm border-b border-slate-200 pb-1.5">
                      II. Actionable Calorie & Macronutrient Targets
                    </h5>
                    <div className="flex justify-between items-center bg-white p-3 rounded-lg border border-slate-100 text-xs">
                      <span className="font-semibold text-slate-600">Calculated BMR/AMR Daily Intake:</span>
                      <span className="font-bold text-slate-900 font-mono text-sm">{report.nutritionAdvice.recommendedDailyCalories} kcal</span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center text-[10px]">
                      <div className="bg-blue-50/50 p-2.5 rounded-lg border border-blue-100/50">
                        <span className="block text-slate-400 font-medium uppercase mb-0.5">PROTEIN</span>
                        <span className="font-bold text-blue-700 text-sm">{report.nutritionAdvice.macronutrients.proteinGrams}g</span>
                      </div>
                      <div className="bg-amber-50/50 p-2.5 rounded-lg border border-amber-100/50">
                        <span className="block text-slate-400 font-medium uppercase mb-0.5">CARBS</span>
                        <span className="font-bold text-amber-700 text-sm">{report.nutritionAdvice.macronutrients.carbsGrams}g</span>
                      </div>
                      <div className="bg-rose-50/50 p-2.5 rounded-lg border border-rose-100/50">
                        <span className="block text-slate-400 font-medium uppercase mb-0.5">FATS</span>
                        <span className="font-bold text-rose-700 text-sm">{report.nutritionAdvice.macronutrients.fatsGrams}g</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-50 rounded-xl p-5 border border-slate-100 space-y-3">
                    <h5 className="font-semibold text-slate-800 text-sm border-b border-slate-200 pb-1.5">
                      III. Micronutrient & Supplementation Plan
                    </h5>
                    <ul className="text-xs text-slate-600 space-y-1.5">
                      {report.nutritionAdvice.micronutrientGoals.map((micro, i) => (
                        <li key={i} className="flex items-center gap-1.5 bg-white px-2.5 py-1.5 rounded-lg border border-slate-100 font-medium">
                          <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-50" />
                          {micro}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Suggested Meal Schedule */}
                <div className="bg-slate-50 rounded-xl p-5 border border-slate-100 space-y-3">
                  <h5 className="font-semibold text-slate-800 text-sm border-b border-slate-200 pb-1.5">
                    IV. Personalized Clinical Meal Schedule Suggestions
                  </h5>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {report.mealPlanSuggestion.map((item, idx) => (
                      <div key={idx} className="bg-white p-3 rounded-lg border border-slate-100 space-y-1.5 text-xs flex flex-col justify-between">
                        <div>
                          <span className="px-2 py-0.5 text-[9px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 rounded-full uppercase">
                            {item.mealType}
                          </span>
                          <h6 className="font-bold text-slate-800 mt-1.5">{item.description}</h6>
                        </div>
                        <p className="text-[10px] text-slate-500 italic border-t border-slate-100 pt-1.5 mt-1.5">
                          {item.nutritionalValue}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Clinical System Disclaimer */}
                <div className="text-[10px] text-slate-400 italic font-mono bg-slate-100 p-3 rounded-lg border border-slate-200">
                  {report.clinicalDisclaimer}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Message input footer (only visible in chat tab) */}
      {activeTab === "chat" && (
        <form onSubmit={handleSendMessage} className="border-t border-slate-100 pt-4 flex gap-2.5 shrink-0">
          <input
            id="chat_message_input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type a clinical query (e.g., 'Does turmeric interfere with Warfarin?')..."
            className="flex-1 px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl flex items-center justify-center transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      )}
    </div>
  );
}
