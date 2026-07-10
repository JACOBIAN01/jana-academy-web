export default function StatsSection() {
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
