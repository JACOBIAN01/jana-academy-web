import { Users, Shield, MessageSquare, HelpCircle } from "lucide-react";

type DashboardStats = {
  totalUsers: number;
  totalAdmins: number;
  totalBanned: number;
  totalFeedback: number;
};

type OverviewTabProps = {
  stats: DashboardStats | null;
};

export default function OverviewTab({ stats }: OverviewTabProps) {
  if (!stats) {
    return (
      <div className="py-12 text-center text-gray-500 font-medium">
        Loading overview metrics...
      </div>
    );
  }

  const statItems = [
    {
      label: "Total Users",
      value: stats.totalUsers,
      colorClass: "bg-rose-50 text-rose-600",
      icon: Users,
    },
    {
      label: "Active Admins",
      value: stats.totalAdmins,
      colorClass: "bg-pink-50 text-pink-600",
      icon: Shield,
    },
    {
      label: "Banned Accounts",
      value: stats.totalBanned,
      colorClass: "bg-red-50 text-red-600",
      icon: Users, // Using regular users list with status flag
    },
    {
      label: "Feedback Reports",
      value: stats.totalFeedback,
      colorClass: "bg-amber-50 text-amber-600",
      icon: MessageSquare,
    },
  ];

  return (
    <div className="space-y-8 animate-fade-in text-left">
      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statItems.map((item, idx) => {
          const Icon = item.icon;
          return (
            <div
              key={idx}
              className="bg-white border border-rose-100 rounded-3xl p-5 shadow-xs flex items-center gap-4 transition-all duration-300 hover:shadow-md hover:border-rose-200/50"
            >
              <div className={`${item.colorClass} p-4 rounded-2xl`}>
                <Icon className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">
                  {item.label}
                </p>
                <h3 className="text-2xl font-bold text-gray-900 mt-1">
                  {item.value}
                </h3>
              </div>
            </div>
          );
        })}
      </div>

      {/* Info Card */}
      <div className="bg-white border border-rose-100 rounded-3xl p-6 md:p-8 shadow-xs space-y-4">
        <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-rose-600" />
          Welcome to the Administrative Center
        </h3>
        <p className="text-sm text-gray-600 leading-relaxed">
          Use the navigation tabs above to manage all core areas of the platform.
          You can promote/banned users, publish daily quiz challenges, evaluate student quiz solutions, 
          manage Year-end Result boards, and read feedback logs.
        </p>
      </div>
    </div>
  );
}
