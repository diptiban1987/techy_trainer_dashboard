import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SettingsService {
  constructor(private prisma: PrismaService) {}

  async get(key: string) {
    const setting = await this.prisma.appSetting.findUnique({
      where: { key },
    });

    if (!setting) {
      throw new NotFoundException(`Setting '${key}' not found`);
    }

    return setting;
  }

  async set(key: string, value: string, type: string = 'string') {
    const existing = await this.prisma.appSetting.findUnique({
      where: { key },
    });

    if (existing) {
      return this.prisma.appSetting.update({
        where: { key },
        data: { value, type },
      });
    }

    return this.prisma.appSetting.create({
      data: { key, value, type },
    });
  }

  async getAll() {
    const settings = await this.prisma.appSetting.findMany();
    const map: Record<string, string> = {};
    for (const s of settings) {
      map[s.key] = s.value;
    }
    return map;
  }

  async delete(key: string) {
    const setting = await this.prisma.appSetting.findUnique({
      where: { key },
    });

    if (!setting) {
      throw new NotFoundException(`Setting '${key}' not found`);
    }

    await this.prisma.appSetting.delete({
      where: { key },
    });

    return { message: `Setting '${key}' deleted successfully` };
  }
}
