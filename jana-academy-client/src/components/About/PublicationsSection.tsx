import GyanerSikhaImage from "../../assets/Gyan.png";
import ProthomAaloImage from "../../assets/Prothom_Alo.png";

export default function PublicationsSection() {
  return (
    <section className="py-12">
      <h2 className="text-4xl font-bold text-center text-gray-900">
        Our Publications
      </h2>

      <p className="text-center text-gray-600 mt-2 mb-10">
        Explore the magazines published by Jana Academy.
      </p>

      <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
        {/* Jnaner Sikha */}
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-2xl transition">
          <img
            src={GyanerSikhaImage}
            alt="Jnaner Sikha Cover"
            className="w-full h-96 object-cover"
          />

          <div className="p-6">
            <h3 className="text-2xl font-bold">Jnaner Sikha</h3>

            <p className="mt-3 text-gray-600">
              Jana Academy's e-magazine featuring educational articles,
              literature, and creative contributions.
            </p>

            <a
              href="/pdfs/jnaner-sikha.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block mt-5 bg-red-600 text-white px-5 py-2 rounded-lg hover:bg-red-700"
            >
              Read Magazine →
            </a>
          </div>
        </div>

        {/* Prothom Aalo */}
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-2xl transition">
          <img
            src={ProthomAaloImage}
            alt="Prothom Aalo Cover"
            className="w-full h-96 object-cover"
          />

          <div className="p-6">
            <h3 className="text-2xl font-bold">Prothom Aalo</h3>

            <p className="mt-3 text-gray-600">
              Our wall magazine highlighting student talent, artwork, ideas,
              and community achievements.
            </p>

            <a
              href="/pdfs/prothom-aalo.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block mt-5 bg-red-600 text-white px-5 py-2 rounded-lg hover:bg-red-700"
            >
              Read Magazine →
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
