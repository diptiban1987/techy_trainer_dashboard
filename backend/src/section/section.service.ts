import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SectionService {
  constructor(private prisma: PrismaService) {}

  async create(dto: { name: string; gradeId: string; academicYearId: string }) {
    return this.prisma.section.create({
      data: {
        name: dto.name,
        gradeId: dto.gradeId,
        academicYearId: dto.academicYearId,
      },
      include: { grade: true, academicYear: true },
    });
  }

  async findAll(query: { gradeId?: string; academicYearId?: string; isActive?: boolean; page?: number; limit?: number }) {
    const { gradeId, academicYearId, isActive, page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (gradeId) where.gradeId = gradeId;
    if (academicYearId) where.academicYearId = academicYearId;
    if (isActive !== undefined) where.isActive = isActive;

    const [data, total] = await Promise.all([
      this.prisma.section.findMany({
        where,
        skip,
        take: limit,
        include: { grade: true, academicYear: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.section.count({ where }),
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
    const section = await this.prisma.section.findUnique({
      where: { id },
      include: { grade: true, academicYear: true, timetables: true, lectures: true },
    });

    if (!section) {
      throw new NotFoundException('Section not found');
    }

    return section;
  }

  async update(id: string, dto: { name?: string; gradeId?: string; academicYearId?: string; isActive?: boolean }) {
    await this.findOne(id);

    const updateData: any = {};
    if (dto.name !== undefined) updateData.name = dto.name;
    if (dto.gradeId !== undefined) updateData.gradeId = dto.gradeId;
    if (dto.academicYearId !== undefined) updateData.academicYearId = dto.academicYearId;
    if (dto.isActive !== undefined) updateData.isActive = dto.isActive;

    return this.prisma.section.update({
      where: { id },
      data: updateData,
      include: { grade: true, academicYear: true },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.section.update({
      where: { id },
      data: { isActive: false },
    });
  }
}
