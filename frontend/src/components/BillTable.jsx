function formatTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true
  });
}

export default function BillTable({ bills }) {
  if (!bills || bills.length === 0) {
    return <p className="empty">No bills for this date.</p>;
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Bill</th>
            <th>Time</th>
            <th>Items</th>
            <th>Payment</th>
            <th className="num">Total</th>
          </tr>
        </thead>
        <tbody>
          {bills.map((bill) => (
            <tr key={bill._id || bill.billId}>
              <td className="mono">{bill.billId}</td>
              <td>{formatTime(bill.timestamp)}</td>
              <td>{bill.items.map((item) => `${item.name} ×${item.qty}`).join(", ")}</td>
              <td className="cap">{bill.paymentMethod}</td>
              <td className="num">₹{bill.total.toLocaleString("en-IN")}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {bills.length >= 200 && <p className="muted">Showing the 200 most recent bills.</p>}
    </div>
  );
}
