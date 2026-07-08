import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCurriculumDto } from './dto/create-curriculum.dto';
import { UpdateCurriculumDto } from './dto/update-curriculum.dto';

@Injectable()
export class CurriculumService {
  private readonly MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  constructor(private prisma: PrismaService) {}

  async create(dto: CreateCurriculumDto) {
    return this.prisma.curriculumEntry.create({ data: dto });
  }

  async findAll(query: {
    academicYearId?: string;
    courseId?: string;
    gradeId?: string;
    subjectId?: string;
    month?: string;
    topic?: string;
    page?: number;
    limit?: number;
  }) {
    const { academicYearId, courseId, gradeId, subjectId, month, topic, page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;

    const where: any = { isActive: true };

    if (academicYearId) where.academicYearId = academicYearId;
    if (courseId) where.courseId = courseId;
    if (gradeId) where.gradeId = gradeId;
    if (subjectId) where.subjectId = subjectId;
    if (month) where.month = month;
    if (topic) where.topic = { contains: topic, mode: 'insensitive' };

    const [data, total] = await Promise.all([
      this.prisma.curriculumEntry.findMany({
        where,
        skip,
        take: limit,
        include: {
          academicYear: true,
          course: true,
          grade: true,
          subject: true,
        },
        orderBy: [{ orderIndex: 'asc' }, { month: 'asc' }],
      }),
      this.prisma.curriculumEntry.count({ where }),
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
    const entry = await this.prisma.curriculumEntry.findUnique({
      where: { id },
      include: {
        academicYear: true,
        course: true,
        grade: true,
        subject: true,
        topicProgress: true,
      },
    });

    if (!entry) {
      throw new NotFoundException('Curriculum entry not found');
    }

    return entry;
  }

  async update(id: string, dto: UpdateCurriculumDto) {
    await this.findOne(id);
    return this.prisma.curriculumEntry.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.curriculumEntry.update({
      where: { id },
      data: { isActive: false },
    });
  }

  async importFromExcel(file: Express.Multer.File) {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(file.buffer as any);
    const worksheet = workbook.worksheets[0];

    if (!worksheet) {
      throw new BadRequestException('No worksheet found in the Excel file');
    }

    const rows: any[] = [];
    let currentMonth = '';
    let currentChapter = '';
    let parsedGrade = '';
    let parsedCourse = '';
    let parsedTrainerName = '';
    let parsedAcademicYear = '';

    worksheet.eachRow((row, rowNumber) => {
      const cells = (row.values as any[]).slice(1).map(c => c?.toString()?.trim() || '');
      if (cells.length === 0 || cells.every(c => !c)) return;

      const cell0 = cells[0] || '';

      // Check if it is a Class Header row
      // Example: "Class VI Robotics - (Jasmin,Rose,Lily) (Session 2026–27)"
      const gradeMatch = cell0.match(/Class\s+([a-zA-Z0-9]+)/i);
      const yearMatch = cell0.match(/Session\s+(\d{4})[–-](\d{2,4})/i);

      if (gradeMatch && (cell0.includes('Session') || cell0.includes('Class'))) {
        let rawGrade = gradeMatch[1].trim().toUpperCase();
        // Map roman numerals to arabic
        if (rawGrade === 'VI') rawGrade = '6';
        else if (rawGrade === 'VII') rawGrade = '7';
        else if (rawGrade === 'VIII') rawGrade = '8';
        parsedGrade = rawGrade;

        const courseMatch = cell0.match(/Robotics|Computer|Science|Math|English|Hindi|Sanskrit/i);
        if (courseMatch) {
          parsedCourse = courseMatch[0];
        }

        if (yearMatch) {
          // Normalize year format (e.g. 2026-27)
          const secondPart = yearMatch[2];
          const formattedYear = secondPart.length === 4 ? `${yearMatch[1]}-${secondPart.substring(2)}` : `${yearMatch[1]}-${secondPart}`;
          parsedAcademicYear = formattedYear;
        }
        
        currentMonth = '';
        currentChapter = '';
        return;
      }

      // Check if it is a Teacher Name row
      const teacherMatch = cell0.match(/Teacher\s*Name\s*:\s*(.+)/i);
      if (teacherMatch) {
        parsedTrainerName = teacherMatch[1].trim();
        return;
      }

      // Check if the first cell contains a Month name
      if (cell0 && this.MONTHS.includes(cell0)) {
        currentMonth = cell0;
      }

      // If the row contains headers like "MONTHS", "CHAPTERS", skip it
      if (cell0.toUpperCase() === 'MONTHS' || cells[1]?.toUpperCase()?.includes('CHAPTERS') || cells[1]?.toUpperCase()?.includes('TOPICS')) {
        return;
      }

      // Check if it's a chapter separator
      if (cell0 && /^CHAPTER/i.test(cell0)) {
        currentChapter = cell0;
        return;
      }

      // The topic name is typically in column B (cells[1])
      const topicName = cells[1] || '';
      if (!topicName) return;

      const periods = parseInt(cells[2] || '1', 10) || 1;
      const weightage = cells[3] || '';

      if (currentMonth) {
        rows.push({
          month: currentMonth,
          chapter: currentChapter || undefined,
          topic: topicName,
          requiredPeriods: periods,
          weightage: weightage || undefined,
          parsedGrade,
          parsedCourse,
          parsedTrainerName,
          parsedAcademicYear,
        });
      }
    });

    if (rows.length === 0) {
      throw new BadRequestException('No valid curriculum data found in the Excel file');
    }

    const createdEntries = [];
    const gradeCache: Record<string, string> = {};
    const courseCache: Record<string, string> = {};
    const yearCache: Record<string, string> = {};

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];

      // 1. Resolve Academic Year
      let academicYearId = yearCache[row.parsedAcademicYear];
      if (!academicYearId) {
        const yearName = row.parsedAcademicYear || '2026-27';
        let yearRec = await this.prisma.academicYear.findFirst({
          where: { name: { contains: yearName } }
        });
        if (!yearRec) {
          yearRec = await this.prisma.academicYear.findFirst({ where: { isCurrent: true } });
        }
        if (!yearRec) {
          throw new BadRequestException(`Academic year ${yearName} not found.`);
        }
        academicYearId = yearRec.id;
        yearCache[row.parsedAcademicYear] = academicYearId;
      }

      // 2. Resolve Course
      let courseId = courseCache[row.parsedCourse];
      if (!courseId) {
        const courseName = row.parsedCourse || 'Robotics';
        let courseRec = await this.prisma.course.findFirst({
          where: { name: { contains: courseName, mode: 'insensitive' } }
        });
        if (!courseRec) {
          courseRec = await this.prisma.course.findFirst({ where: { isActive: true } });
        }
        if (!courseRec) {
          throw new BadRequestException(`Course ${courseName} not found.`);
        }
        courseId = courseRec.id;
        courseCache[row.parsedCourse] = courseId;
      }

      // 3. Resolve Grade
      let gradeId = gradeCache[row.parsedGrade];
      if (!gradeId) {
        const gradeName = row.parsedGrade || '6';
        let gradeRec = await this.prisma.grade.findFirst({
          where: { name: { equals: gradeName, mode: 'insensitive' } }
        });
        if (!gradeRec) {
          const levelNum = parseInt(gradeName, 10);
          if (!isNaN(levelNum)) {
            gradeRec = await this.prisma.grade.findFirst({
              where: { level: levelNum }
            });
          }
        }
        if (!gradeRec) {
          gradeRec = await this.prisma.grade.findFirst({ where: { isActive: true } });
        }
        if (!gradeRec) {
          throw new BadRequestException(`Grade ${gradeName} not found.`);
        }
        gradeId = gradeRec.id;
        gradeCache[row.parsedGrade] = gradeId;
      }

      // 4. Resolve Subject (by course)
      let subjectId: string | null = null;
      const subjectRec = await this.prisma.subject.findFirst({
        where: { courseId }
      });
      if (subjectRec) {
        subjectId = subjectRec.id;
      }

      const entry = await this.prisma.curriculumEntry.create({
        data: {
          academicYearId,
          courseId,
          gradeId,
          subjectId,
          month: row.month,
          chapter: row.chapter,
          topic: row.topic,
          requiredPeriods: row.requiredPeriods,
          weightage: row.weightage,
          orderIndex: i + 1,
        },
      });
      createdEntries.push(entry);
    }

    return {
      message: `Successfully imported ${createdEntries.length} curriculum entries`,
      count: createdEntries.length,
      entries: createdEntries,
    };
  }

  async getTopicsByTrainer(trainerProfileId: string, academicYearId?: string, sectionId?: string) {
    let profile = await this.prisma.trainerProfile.findUnique({
      where: { id: trainerProfileId },
    });

    if (!profile) {
      profile = await this.prisma.trainerProfile.findUnique({
        where: { userId: trainerProfileId },
      });
    }

    if (!profile) {
      throw new NotFoundException('Trainer profile not found');
    }

    const resolvedProfileId = profile.id;

    const timetableEntries = await this.prisma.timetable.findMany({
      where: { trainerProfileId: resolvedProfileId },
      select: { gradeId: true, courseId: true, sectionId: true },
      distinct: ['gradeId', 'courseId', 'sectionId'],
    });

    if (timetableEntries.length === 0) {
      return [];
    }

    const curriculumWhere: any = { isActive: true };

    if (academicYearId) {
      curriculumWhere.academicYearId = academicYearId;
    }

    if (sectionId) {
      const tt = timetableEntries.find(t => t.sectionId === sectionId);
      if (tt) {
        curriculumWhere.gradeId = tt.gradeId;
        curriculumWhere.courseId = tt.courseId;
      }
    } else {
      const gradeIds = [...new Set(timetableEntries.map(t => t.gradeId))];
      const courseIds = [...new Set(timetableEntries.map(t => t.courseId))];
      if (gradeIds.length > 0) curriculumWhere.gradeId = { in: gradeIds };
      if (courseIds.length > 0) curriculumWhere.courseId = { in: courseIds };
    }

    const entries = await this.prisma.curriculumEntry.findMany({
      where: curriculumWhere,
      include: {
        topicProgress: {
          where: sectionId
            ? { trainerProfileId: resolvedProfileId, sectionId }
            : { trainerProfileId: resolvedProfileId },
        },
        grade: true,
        course: true,
        subject: true,
      },
      orderBy: [{ month: 'asc' }, { orderIndex: 'asc' }],
    });

    return entries.map((entry) => ({
      ...entry,
      progress: entry.topicProgress[0] || null,
      status: entry.topicProgress[0]?.status || 'PENDING',
    }));
  }

  async getTopicsForClass(
    trainerProfileId: string,
    gradeId: string,
    courseId: string,
    sectionId: string,
    academicYearId?: string,
  ) {
    let profile = await this.prisma.trainerProfile.findUnique({
      where: { id: trainerProfileId },
    });
    if (!profile) {
      profile = await this.prisma.trainerProfile.findUnique({
        where: { userId: trainerProfileId },
      });
    }
    if (!profile) {
      throw new NotFoundException('Trainer profile not found');
    }

    const where: any = {
      isActive: true,
      gradeId,
      courseId,
    };
    if (academicYearId) where.academicYearId = academicYearId;

    const entries = await this.prisma.curriculumEntry.findMany({
      where,
      include: {
        topicProgress: {
          where: { trainerProfileId: profile.id, sectionId },
        },
        grade: true,
        course: true,
        subject: true,
      },
      orderBy: [{ month: 'asc' }, { orderIndex: 'asc' }],
    });

    return entries.map((entry) => ({
      ...entry,
      progress: entry.topicProgress[0] || null,
      status: entry.topicProgress[0]?.status || 'PENDING',
    }));
  }

  async getNextRecommendedTopic(trainerProfileId: string, academicYearId?: string) {
    const topics = await this.getTopicsByTrainer(trainerProfileId, academicYearId);
    const pendingTopic = topics.find((t) => t.status === 'PENDING');
    return pendingTopic || null;
  }

  async getCurriculumProgress(trainerProfileId: string, academicYearId?: string) {
    const topics = await this.getTopicsByTrainer(trainerProfileId, academicYearId);

    const stats = {
      total: topics.length,
      completed: 0,
      pending: 0,
      skipped: 0,
      cancelled: 0,
    };

    for (const topic of topics) {
      switch (topic.status) {
        case 'COMPLETED':
          stats.completed++;
          break;
        case 'PENDING':
          stats.pending++;
          break;
        case 'SKIPPED':
          stats.skipped++;
          break;
        case 'CANCELLED':
          stats.cancelled++;
          break;
        default:
          stats.pending++;
      }
    }

    return stats;
  }

  async getTrainerCurriculumData(
    trainerProfileId: string,
    query: { search?: string; month?: string; status?: string; academicYearId?: string },
  ) {
    const { search, month, status, academicYearId } = query;

    let topics = await this.getTopicsByTrainer(trainerProfileId, academicYearId);

    const totalTopics = topics.length;
    const completed = topics.filter((t) => t.status === 'COMPLETED').length;
    const pending = topics.filter((t) => t.status === 'PENDING').length;
    const skipped = topics.filter((t) => t.status === 'SKIPPED').length;
    const cancelled = topics.filter((t) => t.status === 'CANCELLED').length;

    const progress = totalTopics > 0 ? Math.round((completed / totalTopics) * 100) : 0;

    const stats = {
      totalTopics,
      completed,
      pending,
      skipped,
      cancelled,
    };

    const nextRecommended = topics.find((t) => t.status === 'PENDING');
    const nextRecommendedId = nextRecommended ? nextRecommended.id : null;

    if (search) {
      const searchLower = search.toLowerCase();
      topics = topics.filter(
        (t) =>
          t.topic.toLowerCase().includes(searchLower) ||
          (t.chapter && t.chapter.toLowerCase().includes(searchLower)),
      );
    }

    if (month && month !== 'all') {
      topics = topics.filter((t) => t.month === month);
    }

    if (status && status !== 'all') {
      topics = topics.filter((t) => t.status === status);
    }

    return {
      progress,
      stats,
      topics,
      nextRecommendedId,
    };
  }

  private isHeaderRow(cells: string[]): boolean {
    return cells.some(
      (c) =>
        /^MONTHS?$/i.test(c) ||
        /^CHAPTER/i.test(c) ||
        /^TOPIC/i.test(c) ||
        /^NO\.?\s*OF\s*PERIODS/i.test(c) ||
        /^WEIGHTAGE/i.test(c),
    );
  }
}
