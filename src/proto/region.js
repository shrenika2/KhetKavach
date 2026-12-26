import { risk, level } from "./store";
export const PLACES = { Tasgaon: [17.037, 74.601, "Sangli"], Manerajuri: [17.07, 74.66, "Sangli"], Savlaj: [17.075, 74.72, "Sangli"], Kavathe: [17.01, 74.57, "Sangli"], Shirol: [16.73, 74.6, "Kolhapur"], Karad: [17.29, 74.18, "Satara"], Junnar: [19.2, 73.88, "Pune"], Niphad: [20.08, 74.11, "Nashik"], Dindori: [20.2, 73.83, "Nashik"] };
export const locate = (f, i) => { const p = PLACES[f.village] || PLACES.Tasgaon, k = f.id % 5; return { ...f, lat: f.lat ?? p[0] + k * 0.006, lon: f.lon ?? p[1] + (f.id % 3) * 0.008, district: p[2] }; };
const mk = (id, farmer, village, crop, G, I, wx) => ({ id, farmer, village, crop, G, I, wx, name: `${farmer}'s plot`, area: 1 + (id % 3), planted: "2026-10-15" });
export const REGION = [["Sunil Patil","Tasgaon","Grape",1,.5,1],["Meena Jadhav","Tasgaon","Grape",1,.3,.66],["Arun Mali","Kavathe","Grape",.3,.3,1],["Lata Shinde","Manerajuri","Tomato",1,.3,1],["Vijay More","Shirol","Tomato",.7,.5,.66],["Anita Pawar","Karad","Tomato",.7,.3,0],["Ganesh Kale","Junnar","Tomato",1,.5,.66],["Rohit Wagh","Niphad","Grape",1,.5,1],["Sunita Gite","Dindori","Grape",.7,.3,0]].map((r, i) => mk(11 + i, ...r));
const c = (id, farmId, finding, date, status) => { const f = REGION.find((x) => x.id === farmId); return { id, farmId, farmer: f.farmer, farmName: f.name, crop: f.crop, finding, date, status, confidence: null, expert: status === "Waiting for expert" ? undefined : { diagnosis: finding, notes: "Seeded demo review." } }; };
export const SEEDS = [c(91, 11, "Downy mildew", "2026-12-18", "Confirmed"), c(92, 18, "Powdery mildew", "2026-11-09", "Confirmed"), c(93, 15, "Late blight", "2026-10-21", "Confirmed"), c(94, 17, "Early blight", "2026-12-02", "Waiting for expert")];
export const isConfirmed = (c) => (c.status === "Confirmed" || c.status === "Corrected") && !c.expert.diagnosis.startsWith("Healthy");
export const disease = (c) => c.expert?.diagnosis || c.finding;
export const km = (a, b) => Math.hypot((a.lat - b.lat) * 111, (a.lon - b.lon) * 106);
export const score = (f, W) => risk(f, W * (f.wx ?? 1));
export function neighbours(source, farms, W) {
  return farms.filter((f) => f.id !== source.id && km(f, source) <= 15).map((f) => {
    const d = km(f, source), w = W * (f.wx ?? 1), host = f.crop === source.crop;
    const s = host ? risk({ ...f, I: Math.min(1, f.I + 0.3 * Math.exp(-d / 2) * w) }, w) : 0;
    return { ...f, d, w: Math.round(w * 100) / 100, host, s };
  }).sort((a, b) => b.s - a.s);
}
export const advice = (s) => level(s) === "High" ? "Inspect today, improve airflow and ask the KVK about a preventive spray." : level(s) === "Watch" ? "Check leaf undersides every two days and clear drainage." : "Routine weekly checks. No spray needed.";
