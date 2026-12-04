import GyanerSikhaImage from "../../assets/Gyan.png";
import ProthomAaloImage from "../../assets/Prothom_Alo.png";

export default function PublicationsSection() {
  return (
    <section className="py-6">
      <div className="text-center mb-12">
        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider text-rose-700 bg-rose-50 border border-rose-100/80">
          Magazines & Literature
        </span>
        <h2 className="text-3xl md:text-4xl font-extrabold text-stone-900 tracking-tight mt-3">
          Our Publications
        </h2>
        <p className="text-center text-stone-500 font-medium text-sm md:text-base mt-3 max-w-md mx-auto">
          Explore the academic, literary, and creative journals published by Jana Academy.
        </p>
        <div className="h-1 w-12 bg-rose-600 rounded-full mx-auto mt-4" />
      </div>

      <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
        {/* Jnaner Sikha */}
        <div className="bg-white/70 backdrop-blur-md border border-stone-200/50 rounded-3xl overflow-hidden shadow-xl shadow-stone-200/40 hover:border-rose-100 hover:shadow-2xl hover:shadow-rose-900/5 transition-all duration-500 hover:-translate-y-1 hover:scale-[1.005] group flex flex-col">
          <div className="overflow-hidden relative h-96 bg-stone-100">
            <div className="absolute inset-0 bg-stone-900/5 group-hover:bg-transparent transition-colors duration-500 z-10" />
            <img
              src={GyanerSikhaImage}
              alt="Jnaner Sikha Cover"
              className="w-full h-full object-cover transform transition-transform duration-700 group-hover:scale-105"
            />
          </div>

          <div className="p-6 md:p-8 flex-1 flex flex-col items-start justify-between">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-rose-700 bg-rose-50 border border-rose-100/50 px-2.5 py-0.5 rounded-md">
                E-Magazine
              </span>
              <h3 className="text-2xl font-bold text-stone-900 mt-3">Jnaner Sikha</h3>
              <p className="mt-3 text-stone-600 leading-relaxed text-sm md:text-base">
                Jana Academy's e-magazine featuring educational articles, poetry, short stories,
                and creative contributions from students and eminent writers.
              </p>
            </div>

            <div className="w-full pt-6">
              <a
                href="/pdfs/jnaner-sikha.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center w-full sm:w-auto bg-rose-600 hover:bg-rose-700 text-white font-semibold px-6 py-2.5 rounded-xl transition-all duration-300 shadow-lg shadow-rose-950/10 hover:shadow-rose-950/20 text-sm"
              >
                Read Magazine
                <span className="sr-only">: Jnaner Sikha (PDF, opens in a new tab)</span>
                <span aria-hidden="true" className="ml-1">&rarr;</span>
              </a>
            </div>
          </div>
        </div>

        {/* Prothom Aalo */}
        <div className="bg-white/70 backdrop-blur-md border border-stone-200/50 rounded-3xl overflow-hidden shadow-xl shadow-stone-200/40 hover:border-rose-100 hover:shadow-2xl hover:shadow-rose-900/5 transition-all duration-500 hover:-translate-y-1 hover:scale-[1.005] group flex flex-col">
          <div className="overflow-hidden relative h-96 bg-stone-100">
            <div className="absolute inset-0 bg-stone-900/5 group-hover:bg-transparent transition-colors duration-500 z-10" />
            <img
              src={ProthomAaloImage}
              alt="Prothom Aalo Cover"
              className="w-full h-full object-cover transform transition-transform duration-700 group-hover:scale-105"
            />
          </div>

          <div className="p-6 md:p-8 flex-1 flex flex-col items-start justify-between">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-rose-700 bg-rose-50 border border-rose-100/50 px-2.5 py-0.5 rounded-md">
                Wall Magazine
              </span>
              <h3 className="text-2xl font-bold text-stone-900 mt-3">Prothom Aalo</h3>
              <p className="mt-3 text-stone-600 leading-relaxed text-sm md:text-base">
                Our signature wall magazine showcasing hand-drawn artwork, educational models,
                innovative thoughts, and local accomplishments of our community.
              </p>
            </div>

            <div className="w-full pt-6">
              <a
                href="/pdfs/prothom-aalo.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center w-full sm:w-auto bg-rose-600 hover:bg-rose-700 text-white font-semibold px-6 py-2.5 rounded-xl transition-all duration-300 shadow-lg shadow-rose-950/10 hover:shadow-rose-950/20 text-sm"
              >
                Read Magazine
                <span className="sr-only">: Prothom Aalo (PDF, opens in a new tab)</span>
                <span aria-hidden="true" className="ml-1">&rarr;</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}


