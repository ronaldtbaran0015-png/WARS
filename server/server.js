const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const weapons = require("./weapons.json"); // { small, armor, air, naval, missile }

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());

// Optional filters: ?country=Russia&status=In service&q=tank
function applyFilters(list, { country, status, q }) {
  return list.filter((r) => {
    const text = [r.id, r.n, r.origin, r.role, r.spec].join(" ").toLowerCase();
    return (
      (!country || r.origin === country) &&
      (!status || r.st === status) &&
      (!q || text.includes(String(q).toLowerCase()))
    );
  });
}

// All categories, same shape the React app expects
app.get("/api/weapons", (req, res) => {
  const out = {};
  for (const cat of Object.keys(weapons)) {
    out[cat] = applyFilters(weapons[cat], req.query);
  }
  res.json(out);
});

// One category: /api/weapons/armor
app.get("/api/weapons/:category", (req, res) => {
  const list = weapons[req.params.category];
  if (!list) {
    return res.status(404).json({ error: `Unknown category: ${req.params.category}` });
  }
  res.json(applyFilters(list, req.query));
});

/* ---------- images from Wikipedia / Wikimedia Commons ---------- */
// Wikimedia asks every client to identify itself. Put your own contact here.
const USER_AGENT = "ArsenalReference/1.0 (your@email.com)";
const CACHE_FILE = path.join(__dirname, "image-cache.json");

let imageCache = {};
try {
  imageCache = JSON.parse(fs.readFileSync(CACHE_FILE, "utf8"));
} catch {
  /* first run, no cache yet */
}
const saveCache = () => fs.writeFile(CACHE_FILE, JSON.stringify(imageCache, null, 2), () => {});

const allRecords = Object.values(weapons).flat();
const findById = (id) => allRecords.find((r) => r.id === id);
const noImage = new Set(); // ids with no usable image (retried after a restart)
const inflight = new Map(); // id -> Promise, so one request is made per weapon

async function wikiJson(url) {
  const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
  if (!res.ok) throw new Error(`Wikimedia answered ${res.status}`);
  return res.json();
}

const stripHtml = (s) => String(s || "").replace(/<[^>]*>/g, "").trim();

// Finds the article's lead image, then its license on Commons.
// Images without Commons license info are skipped on purpose.
async function lookupImage(title) {
  const page = (
    await wikiJson(
      "https://en.wikipedia.org/w/api.php?action=query&redirects=1&prop=pageimages" +
        "&piprop=thumbnail%7Cname&pithumbsize=640&format=json&formatversion=2&titles=" +
        encodeURIComponent(title)
    )
  ).query?.pages?.[0];

  const file = page?.pageimage;
  const url = page?.thumbnail?.source;
  if (!file || !url) return null;

  const info = (
    await wikiJson(
      "https://commons.wikimedia.org/w/api.php?action=query&prop=imageinfo&iiprop=extmetadata" +
        "&format=json&formatversion=2&titles=" +
        encodeURIComponent("File:" + file)
    )
  ).query?.pages?.[0]?.imageinfo?.[0]?.extmetadata;
  if (!info) return null;

  return {
    url,
    credit: stripHtml(info.Artist?.value) || "Unknown author",
    license: stripHtml(info.LicenseShortName?.value) || "See file page",
    licenseUrl: info.LicenseUrl?.value || null,
    page: "https://commons.wikimedia.org/wiki/File:" + encodeURIComponent(file),
  };
}

// GET /api/image/AC-01  ->  { url, credit, license, licenseUrl, page }
app.get("/api/image/:id", async (req, res) => {
  const rec = findById(req.params.id);
  if (!rec || !rec.wiki) return res.status(404).json({ error: "Unknown weapon" });

  res.set("Cache-Control", "public, max-age=86400");
  if (imageCache[rec.id]) return res.json(imageCache[rec.id]);
  if (noImage.has(rec.id)) return res.status(404).json({ error: "No image" });

  try {
    if (!inflight.has(rec.id)) {
      inflight.set(rec.id, lookupImage(rec.wiki).finally(() => inflight.delete(rec.id)));
    }
    const result = await inflight.get(rec.id);
    if (!result) {
      noImage.add(rec.id);
      return res.status(404).json({ error: "No image" });
    }
    imageCache[rec.id] = result;
    saveCache();
    res.json(result);
  } catch (err) {
    console.error("Image lookup failed for", rec.id, err.message);
    res.status(502).json({ error: "Image lookup failed" });
  }
});

app.get("/api/health", (req, res) => res.json({ ok: true }));

app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
