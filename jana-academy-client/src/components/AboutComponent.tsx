import Admin from "../assets/admin.png";
import GyanerSikhaImage from '../assets/Gyan.png'
import ProthomAaloImage from '../assets/Prothom_Alo.png'
import Pradip from "../assets/Pradip_Admin.png"
import Prasenjit from "../assets/prasenjit_admin.png"

export default function AboutComp() {
  return (
    <div className="bg-gray-50 py-10 px-4">
      <div className="max-w-6xl mx-auto space-y-16">
        <HeroSection />
        <StatsSection />
        <ActivitiesSection />
        <PublicationsSection />
        <FoundersSection />
      </div>
    </div>
  );
}

function HeroSection() {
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

function StatsSection() {
  const stats = [
    { value: "2019", label: "Founded" },
    { value: "600+", label: "Members" },
    { value: "50+", label: "Events" },
    { value: "2", label: "Publications" },
  ];

  return (
    <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {stats.map((item) => (
        <div
          key={item.label}
          className="bg-white rounded-xl shadow p-6 text-center"
        >
          <h2 className="text-3xl font-bold text-red-600">{item.value}</h2>
          <p className="text-gray-600 mt-2">{item.label}</p>
        </div>
      ))}
    </section>
  );
}

function ActivitiesSection() {
  const activities = [
    "Quiz Competitions",
    "Drawing Competitions",
    "Recitation Competitions",
    "Cultural Programs",
    "Educational Activities",
    "Talent Development",
  ];

  return (
    <section>
      <h2 className="text-3xl font-bold text-center mb-8">What We Do</h2>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {activities.map((activity) => (
          <div
            key={activity}
            className="bg-white rounded-xl shadow p-6 text-center font-medium"
          >
            {activity}
          </div>
        ))}
      </div>
    </section>
  );
}
function PublicationsSection() {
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


function FoundersSection() {
  return (
    <section className="bg-white rounded-2xl shadow p-8">
      <h2 className="text-3xl font-bold text-center mb-8">Our Founders</h2>

      <div className="grid md:grid-cols-2 gap-8 text-center">
        <div>
          <img className="h-40 w-40 rounded-2xl border border-black mx-auto m-1" src={Pradip}/>
          <h3 className="text-2xl font-semibold">Pradip Jana</h3>
          <p className="text-gray-600 mt-2">Co-Founder of Jana Academy.</p>
        </div>

        <div>
          <img className="h-40 w-40 rounded-2xl border border-black mx-auto m-1"  src={Prasenjit}/>
          <h3 className="text-2xl font-semibold">Prasenjit Jana</h3>
          <p className="text-gray-600 mt-2">Co-Founder of Jana Academy.</p>
        </div>
      </div>
    </section>
  );
}

