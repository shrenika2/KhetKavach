import { useState } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter, Routes, Route, Link, NavLink, useParams, useLocation, Navigate } from "react-router-dom";
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts";
import { Shield, Sprout, Microscope, Map, LayoutDashboard, ScanLine, CloudRain, BookOpen, Bell, History, User, ListChecks, FileSearch, Menu } from "lucide-react";
import "@fontsource/mukta/400.css";
import "@fontsource/mukta/600.css";
import "@fontsource/mukta/800.css";
import { Store, useStore, risk, level, SCENARIOS } from "./store";
import "./proto.css";
import { Badge, Weather, History as CaseList, Lang } from "./ui";
import { WeatherPage, Profile, Advisories } from "./pages4";
import Farms from "./farms";
import Scanner from "./scanner";
import Queue from "./expert";
import OfficerDash from "./officer";
import Radar from "./radar";
import Alerts, { AlertList, Notifications } from "./alerts";

const NAV = {
  farmer: { name: "Farmer", who: "Check your plots and act before disease shows", icon: Sprout, items: [["Dashboard", LayoutDashboard], ["My farms", Map], ["Disease scanner", ScanLine], ["Weather", CloudRain], ["Crop advisory", BookOpen], ["Notifications", Bell], ["Crop history", History], ["Profile", User]] },
  expert: { name: "KVK expert", who: "Review the cases the system is unsure about", icon: Microscope, items: [["Dashboard", LayoutDashboard], ["Verification queue", ListChecks], ["Advisories", BookOpen]] },
  officer: { name: "Agriculture officer", who: "Watch risk across plots and villages", icon: Map, items: [["Dashboard", LayoutDashboard], ["Outbreak radar", Map], ["Alerts", Bell]] },
};
const slug = (s) => s.toLowerCase().replace(/ /g, "-");
function Landing() {
  const { farms, W, scenario } = useStore();
  const s = risk(farms[0] || { G: 1, I: 0.5 }, W);
  return (
    <div className="landing">
      <header><b className="brand"><Shield /> KhetKavach</b><span className="tools"><Lang /><Link className="btn" to="/roles">Open prototype</Link></span></header>
      <section className="hero">
        <div>
          <h1>From reactive farming to predictive farming</h1>
          <p>KhetKavach reads the weather and crop stage to warn of disease before leaves show it, and asks a KVK expert when it is unsure.</p>
          <Link className="btn big" to="/roles">Choose your role</Link>
        </div>
        <div className={"demo " + level(s)}>
          <p>Try it: change the forecast for a grape plot</p>
          <Weather />
          <div className="score">{s}<small>{level(s)} risk</small></div>
          <p>{SCENARIOS[scenario].note}</p>
          <em>Simulated example, not a validated prediction</em>
        </div>
      </section>
      <ol className="flow">
        {[["Forecast", "Weather, growth stage and past disease give a plot risk score."], ["Check the leaf", "A photo is combined with that weather risk."], ["Ask an expert", "Unclear cases go to a KVK scientist."], ["Warn neighbours", "Confirmed cases raise alerts nearby."]].map(([a, b]) => <li key={a}><b>{a}</b><span>{b}</span></li>)}
      </ol>
    </div>
  );
}

function Roles() {
  return (
    <main className="roles">
      <Link to="/" className="brand"><Shield /> KhetKavach</Link>
      <Lang />
      <h1>Who is using KhetKavach?</h1>
      {Object.entries(NAV).map(([k, r]) => <Link key={k} to={`/${k}/dashboard`}><r.icon /><span><b>{r.name}</b>{r.who}</span></Link>)}
    </main>
  );
}

function FarmerDash() {
  const { farms, myCases: cases, W, scenario, sendCase, mine } = useStore();
  const [id, setId] = useState(1);
  const farm = farms.find((f) => f.id === id) || farms[0];
  if (!farm) return <p className="card">No farms yet. <Link className="btn" to="/farmer/my-farms">Add a farm</Link></p>;
  const s = risk(farm, W);
  const days = SCENARIOS[scenario].rain.map((rain, i) => ({ day: i ? "+" + i + " d" : "Today", rain }));
  const trend = days.map((d, i) => ({ day: d.day, risk: risk(farm, Math.min(W, [W * 0.7, W * 0.8, W, W, W, W * 0.6, W * 0.3][i])) }));
  const sent = cases.some((c) => c.farmId === farm.id && c.status === "Waiting for expert");
  return (
    <>
      <div className="bar"><Weather /></div>
      {mine.length > 0 && <div className="bar"><AlertList list={mine.slice(0, 2)} /></div>}
      <div className="plots">
        {farms.map((f) => <button key={f.id} aria-pressed={f.id === farm.id} onClick={() => setId(f.id)}><b>{f.name}</b><span>{f.crop}, {f.area} acres</span><Badge s={risk(f, W)} /></button>)}
      </div>
      <div className="grid">
        <section className={"card wide alert " + level(s)}>
          <h2>{level(s) === "High" ? "Act before the rain" : level(s) === "Watch" ? "Keep a close watch" : "No spray needed now"}</h2>
          <p>{farm.name}: {SCENARIOS[scenario].note} {level(s) === "Low" ? "Check leaves weekly." : "Open the canopy, clear drainage, and ask your KVK about a preventive spray."}</p>
          <p className="why">Weather {W} × crop stage {farm.G} × (0.5 + 0.5 × past disease {farm.I}) × 100 = {s}</p>
          <button className="btn" disabled={sent} onClick={() => sendCase(farm.id)}>{sent ? "Sent to expert" : "Ask a KVK expert"}</button>
        </section>
        <section className="card"><h3>Risk over 7 days</h3>
          <ResponsiveContainer height={190}><AreaChart data={trend}><XAxis dataKey="day" /><YAxis domain={[0, 100]} width={30} /><Tooltip /><ReferenceLine y={60} stroke="#c0392b" strokeDasharray="4 4" /><Area dataKey="risk" stroke="#14603a" fill="#cfe8da" /></AreaChart></ResponsiveContainer></section>
        <section className="card"><h3>Forecast rain (mm)</h3>
          <ResponsiveContainer height={190}><BarChart data={days}><XAxis dataKey="day" /><YAxis width={30} /><Tooltip /><Bar dataKey="rain" fill="#2b6c8f" /></BarChart></ResponsiveContainer></section>
        <section className="card wide"><h3>Recent checks and expert cases</h3>
          <CaseList list={cases.slice(-4).reverse()} /></section>
      </div>
    </>
  );
}

function Overview({ role }) {
  const { farms, cases, W } = useStore();
  const waiting = cases.filter((c) => c.status === "Waiting for expert").length;
  const high = farms.filter((f) => risk(f, W) > 60).length;
  return (
    <div className="grid">
      {role === "officer" && <div className="bar wide"><Weather /></div>}
      <section className="card"><h3>{role === "expert" ? "Cases waiting" : "High-risk plots"}</h3><div className="score">{role === "expert" ? waiting : high}</div></section>
      <section className="card"><h3>{role === "expert" ? "High-risk plots" : "Open expert cases"}</h3><div className="score">{role === "expert" ? high : waiting}</div></section>
      <section className="card wide">
        {role === "expert"
          ? cases.map((c) => <p className="row" key={c.id}><span>Case {c.id}: {c.farmName}, {c.finding}</span><b>{c.status}</b></p>)
          : farms.map((f) => <p className="row" key={f.id}><span>{f.name} ({f.crop})</span><Badge s={risk(f, W)} /></p>)}
      </section>
    </div>
  );
}

function Advice() {
  const { myCases: cases } = useStore();
  const scan = useLocation().state || cases.filter((c) => c.action).at(-1);
  return <><section className="card"><h2>{scan ? scan.finding + " on " + scan.farmName : "General prevention"}</h2><p>{scan ? scan.action : "Keep the canopy open, drain standing water and check leaf undersides weekly."}</p><p>Simulated advice. Confirm with your KVK before using any chemical.</p></section>
    <section className="card gap"><h3>Expert replies</h3><CaseList list={cases.filter((c) => c.expert).reverse()} /></section></>;
}

function Crops() { const { myCases: cases } = useStore(); return <section className="card"><CaseList list={[...cases].reverse()} /></section>; }

const PAGES = { "farmer/my-farms": Farms, "farmer/weather": WeatherPage, "farmer/profile": Profile, "expert/advisories": Advisories, "farmer/disease-scanner": Scanner, "farmer/crop-advisory": Advice, "farmer/crop-history": Crops, "expert/verification-queue": Queue, "farmer/notifications": Notifications, "officer/dashboard": OfficerDash, "officer/outbreak-radar": Radar, "officer/alerts": Alerts };

function App() {
  const { role, page } = useParams();
  const [open, setOpen] = useState(false);
  const { reset, full } = useStore();
  const r = NAV[role];
  const title = r?.items.find(([n]) => slug(n) === page)?.[0];
  if (!title) return <Navigate to="/roles" />;
  const Page = PAGES[role + "/" + page];
  return (
    <div className="app">
      <aside className={open ? "open" : ""}>
        <Link to="/" className="brand"><Shield /> KhetKavach</Link>
        <nav>{r.items.map(([n, I]) => <NavLink key={n} to={`/${role}/${slug(n)}`} onClick={() => setOpen(false)}><I size={18} />{n}</NavLink>)}</nav>
        <Link to="/roles">Switch role</Link>
        <button onClick={reset}>Reset demo data</button>
      </aside>
      <main>
        <header><button className="menu" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}><Menu /></button><h1>{title}</h1><span>{r.name} view, simulated data</span><Lang /></header>
        {full && <p className="error" role="alert">Browser storage is full. New changes will be lost on reload; use Reset demo data.</p>}
        {Page ? <Page /> : page !== "dashboard" ? <section className="card"><h2>{title} comes in the next phase</h2><p>The navigation and shared data are ready for it.</p></section>
          : role === "farmer" ? <FarmerDash /> : <Overview role={role} />}
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")).render(
  <Store><HashRouter><Routes>
    <Route path="/" element={<Landing />} />
    <Route path="/roles" element={<Roles />} />
    <Route path="/:role/:page" element={<App />} />
    <Route path="*" element={<Navigate to="/" />} />
  </Routes></HashRouter></Store>
);
