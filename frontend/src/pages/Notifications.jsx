import { useEffect, useState } from "react";
import { api } from "../api.js";
import NotificationCard from "../components/NotificationCard.jsx";
import Icon from "../components/Icon.jsx";

function parseDate(dateStr) {
  return new Date(`${dateStr}T12:00:00+05:30`);
}

function weekdayLabel(dateStr) {
  const date = parseDate(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", weekday: "long" });
}

function shortDate(dateStr) {
  const date = parseDate(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

function BriefingsSkeleton() {
  return (
    <div className="briefing-desk" aria-busy="true">
      <p className="sr-only" role="status">Loading briefings</p>
      <div className="briefing-index" aria-hidden="true">
        <span className="skeleton skel-heading" />
        <span className="skeleton skel-index-item" />
      </div>
      <div className="briefing-sheet" aria-hidden="true">
        <span className="skeleton skel-sheet-date" />
        <span className="skeleton skel-sheet-title" />
        <span className="skeleton skel-line" />
        <span className="skeleton skel-line" />
        <span className="skeleton skel-line short" />
        <span className="skeleton skel-sheet-proof" />
      </div>
    </div>
  );
}

function GenerateButton({ generating, onClick }) {
  return (
    <button
      type="button"
      className="btn primary"
      onClick={onClick}
      disabled={generating}
      aria-busy={generating || undefined}
    >
      {generating ? (
        <span className="spinner" aria-hidden="true" />
      ) : (
        <Icon name="refresh" size={16} />
      )}
      Generate briefing now
    </button>
  );
}

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [selectedDate, setSelectedDate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    async function fetchBriefings() {
      try {
        const data = await api.get("/api/notifications");
        if (!active) return;
        setNotifications(data.notifications || []);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchBriefings();
    return () => {
      active = false;
    };
  }, [reloadKey]);

  function reload() {
    setError("");
    setLoading(true);
    setReloadKey((key) => key + 1);
  }

  async function generateNow() {
    setGenerating(true);
    setError("");
    setStatus("Generating briefing");
    try {
      const res = await api.post("/api/notifications/generate", {});
      const data = await api.get("/api/notifications");
      setNotifications(data.notifications || []);
      setSelectedDate(res?.notification?.targetDate ?? null);
      setStatus("Briefing ready");
    } catch (err) {
      setError(err.message);
      setStatus("");
    } finally {
      setGenerating(false);
    }
  }

  const active =
    notifications.find((n) => n.targetDate === selectedDate) || notifications[0] || null;
  const canGenerate = !loading && notifications.length > 0;

  return (
    <section className="view" aria-labelledby="briefings-title">
      <header className="view-head">
        <div>
          <h1 id="briefings-title" tabIndex={-1}>Briefings</h1>
          <p className="view-sub">
            Nightly prep briefings built from the last four same-weekday dates in your bills.
          </p>
        </div>
        {canGenerate && <GenerateButton generating={generating} onClick={generateNow} />}
      </header>

      <p className="sr-only" role="status">{status}</p>

      {error && (
        <div className="alert" role="alert">
          <Icon name="alert" size={18} />
          <p>{error}</p>
          <button type="button" className="btn" onClick={reload}>
            <Icon name="refresh" size={16} />
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <BriefingsSkeleton />
      ) : notifications.length === 0 ? (
        error ? null : (
          <div className="empty-sheet">
            <h2 className="empty-title">No briefings yet</h2>
            <p className="empty-desc">
              Generate tomorrow&apos;s prep briefing from the last four same-weekday dates in your bills.
            </p>
            <GenerateButton generating={generating} onClick={generateNow} />
          </div>
        )
      ) : (
        <div className="briefing-desk">
          <aside className="briefing-index" aria-labelledby="on-file-title">
            <div className="index-head">
              <h2 className="index-heading" id="on-file-title">On file</h2>
              <span className="index-count">{notifications.length}</span>
            </div>
            <ul className="index-list">
              {notifications.map((n) => {
                const selected = active?.targetDate === n.targetDate;
                return (
                  <li key={n.targetDate}>
                    <button
                      type="button"
                      className={`index-item${selected ? " is-active" : ""}`}
                      aria-current={selected ? "true" : undefined}
                      onClick={() => setSelectedDate(n.targetDate)}
                    >
                      <span className="index-weekday">{weekdayLabel(n.targetDate)}</span>
                      <span className="index-date">{shortDate(n.targetDate)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>
          {active && <NotificationCard notification={active} />}
        </div>
      )}
    </section>
  );
}
