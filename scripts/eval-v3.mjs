// Eval for the two v3 AI features, against a running GiftWise (local or live).
//
//   node scripts/eval-v3.mjs [baseUrl] --offers=path/to/saved-offers.json
//
// Similar products (8 originals): 4 items each, one per angle, all within the price limit, none repeating the original.
// AI photo check: takes real listing photos from a saved /api/offers response (no new SerpApi search) and asks about
// each photo twice: once with the right idea (expect "yes" or "partly") and once with an unrelated idea (expect "no").
import { readFileSync } from "fs";

const base = process.argv[2]?.startsWith("http") ? process.argv[2] : "http://localhost:3000";
const offersFile = process.argv.find((a) => a.startsWith("--offers="))?.slice(9);

const post = async (path, body) => {
  const r = await fetch(`${base}${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  return { status: r.status, data: await r.json() };
};

// [original, price limit, what the original typically costs (passed as refPrice, as the app does)]
const originals = [
  ["Heated throw blanket", 50, 45],
  ["Kindle Paperwhite", 2000, 160],
  ["Gardening tool set", 40, 30],
  ["Pour-over coffee kit", 15, 14],
  ["LEGO Botanical Bouquet", 100, 60],
  ["Film camera", 150, 120],
  ["Mystery novel box set", 50, 40],
  ["Grill thermometer", 100, 60],
];
const ANGLES = ["cheaper", "upgrade", "other brand", "different take"];
let ok = 0;
let items = 0;
let over = 0;
let repeats = 0;
let angleSets = 0;
let notCheaper = 0;
let toolCalls = 0;
let toolFound = 0;
let verifiedItems = 0;
let withCheck = 0;
const rows = [];
for (const [name, maxPrice, refPrice] of originals) {
  const { status, data } = await post("/api/similar", { name, maxPrice, refPrice });
  if (status !== 200) {
    rows.push({ original: name, error: data.error });
    continue;
  }
  ok++;
  items += data.items.length;
  over += data.items.filter((i) => i.estPrice > maxPrice).length;
  repeats += data.items.filter((i) => i.name.toLowerCase() === name.toLowerCase()).length;
  notCheaper += data.items.filter((i) => i.angle === "cheaper" && i.estPrice >= refPrice).length;
  const checks = data.checks ?? [];
  toolCalls += checks.length;
  toolFound += checks.filter((c) => c.found).length;
  withCheck += checks.length ? 1 : 0;
  const verified = data.items.filter((i) => i.verified?.found);
  verifiedItems += verified.length;
  const allAngles = ANGLES.every((a) => data.items.some((i) => i.angle === a));
  angleSets += allAngles ? 1 : 0;
  rows.push({
    original: name,
    limit: maxPrice,
    items: data.items.length,
    allAngles,
    checked: checks.map((c) => `${c.product}${c.found ? " ✓" : " ✗"}`).join("; ").slice(0, 70),
    verified: verified.length,
    suggestions: data.items.map((i) => `${i.angle}: ${i.name} ~$${i.estPrice}`).join(" | ").slice(0, 160),
  });
}
console.table(rows);
console.log(
  `Similar: ${ok}/${originals.length} answered, ${items} items, ${over} over the limit, ${repeats} repeating the original, ${notCheaper} "cheaper" items not cheaper, ${angleSets}/${ok} sets with all 4 angles`,
);
console.log(
  `Tool use: ${withCheck}/${ok} answers used check_store_price, ${toolCalls} calls (${(toolCalls / Math.max(ok, 1)).toFixed(1)} per answer), ${toolFound}/${toolCalls} found a new listing, ${verifiedItems}/${items} suggestions shown with a real store price`,
);

if (offersFile) {
  const saved = JSON.parse(readFileSync(offersFile, "utf8"));
  const right = saved.query ?? "gardening gloves";
  const wrong = "heated throw blanket";
  // Near miss: same hobby, different product. A good check says "no" (or at most "partly").
  const near = process.env.NEAR_MISS || "gardening tool set";
  const listings = saved.offers.filter((o) => o.thumbnail).slice(0, 6);
  let rightOk = 0;
  let wrongOk = 0;
  let nearNo = 0;
  let nearPartly = 0;
  let errors = 0;
  const prow = [];
  for (const o of listings) {
    const ask = (idea) => post("/api/inspect", { image: o.thumbnail, title: o.title.slice(0, 200), idea });
    const [a, b, c] = [await ask(right), await ask(wrong), await ask(near)];
    if (a.status !== 200 || b.status !== 200 || c.status !== 200) {
      errors++;
      prow.push({ listing: o.title.slice(0, 50), error: a.data.error || b.data.error || c.data.error });
      continue;
    }
    rightOk += a.data.match !== "no" ? 1 : 0;
    wrongOk += b.data.match === "no" ? 1 : 0;
    nearNo += c.data.match === "no" ? 1 : 0;
    nearPartly += c.data.match === "partly" ? 1 : 0;
    prow.push({
      listing: o.title.slice(0, 44),
      [`"${right}"`]: a.data.match,
      [`"${wrong}"`]: b.data.match,
      [`"${near}"`]: c.data.match,
      sees: a.data.what.slice(0, 60),
    });
  }
  const n = listings.length - errors;
  console.table(prow);
  console.log(
    `Photo check: right idea accepted ${rightOk}/${n}; unrelated idea rejected ${wrongOk}/${n}; near miss "${near}": no ${nearNo}, partly ${nearPartly}, yes ${n - nearNo - nearPartly}; errors ${errors}`,
  );
}
