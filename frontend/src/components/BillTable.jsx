function formatTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true
  });
}

function formatINR(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN")}`;
}

export default function BillTable({ bills }) {
  if (!bills || bills.length === 0) {
    return <p className="empty">No bills for this date.</p>;
  }

  return (
    <div className="table-scroll" role="region" aria-label="Bills for this date" tabIndex={0}>
      <table className="ledger-table bills-table">
        <thead>
          <tr>
            <th scope="col">Bill</th>
            <th scope="col">Time</th>
            <th scope="col">Items</th>
            <th scope="col">Payment</th>
            <th scope="col" className="num">Total</th>
          </tr>
        </thead>
        <tbody>
          {bills.map((bill) => (
            <tr key={bill._id || bill.billId}>
              <td className="mono bill-id">{bill.billId}</td>
              <td className="time">{formatTime(bill.timestamp)}</td>
              <td className="items">
                {bill.items.map((item) => `${item.name} ×${item.qty}`).join(", ")}
              </td>
              <td className="pay">{bill.paymentMethod}</td>
              <td className="num total-cell">{formatINR(bill.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {bills.length >= 200 && (
        <p className="table-note">Showing the 200 most recent bills.</p>
      )}
    </div>
  );
}
