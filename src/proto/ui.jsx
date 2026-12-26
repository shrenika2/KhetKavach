import { useEffect } from "react";
import { useStore, level, SCENARIOS } from "./store";

export const Badge = ({ s }) => <span className={"badge " + level(s)}>{level(s)} {s}</span>;
export function Weather() {
  const { scenario, setScenario } = useStore();
  return <div className="seg" role="group" aria-label="Simulated weather">
    {Object.entries(SCENARIOS).map(([k, v]) => <button key={k} aria-pressed={k === scenario} onClick={() => setScenario(k)}>{v.label}</button>)}</div>;
}
export function Lang() {
  const { lang, save } = useStore();
  return <select className="lang" aria-label="Language" value={lang} onChange={(e) => save({ lang: e.target.value })}><option value="en">English</option><option value="mr">मराठी</option><option value="hi">हिंदी</option></select>;
}
export function Modal({ title, onClose, children }) {
  useEffect(() => { const f = (e) => e.key === "Escape" && onClose(); addEventListener("keydown", f); return () => removeEventListener("keydown", f); }, [onClose]);
  return <div className="veil"><div className="card modal" role="dialog" aria-modal="true" aria-label={title}>
    <h2>{title}</h2>{children}<button className="ghost" onClick={onClose}>Close</button></div></div>;
}
export const leaf = (c) => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 80'><rect width='120' height='80' fill='#e4f3ea'/><path d='M20 62C25 20 65 8 105 16C100 60 65 76 20 62Z' fill='${c === "Tomato" ? "#3f8f4a" : "#14805a"}'/><path d='M16 66L90 26' stroke='#cfe8da' stroke-width='3'/></svg>`);
export const History = ({ list }) => list.length ? list.map((c) => <div className="row item" key={c.id}>
  <img src={c.image || leaf(c.crop)} alt="" /><span><b>{c.finding}</b><br />{c.farmName}, {c.date}{c.confidence != null && `, ${c.confidence}% (simulated)`}{c.expert && <><br />Expert: {c.expert.diagnosis}. {c.expert.notes}</>}</span><b>{c.status}</b></div>)
  : <p>No scans or cases yet.</p>;
