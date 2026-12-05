import Pradip from "../../assets/Pradip_Admin.png";
import Prasenjit from "../../assets/prasenjit_admin.png";
import Kantha from "../UI/Kantha";

export default function FoundersSection() {
  return (
    <section>
      <h2 className="text-3xl md:text-4xl text-stone-900">Meet Our Founders</h2>
      <Kantha className="mt-2 mb-8 w-20" />

      <div className="grid md:grid-cols-2 gap-6">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 rounded-md border border-stone-200 p-6">
          <img
            className="h-32 w-32 shrink-0 rounded-full object-cover ring-2 ring-laal-600 ring-offset-4"
            src={Pradip}
            alt="Pradip Jana"
          />
          <div className="text-center sm:text-left">
            <h3 className="text-2xl text-stone-900">Pradip Jana</h3>
            <p className="mt-1 text-sm font-semibold text-laal-700">Co-Founder</p>
            <p className="mt-3 text-stone-600 text-sm md:text-base leading-relaxed">
              Leading the vision of Jana Academy to empower education and foster local talents in our community.
            </p>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 rounded-md border border-stone-200 p-6">
          <img
            className="h-32 w-32 shrink-0 rounded-full object-cover ring-2 ring-laal-600 ring-offset-4"
            src={Prasenjit}
            alt="Prasenjit Jana"
          />
          <div className="text-center sm:text-left">
            <h3 className="text-2xl text-stone-900">Prasenjit Jana</h3>
            <p className="mt-1 text-sm font-semibold text-laal-700">Co-Founder</p>
            <p className="mt-3 text-stone-600 text-sm md:text-base leading-relaxed">
              Structuring cultural initiatives, developmental workshops, and driving academic progress.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
