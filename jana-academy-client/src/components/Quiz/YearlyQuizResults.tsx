import { useEffect, useState } from "react";
import { api } from "../../utils/api";

type ResultItem = {
  _id: string;
  year: number;
  first: string;
  second: string;
  third: string;
};

export default function YearlyQuizResults() {
  const [results, setResults] = useState<ResultItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let ignore = false;
    api<ResultItem[]>("/results/yearly", { auth: false })
      .then((data) => {
        if (!ignore) setResults(data);
      })
      .catch((err) => console.error("Failed to load yearly results:", err))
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
        Loading yearly results...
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
        <p className="text-3xl md:text-4xl font-bold text-rose-800">
          🏆 Jana Academy
        </p>
        <h2 className="mt-2 text-xl md:text-2xl font-semibold text-gray-700">
          Yearly Quiz Session Final Results
        </h2>
        <p className="mt-2 text-sm text-gray-500">
          Honouring the top performers from each annual quiz session.
        </p>
      </div>

      <ul className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {newestFirst.map((item) => (
          <li
            key={item._id}
            className="overflow-hidden rounded-xl border border-pink-100 bg-white shadow-sm hover:shadow-md transition"
          >
            {/* Year Header */}
            <div className="bg-rose-600 py-2.5 text-center">
              <h3 className="text-xl font-bold text-white">📅 {item.year}</h3>
            </div>

            {/* 1st */}
            <div className="bg-amber-50 px-4 py-3 border-b border-amber-100">
              <p className="text-xs uppercase tracking-[3px] font-semibold text-amber-700">
                🥇 1st Place
              </p>
              <p className="mt-1 text-base font-bold text-gray-900">
                {item.first}
              </p>
            </div>

            {/* 2nd */}
            <div className="bg-gray-50 px-4 py-3 border-b border-gray-100">
              <p className="text-xs uppercase tracking-[3px] font-semibold text-gray-500">
                🥈 2nd Place
              </p>
              <p className="mt-1 text-base font-semibold text-gray-800">
                {item.second}
              </p>
            </div>

            {/* 3rd */}
            <div className="bg-rose-50 px-4 py-3">
              <p className="text-xs uppercase tracking-[3px] font-semibold text-rose-700">
                🥉 3rd Place
              </p>
              <p className="mt-1 text-base font-semibold text-gray-800">
                {item.third}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
