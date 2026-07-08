import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateLectureDto } from './dto/create-lecture.dto';
import { UpdateLectureDto } from './dto/update-lecture.dto';
import { LectureStatus } from '@prisma/client';

@Injectable()
export class LectureService {
  constructor(private prisma: PrismaService) {}

  async resolveTopicName(topicId: string): Promise<string | null> {
    const entry = await this.prisma.curriculumEntry.findUnique({
      where: { id: topicId },
    });
    return entry?.topic || null;
  }

  async create(dto: CreateLectureDto) {
    const lecture = await this.prisma.lecture.create({
      data: {
        timetableId: dto.timetableId,
        trainerProfileId: dto.trainerProfileId,
        sectionId: dto.sectionId,
        date: new Date(dto.date),
        day: dto.day,
        lectureNumber: dto.lectureNumber,
        topicCovered: dto.topicCovered,
        teachingMethod: dto.teachingMethod,
        homework: dto.homework,
        remarks: dto.remarks,
        status: dto.status || LectureStatus.COMPLETED,
        cancellationReason: dto.cancellationReason,
      },
      include: {
        timetable: {
          include: { course: true, subject: true, grade: true, section: true },
        },
        section: true,
        trainerProfile: true,
      },
    });

    await this.syncTopicProgress(lecture);
    return lecture;
  }

  async findAll(query: {
    trainerProfileId?: string;
    sectionId?: string;
    dateFrom?: string;
    dateTo?: string;
    status?: LectureStatus;
    page?: number;
    limit?: number;
  }) {
    const { trainerProfileId, sectionId, dateFrom, dateTo, status, page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;

    const where: any = {};

    if (trainerProfileId) where.trainerProfileId = trainerProfileId;
    if (sectionId) where.sectionId = sectionId;
    if (status) where.status = status;

    if (dateFrom || dateTo) {
      where.date = {};
      if (dateFrom) where.date.gte = new Date(dateFrom);
      if (dateTo) where.date.lte = new Date(dateTo);
    }

    const [data, total] = await Promise.all([
      this.prisma.lecture.findMany({
        where,
        skip,
        take: limit,
        include: {
          timetable: {
            include: { course: true, subject: true, grade: true, section: true },
          },
          section: true,
          trainerProfile: true,
          topicProgress: true,
        },
        orderBy: [{ date: 'desc' }, { lectureNumber: 'asc' }],
      }),
      this.prisma.lecture.count({ where }),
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
    const lecture = await this.prisma.lecture.findUnique({
      where: { id },
      include: {
        timetable: {
          include: { course: true, subject: true, grade: true, section: true },
        },
        section: true,
        trainerProfile: true,
        topicProgress: {
          include: { curriculumEntry: true },
        },
      },
    });

    if (!lecture) {
      throw new NotFoundException('Lecture not found');
    }

    return lecture;
  }

  async update(id: string, dto: UpdateLectureDto) {
    await this.findOne(id);

    const updateData: any = {};
    if (dto.timetableId !== undefined) updateData.timetableId = dto.timetableId;
    if (dto.trainerProfileId !== undefined) updateData.trainerProfileId = dto.trainerProfileId;
    if (dto.sectionId !== undefined) updateData.sectionId = dto.sectionId;
    if (dto.date !== undefined) updateData.date = new Date(dto.date);
    if (dto.day !== undefined) updateData.day = dto.day;
    if (dto.lectureNumber !== undefined) updateData.lectureNumber = dto.lectureNumber;
    if (dto.topicCovered !== undefined) updateData.topicCovered = dto.topicCovered;
    if (dto.teachingMethod !== undefined) updateData.teachingMethod = dto.teachingMethod;
    if (dto.homework !== undefined) updateData.homework = dto.homework;
    if (dto.remarks !== undefined) updateData.remarks = dto.remarks;
    if (dto.status !== undefined) updateData.status = dto.status;
    if (dto.cancellationReason !== undefined) updateData.cancellationReason = dto.cancellationReason;

    const lecture = await this.prisma.lecture.update({
      where: { id },
      data: updateData,
      include: {
        timetable: {
          include: { course: true, subject: true, grade: true, section: true },
        },
        section: true,
        trainerProfile: true,
      },
    });

    await this.syncTopicProgress(lecture);
    return lecture;
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.topicProgress.deleteMany({ where: { lectureId: id } });
    return this.prisma.lecture.delete({ where: { id } });
  }

  async getTodayLectures(trainerId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    return this.prisma.lecture.findMany({
      where: {
        trainerProfileId: trainerId,
        date: { gte: today, lt: tomorrow },
      },
      include: {
        timetable: {
          include: { course: true, subject: true, grade: true, section: true },
        },
        section: true,
      },
      orderBy: { lectureNumber: 'asc' },
    });
  }

  async getPendingLectures(trainerId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    return this.prisma.lecture.findMany({
      where: {
        trainerProfileId: trainerId,
        date: { gte: today, lt: tomorrow },
        status: { not: LectureStatus.COMPLETED },
      },
      include: {
        timetable: {
          include: { course: true, subject: true, grade: true, section: true },
        },
        section: true,
      },
      orderBy: { lectureNumber: 'asc' },
    });
  }

  async getCompletedCount(trainerId: string, dateFrom?: string, dateTo?: string) {
    const where: any = {
      trainerProfileId: trainerId,
      status: LectureStatus.COMPLETED,
    };

    if (dateFrom || dateTo) {
      where.date = {};
      if (dateFrom) where.date.gte = new Date(dateFrom);
      if (dateTo) where.date.lte = new Date(dateTo);
    }

    return this.prisma.lecture.count({ where });
  }

  async getDailyLectureSummary(trainerId: string, date: string) {
    const startDate = new Date(date);
    startDate.setHours(0, 0, 0, 0);
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 1);

    const lectures = await this.prisma.lecture.findMany({
      where: {
        trainerProfileId: trainerId,
        date: { gte: startDate, lt: endDate },
      },
      include: {
        timetable: {
          include: { course: true, subject: true, grade: true, section: true },
        },
        section: true,
      },
      orderBy: { lectureNumber: 'asc' },
    });

    return {
      date,
      total: lectures.length,
      completed: lectures.filter((l) => l.status === LectureStatus.COMPLETED).length,
      cancelled: lectures.filter((l) => l.status === LectureStatus.CANCELLED).length,
      partiallyCompleted: lectures.filter((l) => l.status === LectureStatus.PARTIALLY_COMPLETED).length,
      other: lectures.filter(
        (l) =>
          l.status !== LectureStatus.COMPLETED &&
          l.status !== LectureStatus.CANCELLED &&
          l.status !== LectureStatus.PARTIALLY_COMPLETED,
      ).length,
      lectures,
    };
  }

  async getMonthlyReport(trainerId: string, month: number, year: number) {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59, 999);

    const lectures = await this.prisma.lecture.findMany({
      where: {
        trainerProfileId: trainerId,
        date: { gte: startDate, lte: endDate },
      },
      include: {
        timetable: {
          include: { course: true, subject: true, grade: true, section: true },
        },
        section: true,
        topicProgress: {
          include: { curriculumEntry: true },
        },
      },
      orderBy: [{ date: 'asc' }, { lectureNumber: 'asc' }],
    });

    const daysInMonth = endDate.getDate();
    const dailyBreakdown = [];

    for (let d = 1; d <= daysInMonth; d++) {
      const dayLectures = lectures.filter(
        (l) => new Date(l.date).getDate() === d,
      );
      dailyBreakdown.push({
        day: d,
        date: `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
        total: dayLectures.length,
        completed: dayLectures.filter((l) => l.status === LectureStatus.COMPLETED).length,
        cancelled: dayLectures.filter((l) => l.status === LectureStatus.CANCELLED).length,
        lectures: dayLectures,
      });
    }

    return {
      month,
      year,
      totalLectures: lectures.length,
      completed: lectures.filter((l) => l.status === LectureStatus.COMPLETED).length,
      cancelled: lectures.filter((l) => l.status === LectureStatus.CANCELLED).length,
      partiallyCompleted: lectures.filter((l) => l.status === LectureStatus.PARTIALLY_COMPLETED).length,
      dailyBreakdown,
    };
  }

  async submitLecture(dto: {
    timetableId: string;
    trainerProfileId: string;
    date?: string;
    topicCovered?: string;
    teachingMethod?: string;
    homework?: string;
    remarks?: string;
    status?: LectureStatus;
    cancellationReason?: string;
  }) {
    const timetable = await this.prisma.timetable.findUnique({
      where: { id: dto.timetableId },
      include: { section: true },
    });

    if (!timetable) {
      throw new NotFoundException('Timetable entry not found');
    }

    // Use provided date or fall back to today - store as UTC midnight to avoid timezone issues
    let lectureDate: Date;
    let dayName: string;
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    if (dto.date) {
      const [year, month, day] = dto.date.split('-').map(Number);
      // Store as UTC midnight so date comparisons are timezone-safe
      lectureDate = new Date(Date.UTC(year, month - 1, day));
      // Use the timetable's day name directly (it's already correct per schedule)
      dayName = timetable.day;
    } else {
      const now = new Date();
      lectureDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
      dayName = days[now.getUTCDay()];
    }

    // Use upsert so re-submitting (editing) a lecture updates instead of throwing a duplicate error
    const lecture = await this.prisma.lecture.upsert({
      where: {
        timetableId_date: {
          timetableId: dto.timetableId,
          date: lectureDate,
        },
      },
      create: {
        timetableId: dto.timetableId,
        trainerProfileId: dto.trainerProfileId,
        sectionId: timetable.sectionId,
        date: lectureDate,
        day: dayName,
        lectureNumber: timetable.periodNumber,
        topicCovered: dto.topicCovered,
        teachingMethod: dto.teachingMethod,
        homework: dto.homework,
        remarks: dto.remarks,
        status: dto.status || LectureStatus.COMPLETED,
        cancellationReason: dto.cancellationReason,
      },
      update: {
        topicCovered: dto.topicCovered,
        teachingMethod: dto.teachingMethod,
        homework: dto.homework,
        remarks: dto.remarks,
        status: dto.status || LectureStatus.COMPLETED,
        cancellationReason: dto.cancellationReason,
      },
      include: {
        timetable: {
          include: { course: true, subject: true, grade: true, section: true },
        },
        section: true,
        trainerProfile: true,
      },
    });

    await this.syncTopicProgress(lecture);
    return lecture;
  }

  private async syncTopicProgress(lecture: any) {
    if (!lecture.topicCovered) return;

    const sectionId = lecture.sectionId || lecture.timetable?.sectionId;
    if (!sectionId) return;

    const curriculumEntry = await this.prisma.curriculumEntry.findFirst({
      where: {
        topic: { contains: lecture.topicCovered, mode: 'insensitive' },
        courseId: lecture.timetable?.courseId || undefined,
        gradeId: lecture.timetable?.gradeId || undefined,
        isActive: true,
      },
    });

    if (!curriculumEntry) return;

    const progressStatus =
      lecture.status === LectureStatus.CANCELLED
        ? 'CANCELLED'
        : lecture.status === LectureStatus.PARTIALLY_COMPLETED
          ? 'PENDING'
          : 'COMPLETED';

    await this.prisma.topicProgress.upsert({
      where: {
        curriculumEntryId_trainerProfileId_sectionId: {
          curriculumEntryId: curriculumEntry.id,
          trainerProfileId: lecture.trainerProfileId,
          sectionId,
        },
      },
      create: {
        curriculumEntryId: curriculumEntry.id,
        trainerProfileId: lecture.trainerProfileId,
        sectionId,
        status: progressStatus,
        completedAt: progressStatus === 'COMPLETED' ? new Date() : null,
        lectureId: lecture.id,
      },
      update: {
        status: progressStatus,
        completedAt: progressStatus === 'COMPLETED' ? new Date() : null,
        lectureId: lecture.id,
      },
    });
  }
}
