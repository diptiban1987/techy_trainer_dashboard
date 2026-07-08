"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  CalendarRange,
  Clock,
  CheckCircle2,
  Hourglass,
  BookOpen,
  PartyPopper,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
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
  todayClasses: any[];
  completedToday: any[];
  currentClass: any;
  nextClass: any;
  remainingClasses: any[];
  missedClasses: any[];
  freePeriods: any[];
  upcomingHoliday: any;
  pendingCurriculum: { total: number; completed: number; pending: number; percentage: number };
  completionGraph: any[];
  recentActivity: any[];
}

const initialData: DashboardData = {
  todayClasses: [],
  completedToday: [],
  currentClass: null,
  nextClass: null,
  remainingClasses: [],
  missedClasses: [],
  freePeriods: [],
  upcomingHoliday: null,
  pendingCurriculum: { total: 0, completed: 0, pending: 0, percentage: 0 },
  completionGraph: [],
  recentActivity: [],
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

function LoadingSkeleton() {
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
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="h-5 w-32 animate-pulse rounded bg-muted" />
          </CardHeader>
          <CardContent>
            <div className="h-64 animate-pulse rounded bg-muted" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <div className="h-5 w-32 animate-pulse rounded bg-muted" />
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-12 animate-pulse rounded bg-muted" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function TrainerDashboardPage() {
  const [data, setData] = useState<DashboardData>(initialData);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await axiosInstance.get("/dashboard/trainer");
        setData(res.data);
      } catch {
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <LoadingSkeleton />;

  const stats = [
    {
      title: "Today's Classes",
      value: data.todayClasses.length,
      icon: CalendarRange,
      description: "Scheduled for today",
    },
    {
      title: "Completed",
      value: data.completedToday.length,
      icon: CheckCircle2,
      description: "Completed lectures",
    },
    {
      title: "Pending",
      value: data.todayClasses.length - data.completedToday.length,
      icon: Hourglass,
      description: "Awaiting submission",
    },
    {
      title: "Next Class",
      value: data.nextClass
        ? `${data.nextClass.course?.name || ""} Gr.${data.nextClass.grade?.name || ""} ${data.nextClass.section?.name || ""} - ${data.nextClass.startTime || ""}`
        : "No more classes",
      icon: Clock,
      description: "Upcoming class",
    },
  ];

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      <motion.div variants={itemVariants}>
        <h1 className="text-2xl font-bold tracking-tight">
          Welcome back, Trainer
        </h1>
        <p className="text-sm text-muted-foreground">
          Here is your teaching overview for today
        </p>
      </motion.div>

      <motion.div
        variants={itemVariants}
        className="grid gap-4 md:grid-cols-2 lg:grid-cols-4"
      >
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.title}>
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
                <p className="mt-1 text-xs text-muted-foreground">
                  {stat.description}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </motion.div>

      {data.currentClass && (
        <motion.div variants={itemVariants}>
          <Card className="border-2 border-primary/20 bg-primary/5">
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 animate-pulse rounded-full bg-emerald-500" />
                <CardTitle className="text-lg">Current Class</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-6">
                <div>
                  <p className="text-sm text-muted-foreground">Course</p>
                  <p className="text-xl font-bold">{data.currentClass.course?.name || "-"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Grade</p>
                  <p className="text-xl font-bold">{data.currentClass.grade?.name || "-"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Section</p>
                  <p className="text-xl font-bold">{data.currentClass.section?.name || "-"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Subject</p>
                  <p className="text-xl font-bold">{data.currentClass.subject?.name || "-"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Period</p>
                  <p className="text-xl font-bold">{data.currentClass.periodNumber || "-"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Time</p>
                  <p className="text-xl font-bold">
                    {data.currentClass.startTime || "-"} - {data.currentClass.endTime || "-"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <motion.div variants={itemVariants} className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Today&apos;s Timetable</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Period</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead>Course</TableHead>
                    <TableHead>Grade</TableHead>
                    <TableHead>Section</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.todayClasses.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                        No classes scheduled for today
                      </TableCell>
                    </TableRow>
                  ) : (
                    data.todayClasses.map((entry: any) => (
                      <TableRow key={entry.id}>
                        <TableCell className="font-medium">{entry.periodNumber}</TableCell>
                        <TableCell>{entry.startTime} - {entry.endTime}</TableCell>
                        <TableCell>{entry.course?.name || "-"}</TableCell>
                        <TableCell>{entry.grade?.name || "-"}</TableCell>
                        <TableCell>{entry.section?.name || "-"}</TableCell>
                        <TableCell>{entry.subject?.name || "-"}</TableCell>
                        <TableCell>
                          <Badge variant={
                            data.completedToday.some((l: any) => l.timetableId === entry.id)
                              ? "success"
                              : "warning"
                          }>
                            {data.completedToday.some((l: any) => l.timetableId === entry.id)
                              ? "Completed"
                              : "Pending"}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={itemVariants} className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">Curriculum Progress</CardTitle>
                <BookOpen className="h-4 w-4 text-muted-foreground" />
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-3xl font-bold">{data.pendingCurriculum.percentage}%</span>
                <Badge variant="secondary">Overall</Badge>
              </div>
              <Progress value={data.pendingCurriculum.percentage} className="h-2" />
              <p className="text-xs text-muted-foreground">
                {data.pendingCurriculum.completed} of {data.pendingCurriculum.total} topics completed
              </p>
            </CardContent>
          </Card>

          {data.upcomingHoliday && (
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">Upcoming Holiday</CardTitle>
                  <PartyPopper className="h-4 w-4 text-amber-500" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-amber-100 p-2 dark:bg-amber-900">
                    <CalendarRange className="h-5 w-5 text-amber-600 dark:text-amber-300" />
                  </div>
                  <div>
                    <p className="font-medium">{data.upcomingHoliday.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {new Date(data.upcomingHoliday.date).toLocaleDateString()} &middot; {data.upcomingHoliday.type}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Recent Lectures</CardTitle>
            </CardHeader>
            <CardContent>
              {data.recentActivity.length === 0 ? (
                <p className="py-4 text-center text-sm text-muted-foreground">
                  No recent lectures
                </p>
              ) : (
                <div className="space-y-3">
                  {data.recentActivity.slice(0, 5).map((lecture: any) => (
                    <div
                      key={lecture.id}
                      className="flex items-start justify-between rounded-lg border p-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {lecture.timetable?.course?.name || "-"} {lecture.topicCovered ? `- ${lecture.topicCovered}` : ""}
                        </p>
                        <p className="text-xs text-muted-foreground">{new Date(lecture.date).toLocaleDateString()}</p>
                      </div>
                      <Badge
                        variant={lecture.status === "COMPLETED" ? "success" : lecture.status === "CANCELLED" ? "destructive" : "secondary"}
                        className="ml-2 shrink-0"
                      >
                        {lecture.status?.replace("_", " ")}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  );
}
