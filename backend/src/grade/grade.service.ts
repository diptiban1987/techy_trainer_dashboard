import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class GradeService {
  constructor(private prisma: PrismaService) {}

  async create(dto: { name: string; level: number; sectionIds?: string[] }) {
    return this.prisma.grade.create({
      data: {
        name: dto.name,
        level: dto.level,
        ...(dto.sectionIds && dto.sectionIds.length > 0
          ? {
              sections: {
                connect: dto.sectionIds.map(id => ({ id })),
              },
            }
          : {}),
      },
      include: { sections: true },
    });
  }

  async findAll(query: { isActive?: boolean; page?: number; limit?: number }) {
    const { isActive, page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (isActive !== undefined) where.isActive = isActive;

    const [data, total] = await Promise.all([
      this.prisma.grade.findMany({
        where,
        skip,
        take: limit,
        include: { sections: true },
        orderBy: { level: 'asc' },
      }),
      this.prisma.grade.count({ where }),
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
    const grade = await this.prisma.grade.findUnique({
      where: { id },
      include: {
        sections: true,
        timetables: true,
        curriculumEntries: true,
      },
    });

    if (!grade) {
      throw new NotFoundException('Grade not found');
    }

    return grade;
  }

  async update(id: string, dto: { name?: string; level?: number; isActive?: boolean; sectionIds?: string[] }) {
    await this.findOne(id);

    const updateData: any = {};
    if (dto.name !== undefined) updateData.name = dto.name;
    if (dto.level !== undefined) updateData.level = dto.level;
    if (dto.isActive !== undefined) updateData.isActive = dto.isActive;

    if (dto.sectionIds !== undefined) {
      updateData.sections = {
        set: dto.sectionIds.map(id => ({ id })),
      };
    }

    return this.prisma.grade.update({
      where: { id },
      data: updateData,
      include: { sections: true },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.grade.update({
      where: { id },
      data: { isActive: false },
    });
  }
}
