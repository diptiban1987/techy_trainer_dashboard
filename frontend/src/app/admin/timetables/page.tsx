"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  Search,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Loader2,
  Eye,
  ChevronLeft,
  ChevronRight,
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
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import axiosInstance from "@/lib/axios";

interface TimetableEntry {
  id: string;
  day: string;
  periodNumber: number;
  startTime: string;
  endTime: string;
  course: string | { name: string };
  grade: string | { name: string };
  section: string | { name: string };
  subject: string | { name: string };
  trainerProfile: any;
  remarks?: string;
  status: string;
  adminRemarks?: string;
  isLocked?: boolean;
}

interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const getName = (v: string | { name: string } | undefined) => {
  if (!v) return "";
  return typeof v === "string" ? v : v.name;
};

const getStatusLabel = (s: string) => {
  switch (s) {
    case "PENDING": return "Pending";
    case "APPROVED": return "Approved";
    case "REJECTED": return "Rejected";
    case "RETURNED": return "Returned";
    default: return s;
  }
};

const statusColors: Record<string, "warning" | "success" | "destructive" | "secondary"> = {
  Pending: "warning",
  Approved: "success",
  Rejected: "destructive",
  Returned: "secondary",
};

export default function TimetablesPage() {
  const [timetables, setTimetables] = useState<TimetableEntry[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dayFilter, setDayFilter] = useState("all");
  const [selectedTimetable, setSelectedTimetable] = useState<TimetableEntry | null>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<"approve" | "reject" | "return" | null>(null);
  const [remarks, setRemarks] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const fetchTimetables = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append("page", pagination.page.toString());
      params.append("limit", pagination.limit.toString());
      if (statusFilter !== "all") params.append("status", statusFilter);
      if (dayFilter !== "all") params.append("day", dayFilter);

      const response = await axiosInstance.get(`/timetables?${params.toString()}`);
      const body = response.data !== undefined ? response.data : response;
      const list = Array.isArray(body.data) ? body.data : [];
      setTimetables(list);
      setPagination((prev) => ({
        ...prev,
        total: body.pagination?.total || 0,
        totalPages: body.pagination?.totalPages || 0,
      }));
    } catch {
      toast.error("Failed to fetch timetables");
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, statusFilter, dayFilter]);

  useEffect(() => {
    fetchTimetables();
  }, [fetchTimetables]);

  const handleAction = async () => {
    if (!selectedTimetable || !confirmAction) return;
    setActionLoading(true);
    try {
      if (confirmAction === "approve") {
        await axiosInstance.post(`/timetables/${selectedTimetable.id}/approve`);
      } else if (confirmAction === "reject") {
        await axiosInstance.post(`/timetables/${selectedTimetable.id}/reject`, { remarks });
      } else {
        await axiosInstance.post(`/timetables/${selectedTimetable.id}/return`, { remarks });
      }
      toast.success(
        `Timetable ${confirmAction === "approve" ? "approved" : confirmAction === "reject" ? "rejected" : "returned for correction"}`
      );
      setConfirmDialogOpen(false);
      setSelectedTimetable(null);
      setConfirmAction(null);
      setRemarks("");
      fetchTimetables();
    } catch {
      toast.error(`Failed to ${confirmAction} timetable`);
    } finally {
      setActionLoading(false);
    }
  };

  const openViewDialog = (timetable: TimetableEntry) => {
    setSelectedTimetable(timetable);
    setViewDialogOpen(true);
  };

  const openConfirmDialog = (timetable: TimetableEntry, action: "approve" | "reject" | "return") => {
    setSelectedTimetable(timetable);
    setConfirmAction(action);
    setRemarks("");
    setConfirmDialogOpen(true);
  };

  const days = [
    "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday",
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Timetable Approval</h1>
        <p className="text-sm text-muted-foreground">
          Review and manage trainer timetables
        </p>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-2 flex-wrap">
              <Select
                value={dayFilter}
                onValueChange={(value) => {
                  setDayFilter(value);
                  setPagination((prev) => ({ ...prev, page: 1 }));
                }}
              >
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="Day" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Days</SelectItem>
                  {days.map((day) => (
                    <SelectItem key={day} value={day}>{day}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={statusFilter}
                onValueChange={(value) => {
                  setStatusFilter(value);
                  setPagination((prev) => ({ ...prev, page: 1 }));
                }}
              >
                <SelectTrigger className="w-36">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="PENDING">Pending</SelectItem>
                  <SelectItem value="APPROVED">Approved</SelectItem>
                  <SelectItem value="REJECTED">Rejected</SelectItem>
                  <SelectItem value="RETURNED">Returned</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Trainer</TableHead>
                <TableHead>Day</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Time</TableHead>
                <TableHead>Course</TableHead>
                <TableHead>Grade</TableHead>
                <TableHead>Section</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-32">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-10">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />
                  </TableCell>
                </TableRow>
              ) : timetables.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-10 text-muted-foreground">
                    No timetables found
                  </TableCell>
                </TableRow>
              ) : (
                timetables.map((tt) => (
                  <TableRow key={tt.id}>
                    <TableCell className="font-medium">
                      {tt.trainerProfile?.user?.name || tt.trainerProfile?.id || "N/A"}
                    </TableCell>
                    <TableCell>{tt.day}</TableCell>
                    <TableCell>{tt.periodNumber}</TableCell>
                    <TableCell>{tt.startTime} - {tt.endTime}</TableCell>
                    <TableCell>{getName(tt.course)}</TableCell>
                    <TableCell>{getName(tt.grade)}</TableCell>
                    <TableCell>{getName(tt.section)}</TableCell>
                    <TableCell>
                      <Badge variant={statusColors[getStatusLabel(tt.status)]}>{getStatusLabel(tt.status)}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openViewDialog(tt)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        {getStatusLabel(tt.status) === "Pending" && (
                          <>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-emerald-500"
                              onClick={() => openConfirmDialog(tt, "approve")}
                            >
                              <CheckCircle2 className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-destructive"
                              onClick={() => openConfirmDialog(tt, "reject")}
                            >
                              <XCircle className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-amber-500"
                              onClick={() => openConfirmDialog(tt, "return")}
                            >
                              <RotateCcw className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                      </div>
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
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Timetable Details</DialogTitle>
            <DialogDescription>
              {selectedTimetable?.day} - Period {selectedTimetable?.periodNumber}
            </DialogDescription>
          </DialogHeader>
          {selectedTimetable && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Trainer</p>
                  <p className="font-medium">
                    {selectedTimetable.trainerProfile?.user?.name || selectedTimetable.trainerProfile?.id || "N/A"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Status</p>
                  <Badge variant={statusColors[getStatusLabel(selectedTimetable.status)]}>
                    {getStatusLabel(selectedTimetable.status)}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Day</p>
                  <p className="font-medium">{selectedTimetable.day}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Time</p>
                  <p className="font-medium">{selectedTimetable.startTime} - {selectedTimetable.endTime}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Course</p>
                  <p className="font-medium">{getName(selectedTimetable.course)}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Grade</p>
                  <p className="font-medium">{getName(selectedTimetable.grade)}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Section</p>
                  <p className="font-medium">{getName(selectedTimetable.section)}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Period</p>
                  <p className="font-medium">{selectedTimetable.periodNumber}</p>
                </div>
              </div>
              {selectedTimetable.remarks && (
                <div>
                  <p className="text-sm text-muted-foreground">Remarks</p>
                  <p className="font-medium">{selectedTimetable.remarks}</p>
                </div>
              )}
              {getStatusLabel(selectedTimetable.status) === "Pending" && (
                <div className="flex gap-2 pt-4">
                  <Button
                    className="flex-1"
                    onClick={() => {
                      setViewDialogOpen(false);
                      openConfirmDialog(selectedTimetable, "approve");
                    }}
                  >
                    <CheckCircle2 className="mr-2 h-4 w-4" />
                    Approve
                  </Button>
                  <Button
                    variant="destructive"
                    className="flex-1"
                    onClick={() => {
                      setViewDialogOpen(false);
                      openConfirmDialog(selectedTimetable, "reject");
                    }}
                  >
                    <XCircle className="mr-2 h-4 w-4" />
                    Reject
                  </Button>
                  <Button
                    variant="secondary"
                    className="flex-1"
                    onClick={() => {
                      setViewDialogOpen(false);
                      openConfirmDialog(selectedTimetable, "return");
                    }}
                  >
                    <RotateCcw className="mr-2 h-4 w-4" />
                    Return
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmDialogOpen} onOpenChange={setConfirmDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmAction === "approve"
                ? "Approve Timetable"
                : confirmAction === "reject"
                ? "Reject Timetable"
                : "Return Timetable"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmAction === "approve"
                ? "Are you sure you want to approve this timetable entry?"
                : confirmAction === "reject"
                ? "Are you sure you want to reject this timetable entry?"
                : "Are you sure you want to return this timetable entry for correction?"}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {(confirmAction === "reject" || confirmAction === "return") && (
            <div className="space-y-2">
              <label className="text-sm font-medium">Remarks</label>
              <textarea
                className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                placeholder="Enter remarks for the trainer..."
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
              />
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleAction}
              disabled={actionLoading}
              className={
                confirmAction === "approve"
                  ? "bg-emerald-500 hover:bg-emerald-600"
                  : confirmAction === "reject"
                  ? "bg-destructive hover:bg-destructive/90"
                  : ""
              }
            >
              {actionLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {confirmAction === "approve"
                ? "Approve"
                : confirmAction === "reject"
                ? "Reject"
                : "Return"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.div>
  );
}
