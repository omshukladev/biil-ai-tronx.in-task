import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";
import BillTable from "../components/BillTable.jsx";

function todayIST() {
  return new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
}

export default function Dashboard() {
  const [date, setDate] = useState(todayIST());
  const [summary, setSummary] = useState(null);
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [s, b] = await Promise.all([
        api.get(`/api/summary?date=${date}`),
        api.get(`/api/bills?date=${date}`)
      ]);
      setSummary(s);
      setBills(b.bills || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    load();
  }, [load]);

  const top = summary && summary.topProducts && summary.topProducts.length > 0
    ? summary.topProducts[0].name
    : "—";

  return (
    <section>
      <div className="page-head">
        <h2>Daily Sales</h2>
        <label className="date-field">
          Date
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
      </div>

      {error && (
        <div className="error-banner">
          {error}
          <button type="button" className="btn" onClick={load}>Retry</button>
        </div>
      )}

      {loading ? (
        <p className="muted">Loading…</p>
      ) : (
        <>
          <div className="cards">
            <div className="card stat">
              <span className="label">Total Sales</span>
              <span className="value">₹{Number(summary?.totalSales || 0).toLocaleString("en-IN")}</span>
            </div>
            <div className="card stat">
              <span className="label">Bills</span>
              <span className="value">{Number(summary?.billCount || 0).toLocaleString("en-IN")}</span>
            </div>
            <div className="card stat">
              <span className="label">Top Product</span>
              <span className="value small">{top}</span>
            </div>
          </div>

          <div className="card">
            <h3>Top 5 Products</h3>
            {summary && summary.topProducts && summary.topProducts.length > 0 ? (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Category</th>
                      <th className="num">Qty</th>
                      <th className="num">Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.topProducts.map((p) => (
                      <tr key={p.name}>
                        <td>{p.name}</td>
                        <td>{p.category}</td>
                        <td className="num">{p.qty}</td>
                        <td className="num">₹{p.revenue.toLocaleString("en-IN")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="empty">No sales for this date.</p>
            )}
          </div>

          <div className="card">
            <div className="card-head">
              <h3>Bills</h3>
              <span className="muted">{bills.length} shown</span>
            </div>
            <BillTable bills={bills} />
          </div>
        </>
      )}
    </section>
  );
}
