import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards, Req, ParseUUIDPipe, Res, UseInterceptors, UploadedFile } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { TimetableService } from './timetable.service';
import { CreateTimetableDto } from './dto/create-timetable.dto';
import { UpdateTimetableDto } from './dto/update-timetable.dto';
import { BulkCreateTimetableDto } from './dto/bulk-create-timetable.dto';
import { ImportTimetableDto } from './dto/import-timetable.dto';
import { ImportTextDto } from './dto/import-text.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role, TimetableStatus } from '@prisma/client';

@ApiTags('Timetables')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('api/timetables')
export class TimetableController {
  constructor(private timetableService: TimetableService) {}

  @Post()
  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.TRAINER)
  @ApiOperation({ summary: 'Create timetable entry' })
  create(@Body() dto: CreateTimetableDto, @Req() req: any) {
    const trainerProfileId = req.user.trainerProfile?.id || dto.sectionId;
    return this.timetableService.create(dto, trainerProfileId);
  }

  @Post('bulk')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.TRAINER)
  @ApiOperation({ summary: 'Bulk create timetable entries' })
  bulkCreate(@Body() dto: BulkCreateTimetableDto, @Req() req: any) {
    const trainerProfileId = req.user.trainerProfile?.id || '';
    return this.timetableService.bulkCreate(dto.timetables, trainerProfileId);
  }

  @Get()
  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.TRAINER)
  @ApiOperation({ summary: 'List timetable entries with filters' })
  @ApiQuery({ name: 'trainerProfileId', required: false })
  @ApiQuery({ name: 'academicYearId', required: false })
  @ApiQuery({ name: 'day', required: false })
  @ApiQuery({ name: 'sectionId', required: false })
  @ApiQuery({ name: 'status', required: false, enum: TimetableStatus })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  findAll(
    @Query('trainerProfileId') trainerProfileId?: string,
    @Query('academicYearId') academicYearId?: string,
    @Query('day') day?: string,
    @Query('sectionId') sectionId?: string,
    @Query('status') status?: TimetableStatus,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.timetableService.findAll({
      trainerProfileId,
      academicYearId,
      day,
      sectionId,
      status,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
    });
  }

  @Get('my')
  @Roles(Role.TRAINER)
  @ApiOperation({ summary: 'Get my timetable' })
  getMyTimetable(@Req() req: any, @Query('day') day?: string) {
    const trainerProfileId = req.user.trainerProfile?.id;
    return this.timetableService.findAll({ trainerProfileId, day, limit: 200 });
  }

  @Get('today')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.TRAINER)
  @ApiOperation({ summary: 'Get today classes for trainer' })
  getTodayClasses(@Req() req: any) {
    const trainerProfileId = req.user.trainerProfile?.id;
    return this.timetableService.getTodayClasses(trainerProfileId);
  }

  @Get('template')
  @Roles(Role.TRAINER)
  @ApiOperation({ summary: 'Download timetable Excel template' })
  downloadTemplate(@Res() res: Response) {
    const buffer = this.timetableService.generateTemplate();
    res.set({
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="timetable-template.xlsx"',
    });
    res.end(buffer);
  }

  @Post('import/excel')
  @Roles(Role.TRAINER)
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Import timetable from Excel file' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
        academicYearId: { type: 'string' },
        trainerProfileId: { type: 'string' },
      },
    },
  })
  importFromExcel(
    @UploadedFile() file: Express.Multer.File,
    @Body('academicYearId') academicYearId: string,
    @Body('trainerProfileId') trainerProfileId?: string,
    @Req() req?: any,
  ) {
    const resolvedTrainerId = trainerProfileId || req.user.trainerProfile?.id;
    return this.timetableService.importFromExcel(file, academicYearId, resolvedTrainerId);
  }

  @Post('import/text')
  @Roles(Role.TRAINER)
  @ApiOperation({ summary: 'Import timetable from text' })
  importFromText(@Body() dto: ImportTextDto, @Req() req: any) {
    const trainerProfileId = dto.trainerProfileId || req.user.trainerProfile?.id;
    return this.timetableService.importFromText(dto.text, dto.academicYearId, trainerProfileId);
  }

  @Get(':id')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.TRAINER)
  @ApiOperation({ summary: 'Get timetable entry by ID' })
  findOne(@Param('id') id: string) {
    return this.timetableService.findOne(id);
  }

  @Patch(':id')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.TRAINER)
  @ApiOperation({ summary: 'Update timetable entry' })
  update(@Param('id') id: string, @Body() dto: UpdateTimetableDto) {
    return this.timetableService.update(id, dto);
  }

  @Delete(':id')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.TRAINER)
  @ApiOperation({ summary: 'Delete timetable entry' })
  remove(@Param('id') id: string) {
    return this.timetableService.remove(id);
  }

  @Post('submit')
  @Roles(Role.TRAINER)
  @ApiOperation({ summary: 'Submit timetable for approval' })
  submitForApproval(@Req() req: any) {
    const trainerProfileId = req.user.trainerProfile?.id;
    return this.timetableService.submitForApproval(trainerProfileId);
  }

  @Post(':id/approve')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Approve timetable entry' })
  approve(@Param('id') id: string, @Req() req: any) {
    return this.timetableService.approve(id, req.user.id);
  }

  @Post(':id/reject')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Reject timetable entry' })
  reject(@Param('id') id: string, @Body('remarks') remarks: string, @Req() req: any) {
    return this.timetableService.reject(id, req.user.id, remarks);
  }

  @Post(':id/return')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Return timetable for correction' })
  returnForCorrection(@Param('id') id: string, @Body('remarks') remarks: string, @Req() req: any) {
    return this.timetableService.returnForCorrection(id, req.user.id, remarks);
  }

  @Post('unlock/:trainerId')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Unlock timetable for editing' })
  unlock(@Param('trainerId') trainerId: string) {
    return this.timetableService.unlock(trainerId);
  }
}

@ApiTags('Trainer Timetables')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('api/trainer/timetable')
export class TrainerTimetableController {
  constructor(private timetableService: TimetableService) {}

  @Get()
  @Roles(Role.TRAINER)
  @ApiOperation({ summary: 'Get my timetable' })
  async getMyTimetable(
    @Req() req: any,
    @Query('day') day?: string,
    @Query('academicYearId') academicYearId?: string,
  ) {
    const trainerProfileId = req.user.trainerProfile?.id;
    const result = await this.timetableService.findAll({ trainerProfileId, day, academicYearId });

    const formattedEntries = result.data.map((tt) => {
      let statusStr = 'Pending';
      if (tt.status === 'APPROVED') statusStr = 'Approved';
      else if (tt.status === 'REJECTED') statusStr = 'Rejected';
      else if (tt.status === 'RETURNED') statusStr = 'Returned';

      return {
        id: tt.id,
        day: tt.day,
        periodNumber: String(tt.periodNumber),
        startTime: tt.startTime,
        endTime: tt.endTime,
        course: tt.course?.name || '',
        grade: tt.grade?.name || '',
        section: tt.section?.name || '',
        subject: tt.subject?.name || '',
        remarks: tt.remarks || '',
        status: statusStr,
        adminRemarks: tt.adminRemarks || '',
        isLocked: tt.isLocked || false,
      };
    });

    return {
      success: true,
      data: formattedEntries,
      entries: formattedEntries,
    };
  }

  @Post()
  @Roles(Role.TRAINER)
  @ApiOperation({ summary: 'Create period' })
  create(@Body() dto: CreateTimetableDto, @Req() req: any) {
    const trainerProfileId = req.user.trainerProfile?.id;
    return this.timetableService.create(dto, trainerProfileId);
  }

  @Patch(':id')
  @Roles(Role.TRAINER)
  @ApiOperation({ summary: 'Update period' })
  update(@Param('id') id: string, @Body() dto: UpdateTimetableDto) {
    return this.timetableService.update(id, dto);
  }

  @Delete(':id')
  @Roles(Role.TRAINER)
  @ApiOperation({ summary: 'Delete period' })
  remove(@Param('id') id: string) {
    return this.timetableService.remove(id);
  }

  @Post('submit')
  @Roles(Role.TRAINER)
  @ApiOperation({ summary: 'Submit timetable for approval' })
  submitForApproval(@Req() req: any) {
    const trainerProfileId = req.user.trainerProfile?.id;
    return this.timetableService.submitForApproval(trainerProfileId);
  }

  @Post('bulk')
  @Roles(Role.TRAINER)
  @ApiOperation({ summary: 'Bulk create periods' })
  bulkCreate(@Body() dto: BulkCreateTimetableDto, @Req() req: any) {
    const trainerProfileId = req.user.trainerProfile?.id || '';
    return this.timetableService.bulkCreate(dto.timetables, trainerProfileId);
  }
}

