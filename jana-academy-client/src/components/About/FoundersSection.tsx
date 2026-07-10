import Pradip from "../../assets/Pradip_Admin.png";
import Prasenjit from "../../assets/prasenjit_admin.png";

export default function FoundersSection() {
  return (
    <section className="bg-white rounded-2xl shadow p-8">
      <h2 className="text-3xl font-bold text-center mb-8">Our Founders</h2>

      <div className="grid md:grid-cols-2 gap-8 text-center">
        <div>
          <img
            className="h-40 w-40 rounded-2xl border border-black mx-auto m-1"
            src={Pradip}
            alt="Pradip Jana"
          />
          <h3 className="text-2xl font-semibold">Pradip Jana</h3>
          <p className="text-gray-600 mt-2">Co-Founder of Jana Academy.</p>
        </div>

        <div>
          <img
            className="h-40 w-40 rounded-2xl border border-black mx-auto m-1"
            src={Prasenjit}
            alt="Prasenjit Jana"
          />
          <h3 className="text-2xl font-semibold">Prasenjit Jana</h3>
          <p className="text-gray-600 mt-2">Co-Founder of Jana Academy.</p>
        </div>
      </div>
    </section>
  );
}
