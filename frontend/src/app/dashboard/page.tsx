"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth, useUser, UserButton } from "@clerk/nextjs";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  PolarRadiusAxis
} from "recharts";
import {
  Activity,
  Award,
  BookOpen,
  Brain,
  Calendar,
  ChevronRight,
  Clock,
  LayoutDashboard,
  Lock,
  MessageSquare,
  PlayCircle,
  TrendingUp,
  Zap,
  Video,
  Eye,
  History
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { API_BASE_URL } from "@/lib/api";

// --- Types ---

type DashboardStats = {
  total_interviews: number;
  average_score: number;
  topic_mastery: { topic: string; score: number }[];
  score_history: { date: string; score: number }[];
  activity_heatmap: Record<string, number>;
  avg_eye_contact: number;
};

// --- Components ---

const StatCard = ({
  title,
  value,
  subtext,
  icon: Icon,
  trend
}: {
  title: string;
  value: string | number;
  subtext: string;
  icon: any;
  trend?: "up" | "down" | "neutral";
}) => (
  <Card className="bg-slate-900/50 backdrop-blur-xl border-slate-800 shadow-xl overflow-hidden relative group hover:border-indigo-500/30 transition-all duration-300">
    <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
    <CardContent className="p-6 flex items-center justify-between relative z-10">
      <div>
        <p className="text-slate-400 text-sm font-medium mb-1">{title}</p>
        <div className="flex items-baseline gap-2">
          <h3 className="text-3xl font-bold text-white tracking-tight">{value}</h3>
          {trend === "up" && <span className="text-emerald-400 text-xs font-bold">↑ 12%</span>}
        </div>
        <p className="text-slate-500 text-xs mt-1">{subtext}</p>
      </div>
      <div className="w-12 h-12 rounded-2xl bg-slate-800/50 flex items-center justify-center border border-slate-700/50 group-hover:scale-110 transition-transform duration-300">
        <Icon className="w-6 h-6 text-indigo-400 group-hover:text-indigo-300" />
      </div>
    </CardContent>
  </Card>
);

const EmptyState = ({ firstName }: { firstName: string }) => (
  <div className="flex flex-col items-center justify-center py-20 px-4 text-center relative overflow-hidden rounded-3xl border border-dashed border-slate-800 bg-slate-900/30">
    <div className="absolute inset-0 blur-3xl opacity-20 pointer-events-none">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-indigo-600 rounded-full" />
    </div>

    <div className="relative z-10 max-w-lg">
      <div className="mx-auto w-20 h-20 bg-slate-800 rounded-3xl flex items-center justify-center mb-8 shadow-2xl shadow-black/50 border border-slate-700">
        <Lock className="w-10 h-10 text-slate-500" />
      </div>
      <h2 className="text-3xl font-bold text-white mb-4">Let's calibrate your skills, {firstName}.</h2>
      <p className="text-slate-400 text-lg mb-8 leading-relaxed">
        Your analytics dashboard is locked until you complete your first assessment.
        Take a quick 5-minute interview to reveal your baseline stats.
      </p>
      <div className="flex justify-center gap-4">
        <Button size="lg" className="h-14 px-8 text-lg bg-indigo-600 hover:bg-indigo-500 rounded-full shadow-lg shadow-indigo-500/25 transition-all hover:scale-105" asChild>
          <Link href="/interview?topic=React%20JS">
            <PlayCircle className="w-5 h-5 mr-2" /> Start First Assessment
          </Link>
        </Button>
      </div>
    </div>
  </div>
);

export default function DashboardPage() {
  const { user, isLoaded } = useUser();
  const { getToken } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      if (!isLoaded || !user) return;
      try {
        const token = await getToken();
        if (!token) return;

        const res = await fetch(`${API_BASE_URL}/dashboard/stats`, {
          headers: { Authorization: `Bearer ${token}` },
          credentials: "include"
        });

        if (res.ok) {
          const data = await res.json();
          setStats(data);
        }
      } catch (err) {
        console.error("Failed to fetch dashboard stats", err);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [isLoaded, user, getToken]);

  if (!isLoaded || loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
          <p className="text-slate-500 text-sm font-medium animate-pulse">Syncing neural metrics...</p>
        </div>
      </div>
    );
  }

  const firstName = user?.firstName || "Candidate";

  return (
    <div className="min-h-screen bg-slate-950 font-sans text-slate-50 pb-20">
      {/* --- Navbar --- */}
      <nav className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
              <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/20">
                <Brain className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-lg tracking-tight">InterviewCoach <span className="text-indigo-400">AI</span></span>
            </Link>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" className="hidden md:flex text-slate-400 hover:text-white" asChild>
              <Link href="/dashboard">Dashboard</Link>
            </Button>
            <div className="h-8 w-[1px] bg-slate-800 hidden md:block" />
            <div className="flex items-center gap-3 pl-2">
              <UserButton afterSignOutUrl="/" />
            </div>
          </div>
        </div>
      </nav>

      <main className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Welcome back, {firstName}</h1>
            <p className="text-slate-400">Here's your preparation overview for today.</p>
          </div>
          <div className="flex gap-3">
            <Button className="bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20 rounded-full h-11 px-6" asChild>
              <Link href="/interview?topic=Frontend%20System%20Design">
                <PlayCircle className="w-4 h-4 mr-2" /> Quick Mock
              </Link>
            </Button>
          </div>
        </div>

        {/* --- Empty State Logic --- */}
        {!stats || stats.total_interviews === 0 ? (
          <EmptyState firstName={firstName} />
        ) : (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">

            {/* --- Row 1: Vitals --- */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <StatCard
                title="Total Interviews"
                value={stats.total_interviews}
                subtext="Sessions completed"
                icon={Video}
                trend="up"
              />
              <StatCard
                title="Average Score"
                value={stats.average_score}
                subtext="Out of 10.0"
                icon={Award}
              />
              <StatCard
                title="Communication"
                value={`${stats.avg_eye_contact}%`}
                subtext="Avg. Eye Contact"
                icon={Eye}
                trend="neutral"
              />
            </div>

            {/* --- Row 2: Charts --- */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[450px]">

              {/* Progress Graph */}
              <Card className="lg:col-span-2 bg-slate-900/50 backdrop-blur-xl border-slate-800 flex flex-col">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-indigo-400" /> Performance Trend
                  </CardTitle>
                  <CardDescription>Average score over your last 10 sessions</CardDescription>
                </CardHeader>
                <CardContent className="flex-1 w-full min-h-0 pb-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={stats.score_history}>
                      <defs>
                        <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                      <XAxis
                        dataKey="date"
                        stroke="#64748b"
                        tick={{ fontSize: 12 }}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis
                        stroke="#64748b"
                        tick={{ fontSize: 12 }}
                        tickLine={false}
                        axisLine={false}
                        domain={[0, 10]}
                      />
                      <Tooltip
                        contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", borderRadius: "12px", color: "#f8fafc" }}
                        itemStyle={{ color: "#818cf8" }}
                      />
                      <Area
                        type="monotone"
                        dataKey="score"
                        stroke="#6366f1"
                        strokeWidth={4}
                        fillOpacity={1}
                        fill="url(#colorScore)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Radar Chart */}
              <Card className="bg-slate-900/50 backdrop-blur-xl border-slate-800 flex flex-col">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Zap className="w-5 h-5 text-amber-400" /> Skill Radar
                  </CardTitle>
                  <CardDescription>Topic mastery distribution</CardDescription>
                </CardHeader>
                <CardContent className="flex-1 min-h-0 flex items-center justify-center p-0">
                  <div className="w-full h-full max-h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart cx="50%" cy="50%" outerRadius="70%" data={stats.topic_mastery}>
                        <PolarGrid stroke="#334155" />
                        <PolarAngleAxis dataKey="topic" tick={{ fill: "#94a3b8", fontSize: 10 }} />
                        <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                        <Radar
                          name="Mastery"
                          dataKey="score"
                          stroke="#a855f7"
                          strokeWidth={3}
                          fill="#a855f7"
                          fillOpacity={0.4}
                        />
                        <Tooltip />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* --- Row 3: Heatmap (Grid) --- */}
            {/* --- Row 3: Heatmap (Grid) --- */}
            <Card className="bg-slate-900/50 backdrop-blur-xl border-slate-800">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-emerald-400" /> Consistency Map
                </CardTitle>
                <CardDescription>Your interview activity over the last year</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col gap-2">

                  <div className="flex flex-col">
                    {/* Months Header with Offset */}
                    <div className="flex">
                      {/* Spacer for Day Labels */}
                      <div className="w-8 shrink-0"></div>
                      <div className="flex gap-1 mb-2 h-4 relative overflow-visible">
                        {Array.from({ length: 52 }).map((_, weekIndex) => {
                          const today = new Date();
                          // Calculate the date of the first day (Sunday) of this week column
                          // Each column is 7 days. weekIndex 0 is 51 weeks ago.
                          const weekStart = new Date(today);
                          weekStart.setDate(today.getDate() - (51 - weekIndex) * 7);

                          // Use mid-week (Wednesday) to determine dominant month
                          const midWeek = new Date(weekStart);
                          midWeek.setDate(weekStart.getDate() + 3);

                          const currentMonth = midWeek.toLocaleString('default', { month: 'short' });

                          // Check previous week's dominant month
                          let showLabel = false;
                          if (weekIndex === 0) {
                            showLabel = true;
                          } else {
                            const prevWeekStart = new Date(today);
                            prevWeekStart.setDate(today.getDate() - (51 - (weekIndex - 1)) * 7);
                            const prevMid = new Date(prevWeekStart);
                            prevMid.setDate(prevWeekStart.getDate() + 3);

                            if (prevMid.getMonth() !== midWeek.getMonth()) {
                              showLabel = true;
                            }
                          }

                          return (
                            <div key={`month-${weekIndex}`} className="w-3 flex-none text-[10px] text-slate-500 font-medium overflow-visible whitespace-nowrap">
                              {showLabel ? currentMonth : ""}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Main Grid Area */}
                    <div className="flex gap-2">
                      {/* Day Labels Sidebar */}
                      <div className="w-8 shrink-0 flex flex-col gap-1 pt-[1px]">
                        {/* Rows are 0 (Sun) to 6 (Sat). We want labels on 1 (Mon), 3 (Wed), 5 (Fri) */}
                        <div className="h-3"></div> {/* Sun */}
                        <div className="h-3 text-[10px] text-slate-500 leading-3">Mon</div>
                        <div className="h-3"></div> {/* Tue */}
                        <div className="h-3 text-[10px] text-slate-500 leading-3">Wed</div>
                        <div className="h-3"></div> {/* Thu */}
                        <div className="h-3 text-[10px] text-slate-500 leading-3">Fri</div>
                        <div className="h-3"></div> {/* Sat */}
                      </div>

                      {/* The Grid */}
                      <div className="flex gap-1 overflow-x-auto pb-2">
                        {/* We render 52 columns (weeks), each with 7 rows (days) */}
                        {Array.from({ length: 52 }).map((_, weekIndex) => {
                          // Calculate start date of this week column (approximate for visual)
                          // Ideally we process dates properly, but for pure visual grid:
                          const today = new Date();
                          const weekDate = new Date(today);
                          weekDate.setDate(today.getDate() - (51 - weekIndex) * 7);

                          return (
                            <div key={weekIndex} className="w-3 flex-none flex flex-col gap-1">
                              {Array.from({ length: 7 }).map((_, dayIndex) => {
                                // Calculate exact date for this cell
                                // Start from 364 days ago
                                const cellDate = new Date();
                                const totalDaysAgo = (51 - weekIndex) * 7 + (6 - dayIndex);
                                cellDate.setDate(cellDate.getDate() - totalDaysAgo);
                                const dateStr = cellDate.toISOString().split('T')[0];

                                const count = stats.activity_heatmap[dateStr] || 0;

                                // Color Scale (GitHub/LeetCode style)
                                let colorClass = "bg-slate-800/50";
                                if (count > 0) colorClass = "bg-emerald-900/40";
                                if (count >= 1) colorClass = "bg-emerald-700/60";
                                if (count >= 3) colorClass = "bg-emerald-500/80";
                                if (count >= 5) colorClass = "bg-emerald-400";

                                return (
                                  <div
                                    key={dayIndex}
                                    className={`w-3 h-3 rounded-sm ${colorClass} hover:ring-1 hover:ring-white transition-all cursor-crosshair`}
                                    title={`${dateStr}: ${count} interviews`}
                                  />
                                )
                              })}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Legend */}
                  <div className="flex items-center justify-end gap-2 text-xs text-slate-500 mt-2">
                    <span>Less</span>
                    <div className="flex gap-1">
                      <div className="w-3 h-3 rounded-sm bg-slate-800/50" />
                      <div className="w-3 h-3 rounded-sm bg-emerald-900/40" />
                      <div className="w-3 h-3 rounded-sm bg-emerald-700/60" />
                      <div className="w-3 h-3 rounded-sm bg-emerald-500/80" />
                      <div className="w-3 h-3 rounded-sm bg-emerald-400" />
                    </div>
                    <span>More</span>
                  </div>
                </div>
              </CardContent>
            </Card>

          </div>
        )}
      </main >
    </div >
  );
}
