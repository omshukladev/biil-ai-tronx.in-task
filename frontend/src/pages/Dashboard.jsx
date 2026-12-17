import { useEffect, useState } from "react";
import { api } from "../api.js";
import BillTable from "../components/BillTable.jsx";
import Icon from "../components/Icon.jsx";

function todayIST() {
  return new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
}

function formatLongDate(dateStr) {
  const date = new Date(`${dateStr}T12:00:00+05:30`);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

function formatINR(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN")}`;
}

function DashboardSkeleton({ date }) {
  return (
    <div aria-busy="true">
      <p className="sr-only" role="status">Loading daily sales for {formatLongDate(date)}</p>
      <div aria-hidden="true">
        <div className="summary-band skeleton-band">
          <div className="total-block">
            <span className="skeleton skel-label" />
            <span className="skeleton skel-total" />
          </div>
          <div className="summary-side">
            <div className="metric">
              <span className="metric-label">Bills</span>
              <span className="skeleton skel-metric" />
            </div>
            <div className="metric">
              <span className="metric-label">Top product</span>
              <span className="skeleton skel-metric-text" />
            </div>
          </div>
        </div>
        <div className="ledger-split">
          <div className="column products-col">
            <div className="section-head">
              <span className="skeleton skel-heading" />
              <span className="skeleton skel-note" />
            </div>
            {[0, 1, 2, 3, 4].map((i) => (
              <span className="skeleton skel-product-row" key={i} />
            ))}
          </div>
          <div className="column bills-col">
            <div className="section-head">
              <span className="skeleton skel-heading" />
              <span className="skeleton skel-note" />
            </div>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <span className="skeleton skel-bill-row" key={i} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [date, setDate] = useState(todayIST());
  const [summary, setSummary] = useState(null);
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    async function fetchDay() {
      try {
        const [s, b] = await Promise.all([
          api.get(`/api/summary?date=${date}`),
          api.get(`/api/bills?date=${date}`)
        ]);
        if (!active) return;
        setSummary(s);
        setBills(b.bills || []);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchDay();
    return () => {
      active = false;
    };
  }, [date, reloadKey]);

  function reload() {
    setError("");
    setLoading(true);
    setReloadKey((key) => key + 1);
  }

  function onDateChange(event) {
    setError("");
    setLoading(true);
    setDate(event.target.value);
  }

  const topProducts = summary?.topProducts || [];
  const top = topProducts[0];
  const hasSales = Boolean(summary && summary.billCount > 0);
  const maxQty = Math.max(topProducts[0]?.qty || 0, 1);

  return (
    <section className="view" aria-labelledby="daily-title">
      <header className="view-head">
        <div>
          <h1 id="daily-title" tabIndex={-1}>Daily sales</h1>
          <p className="view-sub">{formatLongDate(date)}</p>
        </div>
        <label className="field">
          <span className="field-label">Date</span>
          <input
            className="date-input"
            type="date"
            value={date}
            onChange={onDateChange}
          />
        </label>
      </header>

      {error ? (
        <div className="alert" role="alert">
          <Icon name="alert" size={18} />
          <p>{error}</p>
          <button type="button" className="btn" onClick={reload}>
            <Icon name="refresh" size={16} />
            Retry
          </button>
        </div>
      ) : loading ? (
        <DashboardSkeleton date={date} />
      ) : (
        <>
          <section className="summary-band" aria-label="Daily summary">
            <div className="total-block">
              <span className="metric-label">Total sales</span>
              {hasSales ? (
                <span className="total-value">{formatINR(summary?.totalSales)}</span>
              ) : (
                <>
                  <span className="total-empty">No sales recorded</span>
                  <span className="total-note">
                    No bills were logged on this date. Pick an earlier date to review.
                  </span>
                </>
              )}
            </div>
            <dl className="summary-side">
              <div className="metric">
                <dt className="metric-label">Bills</dt>
                <dd className="metric-value">
                  {Number(summary?.billCount || 0).toLocaleString("en-IN")}
                </dd>
              </div>
              <div className="metric">
                <dt className="metric-label">Top product</dt>
                <dd className="metric-value metric-value-text">{top ? top.name : "None"}</dd>
                {top && (
                  <dd className="metric-detail">
                    {top.category} · {Number(top.qty).toLocaleString("en-IN")} sold
                  </dd>
                )}
              </div>
            </dl>
          </section>

          <div className="ledger-split">
            <section className="column products-col" aria-labelledby="top-products-title">
              <div className="section-head">
                <h2 id="top-products-title">Top 5 products</h2>
                <span className="section-note">By quantity sold</span>
              </div>
              {topProducts.length > 0 ? (
                <>
                  <div className="rank-columns" aria-hidden="true">
                    <span />
                    <span />
                    <span>Qty</span>
                    <span>Revenue</span>
                  </div>
                  <ol className="rank-list">
                    {topProducts.map((p, i) => {
                      const width = Math.max(4, Math.round((p.qty / maxQty) * 100));
                      return (
                        <li className="rank-row" key={p.name}>
                          <span className="rank-num" aria-hidden="true">
                            {String(i + 1).padStart(2, "0")}
                          </span>
                          <div className="rank-main">
                            <span className="rank-name">{p.name}</span>
                            <span className="rank-cat">{p.category}</span>
                            <div className="rank-bar" aria-hidden="true">
                              <span style={{ width: `${width}%` }} />
                            </div>
                          </div>
                          <span className="rank-qty">{Number(p.qty).toLocaleString("en-IN")}</span>
                          <span className="rank-rev">{formatINR(p.revenue)}</span>
                        </li>
                      );
                    })}
                  </ol>
                </>
              ) : (
                <p className="empty">No product sales recorded for this date.</p>
              )}
            </section>

            <section className="column bills-col" aria-labelledby="bills-title">
              <div className="section-head">
                <h2 id="bills-title">Bills</h2>
                <span className="section-note">
                  {bills.length > 0 ? `${bills.length} shown` : "None for this date"}
                </span>
              </div>
              <BillTable bills={bills} />
            </section>
          </div>
        </>
      )}
    </section>
  );
}
