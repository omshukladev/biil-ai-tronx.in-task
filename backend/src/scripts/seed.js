import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { faker } from "@faker-js/faker";
import { connectDB } from "../config/db.js";
import Bill from "../models/Bill.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const DAYS = 90;
const TZ_OFFSET_MIN = 330;

const WEEKDAY_BILL_MULT = [1.12, 0.85, 0.9, 0.95, 1.0, 1.25, 1.2];

const WEEKDAY_CATEGORY_BIAS = {
  Beverages: [1.1, 0.85, 0.9, 0.95, 1.0, 1.45, 1.25],
  Starters: [1.15, 0.85, 0.9, 0.95, 1.0, 1.5, 1.3],
  Mains: [1.18, 0.85, 0.9, 0.95, 1.0, 1.25, 1.38],
  Sides: [1.12, 0.88, 0.92, 0.96, 1.0, 1.32, 1.25],
  Desserts: [1.1, 0.82, 0.88, 0.94, 1.0, 1.48, 1.3]
};

function p(name, category, price, popularity = 1, fridayBoost = 1) {
  return { name, category, price, popularity, fridayBoost };
}

const CATALOG = [
  p("Masala Chai", "Beverages", 40, 1.8),
  p("Cold Coffee", "Beverages", 120, 1.2, 1.4),
  p("Sweet Lassi", "Beverages", 80, 1.1),
  p("Fresh Lime Soda", "Beverages", 70, 1.0),
  p("Mango Shake", "Beverages", 110, 1.1),
  p("Coca-Cola 500ml", "Beverages", 50, 1.5),
  p("Mineral Water", "Beverages", 20, 1.6),
  p("Filter Coffee", "Beverages", 60, 1.2),
  p("Iced Tea", "Beverages", 90, 0.9),
  p("Butter Milk", "Beverages", 50, 0.8),

  p("Paneer Tikka", "Starters", 240, 1.4, 1.5),
  p("Veg Spring Rolls", "Starters", 180, 1.2, 1.4),
  p("Chicken 65", "Starters", 260, 1.3, 1.3),
  p("Masala Fries", "Starters", 130, 1.1, 1.35),
  p("Chilli Paneer", "Starters", 230, 1.1),
  p("Hara Bhara Kebab", "Starters", 190, 0.9),
  p("Garlic Bread", "Starters", 140, 1.0, 1.2),
  p("Tandoori Mushroom", "Starters", 220, 0.8),
  p("Onion Pakoda", "Starters", 110, 0.9),
  p("Chicken Seekh Kebab", "Starters", 280, 1.2),

  p("Butter Chicken", "Mains", 340, 1.6, 1.3),
  p("Paneer Butter Masala", "Mains", 290, 1.5, 1.3),
  p("Dal Tadka", "Mains", 190, 1.4),
  p("Veg Biryani", "Mains", 260, 1.3),
  p("Chicken Biryani", "Mains", 320, 1.5),
  p("Jeera Rice", "Mains", 140, 1.2),
  p("Butter Naan", "Mains", 45, 1.8),
  p("Tandoori Roti", "Mains", 30, 1.7),
  p("Kadhai Chicken", "Mains", 330, 1.1),
  p("Palak Paneer", "Mains", 270, 1.1),
  p("Chole Bhature", "Mains", 180, 1.2),
  p("Veg Hakka Noodles", "Mains", 210, 1.1),
  p("Chicken Fried Rice", "Mains", 240, 1.2),
  p("Mutton Rogan Josh", "Mains", 420, 0.8),

  p("Curd Rice", "Sides", 130, 0.9),
  p("Green Salad", "Sides", 90, 0.8),
  p("Boondi Raita", "Sides", 70, 1.1),
  p("Masala Papad", "Sides", 50, 1.2),
  p("French Fries", "Sides", 120, 1.3, 1.3),
  p("Coleslaw", "Sides", 80, 0.7),

  p("Gulab Jamun", "Desserts", 90, 1.3, 1.35),
  p("Chocolate Brownie", "Desserts", 170, 1.2, 1.45),
  p("Rasmalai", "Desserts", 130, 1.1),
  p("Vanilla Ice Cream", "Desserts", 100, 1.0),
  p("Fruit Custard", "Desserts", 110, 0.8),
  p("Gajar Halwa", "Desserts", 120, 0.9),
  p("Cheesecake Slice", "Desserts", 220, 0.9, 1.4)
];

function pad(n) {
  return String(n).padStart(2, "0");
}

function istDateString(date) {
  return new Date(date.getTime() + TZ_OFFSET_MIN * 60000).toISOString().slice(0, 10);
}

function addDays(dateStr, delta) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

function weekdayOf(dateStr) {
  return new Date(`${dateStr}T00:00:00Z`).getUTCDay();
}

function weightedPick(items) {
  const total = items.reduce((sum, it) => sum + it.weight, 0);
  let roll = faker.number.float({ min: 0, max: total, fractionDigits: 4 });
  for (const it of items) {
    roll -= it.weight;
    if (roll <= 0) return it.value;
  }
  return items[items.length - 1].value;
}

function weightedItemFor(weekday) {
  const weights = CATALOG.map((item) => {
    const bias = WEEKDAY_CATEGORY_BIAS[item.category][weekday];
    const friday = weekday === 5 ? item.fridayBoost : 1;
    return { weight: item.popularity * bias * friday, value: item };
  });
  return weightedPick(weights);
}

function makeBill(dateStr, billNo) {
  const weekday = weekdayOf(dateStr);
  const itemCount = weightedPick([
    { weight: 0.2, value: 1 },
    { weight: 0.35, value: 2 },
    { weight: 0.3, value: 3 },
    { weight: 0.15, value: 4 }
  ]);
  const chosen = new Set();
  let guard = 0;
  while (chosen.size < itemCount && guard < 50) {
    chosen.add(weightedItemFor(weekday));
    guard++;
  }

  const items = [...chosen].map((prod) => {
    const qty = weightedPick([
      { weight: 0.6, value: 1 },
      { weight: 0.28, value: 2 },
      { weight: 0.12, value: 3 }
    ]);
    const variance = faker.number.float({ min: 0.92, max: 1.08 });
    const unitPrice = Math.max(10, Math.round((prod.price * variance) / 5) * 5);
    return {
      name: prod.name,
      category: prod.category,
      qty,
      unitPrice,
      total: qty * unitPrice
    };
  });

  const total = items.reduce((sum, item) => sum + item.total, 0);
  const hour = weightedPick([
    { weight: 0.4, value: faker.helpers.arrayElement([12, 13, 14, 15]) },
    { weight: 0.6, value: faker.helpers.arrayElement([19, 20, 21, 22]) }
  ]);
  const minute = faker.number.int({ min: 0, max: 59 });
  const second = faker.number.int({ min: 0, max: 59 });
  const timestamp = new Date(
    `${dateStr}T${pad(hour)}:${pad(minute)}:${pad(second)}+05:30`
  );
  const paymentMethod = weightedPick([
    { weight: 0.55, value: "upi" },
    { weight: 0.3, value: "card" },
    { weight: 0.15, value: "cash" }
  ]);

  return {
    billId: `BILL-${dateStr.replaceAll("-", "")}-${String(billNo).padStart(4, "0")}`,
    timestamp,
    items,
    total,
    paymentMethod
  };
}

async function seed() {
  await connectDB();
  await Bill.deleteMany({});

  const todayIst = istDateString(new Date());
  const weekdayTotals = {};
  const fridayProductQty = {};
  const productQty = {};
  const dailyTotals = [];

  for (let offset = DAYS; offset >= 1; offset--) {
    const dateStr = addDays(todayIst, -offset);
    const weekday = weekdayOf(dateStr);
    weekdayTotals[weekday] = weekdayTotals[weekday] || { bills: 0, days: 0 };
    weekdayTotals[weekday].days++;
    dailyTotals.push(dateStr);

    const baseCount = faker.number.int({ min: 520, max: 760 });
    const billCount = Math.min(
      800,
      Math.max(500, Math.round(baseCount * WEEKDAY_BILL_MULT[weekday]))
    );

    const dayBills = [];
    for (let i = 1; i <= billCount; i++) {
      const bill = makeBill(dateStr, i);
      dayBills.push(bill);
      weekdayTotals[weekday].bills++;
      for (const item of bill.items) {
        productQty[item.name] = (productQty[item.name] || 0) + item.qty;
        if (weekday === 5) {
          fridayProductQty[item.name] = (fridayProductQty[item.name] || 0) + item.qty;
        }
      }
    }

    for (let i = 0; i < dayBills.length; i += 1000) {
      await Bill.insertMany(dayBills.slice(i, i + 1000));
    }
    process.stdout.write(`  seeded ${dateStr} (${billCount} bills)\n`);
  }

  const totalBills = await Bill.countDocuments();
  const names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  console.log("\nSeed complete");
  console.log(`Bills: ${totalBills} across ${dailyTotals[0]} → ${dailyTotals[dailyTotals.length - 1]}`);
  console.log("Avg bills per weekday:");
  for (let d = 0; d < 7; d++) {
    const wt = weekdayTotals[d];
    console.log(`  ${names[d]}: ${Math.round(wt.bills / wt.days)}`);
  }
  const topFriday = Object.entries(fridayProductQty)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  console.log("Top products on Fridays (qty):");
  for (const [name, qty] of topFriday) {
    console.log(`  ${name}: ${qty}`);
  }
}

seed()
  .then(async () => {
    await mongoose.disconnect();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error("Seed failed:", err.message);
    await mongoose.disconnect();
    process.exit(1);
  });
