import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useStore, risk, level } from "./store";
import { History, leaf } from "./ui";

const STEPS = ["Image preprocessing", "Image quality detection", "MobileNetV3 disease classification", "Confidence calibration", "Weather risk evaluation", "Intelligent fusion", "Uncertainty assessment"];
const CASES = {
  healthy: { label: "A. Healthy leaf, risky weather", find: () => "Healthy leaf", confidence: 92, severity: "Grade 0, no visible lesions", quality: "Good: sharp and well lit", action: "Leaf looks healthy, but weather favours infection. Improve airflow and drainage, and ask your KVK about a preventive spray.", why: "No lesions in this scenario, while the forecast favours disease." },
  disease: { label: "B. Likely disease, high confidence", find: (c) => c === "Grape" ? "Black rot" : "Late blight", confidence: 89, severity: "Grade 3, about 18% of leaf area", quality: "Good: sharp and well lit", action: "Separate affected leaves and confirm with your KVK before using any chemical.", why: "One class clearly leads and the weather does not contradict it." },
  unsure: { label: "C. Uncertain, needs an expert", find: (c) => c === "Grape" ? "Unclear: powdery mildew or black rot" : "Unclear: early or late blight", confidence: 48, severity: "Grade 2, provisional", quality: "Fair: slight blur", action: "Do not spray on this result. Submit it to a KVK expert.", why: "Confidence is below the 70% threshold and two classes remain possible." },
};
const shrink = (src) => new Promise((ok, fail) => { const i = new Image(); i.onload = () => { const k = Math.min(1, 480 / Math.max(i.width, i.height)), c = document.createElement("canvas"); c.width = i.width * k; c.height = i.height * k; c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); ok(c.toDataURL("image/jpeg", 0.75)); }; i.onerror = fail; i.src = src; });

export default function Scanner() {
  const { farms, myCases: cases, W, addCase, submitCase } = useStore();
  const [image, setImage] = useState(""), [error, setError] = useState("");
  const [farmId, setFarmId] = useState(farms[0]?.id), [crop, setCrop] = useState(farms[0]?.crop || "Grape"), [kind, setKind] = useState("healthy");
  const [step, setStep] = useState(-1), [result, setResult] = useState(null), [savedId, setSavedId] = useState(null);
  const farm = farms.find((f) => f.id === farmId);
  useEffect(() => {
    if (step < 0 || result) return;
    const t = setTimeout(() => {
      if (step < STEPS.length - 1) return setStep(step + 1);
      const s = CASES[kind], w = kind === "healthy" ? Math.max(W, 0.9) : W, score = risk(farm, w);
      const final = kind === "disease" ? "High" : kind === "unsure" ? "Needs expert" : level(score) === "Low" ? "Low" : "Watch";
      setResult({ farmId, farmName: farm.name, crop, image, finding: s.find(crop), confidence: s.confidence, severity: s.severity, quality: s.quality, weather: `${level(score)} (${score})`, final, factors: `${s.why} Weather ${w}, crop stage ${farm.G}, past disease ${farm.I}.${kind === "healthy" ? " This scenario assumes rain and wet nights." : ""}`, action: s.action });
    }, 550);
    return () => clearTimeout(t);
  }, [step, result]);
  const load = async (file) => {
    setError("");
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 1e7) return setError("Choose an image file under 10 MB.");
    const url = URL.createObjectURL(file);
    try { setImage(await shrink(url)); } catch { setError("This image could not be read. Try a JPG or PNG."); }
    URL.revokeObjectURL(url);
  };
  const reset = () => { setStep(-1); setResult(null); setSavedId(null); setImage(""); };
  const saved = cases.find((c) => c.id === savedId);
  const keep = (send) => { if (saved) return send && submitCase(savedId); setSavedId(addCase(result, send)); };
  if (!farm) return <p className="card">Add a farm before scanning. <Link className="btn" to="/farmer/my-farms">Add farm</Link></p>;
  return <>
    <p className="note">Simulated prototype output. No trained model reads your photo; the result comes from the scenario you pick.</p>
    {step < 0 ? <div className="grid">
      <section className="card drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); load(e.dataTransfer.files[0]); }}>
        {image ? <><img src={image} alt="Selected leaf" /><button className="ghost" onClick={() => setImage("")}>Remove image</button></> : <><p>Drag a leaf photo here</p><button className="ghost" onClick={async () => setImage(await shrink(leaf(crop)))}>Use sample leaf</button></>}
        <label className="btn">{image ? "Replace image" : "Browse files"}<input type="file" accept="image/*" hidden onChange={(e) => { load(e.target.files[0]); e.target.value = ""; }} /></label>
        {error && <p className="error" role="alert">{error}</p>}
      </section>
      <section className="card">
        <label>Plot<select value={farmId} onChange={(e) => { const f = farms.find((x) => x.id === +e.target.value); setFarmId(f.id); setCrop(f.crop); }}>{farms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></label>
        <label>Crop type<select value={crop} onChange={(e) => setCrop(e.target.value)}><option>Grape</option><option>Tomato</option></select></label>
        <label>Demo scenario<select value={kind} onChange={(e) => setKind(e.target.value)}>{Object.entries(CASES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></label>
        <button className="btn big" disabled={!image} onClick={() => setStep(0)}>Analyze</button>
      </section>
    </div> : !result ? <section className="card" aria-live="polite">
      <progress max={STEPS.length} value={step + 0.5} />
      <ol className="steps">{STEPS.map((s, i) => <li key={s} className={i < step ? "done" : i === step ? "now" : ""}>{s}</li>)}</ol>
    </section> : <div className="grid">
      <section className="card"><img className="photo" src={result.image} alt="Analyzed leaf" /></section>
      <section className={"card alert " + (result.final === "Needs expert" ? "Watch" : result.final)}>
        <h2>{result.finding}</h2>
        <dl>{[["Confidence", result.confidence + "%"], ["Severity", result.severity], ["Image quality", result.quality], ["Weather risk", result.weather], ["Final risk", result.final]].map(([a, b]) => <div className="row" key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
      </section>
      <section className="card wide"><h3>Contributing factors</h3><p>{result.factors}</p><h3>Next action</h3><p>{result.action}</p>
        <div className="tools">
          <button className="btn" disabled={!!saved} onClick={() => keep(false)}>{saved ? "Report saved" : "Save report"}</button>
          <button className="btn" disabled={saved && saved.status !== "Saved"} onClick={() => keep(true)}>{saved && saved.status !== "Saved" ? "Sent to expert" : "Submit to KVK expert"}</button>
          <Link className="ghost" to="/farmer/crop-advisory" state={result}>View recommendations</Link>
          <Link className="ghost" to="/farmer/crop-history">View scan history</Link>
          <button className="ghost" onClick={reset}>New scan</button>
        </div></section>
    </div>}
    <section className="card gap"><h3>Recent scans</h3><History list={cases.filter((c) => c.image).slice(-3).reverse()} /></section>
  </>;
}
