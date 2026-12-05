import { Users, Shield, MessageSquare, HelpCircle } from "lucide-react";
import AlponaLoader from "../UI/AlponaLoader";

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
      <AlponaLoader label="Loading overview metrics…" className="py-12" />
    );
  }

  const statItems = [
    {
      label: "Total Users",
      value: stats.totalUsers,
      colorClass: "bg-laal-50 text-laal-600",
      icon: Users,
    },
    {
      label: "Active Admins",
      value: stats.totalAdmins,
      colorClass: "bg-laal-50 text-laal-600",
      icon: Shield,
    },
    {
      label: "Banned Accounts",
      value: stats.totalBanned,
      colorClass: "bg-stone-100 text-stone-800",
      icon: Users, // Using regular users list with status flag
    },
    {
      label: "Feedback Reports",
      value: stats.totalFeedback,
      colorClass: "bg-amber-50 text-amber-700",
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
              className="bg-white border border-stone-200 rounded-md p-4 sm:p-5 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-4"
            >
              <div className={`${item.colorClass} p-3 rounded-sm`}>
                <Icon className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm text-stone-600 font-semibold">
                  {item.label}
                </p>
                <h3 className="text-3xl text-stone-900 mt-1">
                  {item.value}
                </h3>
              </div>
            </div>
          );
        })}
      </div>

      {/* Info Card */}
      <div className="bg-white border border-stone-200 rounded-md p-6 md:p-8 space-y-4">
        <h3 className="text-lg font-bold text-stone-900 flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-laal-600" />
          Welcome to the Administrative Center
        </h3>
        <p className="text-sm text-stone-600 leading-relaxed">
          Use the navigation tabs above to manage all core areas of the platform.
          You can promote/ban users, grade answers to the live Quiz Arena question, 
          manage Year-end Result boards, and read feedback logs.
        </p>
      </div>
    </div>
  );
}
