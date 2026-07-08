"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  Settings2,
  CalendarRange,
  BookOpen,
  GraduationCap,
  Grid3X3,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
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
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import axiosInstance from "@/lib/axios";

interface AppSetting {
  id: string;
  key: string;
  value: string;
  description: string;
}

interface AcademicYear {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
}

interface Course {
  id: string;
  name: string;
  code: string;
  description: string;
  isActive: boolean;
}

interface Grade {
  id: string;
  name: string;
  level: number;
  description: string;
}

interface Section {
  id: string;
  name: string;
  grade: string;
  roomNumber: string;
  capacity: number;
}

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState("settings");

  const [settings, setSettings] = useState<AppSetting[]>([]);
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);

  const [settingDialogOpen, setSettingDialogOpen] = useState(false);
  const [yearDialogOpen, setYearDialogOpen] = useState(false);
  const [courseDialogOpen, setCourseDialogOpen] = useState(false);
  const [gradeDialogOpen, setGradeDialogOpen] = useState(false);
  const [sectionDialogOpen, setSectionDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<unknown>(null);
  const [formLoading, setFormLoading] = useState(false);

  const [settingForm, setSettingForm] = useState({ key: "", value: "", description: "" });
  const [yearForm, setYearForm] = useState({ name: "", startDate: "", endDate: "" });
  const [courseForm, setCourseForm] = useState({ name: "", code: "", description: "" });
  const [gradeForm, setGradeForm] = useState({ name: "", level: 0, description: "" });
  const [sectionForm, setSectionForm] = useState({ name: "", grade: "", roomNumber: "", capacity: 30 });

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, yRes, cRes, gRes, secRes] = await Promise.all([
        axiosInstance.get("/admin/settings"),
        axiosInstance.get("/academic-years"),
        axiosInstance.get("/courses"),
        axiosInstance.get("/grades"),
        axiosInstance.get("/sections"),
      ]);
      setSettings(sRes.data.settings || sRes.data.data || []);
      setAcademicYears(yRes.data.academicYears || yRes.data.data || []);
      setCourses(cRes.data.courses || cRes.data.data || []);
      setGrades(gRes.data.grades || gRes.data.data || []);
      setSections(secRes.data.sections || secRes.data.data || []);
    } catch {
      toast.error("Failed to load settings");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleSaveSetting = async () => {
    setFormLoading(true);
    try {
      if (editingItem) {
        await axiosInstance.patch(`/admin/settings/${(editingItem as AppSetting).id}`, settingForm);
        toast.success("Setting updated");
      } else {
        await axiosInstance.post("/admin/settings", settingForm);
        toast.success("Setting created");
      }
      setSettingDialogOpen(false);
      setEditingItem(null);
      setSettingForm({ key: "", value: "", description: "" });
      fetchAll();
    } catch {
      toast.error("Failed to save setting");
    } finally {
      setFormLoading(false);
    }
  };

  const handleSaveYear = async () => {
    setFormLoading(true);
    try {
      if (editingItem) {
        await axiosInstance.patch(`/academic-years/${(editingItem as AcademicYear).id}`, yearForm);
        toast.success("Academic year updated");
      } else {
        await axiosInstance.post("/academic-years", yearForm);
        toast.success("Academic year created");
      }
      setYearDialogOpen(false);
      setEditingItem(null);
      setYearForm({ name: "", startDate: "", endDate: "" });
      fetchAll();
    } catch {
      toast.error("Failed to save academic year");
    } finally {
      setFormLoading(false);
    }
  };

  const handleSetCurrentYear = async (year: AcademicYear) => {
    try {
      await axiosInstance.patch(`/academic-years/${year.id}`, { isCurrent: true });
      toast.success(`${year.name} set as current year`);
      fetchAll();
    } catch {
      toast.error("Failed to set current year");
    }
  };

  const handleSaveCourse = async () => {
    setFormLoading(true);
    try {
      if (editingItem) {
        await axiosInstance.patch(`/courses/${(editingItem as Course).id}`, courseForm);
        toast.success("Course updated");
      } else {
        await axiosInstance.post("/courses", courseForm);
        toast.success("Course created");
      }
      setCourseDialogOpen(false);
      setEditingItem(null);
      setCourseForm({ name: "", code: "", description: "" });
      fetchAll();
    } catch {
      toast.error("Failed to save course");
    } finally {
      setFormLoading(false);
    }
  };

  const handleSaveGrade = async () => {
    setFormLoading(true);
    try {
      if (editingItem) {
        await axiosInstance.patch(`/grades/${(editingItem as Grade).id}`, gradeForm);
        toast.success("Grade updated");
      } else {
        await axiosInstance.post("/grades", gradeForm);
        toast.success("Grade created");
      }
      setGradeDialogOpen(false);
      setEditingItem(null);
      setGradeForm({ name: "", level: 0, description: "" });
      fetchAll();
    } catch {
      toast.error("Failed to save grade");
    } finally {
      setFormLoading(false);
    }
  };

  const handleSaveSection = async () => {
    setFormLoading(true);
    try {
      if (editingItem) {
        await axiosInstance.patch(`/sections/${(editingItem as Section).id}`, sectionForm);
        toast.success("Section updated");
      } else {
        await axiosInstance.post("/sections", sectionForm);
        toast.success("Section created");
      }
      setSectionDialogOpen(false);
      setEditingItem(null);
      setSectionForm({ name: "", grade: "", roomNumber: "", capacity: 30 });
      fetchAll();
    } catch {
      toast.error("Failed to save section");
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (endpoint: string, id: string) => {
    try {
      await axiosInstance.delete(`/${endpoint}/${id}`);
      toast.success("Deleted successfully");
      fetchAll();
    } catch {
      toast.error("Failed to delete");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Manage application settings and configurations
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="settings">
            <Settings2 className="mr-2 h-4 w-4" />
            Settings
          </TabsTrigger>
          <TabsTrigger value="academic-years">
            <CalendarRange className="mr-2 h-4 w-4" />
            Academic Years
          </TabsTrigger>
          <TabsTrigger value="courses">
            <BookOpen className="mr-2 h-4 w-4" />
            Courses
          </TabsTrigger>
          <TabsTrigger value="grades">
            <GraduationCap className="mr-2 h-4 w-4" />
            Grades
          </TabsTrigger>
          <TabsTrigger value="sections">
            <Grid3X3 className="mr-2 h-4 w-4" />
            Sections
          </TabsTrigger>
        </TabsList>

        <TabsContent value="settings" className="mt-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg">App Settings</CardTitle>
              <Button
                size="sm"
                onClick={() => {
                  setEditingItem(null);
                  setSettingForm({ key: "", value: "", description: "" });
                  setSettingDialogOpen(true);
                }}
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Setting
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Key</TableHead>
                    <TableHead>Value</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="w-20">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {settings.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell className="font-mono text-sm">{s.key}</TableCell>
                      <TableCell>{s.value}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {s.description}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setEditingItem(s);
                              setSettingForm({
                                key: s.key,
                                value: s.value,
                                description: s.description,
                              });
                              setSettingDialogOpen(true);
                            }}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive"
                            onClick={() => handleDelete("admin/settings", s.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="academic-years" className="mt-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg">Academic Years</CardTitle>
              <Button
                size="sm"
                onClick={() => {
                  setEditingItem(null);
                  setYearForm({ name: "", startDate: "", endDate: "" });
                  setYearDialogOpen(true);
                }}
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Year
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Start Date</TableHead>
                    <TableHead>End Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-28">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {academicYears.map((y) => (
                    <TableRow key={y.id}>
                      <TableCell className="font-medium">{y.name}</TableCell>
                      <TableCell>{y.startDate}</TableCell>
                      <TableCell>{y.endDate}</TableCell>
                      <TableCell>
                        {y.isCurrent ? (
                          <Badge variant="success">Current</Badge>
                        ) : (
                          <Badge variant="secondary">Inactive</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          {!y.isCurrent && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-emerald-500"
                              onClick={() => handleSetCurrentYear(y)}
                            >
                              <Check className="h-4 w-4" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setEditingItem(y);
                              setYearForm({
                                name: y.name,
                                startDate: y.startDate,
                                endDate: y.endDate,
                              });
                              setYearDialogOpen(true);
                            }}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive"
                            onClick={() => handleDelete("academic-years", y.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="courses" className="mt-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg">Courses</CardTitle>
              <Button
                size="sm"
                onClick={() => {
                  setEditingItem(null);
                  setCourseForm({ name: "", code: "", description: "" });
                  setCourseDialogOpen(true);
                }}
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Course
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Code</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-20">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {courses.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="font-medium">{c.name}</TableCell>
                      <TableCell className="font-mono">{c.code}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {c.description}
                      </TableCell>
                      <TableCell>
                        <Badge variant={c.isActive ? "success" : "secondary"}>
                          {c.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setEditingItem(c);
                              setCourseForm({
                                name: c.name,
                                code: c.code,
                                description: c.description,
                              });
                              setCourseDialogOpen(true);
                            }}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive"
                            onClick={() => handleDelete("courses", c.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="grades" className="mt-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg">Grades</CardTitle>
              <Button
                size="sm"
                onClick={() => {
                  setEditingItem(null);
                  setGradeForm({ name: "", level: 0, description: "" });
                  setGradeDialogOpen(true);
                }}
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Grade
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Level</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="w-20">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {grades.map((g) => (
                    <TableRow key={g.id}>
                      <TableCell className="font-medium">{g.name}</TableCell>
                      <TableCell>{g.level}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {g.description}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setEditingItem(g);
                              setGradeForm({
                                name: g.name,
                                level: g.level,
                                description: g.description,
                              });
                              setGradeDialogOpen(true);
                            }}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive"
                            onClick={() => handleDelete("grades", g.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sections" className="mt-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg">Sections</CardTitle>
              <Button
                size="sm"
                onClick={() => {
                  setEditingItem(null);
                  setSectionForm({ name: "", grade: "", roomNumber: "", capacity: 30 });
                  setSectionDialogOpen(true);
                }}
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Section
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Grade</TableHead>
                    <TableHead>Room</TableHead>
                    <TableHead>Capacity</TableHead>
                    <TableHead className="w-20">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sections.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell className="font-medium">{s.name}</TableCell>
                      <TableCell>{s.grade}</TableCell>
                      <TableCell>{s.roomNumber}</TableCell>
                      <TableCell>{s.capacity}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setEditingItem(s);
                              setSectionForm({
                                name: s.name,
                                grade: s.grade,
                                roomNumber: s.roomNumber,
                                capacity: s.capacity,
                              });
                              setSectionDialogOpen(true);
                            }}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive"
                            onClick={() => handleDelete("sections", s.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={settingDialogOpen} onOpenChange={setSettingDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingItem ? "Edit Setting" : "Add Setting"}</DialogTitle>
            <DialogDescription>
              {editingItem ? "Update the setting value" : "Add a new application setting"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Key</Label>
              <Input
                value={settingForm.key}
                onChange={(e) =>
                  setSettingForm((prev) => ({ ...prev, key: e.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Value</Label>
              <Input
                value={settingForm.value}
                onChange={(e) =>
                  setSettingForm((prev) => ({ ...prev, value: e.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Input
                value={settingForm.description}
                onChange={(e) =>
                  setSettingForm((prev) => ({ ...prev, description: e.target.value }))
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSettingDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveSetting} disabled={formLoading}>
              {formLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={yearDialogOpen} onOpenChange={setYearDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingItem ? "Edit Academic Year" : "Add Academic Year"}</DialogTitle>
            <DialogDescription>
              {editingItem ? "Update the academic year" : "Create a new academic year"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input
                value={yearForm.name}
                onChange={(e) =>
                  setYearForm((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="e.g. 2024-2025"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Start Date</Label>
                <Input
                  type="date"
                  value={yearForm.startDate}
                  onChange={(e) =>
                    setYearForm((prev) => ({ ...prev, startDate: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>End Date</Label>
                <Input
                  type="date"
                  value={yearForm.endDate}
                  onChange={(e) =>
                    setYearForm((prev) => ({ ...prev, endDate: e.target.value }))
                  }
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setYearDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveYear} disabled={formLoading}>
              {formLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={courseDialogOpen} onOpenChange={setCourseDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingItem ? "Edit Course" : "Add Course"}</DialogTitle>
            <DialogDescription>
              {editingItem ? "Update course details" : "Create a new course"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Course Name</Label>
              <Input
                value={courseForm.name}
                onChange={(e) =>
                  setCourseForm((prev) => ({ ...prev, name: e.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Course Code</Label>
              <Input
                value={courseForm.code}
                onChange={(e) =>
                  setCourseForm((prev) => ({ ...prev, code: e.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Input
                value={courseForm.description}
                onChange={(e) =>
                  setCourseForm((prev) => ({ ...prev, description: e.target.value }))
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCourseDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveCourse} disabled={formLoading}>
              {formLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={gradeDialogOpen} onOpenChange={setGradeDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingItem ? "Edit Grade" : "Add Grade"}</DialogTitle>
            <DialogDescription>
              {editingItem ? "Update grade details" : "Create a new grade"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Grade Name</Label>
              <Input
                value={gradeForm.name}
                onChange={(e) =>
                  setGradeForm((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="e.g. Grade 1"
              />
            </div>
            <div className="space-y-2">
              <Label>Level</Label>
              <Input
                type="number"
                value={gradeForm.level}
                onChange={(e) =>
                  setGradeForm((prev) => ({ ...prev, level: parseInt(e.target.value) || 0 }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Input
                value={gradeForm.description}
                onChange={(e) =>
                  setGradeForm((prev) => ({ ...prev, description: e.target.value }))
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setGradeDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveGrade} disabled={formLoading}>
              {formLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={sectionDialogOpen} onOpenChange={setSectionDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingItem ? "Edit Section" : "Add Section"}</DialogTitle>
            <DialogDescription>
              {editingItem ? "Update section details" : "Create a new section"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Section Name</Label>
              <Input
                value={sectionForm.name}
                onChange={(e) =>
                  setSectionForm((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="e.g. Section A"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Grade</Label>
                <Input
                  value={sectionForm.grade}
                  onChange={(e) =>
                    setSectionForm((prev) => ({ ...prev, grade: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Room Number</Label>
                <Input
                  value={sectionForm.roomNumber}
                  onChange={(e) =>
                    setSectionForm((prev) => ({ ...prev, roomNumber: e.target.value }))
                  }
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Capacity</Label>
              <Input
                type="number"
                value={sectionForm.capacity}
                onChange={(e) =>
                  setSectionForm((prev) => ({
                    ...prev,
                    capacity: parseInt(e.target.value) || 30,
                  }))
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSectionDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveSection} disabled={formLoading}>
              {formLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
