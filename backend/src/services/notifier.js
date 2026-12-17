import Notification from "../models/Notification.js";
import { callLLM } from "./llm.js";
import { forecastFor } from "./forecast.js";

// Keep only the facts the briefing needs (smaller prompt + smaller stored doc).
// These numbers are never edited by the LLM.
function trimFacts(facts) {
  return {
    date: facts.date,
    dayOfWeek: facts.dayOfWeek,
    basedOnDates: facts.basedOnDates,
    expectedTotalSales: facts.expectedTotalSales,
    expectedBillCount: facts.expectedBillCount,
    topProducts: facts.products.slice(0, 10).map((p) => ({
      name: p.name,
      category: p.category,
      expectedQty: p.expectedQty,
      expectedRevenue: p.expectedRevenue,
      trend: p.trend
    }))
  };
}

// Pull { title, body } out of the LLM reply; tolerate code fences around JSON.
function parseBriefing(text, dateStr, dayOfWeek) {
  const fallbackTitle = `Prep briefing for ${dateStr} (${dayOfWeek})`;
  if (!text) return { title: fallbackTitle, body: "No briefing text was generated." };
  const cleaned = text.replace(/```json|```/g, "").trim();
  try {
    const parsed = JSON.parse(cleaned);
    if (parsed.title && parsed.body) {
      return { title: String(parsed.title), body: String(parsed.body) };
    }
  } catch {
    // model broke the JSON contract; keep its text as the body
  }
  return { title: fallbackTitle, body: cleaned.slice(0, 800) };
}

// Build and store the briefing for one target date.
// 1. Deterministic forecast (facts)
// 2. LLM writes title + body from those facts only
// 3. Upsert Notification by targetDate; facts are saved untouched
export async function generateFor(dateStr) {
  const forecast = await forecastFor(dateStr);
  if (forecast.noData) {
    return { notification: null, noData: true };
  }

  const facts = trimFacts(forecast);
  const prompt = [
    "You write a short daily prep briefing for a restaurant manager.",
    "Use ONLY the facts JSON below. Do not change, add, or invent any numbers.",
    `Facts:\n${JSON.stringify(facts, null, 2)}`,
    "Return JSON only (no markdown fences) with exactly two keys:",
    '{"title":"max 8 words","body":"2 to 5 short sentences"}',
    "The body must cover: expected total sales and bill count for the day, the top items to prep, any item with trend up or down, and the reference dates used."
  ].join("\n\n");

  const reply = await callLLM([{ role: "user", content: prompt }]);
  const { title, body } = parseBriefing(reply.content, dateStr, facts.dayOfWeek);

  const notification = await Notification.findOneAndUpdate(
    { targetDate: dateStr },
    { title, body, facts, createdAt: new Date() },
    { upsert: true, new: true }
  );

  return { notification, noData: false };
}
