"use client";

import { useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import {
  Upload,
  FileSpreadsheet,
  Camera,
  ClipboardPaste,
  Download,
  FileText,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Eye,
  Trash2,
  Edit3,
  X,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import axiosInstance from "@/lib/axios";

interface ParsedEntry {
  day: string;
  periodNumber: number;
  startTime: string;
  endTime: string;
  course: string;
  grade: string;
  section: string;
  subject?: string;
  remarks?: string;
}

interface ImportResult {
  imported: number;
  errors: string[];
  skipped: number;
  entries?: ParsedEntry[];
}

interface TimetableImportProps {
  open: boolean;
  onClose: () => void;
  academicYearId: string;
  onSuccess: () => void;
}

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function TimetableImport({ open, onClose, academicYearId, onSuccess }: TimetableImportProps) {
  const [activeTab, setActiveTab] = useState("excel");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [previewEntries, setPreviewEntries] = useState<ParsedEntry[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrText, setOcrText] = useState("");
  const [textInput, setTextInput] = useState("");
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editEntry, setEditEntry] = useState<ParsedEntry | null>(null);

  const reset = () => {
    setResult(null);
    setPreviewEntries([]);
    setSelectedFile(null);
    setSelectedImage(null);
    setImagePreview(null);
    setOcrProgress(0);
    setOcrText("");
    setTextInput("");
    setEditingIndex(null);
    setEditEntry(null);
    setLoading(false);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleDownloadTemplate = async () => {
    try {
      const response = await axiosInstance.get("/timetables/template", {
        responseType: "blob",
      });
      const blob = new Blob([response.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "timetable-template.xlsx";
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success("Template downloaded!");
    } catch {
      toast.error("Failed to download template");
    }
  };

  const handleExcelUpload = async () => {
    if (!selectedFile) {
      toast.error("Please select a file first");
      return;
    }
    if (!academicYearId) {
      toast.error("Academic year not loaded. Please refresh the page.");
      return;
    }
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("academicYearId", academicYearId);

      const response = await axiosInstance.post("/timetables/import/excel", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const data: ImportResult = response.data || response;
      setResult(data);
      if (data.imported > 0) {
        toast.success(`Imported ${data.imported} timetable entries!`);
        onSuccess();
        setTimeout(() => handleClose(), 1500);
      }
      if (data.errors && data.errors.length > 0) {
        toast.error(`${data.errors.length} entries had errors`);
      }
      if (data.imported === 0 && (!data.errors || data.errors.length === 0)) {
        const skipMsg = data.skipped > 0 ? ` (${data.skipped} duplicates skipped)` : "";
        toast.error(`No entries imported${skipMsg}. Check the file format or entries may already exist.`);
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || "Import failed";
      toast.error(Array.isArray(msg) ? msg.join(", ") : msg);
    } finally {
      setLoading(false);
    }
  };

  const handleImageSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedImage(file);
    setImagePreview(URL.createObjectURL(file));
    setOcrText("");
    setOcrProgress(0);
  }, []);

  const handleImageOCR = async () => {
    if (!selectedImage) return;
    setLoading(true);
    setOcrProgress(0);
    try {
      const Tesseract = await import("tesseract.js");
      const { data } = await Tesseract.recognize(selectedImage, "eng", {
        logger: (m) => {
          if (m.status === "recognizing text") {
            setOcrProgress(Math.round(m.progress * 100));
          }
        },
      });
      setOcrText(data.text);
      toast.success("Image text extracted! Review and paste to import.");
    } catch {
      toast.error("OCR processing failed");
    } finally {
      setLoading(false);
    }
  };

  const handleTextImport = async () => {
    if (!textInput.trim() && !ocrText.trim()) {
      toast.error("Please enter or paste timetable data");
      return;
    }
    if (!academicYearId) {
      toast.error("Academic year not loaded. Please refresh the page.");
      return;
    }
    setLoading(true);
    try {
      const response = await axiosInstance.post("/timetables/import/text", {
        academicYearId,
        text: ocrText || textInput,
      });
      const data: ImportResult = response.data || response;
      setResult(data);
      if (data.entries && data.entries.length > 0) {
        setPreviewEntries(data.entries);
      }
      if (data.imported > 0) {
        toast.success(`Imported ${data.imported} entries!`);
        onSuccess();
      } else if (data.errors && data.errors.length > 0) {
        toast.error(`${data.errors.length} errors found`);
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || "Parse failed";
      toast.error(Array.isArray(msg) ? msg.join(", ") : msg);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmImport = async () => {
    if (previewEntries.length === 0) return;
    setLoading(true);
    try {
      const response = await axiosInstance.post("/timetables/import/text", {
        academicYearId,
        text: previewEntries
          .map((e) => `${e.day}\t${e.periodNumber}\t${e.startTime}\t${e.endTime}\t${e.course}\t${e.grade}\t${e.section}\t${e.subject || ""}\t${e.remarks || ""}`)
          .join("\n"),
      });
      const data: ImportResult = response.data || response;
      setResult(data);
      if (data.imported > 0) {
        toast.success(`Imported ${data.imported} timetable entries!`);
        onSuccess();
        setTimeout(() => handleClose(), 1500);
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || "Import failed";
      toast.error(Array.isArray(msg) ? msg.join(", ") : msg);
    } finally {
      setLoading(false);
    }
  };

  const handleEditEntry = (index: number) => {
    setEditingIndex(index);
    setEditEntry({ ...previewEntries[index] });
  };

  const handleSaveEdit = () => {
    if (editingIndex === null || !editEntry) return;
    const updated = [...previewEntries];
    updated[editingIndex] = editEntry;
    setPreviewEntries(updated);
    setEditingIndex(null);
    setEditEntry(null);
  };

  const handleDeleteEntry = (index: number) => {
    setPreviewEntries(previewEntries.filter((_, i) => i !== index));
  };

  const sampleText = `Monday\t3\t11:50\t12:40\tRobotics\t7\tJ\tScratch Programming\t
Monday\t4\t12:40\t13:25\tComputer\t8\tL\tMS Word\t
Tuesday\t3\t11:50\t12:40\tRobotics\t6\tR\tPython Basics\t
Wednesday\t5\t13:45\t14:25\tRobotics\t7\tR\tArduino\t
Thursday\t4\t12:40\t13:25\tRobotics\t6\tL\tScratch Games\t
Friday\t6\t14:25\t15:05\tComputer\t8\tV\tExcel\t
Saturday\t7\t15:05\t15:50\tRobotics\t6\tJ\tIoT Basics\t`;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Upload className="h-5 w-5" />
            Import Timetable
          </DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="excel" className="flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4" />
              Excel
            </TabsTrigger>
            <TabsTrigger value="image" className="flex items-center gap-2">
              <Camera className="h-4 w-4" />
              Image
            </TabsTrigger>
            <TabsTrigger value="text" className="flex items-center gap-2">
              <ClipboardPaste className="h-4 w-4" />
              Paste Text
            </TabsTrigger>
            <TabsTrigger value="preview" className="flex items-center gap-2">
              <Eye className="h-4 w-4" />
              Preview ({previewEntries.length})
            </TabsTrigger>
          </TabsList>

          {/* Excel Import Tab */}
          <TabsContent value="excel" className="space-y-4">
            <Card>
              <CardContent className="pt-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium">Import from Excel File</h3>
                    <p className="text-sm text-muted-foreground">
                      Upload an Excel file with your timetable data
                    </p>
                  </div>
                  <Button variant="outline" size="sm" onClick={handleDownloadTemplate}>
                    <Download className="mr-2 h-4 w-4" />
                    Download Template
                  </Button>
                </div>

                <div
                  className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-muted-foreground/25 p-8 transition-colors hover:border-primary/50 cursor-pointer"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <FileSpreadsheet className="h-10 w-10 text-muted-foreground/50 mb-3" />
                  <p className="text-sm font-medium">
                    {selectedFile ? selectedFile.name : "Click to upload or drag and drop"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    .xlsx, .xls, or .csv files accepted
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    className="hidden"
                    onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  />
                </div>

                {selectedFile && (
                  <div className="flex items-center justify-between rounded-lg bg-muted p-3">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      <span className="text-sm">{selectedFile.name}</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedFile(null)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                )}

                <Button
                  onClick={handleExcelUpload}
                  disabled={!selectedFile || loading}
                  className="w-full"
                >
                  {loading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="mr-2 h-4 w-4" />
                  )}
                  {loading ? "Importing..." : "Import from Excel"}
                </Button>

                <div className="rounded-lg bg-muted/50 p-4 text-sm">
                  <p className="font-medium mb-2">Expected Format:</p>
                  <p className="text-muted-foreground">
                    Headers: Day | Period Number | Start Time | End Time | Course | Grade | Section | Subject | Remarks
                  </p>
                  <p className="text-muted-foreground mt-1">
                    Example: Monday | 3 | 11:50 | 12:40 | Robotics | 7 | J | Scratch Programming |
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Image OCR Tab */}
          <TabsContent value="image" className="space-y-4">
            <Card>
              <CardContent className="pt-6 space-y-4">
                <div>
                  <h3 className="font-medium">Extract from Image (OCR)</h3>
                  <p className="text-sm text-muted-foreground">
                    Upload a photo of your timetable and extract text automatically
                  </p>
                </div>

                <div
                  className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-muted-foreground/25 p-8 transition-colors hover:border-primary/50 cursor-pointer"
                  onClick={() => imageInputRef.current?.click()}
                >
                  <Camera className="h-10 w-10 text-muted-foreground/50 mb-3" />
                  <p className="text-sm font-medium">
                    {selectedImage ? selectedImage.name : "Click to upload a timetable image"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    JPG, PNG, or WEBP images accepted
                  </p>
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleImageSelect}
                  />
                </div>

                {imagePreview && (
                  <div className="space-y-3">
                    <div className="relative rounded-lg overflow-hidden border">
                      <img
                        src={imagePreview}
                        alt="Timetable"
                        className="max-h-64 w-full object-contain"
                      />
                    </div>

                    <Button
                      onClick={handleImageOCR}
                      disabled={loading}
                      className="w-full"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Extracting text... {ocrProgress}%
                        </>
                      ) : (
                        <>
                          <Eye className="mr-2 h-4 w-4" />
                          Extract Text from Image
                        </>
                      )}
                    </Button>

                    {loading && (
                      <div className="w-full bg-muted rounded-full h-2">
                        <motion.div
                          className="bg-primary h-2 rounded-full"
                          initial={{ width: 0 }}
                          animate={{ width: `${ocrProgress}%` }}
                          transition={{ duration: 0.3 }}
                        />
                      </div>
                    )}
                  </div>
                )}

                {ocrText && (
                  <div className="space-y-3">
                    <Label>Extracted Text (review & edit):</Label>
                    <Textarea
                      value={ocrText}
                      onChange={(e) => setOcrText(e.target.value)}
                      rows={10}
                      className="font-mono text-xs"
                    />
                    <Button
                      onClick={handleTextImport}
                      disabled={loading || !ocrText.trim()}
                      className="w-full"
                    >
                      {loading ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <ArrowRight className="mr-2 h-4 w-4" />
                      )}
                      Parse Extracted Text
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Text Paste Tab */}
          <TabsContent value="text" className="space-y-4">
            <Card>
              <CardContent className="pt-6 space-y-4">
                <div>
                  <h3 className="font-medium">Paste Timetable Data</h3>
                  <p className="text-sm text-muted-foreground">
                    Paste tab-separated, comma-separated, or pipe-separated data
                  </p>
                </div>

                <Textarea
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  rows={12}
                  placeholder={sampleText}
                  className="font-mono text-xs"
                />

                <div className="rounded-lg bg-muted/50 p-4 text-sm">
                  <p className="font-medium mb-2">Supported Formats:</p>
                  <ul className="space-y-1 text-muted-foreground">
                    <li><strong>Tab-separated:</strong> Copy from Excel or Google Sheets</li>
                    <li><strong>Comma-separated:</strong> Monday,3,11:50,12:40,Robotics,7,J,Scratch</li>
                    <li><strong>Pipe-separated:</strong> Monday | 3 | 11:50 | 12:40 | Robotics | 7 | J</li>
                    <li><strong>Free-form:</strong> Monday Period 3: 11:50-12:40, Robotics Grade 7-J</li>
                  </ul>
                </div>

                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setTextInput(sampleText)}
                    className="flex-1"
                  >
                    Load Sample
                  </Button>
                  <Button
                    onClick={handleTextImport}
                    disabled={loading || !textInput.trim()}
                    className="flex-1"
                  >
                    {loading ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <ArrowRight className="mr-2 h-4 w-4" />
                    )}
                    Parse Text
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Preview Tab */}
          <TabsContent value="preview" className="space-y-4">
            {previewEntries.length === 0 ? (
              <Card>
                <CardContent className="pt-6 text-center py-12">
                  <Eye className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
                  <p className="text-muted-foreground">
                    No entries to preview. Import from Excel, Image, or Text first.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="pt-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-medium">
                      Preview ({previewEntries.length} entries)
                    </h3>
                    <Badge variant="secondary">{previewEntries.length} entries</Badge>
                  </div>

                  <div className="max-h-96 overflow-auto rounded-lg border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Day</TableHead>
                          <TableHead>Period</TableHead>
                          <TableHead>Time</TableHead>
                          <TableHead>Course</TableHead>
                          <TableHead>Grade</TableHead>
                          <TableHead>Section</TableHead>
                          <TableHead>Subject</TableHead>
                          <TableHead className="w-20">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {previewEntries.map((entry, index) => (
                          <TableRow key={index}>
                            {editingIndex === index ? (
                              <>
                                <TableCell>
                                  <select
                                    value={editEntry?.day || ""}
                                    onChange={(e) =>
                                      setEditEntry((prev) =>
                                        prev ? { ...prev, day: e.target.value } : null
                                      )
                                    }
                                    className="w-full rounded border bg-background px-2 py-1 text-xs"
                                  >
                                    {days.map((d) => (
                                      <option key={d} value={d}>{d}</option>
                                    ))}
                                  </select>
                                </TableCell>
                                <TableCell>
                                  <Input
                                    type="number"
                                    value={editEntry?.periodNumber || 0}
                                    onChange={(e) =>
                                      setEditEntry((prev) =>
                                        prev
                                          ? { ...prev, periodNumber: parseInt(e.target.value) || 0 }
                                          : null
                                      )
                                    }
                                    className="h-7 text-xs"
                                  />
                                </TableCell>
                                <TableCell className="text-xs">
                                  {editEntry?.startTime} - {editEntry?.endTime}
                                </TableCell>
                                <TableCell>
                                  <Input
                                    value={editEntry?.course || ""}
                                    onChange={(e) =>
                                      setEditEntry((prev) =>
                                        prev ? { ...prev, course: e.target.value } : null
                                      )
                                    }
                                    className="h-7 text-xs"
                                  />
                                </TableCell>
                                <TableCell>
                                  <Input
                                    value={editEntry?.grade || ""}
                                    onChange={(e) =>
                                      setEditEntry((prev) =>
                                        prev ? { ...prev, grade: e.target.value } : null
                                      )
                                    }
                                    className="h-7 text-xs"
                                  />
                                </TableCell>
                                <TableCell>
                                  <Input
                                    value={editEntry?.section || ""}
                                    onChange={(e) =>
                                      setEditEntry((prev) =>
                                        prev ? { ...prev, section: e.target.value } : null
                                      )
                                    }
                                    className="h-7 text-xs"
                                  />
                                </TableCell>
                                <TableCell>
                                  <Input
                                    value={editEntry?.subject || ""}
                                    onChange={(e) =>
                                      setEditEntry((prev) =>
                                        prev ? { ...prev, subject: e.target.value } : null
                                      )
                                    }
                                    className="h-7 text-xs"
                                  />
                                </TableCell>
                                <TableCell>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={handleSaveEdit}
                                  >
                                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                                  </Button>
                                </TableCell>
                              </>
                            ) : (
                              <>
                                <TableCell className="font-medium text-sm">{entry.day}</TableCell>
                                <TableCell className="text-sm">{entry.periodNumber}</TableCell>
                                <TableCell className="text-xs">{entry.startTime} - {entry.endTime}</TableCell>
                                <TableCell className="text-sm">{entry.course}</TableCell>
                                <TableCell className="text-sm">{entry.grade}</TableCell>
                                <TableCell className="text-sm">{entry.section}</TableCell>
                                <TableCell className="text-sm">{entry.subject || "-"}</TableCell>
                                <TableCell>
                                  <div className="flex gap-1">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleEditEntry(index)}
                                    >
                                      <Edit3 className="h-3 w-3" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleDeleteEntry(index)}
                                    >
                                      <Trash2 className="h-3 w-3 text-destructive" />
                                    </Button>
                                  </div>
                                </TableCell>
                              </>
                            )}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  {result && result.errors && result.errors.length > 0 && (
                    <div className="rounded-lg bg-destructive/10 p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <AlertCircle className="h-4 w-4 text-destructive" />
                        <span className="text-sm font-medium text-destructive">
                          Import Errors ({result.errors.length})
                        </span>
                      </div>
                      <ul className="text-xs text-destructive space-y-1">
                        {result.errors.map((err, i) => (
                          <li key={i}>- {err}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <Button
                    onClick={handleConfirmImport}
                    disabled={loading || previewEntries.length === 0}
                    className="w-full"
                  >
                    {loading ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="mr-2 h-4 w-4" />
                    )}
                    {loading ? "Saving..." : `Confirm & Import ${previewEntries.length} Entries`}
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
