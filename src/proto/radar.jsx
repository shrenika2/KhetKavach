import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MapContainer, TileLayer, CircleMarker, Circle, Tooltip, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { useStore, level } from "./store";
import { PLACES, isConfirmed, disease, score, neighbours, advice } from "./region";
import { useFiltered } from "./officer";
import { Badge, History } from "./ui";

const tone = { High: "#c0392b", Watch: "#d99114", Low: "#14805a" };
function Fly({ to }) { const map = useMap(); useEffect(() => { if (to) map.setView([to.lat, to.lon], 12); }, [to?.id]); return null; }

export default function Radar() {
  const { farms, bar, W } = useFiltered();
  const { allFarms, cases } = useStore();
  const [sel, setSel] = useState(null), [src, setSrc] = useState(""), [tiles, setTiles] = useState(location.protocol.startsWith("http"));
  const confirmed = cases.filter((c) => isConfirmed(c) && allFarms.some((f) => f.id === c.farmId));
  const source = confirmed.find((c) => c.id === +src);
  const origin = source && allFarms.find((f) => f.id === source.farmId);
  const near = origin ? neighbours(origin, allFarms, W) : [];
  const farm = allFarms.find((f) => f.id === sel);
  const s = (f) => near.find((n) => n.id === f.id)?.s ?? score(f, W);
  const districts = [...new Set(Object.values(PLACES).map((p) => p[2]))];
  return <>{bar}
    <div className="tools bar"><select aria-label="Select a confirmed demo case" value={src} onChange={(e) => { setSrc(e.target.value); const c = confirmed.find((x) => x.id === +e.target.value); setSel(c?.farmId ?? null); }}><option value="">Select a confirmed demo case</option>{confirmed.map((c) => <option key={c.id} value={c.id}>Case {c.id}: {disease(c)}, {c.farmName}</option>)}</select>
      <label className="check"><input type="checkbox" checked={tiles} onChange={(e) => setTiles(e.target.checked)} />Street map (internet)</label></div>
    <div className="radar">
      <MapContainer center={[18.3, 74.3]} zoom={7} className="map">
        {tiles && <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="© OpenStreetMap contributors" />}
        <Fly to={farm} />
        {districts.map((d) => { const p = Object.values(PLACES).find((x) => x[2] === d); return <Circle key={d} center={[p[0], p[1]]} radius={22000} pathOptions={{ color: "#0f3d2a", weight: 1, fillOpacity: 0.05 }} interactive={false}><Tooltip permanent direction="bottom">{d}</Tooltip></Circle>; })}
        {farm && Object.entries(PLACES).map(([n, p]) => <CircleMarker key={n} center={[p[0] - 0.007, p[1]]} radius={0} interactive={false}><Tooltip permanent direction="bottom">{n}</Tooltip></CircleMarker>)}
        {origin && <Circle center={[origin.lat, origin.lon]} radius={15000} pathOptions={{ color: "#c0392b", dashArray: "6 6", fillOpacity: 0.08 }} interactive={false} />}
        {farms.map((f) => { const ok = confirmed.some((c) => c.farmId === f.id), hot = near.some((n) => n.id === f.id); return <CircleMarker key={f.id + (ok ? "c" : "") + (hot ? "n" : "")} className={"m-" + f.id} center={[f.lat, f.lon]} radius={ok ? 12 : hot ? 10 : 8} pathOptions={{ color: ok ? "#000" : hot ? "#2b6c8f" : "#fff", weight: ok || hot ? 4 : 2, fillColor: tone[level(s(f))], fillOpacity: 1 }} eventHandlers={{ click: () => setSel(f.id) }}><Tooltip>{f.name}, {f.village}</Tooltip></CircleMarker>; })}
      </MapContainer>
      <aside className="card panel" aria-live="polite">{farm ? <><h2>{farm.name}</h2><p>{farm.farmer || "Rameshrao"}, {farm.village}, {farm.district}<br />{farm.crop}, {farm.area} acres</p><Badge s={s(farm)} /><p>{advice(s(farm))}</p><h3>Disease and verification</h3><History list={cases.filter((c) => c.farmId === farm.id && c.status !== "Saved")} /></> : <p>Click a marker or a location below to see its details.</p>}</aside>
    </div>
    <p className="note">Red high, amber watch, green low. Black ring: expert-confirmed. Blue ring: neighbour. All locations and scores are simulated, not real outbreak reports.</p>
    <div className="chips">{farms.map((f) => <button key={f.id} className="ghost" onClick={() => setSel(f.id)}>{f.name}</button>)}{!farms.length && <p>No locations match these filters.</p>}</div>
    {origin && <section className="card gap scroll"><h2>Neighbours within 15 km of case {source.id}</h2>
      <table><thead><tr><th>Farm</th><th>Distance</th><th>Crop</th><th>Weather (0–1)</th><th>Illustrative risk</th><th>Advice</th></tr></thead><tbody>{near.map((n) => <tr key={n.id}><td>{n.name}</td><td>{n.d.toFixed(1)} km</td><td>{n.crop}{!n.host && " (not a host)"}</td><td>{n.w}</td><td><Badge s={n.s} /></td><td>{advice(n.s)}</td></tr>)}</tbody></table>
      <Link className="btn" to="/officer/alerts" state={{ crop: origin.crop, disease: disease(source), severity: near.some((n) => n.s > 60) ? "High" : "Watch", farmIds: [origin.id, ...near.filter((n) => n.s >= 30).map((n) => n.id)] }}>Create targeted alert</Link></section>}
  </>;
}
