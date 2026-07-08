import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SubjectService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    const subjects = await this.prisma.subject.findMany({
      where: { isActive: true },
      include: { course: true },
      orderBy: { name: 'asc' },
    });
    return {
      success: true,
      data: subjects,
      subjects,
    };
  }
}
