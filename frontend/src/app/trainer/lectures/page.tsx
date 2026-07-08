"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  CheckCircle2,
  Loader2,
  Send,
  Search,
  ChevronDown,
  CalendarIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import axiosInstance from "@/lib/axios";
import { useAuth } from "@/lib/auth-context";

interface Topic {
  id: string;
  name: string;
  chapter: string;
  month: string;
  status?: string;
  gradeName?: string;
  orderIndex?: number;
}

interface ClassPeriod {
  id: string;
  period: string;
  startTime: string;
  endTime: string;
  course: string;
  grade: string;
  section: string;
  subject: string;
  gradeId?: string;
  courseId?: string;
  sectionId?: string;
}

interface LectureForm {
  classPeriodId: string;
  date: string;
  day: string;
  trainerName: string;
  course: string;
  section: string;
  subject: string;
  period: string;
  time: string;
  topicId: string;
  topicName: string;
  teachingMethod: string;
  homework: string;
  remarks: string;
  status: string;
  cancellationReason: string;
}

interface SubmittedLecture {
  classPeriodId: string;
  id: string;
  status: string;
  topicCovered?: string;
  teachingMethod?: string;
  homework?: string;
  cancellationReason?: string;
}

const teachingMethods = [
  "Lecture", "Demo", "Practical", "Group Activity",
  "Quiz", "Assignment", "Revision", "Test",
];

const lectureStatuses = [
  "Completed", "Partially Completed", "Cancelled",
  "Holiday", "Exam", "Sports", "Meeting", "Emergency", "Other",
];

const cancellationReasons = [
  "Personal Leave", "Sick Leave", "Emergency",
  "Administrative Work", "Training", "Other",
];

const daysOfWeek = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const MONTH_ORDER: Record<string, number> = {
  April: 1,
  May: 2,
  June: 3,
  July: 4,
  August: 5,
  September: 6,
  October: 7,
  November: 8,
  December: 9,
  January: 10,
  February: 11,
  March: 12,
};

const statusColors: Record<string, "success" | "warning" | "destructive" | "secondary"> = {
  Completed: "success",
  "Partially Completed": "warning",
  Cancelled: "destructive",
  Holiday: "secondary",
  Exam: "secondary",
  Sports: "secondary",
  Meeting: "secondary",
  Emergency: "destructive",
  Other: "secondary",
};

const initialForm: LectureForm = {
  classPeriodId: "",
  date: "",
  day: "",
  trainerName: "",
  course: "",
  section: "",
  subject: "",
  period: "",
  time: "",
  topicId: "",
  topicName: "",
  teachingMethod: "",
  homework: "",
  remarks: "",
  status: "",
  cancellationReason: "",
};

function TopicSearchDropdown({
  topics,
  selectedTopicId,
  nextRecommendedId,
  onSelect,
  searchQuery,
  onSearchChange,
}: {
  topics: Topic[];
  selectedTopicId: string;
  nextRecommendedId: string | null;
  onSelect: (topic: Topic) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filtered = topics.filter(
    (t) =>
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.chapter.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.month.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const grouped = filtered.reduce<Record<string, Topic[]>>((acc, t) => {
    const key = t.month || "Other";
    if (!acc[key]) acc[key] = [];
    acc[key].push(t);
    return acc;
  }, {});

  return (
    <div ref={ref} className="relative">
      <div
        className="flex h-10 w-full cursor-pointer items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-within:outline-none focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2"
        onClick={() => setOpen(!open)}
      >
        {selectedTopicId ? (
          <span className="font-medium">
            {topics.find((t) => t.id === selectedTopicId)?.name || "Select topic"}
          </span>
        ) : (
          <span className="text-muted-foreground">Search and select a topic...</span>
        )}
        <ChevronDown className="h-4 w-4 opacity-50" />
      </div>
      {open && (
        <div className="absolute z-50 mt-1 max-h-72 w-full overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-md">
          <div className="flex items-center border-b px-3">
            <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
            <input
              className="flex h-10 w-full bg-transparent py-2 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
              placeholder="Search topics..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              autoFocus
            />
          </div>
          <div className="overflow-y-auto max-h-56">
            {Object.keys(grouped).length === 0 ? (
              <div className="py-6 text-center text-sm text-muted-foreground">
                No topics found
              </div>
            ) : (
              Object.entries(grouped).map(([month, monthTopics]) => (
                <div key={month}>
                  <div className="px-3 py-1.5 text-xs font-semibold text-muted-foreground bg-muted/50">
                    {month}
                  </div>
                  {monthTopics.map((topic) => {
                    const isRecommended = topic.id === nextRecommendedId;
                    const isSelected = topic.id === selectedTopicId;
                    return (
                      <div
                        key={topic.id}
                        className={`flex cursor-pointer items-center justify-between px-3 py-2 text-sm hover:bg-accent ${
                          isSelected ? "bg-accent" : ""
                        }`}
                        onClick={() => {
                          onSelect(topic);
                          setOpen(false);
                        }}
                      >
                        <div className="min-w-0 flex-1">
                          <span className="block truncate font-medium">
                            {topic.name}
                          </span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {topic.chapter}
                          </span>
                        </div>
                        {isRecommended && (
                          <Badge variant="secondary" className="ml-2 shrink-0 text-[10px]">
                            Next
                          </Badge>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function TrainerLecturesPage() {
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [classPeriods, setClassPeriods] = useState<ClassPeriod[]>([]);
  const [submittedLectures, setSubmittedLectures] = useState<SubmittedLecture[]>([]);
  const [topicsPerClass, setTopicsPerClass] = useState<Record<string, Topic[]>>({});
  const [nextRecommendedPerClass, setNextRecommendedPerClass] = useState<Record<string, string | null>>({});
  const [forms, setForms] = useState<Record<string, LectureForm>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submittingAll, setSubmittingAll] = useState(false);
  const [searchQueries, setSearchQueries] = useState<Record<string, string>>({});

  const today = format(new Date(), "yyyy-MM-dd");
  const dayName = daysOfWeek[new Date(selectedDate).getDay()];

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [classesRes, submittedRes] = await Promise.all([
        axiosInstance.get(`/trainer/lectures/classes?date=${selectedDate}`),
        axiosInstance.get(`/trainer/lectures/submitted?date=${selectedDate}`),
      ]);

      // Handle both interceptor-unwrapped (body directly) and raw Axios (body in .data)
      const getList = (res: any, key: string): any[] => {
        const body = res?.data !== undefined ? res.data : res;
        if (Array.isArray(body)) return body;
        if (body?.[key] && Array.isArray(body[key])) return body[key];
        if (body?.data && Array.isArray(body.data)) return body.data;
        if (body?.classes && Array.isArray(body.classes)) return body.classes;
        if (body?.lectures && Array.isArray(body.lectures)) return body.lectures;
        return [];
      };

      const periods: ClassPeriod[] = getList(classesRes, 'classes').map((cp: any) => ({
        id: cp.id,
        period: cp.period || cp.periodNumber?.toString() || "",
        startTime: cp.startTime || "",
        endTime: cp.endTime || "",
        course: cp.course?.name || cp.course || "",
        grade: cp.grade?.name || cp.grade || "",
        section: cp.section?.name || cp.section || "",
        subject: cp.subject?.name || cp.subject || "",
        gradeId: cp.gradeId || cp.grade?.id,
        courseId: cp.courseId || cp.course?.id,
        sectionId: cp.sectionId || cp.section?.id,
      }));
      setClassPeriods(periods);
      setSubmittedLectures(getList(submittedRes, 'lectures'));

      const initialForms: Record<string, LectureForm> = {};
      periods.forEach((cp) => {
        initialForms[cp.id] = {
          ...initialForm,
          classPeriodId: cp.id,
          date: selectedDate,
          day: dayName,
          trainerName: user?.trainerProfile?.fullName || user?.email?.split('@')[0] || "",
          course: cp.course,
          section: cp.section,
          subject: cp.subject,
          period: cp.period,
          time: `${cp.startTime} - ${cp.endTime}`,
        };
      });
      setForms(initialForms);

      const topicsMap: Record<string, Topic[]> = {};
      const recommendedMap: Record<string, string | null> = {};

      const uniqueClasses = new Map<string, { gradeId: string; courseId: string; sectionId: string }>();
      for (const cp of periods) {
        if (cp.gradeId && cp.courseId && cp.sectionId) {
          const key = `${cp.gradeId}-${cp.courseId}-${cp.sectionId}`;
          if (!uniqueClasses.has(key)) {
            uniqueClasses.set(key, { gradeId: cp.gradeId, courseId: cp.courseId, sectionId: cp.sectionId });
          }
        }
      }

      await Promise.all(
        Array.from(uniqueClasses.values()).map(async (cls) => {
          try {
            const res = await axiosInstance.get(
              `/curriculum/topics-for-class?gradeId=${cls.gradeId}&courseId=${cls.courseId}&sectionId=${cls.sectionId}`
            );
            const body = res?.data !== undefined ? res.data : res;
            const rawTopics = Array.isArray(body) ? body : body?.topics || body?.data || [];
             const topicData: Topic[] = rawTopics.map((t: any) => ({
              id: t.id,
              name: t.topic || t.name || "",
              chapter: t.chapter || "",
              month: t.month || "",
              status: t.status === "COMPLETED" ? "Completed" : "Pending",
              gradeName: t.grade?.name || "",
              orderIndex: t.orderIndex,
            }));

            // Sort topics chronologically by academic year months
            const sortedTopicData = topicData.sort((a, b) => {
              const orderA = MONTH_ORDER[a.month] || 99;
              const orderB = MONTH_ORDER[b.month] || 99;
              if (orderA !== orderB) return orderA - orderB;
              return (a.orderIndex || 0) - (b.orderIndex || 0);
            });

            for (const cp of periods) {
              if (cp.gradeId === cls.gradeId && cp.courseId === cls.courseId && cp.sectionId === cls.sectionId) {
                topicsMap[cp.id] = sortedTopicData;
                const next = sortedTopicData.find((t) => t.status !== "Completed");
                recommendedMap[cp.id] = next ? next.id : null;
              }
            }
          } catch {
            void 0;
          }
        })
      );
      setTopicsPerClass(topicsMap);
      setNextRecommendedPerClass(recommendedMap);
    } catch {
      toast.error("Failed to load lecture data");
    } finally {
      setLoading(false);
    }
  }, [selectedDate, dayName, user]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const isSubmitted = (classPeriodId: string) =>
    submittedLectures.some((sl) => sl.classPeriodId === classPeriodId);

  const updateForm = (id: string, updates: Partial<LectureForm>) => {
    setForms((prev) => ({
      ...prev,
      [id]: { ...prev[id], ...updates },
    }));
  };

  const handleSubmit = async (classPeriodId: string) => {
    const form = forms[classPeriodId];
    if (!form?.topicId) {
      toast.error("Please select a topic");
      return;
    }
    if (!form?.status) {
      toast.error("Please select a status");
      return;
    }

    setSubmitting(true);
    try {
      await axiosInstance.post("/lectures/submit", {
        classPeriodId: form.classPeriodId,
        date: form.date,
        topicId: form.topicId,
        teachingMethod: form.teachingMethod,
        homework: form.homework,
        remarks: form.remarks,
        status: form.status,
        cancellationReason: form.status === "Cancelled" ? form.cancellationReason : undefined,
      });
      toast.success("Lecture submitted successfully");
      fetchData();
    } catch {
      toast.error("Failed to submit lecture");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitAll = async () => {
    const remaining = classPeriods.filter((cp) => !isSubmitted(cp.id));
    if (remaining.length === 0) {
      toast.error("No remaining lectures to submit");
      return;
    }

    const invalid = remaining.filter((cp) => !forms[cp.id]?.topicId || !forms[cp.id]?.status);
    if (invalid.length > 0) {
      toast.error(`Please fill topic and status for all remaining lectures`);
      return;
    }

    setSubmittingAll(true);
    try {
      await Promise.all(
        remaining.map((cp) => {
          const form = forms[cp.id];
          return axiosInstance.post("/lectures/submit", {
            classPeriodId: form.classPeriodId,
            date: form.date,
            topicId: form.topicId,
            teachingMethod: form.teachingMethod,
            homework: form.homework,
            remarks: form.remarks,
            status: form.status,
            cancellationReason: form.status === "Cancelled" ? form.cancellationReason : undefined,
          });
        })
      );
      toast.success("All remaining lectures submitted successfully");
      fetchData();
    } catch {
      toast.error("Failed to submit some lectures");
    } finally {
      setSubmittingAll(false);
    }
  };

  const remainingCount = classPeriods.filter((cp) => !isSubmitted(cp.id)).length;

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.08 },
    },
  };

  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Record Lectures</h1>
          <p className="text-sm text-muted-foreground">
            Record and submit daily lecture details
          </p>
        </div>
        {remainingCount > 0 && (
          <Button onClick={handleSubmitAll} disabled={submittingAll}>
            {submittingAll ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Send className="mr-2 h-4 w-4" />
            )}
            Submit All Remaining ({remainingCount})
          </Button>
        )}
      </div>

      <div className="flex items-center gap-2">
        <CalendarIcon className="h-4 w-4 text-muted-foreground" />
        <Input
          type="date"
          className="w-44"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          max={today}
        />
        <span className="text-sm text-muted-foreground">{dayName}</span>
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <div className="h-5 w-48 animate-pulse rounded bg-muted" />
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="h-10 animate-pulse rounded bg-muted" />
                  <div className="h-10 animate-pulse rounded bg-muted" />
                  <div className="h-10 animate-pulse rounded bg-muted" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : classPeriods.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <p className="text-lg font-medium text-muted-foreground">
              No classes scheduled for this date
            </p>
            <p className="text-sm text-muted-foreground">
              Select a different date or check your timetable
            </p>
          </CardContent>
        </Card>
      ) : (
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="space-y-4"
        >
          {classPeriods.map((cp) => {
            const submitted = isSubmitted(cp.id);
            const form = forms[cp.id] || initialForm;
            const submittedData = submittedLectures.find(
              (sl) => sl.classPeriodId === cp.id
            );

            return (
              <motion.div key={cp.id} variants={cardVariants}>
                <Card className={submitted ? "border-emerald-200 dark:border-emerald-800" : ""}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                            submitted
                              ? "bg-emerald-100 text-emerald-600 dark:bg-emerald-900 dark:text-emerald-300"
                              : "bg-primary/10 text-primary"
                          }`}
                        >
                          {submitted ? (
                            <CheckCircle2 className="h-5 w-5" />
                          ) : (
                            <span className="text-sm font-bold">{cp.period}</span>
                          )}
                        </div>
                        <div>
                          <CardTitle className="text-base">
                            Period {cp.period} - {cp.subject}
                          </CardTitle>
                          <p className="text-sm text-muted-foreground">
                            {cp.course} &middot; Grade {cp.grade} {cp.section} &middot;{" "}
                            {cp.startTime} - {cp.endTime}
                          </p>
                        </div>
                      </div>
                      {submitted && submittedData && (
                        <Badge
                          variant={
                            (statusColors[submittedData.status] as
                              | "success"
                              | "warning"
                              | "destructive"
                              | "secondary") || "secondary"
                          }
                        >
                          {submittedData.status}
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  {!submitted ? (
                    <CardContent className="space-y-4">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                          <Label>Topic Covered *</Label>
                          <TopicSearchDropdown
                            topics={topicsPerClass[cp.id] || []}
                            selectedTopicId={form.topicId}
                            nextRecommendedId={nextRecommendedPerClass[cp.id] || null}
                            onSelect={(topic) =>
                              updateForm(cp.id, {
                                topicId: topic.id,
                                topicName: topic.name,
                              })
                            }
                            searchQuery={searchQueries[cp.id] || ""}
                            onSearchChange={(q) =>
                              setSearchQueries((prev) => ({
                                ...prev,
                                [cp.id]: q,
                              }))
                            }
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Teaching Method</Label>
                          <Select
                            value={form.teachingMethod}
                            onValueChange={(v) =>
                              updateForm(cp.id, { teachingMethod: v })
                            }
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select method" />
                            </SelectTrigger>
                            <SelectContent>
                              {teachingMethods.map((m) => (
                                <SelectItem key={m} value={m}>
                                  {m}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                          <Label>Status *</Label>
                          <Select
                            value={form.status}
                            onValueChange={(v) =>
                              updateForm(cp.id, { status: v })
                            }
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                            <SelectContent>
                              {lectureStatuses.map((s) => (
                                <SelectItem key={s} value={s}>
                                  {s}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        {form.status === "Cancelled" && (
                          <div className="space-y-2">
                            <Label>Cancellation Reason *</Label>
                            <Select
                              value={form.cancellationReason}
                              onValueChange={(v) =>
                                updateForm(cp.id, {
                                  cancellationReason: v,
                                })
                              }
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select reason" />
                              </SelectTrigger>
                              <SelectContent>
                                {cancellationReasons.map((r) => (
                                  <SelectItem key={r} value={r}>
                                    {r}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        )}
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                          <Label>Homework (Optional)</Label>
                          <textarea
                            className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                            value={form.homework}
                            onChange={(e) =>
                              updateForm(cp.id, { homework: e.target.value })
                            }
                            placeholder="Enter homework details..."
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Remarks (Optional)</Label>
                          <textarea
                            className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                            value={form.remarks}
                            onChange={(e) =>
                              updateForm(cp.id, { remarks: e.target.value })
                            }
                            placeholder="Any additional remarks..."
                          />
                        </div>
                      </div>

                      <div className="flex justify-end">
                        <Button
                          onClick={() => handleSubmit(cp.id)}
                          disabled={submitting || !form.topicId || !form.status}
                        >
                          {submitting ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          ) : (
                            <CheckCircle2 className="mr-2 h-4 w-4" />
                          )}
                          Submit Lecture
                        </Button>
                      </div>
                    </CardContent>
                  ) : (
                    <CardContent>
                      <div className="grid gap-4 sm:grid-cols-3">
                        {submittedData?.status === "Cancelled" ? (
                          <div className="col-span-3">
                            <p className="text-xs text-muted-foreground">Cancellation Reason</p>
                            <p className="text-sm font-medium text-destructive">
                              {submittedData?.cancellationReason || "N/A"}
                            </p>
                          </div>
                        ) : (
                          <>
                            <div>
                              <p className="text-xs text-muted-foreground">Topic</p>
                              <p className="text-sm font-medium">
                                {submittedData?.topicCovered || "N/A"}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground">
                                Teaching Method
                              </p>
                              <p className="text-sm font-medium">
                                {submittedData?.teachingMethod || "N/A"}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground">
                                Homework
                              </p>
                              <p className="text-sm font-medium">
                                {submittedData?.homework || "None"}
                              </p>
                            </div>
                          </>
                        )}
                      </div>
                    </CardContent>
                  )}
                </Card>
              </motion.div>
            );
          })}
        </motion.div>
      )}
    </motion.div>
  );
}
