import Admin from "../../assets/admin.png";

export default function HeroSection() {
  return (
    <section className="bg-white/70 backdrop-blur-md rounded-3xl border border-stone-200/50 shadow-xl shadow-stone-200/40 p-8 md:p-12 grid md:grid-cols-2 gap-8 md:gap-12 items-center overflow-hidden hover:border-rose-100 transition-colors duration-500">
      <div className="flex flex-col items-start text-left">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider text-rose-700 bg-rose-50 border border-rose-100/80 shadow-xs">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-600 animate-pulse-brief" />
            About Us
          </span>
        </div>

        <h1 className="text-4xl lg:text-5xl font-extrabold tracking-tight mt-4 text-stone-900 bg-gradient-to-r from-stone-950 via-stone-800 to-rose-800 bg-clip-text text-transparent">
          Jana Academy
        </h1>

        <p className="mt-4 text-lg lg:text-xl font-medium italic text-rose-700 leading-relaxed">
          "Empowering Education, Creativity & Culture Since 2019"
        </p>

        <div className="h-1 w-16 bg-rose-600 rounded-full mt-6" />

        <p className="mt-6 text-stone-600 leading-relaxed text-base lg:text-lg max-w-xl font-normal">
          Jana Academy is a premier academic and cultural organization
          founded in 2019 in Bhagwanpur, Purba Medinipur, West Bengal. We are dedicated to nurturing talents and building a progressive, creative, and culturally enriched community.
        </p>
      </div>

      <div className="relative group w-full max-w-md mx-auto">
        {/* Soft decorative glow background behind image */}
        <div className="absolute -inset-1 bg-gradient-to-r from-rose-600 to-rose-400 rounded-3xl blur opacity-10 group-hover:opacity-20 transition duration-1000 group-hover:duration-200" />
        
        <img
          src={Admin}
          alt="Jana Academy Team"
          className="relative rounded-3xl shadow-xl shadow-stone-300/50 w-full object-cover transform transition-all duration-700 group-hover:scale-[1.015] border border-stone-100"
        />
      </div>
    </section>
  );
}


