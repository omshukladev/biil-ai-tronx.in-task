import Notification from "../models/Notification.js";
import { generateFor } from "../services/notifier.js";

const TZ_OFFSET = "+05:30";

// YYYY-MM-DD format check
function isDate(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

// Today's date string in IST, independent of server timezone
function todayIST() {
  return new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
}

// Today + 1 day in IST, so the briefing is for "tomorrow"
function tomorrowIST() {
  const d = new Date(`${todayIST()}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

// GET /api/notifications
// Returns the saved briefings, newest target date first (max 50)
export async function list(req, res, next) {
  try {
    const notifications = await Notification.find().sort({ targetDate: -1 }).limit(50).lean();
    res.json({ notifications });
  } catch (err) {
    next(err);
  }
}

// POST /api/notifications/generate  body: { date? }
// Manual trigger for demos: runs the same notifier the nightly cron runs.
// If no date is passed, generates tomorrow's briefing.
export async function generate(req, res, next) {
  try {
    const date = (req.body && req.body.date) || tomorrowIST();
    if (!isDate(date)) {
      return res.status(400).json({ error: "date must be YYYY-MM-DD" });
    }

    const result = await generateFor(date);
    if (result.noData) {
      return res.status(404).json({ error: `No historical data for ${date}` });
    }
    res.json({ notification: result.notification });
  } catch (err) {
    next(err);
  }
}
