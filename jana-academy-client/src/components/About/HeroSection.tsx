import Admin from "../../assets/admin.png";
import Paar from "../UI/Paar";

export default function HeroSection() {
  return (
    <section className="grid md:grid-cols-2 gap-10 md:gap-14 items-center">
      <div>
        <h1 className="text-4xl sm:text-5xl lg:text-6xl text-stone-900">Jana Academy</h1>

        <p className="mt-4 font-display italic text-xl lg:text-2xl text-laal-700 leading-snug">
          Empowering Education, Creativity & Culture Since 2019
        </p>

        {/* The opening letter is set large in red, like the first page of a
            primer. */}
        <p className="mt-6 text-stone-700 leading-relaxed text-base lg:text-lg max-w-xl first-letter:float-left first-letter:mt-1 first-letter:mr-2 first-letter:font-display first-letter:text-6xl first-letter:leading-[0.8] first-letter:text-laal-600">
          Jana Academy is a premier academic and cultural organization
          founded in 2019 in Bhagwanpur, Purba Medinipur, West Bengal. We are dedicated to nurturing talents and building a progressive, creative, and culturally enriched community.
        </p>
      </div>

      <figure className="w-full max-w-md mx-auto overflow-hidden rounded-md border border-stone-200 bg-white">
        <Paar />
        <img src={Admin} alt="Jana Academy Team" className="w-full object-cover" />
      </figure>
    </section>
  );
}
