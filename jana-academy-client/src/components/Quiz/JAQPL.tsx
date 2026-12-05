import { useEffect, useState } from "react";
import { api } from "../../utils/api";
import { Crown, Trophy } from "lucide-react";
import PlaceMedal from "../UI/PlaceMedal";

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
      <section className="max-w-7xl mx-auto px-4 py-8 text-center text-stone-500 font-medium">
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
      <div className="mb-6">
        <h2 className="flex items-center gap-3 text-3xl md:text-4xl text-stone-900">
          <Trophy aria-hidden="true" className="h-8 w-8 shrink-0 text-zari-500" />
          Jana Academy Quiz Premier League
        </h2>
        <p className="mt-1 text-sm text-stone-600">
          Celebrating our champions through the years
        </p>
      </div>

      <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {newestFirst.map((item) => (
          <li
            key={item._id}
            className="overflow-hidden rounded-md border border-stone-200 border-t-4 border-t-laal-600 bg-white"
          >
            {/* Header */}
            <h3 className="flex items-center gap-2 px-5 pt-4 pb-3 text-2xl text-stone-900">
              <Trophy aria-hidden="true" className="h-5 w-5 shrink-0 text-zari-500" />
              JAQPL {item.year}
            </h3>

            {/* Champion */}
            <div className="bg-zari-50 px-5 py-3 border-y border-zari-200">
              <p className="text-sm font-semibold text-zari-800">
                Champion
              </p>
              <p className="mt-1 flex items-center gap-2 text-xl font-bold text-stone-900">
                <Crown aria-hidden="true" className="h-5 w-5 shrink-0 text-zari-500" />
                {item.champion}
              </p>
            </div>

            {/* Runner-up */}
            <div className="px-5 py-3">
              <p className="text-sm font-semibold text-stone-600">
                Runner-up
              </p>
              <p className="mt-1 flex items-center gap-2 text-lg font-semibold text-stone-800">
                <PlaceMedal place={2} className="h-5 w-5" />
                {item.runner_up}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
