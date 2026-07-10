import Admin from "../../assets/admin.png";

export default function HeroSection() {
  return (
    <section className="bg-white rounded-2xl shadow-md p-8 grid md:grid-cols-2 gap-8 items-center">
      <div>
        <p className="text-red-600 font-semibold uppercase">About Us</p>

        <h1 className="text-4xl font-bold mt-2">Jana Academy</h1>

        <p className="mt-3 text-lg italic text-gray-600">
          "Empowering Education, Creativity & Culture Since 2019"
        </p>

        <p className="mt-6 text-gray-700 leading-7">
          Jana Academy is a non-government academic and cultural organization
          founded in 2019 in Bhagwanpur, Purba Medinipur, West Bengal.
        </p>
      </div>

      <img
        src={Admin}
        alt="Jana Academy"
        className="rounded-2xl shadow-lg w-full max-w-md mx-auto"
      />
    </section>
  );
}
