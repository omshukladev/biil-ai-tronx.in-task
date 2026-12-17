import { callLLM } from "./llm.js";
import { toolDefinitions, getSalesStats, getForecast, searchProduct } from "./tools.js";

// Whitelist: the LLM can only invoke functions listed here, by exact name
const TOOLS = { getSalesStats, getForecast, searchProduct };
// Hard cap on tool-calling rounds so a confused model can't loop forever
const MAX_STEPS = 4;

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// Today's date string in IST (ignores server timezone)
function todayIST() {
  return new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
}

// Weekday of a YYYY-MM-DD calendar date (0 = Sunday)
function weekdayOf(dateStr) {
  return new Date(`${dateStr}T00:00:00Z`).getUTCDay();
}

// System prompt = the agent's rules. Numbers may only come from tool results.
function systemPrompt() {
  const today = todayIST();
  return [
    "You are BillAI, an analytics assistant for a restaurant's billing data (currency: Indian rupees, ₹).",
    `Today is ${today} (${DAY_NAMES[weekdayOf(today)]}), timezone Asia/Kolkata.`,
    "Rules:",
    "- NEVER invent, estimate, or calculate numbers yourself. Every number in your answer MUST come from tool results.",
    "- For any question about sales, bills, products, comparisons, or predictions, call the appropriate tool first.",
    "- Use getSalesStats for historical facts, getForecast for predictions about a date, searchProduct to resolve product names.",
    "- Convert relative dates (yesterday, last Friday, tomorrow, next week) to YYYY-MM-DD using today's date.",
    "- If a tool returns noData or an error, say clearly that there is no data for that request. Do not guess.",
    "- State the date range / dates your numbers cover. Keep answers short, direct, numbers first, then brief context.",
    "- For forecasts, phrase as expectation (e.g. 'Friday typically moves about X units'), never certainty.",
    "- Do not mention tools, JSON, or internal mechanics in the answer text."
  ].join("\n");
}

// One-line human summary of a tool result, stored in the trace shown by the UI
function summarize(tool, result) {
  if (!result) return "no result";
  if (result.error) return `error: ${result.error}`;
  if (result.noData) return "no data";
  if (tool === "getSalesStats") {
    return `${result.from}..${result.to}: sales ${result.totalSales}, bills ${result.billCount}, rows ${result.rows.length}`;
  }
  if (tool === "getForecast") {
    return `${result.date} (${result.dayOfWeek}): expected sales ${result.expectedTotalSales}, products ${result.products.length}`;
  }
  if (tool === "searchProduct") {
    return `products ${result.products.length}, categories ${result.categories.length}`;
  }
  return "ok";
}

// Main entry: asks the bot a question.
// history = prior { role, content } messages for short-term context.
// Returns { answer, trace } where trace proves which data produced the answer.
export async function askBot(message, history = []) {
  const messages = [
    { role: "system", content: systemPrompt() },
    // keep only the last 10 turns so context stays small
    ...history.slice(-10).map((m) => ({ role: m.role, content: m.content })),
    { role: "user", content: message }
  ];
  const trace = [];

  // Tool-calling loop: ask model -> run requested tools -> feed results back
  for (let step = 0; step < MAX_STEPS; step++) {
    const reply = await callLLM(messages, toolDefinitions);

    // No tool calls means the model has composed the final answer
    if (!reply.tool_calls || reply.tool_calls.length === 0) {
      return {
        answer: reply.content || "I don't have data for that.",
        trace
      };
    }

    // Append the assistant's tool-call message to the conversation
    messages.push(reply);

    // Execute every tool call the model asked for, in order
    for (const call of reply.tool_calls) {
      const name = call.function.name;
      // Arguments arrive as a JSON string; parse defensively
      let args = {};
      try {
        args = JSON.parse(call.function.arguments || "{}");
      } catch {
        args = {};
      }

      // Only tools in the whitelist can run; bad args/errors become { error }
      let result;
      if (TOOLS[name]) {
        try {
          result = await TOOLS[name](args);
        } catch (err) {
          result = { error: err.message };
        }
      } else {
        result = { error: `Unknown tool: ${name}` };
      }

      // Record what was called + a summary for the UI trace
      trace.push({ tool: name, args, summary: summarize(name, result) });

      // Feed the deterministic result back to the model as a tool message
      messages.push({
        role: "tool",
        tool_call_id: call.id,
        content: JSON.stringify(result)
      });
    }
  }

  // Safety fallback if the loop cap is reached
  return {
    answer: "I couldn't finish that in the steps allowed. Try a more specific question.",
    trace
  };
}
