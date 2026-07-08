"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  Plus,
  Loader2,
  Calendar as CalendarIcon,
  List,
  StickyNote,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import axiosInstance from "@/lib/axios";

interface Holiday {
  id: string;
  name: string;
  date: string;
  type: string;
  description?: string;
}

interface HolidayRequest {
  id: string;
  date: string;
  reason: string;
  status: "Pending" | "Approved" | "Rejected";
  adminRemarks?: string;
  createdAt: string;
}

const typeColors: Record<string, string> = {
  National: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100",
  Regional: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-100",
  Religious: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-100",
  School: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100",
  Other: "bg-slate-100 text-slate-800 dark:bg-slate-900 dark:text-slate-100",
};

const requestStatusColors: Record<string, "warning" | "success" | "destructive"> = {
  Pending: "warning",
  Approved: "success",
  Rejected: "destructive",
};

const typeNames = ["National", "Regional", "Religious", "School", "Other"];

const months = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export default function TrainerHolidaysPage() {
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [requests, setRequests] = useState<HolidayRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"calendar" | "list">("calendar");
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [typeFilter, setTypeFilter] = useState("all");
  const [requestDialogOpen, setRequestDialogOpen] = useState(false);
  const [formLoading, setFormLoading] = useState(false);

  const [requestForm, setRequestForm] = useState({
    date: "",
    reason: "",
  });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (typeFilter !== "all") params.append("type", typeFilter);

      const [holidaysRes, requestsRes] = await Promise.all([
        axiosInstance.get(`/holidays?${params.toString()}`),
        axiosInstance.get("/trainer/holiday-requests"),
      ]);
      setHolidays(holidaysRes.data.holidays || holidaysRes.data.data || []);
      setRequests(requestsRes.data.requests || requestsRes.data.data || []);
    } catch {
      toast.error("Failed to load holiday data");
    } finally {
      setLoading(false);
    }
  }, [typeFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSubmitRequest = async () => {
    if (!requestForm.date || !requestForm.reason) {
      toast.error("Please fill in all fields");
      return;
    }
    setFormLoading(true);
    try {
      await axiosInstance.post("/trainer/holiday-requests", requestForm);
      toast.success("Holiday request submitted successfully");
      setRequestDialogOpen(false);
      setRequestForm({ date: "", reason: "" });
      fetchData();
    } catch {
      toast.error("Failed to submit holiday request");
    } finally {
      setFormLoading(false);
    }
  };

  const holidayDates = holidays.map((h) => new Date(h.date));

  const upcomingHolidays = [...holidays]
    .filter((h) => new Date(h.date) >= new Date(new Date().setHours(0, 0, 0, 0)))
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const selectedDateHolidays = selectedDate
    ? holidays.filter(
        (h) => new Date(h.date).toDateString() === selectedDate.toDateString()
      )
    : [];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Holiday Calendar</h1>
          <p className="text-sm text-muted-foreground">
            View holidays and manage your leave requests
          </p>
        </div>
        <Button onClick={() => setRequestDialogOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Request Holiday
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Button
                variant={viewMode === "calendar" ? "default" : "outline"}
                size="sm"
                onClick={() => setViewMode("calendar")}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                Calendar
              </Button>
              <Button
                variant={viewMode === "list" ? "default" : "outline"}
                size="sm"
                onClick={() => setViewMode("list")}
              >
                <List className="mr-2 h-4 w-4" />
                List
              </Button>
            </div>
            <Select
              value={typeFilter}
              onValueChange={setTypeFilter}
            >
              <SelectTrigger className="w-32">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {typeNames.map((t) => (
                  <SelectItem key={t} value={t}>{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : viewMode === "calendar" ? (
            <div className="grid gap-6 lg:grid-cols-2">
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={setSelectedDate}
                modifiers={{ holiday: holidayDates }}
                modifiersStyles={{
                  holiday: {
                    fontWeight: "bold",
                    textDecoration: "underline",
                    color: "hsl(var(--primary))",
                  },
                }}
                className="rounded-md border"
              />
              <div>
                <h3 className="font-medium mb-3">
                  {selectedDate
                    ? format(selectedDate, "MMMM d, yyyy")
                    : "Select a date"}
                </h3>
                {selectedDateHolidays.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No holidays on this date
                  </p>
                ) : (
                  <div className="space-y-2">
                    {selectedDateHolidays.map((holiday) => (
                      <div
                        key={holiday.id}
                        className="flex items-center justify-between rounded-lg border p-3"
                      >
                        <div>
                          <p className="font-medium text-sm">{holiday.name}</p>
                          <Badge
                            className={typeColors[holiday.type] || typeColors.Other}
                            variant="outline"
                          >
                            {holiday.type}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Description</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {holidays.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-10 text-muted-foreground">
                      No holidays found
                    </TableCell>
                  </TableRow>
                ) : (
                  holidays.map((holiday) => (
                    <TableRow key={holiday.id}>
                      <TableCell className="font-medium">{holiday.name}</TableCell>
                      <TableCell>{holiday.date}</TableCell>
                      <TableCell>
                        <Badge
                          className={typeColors[holiday.type] || typeColors.Other}
                          variant="outline"
                        >
                          {holiday.type}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {holiday.description || "-"}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Upcoming Holidays</CardTitle>
          </CardHeader>
          <CardContent>
            {upcomingHolidays.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No upcoming holidays
              </p>
            ) : (
              <div className="space-y-3">
                {upcomingHolidays.slice(0, 10).map((holiday) => (
                  <div
                    key={holiday.id}
                    className="flex items-center justify-between rounded-lg border p-3"
                  >
                    <div>
                      <p className="text-sm font-medium">{holiday.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {holiday.date}
                      </p>
                    </div>
                    <Badge
                      className={typeColors[holiday.type] || typeColors.Other}
                      variant="outline"
                    >
                      {holiday.type}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">My Holiday Requests</CardTitle>
          </CardHeader>
          <CardContent>
            {requests.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No holiday requests submitted
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {requests.map((req) => (
                    <TableRow key={req.id}>
                      <TableCell>{req.date}</TableCell>
                      <TableCell className="max-w-[200px] truncate">
                        {req.reason}
                      </TableCell>
                      <TableCell>
                        <Badge variant={requestStatusColors[req.status]}>
                          {req.status}
                        </Badge>
                        {req.status === "Rejected" && req.adminRemarks && (
                          <p className="mt-1 text-xs text-destructive">
                            {req.adminRemarks}
                          </p>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">Legend</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-4">
              {typeNames.map((type) => (
                <div key={type} className="flex items-center gap-2">
                  <Badge
                    className={typeColors[type] || typeColors.Other}
                    variant="outline"
                  >
                    {type}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={requestDialogOpen} onOpenChange={setRequestDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request Holiday</DialogTitle>
            <DialogDescription>
              Submit a request for leave or holiday
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Date</Label>
              <Input
                type="date"
                value={requestForm.date}
                onChange={(e) =>
                  setRequestForm((prev) => ({ ...prev, date: e.target.value }))
                }
                min={format(new Date(), "yyyy-MM-dd")}
              />
            </div>
            <div className="space-y-2">
              <Label>Reason</Label>
              <textarea
                className="flex min-h-[100px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                value={requestForm.reason}
                onChange={(e) =>
                  setRequestForm((prev) => ({ ...prev, reason: e.target.value }))
                }
                placeholder="Please provide a reason for your holiday request..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRequestDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmitRequest} disabled={formLoading}>
              {formLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Submit Request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
