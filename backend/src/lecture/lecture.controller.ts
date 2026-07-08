import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards, Req, BadRequestException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { LectureService } from './lecture.service';
import { TimetableService } from '../timetable/timetable.service';
import { CreateLectureDto } from './dto/create-lecture.dto';
import { UpdateLectureDto } from './dto/update-lecture.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role, LectureStatus } from '@prisma/client';

@ApiTags('Lectures')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('api/lectures')
export class LectureController {
  constructor(private lectureService: LectureService) {}

  @Post()
  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.TRAINER)
  @ApiOperation({ summary: 'Create lecture' })
  create(@Body() dto: CreateLectureDto) {
    return this.lectureService.create(dto);
  }

  @Post('submit')
  @Roles(Role.TRAINER)
  @ApiOperation({ summary: 'Submit lecture with auto-fill from timetable' })
  async submitLecture(@Body() dto: {
    classPeriodId?: string;
    timetableId?: string;
    date?: string;
    topicId?: string;
    topicCovered?: string;
    teachingMethod?: string;
    homework?: string;
    remarks?: string;
    status?: string;
    cancellationReason?: string;
  }, @Req() req: any) {
    const trainerProfileId = req.user.trainerProfile?.id;
    const timetableId = dto.classPeriodId || dto.timetableId;
    if (!timetableId) {
      throw new BadRequestException('classPeriodId or timetableId is required');
    }

    // Resolve topic name from topicId if provided
    let topicCovered = dto.topicCovered;
    if (dto.topicId && !topicCovered) {
      const resolved = await this.lectureService.resolveTopicName(dto.topicId);
      if (resolved) {
        topicCovered = resolved;
      }
    }

    // Map human-readable status to LectureStatus enum
    let lectureStatus: any = dto.status;
    if (dto.status) {
      const s = dto.status.toUpperCase().replace(/\s+/g, '_');
      const statusMap: Record<string, string> = {
        'COMPLETED': 'COMPLETED',
        'PARTIALLY_COMPLETED': 'PARTIALLY_COMPLETED',
        'CANCELLED': 'CANCELLED',
        'HOLIDAY': 'HOLIDAY',
        'EXAM': 'EXAM',
        'SPORTS': 'SPORTS',
        'MEETING': 'MEETING',
        'EMERGENCY': 'EMERGENCY',
        'OTHER': 'OTHER',
      };
      lectureStatus = statusMap[s] || 'COMPLETED';
    }

    return this.lectureService.submitLecture({
      timetableId,
      trainerProfileId,
      date: dto.date,
      topicCovered,
      teachingMethod: dto.teachingMethod,
      homework: dto.homework,
      remarks: dto.remarks,
      status: lectureStatus,
      cancellationReason: dto.cancellationReason,
    });
  }

  @Get()
  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.TRAINER)
  @ApiOperation({ summary: 'List lectures with filters' })
  @ApiQuery({ name: 'trainerProfileId', required: false })
  @ApiQuery({ name: 'sectionId', required: false })
  @ApiQuery({ name: 'dateFrom', required: false })
  @ApiQuery({ name: 'dateTo', required: false })
  @ApiQuery({ name: 'status', required: false, enum: LectureStatus })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  findAll(
    @Query('trainerProfileId') trainerProfileId?: string,
    @Query('sectionId') sectionId?: string,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
    @Query('status') status?: LectureStatus,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.lectureService.findAll({
      trainerProfileId,
      sectionId,
      dateFrom,
      dateTo,
      status,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
    });
  }

  @Get('my')
  @Roles(Role.TRAINER)
  @ApiOperation({ summary: 'Get my lectures' })
  getMyLectures(@Req() req: any) {
    const trainerProfileId = req.user.trainerProfile?.id;
    return this.lectureService.findAll({ trainerProfileId });
  }

  @Get('today')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.TRAINER)
  @ApiOperation({ summary: 'Get today lectures' })
  getTodayLectures(@Req() req: any) {
    const trainerProfileId = req.user.trainerProfile?.id;
    return this.lectureService.getTodayLectures(trainerProfileId);
  }

  @Get('pending')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.TRAINER)
  @ApiOperation({ summary: 'Get pending lectures for today' })
  getPendingLectures(@Req() req: any) {
    const trainerProfileId = req.user.trainerProfile?.id;
    return this.lectureService.getPendingLectures(trainerProfileId);
  }

  @Get('report/daily')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.TRAINER)
  @ApiOperation({ summary: 'Get daily lecture summary' })
  @ApiQuery({ name: 'date', required: true })
  getDailyReport(
    @Query('date') date: string,
    @Req() req: any,
  ) {
    const trainerProfileId = req.user.trainerProfile?.id;
    return this.lectureService.getDailyLectureSummary(trainerProfileId, date);
  }

  @Get('report/monthly')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.TRAINER)
  @ApiOperation({ summary: 'Get monthly lecture report' })
  @ApiQuery({ name: 'month', required: true, type: Number })
  @ApiQuery({ name: 'year', required: true, type: Number })
  getMonthlyReport(
    @Query('month') month: string,
    @Query('year') year: string,
    @Req() req: any,
  ) {
    const trainerProfileId = req.user.trainerProfile?.id;
    return this.lectureService.getMonthlyReport(
      trainerProfileId,
      month ? parseInt(month, 10) : new Date().getMonth() + 1,
      year ? parseInt(year, 10) : new Date().getFullYear(),
    );
  }

  @Get(':id')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.TRAINER)
  @ApiOperation({ summary: 'Get lecture by ID' })
  findOne(@Param('id') id: string) {
    return this.lectureService.findOne(id);
  }

  @Patch(':id')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.TRAINER)
  @ApiOperation({ summary: 'Update lecture' })
  update(@Param('id') id: string, @Body() dto: UpdateLectureDto) {
    return this.lectureService.update(id, dto);
  }

  @Delete(':id')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Delete lecture' })
  remove(@Param('id') id: string) {
    return this.lectureService.remove(id);
  }
}

@ApiTags('Trainer Lectures')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('api/trainer/lectures')
export class TrainerLectureController {
  constructor(
    private lectureService: LectureService,
    private timetableService: TimetableService,
  ) {}

  @Get()
  @Roles(Role.TRAINER)
  @ApiOperation({ summary: 'Get my historical lectures' })
  async getMyLectures(
    @Req() req: any,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('status') status?: LectureStatus,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
  ) {
    const trainerProfileId = req.user.trainerProfile?.id;
    return this.lectureService.findAll({
      trainerProfileId,
      status,
      dateFrom,
      dateTo,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
    });
  }

  @Get('classes')
  @Roles(Role.TRAINER)
  @ApiOperation({ summary: 'Get my timetable classes for a specific date' })
  @ApiQuery({ name: 'date', required: true })
  async getMyClasses(
    @Req() req: any,
    @Query('date') date: string,
  ) {
    const trainerProfileId = req.user.trainerProfile?.id;
    // Pass raw date string to avoid UTC timezone shift in day resolution
    const classes = await this.timetableService.getTimetableForDate(trainerProfileId, date);

    const formattedClasses = classes.map((tt) => ({
      id: tt.id,
      course: tt.course?.name || '',
      grade: tt.grade?.name || '',
      section: tt.section?.name || '',
      subject: tt.subject?.name || '',
      period: String(tt.periodNumber),
      startTime: tt.startTime,
      endTime: tt.endTime,
      gradeId: tt.gradeId,
      courseId: tt.courseId,
      sectionId: tt.sectionId,
    }));

    return {
      success: true,
      data: formattedClasses,
      classes: formattedClasses,
    };
  }

  @Get('submitted')
  @Roles(Role.TRAINER)
  @ApiOperation({ summary: 'Get my submitted lectures for a specific date' })
  @ApiQuery({ name: 'date', required: true })
  async getMySubmitted(
    @Req() req: any,
    @Query('date') date: string,
  ) {
    const trainerProfileId = req.user.trainerProfile?.id;
    const summary = await this.lectureService.getDailyLectureSummary(trainerProfileId, date);
    const lectures = (summary.lectures || []).map((l: any) => ({
      ...l,
      classPeriodId: l.timetableId || l.timetable?.id || '',
    }));
    return {
      success: true,
      data: lectures,
      lectures,
    };
  }
}

