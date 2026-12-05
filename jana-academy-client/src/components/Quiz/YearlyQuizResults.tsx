import { useEffect, useState } from "react";
import { api } from "../../utils/api";
import PlaceMedal from "../UI/PlaceMedal";
import Kantha from "../UI/Kantha";
import ChampionSeal from "../UI/ChampionSeal";
import AlponaLoader from "../UI/AlponaLoader";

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
      <section className="max-w-7xl mx-auto px-4 py-8">
        <AlponaLoader label="Loading yearly results…" className="py-4" />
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
      <div className="mb-6">
        <h2 className="text-3xl md:text-4xl text-stone-900">
          Yearly Quiz Session Final Results
        </h2>
        <Kantha className="mt-2 w-20" />
        <p className="mt-2 text-sm text-stone-600">
          Honouring the top performers from each annual quiz session.
        </p>
      </div>

      <ul className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {newestFirst.map((item, i) => (
          <li
            key={item._id}
            className="overflow-hidden rounded-md border border-stone-200 border-t-4 border-t-laal-600 bg-white"
          >
            {/* Year Header */}
            <h3 className="px-4 pt-3 pb-2 text-2xl text-stone-900">{item.year}</h3>

            {/* 1st */}
            <div className="flex items-center justify-between gap-3 bg-zari-50 px-4 py-3 border-y border-zari-200">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-sm font-semibold text-zari-800">
                  <PlaceMedal place={1} />
                  1st Place
                </p>
                <p className="mt-1 text-base font-bold text-stone-900 break-words">
                  {item.first}
                </p>
              </div>
              <ChampionSeal label="প্রথম" year={item.year} delay={(i % 4) * 0.08} className="h-16 w-16" />
            </div>

            {/* 2nd */}
            <div className="px-4 py-3 border-b border-stone-200">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-stone-600">
                <PlaceMedal place={2} />
                2nd Place
              </p>
              <p className="mt-1 text-base font-semibold text-stone-800">
                {item.second}
              </p>
            </div>

            {/* 3rd */}
            <div className="px-4 py-3">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-stone-600">
                <PlaceMedal place={3} />
                3rd Place
              </p>
              <p className="mt-1 text-base font-semibold text-stone-800">
                {item.third}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
