import { useState, useEffect } from "react";
import { BarChart3, Globe, Laptop, Compass, Clock, Zap } from "lucide-react";
import { api } from "../../utils/api";

type TimeRange = "24h" | "7d" | "30d";

type Share = { name: string; count: number; percent: number };

type Vital = {
  metric: string;
  name: string;
  description: string;
  core: boolean;
  samples: number;
  value: string | null;
  rating: "Good" | "Needs Improvement" | "Poor" | null;
};

type AnalyticsData = {
  views: number;
  unique: number;
  sessions: number;
  bounceRate: number | null;
  avgSessionDuration: string | null;
  pages: { path: string; views: number; unique: number }[];
  referrers: Share[];
  timeZones: Share[];
  browsers: Share[];
  devices: Share[];
  vitals: Vital[];
  vitalsAssessment: "passed" | "failed" | "no-data";
};

const RATING_STYLES: Record<NonNullable<Vital["rating"]>, string> = {
  Good: "text-emerald-600",
  "Needs Improvement": "text-amber-600",
  Poor: "text-rose-600",
};

const ASSESSMENT = {
  passed: { label: "Passed", className: "bg-emerald-50 text-emerald-700 border-emerald-100" },
  failed: { label: "Needs work", className: "bg-amber-50 text-amber-700 border-amber-100" },
  "no-data": { label: "Not enough data", className: "bg-gray-50 text-gray-500 border-gray-100" },
} as const;

function NoData() {
  return <p className="text-sm text-gray-400 font-medium">No data for this period yet.</p>;
}

function StatCard({
  label,
  value,
  note,
  icon,
}: {
  label: string;
  value: string;
  note: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="bg-white border border-rose-100 rounded-3xl p-5 shadow-xs flex flex-col justify-between h-36">
      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-400 font-bold uppercase tracking-wider">{label}</span>
        {icon}
      </div>
      <div>
        <h3 className="text-2xl font-black text-gray-900 mt-2">{value}</h3>
        <p className="text-xs text-gray-500 font-semibold mt-1">{note}</p>
      </div>
    </div>
  );
}

function ShareBars({ rows }: { rows: Share[] }) {
  if (rows.length === 0) return <NoData />;
  return (
    <div className="space-y-2.5 mt-3">
      {rows.map((row) => (
        <div key={row.name} className="flex justify-between items-center text-xs">
          <span className="font-semibold text-gray-600 truncate max-w-[140px]">{row.name}</span>
          <div className="flex items-center gap-2">
            <div className="w-20 bg-gray-50 h-1 rounded-full overflow-hidden">
              <div className="bg-rose-400 h-full" style={{ width: `${row.percent}%` }} />
            </div>
            <span className="font-bold text-gray-700 w-10 text-right">{row.percent}%</span>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function AnalyticsTab() {
  const [timeRange, setTimeRange] = useState<TimeRange>("7d");
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let ignore = false;
    api<AnalyticsData>(`/analytics/stats?range=${timeRange}`)
      .then((result) => {
        if (ignore) return;
        setData(result);
        setLoadState("ready");
      })
      .catch((err) => {
        if (ignore) return;
        console.error("Failed to load analytics:", err);
        setLoadState("error");
      });
    return () => {
      ignore = true;
    };
  }, [timeRange, reloadKey]);

  const changeRange = (range: TimeRange) => {
    if (range === timeRange) return;
    setLoadState("loading");
    setTimeRange(range);
  };

  const retry = () => {
    setLoadState("loading");
    setReloadKey((key) => key + 1);
  };

  const header = (
    <div className="flex items-center justify-between border-b border-gray-100 pb-4 select-none">
      <div>
        <h2 className="text-xl font-bold text-gray-900">Site Analytics</h2>
        <p className="text-xs text-gray-500 mt-1 font-medium">
          Page views, traffic sources and real-user Web Vitals recorded by this site.
        </p>
      </div>

      <div className="flex bg-gray-100 rounded-xl p-1">
        {(["24h", "7d", "30d"] as const).map((r) => (
          <button
            key={r}
            onClick={() => changeRange(r)}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              timeRange === r ? "bg-white text-rose-600 shadow-sm" : "text-gray-500 hover:text-gray-900"
            }`}
          >
            {r === "24h" ? "24 Hours" : r === "7d" ? "7 Days" : "30 Days"}
          </button>
        ))}
      </div>
    </div>
  );

  if (loadState === "loading" || (loadState === "ready" && !data)) {
    return (
      <div className="space-y-8 text-left">
        {header}
        <div className="py-12 text-center text-gray-500 font-medium animate-pulse">
          Loading analytics...
        </div>
      </div>
    );
  }

  if (loadState === "error" || !data) {
    return (
      <div className="space-y-8 text-left">
        {header}
        <div className="py-12 text-center text-gray-500 font-medium">
          We couldn't load the analytics.{" "}
          <button
            type="button"
            onClick={retry}
            className="font-semibold text-rose-600 hover:underline cursor-pointer"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  const assessment = ASSESSMENT[data.vitalsAssessment];

  return (
    <div className="space-y-8 animate-fade-in text-left">
      {header}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Page Views"
          value={data.views.toLocaleString()}
          note={`Across ${data.sessions.toLocaleString()} visits`}
          icon={
            <span className="bg-rose-50 text-rose-600 p-2 rounded-xl">
              <BarChart3 className="w-4.5 h-4.5" />
            </span>
          }
        />
        <StatCard
          label="Unique Visitors"
          value={data.unique.toLocaleString()}
          note="Distinct browsers"
          icon={
            <span className="bg-pink-50 text-pink-600 p-2 rounded-xl">
              <Globe className="w-4.5 h-4.5" />
            </span>
          }
        />
        <StatCard
          label="Bounce Rate"
          value={data.bounceRate === null ? "No data" : `${data.bounceRate}%`}
          note="Visits that saw only one page"
          icon={
            <span className="bg-purple-50 text-purple-600 p-2 rounded-xl">
              <Compass className="w-4.5 h-4.5" />
            </span>
          }
        />
        <StatCard
          label="Avg. Visit Length"
          value={data.avgSessionDuration ?? "No data"}
          note="First to last page view; a visit ends after 30 min idle"
          icon={
            <span className="bg-amber-50 text-amber-600 p-2 rounded-xl">
              <Clock className="w-4.5 h-4.5" />
            </span>
          }
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-rose-100 rounded-3xl p-6 shadow-xs space-y-4">
          <h4 className="font-bold text-gray-900 border-b border-gray-50 pb-2">Top Visited Paths</h4>
          {data.pages.length === 0 ? (
            <NoData />
          ) : (
            <div className="space-y-3">
              {data.pages.map((p) => (
                <div key={p.path} className="flex justify-between items-center text-sm">
                  <span className="font-mono text-gray-600 truncate max-w-[160px]">{p.path}</span>
                  <div className="flex items-center gap-4 text-xs font-semibold text-gray-400">
                    <span className="text-gray-800">{p.views} views</span>
                    <span>{p.unique} unique</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-rose-100 rounded-3xl p-6 shadow-xs space-y-4">
          <h4 className="font-bold text-gray-900 border-b border-gray-50 pb-2">Top Traffic Referrers</h4>
          {data.referrers.length === 0 ? (
            <NoData />
          ) : (
            <div className="space-y-3">
              {data.referrers.map((r) => (
                <div key={r.name} className="space-y-1">
                  <div className="flex justify-between items-center text-sm gap-3">
                    <span className="font-bold text-gray-700 truncate">{r.name}</span>
                    <span className="text-xs font-semibold text-gray-500 shrink-0">
                      {r.count} ({r.percent}%)
                    </span>
                  </div>
                  <div className="w-full bg-gray-50 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-rose-500 h-full" style={{ width: `${r.percent}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-rose-100 rounded-3xl p-6 shadow-xs space-y-4">
          <h4 className="font-bold text-gray-900 border-b border-gray-50 pb-2">Visitor Time Zones</h4>
          {data.timeZones.length === 0 ? (
            <NoData />
          ) : (
            <div className="space-y-3">
              {data.timeZones.map((zone) => (
                <div key={zone.name} className="flex justify-between items-center text-sm gap-3">
                  <span className="font-bold text-gray-700 truncate">{zone.name.replace(/_/g, " ")}</span>
                  <span className="text-xs font-bold text-gray-500 shrink-0">{zone.count} views</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-rose-100 rounded-3xl p-6 shadow-xs space-y-5 lg:col-span-1">
          <div>
            <h4 className="font-bold text-gray-900 border-b border-gray-50 pb-2 flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-rose-500" />
              Browsers Breakdown
            </h4>
            <ShareBars rows={data.browsers} />
          </div>

          <div>
            <h4 className="font-bold text-gray-900 border-b border-gray-50 pb-2 flex items-center gap-1.5">
              <Laptop className="w-4 h-4 text-rose-500" />
              Devices Type
            </h4>
            <ShareBars rows={data.devices} />
          </div>
        </div>

        <div className="bg-white border border-rose-100 rounded-3xl p-6 md:p-8 shadow-xs lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between border-b border-gray-50 pb-3">
            <h4 className="font-bold text-gray-900 flex items-center gap-2">
              <Zap className="w-5 h-5 text-amber-500" />
              Core Web Vitals (75th percentile)
            </h4>
            <span
              className={`text-[10px] uppercase font-bold tracking-[2px] border px-3 py-1 rounded-full ${assessment.className}`}
            >
              {assessment.label}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.vitals.map((vital) => (
              <div
                key={vital.metric}
                className="border border-rose-50 rounded-2xl p-4 flex flex-col justify-between hover:bg-rose-50/10 transition"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h5 className="font-extrabold text-rose-600 text-sm">
                      {vital.metric}
                      {vital.core && (
                        <span className="ml-1.5 text-[9px] font-bold text-gray-400 uppercase">Core</span>
                      )}
                    </h5>
                    <p className="text-[10px] text-gray-400 font-bold mt-0.5">{vital.name}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-black text-gray-900">{vital.value ?? "No data"}</span>
                    {vital.rating && (
                      <span className={`block text-[9px] font-bold mt-0.5 ${RATING_STYLES[vital.rating]}`}>
                        {vital.rating}
                      </span>
                    )}
                  </div>
                </div>
                <p className="text-[10px] text-gray-500 leading-relaxed mt-3 border-t border-gray-50/50 pt-2 font-medium">
                  {vital.description}
                  {vital.samples > 0 && ` · ${vital.samples.toLocaleString()} reports`}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
