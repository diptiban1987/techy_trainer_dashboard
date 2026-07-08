import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { Response } from 'express';
import PDFKit from 'pdfkit';
import * as ExcelJS from 'exceljs';
import { createObjectCsvStringifier } from 'csv-writer';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ReportsService {
  constructor(private prisma: PrismaService) {}

  async getTrainerReport(trainerId: string, dateFrom: string, dateTo: string, format: string = 'json') {
    const profile = await this.prisma.trainerProfile.findUnique({
      where: { id: trainerId },
      include: { user: true },
    });

    if (!profile) {
      throw new NotFoundException('Trainer not found');
    }

    const where: any = {
      trainerProfileId: trainerId,
      date: {},
    };
    if (dateFrom) where.date.gte = new Date(dateFrom);
    if (dateTo) where.date.lte = new Date(dateTo);

    const lectures = await this.prisma.lecture.findMany({
      where,
      include: {
        timetable: {
          include: { course: true, subject: true, grade: true, section: true },
        },
        section: true,
      },
      orderBy: { date: 'asc' },
    });

    const curriculumTopics = await this.prisma.topicProgress.findMany({
      where: { trainerProfileId: trainerId },
      include: { curriculumEntry: true },
    });

    const completedTopics = curriculumTopics.filter(t => t.status === 'COMPLETED').length;
    const totalTopics = curriculumTopics.length;

    const data = {
      trainer: {
        name: profile.fullName,
        employeeId: profile.employeeId,
        email: profile.email,
        department: profile.department,
        specialization: profile.specialization,
      },
      summary: {
        totalLectures: lectures.length,
        completed: lectures.filter(l => l.status === 'COMPLETED').length,
        partiallyCompleted: lectures.filter(l => l.status === 'PARTIALLY_COMPLETED').length,
        cancelled: lectures.filter(l => l.status === 'CANCELLED').length,
        curriculumCompletion: totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0,
      },
      lectures,
      curriculumProgress: {
        total: totalTopics,
        completed: completedTopics,
        pending: curriculumTopics.filter(t => t.status === 'PENDING').length,
      },
    };

    if (format === 'pdf') return this.exportTrainerPdf(data);
    if (format === 'excel') return this.exportTrainerExcel(data);
    if (format === 'csv') return this.exportTrainerCsv(data);

    return data;
  }

  private async exportTrainerPdf(data: any) {
    const doc = new PDFKit({ margin: 30, size: 'A4' });
    const buffers: Buffer[] = [];

    doc.on('data', (chunk: Buffer) => buffers.push(chunk));

    doc.fontSize(18).text('Trainer Report', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).text(`Trainer: ${data.trainer.name}`);
    doc.text(`Employee ID: ${data.trainer.employeeId}`);
    doc.text(`Department: ${data.trainer.department}`);
    doc.text(`Email: ${data.trainer.email}`);
    doc.moveDown();

    doc.fontSize(14).text('Summary', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(11);
    doc.text(`Total Lectures: ${data.summary.totalLectures}`);
    doc.text(`Completed: ${data.summary.completed}`);
    doc.text(`Partially Completed: ${data.summary.partiallyCompleted}`);
    doc.text(`Cancelled: ${data.summary.cancelled}`);
    doc.text(`Curriculum Completion: ${data.summary.curriculumCompletion}%`);
    doc.moveDown();

    doc.fontSize(14).text('Curriculum Progress', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(11);
    doc.text(`Total Topics: ${data.curriculumProgress.total}`);
    doc.text(`Completed: ${data.curriculumProgress.completed}`);
    doc.text(`Pending: ${data.curriculumProgress.pending}`);

    doc.end();

    return new Promise<Buffer>((resolve) => {
      doc.on('end', () => resolve(Buffer.concat(buffers)));
    });
  }

  private async exportTrainerExcel(data: any) {
    const workbook = new ExcelJS.Workbook();
    const summarySheet = workbook.addWorksheet('Summary');

    summarySheet.columns = [
      { header: 'Metric', key: 'metric', width: 25 },
      { header: 'Value', key: 'value', width: 15 },
    ];

    summarySheet.addRow({ metric: 'Trainer Name', value: data.trainer.name });
    summarySheet.addRow({ metric: 'Employee ID', value: data.trainer.employeeId });
    summarySheet.addRow({ metric: 'Department', value: data.trainer.department });
    summarySheet.addRow({ metric: 'Total Lectures', value: data.summary.totalLectures });
    summarySheet.addRow({ metric: 'Completed', value: data.summary.completed });
    summarySheet.addRow({ metric: 'Partially Completed', value: data.summary.partiallyCompleted });
    summarySheet.addRow({ metric: 'Cancelled', value: data.summary.cancelled });
    summarySheet.addRow({ metric: 'Curriculum Completion', value: `${data.summary.curriculumCompletion}%` });

    const lecturesSheet = workbook.addWorksheet('Lectures');
    lecturesSheet.columns = [
      { header: 'Date', key: 'date', width: 15 },
      { header: 'Course', key: 'course', width: 20 },
      { header: 'Subject', key: 'subject', width: 20 },
      { header: 'Grade', key: 'grade', width: 15 },
      { header: 'Section', key: 'section', width: 15 },
      { header: 'Topic', key: 'topic', width: 30 },
      { header: 'Status', key: 'status', width: 20 },
    ];

    for (const lecture of data.lectures) {
      lecturesSheet.addRow({
        date: new Date(lecture.date).toLocaleDateString(),
        course: lecture.timetable?.course?.name || '',
        subject: lecture.timetable?.subject?.name || '',
        grade: lecture.timetable?.grade?.name || '',
        section: lecture.section?.name || '',
        topic: lecture.topicCovered || '',
        status: lecture.status,
      });
    }

    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }

  private async exportTrainerCsv(data: any) {
    const csv = createObjectCsvStringifier({
      header: [
        { id: 'date', title: 'Date' },
        { id: 'course', title: 'Course' },
        { id: 'subject', title: 'Subject' },
        { id: 'grade', title: 'Grade' },
        { id: 'section', title: 'Section' },
        { id: 'topic', title: 'Topic' },
        { id: 'status', title: 'Status' },
      ],
    });

    const records = data.lectures.map((l: any) => ({
      date: new Date(l.date).toLocaleDateString(),
      course: l.timetable?.course?.name || '',
      subject: l.timetable?.subject?.name || '',
      grade: l.timetable?.grade?.name || '',
      section: l.section?.name || '',
      topic: l.topicCovered || '',
      status: l.status,
    }));

    const header = csv.getHeaderString();
    const body = csv.stringifyRecords(records);
    return header + body;
  }

  async getAdminReport(reportType: string, filters: any, format: string = 'json') {
    let data: any;

    switch (reportType) {
      case 'trainer-wise':
        data = await this.getTrainerWiseReport(filters);
        break;
      case 'course-wise':
        data = await this.getCourseWiseReport(filters);
        break;
      case 'grade-wise':
        data = await this.getGradeWiseReport(filters);
        break;
      case 'section-wise':
        data = await this.getSectionWiseReport(filters);
        break;
      case 'subject-wise':
        data = await this.getSubjectWiseReport(filters);
        break;
      case 'curriculum-completion':
        data = await this.getCurriculumCompletionReport(filters);
        break;
      case 'cancelled-lectures':
        data = await this.getCancelledLecturesReport(filters);
        break;
      case 'holiday-summary':
        data = await this.getHolidaySummaryReport(filters);
        break;
      default:
        throw new BadRequestException(`Invalid report type: ${reportType}`);
    }

    if (format === 'pdf') {
      const doc = new PDFKit({ margin: 30, size: 'A4' });
      const buffers: Buffer[] = [];
      doc.on('data', (chunk: Buffer) => buffers.push(chunk));
      doc.fontSize(18).text(`${reportType.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())} Report`, { align: 'center' });
      doc.moveDown();
      doc.fontSize(11).text(JSON.stringify(data, null, 2));
      doc.end();
      return new Promise<Buffer>((resolve) => {
        doc.on('end', () => resolve(Buffer.concat(buffers)));
      });
    }

    if (format === 'excel') {
      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet('Report');

      const flatData = Array.isArray(data) ? data : [data];
      if (flatData.length > 0) {
        const headers = Object.keys(flatData[0]);
        sheet.columns = headers.map(h => ({ header: h, key: h, width: 20 }));
        for (const row of flatData) {
          sheet.addRow(row);
        }
      }

      const buffer = await workbook.xlsx.writeBuffer();
      return Buffer.from(buffer);
    }

    if (format === 'csv') {
      const flatData = Array.isArray(data) ? data : [data];
      const headers = flatData.length > 0 ? Object.keys(flatData[0]) : [];
      const csv = createObjectCsvStringifier({
        header: headers.map(h => ({ id: h, title: h })),
      });
      const header = csv.getHeaderString();
      const body = csv.stringifyRecords(flatData);
      return header + body;
    }

    return data;
  }

  private async getTrainerWiseReport(filters: any) {
    const profiles = await this.prisma.trainerProfile.findMany({
      include: {
        user: true,
        lectures: {
          where: {
            ...(filters.dateFrom || filters.dateTo ? {
              date: {
                ...(filters.dateFrom ? { gte: new Date(filters.dateFrom) } : {}),
                ...(filters.dateTo ? { lte: new Date(filters.dateTo) } : {}),
              },
            } : {}),
          },
        },
      },
    });

    return profiles.map(p => ({
      trainerId: p.id,
      name: p.fullName,
      employeeId: p.employeeId,
      department: p.department,
      totalLectures: p.lectures.length,
      completed: p.lectures.filter(l => l.status === 'COMPLETED').length,
      cancelled: p.lectures.filter(l => l.status === 'CANCELLED').length,
    }));
  }

  private async getCourseWiseReport(filters: any) {
    const courses = await this.prisma.course.findMany({
      include: {
        timetables: {
          include: { lectures: true },
        },
      },
    });

    return courses.map(c => ({
      courseId: c.id,
      name: c.name,
      code: c.code,
      totalTimetables: c.timetables.length,
      totalLectures: c.timetables.reduce((sum, t) => sum + t.lectures.length, 0),
    }));
  }

  private async getGradeWiseReport(filters: any) {
    const grades = await this.prisma.grade.findMany({
      include: {
        sections: true,
        timetables: {
          include: { lectures: true },
        },
      },
    });

    return grades.map(g => ({
      gradeId: g.id,
      name: g.name,
      level: g.level,
      totalSections: g.sections.length,
      totalTimetables: g.timetables.length,
      totalLectures: g.timetables.reduce((sum, t) => sum + t.lectures.length, 0),
    }));
  }

  private async getSectionWiseReport(filters: any) {
    const sections = await this.prisma.section.findMany({
      include: {
        grade: true,
        lectures: true,
        timetables: true,
      },
    });

    return sections.map(s => ({
      sectionId: s.id,
      name: s.name,
      grade: s.grade.name,
      totalLectures: s.lectures.length,
      totalTimetables: s.timetables.length,
    }));
  }

  private async getSubjectWiseReport(filters: any) {
    const subjects = await this.prisma.subject.findMany({
      include: {
        course: true,
        timetables: {
          include: { lectures: true },
        },
      },
    });

    return subjects.map(s => ({
      subjectId: s.id,
      name: s.name,
      code: s.code,
      course: s.course.name,
      totalTimetables: s.timetables.length,
      totalLectures: s.timetables.reduce((sum, t) => sum + t.lectures.length, 0),
    }));
  }

  private async getCurriculumCompletionReport(filters: any) {
    const trainers = await this.prisma.trainerProfile.findMany({
      include: {
        topicProgress: {
          include: { curriculumEntry: true },
        },
      },
    });

    return trainers.map(t => {
      const total = t.topicProgress.length;
      const completed = t.topicProgress.filter(tp => tp.status === 'COMPLETED').length;
      return {
        trainerId: t.id,
        name: t.fullName,
        totalTopics: total,
        completedTopics: completed,
        completionPercentage: total > 0 ? Math.round((completed / total) * 100) : 0,
      };
    });
  }

  private async getCancelledLecturesReport(filters: any) {
    const where: any = { status: 'CANCELLED' };
    if (filters.dateFrom) where.date = { gte: new Date(filters.dateFrom) };
    if (filters.dateTo) where.date = { ...where.date, lte: new Date(filters.dateTo) };

    const lectures = await this.prisma.lecture.findMany({
      where,
      include: {
        trainerProfile: true,
        timetable: {
          include: { course: true, subject: true, grade: true, section: true },
        },
      },
      orderBy: { date: 'desc' },
    });

    return lectures.map(l => ({
      id: l.id,
      date: l.date,
      trainer: l.trainerProfile?.fullName || '',
      course: l.timetable?.course?.name || '',
      subject: l.timetable?.subject?.name || '',
      reason: l.cancellationReason || '',
    }));
  }

  private async getHolidaySummaryReport(filters: any) {
    const where: any = {};
    if (filters.academicYearId) where.academicYearId = filters.academicYearId;
    if (filters.dateFrom) where.date = { gte: new Date(filters.dateFrom) };
    if (filters.dateTo) where.date = { ...where.date, lte: new Date(filters.dateTo) };

    const holidays = await this.prisma.holiday.findMany({
      where,
      orderBy: { date: 'asc' },
    });

    const typeCount: Record<string, number> = {};
    for (const h of holidays) {
      typeCount[h.type] = (typeCount[h.type] || 0) + 1;
    }

    return {
      total: holidays.length,
      byType: typeCount,
      holidays,
    };
  }

  async getDailyReport(date: string) {
    const startDate = new Date(date);
    startDate.setHours(0, 0, 0, 0);
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 1);

    const lectures = await this.prisma.lecture.findMany({
      where: {
        date: { gte: startDate, lt: endDate },
      },
      include: {
        trainerProfile: true,
        timetable: {
          include: { course: true, subject: true, grade: true, section: true },
        },
        section: true,
      },
      orderBy: [{ trainerProfileId: 'asc' }, { lectureNumber: 'asc' }],
    });

    const holiday = await this.prisma.holiday.findFirst({
      where: {
        date: { gte: startDate, lt: endDate },
      },
    });

    return {
      date,
      isHoliday: !!holiday,
      holiday: holiday || null,
      totalLectures: lectures.length,
      completed: lectures.filter(l => l.status === 'COMPLETED').length,
      cancelled: lectures.filter(l => l.status === 'CANCELLED').length,
      partiallyCompleted: lectures.filter(l => l.status === 'PARTIALLY_COMPLETED').length,
      lectures,
    };
  }

  async getWeeklyReport(year: number, week: number) {
    const firstDayOfYear = new Date(year, 0, 1);
    const daysOffset = (week - 1) * 7;
    const startDate = new Date(firstDayOfYear);
    startDate.setDate(startDate.getDate() + daysOffset);
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 7);

    const lectures = await this.prisma.lecture.findMany({
      where: {
        date: { gte: startDate, lt: endDate },
      },
      include: {
        trainerProfile: true,
        timetable: {
          include: { course: true, subject: true, grade: true, section: true },
        },
      },
      orderBy: [{ date: 'asc' }, { lectureNumber: 'asc' }],
    });

    const dailyBreakdown: any[] = [];
    for (let d = 0; d < 7; d++) {
      const day = new Date(startDate);
      day.setDate(day.getDate() + d);
      const dayStr = day.toISOString().split('T')[0];
      const dayLectures = lectures.filter(l => new Date(l.date).toISOString().split('T')[0] === dayStr);

      dailyBreakdown.push({
        date: dayStr,
        dayName: day.toLocaleDateString('en-US', { weekday: 'long' }),
        total: dayLectures.length,
        completed: dayLectures.filter(l => l.status === 'COMPLETED').length,
        cancelled: dayLectures.filter(l => l.status === 'CANCELLED').length,
      });
    }

    return {
      year,
      week,
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0],
      totalLectures: lectures.length,
      dailyBreakdown,
    };
  }

  async getMonthlyReport(year: number, month: number) {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59, 999);

    const lectures = await this.prisma.lecture.findMany({
      where: {
        date: { gte: startDate, lte: endDate },
      },
      include: {
        trainerProfile: true,
        timetable: {
          include: { course: true, subject: true, grade: true, section: true },
        },
      },
      orderBy: [{ date: 'asc' }, { lectureNumber: 'asc' }],
    });

    const daysInMonth = endDate.getDate();
    const dailyBreakdown = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const dayLectures = lectures.filter(l => new Date(l.date).getDate() === d);
      dailyBreakdown.push({
        day: d,
        total: dayLectures.length,
        completed: dayLectures.filter(l => l.status === 'COMPLETED').length,
        cancelled: dayLectures.filter(l => l.status === 'CANCELLED').length,
      });
    }

    return {
      month,
      year,
      totalLectures: lectures.length,
      completed: lectures.filter(l => l.status === 'COMPLETED').length,
      cancelled: lectures.filter(l => l.status === 'CANCELLED').length,
      partiallyCompleted: lectures.filter(l => l.status === 'PARTIALLY_COMPLETED').length,
      dailyBreakdown,
    };
  }

  async getYearlyReport(academicYearId: string) {
    const academicYear = await this.prisma.academicYear.findUnique({
      where: { id: academicYearId },
    });

    if (!academicYear) {
      throw new NotFoundException('Academic year not found');
    }

    const startDate = academicYear.startDate;
    const endDate = academicYear.endDate;

    const lectures = await this.prisma.lecture.findMany({
      where: {
        date: { gte: startDate, lte: endDate },
      },
      include: {
        trainerProfile: true,
        timetable: {
          include: { course: true, subject: true, grade: true, section: true },
        },
      },
      orderBy: { date: 'asc' },
    });

    const monthlyBreakdown = [];
    for (let m = 1; m <= 12; m++) {
      const monthLectures = lectures.filter(l => new Date(l.date).getMonth() + 1 === m);
      if (monthLectures.length > 0) {
        monthlyBreakdown.push({
          month: m,
          monthName: new Date(startDate.getFullYear(), m - 1, 1).toLocaleString('default', { month: 'long' }),
          total: monthLectures.length,
          completed: monthLectures.filter(l => l.status === 'COMPLETED').length,
          cancelled: monthLectures.filter(l => l.status === 'CANCELLED').length,
        });
      }
    }

    const trainerStats = await this.prisma.trainerProfile.findMany({
      include: {
        lectures: {
          where: {
            date: { gte: startDate, lte: endDate },
          },
        },
      },
    });

    return {
      academicYear: academicYear.name,
      period: { start: startDate, end: endDate },
      totalLectures: lectures.length,
      completed: lectures.filter(l => l.status === 'COMPLETED').length,
      cancelled: lectures.filter(l => l.status === 'CANCELLED').length,
      partiallyCompleted: lectures.filter(l => l.status === 'PARTIALLY_COMPLETED').length,
      monthlyBreakdown,
      trainerStats: trainerStats.map(t => ({
        name: t.fullName,
        total: t.lectures.length,
      })),
    };
  }

  async exportToPdf(data: any, template: string) {
    const doc = new PDFKit({ margin: 30, size: 'A4' });
    const buffers: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => buffers.push(chunk));

    doc.fontSize(16).text(template.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase()), { align: 'center' });
    doc.moveDown();
    doc.fontSize(10).text(JSON.stringify(data, null, 2));

    doc.end();
    return new Promise<Buffer>((resolve) => {
      doc.on('end', () => resolve(Buffer.concat(buffers)));
    });
  }

  async exportToExcel(data: any, sheetName: string = 'Sheet1') {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet(sheetName);

    const flatData = Array.isArray(data) ? data : [data];
    if (flatData.length > 0) {
      const headers = Object.keys(flatData[0]);
      sheet.columns = headers.map(h => ({ header: h, key: h, width: 20 }));
      for (const row of flatData) {
        sheet.addRow(row);
      }
    }

    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }

  async exportToCsv(data: any, headers: Array<{ id: string; title: string }>) {
    const csv = createObjectCsvStringifier({ header: headers });
    const headerStr = csv.getHeaderString();
    const body = csv.stringifyRecords(Array.isArray(data) ? data : [data]);
    return headerStr + body;
  }
}
