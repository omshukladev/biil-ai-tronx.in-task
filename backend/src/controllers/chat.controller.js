import ChatMessage from "../models/ChatMessage.js";
import { askBot } from "../services/agent.js";

// POST /api/chat  body: { message }
// Sends the user's question to the AI agent, stores the exchange,
// and returns the grounded answer plus the list of tools it used.
export async function ask(req, res, next) {
  try {
    // Step 1: read and validate the message (plain check, no validation library)
    const { message } = req.body || {};
    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ error: "message must be a non-empty string" });
    }

    // Step 2: load the last 10 stored messages (newest first) and flip them
    // into chronological order to pass as short-term memory to the LLM
    const recent = await ChatMessage.find().sort({ createdAt: -1, _id: -1 }).limit(10).lean();
    const history = recent.reverse().map((m) => ({ role: m.role, content: m.content }));

    // Step 3: run the AI agent — it calls Mongo-backed tools, never guesses numbers
    const { answer, trace } = await askBot(message.trim(), history);

    // Step 4: persist both sides of the conversation so history survives refresh
    await ChatMessage.create({ role: "user", content: message.trim() });
    await ChatMessage.create({ role: "assistant", content: answer, toolTrace: trace });

    // Step 5: return the answer and which tools/dates produced those numbers
    res.json({ answer, trace });
  } catch (err) {
    // forward any unexpected error to middleware/error.js
    next(err);
  }
}

// GET /api/chat/history
// Returns up to the last 50 messages in chronological order for the UI
export async function getHistory(req, res, next) {
  try {
    const messages = await ChatMessage.find().sort({ createdAt: 1, _id: 1 }).limit(50).lean();
    res.json({ messages });
  } catch (err) {
    next(err);
  }
}
