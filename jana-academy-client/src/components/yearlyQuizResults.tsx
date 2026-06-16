export default function YearlyQuizResults() {
  const results = [
    {
      year: 2022,
      first: "Subhashis Chanda (Kolkata)",
      second: "Swagatam Guin (Purba Bardhaman)",
      third: "Subhranil De (Paschim Medinipur)",
    },
    {
      year: 2023,
      first: "Subhashis Chanda (Kolkata)",
      second: "Swagatam Guin (Purba Bardhaman)",
      third: "Ishita Guin (Purba Bardhaman)",
    },
    {
      year: 2024,
      first: "Subhashis Chanda (Kolkata)",
      second: "Swagatam Guin (Purba Bardhaman)",
      third: "Sundar Chattopadhyay (North 24 Parganas)",
    },
    {
      year: 2025,
      first: "Ankit Dey (Paschim Medinipur)",
      second: "Susnata Maity (South 24 Parganas)",
      third: "Swagatam Guin (Purba Bardhaman)",
    },
  ];

  return (
    <section className="max-w-7xl mx-auto px-4 py-8">
      {/* Heading */}
      <div className="text-center mb-8">
        <h1 className="text-3xl md:text-4xl font-bold text-[#b3133d]">
          🏆 Jana Academy
        </h1>
        <h2 className="mt-2 text-xl md:text-2xl font-semibold text-gray-700">
          Yearly Quiz Session Final Results
        </h2>
        <p className="mt-2 text-sm text-gray-500">
          Honouring the top performers from each annual quiz session.
        </p>
      </div>

      {/* Result Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {results.map((item) => (
          <div
            key={item.year}
            className="overflow-hidden rounded-xl border border-pink-100 bg-white shadow-sm hover:shadow-md transition"
          >
            {/* Year Header */}
            <div className="bg-[#e63b67] py-2.5 text-center">
              <h3 className="text-xl font-bold text-white">
                📅 {item.year}
              </h3>
            </div>

            {/* 1st */}
            <div className="bg-[#fff4d6] px-4 py-3 border-b">
              <p className="text-[11px] uppercase tracking-[3px] font-semibold text-amber-700">
                🥇 1st Place
              </p>
              <p className="mt-1 text-base font-bold text-gray-900">
                {item.first}
              </p>
            </div>

            {/* 2nd */}
            <div className="bg-[#f8f8f8] px-4 py-3 border-b">
              <p className="text-[11px] uppercase tracking-[3px] font-semibold text-gray-500">
                🥈 2nd Place
              </p>
              <p className="mt-1 text-base font-semibold text-gray-800">
                {item.second}
              </p>
            </div>

            {/* 3rd */}
            <div className="bg-[#fff0f3] px-4 py-3">
              <p className="text-[11px] uppercase tracking-[3px] font-semibold text-[#d6335d]">
                🥉 3rd Place
              </p>
              <p className="mt-1 text-base font-semibold text-gray-800">
                {item.third}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}