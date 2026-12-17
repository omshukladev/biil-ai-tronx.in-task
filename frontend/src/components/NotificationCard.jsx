import { useId, useState } from "react";
import Icon from "./Icon.jsx";

function formatINR(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN")}`;
}

function formatQty(value) {
  return Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 1 });
}

function formatBriefingDate(dateStr) {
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

function TrendTag({ trend }) {
  const value = String(trend || "flat").toLowerCase();
  if (value === "up") {
    return (
      <span className="trend trend-up">
        <Icon name="trendUp" size={14} />
        <span>Up</span>
      </span>
    );
  }
  if (value === "down") {
    return (
      <span className="trend trend-down">
        <Icon name="trendDown" size={14} />
        <span>Down</span>
      </span>
    );
  }
  return (
    <span className="trend trend-flat">
      <Icon name="trendFlat" size={14} />
      <span>Flat</span>
    </span>
  );
}

export default function NotificationCard({ notification }) {
  const [open, setOpen] = useState(false);
  const factsId = useId();
  const titleId = useId();
  const facts = notification.facts || {};
  const products = facts.topProducts || [];
  const basedOn = facts.basedOnDates || [];
  const billCount = facts.expectedBillCount;

  return (
    <article className="briefing-sheet" aria-labelledby={titleId}>
      <p className="briefing-date">{formatBriefingDate(notification.targetDate)}</p>
      <h2 className="briefing-title" id={titleId}>{notification.title}</h2>
      <p className="briefing-body">{notification.body}</p>

      <div className="proof">
        <button
          type="button"
          className="disclosure"
          aria-expanded={open}
          aria-controls={factsId}
          onClick={() => setOpen((v) => !v)}
        >
          <span>{open ? "Hide underlying data" : "View underlying data"}</span>
          <span className="disclosure-icon">
            <Icon name="chevronDown" size={18} />
          </span>
        </button>

        <div className="proof-panel" id={factsId} hidden={!open}>
          <dl className="fact-grid">
            <div className="fact">
              <dt>Expected sales</dt>
              <dd>{formatINR(facts.expectedTotalSales || 0)}</dd>
            </div>
            <div className="fact">
              <dt>Expected bills</dt>
              <dd>
                {billCount === undefined || billCount === null
                  ? "Not available"
                  : Number(billCount).toLocaleString("en-IN")}
              </dd>
            </div>
            <div className="fact fact-wide">
              <dt>Based on</dt>
              <dd>{basedOn.length > 0 ? basedOn.join(" · ") : "Not available"}</dd>
            </div>
          </dl>

          {products.length > 0 && (
            <div
              className="table-scroll"
              role="region"
              aria-label="Expected product quantities"
              tabIndex={0}
            >
              <table className="ledger-table facts-table">
                <thead>
                  <tr>
                    <th scope="col">Product</th>
                    <th scope="col">Category</th>
                    <th scope="col" className="num">Expected qty</th>
                    <th scope="col" className="num">Expected revenue</th>
                    <th scope="col">Trend</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.name}>
                      <td>{p.name}</td>
                      <td>{p.category}</td>
                      <td className="num">{formatQty(p.expectedQty)}</td>
                      <td className="num">{formatINR(p.expectedRevenue || 0)}</td>
                      <td><TrendTag trend={p.trend} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
