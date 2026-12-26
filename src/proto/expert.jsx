import { useState } from "react";
import { useStore } from "./store";
import { leaf } from "./ui";

export default function Queue() {
  const { cases, review } = useStore();
  const queue = cases.filter((c) => c.status !== "Saved");
  const [id, setId] = useState(null), [dx, setDx] = useState(""), [notes, setNotes] = useState(""), [error, setError] = useState("");
  const c = queue.find((x) => x.id === id);
  const send = (status, diagnosis) => {
    if (!notes.trim()) return setError("Add a recommendation before submitting.");
    if (status === "Corrected" && !dx) return setError("Choose the corrected diagnosis.");
    review(id, status, { diagnosis, notes: notes.trim() }); setError("");
  };
  if (!queue.length) return <p className="card">No cases have been submitted.</p>;
  return <div className="grid">
    <section className="card">{queue.map((x) => <button className="row pick" aria-pressed={x.id === id} key={x.id} onClick={() => { setId(x.id); setDx(""); setNotes(""); setError(""); }}><span>Case {x.id}: {x.farmName}, {x.finding}</span><b>{x.status}</b></button>)}</section>
    {!c ? <p className="card">Select a case to review.</p> : <section className="card">
      <img className="photo" src={c.image || leaf(c.crop)} alt={c.image ? "Farmer's leaf photo" : "No photo, illustration"} />
      <h3>{c.finding}</h3>
      {c.confidence == null ? <p>Check requested without a photo scan.</p> : <p>Simulated AI: {c.confidence}% confidence. {c.severity}. Image {c.quality}. Weather risk {c.weather}. Final: {c.final}.<br />{c.factors}</p>}
      {c.status !== "Waiting for expert" ? <p><b>{c.status}:</b> {c.expert.diagnosis}. {c.expert.notes}</p> : <>
        <label>Recommendation<textarea value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
        <label>Corrected diagnosis<select value={dx} onChange={(e) => setDx(e.target.value)}><option value="">Choose if correcting</option>{["Healthy leaf", "Black rot", "Powdery mildew", "Downy mildew", "Early blight", "Late blight"].map((d) => <option key={d}>{d}</option>)}</select></label>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="tools">{c.confidence != null && <button className="btn" onClick={() => send("Confirmed", c.finding)}>Confirm diagnosis</button>}<button className="btn" onClick={() => send("Corrected", dx)}>Correct diagnosis</button><button className="ghost" onClick={() => send("Inconclusive", "Inconclusive")}>Mark inconclusive</button></div></>}
    </section>}
  </div>;
}
