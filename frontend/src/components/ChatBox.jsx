import { useEffect, useRef, useState } from "react";
import { api } from "../api.js";

const STARTERS = [
  "What were total sales last Friday?",
  "Which item will be most popular tomorrow?",
  "What should we prep for Friday?"
];

function traceLabel(trace) {
  if (!trace || trace.length === 0) return "";
  return `Data used: ${trace.map((t) => `${t.tool} — ${t.summary}`).join(" · ")}`;
}

export default function ChatBox() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const bottomRef = useRef(null);

  useEffect(() => {
    let active = true;
    async function loadHistory() {
      try {
        const data = await api.get("/api/chat/history");
        if (!active) return;
        const list = (data.messages || []).map((m) => ({
          role: m.role,
          content: m.content,
          trace: m.toolTrace || []
        }));
        setMessages(list);
      } catch {
        // history is optional; chat still works without it
      } finally {
        if (active) setHistoryLoading(false);
      }
    }
    loadHistory();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function send(text) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: trimmed }]);
    setLoading(true);

    try {
      const res = await api.post("/api/chat", { message: trimmed });
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: res.answer || "Done.", trace: res.trace || [] }
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Something went wrong. Try again.", error: true }
      ]);
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(e) {
    e.preventDefault();
    send(input);
  }

  function onKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send(input);
    }
  }

  return (
    <div className="card chat">
      <div className="messages">
        {historyLoading ? (
          <p className="muted">Loading history…</p>
        ) : messages.length === 0 ? (
          <p className="muted">Ask anything about bills, sales, or tomorrow&apos;s forecast.</p>
        ) : null}

        {messages.map((m, i) => (
          <div key={i} className={`msg ${m.role}`}>
            <div className={`bubble${m.error ? " error" : ""}`}>
              <div className="content">{m.content}</div>
              {m.role === "assistant" && m.trace && m.trace.length > 0 && (
                <div className="trace">{traceLabel(m.trace)}</div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="msg assistant">
            <div className="bubble">
              <div className="content muted">Thinking…</div>
            </div>
          </div>
        )}

        {!historyLoading && messages.length === 0 && (
          <div className="starters">
            {STARTERS.map((q) => (
              <button key={q} type="button" className="chip" onClick={() => send(q)}>
                {q}
              </button>
            ))}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      <form className="chat-input" onSubmit={onSubmit}>
        <textarea
          rows={1}
          placeholder="Ask about sales, products, or forecasts…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          disabled={loading}
        />
        <button type="submit" className="btn primary" disabled={loading || !input.trim()}>
          Send
        </button>
      </form>
    </div>
  );
}
