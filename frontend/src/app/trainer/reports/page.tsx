"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  Download,
  Loader2,
  Eye,
  FileText,
  FileSpreadsheet,
  FileDown,
  Calendar,
  BarChart3,
  BookOpen,
  CheckCircle2,
  XCircle,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import axiosInstance from "@/lib/axios";
import { useAuth } from "@/lib/auth-context";

interface ReportSummary {
  totalLectures: number;
  completed: number;
  partiallyCompleted: number;
  cancelled: number;
  curriculumCompletion: number;
}

interface LectureRow {
  id: string;
  date: string;
  day: string;
  status: string;
  topicCovered?: string;
  teachingMethod?: string;
  timetable?: {
    course?: { name: string };
    grade?: { name: string };
    section?: { name: string };
    periodNumber?: number;
  };
}

interface PreviewData {
  trainer?: { name: string; employeeId?: string };
  summary: ReportSummary;
  lectures: LectureRow[];
  curriculumProgress?: { total: number; completed: number; pending: number };
}

const reportPeriodTypes = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "quarterly", label: "Quarterly" },
  { value: "yearly", label: "Yearly" },
];

const statusVariants: Record<string, "success" | "warning" | "destructive" | "secondary"> = {
  COMPLETED: "success",
  PARTIALLY_COMPLETED: "warning",
  CANCELLED: "destructive",
};

const statusLabel: Record<string, string> = {
  COMPLETED: "Completed",
  PARTIALLY_COMPLETED: "Partial",
  CANCELLED: "Cancelled",
};

export default function TrainerReportsPage() {
  const { user } = useAuth();
  const [reportType, setReportType] = useState("monthly");
  const [dateFrom, setDateFrom] = useState(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString()
      .split("T")[0]
  );
  const [dateTo, setDateTo] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [format, setFormat] = useState("pdf");
  const [generating, setGenerating] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [preview, setPreview] = useState<PreviewData | null>(null);

  const trainerId = user?.trainerProfile?.id;

  const handlePeriodChange = (value: string) => {
    setReportType(value);
    const now = new Date();
    let from: Date;
    switch (value) {
      case "daily":
        from = now;
        break;
      case "weekly": {
        from = new Date(now);
        const d = from.getDay();
        from.setDate(from.getDate() - (d === 0 ? 6 : d - 1));
        break;
      }
      case "monthly":
        from = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      case "quarterly":
        from = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1);
        break;
      case "yearly":
        from = new Date(now.getFullYear(), 0, 1);
        break;
      default:
        from = new Date(now.getFullYear(), now.getMonth(), 1);
    }
    setDateFrom(from.toISOString().split("T")[0]);
    setDateTo(now.toISOString().split("T")[0]);
    setPreview(null);
  };

  const handlePreview = useCallback(async () => {
    if (!trainerId) return;
    setPreviewLoading(true);
    try {
      const res = await axiosInstance.get(`/reports/trainer/${trainerId}`, {
        params: { dateFrom, dateTo, format: "json" },
      });
      const body = res?.data !== undefined ? res.data : res;
      setPreview(body);
    } catch {
      toast.error("Failed to load report preview");
    } finally {
      setPreviewLoading(false);
    }
  }, [trainerId, dateFrom, dateTo]);

  useEffect(() => {
    if (trainerId) handlePreview();
  }, [trainerId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleGenerate = async () => {
    if (!trainerId) {
      toast.error("Trainer profile not found");
      return;
    }
    setGenerating(true);
    try {
      const res = await axiosInstance.get(`/reports/trainer/${trainerId}`, {
        params: { dateFrom, dateTo, format: format.toLowerCase() },
        responseType: "blob",
      });
      const blob = new Blob([res.data]);
      const ext = format.toLowerCase() === "excel" ? "xlsx" : format.toLowerCase();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `report-${dateFrom}-to-${dateTo}.${ext}`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success("Report downloaded successfully!");
    } catch {
      toast.error("Failed to generate report");
    } finally {
      setGenerating(false);
    }
  };

  const statCards = preview
    ? [
        { label: "Total Lectures", value: preview.summary.totalLectures, icon: BookOpen, color: "text-blue-500" },
        { label: "Completed", value: preview.summary.completed, icon: CheckCircle2, color: "text-emerald-500" },
        { label: "Cancelled", value: preview.summary.cancelled, icon: XCircle, color: "text-red-500" },
        { label: "Partial", value: preview.summary.partiallyCompleted, icon: Clock, color: "text-amber-500" },
        { label: "Curriculum Done", value: `${preview.summary.curriculumCompletion}%`, icon: BarChart3, color: "text-purple-500" },
        { label: "Topics Covered", value: preview.curriculumProgress?.completed ?? "-", icon: FileText, color: "text-sky-500" },
      ]
    : [];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Reports</h1>
        <p className="text-sm text-muted-foreground">View and download your teaching activity reports</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Generate Report</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2">
              <Label>Period Type</Label>
              <Select value={reportType} onValueChange={handlePeriodChange}>
                <SelectTrigger><SelectValue placeholder="Select period" /></SelectTrigger>
                <SelectContent>
                  {reportPeriodTypes.map((rt) => (
                    <SelectItem key={rt.value} value={rt.value}>{rt.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>From Date</Label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input type="date" className="pl-9" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPreview(null); }} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>To Date</Label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input type="date" className="pl-9" value={dateTo} max={new Date().toISOString().split("T")[0]} onChange={(e) => { setDateTo(e.target.value); setPreview(null); }} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Download Format</Label>
              <Select value={format} onValueChange={setFormat}>
                <SelectTrigger><SelectValue placeholder="Select format" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pdf"><div className="flex items-center gap-2"><FileText className="h-4 w-4" /> PDF</div></SelectItem>
                  <SelectItem value="excel"><div className="flex items-center gap-2"><FileSpreadsheet className="h-4 w-4" /> Excel</div></SelectItem>
                  <SelectItem value="csv"><div className="flex items-center gap-2"><FileDown className="h-4 w-4" /> CSV</div></SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center gap-2 mt-6">
            <Button onClick={handleGenerate} disabled={generating || !trainerId}>
              {generating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
              {generating ? "Generating..." : "Download Report"}
            </Button>
            <Button variant="outline" onClick={handlePreview} disabled={previewLoading || !trainerId}>
              {previewLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Eye className="mr-2 h-4 w-4" />}
              Refresh Preview
            </Button>
          </div>
        </CardContent>
      </Card>

      {previewLoading && !preview ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      ) : preview ? (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {statCards.map((s) => (
              <Card key={s.label}>
                <CardContent className="flex items-center gap-4 p-5">
                  <div className={`rounded-full bg-muted p-3 ${s.color}`}>
                    <s.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">{s.label}</p>
                    <p className="text-2xl font-bold">{s.value}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <BookOpen className="h-5 w-5" />
                Lecture Details ({dateFrom} → {dateTo})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {preview.lectures.length === 0 ? (
                <p className="text-center text-sm text-muted-foreground py-10">No lectures recorded in this period</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Day</TableHead>
                      <TableHead>Period</TableHead>
                      <TableHead>Course</TableHead>
                      <TableHead>Grade / Section</TableHead>
                      <TableHead>Topic Covered</TableHead>
                      <TableHead>Method</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {preview.lectures.map((lec) => (
                      <TableRow key={lec.id}>
                        <TableCell className="whitespace-nowrap text-sm">
                          {new Date(lec.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                        </TableCell>
                        <TableCell>{lec.day}</TableCell>
                        <TableCell>{lec.timetable?.periodNumber ?? "-"}</TableCell>
                        <TableCell>{lec.timetable?.course?.name ?? "-"}</TableCell>
                        <TableCell>
                          {lec.timetable?.grade?.name
                            ? `Grade ${lec.timetable.grade.name} ${lec.timetable.section?.name ?? ""}`
                            : "-"}
                        </TableCell>
                        <TableCell className="max-w-[180px] truncate">{lec.topicCovered ?? "-"}</TableCell>
                        <TableCell>{lec.teachingMethod ?? "-"}</TableCell>
                        <TableCell>
                          <Badge variant={statusVariants[lec.status] ?? "secondary"}>
                            {statusLabel[lec.status] ?? lec.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </motion.div>
      ) : null}
    </motion.div>
  );
}
