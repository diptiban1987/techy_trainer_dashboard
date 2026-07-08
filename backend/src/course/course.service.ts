import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CourseService {
  constructor(private prisma: PrismaService) {}

  async create(dto: { name: string; code?: string; description?: string; subjectIds?: string[] }) {
    return this.prisma.course.create({
      data: {
        name: dto.name,
        code: dto.code,
        description: dto.description,
        ...(dto.subjectIds && dto.subjectIds.length > 0
          ? {
              subjects: {
                connect: dto.subjectIds.map(id => ({ id })),
              },
            }
          : {}),
      },
      include: { subjects: true },
    });
  }

  async findAll(query: { isActive?: boolean; page?: number; limit?: number }) {
    const { isActive, page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (isActive !== undefined) where.isActive = isActive;

    const [data, total] = await Promise.all([
      this.prisma.course.findMany({
        where,
        skip,
        take: limit,
        include: { subjects: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.course.count({ where }),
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
    const course = await this.prisma.course.findUnique({
      where: { id },
      include: {
        subjects: true,
        timetables: true,
        curriculum: true,
      },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    return course;
  }

  async update(id: string, dto: { name?: string; code?: string; description?: string; isActive?: boolean; subjectIds?: string[] }) {
    await this.findOne(id);

    const updateData: any = {};
    if (dto.name !== undefined) updateData.name = dto.name;
    if (dto.code !== undefined) updateData.code = dto.code;
    if (dto.description !== undefined) updateData.description = dto.description;
    if (dto.isActive !== undefined) updateData.isActive = dto.isActive;

    if (dto.subjectIds !== undefined) {
      updateData.subjects = {
        set: dto.subjectIds.map(id => ({ id })),
      };
    }

    return this.prisma.course.update({
      where: { id },
      data: updateData,
      include: { subjects: true },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.course.update({
      where: { id },
      data: { isActive: false },
    });
  }
}
