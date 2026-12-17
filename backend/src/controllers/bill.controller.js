import Bill from "../models/Bill.js";

const TZ_OFFSET = "+05:30";

// Checks the "YYYY-MM-DD" string format before using a date in a query
function isDate(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

// Returns today's date string in IST, no matter what the server's timezone is
function todayIST() {
  return new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
}

// Converts "2026-12-16" into a Date at 00:00 IST (start of that day)
function startOfDay(dateStr) {
  return new Date(`${dateStr}T00:00:00${TZ_OFFSET}`);
}

// Moves a date string forward/backward by N days (used to get the next day)
function addDays(dateStr, delta) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

// Escapes regex special characters in a user/product string so it's matched literally
function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// GET /api/bills?date=YYYY-MM-DD&product=...
// Returns the bills for one day, optionally filtered to bills containing a product
export async function listBills(req, res, next) {
  try {
    // If no date is given, use today (IST) — computed on every request
    const date = req.query.date || todayIST();
    if (!isDate(date)) {
      return res.status(400).json({ error: "date must be YYYY-MM-DD" });
    }

    // Day range: from 00:00 of that date up to (but not including) 00:00 next day
    const match = {
      timestamp: { $gte: startOfDay(date), $lt: startOfDay(addDays(date, 1)) }
    };

    // Optional product filter: case-insensitive partial match on item names
    if (req.query.product) {
      match["items.name"] = {
        $regex: escapeRegex(String(req.query.product)),
        $options: "i"
      };
    }

    // Newest first, capped at 200 bills so the response stays small
    const bills = await Bill.find(match).sort({ timestamp: -1 }).limit(200);
    res.json({ date, count: bills.length, bills });
  } catch (err) {
    // Pass any DB/runtime error to the central error middleware
    next(err);
  }
}

// GET /api/summary?date=YYYY-MM-DD
// Returns total sales, bill count, and top 5 products for one day
export async function getSummary(req, res, next) {
  try {
    const date = req.query.date || todayIST();
    if (!isDate(date)) {
      return res.status(400).json({ error: "date must be YYYY-MM-DD" });
    }

    const [data] = await Bill.aggregate([
      // Step 1: only bills from that day
      {
        $match: {
          timestamp: { $gte: startOfDay(date), $lt: startOfDay(addDays(date, 1)) }
        }
      },
      // Step 2: two independent calculations in one query
      {
        $facet: {
          // stats: sum bill totals + count bills
          stats: [
            {
              $group: {
                _id: null,
                totalSales: { $sum: "$total" },
                billCount: { $sum: 1 }
              }
            }
          ],
          // top: explode each bill's items, group by product name,
          // sum quantity + revenue, sort by quantity, keep top 5
          top: [
            { $unwind: "$items" },
            {
              $group: {
                _id: "$items.name",
                category: { $first: "$items.category" },
                qty: { $sum: "$items.qty" },
                revenue: { $sum: "$items.total" }
              }
            },
            { $sort: { qty: -1 } },
            { $limit: 5 },
            { $project: { _id: 0, name: "$_id", category: 1, qty: 1, revenue: 1 } }
          ]
        }
      }
    ]);

    // If the day has no bills, $facet returns an empty stats array → default to zeros
    const stats = data && data.stats.length > 0 ? data.stats[0] : { totalSales: 0, billCount: 0 };
    res.json({
      date,
      totalSales: stats.totalSales,
      billCount: stats.billCount,
      topProducts: data ? data.top : []
    });
  } catch (err) {
    next(err);
  }
}
