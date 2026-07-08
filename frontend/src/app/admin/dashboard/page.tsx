"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Users,
  CalendarRange,
  Presentation,
  Clock,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import axiosInstance from "@/lib/axios";

interface DashboardData {
  stats: {
    totalTrainers: number;
    totalClasses: number;
    totalLectures: number;
    pendingCurriculum: number;
    trainerChange: number;
    classChange: number;
    lectureChange: number;
    curriculumChange: number;
  };
  monthlyLectures: { month: string; lectures: number }[];
  curriculumCompletion: { name: string; value: number; color: string }[];
  recentActivities: {
    id: string;
    type: string;
    description: string;
    time: string;
    user: string;
  }[];
  trainerPerformance: {
    id: string;
    name: string;
    department: string;
    lecturesCompleted: number;
    rating: number;
    status: string;
  }[];
  holidays: {
    id: string;
    name: string;
    date: string;
    type: string;
  }[];
}

const initialData: DashboardData = {
  stats: {
    totalTrainers: 0,
    totalClasses: 0,
    totalLectures: 0,
    pendingCurriculum: 0,
    trainerChange: 0,
    classChange: 0,
    lectureChange: 0,
    curriculumChange: 0,
  },
  monthlyLectures: [],
  curriculumCompletion: [],
  recentActivities: [],
  trainerPerformance: [],
  holidays: [],
};

const statusColors: Record<string, string> = {
  Active: "success",
  Inactive: "destructive",
  OnLeave: "warning",
};

const activityIcons: Record<string, string> = {
  lecture: "bg-blue-500",
  trainer: "bg-green-500",
  timetable: "bg-amber-500",
  curriculum: "bg-purple-500",
  default: "bg-slate-500",
};

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData>(initialData);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await axiosInstance.get("/dashboard/admin");
        setData(response.data);
      } catch {
        setData(initialData);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <div className="h-4 w-24 animate-pulse rounded bg-muted" />
              </CardHeader>
              <CardContent>
                <div className="h-8 w-16 animate-pulse rounded bg-muted" />
                <div className="mt-2 h-3 w-20 animate-pulse rounded bg-muted" />
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <div className="h-5 w-32 animate-pulse rounded bg-muted" />
              </CardHeader>
              <CardContent>
                <div className="h-64 animate-pulse rounded bg-muted" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const stats = [
    {
      title: "Total Trainers",
      value: data.stats.totalTrainers,
      change: data.stats.trainerChange,
      icon: Users,
      description: "Active trainers",
    },
    {
      title: "Total Classes",
      value: data.stats.totalClasses,
      change: data.stats.classChange,
      icon: CalendarRange,
      description: "Scheduled classes",
    },
    {
      title: "Total Lectures",
      value: data.stats.totalLectures,
      change: data.stats.lectureChange,
      icon: Presentation,
      description: "This month",
    },
    {
      title: "Pending Curriculum",
      value: data.stats.pendingCurriculum,
      change: data.stats.curriculumChange,
      icon: Clock,
      description: "Needs review",
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Overview of your training institute
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          const isPositive = stat.change >= 0;
          return (
            <motion.div
              key={stat.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    {stat.title}
                  </CardTitle>
                  <div className="rounded-lg bg-primary/10 p-2 text-primary">
                    <Icon className="h-4 w-4" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{stat.value}</div>
                  <div className="mt-1 flex items-center gap-1 text-xs">
                    {isPositive ? (
                      <TrendingUp className="h-3 w-3 text-emerald-500" />
                    ) : (
                      <TrendingDown className="h-3 w-3 text-destructive" />
                    )}
                    <span
                      className={
                        isPositive ? "text-emerald-500" : "text-destructive"
                      }
                    >
                      {Math.abs(stat.change)}%
                    </span>
                    <span className="text-muted-foreground">
                      vs last month
                    </span>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Monthly Lectures</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.monthlyLectures}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis
                    dataKey="month"
                    className="text-xs text-muted-foreground"
                  />
                  <YAxis className="text-xs text-muted-foreground" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                    }}
                  />
                  <Bar dataKey="lectures" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Curriculum Completion</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.curriculumCompletion}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {data.curriculumCompletion.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                    }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">Recent Activities</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Activity</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Time</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.recentActivities.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-muted-foreground">
                      No recent activities
                    </TableCell>
                  </TableRow>
                ) : (
                  data.recentActivities.map((activity) => (
                    <TableRow key={activity.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div
                            className={`h-2 w-2 rounded-full ${
                              activityIcons[activity.type] || activityIcons.default
                            }`}
                          />
                          <span className="text-sm">{activity.description}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">{activity.user}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {activity.time}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Top Trainers</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Lectures</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.trainerPerformance.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center text-muted-foreground">
                        No data
                      </TableCell>
                    </TableRow>
                  ) : (
                    data.trainerPerformance.slice(0, 5).map((trainer) => (
                      <TableRow key={trainer.id}>
                        <TableCell className="text-sm font-medium">
                          {trainer.name}
                        </TableCell>
                        <TableCell className="text-sm">
                          {trainer.lecturesCompleted}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              (statusColors[trainer.status] as "success" | "destructive" | "warning") ||
                              "secondary"
                            }
                          >
                            {trainer.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Upcoming Holidays</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Holiday</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.holidays.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={2} className="text-center text-muted-foreground">
                        No upcoming holidays
                      </TableCell>
                    </TableRow>
                  ) : (
                    data.holidays.slice(0, 4).map((holiday) => (
                      <TableRow key={holiday.id}>
                        <TableCell className="text-sm">{holiday.name}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {holiday.date}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      </div>
    </motion.div>
  );
}
