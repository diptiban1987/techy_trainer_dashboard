"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Search, BookOpen, Loader2, Lightbulb } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import axiosInstance from "@/lib/axios";

interface CurriculumTopic {
  id: string;
  name: string;
  chapter: string;
  month: string;
  requiredPeriods: number;
  status: "Pending" | "Completed" | "Skipped" | "Cancelled" | "Revision";
}

interface CurriculumData {
  progress: number;
  stats: {
    totalTopics: number;
    completed: number;
    pending: number;
    skipped: number;
    cancelled: number;
  };
  topics: CurriculumTopic[];
  nextRecommendedId: string | null;
}

const months = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const statusColors: Record<string, "success" | "secondary" | "destructive" | "warning" | "default"> = {
  Completed: "success",
  Pending: "secondary",
  Skipped: "warning",
  Cancelled: "destructive",
  Revision: "default",
};

const statusDotColors: Record<string, string> = {
  Completed: "bg-emerald-500",
  Pending: "bg-slate-300 dark:bg-slate-600",
  Skipped: "bg-amber-500",
  Cancelled: "bg-destructive",
  Revision: "bg-blue-500",
};

export default function TrainerCurriculumPage() {
  const [data, setData] = useState<CurriculumData>({
    progress: 0,
    stats: { totalTopics: 0, completed: 0, pending: 0, skipped: 0, cancelled: 0 },
    topics: [],
    nextRecommendedId: null,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [monthFilter, setMonthFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const fetchCurriculum = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.append("search", search);
      if (monthFilter !== "all") params.append("month", monthFilter);
      if (statusFilter !== "all") params.append("status", statusFilter);

      const response = await axiosInstance.get(`/trainer/curriculum?${params.toString()}`);
      const result = response.data;
      setData({
        progress: result.progress || 0,
        stats: result.stats || { totalTopics: 0, completed: 0, pending: 0, skipped: 0, cancelled: 0 },
        topics: result.topics || result.data || [],
        nextRecommendedId: result.nextRecommendedId || null,
      });
    } catch {
      toast.error("Failed to fetch curriculum");
    } finally {
      setLoading(false);
    }
  }, [search, monthFilter, statusFilter]);

  useEffect(() => {
    fetchCurriculum();
  }, [fetchCurriculum]);

  const groupedTopics = data.topics.reduce<Record<string, CurriculumTopic[]>>((acc, t) => {
    const key = t.month || "Other";
    if (!acc[key]) acc[key] = [];
    acc[key].push(t);
    return acc;
  }, {});

  const monthOrder = [...months, "Other"];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Curriculum Progress</h1>
        <p className="text-sm text-muted-foreground">
          Track your teaching progress against the curriculum
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-5">
        <Card className="md:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">
              Overall Progress
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-4xl font-bold">{data.progress}%</span>
              <BookOpen className="h-8 w-8 text-primary/40" />
            </div>
            <Progress value={data.progress} className="h-3" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">
              Total Topics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.stats.totalTopics}</div>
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
              {data.stats.completed}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">
              Pending
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-muted-foreground">
              {data.stats.pending}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-5">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">
              Skipped
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-500">
              {data.stats.skipped}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">
              Cancelled
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">
              {data.stats.cancelled}
            </div>
          </CardContent>
        </Card>
        <Card className="md:col-span-3">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">
              Legend
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-4">
              {Object.entries(statusDotColors).map(([status, color]) => (
                <div key={status} className="flex items-center gap-2">
                  <div className={`h-3 w-3 rounded-full ${color}`} />
                  <span className="text-sm">{status}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search topics..."
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <Select
                value={monthFilter}
                onValueChange={setMonthFilter}
              >
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="Month" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Months</SelectItem>
                  {months.map((m) => (
                    <SelectItem key={m} value={m}>{m}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={statusFilter}
                onValueChange={setStatusFilter}
              >
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="Pending">Pending</SelectItem>
                  <SelectItem value="Completed">Completed</SelectItem>
                  <SelectItem value="Skipped">Skipped</SelectItem>
                  <SelectItem value="Cancelled">Cancelled</SelectItem>
                  <SelectItem value="Revision">Revision</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : data.topics.length === 0 ? (
            <div className="py-10 text-center text-muted-foreground">
              No curriculum topics found
            </div>
          ) : (
            <div className="space-y-6">
              {monthOrder
                .filter((m) => groupedTopics[m])
                .map((month) => (
                  <div key={month}>
                    <h3 className="mb-3 text-sm font-semibold text-muted-foreground">
                      {month}
                    </h3>
                    <div className="space-y-2">
                      {groupedTopics[month].map((topic) => {
                        const isRecommended = topic.id === data.nextRecommendedId;
                        return (
                          <div
                            key={topic.id}
                            className={`flex items-center justify-between rounded-lg border p-3 transition-colors hover:bg-accent/50 ${
                              isRecommended
                                ? "border-primary/30 bg-primary/5"
                                : ""
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <div
                                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                                    statusDotColors[topic.status] || "bg-slate-300"
                                  }`}
                                />
                                <span className="truncate text-sm font-medium">
                                  {topic.name}
                                </span>
                                {isRecommended && (
                                  <Badge variant="secondary" className="text-[10px]">
                                    <Lightbulb className="mr-1 h-3 w-3" />
                                    Next
                                  </Badge>
                                )}
                              </div>
                              <p className="mt-0.5 text-xs text-muted-foreground">
                                {topic.chapter}
                              </p>
                            </div>
                            <div className="flex items-center gap-3 ml-4">
                              <span className="text-xs text-muted-foreground whitespace-nowrap">
                                {topic.requiredPeriods} period{topic.requiredPeriods !== 1 ? "s" : ""}
                              </span>
                              <Badge
                                variant={
                                  (statusColors[topic.status] as
                                    | "success"
                                    | "secondary"
                                    | "destructive"
                                    | "warning"
                                    | "default") || "secondary"
                                }
                              >
                                {topic.status}
                              </Badge>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
