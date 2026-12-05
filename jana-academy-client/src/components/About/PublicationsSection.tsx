import GyanerSikhaImage from "../../assets/Gyan.png";
import ProthomAaloImage from "../../assets/Prothom_Alo.png";
import Kantha from "../UI/Kantha";

export default function PublicationsSection() {
  return (
    <section>
      <div className="mb-8">
        <h2 className="text-3xl md:text-4xl text-stone-900">Our Publications</h2>
        <Kantha className="mt-2 w-20" />
        <p className="mt-3 text-stone-600 text-sm md:text-base max-w-xl">
          Explore the academic, literary, and creative journals published by Jana Academy.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6 md:gap-8">
        <article className="flex flex-col overflow-hidden rounded-md border border-stone-200 bg-white">
          <div className="h-96 bg-stone-100">
            <img src={GyanerSikhaImage} alt="Jnaner Sikha Cover" className="w-full h-full object-cover" />
          </div>

          <div className="p-6 md:p-8 flex-1 flex flex-col items-start justify-between">
            <div>
              <p className="text-sm font-semibold text-laal-700">E-Magazine</p>
              <h3 className="text-3xl text-stone-900 mt-1">Jnaner Sikha</h3>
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
                className="inline-flex items-center justify-center w-full sm:w-auto bg-laal-600 hover:bg-laal-700 text-white font-semibold px-6 py-2.5 rounded-sm transition text-sm"
              >
                Read Magazine
                <span className="sr-only">: Jnaner Sikha (PDF, opens in a new tab)</span>
              </a>
            </div>
          </div>
        </article>
        <article className="flex flex-col overflow-hidden rounded-md border border-stone-200 bg-white">
          <div className="h-96 bg-stone-100">
            <img src={ProthomAaloImage} alt="Prothom Aalo Cover" className="w-full h-full object-cover" />
          </div>

          <div className="p-6 md:p-8 flex-1 flex flex-col items-start justify-between">
            <div>
              <p className="text-sm font-semibold text-laal-700">Wall Magazine</p>
              <h3 className="text-3xl text-stone-900 mt-1">Prothom Aalo</h3>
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
                className="inline-flex items-center justify-center w-full sm:w-auto bg-laal-600 hover:bg-laal-700 text-white font-semibold px-6 py-2.5 rounded-sm transition text-sm"
              >
                Read Magazine
                <span className="sr-only">: Prothom Aalo (PDF, opens in a new tab)</span>
              </a>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}
