import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateHolidayDto } from './dto/create-holiday.dto';
import { UpdateHolidayDto } from './dto/update-holiday.dto';
import { HolidayType, Prisma } from '@prisma/client';

@Injectable()
export class HolidayService {
  private readonly FESTIVAL_DATES: Record<number, { [key: string]: { day: number; month: number } }> = {
    2024: {
      Diwali: { day: 31, month: 10 },
      Holi: { day: 25, month: 3 },
      Dussehra: { day: 12, month: 10 },
      DurgaPuja: { day: 9, month: 10 },
      GoodFriday: { day: 29, month: 3 },
      BuddhaPurnima: { day: 23, month: 5 },
      Mahashivratri: { day: 8, month: 3 },
      RamNavami: { day: 17, month: 4 },
      Janmashtami: { day: 26, month: 8 },
      GuruNanakJayanti: { day: 15, month: 11 },
      RakshaBandhan: { day: 19, month: 8 },
      EidUlFitr: { day: 10, month: 4 },
      EidUlAdha: { day: 17, month: 6 },
      RathYatra: { day: 7, month: 7 },
      Nuakhai: { day: 8, month: 9 },
    },
    2025: {
      Diwali: { day: 20, month: 10 },
      Holi: { day: 14, month: 3 },
      Dussehra: { day: 2, month: 10 },
      DurgaPuja: { day: 29, month: 9 },
      GoodFriday: { day: 18, month: 4 },
      BuddhaPurnima: { day: 12, month: 5 },
      Mahashivratri: { day: 26, month: 2 },
      RamNavami: { day: 6, month: 4 },
      Janmashtami: { day: 16, month: 8 },
      GuruNanakJayanti: { day: 5, month: 11 },
      RakshaBandhan: { day: 9, month: 8 },
      EidUlFitr: { day: 31, month: 3 },
      EidUlAdha: { day: 7, month: 6 },
      RathYatra: { day: 27, month: 6 },
      Nuakhai: { day: 28, month: 8 },
    },
    2026: {
      Diwali: { day: 8, month: 11 },
      Holi: { day: 3, month: 3 },
      Dussehra: { day: 21, month: 10 },
      DurgaPuja: { day: 18, month: 10 },
      GoodFriday: { day: 3, month: 4 },
      BuddhaPurnima: { day: 1, month: 5 },
      Mahashivratri: { day: 15, month: 2 },
      RamNavami: { day: 27, month: 3 },
      Janmashtami: { day: 5, month: 9 },
      GuruNanakJayanti: { day: 25, month: 11 },
      RakshaBandhan: { day: 28, month: 8 },
      EidUlFitr: { day: 20, month: 3 },
      EidUlAdha: { day: 27, month: 5 },
      RathYatra: { day: 16, month: 7 },
      Nuakhai: { day: 17, month: 9 },
    },
    2027: {
      Diwali: { day: 29, month: 10 },
      Holi: { day: 22, month: 3 },
      Dussehra: { day: 10, month: 10 },
      DurgaPuja: { day: 7, month: 10 },
      GoodFriday: { day: 26, month: 3 },
      BuddhaPurnima: { day: 20, month: 5 },
      Mahashivratri: { day: 6, month: 3 },
      RamNavami: { day: 15, month: 4 },
      Janmashtami: { day: 26, month: 8 },
      GuruNanakJayanti: { day: 14, month: 11 },
      RakshaBandhan: { day: 17, month: 8 },
      EidUlFitr: { day: 10, month: 3 },
      EidUlAdha: { day: 17, month: 5 },
      RathYatra: { day: 6, month: 7 },
      Nuakhai: { day: 7, month: 9 },
    },
  };

  constructor(private prisma: PrismaService) {}

  async create(dto: CreateHolidayDto) {
    return this.prisma.holiday.create({
      data: {
        academicYearId: dto.academicYearId,
        name: dto.name,
        date: new Date(dto.date),
        type: dto.type,
        isRecurring: dto.isRecurring,
        description: dto.description,
      },
      include: { academicYear: true },
    });
  }

  async findAll(query: {
    academicYearId?: string;
    month?: number;
    type?: HolidayType;
    dateFrom?: string;
    dateTo?: string;
    page?: number;
    limit?: number;
  }) {
    const { academicYearId, month, type, dateFrom, dateTo, page = 1, limit = 100 } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.HolidayWhereInput = {};

    if (academicYearId) where.academicYearId = academicYearId;
    if (type) where.type = type;

    if (month) {
      where.date = {
        gte: new Date(new Date().getFullYear(), month - 1, 1),
        lt: new Date(new Date().getFullYear(), month, 1),
      };
    }

    if (dateFrom || dateTo) {
      where.date = {};
      if (dateFrom) where.date.gte = new Date(dateFrom);
      if (dateTo) where.date.lte = new Date(dateTo);
    }

    const [data, total] = await Promise.all([
      this.prisma.holiday.findMany({
        where,
        skip,
        take: limit,
        include: { academicYear: true },
        orderBy: { date: 'asc' },
      }),
      this.prisma.holiday.count({ where }),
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
    const holiday = await this.prisma.holiday.findUnique({
      where: { id },
      include: { academicYear: true },
    });

    if (!holiday) {
      throw new NotFoundException('Holiday not found');
    }

    return holiday;
  }

  async update(id: string, dto: UpdateHolidayDto) {
    await this.findOne(id);

    const updateData: any = {};
    if (dto.academicYearId !== undefined) updateData.academicYearId = dto.academicYearId;
    if (dto.name !== undefined) updateData.name = dto.name;
    if (dto.date !== undefined) updateData.date = new Date(dto.date);
    if (dto.type !== undefined) updateData.type = dto.type;
    if (dto.isRecurring !== undefined) updateData.isRecurring = dto.isRecurring;
    if (dto.description !== undefined) updateData.description = dto.description;

    return this.prisma.holiday.update({
      where: { id },
      data: updateData,
      include: { academicYear: true },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.holiday.delete({ where: { id } });
  }

  async generateHolidays(academicYearId: string, year: number) {
    const academicYear = await this.prisma.academicYear.findUnique({
      where: { id: academicYearId },
    });

    if (!academicYear) {
      throw new NotFoundException('Academic year not found');
    }

    const existingHolidays = await this.prisma.holiday.findMany({
      where: { academicYearId },
    });

    if (existingHolidays.length > 0) {
      await this.prisma.holiday.deleteMany({ where: { academicYearId } });
    }

    const holidays: Array<{
      academicYearId: string;
      name: string;
      date: Date;
      type: HolidayType;
      isRecurring: boolean;
      description?: string;
    }> = [];

    holidays.push({
      academicYearId,
      name: 'Republic Day',
      date: new Date(year, 0, 26),
      type: HolidayType.NATIONAL,
      isRecurring: true,
      description: 'Republic Day of India',
    });

    holidays.push({
      academicYearId,
      name: 'Independence Day',
      date: new Date(year, 7, 15),
      type: HolidayType.NATIONAL,
      isRecurring: true,
      description: 'Independence Day of India',
    });

    holidays.push({
      academicYearId,
      name: 'Gandhi Jayanti',
      date: new Date(year, 9, 2),
      type: HolidayType.NATIONAL,
      isRecurring: true,
      description: 'Mahatma Gandhi Birthday',
    });

    holidays.push({
      academicYearId,
      name: 'Odisha Day (Utkal Dibasa)',
      date: new Date(year, 3, 1),
      type: HolidayType.STATE,
      isRecurring: true,
      description: 'Odisha State Formation Day',
    });

    holidays.push({
      academicYearId,
      name: 'Christmas',
      date: new Date(year, 11, 25),
      type: HolidayType.FESTIVAL,
      isRecurring: true,
      description: 'Christmas Day',
    });

    const festivalData = this.FESTIVAL_DATES[year] || this.FESTIVAL_DATES[2026];

    if (festivalData) {
      const festivalMap: Record<string, { name: string; key: string }> = {
        Diwali: { name: 'Diwali', key: 'Diwali' },
        Holi: { name: 'Holi', key: 'Holi' },
        Dussehra: { name: 'Dussehra (Vijayadashami)', key: 'Dussehra' },
        DurgaPuja: { name: 'Durga Puja (Maha Saptami)', key: 'DurgaPuja' },
        GoodFriday: { name: 'Good Friday', key: 'GoodFriday' },
        BuddhaPurnima: { name: 'Buddha Purnima', key: 'BuddhaPurnima' },
        Mahashivratri: { name: 'Mahashivratri', key: 'Mahashivratri' },
        RamNavami: { name: 'Ram Navami', key: 'RamNavami' },
        Janmashtami: { name: 'Janmashtami', key: 'Janmashtami' },
        GuruNanakJayanti: { name: 'Guru Nanak Jayanti', key: 'GuruNanakJayanti' },
        RakshaBandhan: { name: 'Raksha Bandhan', key: 'RakshaBandhan' },
        EidUlFitr: { name: 'Eid-ul-Fitr', key: 'EidUlFitr' },
        EidUlAdha: { name: 'Eid-ul-Adha (Bakrid)', key: 'EidUlAdha' },
        RathYatra: { name: 'Rath Yatra', key: 'RathYatra' },
        Nuakhai: { name: 'Nuakhai', key: 'Nuakhai' },
      };

      for (const [, fest] of Object.entries(festivalMap)) {
        const dateInfo = festivalData[fest.key];
        if (dateInfo) {
          holidays.push({
            academicYearId,
            name: fest.name,
            date: new Date(year, dateInfo.month - 1, dateInfo.day),
            type: HolidayType.FESTIVAL,
            isRecurring: false,
          });
        }
      }
    }

    holidays.push({
      academicYearId,
      name: 'Summer Vacation Starts',
      date: new Date(year, 4, 1),
      type: HolidayType.SUMMER_VACATION,
      isRecurring: true,
      description: 'Summer vacation begins',
    });

    holidays.push({
      academicYearId,
      name: 'Summer Vacation Ends',
      date: new Date(year, 5, 30),
      type: HolidayType.SUMMER_VACATION,
      isRecurring: true,
      description: 'Summer vacation ends',
    });

    holidays.push({
      academicYearId,
      name: 'Winter Vacation',
      date: new Date(year, 11, 25),
      type: HolidayType.WINTER_VACATION,
      isRecurring: true,
      description: 'Winter vacation begins (Dec 25)',
    });

    holidays.push({
      academicYearId,
      name: 'Winter Vacation',
      date: new Date(year + 1, 0, 1),
      type: HolidayType.WINTER_VACATION,
      isRecurring: true,
      description: 'Winter vacation ends (Jan 1)',
    });

    for (let day = 1; day <= 365; day++) {
      const d = new Date(year, 0, 0);
      d.setDate(day);
      if (d.getDay() === 0) {
        holidays.push({
          academicYearId,
          name: 'Sunday',
          date: d,
          type: HolidayType.SUNDAY,
          isRecurring: true,
          description: 'Weekly off',
        });
      }
    }

    await this.prisma.holiday.createMany({
      data: holidays,
    });

    return { message: `Generated ${holidays.length} holidays for ${year}` };
  }

  async generateYearHolidays(academicYearId: string, year: number) {
    return this.generateHolidays(academicYearId, year);
  }

  async getHolidaysByMonth(academicYearId: string, month: number) {
    const academicYear = await this.prisma.academicYear.findUnique({
      where: { id: academicYearId },
    });

    if (!academicYear) {
      throw new NotFoundException('Academic year not found');
    }

    const year = academicYear.startDate.getFullYear();
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59, 999);

    const holidays = await this.prisma.holiday.findMany({
      where: {
        academicYearId,
        date: { gte: startDate, lte: endDate },
      },
      orderBy: { date: 'asc' },
    });

    return holidays;
  }

  async isHoliday(date: string) {
    const checkDate = new Date(date);
    checkDate.setHours(0, 0, 0, 0);

    const holiday = await this.prisma.holiday.findFirst({
      where: {
        date: checkDate,
      },
    });

    return { isHoliday: !!holiday, holiday: holiday || null };
  }

  async getUpcomingHolidays(academicYearId?: string, limit: number = 5) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const where: Prisma.HolidayWhereInput = {
      date: { gte: today },
      type: { not: HolidayType.SUNDAY },
    };

    if (academicYearId) {
      where.academicYearId = academicYearId;
    }

    const holidays = await this.prisma.holiday.findMany({
      where,
      orderBy: { date: 'asc' },
      take: limit,
    });

    return holidays;
  }

  async findTrainerRequests(trainerProfileId: string) {
    const requests = await this.prisma.holidayRequest.findMany({
      where: { trainerProfileId },
      orderBy: { createdAt: 'desc' },
    });
    return {
      success: true,
      data: requests,
      requests,
    };
  }

  async createTrainerRequest(trainerProfileId: string, date: string, reason: string) {
    const holidayRequest = await this.prisma.holidayRequest.create({
      data: {
        trainerProfileId,
        date: new Date(date),
        reason,
        status: 'PENDING',
      },
    });
    return {
      success: true,
      data: holidayRequest,
    };
  }
}
