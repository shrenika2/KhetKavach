import { createContext, useContext, useEffect, useState } from "react";

export const SCENARIOS = {
  dry: { label: "Dry week", W: 0, rain: [0,0,0,0,0,0,0], note: "No infection weather in the 7-day window." },
  rain: { label: "Rain coming", W: 0.6, rain: [0,2,14,1,0,0,0], note: "14 mm rain expected in 2 days." },
  wet: { label: "Rain and wet nights", W: 0.9, rain: [0,2,14,6,4,0,0], note: "Rain in 2 days, then two wet nights." },
};
import { translate } from "./i18n";
import { REGION, SEEDS, locate } from "./region";
const PROFILE = { name: "Rameshrao", village: "Tasgaon", district: "Sangli", alerts: true, advisories: true };
const seed = {
  alerts: [],
  scenario: "wet",
  farms: [
    { id: 1, name: "North vineyard", village: "Tasgaon", planted: "2026-10-12", crop: "Grape", area: 2.5, G: 1, I: 0.5 },
    { id: 2, name: "Well-side plot", village: "Savlaj", planted: "2026-11-05", crop: "Tomato", area: 1, G: 0.7, I: 0.3 },
    { id: 3, name: "Road block", village: "Manerajuri", planted: "2026-09-01", crop: "Grape", area: 1.5, G: 0.3, I: 0.3 },
  ],
  cases: [{ id: 101, farmId: 2, farmName: "Well-side plot", crop: "Tomato", date: "2026-12-20", finding: "Early blight", confidence: 58, status: "Waiting for expert" }],
};
export const risk = (farm, W) => Math.round(1000 * W * farm.G * (0.5 + 0.5 * farm.I)) / 10;
export const level = (s) => (s > 60 ? "High" : s >= 30 ? "Watch" : "Low");

const Ctx = createContext();
export const useStore = () => useContext(Ctx);
export function Store({ children }) {
  const [data, setData] = useState(() => {
    const full = { ...seed, farms: [...seed.farms, ...REGION], cases: [...SEEDS, ...seed.cases] };
    try {
      const now = JSON.parse(localStorage.getItem("kk.v3")), old = JSON.parse(localStorage.getItem("kk.v2"));
      return now || (old ? { ...full, ...old, farms: [...old.farms, ...REGION], cases: [...SEEDS, ...old.cases] } : full);
    } catch { return full; }
  });
  const [full, setFull] = useState(false);
  useEffect(() => { try { localStorage.setItem("kk.v3", JSON.stringify(data)); setFull(false); } catch { setFull(true); } }, [data]);
  const nextId = (list) => Math.max(100, ...list.map((x) => x.id)) + 1;
  const today = () => new Date().toISOString().slice(0, 10);
  const change = (id, patch) => setData((d) => ({ ...d, cases: d.cases.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
  const profile = data.profile || PROFILE, lang = data.lang || "en";
  useEffect(() => translate(lang), [lang]);
  const api = {
    ...data, full,
    allFarms: data.farms.map(locate),
    farms: data.farms.filter((f) => !f.farmer),
    myCases: data.cases.filter((c) => !c.farmer),
    profile, lang,
    save: (patch) => setData((d) => ({ ...d, ...patch })),
    mine: data.alerts.filter((a) => (a.kind === "advisory" ? profile.advisories : profile.alerts) && a.farmIds.some((i) => data.farms.some((f) => f.id === i && !f.farmer))),
    publish: (a) => setData((d) => ({ ...d, alerts: [{ ...a, id: a.id || nextId(d.alerts), date: today() }, ...d.alerts.filter((x) => x.id !== a.id)] })),
    W: SCENARIOS[data.scenario].W,
    setScenario: (scenario) => setData((d) => ({ ...d, scenario })),
    addCase: (report, send) => { const id = nextId(data.cases); setData((d) => ({ ...d, cases: [...d.cases, { ...report, id, date: today(), status: send ? "Waiting for expert" : "Saved" }] })); return id; },
    submitCase: (id) => change(id, { status: "Waiting for expert" }),
    review: (id, status, expert) => change(id, { status, expert }),
    sendCase: (farmId) => { const f = data.farms.find((x) => x.id === farmId); api.addCase({ farmId, farmName: f.name, crop: f.crop, finding: "Leaf check requested", confidence: null }, true); },
    saveFarm: (farm) => setData((d) => ({ ...d, farms: farm.id ? d.farms.map((f) => (f.id === farm.id ? farm : f)) : [...d.farms, { ...farm, id: nextId(d.farms) }] })),
    deleteFarm: (id) => setData((d) => ({ ...d, farms: d.farms.filter((f) => f.id !== id) })),
    reset: () => setData({ ...seed, farms: [...seed.farms, ...REGION], cases: [...SEEDS, ...seed.cases] }),
  };
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
