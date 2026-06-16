
export default function JAQPL() {
  const jaqpl_result = [
    {
      year: 2022,
      champion: "Nandakumar Info Maniac",
      runner_up: "The Musketeers",
    },
    {
      year: 2023,
      champion: "Satan's Hideout",
      runner_up: "Satan's Hideout",
    },
    {
      year: 2024,
      champion: "North 24 Parganas",
      runner_up: "Bardhaman",
    },
    {
      year: 2025,
      champion: "North 24 Parganas",
      runner_up: "Hooghly",
    },
    {
      year: 2026,
      champion: "Syndicate of Bongaon",
      runner_up: "Night Dementors",
    },
  ];

  return (
    <section className="max-w-7xl mx-auto px-4 py-8">
      {/* Banner
      <div  className=" mx-auto w-full max-w-3xl h-44 md:h-52 overflow-hidden rounded-xl shadow-md">
        <img
          src={Image}
          alt="Jana Academy Quiz Premier League"
          width={1280}
          height={896}
         className="w-full h-full object-cover"
        />
      </div> */}
      {/* Heading */}
      <div className="text-center mb-8">
        <h1 className="text-3xl md:text-4xl font-bold text-[#b3133d]">
          🏆 Jana Academy Quiz Premier League
        </h1>
        <p className="mt-2 text-sm text-gray-500">
          Celebrating our champions through the years
        </p>
      </div>

      {/* Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {jaqpl_result.map((item) => (
          <div
            key={item.year}
            className="overflow-hidden rounded-xl border border-pink-100 bg-white shadow-sm hover:shadow-md transition"
          >
            {/* Header */}
            <div className="bg-[#e63b67] py-2.5 px-4 text-center">
              <h2 className="text-xl font-bold text-white">
                🏆 JAQPL {item.year}
              </h2>
            </div>

            {/* Champion */}
            <div className="bg-[#fdf2f5] px-5 py-4 border-b border-pink-100">
              <p className="text-[11px] uppercase tracking-[3px] font-semibold text-[#d6335d]">
                Champion
              </p>

              <h3 className="mt-2 text-xl font-bold text-gray-900">
                👑 {item.champion}
              </h3>
            </div>

            {/* Runner-up */}
            <div className="bg-[#fff9fa] px-5 py-4">
              <p className="text-[11px] uppercase tracking-[3px] font-semibold text-[#d6335d]">
                Runner-Up
              </p>

              <h3 className="mt-2 text-lg font-semibold text-gray-700">
                🥈 {item.runner_up}
              </h3>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
