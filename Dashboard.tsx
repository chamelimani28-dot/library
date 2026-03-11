import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useDashboardStats } from "@/hooks/use-dashboard";
import { useBorrowings } from "@/hooks/use-borrowings";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { BookOpen, Users, Activity, CheckCircle } from "lucide-react";
import { format } from "date-fns";

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useDashboardStats();
  const { data: borrowings, isLoading: borrowingsLoading } = useBorrowings();

  if (statsLoading || borrowingsLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-[60vh]">
          <div className="w-16 h-16 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
        </div>
      </DashboardLayout>
    );
  }

  const statCards = [
    { label: "Total Books", value: stats?.totalBooks || 0, icon: BookOpen, color: "text-blue-500" },
    { label: "Active Users", value: stats?.activeUsers || 0, icon: Users, color: "text-accent" },
    { label: "Issued Books", value: stats?.totalIssued || 0, icon: Activity, color: "text-orange-500" },
    { label: "Returned Books", value: stats?.totalReturned || 0, icon: CheckCircle, color: "text-green-500" },
  ];

  // Prepare chart data mock based on stats just for visualization
  const chartData = [
    { name: "Week 1", issued: Math.floor((stats?.totalIssued || 10) * 0.2), returned: Math.floor((stats?.totalReturned || 8) * 0.3) },
    { name: "Week 2", issued: Math.floor((stats?.totalIssued || 10) * 0.4), returned: Math.floor((stats?.totalReturned || 8) * 0.2) },
    { name: "Week 3", issued: Math.floor((stats?.totalIssued || 10) * 0.1), returned: Math.floor((stats?.totalReturned || 8) * 0.4) },
    { name: "Week 4", issued: Math.floor((stats?.totalIssued || 10) * 0.3), returned: Math.floor((stats?.totalReturned || 8) * 0.1) },
  ];

  return (
    <DashboardLayout>
      <div className="mb-8">
        <h1 className="text-4xl font-display font-bold text-foreground mb-2">Smart Dashboard</h1>
        <p className="text-muted-foreground">Welcome to IntelliLib. Here's an overview of your library system.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        {statCards.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div key={i} className="glass-panel p-6 rounded-2xl relative overflow-hidden group">
              <div className={`absolute top-0 right-0 w-24 h-24 bg-current opacity-10 rounded-full blur-2xl -mr-10 -mt-10 ${stat.color}`}></div>
              <div className="flex items-center justify-between mb-4 relative z-10">
                <p className="text-muted-foreground font-medium">{stat.label}</p>
                <div className={`w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center border border-white/5 ${stat.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
              <h3 className="text-4xl font-display font-bold text-foreground relative z-10">{stat.value}</h3>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 glass-panel p-6 rounded-2xl border-white/10">
          <h3 className="text-xl font-display font-bold mb-6">Borrowing Analytics</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis dataKey="name" stroke="rgba(255,255,255,0.5)" tick={{fill: 'rgba(255,255,255,0.5)'}} axisLine={false} tickLine={false} />
                <YAxis stroke="rgba(255,255,255,0.5)" tick={{fill: 'rgba(255,255,255,0.5)'}} axisLine={false} tickLine={false} />
                <Tooltip 
                  cursor={{fill: 'rgba(255,255,255,0.05)'}}
                  contentStyle={{ backgroundColor: 'rgba(20,25,35,0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                />
                <Bar dataKey="issued" fill="hsl(185 100% 50%)" radius={[4, 4, 0, 0]} name="Books Issued" />
                <Bar dataKey="returned" fill="hsl(270 100% 65%)" radius={[4, 4, 0, 0]} name="Books Returned" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-panel p-6 rounded-2xl border-white/10 flex flex-col">
          <h3 className="text-xl font-display font-bold mb-6">Recent Activity</h3>
          <div className="flex-1 overflow-y-auto space-y-4">
            {borrowings?.slice(0, 5).map((b) => (
              <div key={b.id} className="flex gap-4 items-start p-3 rounded-xl hover:bg-white/5 transition-colors border border-transparent hover:border-white/5">
                <div className={`w-2 h-2 mt-2 rounded-full flex-shrink-0 ${b.status === 'borrowed' ? 'bg-primary shadow-[0_0_8px_hsl(185_100%_50%)]' : 'bg-green-500 shadow-[0_0_8px_#22c55e]'}`} />
                <div>
                  <p className="text-sm font-medium text-foreground">
                    <span className="text-white">{b.user.username}</span> {b.status === 'borrowed' ? 'borrowed' : 'returned'} <span className="text-primary">{b.book.title}</span>
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {format(new Date(b.status === 'borrowed' ? b.borrowDate : (b.returnDate || b.borrowDate)), 'MMM dd, yyyy HH:mm')}
                  </p>
                </div>
              </div>
            ))}
            {(!borrowings || borrowings.length === 0) && (
              <p className="text-muted-foreground text-sm text-center py-10">No recent activity.</p>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
