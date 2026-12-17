import cron from "node-cron";
import { generateFor } from "../services/notifier.js";

// Tomorrow's date string in IST
function tomorrowIST() {
  const today = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

// Starts the nightly briefing job. Returns the cron task so it can be stopped.
// TIMEZONE must be passed to cron.schedule or the expression is evaluated in UTC.
export function startNightlyBriefing() {
  const schedule = process.env.CRON_SCHEDULE || "0 23 * * *";
  const timezone = process.env.TIMEZONE || "Asia/Kolkata";

  if (!cron.validate(schedule)) {
    console.warn(`Invalid CRON_SCHEDULE "${schedule}" — nightly briefing not scheduled`);
    return null;
  }

  const task = cron.schedule(
    schedule,
    async () => {
      try {
        const targetDate = tomorrowIST();
        const result = await generateFor(targetDate);
        if (result.noData) {
          console.log(`Nightly briefing skipped for ${targetDate}: no historical data`);
        } else {
          console.log(`Nightly briefing generated for ${targetDate}`);
        }
      } catch (err) {
        console.error(`Nightly briefing failed: ${err.message}`);
      }
    },
    { timezone }
  );

  console.log(`Nightly briefing scheduled "${schedule}" (${timezone})`);
  return task;
}
