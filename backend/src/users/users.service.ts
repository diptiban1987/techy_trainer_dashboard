import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { Role, UserStatus } from '@prisma/client';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateUserDto) {
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (existingUser) {
      throw new ConflictException('Email already exists');
    }

    if (dto.employeeId) {
      const existingProfile = await this.prisma.trainerProfile.findUnique({
        where: { employeeId: dto.employeeId },
      });

      if (existingProfile) {
        throw new ConflictException('Employee ID already exists');
      }
    }

    const hashedPassword = await bcrypt.hash(dto.password, 12);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        password: hashedPassword,
        role: dto.role,
        ...(dto.role === Role.TRAINER && dto.fullName
          ? {
              trainerProfile: {
                create: {
                  fullName: dto.fullName,
                  email: dto.email,
                  mobileNumber: dto.mobileNumber || '',
                  employeeId: dto.employeeId || '',
                  qualification: dto.qualification || '',
                  department: dto.department || '',
                  joiningDate: dto.joiningDate ? new Date(dto.joiningDate) : new Date(),
                },
              },
            }
          : {}),
      },
      include: { trainerProfile: true },
    });

    return {
      id: user.id,
      email: user.email,
      role: user.role,
      status: user.status,
      createdAt: user.createdAt,
      trainerProfile: user.trainerProfile,
    };
  }

  async findAll(page: number = 1, limit: number = 10, role?: Role) {
    const skip = (page - 1) * limit;

    const where: any = {};
    if (role) {
      where.role = role;
    }

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        include: { trainerProfile: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      data: users.map((user) => ({
        id: user.id,
        email: user.email,
        role: user.role,
        status: user.status,
        lastLoginAt: user.lastLoginAt,
        createdAt: user.createdAt,
        trainerProfile: user.trainerProfile,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { trainerProfile: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return {
      id: user.id,
      email: user.email,
      role: user.role,
      status: user.status,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      trainerProfile: user.trainerProfile,
    };
  }

  async update(id: string, dto: UpdateUserDto) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { trainerProfile: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (dto.email && dto.email !== user.email) {
      const existingEmail = await this.prisma.user.findUnique({
        where: { email: dto.email },
      });
      if (existingEmail) {
        throw new ConflictException('Email already in use');
      }
    }

    if (dto.employeeId && dto.employeeId !== user.trainerProfile?.employeeId) {
      const existingProfile = await this.prisma.trainerProfile.findUnique({
        where: { employeeId: dto.employeeId },
      });
      if (existingProfile) {
        throw new ConflictException('Employee ID already in use');
      }
    }

    const userData: any = {};
    if (dto.email) userData.email = dto.email;
    if (dto.password) {
      userData.password = await bcrypt.hash(dto.password, 12);
    }
    if (dto.role) userData.role = dto.role;

    const profileData: any = {};
    if (dto.fullName !== undefined) profileData.fullName = dto.fullName;
    if (dto.mobileNumber !== undefined) profileData.mobileNumber = dto.mobileNumber;
    if (dto.employeeId !== undefined) profileData.employeeId = dto.employeeId;
    if (dto.qualification !== undefined) profileData.qualification = dto.qualification;
    if (dto.department !== undefined) profileData.department = dto.department;
    if (dto.joiningDate !== undefined) profileData.joiningDate = new Date(dto.joiningDate);

    const updatedUser = await this.prisma.user.update({
      where: { id },
      data: {
        ...userData,
        ...(Object.keys(profileData).length > 0
          ? {
              trainerProfile: {
                upsert: {
                  create: {
                    fullName: profileData.fullName || user.email,
                    email: dto.email || user.email,
                    mobileNumber: profileData.mobileNumber || '',
                    employeeId: profileData.employeeId || '',
                    qualification: profileData.qualification || '',
                    department: profileData.department || '',
                    joiningDate: profileData.joiningDate || new Date(),
                  },
                  update: profileData,
                },
              },
            }
          : {}),
      },
      include: { trainerProfile: true },
    });

    return {
      id: updatedUser.id,
      email: updatedUser.email,
      role: updatedUser.role,
      status: updatedUser.status,
      trainerProfile: updatedUser.trainerProfile,
    };
  }

  async remove(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    await this.prisma.user.update({
      where: { id },
      data: { status: UserStatus.INACTIVE },
    });

    return { message: 'User deactivated successfully' };
  }

  async activate(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    await this.prisma.user.update({
      where: { id },
      data: { status: UserStatus.ACTIVE },
    });

    return { message: 'User activated successfully' };
  }

  async deactivate(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    await this.prisma.user.update({
      where: { id },
      data: { status: UserStatus.INACTIVE },
    });

    return { message: 'User deactivated successfully' };
  }

  async resetPassword(id: string, newPassword: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await this.prisma.user.update({
      where: { id },
      data: { password: hashedPassword },
    });

    return { message: 'Password reset successfully' };
  }

  async getTrainers() {
    const trainers = await this.prisma.user.findMany({
      where: { role: Role.TRAINER },
      include: { trainerProfile: true },
      orderBy: { createdAt: 'desc' },
    });

    return trainers.map((trainer) => ({
      id: trainer.id,
      email: trainer.email,
      role: trainer.role,
      status: trainer.status,
      lastLoginAt: trainer.lastLoginAt,
      createdAt: trainer.createdAt,
      trainerProfile: trainer.trainerProfile,
    }));
  }

  async findAllTrainers(query: { page?: number; limit?: number; search?: string; status?: string }) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const where: any = {
      role: Role.TRAINER,
    };

    if (query.status && query.status !== 'all') {
      where.status = query.status.toUpperCase() as UserStatus;
    }

    if (query.search) {
      where.OR = [
        { email: { contains: query.search, mode: 'insensitive' } },
        {
          trainerProfile: {
            fullName: { contains: query.search, mode: 'insensitive' },
          },
        },
        {
          trainerProfile: {
            employeeId: { contains: query.search, mode: 'insensitive' },
          },
        },
      ];
    }

    const [trainers, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        include: { trainerProfile: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      trainers: trainers.map((trainer) => ({
        id: trainer.id,
        email: trainer.email,
        role: trainer.role,
        status: trainer.status,
        lastLoginAt: trainer.lastLoginAt,
        createdAt: trainer.createdAt,
        trainerProfile: trainer.trainerProfile,
      })),
      total,
      totalPages: Math.ceil(total / limit),
      page,
      limit,
    };
  }
}
