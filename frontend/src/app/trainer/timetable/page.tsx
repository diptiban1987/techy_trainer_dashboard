"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  Plus,
  Pencil,
  Trash2,
  Loader2,
  Lock,
  Send,
  CopyPlus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { TimetableImport } from "@/components/timetable/timetable-import";
import { Upload } from "lucide-react";

interface TimetableEntry {
  id: string;
  day: string;
  periodNumber: string | number;
  startTime: string;
  endTime: string;
  course: string | { name: string };
  grade: string | { name: string };
  section: string | { name: string };
  subject: string | { name: string };
  remarks: string;
  status: "Pending" | "Approved" | "Rejected" | "Returned" | "PENDING" | "APPROVED" | "REJECTED" | "RETURNED";
  adminRemarks?: string;
  isLocked?: boolean;
}

const getStatusLabel = (s: string) => {
  switch (s) {
    case "PENDING": return "Pending";
    case "APPROVED": return "Approved";
    case "REJECTED": return "Rejected";
    case "RETURNED": return "Returned";
    default: return s;
  }
};

const getName = (v: string | { name: string } | undefined) => {
  if (!v) return "";
  return typeof v === "string" ? v : v.name;
};

interface FormData {
  day: string;
  periodNumber: string;
  startTime: string;
  endTime: string;
  course: string;
  grade: string;
  section: string;
  subject: string;
  remarks: string;
}

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const statusColors: Record<string, "warning" | "success" | "destructive" | "secondary"> = {
  Pending: "warning",
  Approved: "success",
  Rejected: "destructive",
  Returned: "secondary",
};

const emptyForm: FormData = {
  day: "",
  periodNumber: "",
  startTime: "",
  endTime: "",
  course: "",
  grade: "",
  section: "",
  subject: "",
  remarks: "",
};

export default function TrainerTimetablePage() {
  const [entries, setEntries] = useState<TimetableEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState(days[0]);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [submitDialogOpen, setSubmitDialogOpen] = useState(false);
  const [bulkDialogOpen, setBulkDialogOpen] = useState(false);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<TimetableEntry | null>(null);
  const [formLoading, setFormLoading] = useState(false);
  const [formData, setFormData] = useState<FormData>(emptyForm);
  const [courses, setCourses] = useState<string[]>([]);
  const [grades, setGrades] = useState<string[]>([]);
  const [sections, setSections] = useState<string[]>([]);
  const [subjects, setSubjects] = useState<string[]>([]);
  const [academicYearId, setAcademicYearId] = useState("");

  const fetchEntries = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosInstance.get(`/trainer/timetable?day=${selectedDay}`);
      const body = res.data !== undefined ? res.data : res;
      const list = Array.isArray(body)
        ? body
        : Array.isArray(body.entries)
        ? body.entries
        : Array.isArray(body.data)
        ? body.data
        : [];
      setEntries(list);
    } catch {
      toast.error("Failed to fetch timetable");
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }, [selectedDay]);

  const fetchDropdowns = useCallback(async () => {
    try {
      const [cRes, gRes, sRes, subRes, ayRes] = await Promise.all([
        axiosInstance.get("/courses"),
        axiosInstance.get("/grades"),
        axiosInstance.get("/sections"),
        axiosInstance.get("/subjects"),
        axiosInstance.get("/academic-years"),
      ]);

      const getList = (res: any, key: string) => {
        const body = res.data !== undefined ? res.data : res;
        if (Array.isArray(body)) return body;
        if (body[key] && Array.isArray(body[key])) return body[key];
        if (body.data && Array.isArray(body.data)) return body.data;
        return [];
      };

      setCourses(getList(cRes, "courses").map((c: any) => c.name));
      setGrades(getList(gRes, "grades").map((g: any) => g.name));
      setSections(getList(sRes, "sections").map((s: any) => s.name));
      setSubjects(getList(subRes, "subjects").map((s: any) => s.name));

      const years = getList(ayRes, "academicYears");
      const current = Array.isArray(years) ? years.find((y: any) => y.isCurrent) : null;
      if (current) {
        setAcademicYearId(current.id);
      } else if (Array.isArray(years) && years.length > 0) {
        setAcademicYearId(years[0].id);
      }
    } catch {
      void 0;
    }
  }, []);

  useEffect(() => {
    fetchEntries();
  }, [fetchEntries]);

  useEffect(() => {
    fetchDropdowns();
  }, [fetchDropdowns]);

  const selectedDayEntries = entries.filter((e) => {
    const entryDay = typeof e.day === "string" ? e.day : String(e.day);
    return entryDay === selectedDay;
  });
  const hasApproved = selectedDayEntries.some((e) => e.status === "Approved" || e.status === "APPROVED" || e.isLocked);
  const hasPending = selectedDayEntries.some((e) => e.status === "Pending" || e.status === "Returned" || e.status === "PENDING" || e.status === "RETURNED");
  const canEdit = (status: string, isLocked?: boolean) => {
    if (isLocked) return false;
    return status === "Pending" || status === "Returned" || status === "PENDING" || status === "RETURNED";
  };

  const handleAdd = async () => {
    setFormLoading(true);
    try {
      await axiosInstance.post("/trainer/timetable", { ...formData, day: selectedDay });
      toast.success("Period added successfully");
      setAddDialogOpen(false);
      setFormData(emptyForm);
      fetchEntries();
    } catch {
      toast.error("Failed to add period");
    } finally {
      setFormLoading(false);
    }
  };

  const handleEdit = async () => {
    if (!selectedEntry) return;
    setFormLoading(true);
    try {
      await axiosInstance.patch(`/trainer/timetable/${selectedEntry.id}`, formData);
      toast.success("Period updated successfully");
      setEditDialogOpen(false);
      setSelectedEntry(null);
      setFormData(emptyForm);
      fetchEntries();
    } catch {
      toast.error("Failed to update period");
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedEntry) return;
    setFormLoading(true);
    try {
      await axiosInstance.delete(`/trainer/timetable/${selectedEntry.id}`);
      toast.success("Period deleted successfully");
      setDeleteDialogOpen(false);
      setSelectedEntry(null);
      fetchEntries();
    } catch {
      toast.error("Failed to delete period");
    } finally {
      setFormLoading(false);
    }
  };

  const handleSubmitForApproval = async () => {
    setFormLoading(true);
    try {
      await axiosInstance.post("/trainer/timetable/submit", { day: selectedDay });
      toast.success("Timetable submitted for approval");
      setSubmitDialogOpen(false);
      fetchEntries();
    } catch {
      toast.error("Failed to submit timetable");
    } finally {
      setFormLoading(false);
    }
  };

  const handleBulkAdd = async () => {
    setFormLoading(true);
    try {
      await axiosInstance.post("/trainer/timetable/bulk", formData);
      toast.success("Periods added for all days");
      setBulkDialogOpen(false);
      setFormData(emptyForm);
      fetchEntries();
    } catch {
      toast.error("Failed to bulk add periods");
    } finally {
      setFormLoading(false);
    }
  };

  const openEditDialog = (entry: TimetableEntry) => {
    setSelectedEntry(entry);
    setFormData({
      day: entry.day,
      periodNumber: String(entry.periodNumber),
      startTime: entry.startTime,
      endTime: entry.endTime,
      course: getName(entry.course),
      grade: getName(entry.grade),
      section: getName(entry.section),
      subject: getName(entry.subject),
      remarks: entry.remarks || "",
    });
    setEditDialogOpen(true);
  };

  const statusBadge = hasApproved ? (
    <Badge variant="success" className="text-sm px-3 py-1">
      <Lock className="mr-1 h-3 w-3" /> Approved
    </Badge>
  ) : hasPending ? (
    <Badge variant="warning" className="text-sm px-3 py-1">
      Pending Review
    </Badge>
  ) : (
    <Badge variant="secondary" className="text-sm px-3 py-1">
      Draft
    </Badge>
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Timetable</h1>
          <p className="text-sm text-muted-foreground">
            Manage your weekly teaching schedule
          </p>
        </div>
        <div className="flex items-center gap-2">
          {statusBadge}
          {!hasApproved && (
            <>
              <Button variant="outline" onClick={() => setBulkDialogOpen(true)}>
                <CopyPlus className="mr-2 h-4 w-4" />
                Bulk Add
              </Button>
              <Button variant="outline" onClick={() => setImportDialogOpen(true)}>
                <Upload className="mr-2 h-4 w-4" />
                Import
              </Button>
              {selectedDayEntries.length > 0 && (
                <Button onClick={() => setSubmitDialogOpen(true)}>
                  <Send className="mr-2 h-4 w-4" />
                  Submit for Approval
                </Button>
              )}
            </>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {days.map((day) => (
          <Button
            key={day}
            variant={selectedDay === day ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedDay(day)}
            className="min-w-[80px]"
          >
            {day.slice(0, 3)}
          </Button>
        ))}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <CardTitle className="text-lg">{selectedDay}</CardTitle>
          {!hasApproved && (
            <Button size="sm" onClick={() => setAddDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Add Period
            </Button>
          )}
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
                {!hasApproved && <TableHead className="w-24">Actions</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={hasApproved ? 7 : 8} className="text-center py-10">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />
                  </TableCell>
                </TableRow>
              ) : selectedDayEntries.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={hasApproved ? 7 : 8} className="text-center py-10 text-muted-foreground">
                    No periods scheduled for {selectedDay}. Click Add Period to create one.
                  </TableCell>
                </TableRow>
              ) : (
                selectedDayEntries.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="font-medium">{entry.periodNumber}</TableCell>
                    <TableCell>
                      {entry.startTime} - {entry.endTime}
                    </TableCell>
                    <TableCell>{getName(entry.course)}</TableCell>
                    <TableCell>{getName(entry.grade)}</TableCell>
                    <TableCell>{getName(entry.section)}</TableCell>
                    <TableCell>{getName(entry.subject)}</TableCell>
                    <TableCell>
                      <Badge variant={statusColors[getStatusLabel(entry.status)]}>{getStatusLabel(entry.status)}</Badge>
                      {getStatusLabel(entry.status) === "Returned" && entry.adminRemarks && (
                        <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">
                          Remark: {entry.adminRemarks}
                        </p>
                      )}
                    </TableCell>
                    {!hasApproved && (
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            disabled={!canEdit(entry.status, entry.isLocked)}
                            onClick={() => openEditDialog(entry)}
                          >
                            {canEdit(entry.status, entry.isLocked) ? (
                              <Pencil className="h-4 w-4" />
                            ) : (
                              <Lock className="h-4 w-4 text-muted-foreground" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive"
                            disabled={!canEdit(entry.status, entry.isLocked)}
                            onClick={() => {
                              setSelectedEntry(entry);
                              setDeleteDialogOpen(true);
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Period</DialogTitle>
            <DialogDescription>
              Add a new period to {selectedDay}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Course</Label>
                <Select
                  value={formData.course}
                  onValueChange={(v) => setFormData((p) => ({ ...p, course: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select course" />
                  </SelectTrigger>
                  <SelectContent>
                    {courses.map((c) => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Subject</Label>
                <Select
                  value={formData.subject}
                  onValueChange={(v) => setFormData((p) => ({ ...p, subject: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select subject" />
                  </SelectTrigger>
                  <SelectContent>
                    {subjects.map((s) => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Grade</Label>
                <Select
                  value={formData.grade}
                  onValueChange={(v) => setFormData((p) => ({ ...p, grade: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select grade" />
                  </SelectTrigger>
                  <SelectContent>
                    {grades.map((g) => (
                      <SelectItem key={g} value={g}>{g}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Section</Label>
                <Select
                  value={formData.section}
                  onValueChange={(v) => setFormData((p) => ({ ...p, section: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select section" />
                  </SelectTrigger>
                  <SelectContent>
                    {sections.map((s) => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Period Number</Label>
                <Input
                  value={formData.periodNumber}
                  onChange={(e) => setFormData((p) => ({ ...p, periodNumber: e.target.value }))}
                  placeholder="e.g. 1"
                />
              </div>
              <div className="space-y-2">
                <Label>Day</Label>
                <Input value={selectedDay} disabled />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Start Time</Label>
                <Input
                  type="time"
                  value={formData.startTime}
                  onChange={(e) => setFormData((p) => ({ ...p, startTime: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>End Time</Label>
                <Input
                  type="time"
                  value={formData.endTime}
                  onChange={(e) => setFormData((p) => ({ ...p, endTime: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Remarks (Optional)</Label>
              <textarea
                className="flex min-h-[60px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                value={formData.remarks}
                onChange={(e) => setFormData((p) => ({ ...p, remarks: e.target.value }))}
                placeholder="Any remarks..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAdd} disabled={formLoading}>
              {formLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Add Period
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Period</DialogTitle>
            <DialogDescription>Update the selected period details</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Course</Label>
                <Select
                  value={formData.course}
                  onValueChange={(v) => setFormData((p) => ({ ...p, course: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {courses.map((c) => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Subject</Label>
                <Select
                  value={formData.subject}
                  onValueChange={(v) => setFormData((p) => ({ ...p, subject: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {subjects.map((s) => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Section</Label>
                <Select
                  value={formData.section}
                  onValueChange={(v) => setFormData((p) => ({ ...p, section: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {sections.map((s) => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Period Number</Label>
                <Input
                  value={formData.periodNumber}
                  onChange={(e) => setFormData((p) => ({ ...p, periodNumber: e.target.value }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Start Time</Label>
                <Input
                  type="time"
                  value={formData.startTime}
                  onChange={(e) => setFormData((p) => ({ ...p, startTime: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>End Time</Label>
                <Input
                  type="time"
                  value={formData.endTime}
                  onChange={(e) => setFormData((p) => ({ ...p, endTime: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Remarks (Optional)</Label>
              <textarea
                className="flex min-h-[60px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                value={formData.remarks}
                onChange={(e) => setFormData((p) => ({ ...p, remarks: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleEdit} disabled={formLoading}>
              {formLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={bulkDialogOpen} onOpenChange={setBulkDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Bulk Add Periods</DialogTitle>
            <DialogDescription>
              Add this period configuration to all weekdays
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              This will add the same period to Monday through Saturday. Make sure
              the period number and time are unique across all days.
            </p>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Course</Label>
                <Select
                  value={formData.course}
                  onValueChange={(v) => setFormData((p) => ({ ...p, course: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select course" />
                  </SelectTrigger>
                  <SelectContent>
                    {courses.map((c) => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Subject</Label>
                <Select
                  value={formData.subject}
                  onValueChange={(v) => setFormData((p) => ({ ...p, subject: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select subject" />
                  </SelectTrigger>
                  <SelectContent>
                    {subjects.map((s) => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Grade</Label>
                <Select
                  value={formData.grade}
                  onValueChange={(v) => setFormData((p) => ({ ...p, grade: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select grade" />
                  </SelectTrigger>
                  <SelectContent>
                    {grades.map((g) => (
                      <SelectItem key={g} value={g}>{g}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Section</Label>
                <Select
                  value={formData.section}
                  onValueChange={(v) => setFormData((p) => ({ ...p, section: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select section" />
                  </SelectTrigger>
                  <SelectContent>
                    {sections.map((s) => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Period Number</Label>
                <Input
                  value={formData.periodNumber}
                  onChange={(e) => setFormData((p) => ({ ...p, periodNumber: e.target.value }))}
                  placeholder="e.g. 1"
                />
              </div>
              <div className="space-y-2">
                <Label>Day</Label>
                <Input value="All Days" disabled />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Start Time</Label>
                <Input
                  type="time"
                  value={formData.startTime}
                  onChange={(e) => setFormData((p) => ({ ...p, startTime: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>End Time</Label>
                <Input
                  type="time"
                  value={formData.endTime}
                  onChange={(e) => setFormData((p) => ({ ...p, endTime: e.target.value }))}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBulkDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleBulkAdd} disabled={formLoading}>
              {formLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Add to All Days
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Period</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this period? This action cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive hover:bg-destructive/90"
            >
              {formLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={submitDialogOpen} onOpenChange={setSubmitDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Submit for Approval</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to submit the timetable for {selectedDay} for
              approval? You will not be able to make changes once submitted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleSubmitForApproval}>
              {formLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Submit
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <TimetableImport
        open={importDialogOpen}
        onClose={() => setImportDialogOpen(false)}
        academicYearId={academicYearId}
        onSuccess={fetchEntries}
      />
    </motion.div>
  );
}
