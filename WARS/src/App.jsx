import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import "./arsenal.css";

/* ---------- constants ---------- */
const CATN = {
  small: "Small arms",
  armor: "Armor",
  air: "Aircraft",
  naval: "Naval",
  missile: "Missiles and air defense",
};
const CATS = Object.keys(CATN);

const NAV = [
  ["overview", "Overview", "M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z"],
  ["small", "Small arms", "M12 3v4M12 17v4M3 12h4M17 12h4M12 8a4 4 0 100 8 4 4 0 000-8z"],
  ["armor", "Armor", "M3 15h18v4H3zM6 15v-3h9l3 3M10 12V8h7"],
  ["air", "Aircraft", "M2 12l9-2 3-7h2l-1 7 7 2v2l-7-1-1 5 2 1v1l-4-1-4 1v-1l2-1-1-5-7 1z"],
  ["naval", "Naval", "M3 16l2 4h14l2-4zM12 4v8M8 12h8"],
  ["missile", "Missiles", "M12 2c3 3 4 7 4 11l-2 3h-4l-2-3c0-4 1-8 4-11zM9 16l-3 4M15 16l3 4"],
  ["sources", "Sources", "M6 3h9l4 4v14H6zM9 12h7M9 16h7"],
];

const TITLE = {
  small: ["Small arms", "Rifles, pistols and marksman weapons"],
  armor: ["Armor", "Main battle tanks and armored vehicles"],
  air: ["Aircraft", "Fighters, bombers, helicopters and drones"],
  naval: ["Naval", "Carriers, destroyers and submarines"],
  missile: ["Missiles and air defense", "Air defense systems, anti-tank and cruise missiles"],
};

const STATUSES = ["In service", "Limited service", "Retired"];
const CHIP_CLASS = { "In service": "g", "Limited service": "a", Retired: "" };

const SOURCES = [
  ["Wikidata", "Structured data: origin, year, type, manufacturer (SPARQL API, no key)", "CC0, no attribution required"],
  ["Wikipedia and Wikimedia Commons", "Descriptions and images", "CC BY-SA, credit required; check each image"],
  ["SIPRI databases", "Arms transfers, military spending, arms industry", "Free for non-commercial use with attribution"],
  ["CSIS Missile Threat", "Missile and air defense profiles", "Copyrighted, ask permission before reusing"],
  ["US government fact sheets", "Official specs from the DoD, Army, Navy and Air Force", "Generally public domain, check each page"],
  ["Manufacturer websites", "Official specifications", "Text and images are usually copyrighted"],
];

/* data comes from the Express API; components read it through context */
const WeaponsContext = createContext(null);
const useWeapons = () => useContext(WeaponsContext);

/* flat list with category key (k) and index (i) so any record can be opened */
function buildIndex(weapons) {
  const all = CATS.flatMap((k) => (weapons[k] ?? []).map((r, i) => ({ ...r, k, i })));
  const countries = [...new Set(all.map((r) => r.origin))].sort();
  return { weapons, all, countries };
}

/* ---------- small pieces ---------- */
function Chip({ status }) {
  return <span className={`chip ${CHIP_CLASS[status] ?? "c"}`}>{status}</span>;
}

/* ---------- weapon images (from /api/image/:id, cached per session) ---------- */
const imageCache = new Map(); // id -> Promise of { url, credit, license, licenseUrl, page } or null

function loadImage(id) {
  if (!imageCache.has(id)) {
    imageCache.set(
      id,
      fetch(`/api/image/${id}`)
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null)
    );
  }
  return imageCache.get(id);
}

function useWeaponImage(id) {
  const [img, setImg] = useState(undefined); // undefined = loading, null = none
  useEffect(() => {
    let live = true;
    setImg(undefined);
    loadImage(id).then((d) => live && setImg(d));
    return () => {
      live = false;
    };
  }, [id]);
  return img;
}

/* themed placeholder shown while loading or when a weapon has no image */
function Placeholder({ className }) {
  return (
    <div className={`${className} wph`} aria-hidden="true">
      <svg viewBox="0 0 24 24">
        <path d="M12 3v4M12 17v4M3 12h4M17 12h4M12 8a4 4 0 100 8 4 4 0 000-8z" />
      </svg>
    </div>
  );
}

function Thumb({ rec }) {
  const img = useWeaponImage(rec.id);
  return img ? (
    <img className="wimg" src={img.url} alt={rec.n} loading="lazy" />
  ) : (
    <Placeholder className="wimg" />
  );
}

function WeaponFigure({ rec }) {
  const img = useWeaponImage(rec.id);
  if (!img) return <Placeholder className="wfig" />;
  return (
    <figure className="wfigure">
      <img className="wfig" src={img.url} alt={rec.n} />
      <figcaption>
        Photo: {img.credit} ·{" "}
        {img.licenseUrl ? (
          <a href={img.licenseUrl} target="_blank" rel="noreferrer">{img.license}</a>
        ) : (
          img.license
        )}{" "}
        ·{" "}
        <a href={img.page} target="_blank" rel="noreferrer">Wikimedia Commons</a>
      </figcaption>
    </figure>
  );
}

function Head({ title, sub }) {
  return (
    <div className="ph">
      <div>
        <h1>{title}</h1>
        <p className="sub">{sub}</p>
      </div>
    </div>
  );
}

/* a list row that opens a record; works with mouse and Enter key */
function OpenRow({ rec, onOpen }) {
  const open = () => onOpen(rec.k, rec.i);
  return (
    <div className="li" tabIndex={0} onClick={open} onKeyDown={(e) => e.key === "Enter" && open()}>
      <span className="dot" />
      <span>
        {rec.n}
        <small>
          {rec.origin} · {rec.year} · {CATN[rec.k]}
        </small>
      </span>
    </div>
  );
}

/* ---------- layout ---------- */
function Sidebar({ view, active, onNav }) {
  const { all, countries } = useWeapons();
  return (
    <aside className="side">
      <div className="brand">
        <svg viewBox="0 0 24 24">
          <path d="M12 2l8 3v6c0 5-3.4 9-8 11-4.6-2-8-6-8-11V5z" />
          <path d="M12 7v10M7 12h10" />
        </svg>
        <div>
          <b>ARSENAL</b>
          <small>Military Weapons Reference</small>
        </div>
      </div>
      <nav className="nav" aria-label="Main">
        {NAV.map(([id, label, path]) => (
          <button key={id} aria-current={active && id === view ? "page" : undefined} onClick={() => onNav(id)}>
            <svg viewBox="0 0 24 24">
              <path d={path} />
            </svg>
            {label}
          </button>
        ))}
      </nav>
      <div className="who">
        Reference build
        <br />
        <b style={{ color: "var(--text)" }}>General specs only</b>
        <br />
        {all.length} systems · {countries.length} origins
      </div>
    </aside>
  );
}

function TopBar({ query, onQuery, country, onCountry }) {
  const { countries } = useWeapons();
  const today = new Date().toLocaleDateString("en-GB", { dateStyle: "medium" });
  return (
    <>
      <header className="bar">
        <input
          type="search"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder="Search weapons, countries, roles…"
          aria-label="Global search"
        />
        <select value={country} onChange={(e) => onCountry(e.target.value)} aria-label="Filter by country of origin">
          <option value="">All countries</option>
          {countries.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <span className="clock">{today}</span>
      </header>
      <div className="ban">
        Sample reference data · general public specifications only · verify against the sources on the Sources page before publishing
      </div>
    </>
  );
}

/* ---------- views ---------- */
function Overview({ country, onOpen }) {
  const { all: everything } = useWeapons();
  const all = useMemo(() => everything.filter((r) => !country || r.origin === country), [everything, country]);

  if (!all.length) {
    return (
      <>
        <Head title="Weapons overview" sub="No systems for this country" />
        <div className="card k">
          <p className="sub">No records match the selected country. Choose “All countries” in the top bar.</p>
        </div>
      </>
    );
  }

  const inService = all.filter((r) => r.st === "In service").length;
  const countryCount = new Set(all.map((r) => r.origin)).size;

  const byCat = Object.fromEntries(CATS.map((k) => [k, all.filter((r) => r.k === k).length]));
  const catMax = Math.max(...Object.values(byCat));

  const byCountry = {};
  all.forEach((r) => (byCountry[r.origin] = (byCountry[r.origin] || 0) + 1));
  const top = Object.entries(byCountry).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const topMax = top[0][1];

  const decades = [1970, 1980, 1990, 2000, 2010, 2020];
  const perDecade = decades.map((d) => all.filter((r) => r.year >= d && r.year < d + 10).length);
  const dMax = Math.max(...perDecade, 1) + 1;
  const px = (i) => 25 + i * 50;
  const py = (v) => 80 - (v / dMax) * 65;

  const latest = [...all].sort((a, b) => b.year - a.year).slice(0, 7);

  return (
    <>
      <Head title="Weapons overview" sub={`Reference catalog of ${all.length} systems${country ? " from " + country : ""}`} />

      <div className="kpis">
        <div className="card k kpi c"><b>{all.length}</b><span>Systems listed</span></div>
        <div className="card k kpi g"><b>{inService}</b><span>In service</span></div>
        <div className="card k kpi a"><b>{countryCount}</b><span>Countries of origin</span></div>
        <div className="card k kpi r"><b>{CATS.filter((k) => byCat[k]).length}</b><span>Categories</span></div>
      </div>

      <div className="g3">
        <div className="card">
          <h2>Latest introductions</h2>
          {latest.map((r) => (
            <OpenRow key={r.id} rec={r} onOpen={onOpen} />
          ))}
        </div>
        <div className="card">
          <h2>Systems by category</h2>
          <div className="bars">
            {CATS.filter((k) => byCat[k]).map((k) => (
              <div key={k}>
                <span>{CATN[k]}<b>{byCat[k]}</b></span>
                <i style={{ width: `${(byCat[k] / catMax) * 100}%` }} />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="g2">
        <div className="card">
          <h2>Introduced per decade since 1970</h2>
          <svg viewBox="0 0 300 105" className="chart" role="img" aria-label="Number of listed systems introduced per decade">
            <polyline
              points={perDecade.map((v, i) => `${px(i)},${py(v)}`).join(" ")}
              fill="none"
              stroke="#4df3ff"
              strokeWidth="2"
            />
            {perDecade.map((v, i) => (
              <g key={decades[i]}>
                <circle cx={px(i)} cy={py(v)} r="3" fill="#a58bff" />
                <text x={px(i)} y={py(v) - 8} fontSize="9" textAnchor="middle" fill="#e6e9ff">{v}</text>
                <text x={px(i)} y="98" fontSize="9" textAnchor="middle" fill="#8d94c4">{decades[i]}s</text>
              </g>
            ))}
          </svg>
        </div>
        <div className="card">
          <h2>Top countries of origin</h2>
          <div className="bars">
            {top.map(([name, v]) => (
              <div key={name}>
                <span>{name}<b>{v}</b></span>
                <i style={{ width: `${(v / topMax) * 100}%` }} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

function CategoryView({ k, country, onOpen }) {
  const { weapons } = useWeapons();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");

  const rows = weapons[k].filter((r) => {
    const text = [r.id, r.n, r.origin, r.role, r.spec].join(" ").toLowerCase();
    return (!q || text.includes(q.toLowerCase())) && (!status || r.st === status) && (!country || r.origin === country);
  });

  return (
    <>
      <Head title={TITLE[k][0]} sub={TITLE[k][1]} />
      <div className="tb">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Filter by name, role or spec…"
          aria-label="Filter list"
        />
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status filter">
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <div className="tw">
        <table>
          <thead>
            <tr>
              {["Photo", "ID", "Name", "Origin", "Introduced", "Role", "Key specs", "Status"].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length ? (
              rows.map((r) => {
                const open = () => onOpen(k, weapons[k].indexOf(r));
                return (
                  <tr key={r.id} tabIndex={0} onClick={open} onKeyDown={(e) => e.key === "Enter" && open()}>
                    <td><Thumb rec={r} /></td>
                    <td><span className="id">{r.id}</span></td>
                    <td>{r.n}</td>
                    <td>{r.origin}</td>
                    <td>{r.year}</td>
                    <td>{r.role}</td>
                    <td>{r.spec}</td>
                    <td><Chip status={r.st} /></td>
                  </tr>
                );
              })
            ) : (
              <tr style={{ cursor: "default" }}>
                <td colSpan={8} style={{ color: "var(--dim)" }}>
                  No matching systems. Clear the filters to see all records.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

function SearchView({ query, country, onOpen }) {
  const { all } = useWeapons();
  const q = query.trim().toLowerCase();
  const hits = all.filter(
    (r) =>
      (!country || r.origin === country) &&
      [r.id, r.n, r.origin, r.role, r.spec].join(" ").toLowerCase().includes(q)
  );
  return (
    <>
      <Head title="Search results" sub={`${hits.length} match${hits.length === 1 ? "" : "es"} for “${query.trim()}”`} />
      <div className="card">
        {hits.length ? (
          hits.map((r) => <OpenRow key={r.id} rec={r} onOpen={onOpen} />)
        ) : (
          <span style={{ color: "var(--dim)" }}>No matches. Try a weapon name, country or role.</span>
        )}
      </div>
    </>
  );
}

function SourcesView() {
  return (
    <>
      <Head title="Sources" sub="Where the data comes from and how it can be reused" />
      <div className="tw">
        <table>
          <thead>
            <tr><th>Source</th><th>Used for</th><th>License or terms</th></tr>
          </thead>
          <tbody>
            {SOURCES.map(([name, use, license]) => (
              <tr key={name} style={{ cursor: "default" }}>
                <td className="id">{name}</td>
                <td>{use}</td>
                <td>{license}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="sub" style={{ marginTop: 10 }}>
        The sample records in this build were written from general public knowledge. Check each figure against these
        sources before you publish.
      </p>
    </>
  );
}

/* ---------- detail drawer ---------- */
function Drawer({ k, i, onClose, onOpen }) {
  const closeRef = useRef(null);
  const { weapons, all } = useWeapons();
  const r = weapons[k][i];

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [k, i, onClose]);

  const related = all.filter(
    (x) => !(x.k === k && x.i === i) && (x.role === r.role || (x.k === k && x.origin === r.origin))
  ).slice(0, 5);

  const fields = [
    ["Status", <Chip status={r.st} />],
    ["Origin", r.origin],
    ["Introduced", r.year],
    ["Role", r.role],
    ["Key specs", r.spec],
    ["About", r.desc],
  ];

  return (
    <div>
      <div className="sc" onClick={onClose} />
      <aside className="dr" role="dialog" aria-modal="true" aria-label="Weapon details">
        <div className="dh">
          <div>
            <h1 style={{ fontSize: 17 }}>{r.n}</h1>
            <p className="sub">{r.id} · {CATN[k]}</p>
          </div>
          <button ref={closeRef} className="x" aria-label="Close" onClick={onClose}>✕</button>
        </div>

        <WeaponFigure rec={r} />

        <dl>
          {fields.map(([label, value]) => (
            <div key={label} style={{ display: "contents" }}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>

        <h2 className="mt">Related systems</h2>
        {related.length ? (
          related.map((x) => <OpenRow key={x.id} rec={x} onOpen={onOpen} />)
        ) : (
          <p className="sub">No related systems in this catalog yet.</p>
        )}
      </aside>
    </div>
  );
}

/* ---------- app ---------- */
export default function App() {
  const [data, setData] = useState(null); // null while loading
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  const [view, setView] = useState("overview");
  const [query, setQuery] = useState("");
  const [country, setCountry] = useState("");
  const [selected, setSelected] = useState(null); // { k, i }

  /* load weapons from Express (proxied through Vite at /api) */
  useEffect(() => {
    const controller = new AbortController();
    setError("");
    fetch("/api/weapons", { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`Server answered ${res.status}`);
        return res.json();
      })
      .then((json) => setData(buildIndex(json)))
      .catch((err) => {
        if (err.name !== "AbortError") setError(err.message);
      });
    return () => controller.abort();
  }, [attempt]);

  if (error) {
    return (
      <div className="app">
        <main id="view">
          <Head title="Could not load weapons" sub="The API did not respond" />
          <div className="card k">
            <p>{error}. Check that the Express server is running on port 5000, then try again.</p>
            <button className="btn" style={{ marginTop: 12 }} onClick={() => setAttempt((n) => n + 1)}>
              Try again
            </button>
          </div>
        </main>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="app">
        <main id="view" role="status">
          <Head title="Loading weapons" sub="Contacting the API…" />
        </main>
      </div>
    );
  }

  const searching = query.trim() !== "";
  const goTo = (id) => {
    setQuery("");
    setView(id);
    window.scrollTo(0, 0);
  };
  const open = (k, i) => setSelected({ k, i });
  const close = () => setSelected(null);

  let content;
  if (searching) content = <SearchView query={query} country={country} onOpen={open} />;
  else if (view === "overview") content = <Overview country={country} onOpen={open} />;
  else if (view === "sources") content = <SourcesView />;
  else content = <CategoryView k={view} country={country} onOpen={open} />;

  return (
    <WeaponsContext.Provider value={data}>
      <div className="app">
        <Sidebar view={view} active={!searching} onNav={goTo} />
        <div className="main">
          <TopBar query={query} onQuery={setQuery} country={country} onCountry={setCountry} />
          {/* key restarts the fade-in each time the view changes */}
          <main id="view" key={searching ? "search" : view}>
            {content}
          </main>
        </div>
      </div>
      {selected && <Drawer k={selected.k} i={selected.i} onClose={close} onOpen={open} />}
    </WeaponsContext.Provider>
  );
}
