import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";
import NotificationCard from "../components/NotificationCard.jsx";

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.get("/api/notifications");
      setNotifications(data.notifications || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function generateNow() {
    setGenerating(true);
    setError("");
    try {
      await api.post("/api/notifications/generate", {});
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  }

  return (
    <section>
      <div className="page-head">
        <div>
          <h2>Tomorrow&apos;s Briefing</h2>
          <p className="muted">Nightly prep briefing generated from the last 4 same-weekday days.</p>
        </div>
        <button type="button" className="btn primary" onClick={generateNow} disabled={generating}>
          {generating ? "Generating…" : "Generate briefing now"}
        </button>
      </div>

      {error && (
        <div className="error-banner">
          {error}
          <button type="button" className="btn" onClick={load}>Retry</button>
        </div>
      )}

      {loading ? (
        <p className="muted">Loading…</p>
      ) : notifications.length === 0 ? (
        <p className="empty">No briefings yet — generate one.</p>
      ) : (
        <div className="stack">
          {notifications.map((n) => (
            <NotificationCard key={n.targetDate} notification={n} />
          ))}
        </div>
      )}
    </section>
  );
}
