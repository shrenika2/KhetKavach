import { useState } from "react";
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { useStore, risk, SCENARIOS } from "./store";
import { PLACES } from "./region";
import { Weather, Badge } from "./ui";
import { AlertList } from "./alerts";

const WX = { dry: [31, 42, 11, [44,42,40,39,41,43,42]], rain: [27, 71, 14, [60,72,91,80,70,64,60]], wet: [24, 89, 18, [70,84,95,94,92,80,72]] };
const CROPS = { Grapes: ["Downy mildew", 1, .5, "Open the canopy and clear drainage. Ask your KVK about a preventive spray."], Banana: ["Sigatoka leaf spot", .8, .5, "Remove badly spotted leaves and drain standing water."], Cotton: ["Bacterial blight", .7, .3, "Avoid working in wet fields and watch leaf undersides."] };
export function WeatherPage() {
  const { scenario, W } = useStore();
  const [crop, setCrop] = useState("Grapes");
  const [temp, hum, wind, week] = WX[scenario], rain = SCENARIOS[scenario].rain;
  const [dis, G, I, tip] = CROPS[crop], s = risk({ G, I }, W);
  const data = week.map((h, i) => ({ day: "D" + (i + 1), humidity: h, rain: rain[i] }));
  return <><div className="bar tools"><Weather /><div className="seg">{Object.keys(CROPS).map((c) => <button key={c} aria-pressed={c === crop} onClick={() => setCrop(c)}>{c}</button>)}</div></div>
    <div className="kpis">{[["Temperature", temp + " °C"], ["Humidity", hum + "%"], ["Rainfall (7 days)", rain.reduce((a, b) => a + b) + " mm"], ["Wind speed", wind + " km/h"]].map(([a, b]) => <div className="card" key={a}><b>{b}</b><span>{a}</span></div>)}</div>
    <div className="grid"><section className="card wide"><h3>{dis}</h3><Badge s={s} /><p>{s >= 30 ? tip : "Routine weekly checks. No spray needed."}</p><p className="note">Simulated weather and illustrative risk.</p></section>
      <section className="card wide scroll"><h3>Seven-day forecast</h3><div className="week">{data.map((d) => <div key={d.day}><b>{d.day}</b><span>{d.rain > 5 ? "🌧️" : d.rain ? "🌦️" : "☀️"}</span><span>{d.rain} mm</span><span>{d.humidity}%</span></div>)}</div></section>
      <section className="card"><h3>Rainfall trend (mm)</h3><ResponsiveContainer height={200}><BarChart data={data}><XAxis dataKey="day" /><YAxis width={30} /><Tooltip /><Bar dataKey="rain" fill="#2b6c8f" /></BarChart></ResponsiveContainer></section>
      <section className="card"><h3>Humidity trend (%)</h3><ResponsiveContainer height={200}><AreaChart data={data}><XAxis dataKey="day" /><YAxis width={30} domain={[0, 100]} /><Tooltip /><Area dataKey="humidity" stroke="#14603a" fill="#cfe8da" /></AreaChart></ResponsiveContainer></section></div></>;
}
export function Profile() {
  const { profile, farms, lang, save } = useStore();
  const [p, setP] = useState(profile), [msg, setMsg] = useState("");
  const input = (k, label) => <label>{label}<input value={p[k]} onChange={(e) => { setP({ ...p, [k]: e.target.value }); setMsg(""); }} /></label>;
  return <div className="grid"><section className="card"><div className="avatar" aria-label="Profile photo">{profile.name[0]}</div><h2>{profile.name}</h2><p>{profile.village}, {profile.district}</p>
      <div className="row"><span>Registered farms</span><b>{farms.length}</b></div><div className="row"><span>Total cultivated area</span><b>{farms.reduce((a, f) => a + f.area, 0)} acres</b></div></section>
    <form className="card" onSubmit={(e) => { e.preventDefault(); if (!p.name.trim() || !p.village.trim() || !p.district.trim()) return setMsg("Fill in name, village and district."); save({ profile: p }); setMsg("Profile saved."); }}>
      {input("name", "Name")}{input("village", "Village")}{input("district", "District")}
      <label>Preferred language<select value={lang} onChange={(e) => save({ lang: e.target.value })}><option value="en">English</option><option value="mr">मराठी</option><option value="hi">हिंदी</option></select></label>
      {[["alerts", "Officer alerts"], ["advisories", "Expert advisories"]].map(([k, l]) => <label className="check" key={k}><input type="checkbox" checked={p[k]} onChange={(e) => { setP({ ...p, [k]: e.target.checked }); setMsg(""); }} />{l}</label>)}
      <button className="btn">Save profile</button><p role="status">{msg}</p></form></div>;
}
const empty = { kind: "advisory", crop: "Grape", disease: "Downy mildew", severity: "Watch", villages: [], message: "", treatment: "" };
export function Advisories() {
  const { alerts, allFarms, publish } = useStore();
  const [a, setA] = useState(empty), [preview, setPreview] = useState(false), [msg, setMsg] = useState("");
  const set = (x) => { setA({ ...a, ...x }); setPreview(false); setMsg(""); };
  const pick = (k, label, o) => <label>{label}<select value={a[k]} onChange={(e) => set({ [k]: e.target.value })}>{o.map((x) => <option key={x} value={x}>{x}</option>)}</select></label>;
  const farmIds = allFarms.filter((f) => f.crop === a.crop && a.villages.includes(f.village)).map((f) => f.id);
  const check = () => { const e = !farmIds.length ? "Choose a village that grows this crop." : !a.message.trim() || !a.treatment.trim() ? "Enter preventive measures and treatment advice." : ""; setMsg(e); setPreview(!e); };
  const list = alerts.filter((x) => x.kind === "advisory");
  return <div className="grid"><section className="card">{pick("crop", "Crop", ["Grape", "Tomato"])}{pick("disease", "Disease", ["Downy mildew", "Powdery mildew", "Black rot", "Early blight", "Late blight"])}{pick("severity", "Severity", ["Watch", "High"])}
      <label>Preventive measures<textarea value={a.message} onChange={(e) => set({ message: e.target.value })} /></label><label>Treatment recommendations<textarea value={a.treatment} onChange={(e) => set({ treatment: e.target.value })} /></label>
      <fieldset><legend>Affected villages</legend>{Object.keys(PLACES).map((v) => <label className="check" key={v}><input type="checkbox" checked={a.villages.includes(v)} onChange={(e) => set({ villages: e.target.checked ? [...a.villages, v] : a.villages.filter((x) => x !== v) })} />{v}</label>)}</fieldset>
      <button className="ghost" onClick={check}>Preview advisory</button>
      {preview && <><AlertList list={[{ ...a, id: 0, farmIds }]} /><button className="btn" onClick={() => { publish({ ...a, farmIds }); setA(empty); setPreview(false); setMsg("Advisory published."); }}>{a.id ? "Save changes" : "Publish advisory"}</button></>}
      <p role="status">{msg}</p></section>
    <section><h3>Published advisories</h3>{!list.length && <p className="card">No advisories yet.</p>}{list.map((x) => <div key={x.id}><AlertList list={[x]} /><button className="ghost" onClick={() => set(x)}>Edit advisory {x.id}</button></div>)}</section></div>;
}
