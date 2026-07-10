export default function ActivitiesSection() {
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
