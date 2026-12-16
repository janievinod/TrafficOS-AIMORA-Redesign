import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Activity, PauseCircle, Sparkles } from "lucide-react";
import { useTraffic } from "../TrafficContext";

const CHARTS = [
  { title: "Average wait time", unit: "seconds", independent: "independentWait", coordinated: "coordinatedWait" },
  { title: "Network throughput", unit: "vehicles / min", independent: "independentThroughput", coordinated: "coordinatedThroughput" },
  { title: "Maximum queue length", unit: "vehicles", independent: "independentQueue", coordinated: "coordinatedQueue" },
  { title: "Spillback events", unit: "events", independent: "independentSpillbacks", coordinated: "coordinatedSpillbacks" },
  { title: "Vehicle travel time", unit: "seconds", independent: "independentTravel", coordinated: "coordinatedTravel" },
  { title: "Signal context switches", unit: "switches / tick", independent: "independentContextSwitches", coordinated: "coordinatedContextSwitches" },
] as const;

export default function TrafficAnalytics(): React.JSX.Element {
  const { history, running } = useTraffic();
  const latest = history[history.length - 1];
  const waitDelta = latest.coordinatedWait - latest.independentWait;
  const throughputDelta = latest.coordinatedThroughput - latest.independentThroughput;
  const summary =
    latest.time === 0
      ? "Start the shared kernel to generate a live comparison from the seeded traffic scenario."
      : `At T+${latest.time.toFixed(1)}s, coordinated average wait is ${Math.abs(waitDelta).toFixed(1)}s ${waitDelta < 0 ? "lower" : waitDelta > 0 ? "higher" : "equal"} and throughput is ${Math.abs(throughputDelta).toFixed(1)} vehicles/min ${throughputDelta > 0 ? "higher" : throughputDelta < 0 ? "lower" : "equal"} than independent control. This is the latest sample from the same seeded scenario, not a general performance claim.`;

  return (
    <div className="analytics-page">
      <div className="page-heading"><div><p className="eyebrow">PERFORMANCE INSIGHTS · SHARED KERNEL TELEMETRY</p><h1>Analytics suite</h1><p>Metrics are computed from vehicle arrivals, movement, service, and queue events in the live simulator.</p></div><span className={`analytics-state ${running ? "live" : ""}`}>{running ? <Activity size={14} /> : <PauseCircle size={14} />}{running ? "LIVE TELEMETRY" : "FROZEN · KERNEL PAUSED"}</span></div>
      <div className="analytics-kpis">
        <div className="metric-card"><span>Simulation clock</span><strong>{latest.time.toFixed(1)}<small> sec</small></strong><em>{history.length} recorded samples · 0.5s per tick</em></div>
        <div className="metric-card"><span>Maximum queue · independent / coordinated</span><strong>{latest.independentQueue}<small> / {latest.coordinatedQueue} vehicles</small></strong><em>Latest simulation sample</em></div>
        <div className="metric-card"><span>Spillbacks · independent / coordinated</span><strong>{latest.independentSpillbacks}<small> / {latest.coordinatedSpillbacks} events</small></strong><em>Cumulative scenario events</em></div>
      </div>
      <div className="analytics-charts">{CHARTS.map((chart) => (
        <section className="panel analytics-chart" key={chart.title}>
          <div className="panel-heading"><div><p className="eyebrow">{chart.unit.toUpperCase()}</p><h2>{chart.title}</h2></div><span className="chart-window">{history.length} samples · paired seeded run</span></div>
          <div className="analytics-chart-canvas"><ResponsiveContainer width="100%" height="100%">
            <LineChart data={history} margin={{ top: 12, right: 16, bottom: 2, left: -18 }}>
              <CartesianGrid stroke="#253044" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="time" tickFormatter={(time) => `${time}s`} stroke="#667085" tick={{ fontSize: 9 }} />
              <YAxis stroke="#667085" tick={{ fontSize: 9 }} />
              <Tooltip contentStyle={{ background: "#0d1520", border: "1px solid #2b3648", borderRadius: 8, color: "#e5e7eb", fontSize: 10 }} />
              <Legend wrapperStyle={{ fontSize: 10, color: "#a8b0c0" }} />
              <Line type="monotone" dataKey={chart.coordinated} name="Coordinated" stroke="#06b6d4" strokeWidth={2.3} dot={false} isAnimationActive={false} />
              <Line type="monotone" dataKey={chart.independent} name="Independent" stroke="#f59e0b" strokeWidth={2} dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer></div>
        </section>
      ))}</div>
      <section className="panel analytics-summary"><span className="summary-icon"><Sparkles size={18} /></span><div><p className="eyebrow">LATEST-SAMPLE COMPARISON · RULE-BASED</p><p>{summary}</p></div></section>
      <div className="sim-disclaimer">SIMULATION MODEL — SYNTHETIC TRAFFIC DATA FOR ALGORITHMIC BENCHMARKING</div>
    </div>
  );
}
