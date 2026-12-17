import Bill from "../models/Bill.js";
import { forecastFor } from "./forecast.js";

const TZ_OFFSET = "+05:30";

// Timezone for day-grouping inside Mongo aggregations
function timezone() {
  return process.env.TIMEZONE || "Asia/Kolkata";
}

// Basic YYYY-MM-DD format check
function isDate(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

// Start of a calendar day in IST
function startOfDay(dateStr) {
  return new Date(`${dateStr}T00:00:00${TZ_OFFSET}`);
}

// Shift a YYYY-MM-DD string by N days (used to get exclusive end of a range)
function addDays(dateStr, delta) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

// Escape regex chars so user/product names match literally
function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Tool 1: deterministic sales stats over a date range.
// Supports product/category filters, grouping by product/category/day, and row limit.
// Every number the chat bot reports from history comes from here.
export async function getSalesStats({ from, to, product, category, groupBy = "product", limit = 25 } = {}) {
  // Validate date args the LLM produced
  if (!isDate(from) || !isDate(to)) {
    return { error: "from and to must be YYYY-MM-DD" };
  }
  if (from > to) {
    return { error: "from must be before or equal to to" };
  }

  // Fall back to product grouping for unknown groupBy; clamp limit to 1..100
  const groupKey = ["product", "category", "day"].includes(groupBy) ? groupBy : "product";
  const rowLimit = Math.min(100, Math.max(1, Number(limit) || 25));
  const start = startOfDay(from);
  const end = startOfDay(addDays(to, 1));
  const match = { timestamp: { $gte: start, $lt: end } };

  // Optional item-level filters (exact name, case-insensitive)
  const itemMatch = {};
  if (product) itemMatch["items.name"] = { $regex: `^${escapeRegex(product)}$`, $options: "i" };
  if (category) {
    itemMatch["items.category"] = { $regex: `^${escapeRegex(category)}$`, $options: "i" };
  }
  const filtered = Object.keys(itemMatch).length > 0;

  // Which field the rows are grouped by
  let rowsKey = "$items.name";
  if (groupKey === "category") rowsKey = "$items.category";
  if (groupKey === "day") {
    rowsKey = {
      $dateToString: { format: "%Y-%m-%d", date: "$timestamp", timezone: timezone() }
    };
  }

  const pipeline = [{ $match: match }];
  // If filtering by product/category, explode items and keep matching ones first
  if (filtered) {
    pipeline.push({ $unwind: "$items" }, { $match: itemMatch });
  }
  pipeline.push({
    $facet: {
      // rows: grouped qty + revenue, biggest revenue first, capped by rowLimit
      rows: [
        ...(filtered ? [] : [{ $unwind: "$items" }]),
        {
          $group: {
            _id: rowsKey,
            qty: { $sum: "$items.qty" },
            revenue: { $sum: "$items.total" }
          }
        },
        { $sort: { revenue: -1 } },
        { $limit: rowLimit },
        { $project: { _id: 0, key: "$_id", qty: 1, revenue: 1 } }
      ],
      // totals: overall sales + count of distinct bills in the range
      // (when filtered, sum only the matching item totals and count matching bills)
      totals: [
        {
          $group: {
            _id: null,
            totalSales: { $sum: filtered ? "$items.total" : "$total" },
            bills: { $addToSet: "$billId" }
          }
        },
        { $project: { _id: 0, totalSales: 1, billCount: { $size: "$bills" } } }
      ]
    }
  });

  const [data] = await Bill.aggregate(pipeline);
  const totals = data && data.totals.length > 0 ? data.totals[0] : null;
  // Empty range -> explicit noData flag (the agent turns this into "I don't have data")
  if (!totals || totals.billCount === 0) {
    return { from, to, totalSales: 0, billCount: 0, rows: [], noData: true };
  }

  return {
    from,
    to,
    groupBy: groupKey,
    totalSales: totals.totalSales,
    billCount: totals.billCount,
    rows: data.rows
  };
}

// Tool 2: wraps forecastFor for the target date, optional product substring filter.
// Returns at most 15 products to keep the LLM context small.
export async function getForecast({ date, product } = {}) {
  if (!isDate(date)) {
    return { error: "date must be YYYY-MM-DD" };
  }
  const facts = await forecastFor(date);
  if (facts.noData) return facts;

  let products = facts.products;
  if (product) {
    const q = product.toLowerCase();
    products = products.filter((p) => p.name.toLowerCase().includes(q));
  }
  return { ...facts, products: products.slice(0, 15) };
}

// Tool 3: lookup product/category names so the LLM can resolve fuzzy names
// (e.g. "biryani" -> "Chicken Biryani", "Veg Biryani") before filtering stats.
export async function searchProduct({ query } = {}) {
  if (!query || typeof query !== "string") {
    return { error: "query must be a non-empty string" };
  }
  const q = query.toLowerCase().trim();
  // Distinct names are cheap to fetch from the indexed fields for this dataset size
  const [names, categories] = await Promise.all([
    Bill.distinct("items.name"),
    Bill.distinct("items.category")
  ]);
  return {
    products: names.filter((n) => n.toLowerCase().includes(q)).slice(0, 10),
    categories: categories.filter((c) => c.toLowerCase().includes(q)).slice(0, 5)
  };
}

// OpenAI function-calling schemas for the three tools above.
// Descriptions teach the model WHEN to use each tool and what args exist.
export const toolDefinitions = [
  {
    type: "function",
    function: {
      name: "getSalesStats",
      description:
        "Deterministic sales statistics from bills in a date range. Use for any question about revenue, sales totals, quantities, top products, comparisons, or bill counts.",
      parameters: {
        type: "object",
        properties: {
          from: { type: "string", description: "Start date YYYY-MM-DD inclusive" },
          to: { type: "string", description: "End date YYYY-MM-DD inclusive" },
          product: { type: "string", description: "Exact product name filter (case-insensitive)" },
          category: { type: "string", description: "Category filter" },
          groupBy: {
            type: "string",
            enum: ["product", "category", "day"],
            description: "Group rows by product (default), category, or day"
          },
          limit: {
            type: "integer",
            description: "Max rows to return, 1-100. Default 25. If user asks top 6, pass 6."
          }
        },
        required: ["from", "to"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "getForecast",
      description:
        "Deterministic forecast for a future date based on the last 4 same-weekday days. Use for any prediction question (expected sales, what will sell most, what to prep).",
      parameters: {
        type: "object",
        properties: {
          date: { type: "string", description: "Target date YYYY-MM-DD" },
          product: { type: "string", description: "Optional product name substring filter" }
        },
        required: ["date"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "searchProduct",
      description: "Find exact product or category names matching a query. Use before filtering when unsure of the exact spelling.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "Search text, e.g. 'biryani' or 'paneer'" }
        },
        required: ["query"]
      }
    }
  }
];
