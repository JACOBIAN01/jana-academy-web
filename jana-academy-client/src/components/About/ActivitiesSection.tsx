import { Trophy, Palette, Mic2, Sparkles, BookOpen, GraduationCap, Heart, FlaskConical } from "lucide-react";
import Kantha from "../UI/Kantha";

export default function ActivitiesSection() {
  const activities = [
    {
      title: "Quiz Competitions",
      desc: "Challenging minds and encouraging knowledge seeking.",
      icon: Trophy
    },
    {
      title: "Drawing Competitions",
      desc: "Unleashing young artistic minds and creative expressions.",
      icon: Palette
    },
    {
      title: "Recitation Competitions",
      desc: "Fostering language eloquence, public speaking, and poetry.",
      icon: Mic2
    },
    {
      title: "Cultural Programs",
      desc: "Celebrating traditional performing arts, music, and dance.",
      icon: Sparkles
    },
    {
      title: "Educational Activities",
      desc: "Interactive workshops, webinars, and study sessions.",
      icon: BookOpen
    },
    {
      title: "Talent Development",
      desc: "Mentoring children to discover and hone their unique skills.",
      icon: GraduationCap
    },
    {
      title: "Community Service",
      desc: "Instilling social responsibility and empathy in students.",
      icon: Heart
    },
    {
      title: "Science Exhibitions",
      desc: "Inspiring scientific curiosity and hands-on experiments.",
      icon: FlaskConical
    }
  ];

  return (
    <section>
      <h2 className="text-3xl md:text-4xl text-stone-900">What We Do</h2>
      <Kantha className="mt-2 mb-8 w-20" />

      <ul className="grid sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-10">
        {activities.map((activity) => {
          const Icon = activity.icon;
          return (
            <li key={activity.title} className="border-t border-stone-200 pt-5">
              <Icon aria-hidden="true" className="h-6 w-6 text-laal-600" />
              <h3 className="mt-3 text-xl text-stone-900 leading-snug">
                {activity.title}
              </h3>
              <p className="mt-1.5 text-stone-600 text-sm md:text-base leading-relaxed">
                {activity.desc}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
