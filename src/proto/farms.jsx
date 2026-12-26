import { useState } from "react";
import { useStore, risk } from "./store";
import { Badge, Modal, History, leaf } from "./ui";

const blank = { name: "", crop: "Grape", area: "", village: "", planted: "", G: 1, I: 0.3 };
export const health = (cases, id) => { const c = cases.filter((x) => x.farmId === id).at(-1); return !c ? "Not checked" : c.status === "Waiting for expert" ? "Under review" : (c.expert?.diagnosis || c.finding).startsWith("Healthy") ? "Healthy" : "Needs attention"; };

export default function Farms() {
  const { farms, cases, W, saveFarm, deleteFarm } = useStore();
  const [q, setQ] = useState(""), [crop, setCrop] = useState("All");
  const [form, setForm] = useState(null), [view, setView] = useState(null), [del, setDel] = useState(null), [error, setError] = useState("");
  const shown = farms.filter((f) => (crop === "All" || f.crop === crop) && (f.name + f.village).toLowerCase().includes(q.toLowerCase()));
  const field = (k, label, props) => <label>{label}<input value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} {...props} /></label>;
  const pick = (k, label, opts) => <label>{label}<select value={form[k]} onChange={(e) => setForm({ ...form, [k]: k === "crop" ? e.target.value : +e.target.value })}>{opts.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>;
  const submit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.village.trim() || !form.planted) return setError("Enter a plot name, village and planting date.");
    if (!(+form.area > 0 && +form.area <= 100)) return setError("Acreage must be between 0 and 100.");
    saveFarm({ ...form, name: form.name.trim(), area: +form.area }); setForm(null);
  };
  const open = (f) => { setError(""); setForm(f); };
  return <>
    <div className="bar tools">
      <input aria-label="Search farms" placeholder="Search plot or village" value={q} onChange={(e) => setQ(e.target.value)} />
      <select aria-label="Filter by crop" value={crop} onChange={(e) => setCrop(e.target.value)}>{["All", "Grape", "Tomato"].map((c) => <option key={c}>{c}</option>)}</select>
      <button className="btn" onClick={() => open(blank)}>Add farm</button>
    </div>
    {!shown.length && <p className="card">{farms.length ? "No farms match this search." : "No farms yet. Add your first plot."}</p>}
    <div className="plots">{shown.map((f) => <article className="card" key={f.id}>
      <img className="cover" src={leaf(f.crop)} alt={f.crop + " leaf illustration"} />
      <h3>{f.name}</h3><p>{f.crop}, {f.area} acres, {f.village}<br />Planted or pruned {f.planted}<br />Health: {health(cases, f.id)}</p><Badge s={risk(f, W)} />
      <div className="tools"><button className="ghost" onClick={() => setView(f)}>View</button><button className="ghost" onClick={() => open(f)}>Edit</button><button className="ghost" onClick={() => setDel(f)}>Delete</button></div>
    </article>)}</div>
    {form && <Modal title={form.id ? "Edit farm" : "Add farm"} onClose={() => setForm(null)}><form onSubmit={submit} noValidate>
      {field("name", "Plot name")}{pick("crop", "Crop", [["Grape", "Grape"], ["Tomato", "Tomato"]])}{field("area", "Acres", { type: "number", step: "0.1" })}{field("village", "Village")}{field("planted", "Planting or pruning date", { type: "date" })}
      {pick("G", "Growth stage", [[1, "Highly susceptible"], [0.7, "Moderately susceptible"], [0.3, "Low susceptibility"]])}{pick("I", "Disease last season", [[0.3, "No"], [0.5, "Yes"]])}
      {error && <p className="error" role="alert">{error}</p>}<button className="btn">Save farm</button></form></Modal>}
    {view && <Modal title={view.name} onClose={() => setView(null)}><p>{view.crop}, {view.area} acres, {view.village}. Simulated risk <Badge s={risk(view, W)} /></p><h3>Plot history</h3><History list={cases.filter((c) => c.farmId === view.id)} /></Modal>}
    {del && <Modal title={`Delete ${del.name}?`} onClose={() => setDel(null)}><p>This removes the plot. Past reports and expert cases are kept.</p><button className="btn danger" onClick={() => { deleteFarm(del.id); setDel(null); }}>Delete farm</button></Modal>}
  </>;
}
