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

const originals = [
  ["Heated throw blanket", 50],
  ["Kindle Paperwhite", 2000],
  ["Gardening tool set", 40],
  ["Pour-over coffee kit", 15],
  ["LEGO Botanical Bouquet", 100],
  ["Film camera", 150],
  ["Mystery novel box set", 50],
  ["Grill thermometer", 100],
];
const ANGLES = ["cheaper", "upgrade", "other brand", "different take"];
let ok = 0;
let items = 0;
let over = 0;
let repeats = 0;
let angleSets = 0;
const rows = [];
for (const [name, maxPrice] of originals) {
  const { status, data } = await post("/api/similar", { name, maxPrice });
  if (status !== 200) {
    rows.push({ original: name, error: data.error });
    continue;
  }
  ok++;
  items += data.items.length;
  over += data.items.filter((i) => i.estPrice > maxPrice).length;
  repeats += data.items.filter((i) => i.name.toLowerCase() === name.toLowerCase()).length;
  const allAngles = ANGLES.every((a) => data.items.some((i) => i.angle === a));
  angleSets += allAngles ? 1 : 0;
  rows.push({
    original: name,
    limit: maxPrice,
    items: data.items.length,
    allAngles,
    suggestions: data.items.map((i) => `${i.angle}: ${i.name} ~$${i.estPrice}`).join(" | ").slice(0, 160),
  });
}
console.table(rows);
console.log(
  `Similar: ${ok}/${originals.length} answered, ${items} items, ${over} over the limit, ${repeats} repeating the original, ${angleSets}/${ok} sets with all 4 angles`,
);

if (offersFile) {
  const saved = JSON.parse(readFileSync(offersFile, "utf8"));
  const right = saved.query ?? "gardening gloves";
  const wrong = "heated throw blanket";
  const listings = saved.offers.filter((o) => o.thumbnail).slice(0, 6);
  let rightOk = 0;
  let wrongOk = 0;
  let errors = 0;
  const prow = [];
  for (const o of listings) {
    const a = await post("/api/inspect", { image: o.thumbnail, title: o.title.slice(0, 200), idea: right });
    const b = await post("/api/inspect", { image: o.thumbnail, title: o.title.slice(0, 200), idea: wrong });
    if (a.status !== 200 || b.status !== 200) {
      errors++;
      prow.push({ listing: o.title.slice(0, 50), error: a.data.error || b.data.error });
      continue;
    }
    rightOk += a.data.match !== "no" ? 1 : 0;
    wrongOk += b.data.match === "no" ? 1 : 0;
    prow.push({ listing: o.title.slice(0, 50), [`as "${right}"`]: a.data.match, [`as "${wrong}"`]: b.data.match, sees: a.data.what.slice(0, 70) });
  }
  console.table(prow);
  console.log(`Photo check: right idea accepted ${rightOk}/${listings.length - errors}, wrong idea rejected ${wrongOk}/${listings.length - errors}, errors ${errors}`);
}
