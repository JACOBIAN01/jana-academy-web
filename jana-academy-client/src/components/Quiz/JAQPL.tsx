import { useEffect, useState } from "react";
import { api } from "../../utils/api";
import { Crown, Trophy } from "lucide-react";
import PlaceMedal from "../UI/PlaceMedal";
import Kantha from "../UI/Kantha";
import ChampionSeal from "../UI/ChampionSeal";
import AlponaLoader from "../UI/AlponaLoader";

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
      <section className="max-w-7xl mx-auto px-4 py-8">
        <AlponaLoader label="Loading JAQPL results…" className="py-4" />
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
        <Kantha className="mt-2 w-20" />
        <p className="mt-2 text-sm text-stone-600">
          Celebrating our champions through the years
        </p>
      </div>

      <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {newestFirst.map((item, i) => (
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
            <div className="flex items-center justify-between gap-3 bg-zari-50 px-5 py-3 border-y border-zari-200">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-zari-800">
                  Champion
                </p>
                <p className="mt-1 flex items-center gap-2 text-xl font-bold text-stone-900">
                  <Crown aria-hidden="true" className="h-5 w-5 shrink-0 text-zari-500" />
                  {/* Long names wrap here instead of running under the seal. */}
                  <span className="min-w-0 break-words">{item.champion}</span>
                </p>
              </div>
              <ChampionSeal label="চ্যাম্পিয়ন" year={item.year} delay={(i % 3) * 0.08} />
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
