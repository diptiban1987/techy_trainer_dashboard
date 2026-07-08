import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { HolidayService } from './holiday.service';
import { CreateHolidayDto } from './dto/create-holiday.dto';
import { UpdateHolidayDto } from './dto/update-holiday.dto';
import { GenerateHolidaysDto } from './dto/generate-holidays.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role, HolidayType } from '@prisma/client';

@ApiTags('Holidays')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('api/holidays')
export class HolidayController {
  constructor(private holidayService: HolidayService) {}

  @Post()
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Create a holiday' })
  create(@Body() dto: CreateHolidayDto) {
    return this.holidayService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List holidays with filters' })
  @ApiQuery({ name: 'academicYearId', required: false })
  @ApiQuery({ name: 'month', required: false, type: Number })
  @ApiQuery({ name: 'type', required: false, enum: HolidayType })
  @ApiQuery({ name: 'dateFrom', required: false })
  @ApiQuery({ name: 'dateTo', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  findAll(
    @Query('academicYearId') academicYearId?: string,
    @Query('month') month?: string,
    @Query('type') type?: HolidayType,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.holidayService.findAll({
      academicYearId,
      month: month ? parseInt(month, 10) : undefined,
      type,
      dateFrom,
      dateTo,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 100,
    });
  }

  @Get('upcoming')
  @ApiOperation({ summary: 'Get upcoming holidays' })
  @ApiQuery({ name: 'academicYearId', required: false })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  getUpcoming(
    @Query('academicYearId') academicYearId: string | undefined,
    @Query('limit') limit?: string,
  ) {
    return this.holidayService.getUpcomingHolidays(academicYearId || '', limit ? parseInt(limit, 10) : 5);
  }

  @Get('check/:date')
  @ApiOperation({ summary: 'Check if a date is a holiday' })
  checkDate(@Param('date') date: string) {
    return this.holidayService.isHoliday(date);
  }

  @Post('generate')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Auto-generate holidays for an academic year' })
  generate(@Body() dto: GenerateHolidaysDto) {
    return this.holidayService.generateHolidays(dto.academicYearId, dto.year);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get holiday by ID' })
  findOne(@Param('id') id: string) {
    return this.holidayService.findOne(id);
  }

  @Patch(':id')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Update a holiday' })
  update(@Param('id') id: string, @Body() dto: UpdateHolidayDto) {
    return this.holidayService.update(id, dto);
  }

  @Delete(':id')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Delete a holiday' })
  remove(@Param('id') id: string) {
    return this.holidayService.remove(id);
  }
}

@ApiTags('Trainer Holidays')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('api/trainer/holiday-requests')
export class TrainerHolidayController {
  constructor(private holidayService: HolidayService) {}

  @Get()
  @Roles(Role.TRAINER)
  @ApiOperation({ summary: 'Get my holiday requests' })
  async getMyRequests(@Req() req: any) {
    const trainerProfileId = req.user.trainerProfile?.id;
    return this.holidayService.findTrainerRequests(trainerProfileId);
  }

  @Post()
  @Roles(Role.TRAINER)
  @ApiOperation({ summary: 'Submit holiday request' })
  async createRequest(
    @Req() req: any,
    @Body('date') date: string,
    @Body('reason') reason: string,
  ) {
    const trainerProfileId = req.user.trainerProfile?.id;
    return this.holidayService.createTrainerRequest(trainerProfileId, date, reason);
  }
}

