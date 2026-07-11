import { useState, useEffect } from "react";
import { BarChart3, Globe, Laptop, Compass, Heart, ArrowUpRight, ArrowDownRight, Zap } from "lucide-react";
import { auth } from "../../Auth/auth";

type TimeRange = "24h" | "7d" | "30d";

type AnalyticsData = {
  views: number;
  unique: number;
  bounce: string;
  duration: string;
  pages: { path: string; views: number; unique: number }[];
  referrers: { name: string; count: number; percent: string }[];
  countries: { name: string; count: number; flag: string }[];
  browsers: { name: string; percent: number; count: number }[];
  devices: { name: string; percent: number; count: number }[];
  vitals: { metric: string; name: string; value: string; rating: string; description: string }[];
};

export default function AnalyticsTab() {
  const [timeRange, setTimeRange] = useState<TimeRange>("7d");
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const API_URL = import.meta.env.VITE_API_URL;

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return;
      const token = await currentUser.getIdToken();

      const res = await fetch(`${API_URL}/api/v1/analytics/stats?range=${timeRange}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setData(await res.json());
      }
    } catch (err) {
      console.error("Failed to load real analytics metrics:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeRange, API_URL]);

  if (loading) {
    return (
      <div className="py-12 text-center text-gray-500 font-medium">
        Loading real-time analytics reports...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="py-12 text-center text-gray-500 font-medium">
        No analytics data available.
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in text-left">
      {/* Tab Filter */}
      <div className="flex items-center justify-between border-b border-gray-100 pb-4 select-none">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Vercel Web Analytics</h2>
          <p className="text-xs text-gray-500 mt-1 font-medium">
            Production insights tracking page performance, traffic sources, and Web Vitals.
          </p>
        </div>

        <div className="flex bg-gray-100 rounded-xl p-1">
          {(["24h", "7d", "30d"] as const).map((r) => (
            <button
              key={r}
              onClick={() => setTimeRange(r)}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                timeRange === r
                  ? "bg-white text-rose-600 shadow-sm"
                  : "text-gray-500 hover:text-gray-900"
              }`}
            >
              {r === "24h" ? "24 Hours" : r === "7d" ? "7 Days" : "30 Days"}
            </button>
          ))}
        </div>
      </div>

      {/* Grid Cards (Page Views, Visitors, Bounce, Time) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Page Views */}
        <div className="bg-white border border-rose-100 rounded-3xl p-5 shadow-xs flex flex-col justify-between h-36">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-400 font-bold uppercase tracking-wider">Page Views</span>
            <span className="bg-rose-50 text-rose-600 p-2 rounded-xl">
              <BarChart3 className="w-4.5 h-4.5" />
            </span>
          </div>
          <div>
            <h3 className="text-2xl font-black text-gray-900 mt-2">{data.views.toLocaleString()}</h3>
            <p className="text-xs text-emerald-600 flex items-center font-semibold mt-1">
              <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" />
              Live traffic matching range
            </p>
          </div>
        </div>

        {/* Unique Visitors */}
        <div className="bg-white border border-rose-100 rounded-3xl p-5 shadow-xs flex flex-col justify-between h-36">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-400 font-bold uppercase tracking-wider">Unique Visitors</span>
            <span className="bg-pink-50 text-pink-600 p-2 rounded-xl">
              <Globe className="w-4.5 h-4.5" />
            </span>
          </div>
          <div>
            <h3 className="text-2xl font-black text-gray-900 mt-2">{data.unique.toLocaleString()}</h3>
            <p className="text-xs text-emerald-600 flex items-center font-semibold mt-1">
              <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" />
              Unique browser sessions
            </p>
          </div>
        </div>

        {/* Bounce Rate */}
        <div className="bg-white border border-rose-100 rounded-3xl p-5 shadow-xs flex flex-col justify-between h-36">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-400 font-bold uppercase tracking-wider">Bounce Rate</span>
            <span className="bg-purple-50 text-purple-600 p-2 rounded-xl">
              <Compass className="w-4.5 h-4.5" />
            </span>
          </div>
          <div>
            <h3 className="text-2xl font-black text-gray-900 mt-2">{data.bounce}</h3>
            <p className="text-xs text-emerald-600 flex items-center font-semibold mt-1">
              <ArrowDownRight className="w-3.5 h-3.5 mr-0.5" />
              Single-page visits ratio
            </p>
          </div>
        </div>

        {/* Avg Session Duration */}
        <div className="bg-white border border-rose-100 rounded-3xl p-5 shadow-xs flex flex-col justify-between h-36">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-400 font-bold uppercase tracking-wider">Session Duration</span>
            <span className="bg-amber-50 text-amber-600 p-2 rounded-xl">
              <Laptop className="w-4.5 h-4.5" />
            </span>
          </div>
          <div>
            <h3 className="text-2xl font-black text-gray-900 mt-2">{data.duration}</h3>
            <p className="text-xs text-emerald-600 flex items-center font-semibold mt-1">
              <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" />
              Time elapsed on pages
            </p>
          </div>
        </div>
      </div>

      {/* Pages, Referrers, and Countries row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top Pages */}
        <div className="bg-white border border-rose-100 rounded-3xl p-6 shadow-xs space-y-4">
          <h4 className="font-bold text-gray-900 border-b border-gray-50 pb-2">Top Visited Paths</h4>
          <div className="space-y-3">
            {data.pages.map((p, idx) => (
              <div key={idx} className="flex justify-between items-center text-sm">
                <span className="font-mono text-gray-600 truncate max-w-[160px]">{p.path}</span>
                <div className="flex items-center gap-4 text-xs font-semibold text-gray-400">
                  <span className="text-gray-800">{p.views} views</span>
                  <span>{p.unique} unique</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Referrers */}
        <div className="bg-white border border-rose-100 rounded-3xl p-6 shadow-xs space-y-4">
          <h4 className="font-bold text-gray-900 border-b border-gray-50 pb-2">Top Traffic Referrers</h4>
          <div className="space-y-3">
            {data.referrers.map((r, idx) => (
              <div key={idx} className="space-y-1">
                <div className="flex justify-between items-center text-sm">
                  <span className="font-bold text-gray-700">{r.name}</span>
                  <span className="text-xs font-semibold text-gray-500">{r.count} ({r.percent})</span>
                </div>
                <div className="w-full bg-gray-50 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-rose-500 h-full"
                    style={{ width: r.percent }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Locations */}
        <div className="bg-white border border-rose-100 rounded-3xl p-6 shadow-xs space-y-4">
          <h4 className="font-bold text-gray-900 border-b border-gray-50 pb-2">Visitors Locations</h4>
          <div className="space-y-3">
            {data.countries.map((c, idx) => (
              <div key={idx} className="flex justify-between items-center text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-lg">{c.flag}</span>
                  <span className="font-bold text-gray-700">{c.name}</span>
                </div>
                <span className="text-xs font-bold text-gray-500">{c.count} sessions</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Devices, Browsers and Performance row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Browsers & Devices */}
        <div className="bg-white border border-rose-100 rounded-3xl p-6 shadow-xs space-y-5 lg:col-span-1">
          <div>
            <h4 className="font-bold text-gray-900 border-b border-gray-50 pb-2 flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-rose-500" />
              Browsers Breakdown
            </h4>
            <div className="space-y-2.5 mt-3">
              {data.browsers.map((b, idx) => (
                <div key={idx} className="flex justify-between items-center text-xs">
                  <span className="font-semibold text-gray-600">{b.name}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-20 bg-gray-50 h-1 rounded-full overflow-hidden">
                      <div className="bg-rose-400 h-full" style={{ width: `${b.percent}%` }} />
                    </div>
                    <span className="font-bold text-gray-700 w-8 text-right">{b.percent}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h4 className="font-bold text-gray-900 border-b border-gray-50 pb-2 flex items-center gap-1.5">
              <Laptop className="w-4 h-4 text-rose-500" />
              Devices Type
            </h4>
            <div className="space-y-2.5 mt-3">
              {data.devices.map((d, idx) => (
                <div key={idx} className="flex justify-between items-center text-xs">
                  <span className="font-semibold text-gray-600">{d.name}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-20 bg-gray-50 h-1 rounded-full overflow-hidden">
                      <div className="bg-rose-400 h-full" style={{ width: `${d.percent}%` }} />
                    </div>
                    <span className="font-bold text-gray-700 w-8 text-right">{d.percent}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Web Vitals Core Performance Card */}
        <div className="bg-white border border-rose-100 rounded-3xl p-6 md:p-8 shadow-xs lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between border-b border-gray-50 pb-3">
            <h4 className="font-bold text-gray-900 flex items-center gap-2">
              <Zap className="w-5 h-5 text-amber-500" />
              Core Web Vitals Performance
            </h4>
            <span className="text-[10px] uppercase font-bold tracking-[2px] bg-emerald-50 text-emerald-700 border border-emerald-100 px-3 py-1 rounded-full">
              Passed
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.vitals.map((vital, idx) => (
              <div
                key={idx}
                className="border border-rose-50 rounded-2xl p-4 flex flex-col justify-between hover:bg-rose-50/10 transition"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h5 className="font-extrabold text-rose-600 text-sm">{vital.metric}</h5>
                    <p className="text-[10px] text-gray-400 font-bold mt-0.5">{vital.name}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-black text-gray-900">{vital.value}</span>
                    <span className="block text-[9px] font-bold text-emerald-600 mt-0.5 flex items-center justify-end">
                      <Heart className="w-2.5 h-2.5 mr-0.5 fill-emerald-600" />
                      {vital.rating}
                    </span>
                  </div>
                </div>
                <p className="text-[10px] text-gray-500 leading-relaxed mt-3 border-t border-gray-50/50 pt-2 font-medium">
                  {vital.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
