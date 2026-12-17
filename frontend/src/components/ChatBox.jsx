import { Fragment, useEffect, useRef, useState } from "react";
import { api } from "../api.js";
import Icon from "./Icon.jsx";

const STARTERS = [
  "What were total sales last Friday?",
  "Which item will be most popular tomorrow?",
  "What should we prep for Friday?"
];

function renderInline(text) {
  const parts = String(text).split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, index) => {
    if (part.length > 4 && part.startsWith("**") && part.endsWith("**")) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    if (part.length > 2 && part.startsWith("`") && part.endsWith("`")) {
      return <code key={index}>{part.slice(1, -1)}</code>;
    }
    return part;
  });
}

function splitRow(line) {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function isSeparator(line) {
  const cells = splitRow(line);
  return cells.length > 0 && cells.every((cell) => /^:?-+:?$/.test(cell));
}

function renderAnswer(content) {
  if (!content) return null;
  const lines = String(content).replace(/\r\n/g, "\n").split("\n");
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i += 1;
      continue;
    }

    if (line.trim().startsWith("|") && i + 1 < lines.length && isSeparator(lines[i + 1])) {
      const header = splitRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(splitRow(lines[i]));
        i += 1;
      }
      const numericColumns = header.map((cell) =>
        /^(#|qty|quantity|revenue|total|count|sales|units|amount)$/i.test(
          cell.replace(/\*\*/g, "").trim()
        )
      );
      blocks.push(
        <div className="answer-table-wrap" key={`table-${blocks.length}`}>
          <table className="answer-table">
            <thead>
              <tr>
                {header.map((cell, index) => (
                  <th
                    key={index}
                    scope="col"
                    className={numericColumns[index] ? "num" : undefined}
                  >
                    {renderInline(cell)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {row.map((cell, cellIndex) => {
                    const numeric =
                      numericColumns[cellIndex] ||
                      /^[~+-]?₹?[\d,]+(\.\d+)?%?$/.test(cell);
                    return (
                      <td key={cellIndex} className={numeric ? "num" : undefined}>
                        {renderInline(cell)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    if (/^\s*[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ""));
        i += 1;
      }
      blocks.push(
        <ul className="answer-list" key={`ul-${blocks.length}`}>
          {items.map((item, index) => (
            <li key={index}>{renderInline(item)}</li>
          ))}
        </ul>
      );
      continue;
    }

    if (/^\s*\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ""));
        i += 1;
      }
      blocks.push(
        <ol className="answer-list" key={`ol-${blocks.length}`}>
          {items.map((item, index) => (
            <li key={index}>{renderInline(item)}</li>
          ))}
        </ol>
      );
      continue;
    }

    const paragraph = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !(lines[i].trim().startsWith("|") && i + 1 < lines.length && isSeparator(lines[i + 1]))
    ) {
      paragraph.push(lines[i]);
      i += 1;
    }
    blocks.push(
      <p className="answer-para" key={`p-${blocks.length}`}>
        {paragraph.map((text, index) => (
          <Fragment key={index}>
            {index > 0 && <br />}
            {renderInline(text)}
          </Fragment>
        ))}
      </p>
    );
  }

  return blocks;
}

function formatArgs(args) {
  if (!args || typeof args !== "object") return "";
  const entries = Object.entries(args);
  if (entries.length === 0) return "";
  return entries
    .map(([key, value]) => `${key} ${Array.isArray(value) ? value.join(", ") : String(value)}`)
    .join(" · ");
}

function Trace({ trace }) {
  return (
    <div className="evidence" role="group" aria-label="Evidence from tools">
      <p className="evidence-title">Evidence</p>
      <ol className="evidence-list">
        {trace.map((item, index) => {
          const args = formatArgs(item.args);
          return (
            <li key={index} className="evidence-item">
              <span className="evidence-tool">{item.tool}</span>
              <span className="evidence-summary">{item.summary}</span>
              {args && <span className="evidence-args">{args}</span>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default function ChatBox() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const transcriptRef = useRef(null);
  const inputRef = useRef(null);
  const initialScroll = useRef(true);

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
    if (historyLoading) return;
    const el = transcriptRef.current;
    if (!el) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const behavior = initialScroll.current || reduceMotion ? "auto" : "smooth";
    initialScroll.current = false;
    el.scrollTo({ top: el.scrollHeight, behavior });
  }, [messages, loading, historyLoading]);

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
    if (!input.trim()) {
      inputRef.current?.focus();
      return;
    }
    send(input);
  }

  function onKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send(input);
    }
  }

  return (
    <div className="chat-shell">
      <div
        className="transcript"
        role="log"
        aria-live="polite"
        aria-label="Conversation"
        aria-busy={historyLoading || undefined}
        ref={transcriptRef}
      >
        {historyLoading && (
          <p className="transcript-note" role="status">Loading conversation…</p>
        )}

        {!historyLoading && messages.length === 0 && (
          <div className="chat-intro">
            <h2 className="chat-intro-title">Start with a question</h2>
            <p className="chat-intro-text">
              Ask about sales, products, or forecasts. Every answer lists the tools and dates it used.
            </p>
            <div className="starters">
              <p className="starters-title">Example questions</p>
              <ol className="starter-list">
                {STARTERS.map((question, index) => (
                  <li key={question}>
                    <button
                      type="button"
                      className="starter"
                      onClick={() => send(question)}
                    >
                      <span className="starter-num" aria-hidden="true">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="starter-q">{question}</span>
                      <span className="starter-icon">
                        <Icon name="arrowRight" size={16} />
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}

        {messages.length > 0 && (
          <div className="entries">
            {messages.map((m, index) => (
              <div key={index} className={`entry entry-${m.role}`}>
                <span className="entry-speaker">{m.role === "user" ? "You" : "BillAI"}</span>
                <div className="entry-body">
                  {m.role === "user" ? (
                    <p className="question">{m.content}</p>
                  ) : m.error ? (
                    <p className="answer-error" role="alert">
                      <Icon name="alert" size={16} />
                      <span>{m.content}</span>
                    </p>
                  ) : (
                    <>
                      <div className="answer">{renderAnswer(m.content)}</div>
                      {m.trace && m.trace.length > 0 && <Trace trace={m.trace} />}
                    </>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="entry entry-assistant entry-pending">
                <span className="entry-speaker">BillAI</span>
                <div className="entry-body">
                  <p className="thinking">
                    Thinking
                    <span className="thinking-dots" aria-hidden="true">
                      <span /><span /><span />
                    </span>
                    <span className="sr-only">…</span>
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <form className="composer" onSubmit={onSubmit}>
        <label className="sr-only" htmlFor="chat-question">Ask a question</label>
        <textarea
          id="chat-question"
          ref={inputRef}
          rows={1}
          placeholder="Ask about sales, products, or forecasts"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          disabled={loading}
        />
        <button
          type="submit"
          className="btn primary composer-send"
          disabled={loading}
          aria-busy={loading || undefined}
        >
          {loading ? (
            <span className="spinner" aria-hidden="true" />
          ) : (
            <Icon name="arrowRight" size={16} />
          )}
          <span>Send</span>
        </button>
      </form>
    </div>
  );
}
