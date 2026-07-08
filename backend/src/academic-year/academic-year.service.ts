import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AcademicYearService {
  constructor(private prisma: PrismaService) {}

  async create(dto: { name: string; startDate: string; endDate: string; isCurrent?: boolean }) {
    const existing = await this.prisma.academicYear.findUnique({
      where: { name: dto.name },
    });

    if (existing) {
      throw new ConflictException('Academic year with this name already exists');
    }

    if (dto.isCurrent) {
      await this.prisma.academicYear.updateMany({
        where: { isCurrent: true },
        data: { isCurrent: false },
      });
    }

    return this.prisma.academicYear.create({
      data: {
        name: dto.name,
        startDate: new Date(dto.startDate),
        endDate: new Date(dto.endDate),
        isCurrent: dto.isCurrent || false,
      },
    });
  }

  async findAll() {
    return this.prisma.academicYear.findMany({
      orderBy: { startDate: 'desc' },
    });
  }

  async findOne(id: string) {
    const academicYear = await this.prisma.academicYear.findUnique({
      where: { id },
    });

    if (!academicYear) {
      throw new NotFoundException('Academic year not found');
    }

    return academicYear;
  }

  async update(id: string, dto: { name?: string; startDate?: string; endDate?: string; isCurrent?: boolean }) {
    await this.findOne(id);

    if (dto.name) {
      const existing = await this.prisma.academicYear.findFirst({
        where: { name: dto.name, id: { not: id } },
      });
      if (existing) {
        throw new ConflictException('Academic year with this name already exists');
      }
    }

    if (dto.isCurrent) {
      await this.prisma.academicYear.updateMany({
        where: { isCurrent: true },
        data: { isCurrent: false },
      });
    }

    const updateData: any = {};
    if (dto.name !== undefined) updateData.name = dto.name;
    if (dto.startDate !== undefined) updateData.startDate = new Date(dto.startDate);
    if (dto.endDate !== undefined) updateData.endDate = new Date(dto.endDate);
    if (dto.isCurrent !== undefined) updateData.isCurrent = dto.isCurrent;

    return this.prisma.academicYear.update({
      where: { id },
      data: updateData,
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.academicYear.delete({ where: { id } });
  }

  async setCurrent(id: string) {
    await this.findOne(id);

    await this.prisma.academicYear.updateMany({
      where: { isCurrent: true },
      data: { isCurrent: false },
    });

    return this.prisma.academicYear.update({
      where: { id },
      data: { isCurrent: true },
    });
  }

  async getCurrent() {
    const year = await this.prisma.academicYear.findFirst({
      where: { isCurrent: true },
    });

    if (!year) {
      throw new NotFoundException('No current academic year set');
    }

    return year;
  }
}
