import OpenAI from "openai";

// One shared OpenAI-compatible client pointed at the Command Code gateway.
// Base URL and key come from backend/.env (loaded with override:true in config/env.js).
const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: process.env.OPENAI_BASE_URL
});

// Model name used for every chat/notification call
export const MODEL = process.env.OPENAI_MODEL || "deepseek/deepseek-v4.1-flash";

// Sends a messages array to the LLM and returns the assistant message.
// When `tools` is passed, the model may reply with tool_calls instead of text.
export async function callLLM(messages, tools) {
  const payload = {
    model: MODEL,
    messages,
    temperature: 0 // keep wording stable and factual
  };
  // Only attach tool definitions when the caller wants tool calling (chat agent)
  if (tools && tools.length > 0) {
    payload.tools = tools;
    payload.tool_choice = "auto";
  }
  const response = await client.chat.completions.create(payload);
  // Return the first (only) choice's message object
  return response.choices[0].message;
}
