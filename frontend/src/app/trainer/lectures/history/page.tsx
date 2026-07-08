"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  Search,
  Eye,
  Download,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Calendar,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import axiosInstance from "@/lib/axios";

interface Lecture {
  id: string;
  date: string;
  day: string;
  period: string;
  course: string;
  section: string;
  subject: string;
  topic: string;
  teachingMethod: string;
  homework: string;
  remarks: string;
  status: string;
  cancellationReason?: string;
  createdAt: string;
}

interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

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

export default function LectureHistoryPage() {
  const [lectures, setLectures] = useState<Lecture[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedLecture, setSelectedLecture] = useState<Lecture | null>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);

  const fetchLectures = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append("page", pagination.page.toString());
      params.append("limit", pagination.limit.toString());
      if (search) params.append("search", search);
      if (statusFilter !== "all") params.append("status", statusFilter);
      if (dateFrom) params.append("dateFrom", dateFrom);
      if (dateTo) params.append("dateTo", dateTo);

      const response = await axiosInstance.get(`/trainer/lectures?${params.toString()}`);
      setLectures(response.data.lectures || response.data.data || []);
      setPagination((prev) => ({
        ...prev,
        total: response.data.total || 0,
        totalPages: response.data.totalPages || 0,
      }));
    } catch {
      toast.error("Failed to fetch lecture history");
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, search, statusFilter, dateFrom, dateTo]);

  useEffect(() => {
    fetchLectures();
  }, [fetchLectures]);

  const handleExport = async (format: "pdf" | "excel") => {
    try {
      const params = new URLSearchParams();
      if (dateFrom) params.append("dateFrom", dateFrom);
      if (dateTo) params.append("dateTo", dateTo);
      if (statusFilter !== "all") params.append("status", statusFilter);

      const response = await axiosInstance.get(
        `/trainer/lectures/export/${format}?${params.toString()}`,
        { responseType: "blob" }
      );
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `lecture-history-${new Date().toISOString().split("T")[0]}.${format === "pdf" ? "pdf" : "xlsx"}`
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success(`Exported as ${format.toUpperCase()}`);
    } catch {
      toast.error("Failed to export lectures");
    }
  };

  const openViewDialog = (lecture: Lecture) => {
    setSelectedLecture(lecture);
    setViewDialogOpen(true);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Lecture History</h1>
          <p className="text-sm text-muted-foreground">
            View and export your past lecture records
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => handleExport("pdf")}>
            <Download className="mr-2 h-4 w-4" />
            PDF
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleExport("excel")}>
            <Download className="mr-2 h-4 w-4" />
            Excel
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by course, topic..."
                className="pl-9"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPagination((prev) => ({ ...prev, page: 1 }));
                }}
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <Input
                  type="date"
                  className="w-36"
                  value={dateFrom}
                  onChange={(e) => {
                    setDateFrom(e.target.value);
                    setPagination((prev) => ({ ...prev, page: 1 }));
                  }}
                />
                <span className="text-muted-foreground">-</span>
                <Input
                  type="date"
                  className="w-36"
                  value={dateTo}
                  onChange={(e) => {
                    setDateTo(e.target.value);
                    setPagination((prev) => ({ ...prev, page: 1 }));
                  }}
                />
              </div>
              <Select
                value={statusFilter}
                onValueChange={(value) => {
                  setStatusFilter(value);
                  setPagination((prev) => ({ ...prev, page: 1 }));
                }}
              >
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="Completed">Completed</SelectItem>
                  <SelectItem value="Partially Completed">Partially Completed</SelectItem>
                  <SelectItem value="Cancelled">Cancelled</SelectItem>
                  <SelectItem value="Holiday">Holiday</SelectItem>
                  <SelectItem value="Exam">Exam</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Day</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Course</TableHead>
                <TableHead>Section</TableHead>
                <TableHead>Topic</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-14">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-10">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />
                  </TableCell>
                </TableRow>
              ) : lectures.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-10 text-muted-foreground">
                    No lectures found
                  </TableCell>
                </TableRow>
              ) : (
                lectures.map((lecture) => (
                  <TableRow
                    key={lecture.id}
                    className="cursor-pointer"
                    onClick={() => openViewDialog(lecture)}
                  >
                    <TableCell>{lecture.date}</TableCell>
                    <TableCell>{lecture.day}</TableCell>
                    <TableCell>{lecture.period}</TableCell>
                    <TableCell className="font-medium">{lecture.course}</TableCell>
                    <TableCell>{lecture.section}</TableCell>
                    <TableCell className="max-w-[200px] truncate">
                      {lecture.topic}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          (statusColors[lecture.status] as
                            | "success"
                            | "warning"
                            | "destructive"
                            | "secondary") || "secondary"
                        }
                      >
                        {lecture.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => {
                          e.stopPropagation();
                          openViewDialog(lecture);
                        }}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <p className="text-sm text-muted-foreground">
                Page {pagination.page} of {pagination.totalPages}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  disabled={pagination.page <= 1}
                  onClick={() =>
                    setPagination((prev) => ({ ...prev, page: prev.page - 1 }))
                  }
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() =>
                    setPagination((prev) => ({ ...prev, page: prev.page + 1 }))
                  }
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Lecture Details</DialogTitle>
            <DialogDescription>
              {selectedLecture?.course} - {selectedLecture?.topic}
            </DialogDescription>
          </DialogHeader>
          {selectedLecture && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Date</p>
                  <p className="font-medium">{selectedLecture.date}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Day</p>
                  <p className="font-medium">{selectedLecture.day}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Period</p>
                  <p className="font-medium">{selectedLecture.period}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Status</p>
                  <Badge
                    variant={
                      (statusColors[selectedLecture.status] as
                        | "success"
                        | "warning"
                        | "destructive"
                        | "secondary") || "secondary"
                    }
                  >
                    {selectedLecture.status}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Course</p>
                  <p className="font-medium">{selectedLecture.course}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Section</p>
                  <p className="font-medium">{selectedLecture.section}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Subject</p>
                  <p className="font-medium">{selectedLecture.subject}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Topic</p>
                  <p className="font-medium">{selectedLecture.topic}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Teaching Method</p>
                  <p className="font-medium">
                    {selectedLecture.teachingMethod || "N/A"}
                  </p>
                </div>
                {selectedLecture.cancellationReason && (
                  <div>
                    <p className="text-sm text-muted-foreground">
                      Cancellation Reason
                    </p>
                    <p className="font-medium">
                      {selectedLecture.cancellationReason}
                    </p>
                  </div>
                )}
              </div>
              {selectedLecture.homework && (
                <div>
                  <p className="text-sm text-muted-foreground">Homework</p>
                  <p className="text-sm mt-1">{selectedLecture.homework}</p>
                </div>
              )}
              {selectedLecture.remarks && (
                <div>
                  <p className="text-sm text-muted-foreground">Remarks</p>
                  <p className="text-sm mt-1">{selectedLecture.remarks}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
