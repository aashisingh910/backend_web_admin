/**
 * One-time migration: fix staff documents where managerId is a manager's name
 * instead of their employeeCode. Also backfills assignedStore sub-document.
 *
 * Usage:
 *   node scripts/fix-staff-manager-mapping.js [--dry-run]
 *
 * Requires MONGO_URI in .env (loaded automatically via dotenv).
 */

require("dotenv").config();
const mongoose = require("mongoose");

const Staff = require("../module/user/staff.model");
const Manager = require("../module/manager/models/manager.model");

const DRY_RUN = process.argv.includes("--dry-run");

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to MongoDB");
  if (DRY_RUN) console.log("DRY RUN — no writes will be performed\n");

  // Build lookup maps from the managers collection
  const managers = await Manager.find({ status: "ACTIVE" })
    .select("employeeCode name email contactNumber storeCode storeName city region")
    .lean();

  // storeCode → manager document
  const byStore = new Map();
  // employeeCode → manager document (to know if managerId already looks valid)
  const byCode = new Map();
  // name (lowercase) → manager document
  const byName = new Map();

  for (const m of managers) {
    if (m.storeCode) byStore.set(m.storeCode, m);
    if (m.employeeCode) byCode.set(m.employeeCode, m);
    if (m.name) byName.set(m.name.trim().toLowerCase(), m);
  }

  console.log(`Found ${managers.length} active managers across ${byStore.size} stores\n`);

  const allStaff = await Staff.find({}).lean();
  console.log(`Processing ${allStaff.length} staff documents...\n`);

  let fixed = 0;
  let skipped = 0;
  let storeNotFound = 0;

  for (const s of allStaff) {
    const updates = {};

    // ── 1. Fix managerId ──────────────────────────────────────────────────────
    const currentManagerId = (s.managerId || "").trim();
    const managerIdIsValid = byCode.has(currentManagerId);

    if (!managerIdIsValid) {
      // Try to find the correct manager by storeCode
      const mgr = byStore.get(s.storeCode);

      if (!mgr) {
        console.warn(
          `  [WARN] No manager found for storeCode="${s.storeCode}" — staff: ${s.employeeCode} (${s.name})`
        );
        storeNotFound++;
        // Still backfill assignedStore from flat fields if missing
      } else {
        const old = currentManagerId || "(none)";
        console.log(
          `  [FIX] ${s.employeeCode} ${s.name}: managerId "${old}" → "${mgr.employeeCode}" (${mgr.name})`
        );
        updates.managerId = mgr.employeeCode;
        updates.managerName = mgr.name;
        updates.managerEmail = mgr.email;
        updates.managerContactNumber = mgr.contactNumber;
      }
    }

    // ── 2. Backfill assignedStore if missing ──────────────────────────────────
    if (!s.assignedStore || !s.assignedStore.storeCode) {
      updates.assignedStore = {
        storeCode: s.storeCode,
        storeName: s.storeName || "",
        city: s.city || "",
        region: s.region || "",
      };
      console.log(
        `  [FIX] ${s.employeeCode} ${s.name}: backfilling assignedStore → ${s.storeCode}`
      );
    }

    // ── 3. Apply updates ──────────────────────────────────────────────────────
    if (Object.keys(updates).length === 0) {
      skipped++;
      continue;
    }

    if (!DRY_RUN) {
      await Staff.updateOne({ _id: s._id }, { $set: updates });
    }
    fixed++;
  }

  console.log("\n── Summary ──────────────────────────────────────────────────────");
  console.log(`  Total staff:       ${allStaff.length}`);
  console.log(`  Fixed:             ${fixed}`);
  console.log(`  Skipped (OK):      ${skipped}`);
  console.log(`  Store not found:   ${storeNotFound}`);
  if (DRY_RUN) console.log("  (DRY RUN — no writes performed)");

  await mongoose.disconnect();
  console.log("\nDone.");
}

run().catch((err) => {
  console.error("Script failed:", err.message);
  process.exit(1);
});
