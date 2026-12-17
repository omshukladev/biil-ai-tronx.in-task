import Bill from "../models/Bill.js";

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const TZ_OFFSET = "+05:30";

// Timezone used inside Mongo aggregation expressions
function timezone() {
  return process.env.TIMEZONE || "Asia/Kolkata";
}

// "YYYY-MM-DD" -> Date at 00:00 IST (start of that day)
function startOfDayIST(dateStr) {
  return new Date(`${dateStr}T00:00:00${TZ_OFFSET}`);
}

// Weekday of a calendar date string (0 = Sunday)
function weekdayOf(dateStr) {
  return new Date(`${dateStr}T00:00:00Z`).getUTCDay();
}

// Deterministic forecast for a target date. No LLM, no randomness.
// Idea: look at the last 4 days with the same weekday, take per-product
// averages as the expectation, compare the latest one for a trend.
export async function forecastFor(dateStr) {
  const weekday = weekdayOf(dateStr);
  const mongoDow = weekday + 1; // Mongo $dayOfWeek: 1=Sunday .. 7=Saturday
  const targetStart = startOfDayIST(dateStr);
  const tz = timezone();

  // Step 1: find the 4 most recent dates BEFORE the target that share its weekday
  const datesAgg = await Bill.aggregate([
    { $match: { timestamp: { $lt: targetStart } } },
    {
      $addFields: {
        dow: { $dayOfWeek: { date: "$timestamp", timezone: tz } },
        dateStr: {
          $dateToString: { format: "%Y-%m-%d", date: "$timestamp", timezone: tz }
        }
      }
    },
    { $match: { dow: mongoDow } },
    { $group: { _id: "$dateStr" } },
    { $sort: { _id: -1 } },
    { $limit: 4 }
  ]);

  // Reverse to chronological order (oldest -> newest)
  const basedOnDates = datesAgg.map((d) => d._id).reverse();
  if (basedOnDates.length === 0) {
    return {
      date: dateStr,
      dayOfWeek: DAY_NAMES[weekday],
      basedOnDates: [],
      noData: true,
      products: []
    };
  }

  // Step 2: one aggregation over those 4 same-weekday dates, in two facets:
  //   daily        = per-day total sales + bill count
  //   productDaily = per-day, per-product qty + revenue
  const oldestStart = startOfDayIST(basedOnDates[0]);
  const [data] = await Bill.aggregate([
    { $match: { timestamp: { $gte: oldestStart, $lt: targetStart } } },
    {
      $addFields: {
        dow: { $dayOfWeek: { date: "$timestamp", timezone: tz } },
        dateStr: {
          $dateToString: { format: "%Y-%m-%d", date: "$timestamp", timezone: tz }
        }
      }
    },
    { $match: { dow: mongoDow } },
    {
      $facet: {
        daily: [
          {
            $group: {
              _id: "$dateStr",
              totalSales: { $sum: "$total" },
              billCount: { $sum: 1 }
            }
          },
          { $sort: { _id: 1 } }
        ],
        productDaily: [
          { $unwind: "$items" },
          {
            $group: {
              _id: { date: "$dateStr", name: "$items.name" },
              category: { $first: "$items.category" },
              qty: { $sum: "$items.qty" },
              revenue: { $sum: "$items.total" }
            }
          }
        ]
      }
    }
  ]);

  const daily = data ? data.daily : [];
  const productDaily = data ? data.productDaily : [];
  const dayCount = basedOnDates.length;

  // Average daily totals across the 4 reference days
  const avgDailySales = daily.reduce((s, d) => s + d.totalSales, 0) / dayCount;
  const avgDailyBills = daily.reduce((s, d) => s + d.billCount, 0) / dayCount;

  // Fold per-day per-product rows into a map keyed by product name
  const productMap = new Map();
  for (const row of productDaily) {
    if (!productMap.has(row._id.name)) {
      productMap.set(row._id.name, {
        name: row._id.name,
        category: row.category,
        qtySum: 0,
        revenueSum: 0,
        byDate: {}
      });
    }
    const entry = productMap.get(row._id.name);
    entry.qtySum += row.qty;
    entry.revenueSum += row.revenue;
    entry.byDate[row._id.date] = row.qty;
  }

  // Expected qty = average over the 4 reference days (missing day counts as 0).
  // Trend compares the most recent same-weekday qty against that average.
  const lastDate = basedOnDates[basedOnDates.length - 1];
  const products = [...productMap.values()]
    .map((entry) => {
      const expectedQty = Math.round((entry.qtySum / dayCount) * 10) / 10;
      const expectedRevenue = Math.round(entry.revenueSum / dayCount);
      const lastQty = entry.byDate[lastDate] || 0;
      let trend = "flat";
      if (lastQty > expectedQty * 1.1) trend = "up";
      else if (lastQty < expectedQty * 0.9) trend = "down";
      return {
        name: entry.name,
        category: entry.category,
        expectedQty,
        expectedRevenue,
        lastQty,
        trend
      };
    })
    .sort((a, b) => b.expectedQty - a.expectedQty);

  // Final deterministic facts object (the only numbers the LLM is allowed to use)
  return {
    date: dateStr,
    dayOfWeek: DAY_NAMES[weekday],
    basedOnDates,
    expectedTotalSales: Math.round(avgDailySales),
    expectedBillCount: Math.round(avgDailyBills),
    products
  };
}
