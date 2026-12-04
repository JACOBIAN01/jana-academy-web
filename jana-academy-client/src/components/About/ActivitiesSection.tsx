import { Trophy, Palette, Mic2, Sparkles, BookOpen, GraduationCap, Heart, FlaskConical } from "lucide-react";

export default function ActivitiesSection() {
  const activities = [
    {
      title: "Quiz Competitions",
      desc: "Challenging minds and encouraging knowledge seeking.",
      icon: Trophy,
      color: "text-rose-700 bg-rose-50 border-rose-100/50"
    },
    {
      title: "Drawing Competitions",
      desc: "Unleashing young artistic minds and creative expressions.",
      icon: Palette,
      color: "text-rose-700 bg-rose-50 border-rose-100/50"
    },
    {
      title: "Recitation Competitions",
      desc: "Fostering language eloquence, public speaking, and poetry.",
      icon: Mic2,
      color: "text-rose-700 bg-rose-50 border-rose-100/50"
    },
    {
      title: "Cultural Programs",
      desc: "Celebrating traditional performing arts, music, and dance.",
      icon: Sparkles,
      color: "text-rose-700 bg-rose-50 border-rose-100/50"
    },
    {
      title: "Educational Activities",
      desc: "Interactive workshops, webinars, and study sessions.",
      icon: BookOpen,
      color: "text-rose-700 bg-rose-50 border-rose-100/50"
    },
    {
      title: "Talent Development",
      desc: "Mentoring children to discover and hone their unique skills.",
      icon: GraduationCap,
      color: "text-rose-700 bg-rose-50 border-rose-100/50"
    },
    {
      title: "Community Service",
      desc: "Instilling social responsibility and empathy in students.",
      icon: Heart,
      color: "text-rose-700 bg-rose-50 border-rose-100/50"
    },
    {
      title: "Science Exhibitions",
      desc: "Inspiring scientific curiosity and hands-on experiments.",
      icon: FlaskConical,
      color: "text-rose-700 bg-rose-50 border-rose-100/50"
    }
  ];

  return (
    <section className="py-6">
      <div className="text-center mb-10">
        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider text-rose-700 bg-rose-50 border border-rose-100/80">
          Our Initiatives
        </span>
        <h2 className="text-3xl md:text-4xl font-extrabold text-stone-900 tracking-tight mt-3">
          What We Do
        </h2>
        <div className="h-1 w-12 bg-rose-600 rounded-full mx-auto mt-4" />
      </div>

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4 md:gap-6">
        {activities.map((activity) => {
          const Icon = activity.icon;
          return (
            <div
              key={activity.title}
              className="bg-white/70 backdrop-blur-md border border-stone-200/50 rounded-2xl p-6 shadow-md shadow-stone-100/40 hover:border-rose-100/80 hover:shadow-lg hover:shadow-rose-900/5 transition-all duration-300 flex items-start gap-4"
            >
              <div className={`p-3 rounded-xl border ${activity.color} shrink-0 flex items-center justify-center`}>
                <Icon className="h-6 w-6 stroke-[2]" />
              </div>
              <div>
                <h3 className="text-base md:text-lg font-bold text-stone-900 leading-snug">
                  {activity.title}
                </h3>
                <p className="text-stone-500 text-xs md:text-sm mt-1.5 leading-relaxed font-medium">
                  {activity.desc}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

