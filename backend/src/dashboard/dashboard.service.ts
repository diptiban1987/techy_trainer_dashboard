import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { LectureStatus } from '@prisma/client';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async getTrainerDashboard(trainerId: string) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const currentDay = days[now.getDay()];
    const currentTime = now.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });

    const timetableEntries = await this.prisma.timetable.findMany({
      where: { trainerProfileId: trainerId, day: currentDay },
      include: { course: true, subject: true, grade: true, section: true },
      orderBy: { periodNumber: 'asc' },
    });

    const todayLectures = await this.prisma.lecture.findMany({
      where: {
        trainerProfileId: trainerId,
        date: { gte: today, lt: tomorrow },
      },
      include: {
        timetable: {
          include: { course: true, subject: true, grade: true, section: true },
        },
      },
    });

    const completedToday = todayLectures.filter(l => l.status === LectureStatus.COMPLETED);
    const missedClasses = timetableEntries.filter(tt => {
      const lecture = todayLectures.find(l => l.timetableId === tt.id);
      return !lecture && tt.startTime < currentTime;
    });

    let currentClass = null;
    let nextClass = null;
    const remainingClasses: any[] = [];

    for (const tt of timetableEntries) {
      if (currentTime >= tt.startTime && currentTime <= tt.endTime) {
        const lecture = todayLectures.find(l => l.timetableId === tt.id);
        currentClass = { ...tt, lecture: lecture || null };
      } else if (tt.startTime > currentTime) {
        if (!nextClass) {
          const lecture = todayLectures.find(l => l.timetableId === tt.id);
          nextClass = { ...tt, lecture: lecture || null };
        }
        remainingClasses.push(tt);
      }
    }

    const freePeriods = timetableEntries.filter(tt => {
      return !todayLectures.find(l => l.timetableId === tt.id);
    });

    const upcomingHoliday = await this.prisma.holiday.findFirst({
      where: {
        date: { gte: today },
        type: { not: 'SUNDAY' },
      },
      orderBy: { date: 'asc' },
    });

    const curriculumTopics = await this.prisma.topicProgress.findMany({
      where: { trainerProfileId: trainerId },
      include: { curriculumEntry: true },
    });

    const pendingCurriculum = {
      total: curriculumTopics.length,
      completed: curriculumTopics.filter(t => t.status === 'COMPLETED').length,
      pending: curriculumTopics.filter(t => t.status === 'PENDING').length,
      percentage: curriculumTopics.length > 0
        ? Math.round((curriculumTopics.filter(t => t.status === 'COMPLETED').length / curriculumTopics.length) * 100)
        : 0,
    };

    const last30Days: any[] = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      last30Days.push(d);
    }

    const last30Lectures = await this.prisma.lecture.findMany({
      where: {
        trainerProfileId: trainerId,
        date: { gte: last30Days[0], lt: new Date(today.getTime() + 86400000) },
      },
    });

    const completionGraph = last30Days.map(d => {
      const dayStr = d.toISOString().split('T')[0];
      const dayLectures = last30Lectures.filter(l => {
        const ld = new Date(l.date).toISOString().split('T')[0];
        return ld === dayStr;
      });
      return {
        date: dayStr,
        completed: dayLectures.filter(l => l.status === LectureStatus.COMPLETED).length,
        partiallyCompleted: dayLectures.filter(l => l.status === LectureStatus.PARTIALLY_COMPLETED).length,
        cancelled: dayLectures.filter(l => l.status === LectureStatus.CANCELLED).length,
      };
    });

    const recentActivity = await this.prisma.lecture.findMany({
      where: { trainerProfileId: trainerId },
      include: {
        timetable: {
          include: { course: true, subject: true, grade: true, section: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });

    return {
      todayClasses: timetableEntries,
      completedToday,
      currentClass,
      nextClass,
      remainingClasses,
      missedClasses,
      freePeriods,
      upcomingHoliday,
      pendingCurriculum,
      completionGraph,
      recentActivity,
    };
  }

  async getAdminDashboard() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const firstOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1);

    const [totalTrainers, totalClasses, totalLectures, holidaysThisMonth, auditLogs] = await Promise.all([
      this.prisma.trainerProfile.count(),
      this.prisma.timetable.count(),
      this.prisma.lecture.count(),
      this.prisma.holiday.findMany({
        where: {
          date: { gte: firstOfMonth, lt: nextMonth },
          type: { not: 'SUNDAY' },
        },
        orderBy: { date: 'asc' },
      }),
      this.prisma.auditLog.findMany({
        include: { user: true },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
    ]);

    const trainers = await this.prisma.trainerProfile.findMany({
      include: {
        lectures: {
          where: { date: { gte: firstOfMonth, lt: nextMonth } },
        },
        topicProgress: true,
      },
    });

    const trainerPerformance = trainers.map(t => ({
      id: t.id,
      name: t.fullName,
      employeeId: t.employeeId,
      totalLectures: t.lectures.length,
      completed: t.lectures.filter(l => l.status === 'COMPLETED').length,
      cancelled: t.lectures.filter(l => l.status === 'CANCELLED').length,
      curriculumCompleted: t.topicProgress.filter(tp => tp.status === 'COMPLETED').length,
      curriculumTotal: t.topicProgress.length,
    }));

    const allTopicProgress = await this.prisma.topicProgress.findMany();
    const pendingCurriculum = {
      total: allTopicProgress.length,
      completed: allTopicProgress.filter(t => t.status === 'COMPLETED').length,
      pending: allTopicProgress.filter(t => t.status === 'PENDING').length,
      percentage: allTopicProgress.length > 0
        ? Math.round((allTopicProgress.filter(t => t.status === 'COMPLETED').length / allTopicProgress.length) * 100)
        : 0,
    };

    const courses = await this.prisma.course.findMany({
      include: {
        timetables: {
          include: { lectures: true },
        },
      },
    });

    const courseProgress = courses.map(c => ({
      id: c.id,
      name: c.name,
      code: c.code,
      totalClasses: c.timetables.length,
      totalLectures: c.timetables.reduce((sum, t) => sum + t.lectures.length, 0),
    }));

    const monthlyAnalytics: any[] = [];
    for (let m = 0; m < 12; m++) {
      const start = new Date(today.getFullYear(), m, 1);
      const end = new Date(today.getFullYear(), m + 1, 1);
      const count = await this.prisma.lecture.count({
        where: { date: { gte: start, lt: end } },
      });
      monthlyAnalytics.push({
        month: m + 1,
        monthName: start.toLocaleString('default', { month: 'short' }),
        count,
      });
    }

    return {
      totalTrainers,
      totalClasses,
      totalLectures,
      pendingCurriculum,
      holidaySummary: {
        count: holidaysThisMonth.length,
        holidays: holidaysThisMonth,
      },
      trainerPerformance,
      courseProgress,
      monthlyAnalytics,
      recentActivities: auditLogs,
    };
  }
}
