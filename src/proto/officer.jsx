import { useState } from "react";
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { useStore, level } from "./store";
import { PLACES, isConfirmed, disease, score } from "./region";
import { Weather } from "./ui";

const none = { crop: "", disease: "", risk: "", place: "", status: "", from: "", to: "" };
export function useFiltered() {
  const { allFarms, cases, W } = useStore();
  const [f, setF] = useState(none);
  const caseOk = (c) => (!f.disease || disease(c) === f.disease) && (!f.from || c.date >= f.from) && (!f.to || c.date <= f.to) && (!f.status || (f.status === "Confirmed") === isConfirmed(c));
  const farms = allFarms.filter((x) => (!f.crop || x.crop === f.crop) && (!f.risk || level(score(x, W)) === f.risk) && (!f.place || x.village === f.place || x.district === f.place) && (!(f.disease || f.from || f.to || f.status) || cases.some((c) => c.farmId === x.id && caseOk(c))));
  const shownCases = cases.filter((c) => c.status !== "Saved" && caseOk(c) && farms.some((x) => x.id === c.farmId));
  const pick = (k, label, opts) => <select aria-label={label} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })}><option value="">{label}: all</option>{[...new Set(opts)].map((o) => <option key={o}>{o}</option>)}</select>;
  const bar = <div className="bar"><Weather /><div className="tools filters">
    {pick("crop", "Crop", ["Grape", "Tomato"])}{pick("disease", "Disease", cases.map(disease))}{pick("risk", "Risk", ["High", "Watch", "Low"])}{pick("place", "Village or district", [...Object.values(PLACES).map((p) => p[2]), ...allFarms.map((x) => x.village)])}{pick("status", "Verification", ["Confirmed", "Unconfirmed"])}
    {["from", "to"].map((k) => <label key={k} className="date">{k}<input type="date" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>)}
    <button className="ghost" onClick={() => setF(none)}>Clear filters</button></div></div>;
  return { farms, cases: shownCases, bar, W };
}
const group = (list, key, sub) => Object.values(list.reduce((a, x) => { const k = key(x); a[k] ||= { k }; const s = sub(x); a[k][s] = (a[k][s] || 0) + 1; return a; }, {}));
const C = ["#14805a", "#b7791f", "#c0392b", "#2b6c8f", "#6b4c9a", "#56616b", "#0f3d2a"];
const Chart = ({ title, children }) => <section className="card"><h3>{title}</h3><ResponsiveContainer height={240}>{children}</ResponsiveContainer></section>;

export default function OfficerDash() {
  const { farms, cases, bar, W } = useFiltered();
  const { alerts } = useStore();
  const high = farms.filter((f) => level(score(f, W)) === "High");
  const ok = cases.filter(isConfirmed);
  const kpis = [["Monitored farmers", new Set(farms.map((f) => f.farmer || "Rameshrao")).size], ["Monitored farms", farms.length], ["Confirmed demo cases", ok.length], ["High-risk locations", high.length], ["Villages under watch", new Set(farms.filter((f) => score(f, W) >= 30).map((f) => f.village)).size], ["Active alerts", alerts.filter((x) => x.kind !== "advisory").length]];
  const names = [...new Set(cases.map(disease))];
  return <>{bar}<div className="kpis">{kpis.map(([a, b]) => <div className="card" key={a}><b>{b}</b><span>{a}</span></div>)}</div>
    {!farms.length ? <p className="card">No locations match these filters.</p> : <div className="grid">
      <Chart title="Disease distribution by crop"><BarChart data={group(cases, (c) => c.crop, disease)}><XAxis dataKey="k" /><YAxis allowDecimals={false} width={30} /><Tooltip />{names.map((n, i) => <Bar key={n} dataKey={n} stackId="a" fill={C[i % C.length]} />)}</BarChart></Chart>
      <Chart title="Cases over time"><LineChart data={group(cases, (c) => c.date.slice(0, 7), () => "cases").sort((a, b) => a.k.localeCompare(b.k))}><XAxis dataKey="k" /><YAxis allowDecimals={false} width={30} /><Tooltip /><Line dataKey="cases" stroke={C[0]} strokeWidth={3} /></LineChart></Chart>
      <Chart title="Risk by village"><BarChart data={group(farms, (f) => f.village, (f) => level(score(f, W)))}><XAxis dataKey="k" /><YAxis allowDecimals={false} width={30} /><Tooltip /><Legend />{["Low", "Watch", "High"].map((n, i) => <Bar key={n} dataKey={n} stackId="a" fill={C[i]} />)}</BarChart></Chart>
      <Chart title="Confirmed and unconfirmed"><PieChart><Pie data={[{ name: "Confirmed", value: ok.length }, { name: "Unconfirmed", value: cases.length - ok.length }]} dataKey="value" innerRadius={55} label><Cell fill={C[0]} /><Cell fill={C[1]} /></Pie><Tooltip /><Legend /></PieChart></Chart>
      <section className="card wide scroll"><h3>Crop statistics</h3><table><thead><tr><th>Crop</th><th>Farms</th><th>Cases</th><th>Confirmed</th><th>High risk</th></tr></thead><tbody>{["Grape", "Tomato"].map((k) => <tr key={k}><td>{k}</td>{[farms, cases, ok, high].map((l, i) => <td key={i}>{l.filter((x) => x.crop === k).length}</td>)}</tr>)}</tbody></table></section>
    </div>}</>;
}
