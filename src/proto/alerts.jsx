import { useState } from "react";
import { useLocation } from "react-router-dom";
import { useStore } from "./store";

export const AlertList = ({ list }) => list.length ? list.map((a) => <article className={"card alert gap " + a.severity} key={a.id}><h3>{a.kind === "advisory" ? "Expert advisory" : "alert"}: <span>{a.disease}</span></h3><p><b>{a.severity}</b>, <b>{a.crop}</b></p><p>{a.message}</p>{a.treatment && <p><b>Treatment</b>: {a.treatment}</p>}<small>{a.date}, {a.farmIds.length} location(s), simulated</small></article>) : <p className="card">No alerts yet.</p>;
export const Notifications = () => <AlertList list={useStore().mine} />;

export default function Alerts() {
  const { allFarms, alerts, publish } = useStore();
  const start = useLocation().state;
  const [a, setA] = useState({ crop: "Grape", disease: "Downy mildew", severity: "Watch", farmIds: [], ...start, message: start ? "A nearby case was confirmed. Inspect leaves today and contact your KVK before spraying." : "" });
  const [preview, setPreview] = useState(false), [msg, setMsg] = useState(""), [error, setError] = useState("");
  const set = (p) => { setA({ ...a, ...p }); setPreview(false); setMsg(""); };
  const pick = (k, label, opts) => <label>{label}<select value={a[k]} onChange={(e) => set({ [k]: e.target.value, ...(k === "crop" && { farmIds: [] }) })}>{[...new Set(opts)].map((o) => <option key={o}>{o}</option>)}</select></label>;
  const check = () => { const e = !a.farmIds.length ? "Select at least one location." : !a.message.trim() ? "Write an advisory." : ""; setError(e); setPreview(!e); };
  return <div className="grid"><section className="card">
      <h3>New alert</h3>
      {pick("crop", "Crop", ["Grape", "Tomato"])}{pick("disease", "Suspected disease", [a.disease, "Downy mildew", "Powdery mildew", "Black rot", "Early blight", "Late blight"])}{pick("severity", "Severity", ["Watch", "High"])}
      <fieldset><legend>Affected locations</legend>{allFarms.filter((f) => f.crop === a.crop).map((f) => <label className="check" key={f.id}><input type="checkbox" checked={a.farmIds.includes(f.id)} onChange={(e) => set({ farmIds: e.target.checked ? [...a.farmIds, f.id] : a.farmIds.filter((i) => i !== f.id) })} />{f.name}, {f.village}</label>)}</fieldset>
      <label>Advisory<textarea rows="3" value={a.message} onChange={(e) => set({ message: e.target.value })} /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="ghost" onClick={check}>Preview notification</button>
      {preview && <><div className={"card alert gap " + a.severity}><b>KhetKavach {a.severity} alert: {a.disease}</b><p>{a.message}</p></div><button className="btn" onClick={() => { publish(a); setA({ ...a, farmIds: [], message: "" }); setPreview(false); setMsg("Alert published to the demo notification centre."); }}>Publish alert</button></>}
      {msg && <p className="success" role="status">{msg}</p>}
    </section><section><h3>Published alerts</h3><AlertList list={alerts.filter((x) => x.kind !== "advisory")} /></section></div>;
}
