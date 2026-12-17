import { useState } from "react";

export default function NotificationCard({ notification }) {
  const [open, setOpen] = useState(false);
  const facts = notification.facts || {};
  const products = facts.topProducts || [];

  return (
    <article className="card notification">
      <div className="notification-head">
        <span className="date-badge">{notification.targetDate}</span>
        <h3>{notification.title}</h3>
      </div>
      <p className="notification-body">{notification.body}</p>

      <button type="button" className="link-btn" onClick={() => setOpen((v) => !v)}>
        {open ? "Hide underlying data" : "View underlying data"}
      </button>

      {open && (
        <div className="facts">
          <p className="muted">
            Expected sales: <strong>₹{Number(facts.expectedTotalSales || 0).toLocaleString("en-IN")}</strong>
            {" · "}Expected bills: <strong>{facts.expectedBillCount ?? "—"}</strong>
          </p>
          {facts.basedOnDates && facts.basedOnDates.length > 0 && (
            <p className="muted">Based on: {facts.basedOnDates.join(", ")}</p>
          )}
          {products.length > 0 && (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th className="num">Expected Qty</th>
                    <th className="num">Expected Revenue</th>
                    <th>Trend</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.name}>
                      <td>{p.name}</td>
                      <td>{p.category}</td>
                      <td className="num">{p.expectedQty}</td>
                      <td className="num">₹{Number(p.expectedRevenue || 0).toLocaleString("en-IN")}</td>
                      <td className="cap">{p.trend}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
