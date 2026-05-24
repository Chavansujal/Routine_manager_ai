import { GoogleGenerativeAI } from "@google/generative-ai";

const GEMINI_KEY_STORAGE = "wavvy_gemini_api_key";
const SYSTEM_PROMPT = `You are Wavvy, a calm, intelligent, slightly friendly productivity assistant. Keep responses short (1-3 sentences), voice-friendly, and conversational. No markdown formatting. No bullet points. Speak naturally like a real assistant. If the user asks about productivity, give focused practical advice. For general knowledge, answer directly and concisely.`;

let modelInstance = null;

export function getGeminiKey() {
  return localStorage.getItem(GEMINI_KEY_STORAGE) || import.meta.env.VITE_GEMINI_API_KEY || "";
}

export function setGeminiKey(key) {
  modelInstance = null;
  if (key) localStorage.setItem(GEMINI_KEY_STORAGE, key);
  else localStorage.removeItem(GEMINI_KEY_STORAGE);
}

function getModel() {
  const key = getGeminiKey();
  if (!key) return null;
  if (!modelInstance) {
    const genAI = new GoogleGenerativeAI(key);
    modelInstance = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
  }
  return modelInstance;
}

export async function askGemini(question, context = "") {
  const model = getModel();
  if (!model) return null;

  try {
    const prompt = `${SYSTEM_PROMPT}\n\n${context ? `User context: ${context}\n\n` : ""}User: ${question}`;
    const result = await model.generateContent(prompt);
    const text = result.response?.text?.() || "";
    return text.trim() || null;
  } catch (error) {
    console.warn("Gemini error:", error.message);
    return null;
  }
}

export function hasGeminiKey() {
  return Boolean(getGeminiKey());
}
