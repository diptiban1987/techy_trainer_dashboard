"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  Mail,
  Phone,
  Building2,
  GraduationCap,
  CalendarDays,
  BadgeCheck,
  Loader2,
  ArrowLeft,
} from "lucide-react";
import Link from "next/link";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import axiosInstance from "@/lib/axios";

interface TrainerDetail {
  id: string;
  name: string;
  email: string;
  employeeId: string;
  department: string;
  qualification: string;
  mobileNumber: string;
  status: string;
  joiningDate: string;
  avatar?: string;
  totalLectures: number;
  completedLectures: number;
  rating: number;
  timetable: {
    id: string;
    day: string;
    time: string;
    course: string;
    grade: string;
    room: string;
  }[];
  lectureHistory: {
    id: string;
    date: string;
    course: string;
    topic: string;
    status: string;
    duration: number;
  }[];
  curriculumProgress: {
    course: string;
    completed: number;
    total: number;
    percentage: number;
  }[];
  performanceData: {
    month: string;
    lectures: number;
    rating: number;
  }[];
}

const initialDetail: TrainerDetail = {
  id: "",
  name: "",
  email: "",
  employeeId: "",
  department: "",
  qualification: "",
  mobileNumber: "",
  status: "",
  joiningDate: "",
  totalLectures: 0,
  completedLectures: 0,
  rating: 0,
  timetable: [],
  lectureHistory: [],
  curriculumProgress: [],
  performanceData: [],
};

export default function TrainerDetailPage() {
  const params = useParams();
  const [trainer, setTrainer] = useState<TrainerDetail>(initialDetail);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTrainer = async () => {
      try {
        const response = await axiosInstance.get(`/trainers/${params.id}`);
        setTrainer(response.data);
      } catch {
        setTrainer(initialDetail);
      } finally {
        setLoading(false);
      }
    };
    fetchTrainer();
  }, [params.id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const initials = trainer.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase();

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div className="flex items-center gap-4">
        <Link href="/admin/trainers">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Trainer Profile</h1>
          <p className="text-sm text-muted-foreground">
            Detailed view of trainer information
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center text-center">
              <Avatar className="h-24 w-24 mb-4">
                <AvatarFallback className="text-2xl bg-primary text-primary-foreground">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <h2 className="text-xl font-semibold">{trainer.name}</h2>
              <Badge
                variant={
                  trainer.status === "Active"
                    ? "success"
                    : trainer.status === "OnLeave"
                    ? "warning"
                    : "destructive"
                }
                className="mt-2"
              >
                {trainer.status}
              </Badge>
              <div className="mt-6 w-full space-y-3">
                <div className="flex items-center gap-3 text-sm">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <span>{trainer.email}</span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span>{trainer.mobileNumber}</span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <Building2 className="h-4 w-4 text-muted-foreground" />
                  <span>{trainer.department}</span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <GraduationCap className="h-4 w-4 text-muted-foreground" />
                  <span>{trainer.qualification}</span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <BadgeCheck className="h-4 w-4 text-muted-foreground" />
                  <span>ID: {trainer.employeeId}</span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <CalendarDays className="h-4 w-4 text-muted-foreground" />
                  <span>Joined: {trainer.joiningDate}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="lg:col-span-2 space-y-6">
          <div className="grid gap-4 grid-cols-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground">
                  Total Lectures
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{trainer.totalLectures}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground">
                  Completed
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-emerald-500">
                  {trainer.completedLectures}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground">
                  Rating
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-amber-500">
                  {trainer.rating.toFixed(1)}
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Timetable Overview</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Day</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead>Course</TableHead>
                    <TableHead>Grade</TableHead>
                    <TableHead>Room</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {trainer.timetable.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-muted-foreground">
                        No timetable entries
                      </TableCell>
                    </TableRow>
                  ) : (
                    trainer.timetable.map((entry) => (
                      <TableRow key={entry.id}>
                        <TableCell className="font-medium">{entry.day}</TableCell>
                        <TableCell>{entry.time}</TableCell>
                        <TableCell>{entry.course}</TableCell>
                        <TableCell>{entry.grade}</TableCell>
                        <TableCell>{entry.room}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Curriculum Progress</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {trainer.curriculumProgress.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No curriculum data
                </p>
              ) : (
                trainer.curriculumProgress.map((item, index) => (
                  <div key={index} className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">{item.course}</span>
                      <span className="text-muted-foreground">
                        {item.completed}/{item.total} topics
                      </span>
                    </div>
                    <Progress value={item.percentage} />
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Performance</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trainer.performanceData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="month" className="text-xs" />
                    <YAxis className="text-xs" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="lectures"
                      stroke="hsl(var(--primary))"
                      strokeWidth={2}
                    />
                    <Line
                      type="monotone"
                      dataKey="rating"
                      stroke="#f59e0b"
                      strokeWidth={2}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Lecture History</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Course</TableHead>
                    <TableHead>Topic</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {trainer.lectureHistory.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-muted-foreground">
                        No lecture history
                      </TableCell>
                    </TableRow>
                  ) : (
                    trainer.lectureHistory.map((lecture) => (
                      <TableRow key={lecture.id}>
                        <TableCell>{lecture.date}</TableCell>
                        <TableCell>{lecture.course}</TableCell>
                        <TableCell>{lecture.topic}</TableCell>
                        <TableCell>{lecture.duration} min</TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              lecture.status === "Completed"
                                ? "success"
                                : lecture.status === "Cancelled"
                                ? "destructive"
                                : "warning"
                            }
                          >
                            {lecture.status}
                          </Badge>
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
