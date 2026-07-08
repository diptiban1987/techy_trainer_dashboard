import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTimetableDto } from './dto/create-timetable.dto';
import { UpdateTimetableDto } from './dto/update-timetable.dto';
import { TimetableStatus } from '@prisma/client';
import ExcelJS from 'exceljs';

@Injectable()
export class TimetableService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateTimetableDto, trainerProfileId: string) {
    return this.prisma.timetable.create({
      data: {
        ...dto,
        trainerProfileId,
      },
      include: {
        course: true,
        subject: true,
        grade: true,
        section: true,
        academicYear: true,
        trainerProfile: true,
      },
    });
  }

  async bulkCreate(dtos: CreateTimetableDto[], trainerProfileId: string) {
    return this.prisma.$transaction(async (tx) => {
      const created = [];
      for (const dto of dtos) {
        const entry = await tx.timetable.create({
          data: {
            ...dto,
            trainerProfileId,
          },
        });
        created.push(entry);
      }
      return created;
    });
  }

  async findAll(query: {
    trainerProfileId?: string;
    academicYearId?: string;
    day?: string;
    sectionId?: string;
    status?: TimetableStatus;
    page?: number;
    limit?: number;
  }) {
    const { trainerProfileId, academicYearId, day, sectionId, status, page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;

    const where: any = {};

    if (trainerProfileId) where.trainerProfileId = trainerProfileId;
    if (academicYearId) where.academicYearId = academicYearId;
    if (day) where.day = day;
    if (sectionId) where.sectionId = sectionId;
    if (status) where.status = status;

    const [data, total] = await Promise.all([
      this.prisma.timetable.findMany({
        where,
        skip,
        take: limit,
        include: {
          trainerProfile: true,
          academicYear: true,
          course: true,
          subject: true,
          grade: true,
          section: true,
        },
        orderBy: [{ day: 'asc' }, { periodNumber: 'asc' }],
      }),
      this.prisma.timetable.count({ where }),
    ]);

    return {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const timetable = await this.prisma.timetable.findUnique({
      where: { id },
      include: {
        trainerProfile: true,
        academicYear: true,
        course: true,
        subject: true,
        grade: true,
        section: true,
        lectures: true,
      },
    });

    if (!timetable) {
      throw new NotFoundException('Timetable entry not found');
    }

    return timetable;
  }

  async update(id: string, dto: UpdateTimetableDto) {
    await this.findOne(id);
    return this.prisma.timetable.update({
      where: { id },
      data: dto,
      include: {
        course: true,
        subject: true,
        grade: true,
        section: true,
        academicYear: true,
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.timetable.delete({ where: { id } });
  }

  async findByTrainerAndDay(trainerId: string, day: string) {
    return this.prisma.timetable.findMany({
      where: { trainerProfileId: trainerId, day },
      include: {
        course: true,
        subject: true,
        grade: true,
        section: true,
      },
      orderBy: { periodNumber: 'asc' },
    });
  }

  async getCurrentClass(trainerId: string) {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const now = new Date();
    const currentDay = days[now.getDay()];
    const currentTime = now.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });

    const timetables = await this.prisma.timetable.findMany({
      where: { trainerProfileId: trainerId, day: currentDay },
      include: {
        course: true,
        subject: true,
        grade: true,
        section: true,
      },
      orderBy: { periodNumber: 'asc' },
    });

    for (const tt of timetables) {
      if (currentTime >= tt.startTime && currentTime <= tt.endTime) {
        return tt;
      }
    }

    return null;
  }

  async getUpcomingClass(trainerId: string) {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const now = new Date();
    const currentDay = days[now.getDay()];
    const currentTime = now.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });

    const timetables = await this.prisma.timetable.findMany({
      where: { trainerProfileId: trainerId, day: currentDay },
      include: {
        course: true,
        subject: true,
        grade: true,
        section: true,
      },
      orderBy: { periodNumber: 'asc' },
    });

    for (const tt of timetables) {
      if (tt.startTime > currentTime) {
        return tt;
      }
    }

    return null;
  }

  async getTodayClasses(trainerId: string) {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const now = new Date();
    const currentDay = days[now.getDay()];

    return this.prisma.timetable.findMany({
      where: { trainerProfileId: trainerId, day: currentDay },
      include: {
        course: true,
        subject: true,
        grade: true,
        section: true,
      },
      orderBy: { periodNumber: 'asc' },
    });
  }

  async getTimetableForDate(trainerId: string, dateStr: string) {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    // Parse as local date (split YYYY-MM-DD) to avoid UTC-to-local timezone shift
    const [year, month, day] = dateStr.split('-').map(Number);
    const localDate = new Date(year, month - 1, day);
    const dayName = days[localDate.getDay()];

    return this.prisma.timetable.findMany({
      where: { trainerProfileId: trainerId, day: dayName },
      include: {
        course: true,
        subject: true,
        grade: true,
        section: true,
      },
      orderBy: { periodNumber: 'asc' },
    });
  }

  async submitForApproval(trainerId: string) {
    const timetables = await this.prisma.timetable.findMany({
      where: { trainerProfileId: trainerId },
    });

    if (timetables.length === 0) {
      throw new BadRequestException('No timetables to submit for approval');
    }

    const pendingCount = await this.prisma.timetable.count({
      where: { trainerProfileId: trainerId, status: TimetableStatus.PENDING },
    });

    if (pendingCount === 0) {
      throw new BadRequestException('No pending timetables to submit');
    }

    await this.prisma.timetable.updateMany({
      where: { trainerProfileId: trainerId, status: TimetableStatus.PENDING },
      data: { isLocked: true },
    });

    return { message: 'Timetable submitted for approval', submitted: pendingCount };
  }

  async approve(id: string, adminId: string) {
    const timetable = await this.findOne(id);

    await this.prisma.timetable.update({
      where: { id },
      data: {
        status: TimetableStatus.APPROVED,
        isLocked: true,
        approvedBy: adminId,
        approvedAt: new Date(),
      },
    });

    return { message: 'Timetable approved successfully' };
  }

  async reject(id: string, adminId: string, remarks: string) {
    await this.findOne(id);

    await this.prisma.timetable.update({
      where: { id },
      data: {
        status: TimetableStatus.REJECTED,
        adminRemarks: remarks,
      },
    });

    return { message: 'Timetable rejected' };
  }

  async returnForCorrection(id: string, adminId: string, remarks: string) {
    await this.findOne(id);

    await this.prisma.timetable.update({
      where: { id },
      data: {
        status: TimetableStatus.RETURNED,
        adminRemarks: remarks,
      },
    });

    return { message: 'Timetable returned for correction' };
  }

  async unlock(trainerId: string) {
    await this.prisma.timetable.updateMany({
      where: { trainerProfileId: trainerId },
      data: { isLocked: false, status: TimetableStatus.PENDING },
    });

    return { message: 'Timetable unlocked and reset to pending' };
  }

  async importFromExcel(file: Express.Multer.File, academicYearId: string, trainerProfileId?: string) {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(file.buffer as any);
    const worksheet = workbook.getWorksheet(1);

    if (!worksheet) {
      throw new BadRequestException('No worksheet found in the Excel file');
    }

    const row1Cell1 = String(worksheet.getRow(1).getCell(1).value || '').trim().toLowerCase();
    const row1Cell3 = String(worksheet.getRow(1).getCell(3).value || '').trim().toLowerCase();
    const row2Cell1 = String(worksheet.getRow(2).getCell(1).value || '').trim().toLowerCase();
    const row2Cell2 = String(worksheet.getRow(2).getCell(2).value || '').trim().toLowerCase();
    const row2Cell3 = String(worksheet.getRow(2).getCell(3).value || '').trim().toLowerCase();

    const isClassesFormat = 
      (row2Cell1 === 'date' && row2Cell2.includes('trainer')) ||
      row1Cell3.includes('lecture') ||
      row2Cell3.includes('lecture time') ||
      row1Cell1.includes('lecture');

    if (isClassesFormat) {
      return this.importFromClassesExcel(worksheet, academicYearId, trainerProfileId);
    }

    return this.importFromStandardExcel(worksheet, academicYearId, trainerProfileId);
  }

  private async importFromClassesExcel(
    worksheet: ExcelJS.Worksheet,
    academicYearId: string,
    trainerProfileId?: string,
  ) {
    const errors: string[] = [];
    let imported = 0;
    let skipped = 0;

    const courses = await this.prisma.course.findMany({ where: { isActive: true } });
    const grades = await this.prisma.grade.findMany({ where: { isActive: true } });
    const sections = await this.prisma.section.findMany({ where: { isActive: true, academicYearId } });

    const courseMap = new Map<string, string>();
    courses.forEach(c => {
      courseMap.set(c.name.toLowerCase(), c.id);
      courseMap.set(c.name.toLowerCase().replace(/\s+/g, ''), c.id);
      const words = c.name.toLowerCase().split(/\s+/);
      words.forEach(w => {
        if (w.length > 2) courseMap.set(w, c.id);
      });
    });

    const findCourseId = (name: string): string | undefined => {
      if (!name) return undefined;
      const lower = name.toLowerCase().trim();
      if (courseMap.has(lower)) return courseMap.get(lower);
      if (courseMap.has(lower.replace(/\s+/g, ''))) return courseMap.get(lower.replace(/\s+/g, ''));
      for (const [key, id] of courseMap) {
        if (key.includes(lower) || lower.includes(key)) return id;
      }
      return undefined;
    };

    const gradeMap = new Map<string, any>();
    grades.forEach(g => {
      gradeMap.set(g.name.toLowerCase(), g);
      gradeMap.set(String(g.level), g);
    });

    const sectionLetterMap: Record<string, string> = {
      j: 'Jasmin', J: 'Jasmin',
      r: 'Rose', R: 'Rose',
      l: 'Lily', L: 'Lily',
      v: 'Vedantu', V: 'Vedantu',
    };

    const timeToPeriod: Record<string, { period: number; startTime: string; endTime: string }> = {
      '10:20': { period: 1, startTime: '10:20', endTime: '11:05' },
      '11:05': { period: 2, startTime: '11:05', endTime: '11:50' },
      '11:50': { period: 3, startTime: '11:50', endTime: '12:40' },
      '12:40': { period: 4, startTime: '12:40', endTime: '13:25' },
      '13:45': { period: 5, startTime: '13:45', endTime: '14:25' },
      '14:25': { period: 6, startTime: '14:25', endTime: '15:05' },
      '15:05': { period: 7, startTime: '15:05', endTime: '15:50' },
    };

    const parseTime = (timeStr: string): string | null => {
      if (!timeStr) return null;
      let t = timeStr.trim().toLowerCase().replace(/\./g, ':').replace(/\s+/g, '');
      const ampm = t.includes('am') ? 'am' : t.includes('pm') ? 'pm' : '';
      t = t.replace(/am|pm/g, '');
      const parts = t.split(':');
      if (parts.length < 2) return null;
      let hours = parseInt(parts[0], 10);
      const minutes = parseInt(parts[1], 10);
      if (isNaN(hours) || isNaN(minutes)) return null;
      if (ampm === 'pm' && hours < 12) hours += 12;
      if (ampm === 'am' && hours === 12) hours = 0;
      return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
    };

    const parseGradeSection = (gs: string): { grade: string; section: string } | null => {
      if (!gs) return null;
      const trimmed = gs.trim();
      const match = trimmed.match(/^(\d+)\s*([A-Za-z])\s*$/);
      if (match) {
        return { grade: match[1], section: match[2] };
      }
      const match2 = trimmed.match(/^(\d+)\s*[-_]?\s*(\w+)$/);
      if (match2) {
        return { grade: match2[1], section: match2[2] };
      }
      return null;
    };

    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const dataStartRow = 3;

    for (let r = dataStartRow; r <= worksheet.rowCount; r++) {
      const row = worksheet.getRow(r);
      const dateValue = row.getCell(1).value;
      const trainerName = String(row.getCell(2).value || '').trim();

      if (!dateValue) {
        skipped++;
        continue;
      }

      let dateObj: Date | null = null;
      if (dateValue instanceof Date) {
        dateObj = dateValue;
      } else if (typeof dateValue === 'string') {
        dateObj = new Date(dateValue);
      } else if (dateValue && typeof dateValue === 'object' && 'text' in dateValue) {
        dateObj = new Date(String((dateValue as any).text));
      }

      if (!dateObj || isNaN(dateObj.getTime())) {
        errors.push(`Row ${r}: Invalid date`);
        continue;
      }

      const dayName = days[dateObj.getDay()];

      for (let lectureIdx = 0; lectureIdx < 5; lectureIdx++) {
        const baseCol = 3 + lectureIdx * 5;
        const lectureTime = String(row.getCell(baseCol).value || '').trim();
        const gradeSection = String(row.getCell(baseCol + 1).value || '').trim();
        const courseName = String(row.getCell(baseCol + 2).value || '').trim();
        const topicCovered = String(row.getCell(baseCol + 3).value || '').trim();

        if (!lectureTime && !gradeSection && !courseName) {
          continue;
        }

        if (lectureTime.toLowerCase().includes('suspended') || lectureTime.toLowerCase().includes('cancelled')) {
          continue;
        }

        const startTime = parseTime(lectureTime);
        if (!startTime) {
          errors.push(`Row ${r} Lecture ${lectureIdx + 1}: Could not parse time "${lectureTime}"`);
          continue;
        }

        const periodInfo = timeToPeriod[startTime] || { period: lectureIdx + 1, startTime, endTime: startTime };

        const gs = parseGradeSection(gradeSection);
        if (!gs) {
          errors.push(`Row ${r} Lecture ${lectureIdx + 1}: Could not parse grade/section "${gradeSection}"`);
          continue;
        }

        const grade = gradeMap.get(gs.grade.toLowerCase()) || gradeMap.get(gs.grade);
        if (!grade) {
          errors.push(`Row ${r} Lecture ${lectureIdx + 1}: Grade "${gs.grade}" not found`);
          continue;
        }

        const sectionName = sectionLetterMap[gs.section] || gs.section;
        const section = sections.find(s =>
          s.gradeId === grade.id &&
          (s.name.toLowerCase() === sectionName.toLowerCase() ||
           s.name.toLowerCase().startsWith(gs.section.toLowerCase()))
        );

        if (!section) {
          errors.push(`Row ${r} Lecture ${lectureIdx + 1}: Section "${gs.section}" not found for grade "${gs.grade}"`);
          continue;
        }

        let courseId: string | undefined;
        if (courseName) {
          courseId = findCourseId(courseName);
        }
        if (!courseId) {
          courseId = courses[0]?.id;
        }
        if (!courseId) {
          errors.push(`Row ${r} Lecture ${lectureIdx + 1}: No course found`);
          continue;
        }

        const subject = await this.prisma.subject.findFirst({
          where: { courseId, isActive: true },
        });
        if (!subject) {
          errors.push(`Row ${r} Lecture ${lectureIdx + 1}: No subject found for course`);
          continue;
        }

        try {
          await this.prisma.timetable.create({
            data: {
              trainerProfileId: trainerProfileId || '',
              academicYearId,
              courseId,
              subjectId: subject.id,
              gradeId: grade.id,
              sectionId: section.id,
              day: dayName,
              periodNumber: periodInfo.period,
              startTime: periodInfo.startTime,
              endTime: periodInfo.endTime,
              remarks: topicCovered || null,
              status: TimetableStatus.PENDING,
            },
          });
          imported++;
        } catch (error: any) {
          if (error.code === 'P2002') {
            skipped++;
          } else {
            errors.push(`Row ${r} Lecture ${lectureIdx + 1}: ${error.message}`);
          }
        }
      }
    }

    return { imported, errors, skipped, entries: [] };
  }

  private async importFromStandardExcel(
    worksheet: ExcelJS.Worksheet,
    academicYearId: string,
    trainerProfileId?: string,
  ) {
    const errors: string[] = [];
    let imported = 0;
    let skipped = 0;
    let successCount = 0;

    const headerRow = worksheet.getRow(1);
    const columnMap: Record<string, number> = {};

    headerRow.eachCell((cell, colNumber) => {
      const header = String(cell.value || '').trim().toLowerCase();
      columnMap[header] = colNumber;
    });

    const dayCol = columnMap['day'];
    const periodCol = columnMap['period number'] || columnMap['period'];
    const startTimeCol = columnMap['start time'];
    const endTimeCol = columnMap['end time'];
    const courseCol = columnMap['course'];
    const gradeCol = columnMap['grade'];
    const sectionCol = columnMap['section'];
    const subjectCol = columnMap['subject'];
    const remarksCol = columnMap['remarks'];

    if (!dayCol || !periodCol || !startTimeCol || !endTimeCol || !courseCol || !gradeCol || !sectionCol) {
      throw new BadRequestException('Missing required columns. Required: Day, Period Number, Start Time, End Time, Course, Grade, Section. Or upload the classes_taken Excel format.');
    }

    const validDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

    const courses = await this.prisma.course.findMany({ where: { isActive: true } });
    const grades = await this.prisma.grade.findMany({ where: { isActive: true } });

    const courseMap = new Map(courses.map(c => [c.name.toLowerCase(), c.id]));
    const gradeMap = new Map(grades.map(g => [g.name.toLowerCase(), g]));

    const rowPromises: Promise<void>[] = [];

    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;

      const dayValue = String(row.getCell(dayCol).value || '').trim();
      const periodValue = row.getCell(periodCol).value;
      const startTimeValue = String(row.getCell(startTimeCol).value || '').trim();
      const endTimeValue = String(row.getCell(endTimeCol).value || '').trim();
      const courseValue = String(row.getCell(courseCol).value || '').trim();
      const gradeValue = String(row.getCell(gradeCol).value || '').trim();
      const sectionValue = String(row.getCell(sectionCol).value || '').trim();
      const subjectValue = subjectCol ? String(row.getCell(subjectCol).value || '').trim() : '';
      const remarksValue = remarksCol ? String(row.getCell(remarksCol).value || '').trim() : '';

      if (!dayValue && !periodValue && !courseValue) {
        skipped++;
        return;
      }

      if (!dayValue || !validDays.includes(dayValue)) {
        errors.push(`Row ${rowNumber}: Invalid day "${dayValue}"`);
        return;
      }

      const periodNumber = typeof periodValue === 'number' ? periodValue : parseInt(String(periodValue), 10);
      if (isNaN(periodNumber) || periodNumber < 1) {
        errors.push(`Row ${rowNumber}: Invalid period number "${periodValue}"`);
        return;
      }

      if (!startTimeValue || !endTimeValue) {
        errors.push(`Row ${rowNumber}: Start time and end time are required`);
        return;
      }

      const courseId = courseMap.get(courseValue.toLowerCase());
      if (!courseId) {
        errors.push(`Row ${rowNumber}: Course "${courseValue}" not found`);
        return;
      }

      const grade = gradeMap.get(gradeValue.toLowerCase());
      if (!grade) {
        errors.push(`Row ${rowNumber}: Grade "${gradeValue}" not found`);
        return;
      }

      rowPromises.push(
        this.prisma.section.findFirst({
          where: {
            name: sectionValue,
            gradeId: grade.id,
            academicYearId,
            isActive: true,
          },
        }).then(async (section) => {
          if (!section) {
            errors.push(`Row ${rowNumber}: Section "${sectionValue}" not found for grade "${gradeValue}"`);
            return;
          }

          let subjectId: string | null = null;
          if (subjectValue) {
            const subject = await this.prisma.subject.findFirst({
              where: {
                name: subjectValue,
                courseId,
                isActive: true,
              },
            });
            if (subject) {
              subjectId = subject.id;
            }
          }

          if (!subjectId) {
            const defaultSubject = await this.prisma.subject.findFirst({
              where: { courseId, isActive: true },
            });
            if (defaultSubject) {
              subjectId = defaultSubject.id;
            } else {
              errors.push(`Row ${rowNumber}: No subject found for course "${courseValue}". Please create a subject first.`);
              return;
            }
          }

          try {
            await this.prisma.timetable.create({
              data: {
                trainerProfileId: trainerProfileId || '',
                academicYearId,
                courseId,
                subjectId,
                gradeId: grade.id,
                sectionId: section.id,
                day: dayValue,
                periodNumber,
                startTime: startTimeValue,
                endTime: endTimeValue,
                remarks: remarksValue || null,
                status: TimetableStatus.PENDING,
              },
            });
            successCount++;
          } catch (error: any) {
            if (error.code === 'P2002') {
              errors.push(`Row ${rowNumber}: Duplicate entry for ${dayValue} period ${periodNumber} in section ${sectionValue}`);
            } else {
              errors.push(`Row ${rowNumber}: ${error.message}`);
            }
          }
        })
      );
    });

    await Promise.all(rowPromises);
    imported = successCount;

    return { imported, errors, skipped };
  }

  generateTemplate(): Buffer {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Timetable Template');

    worksheet.columns = [
      { header: 'Day', key: 'day', width: 15 },
      { header: 'Period Number', key: 'periodNumber', width: 15 },
      { header: 'Start Time', key: 'startTime', width: 15 },
      { header: 'End Time', key: 'endTime', width: 15 },
      { header: 'Course', key: 'course', width: 20 },
      { header: 'Grade', key: 'grade', width: 10 },
      { header: 'Section', key: 'section', width: 10 },
      { header: 'Subject', key: 'subject', width: 25 },
      { header: 'Remarks', key: 'remarks', width: 25 },
    ];

    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4472C4' },
    };
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };

    worksheet.addRow(['Monday', 1, '10:20', '11:05', 'Robotics', 7, 'J', 'Scratch Programming', '']);
    worksheet.addRow(['Monday', 2, '11:05', '11:50', 'Computer', 8, 'L', 'MS Word', '']);
    worksheet.addRow(['Tuesday', 3, '11:50', '12:40', 'Robotics', 6, 'R', 'Python Basics', '']);

    worksheet.columns.forEach((column) => {
      if (!column || !column.eachCell) return;
      let maxLen = column.header ? column.header.length : 10;
      column.eachCell({ includeEmpty: false }, (cell) => {
        const len = cell.value ? String(cell.value).length : 0;
        if (len > maxLen) maxLen = len;
      });
      column.width = maxLen + 2;
    });

    return workbook.xlsx.writeBuffer() as unknown as Buffer;
  }

  async importFromText(text: string, academicYearId: string, trainerProfileId?: string) {
    const lines = text.split('\n').filter(line => line.trim());
    const errors: string[] = [];
    const entries: any[] = [];
    let imported = 0;

    const validDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

    const dayAliases: Record<string, string> = {
      mon: 'Monday', monday: 'Monday',
      tue: 'Tuesday', tuesday: 'Tuesday', tueday: 'Tuesday', tuseday: 'Tuesday', fuesday: 'Tuesday',
      wed: 'Wednesday', wednesday: 'Wednesday',
      thu: 'Thursday', thursday: 'Thursday', thusday: 'Thursday',
      fri: 'Friday', friday: 'Friday',
      sat: 'Saturday', saturday: 'Saturday',
      sun: 'Sunday', sunday: 'Sunday',
    };

    const normalizeDay = (raw: string): string | null => {
      const lower = raw.toLowerCase().trim();
      if (dayAliases[lower]) return dayAliases[lower];
      for (const [alias, full] of Object.entries(dayAliases)) {
        if (lower.startsWith(alias)) return full;
      }
      return null;
    };

    const courses = await this.prisma.course.findMany({ where: { isActive: true } });
    const grades = await this.prisma.grade.findMany({ where: { isActive: true } });
    const sections = await this.prisma.section.findMany({ where: { isActive: true, academicYearId } });

    const courseMap = new Map(courses.map(c => [c.name.toLowerCase(), c.id]));
    const gradeMap = new Map(grades.map(g => [g.name.toLowerCase(), g]));
    const sectionMap = new Map(sections.map(s => [`${s.gradeId}-${s.name.toLowerCase()}`, s.id]));

    const defaultPeriodTimes: Record<number, { startTime: string; endTime: string }> = {
      1: { startTime: '10:20', endTime: '11:05' },
      2: { startTime: '11:05', endTime: '11:50' },
      3: { startTime: '11:50', endTime: '12:40' },
      4: { startTime: '12:40', endTime: '13:25' },
      5: { startTime: '13:45', endTime: '14:25' },
      6: { startTime: '14:25', endTime: '15:05' },
      7: { startTime: '15:05', endTime: '15:50' },
    };

    const extractPeriodTimes = (text: string): Record<number, { startTime: string; endTime: string }> => {
      const times = { ...defaultPeriodTimes };
      const timePattern = /(\d{1,2}:\d{2})\s*[-\u2013]\s*(\d{1,2}:\d{2})/g;
      const allTimes: string[] = [];
      let match;
      while ((match = timePattern.exec(text)) !== null) {
        allTimes.push(match[1], match[2]);
      }
      const periodTimes = allTimes.filter(t => {
        const [h] = t.split(':').map(Number);
        return h >= 10 && h <= 16;
      });
      let periodNum = 1;
      for (let i = 0; i < periodTimes.length - 1 && periodNum <= 7; i += 2) {
        const start = periodTimes[i];
        const end = periodTimes[i + 1];
        if (start === '13:25' && end === '13:45') {
          continue;
        }
        times[periodNum] = { startTime: start, endTime: end };
        periodNum++;
      }
      return times;
    };

    const isOcrTable = (text: string): boolean => {
      const hasDayRows = /\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|fuesday|thusday|tuseday)\b/i.test(text);
      const hasPeriodHeaders = /period\s*\d/i.test(text) || /\d{1,2}:\d{2}\s*[-\u2013]\s*\d{1,2}:\d{2}/.test(text);
      const hasCellCodes = /\b\d[A-Z]\b/i.test(text);
      return hasDayRows && (hasPeriodHeaders || hasCellCodes);
    };

    const parseOcrTable = (text: string): { day: string; periodNumber: number; grade: string; section: string }[] => {
      const results: { day: string; periodNumber: number; grade: string; section: string }[] = [];
      const periodTimes = extractPeriodTimes(text);
      const cellPattern = /\b(\d)([A-Za-z])\b/g;

      const dayLines = text.split('\n');
      for (const line of dayLines) {
        const dayMatch = line.match(/\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|fuesday|thusday|tuseday|mon|tue|wed|thu|fri|sat)\b/i);
        if (!dayMatch) continue;
        const day = normalizeDay(dayMatch[1]);
        if (!day) continue;

        let periodNum = 0;
        const cells = line.split(/[\|\[\]\(\)\{\}\/\\]|\t|\s{2,}/).filter(c => c.trim());
        for (const cell of cells) {
          if (normalizeDay(cell) === day) continue;
          if (cell.toLowerCase().trim() === 'break' || cell.toLowerCase().trim() === 'lunch') continue;
          periodNum++;
          if (periodNum > 7) break;
          const cellMatches = cell.match(cellPattern);
          if (!cellMatches) continue;
          for (const cm of cellMatches) {
            const gradeDigit = cm[0];
            const sectionLetter = cm[1].toUpperCase();
            const gradeObj = gradeMap.get(gradeDigit);
            if (!gradeObj) continue;
            const sectionKey = `${gradeObj.id}-${sectionLetter.toLowerCase() === 'j' ? 'jasmin' : sectionLetter.toLowerCase() === 'r' ? 'rose' : sectionLetter.toLowerCase() === 'l' ? 'lily' : sectionLetter.toLowerCase() === 'v' ? 'vedantu' : sectionLetter.toLowerCase()}`;
            let sectionId = sectionMap.get(sectionKey);
            if (!sectionId) {
              for (const [key, sid] of sectionMap.entries()) {
                if (key.startsWith(gradeObj.id + '-')) {
                  const secName = key.split('-')[1];
                  if (secName.startsWith(sectionLetter.toLowerCase())) {
                    sectionId = sid;
                    break;
                  }
                }
              }
            }
            if (!sectionId) continue;
            results.push({
              day,
              periodNumber: periodNum,
              grade: gradeObj.name,
              section: sectionLetter,
            });
          }
        }
      }
      return results;
    };

    const detectSeparator = (line: string): string => {
      if (line.includes('\t')) return '\t';
      if (line.includes('|')) return '|';
      if (line.includes(',')) return ',';
      return 'structured';
    };

    const parseCSVLine = (line: string, separator: string): string[] => {
      if (separator === '|') {
        return line.split('|').map(s => s.trim()).filter(s => s);
      }
      if (separator === '\t') {
        return line.split('\t').map(s => s.trim());
      }
      const result: string[] = [];
      let current = '';
      let inQuotes = false;
      for (const char of line) {
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === separator && !inQuotes) {
          result.push(current.trim());
          current = '';
        } else {
          current += char;
        }
      }
      result.push(current.trim());
      return result;
    };

    const isOcr = isOcrTable(text);
    const periodTimes = extractPeriodTimes(text);

    if (isOcr) {
      const ocrEntries = parseOcrTable(text);
      for (const parsed of ocrEntries) {
        const grade = gradeMap.get(parsed.grade.toLowerCase());
        if (!grade) {
          errors.push(`Grade "${parsed.grade}" not found`);
          continue;
        }
        const sectionKey = `${grade.id}-${parsed.section.toLowerCase() === 'j' ? 'jasmin' : parsed.section.toLowerCase() === 'r' ? 'rose' : parsed.section.toLowerCase() === 'l' ? 'lily' : parsed.section.toLowerCase() === 'v' ? 'vedantu' : parsed.section.toLowerCase()}`;
        let sectionId = sectionMap.get(sectionKey);
        if (!sectionId) {
          for (const [key, sid] of sectionMap.entries()) {
            if (key.startsWith(grade.id + '-')) {
              const secName = key.split('-')[1];
              if (secName.startsWith(parsed.section.toLowerCase())) {
                sectionId = sid;
                break;
              }
            }
          }
        }
        if (!sectionId) {
          errors.push(`Section "${parsed.section}" not found for grade "${parsed.grade}"`);
          continue;
        }
        const defaultCourse = courses[0];
        if (!defaultCourse) {
          errors.push('No courses found. Please create a course first.');
          continue;
        }
        const defaultSubject = await this.prisma.subject.findFirst({
          where: { courseId: defaultCourse.id, isActive: true },
        });
        if (!defaultSubject) {
          errors.push('No subjects found. Please create a subject first.');
          continue;
        }
        const pt = periodTimes[parsed.periodNumber] || defaultPeriodTimes[parsed.periodNumber];
        try {
          const entry = await this.prisma.timetable.create({
            data: {
              trainerProfileId: trainerProfileId || '',
              academicYearId,
              courseId: defaultCourse.id,
              subjectId: defaultSubject.id,
              gradeId: grade.id,
              sectionId,
              day: parsed.day,
              periodNumber: parsed.periodNumber,
              startTime: pt.startTime,
              endTime: pt.endTime,
              status: TimetableStatus.PENDING,
            },
            include: { course: true, subject: true, grade: true, section: true },
          });
          entries.push(entry);
          imported++;
        } catch (error: any) {
          if (error.code === 'P2002') {
            errors.push(`Duplicate: ${parsed.day} period ${parsed.periodNumber} section ${parsed.section}`);
          } else {
            errors.push(error.message);
          }
        }
      }
      return { imported, errors, entries };
    }

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      const separator = detectSeparator(line);
      let parsed: any = null;

      if (separator === 'structured') {
        const structuredPattern = /(\w+)\s+Period\s+(\d+):\s*(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2}),?\s*(\w+)\s+Grade\s+(\d+)-(\w+),?\s*(.*)/i;
        const match = line.match(structuredPattern);
        if (!match) continue;
        parsed = {
          day: match[1],
          period: parseInt(match[2], 10),
          startTime: match[3],
          endTime: match[4],
          course: match[5],
          grade: match[6],
          section: match[7],
          subject: match[8] || '',
          remarks: '',
        };
      } else {
        const parts = parseCSVLine(line, separator);
        if (parts.length < 7) {
          errors.push(`Line ${i + 1}: Insufficient columns (found ${parts.length}, need at least 7)`);
          continue;
        }
        parsed = {
          day: parts[0],
          period: parseInt(parts[1], 10),
          startTime: parts[2],
          endTime: parts[3],
          course: parts[4],
          grade: parts[5],
          section: parts[6],
          subject: parts[7] || '',
          remarks: parts[8] || '',
        };
      }

      const day = normalizeDay(parsed.day);
      if (!day) {
        errors.push(`Line ${i + 1}: Invalid day "${parsed.day}"`);
        continue;
      }
      parsed.day = day;

      if (isNaN(parsed.period) || parsed.period < 1) {
        errors.push(`Line ${i + 1}: Invalid period number "${parsed.period}"`);
        continue;
      }

      const courseId = courseMap.get(parsed.course.toLowerCase());
      if (!courseId) {
        errors.push(`Line ${i + 1}: Course "${parsed.course}" not found`);
        continue;
      }

      const grade = gradeMap.get(parsed.grade.toLowerCase());
      if (!grade) {
        errors.push(`Line ${i + 1}: Grade "${parsed.grade}" not found`);
        continue;
      }

      const section = await this.prisma.section.findFirst({
        where: {
          name: parsed.section,
          gradeId: grade.id,
          academicYearId,
          isActive: true,
        },
      });

      if (!section) {
        errors.push(`Line ${i + 1}: Section "${parsed.section}" not found for grade "${parsed.grade}"`);
        continue;
      }

      let subjectId: string | null = null;
      if (parsed.subject) {
        const subject = await this.prisma.subject.findFirst({
          where: { name: parsed.subject, courseId, isActive: true },
        });
        if (subject) subjectId = subject.id;
      }
      if (!subjectId) {
        const defaultSubject = await this.prisma.subject.findFirst({
          where: { courseId, isActive: true },
        });
        if (defaultSubject) {
          subjectId = defaultSubject.id;
        } else {
          errors.push(`Line ${i + 1}: No subject found for course "${parsed.course}"`);
          continue;
        }
      }

      try {
        const entry = await this.prisma.timetable.create({
          data: {
            trainerProfileId: trainerProfileId || '',
            academicYearId,
            courseId,
            subjectId,
            gradeId: grade.id,
            sectionId: section.id,
            day: parsed.day,
            periodNumber: parsed.period,
            startTime: parsed.startTime,
            endTime: parsed.endTime,
            remarks: parsed.remarks || null,
            status: TimetableStatus.PENDING,
          },
          include: { course: true, subject: true, grade: true, section: true },
        });
        entries.push(entry);
        imported++;
      } catch (error: any) {
        if (error.code === 'P2002') {
          errors.push(`Line ${i + 1}: Duplicate entry for ${parsed.day} period ${parsed.period} in section ${parsed.section}`);
        } else {
          errors.push(`Line ${i + 1}: ${error.message}`);
        }
      }
    }

    return { imported, errors, entries };
  }
}
