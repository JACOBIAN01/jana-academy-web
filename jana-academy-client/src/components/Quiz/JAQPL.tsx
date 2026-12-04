import { useEffect, useState } from "react";
import { api } from "../../utils/api";

type JaqplItem = {
  _id: string;
  year: number;
  champion: string;
  runner_up: string;
};

export default function JAQPL() {
  const [results, setResults] = useState<JaqplItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let ignore = false;
    api<JaqplItem[]>("/results/jaqpl", { auth: false })
      .then((data) => {
        if (!ignore) setResults(data);
      })
      .catch((err) => console.error("Failed to load JAQPL results:", err))
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, []);

  if (loading) {
    return (
      <section className="max-w-7xl mx-auto px-4 py-8 text-center text-gray-500 font-medium">
        Loading JAQPL results...
      </section>
    );
  }

  if (results.length === 0) {
    return null;
  }

  const newestFirst = [...results].sort((a, b) => b.year - a.year);

  return (
    <section className="max-w-7xl mx-auto px-4 py-8">
      {/* Heading */}
      <div className="text-center mb-8">
        <h2 className="text-3xl md:text-4xl font-bold text-rose-800">
          🏆 Jana Academy Quiz Premier League
        </h2>
        <p className="mt-2 text-sm text-gray-500">
          Celebrating our champions through the years
        </p>
      </div>

      <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {newestFirst.map((item) => (
          <li
            key={item._id}
            className="overflow-hidden rounded-xl border border-pink-100 bg-white shadow-sm hover:shadow-md transition"
          >
            {/* Header */}
            <div className="bg-rose-600 py-2.5 px-4 text-center">
              <h3 className="text-xl font-bold text-white">
                🏆 JAQPL {item.year}
              </h3>
            </div>

            {/* Champion */}
            <div className="bg-rose-50 px-5 py-4 border-b border-pink-100">
              <p className="text-xs uppercase tracking-[3px] font-semibold text-rose-700">
                Champion
              </p>
              <p className="mt-2 text-xl font-bold text-gray-900">
                👑 {item.champion}
              </p>
            </div>

            {/* Runner-up */}
            <div className="bg-rose-50/40 px-5 py-4">
              <p className="text-xs uppercase tracking-[3px] font-semibold text-rose-700">
                Runner-Up
              </p>
              <p className="mt-2 text-lg font-semibold text-gray-700">
                🥈 {item.runner_up}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
