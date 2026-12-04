import Pradip from "../../assets/Pradip_Admin.png";
import Prasenjit from "../../assets/prasenjit_admin.png";

export default function FoundersSection() {
  return (
    <section className="bg-white/70 backdrop-blur-md rounded-3xl border border-stone-200/50 shadow-xl shadow-stone-200/40 p-8 md:p-12">
      <div className="text-center mb-12">
        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider text-rose-700 bg-rose-50 border border-rose-100/80">
          Our Leadership
        </span>
        <h2 className="text-3xl md:text-4xl font-extrabold text-stone-900 tracking-tight mt-3">
          Meet Our Founders
        </h2>
        <div className="h-1 w-12 bg-rose-600 rounded-full mx-auto mt-4" />
      </div>

      <div className="grid md:grid-cols-2 gap-8 md:gap-12 max-w-4xl mx-auto">
        {/* Pradip Jana */}
        <div className="flex flex-col items-center p-6 md:p-8 bg-white/50 rounded-2xl border border-stone-100 shadow-sm hover:border-rose-100 hover:shadow-md hover:shadow-rose-950/5 transition-all duration-300 hover:-translate-y-1 hover:scale-[1.01] group">
          <div className="relative p-1 rounded-full bg-gradient-to-tr from-rose-600 to-rose-400 mb-6 group-hover:scale-105 transition-transform duration-500 shadow-md shadow-stone-300/30">
            <div className="bg-white p-1 rounded-full">
              <img
                className="h-32 w-32 md:h-36 md:w-36 rounded-full object-cover"
                src={Pradip}
                alt="Pradip Jana"
              />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-stone-900 font-sans">Pradip Jana</h3>
          <span className="inline-block mt-2 px-3 py-0.5 text-xs font-semibold uppercase tracking-wider text-rose-700 bg-rose-50 border border-rose-100 rounded-full">
            Co-Founder
          </span>
          <p className="text-stone-500 font-medium text-sm md:text-base mt-4 text-center max-w-xs leading-relaxed">
            Leading the vision of Jana Academy to empower education and foster local talents in our community.
          </p>
        </div>

        {/* Prasenjit Jana */}
        <div className="flex flex-col items-center p-6 md:p-8 bg-white/50 rounded-2xl border border-stone-100 shadow-sm hover:border-rose-100 hover:shadow-md hover:shadow-rose-950/5 transition-all duration-300 hover:-translate-y-1 hover:scale-[1.01] group">
          <div className="relative p-1 rounded-full bg-gradient-to-tr from-rose-600 to-rose-400 mb-6 group-hover:scale-105 transition-transform duration-500 shadow-md shadow-stone-300/30">
            <div className="bg-white p-1 rounded-full">
              <img
                className="h-32 w-32 md:h-36 md:w-36 rounded-full object-cover"
                src={Prasenjit}
                alt="Prasenjit Jana"
              />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-stone-900 font-sans">Prasenjit Jana</h3>
          <span className="inline-block mt-2 px-3 py-0.5 text-xs font-semibold uppercase tracking-wider text-rose-700 bg-rose-50 border border-rose-100 rounded-full">
            Co-Founder
          </span>
          <p className="text-stone-500 font-medium text-sm md:text-base mt-4 text-center max-w-xs leading-relaxed">
            Structuring cultural initiatives, developmental workshops, and driving academic progress.
          </p>
        </div>
      </div>
    </section>
  );
}


