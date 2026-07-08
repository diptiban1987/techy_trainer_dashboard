import { Controller, Get, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '@prisma/client';

@ApiTags('Dashboard')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('api/dashboard')
export class DashboardController {
  constructor(
    private dashboardService: DashboardService,
    private prisma: PrismaService,
  ) {}

  @Get('trainer')
  @Roles(Role.TRAINER)
  @ApiOperation({ summary: 'Get trainer dashboard data' })
  async getTrainerDashboard(@Request() req: any) {
    let profileId = req.user.trainerProfile?.id;
    if (!profileId) {
      const user = await this.prisma.user.findUnique({
        where: { id: req.user.id },
        include: { trainerProfile: true },
      });
      profileId = user?.trainerProfile?.id;
    }
    return this.dashboardService.getTrainerDashboard(profileId);
  }

  @Get('admin')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Get admin dashboard data' })
  getAdminDashboard() {
    return this.dashboardService.getAdminDashboard();
  }
}
