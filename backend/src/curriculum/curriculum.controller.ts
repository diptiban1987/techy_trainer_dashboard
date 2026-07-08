import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards, UseInterceptors, UploadedFile, Req, BadRequestException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery, ApiConsumes } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurriculumService } from './curriculum.service';
import { CreateCurriculumDto } from './dto/create-curriculum.dto';
import { UpdateCurriculumDto } from './dto/update-curriculum.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '@prisma/client';

@ApiTags('Curriculum')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('api/curriculum')
export class CurriculumController {
  constructor(private curriculumService: CurriculumService) {}

  @Post()
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Create curriculum entry' })
  create(@Body() dto: CreateCurriculumDto) {
    return this.curriculumService.create(dto);
  }

  @Get()
  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.TRAINER)
  @ApiOperation({ summary: 'List curriculum entries with filters' })
  @ApiQuery({ name: 'academicYearId', required: false })
  @ApiQuery({ name: 'courseId', required: false })
  @ApiQuery({ name: 'gradeId', required: false })
  @ApiQuery({ name: 'subjectId', required: false })
  @ApiQuery({ name: 'month', required: false })
  @ApiQuery({ name: 'topic', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  findAll(
    @Query('academicYearId') academicYearId?: string,
    @Query('courseId') courseId?: string,
    @Query('gradeId') gradeId?: string,
    @Query('subjectId') subjectId?: string,
    @Query('month') month?: string,
    @Query('topic') topic?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.curriculumService.findAll({
      academicYearId,
      courseId,
      gradeId,
      subjectId,
      month,
      topic,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
    });
  }

  @Get('topics/:trainerId')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.TRAINER)
  @ApiOperation({ summary: 'Get topics for a trainer' })
  getTopicsByTrainer(
    @Param('trainerId') trainerId: string,
    @Query('academicYearId') academicYearId?: string,
    @Query('sectionId') sectionId?: string,
  ) {
    return this.curriculumService.getTopicsByTrainer(trainerId, academicYearId, sectionId);
  }

  @Get('topics-for-class')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.TRAINER)
  @ApiOperation({ summary: 'Get topics for a specific class (grade+course+section)' })
  @ApiQuery({ name: 'gradeId', required: true })
  @ApiQuery({ name: 'courseId', required: true })
  @ApiQuery({ name: 'sectionId', required: true })
  @ApiQuery({ name: 'academicYearId', required: false })
  async getTopicsForClass(
    @Req() req: any,
    @Query('gradeId') gradeId: string,
    @Query('courseId') courseId: string,
    @Query('sectionId') sectionId: string,
    @Query('academicYearId') academicYearId?: string,
  ) {
    const trainerProfileId = req.user.trainerProfile?.id;
    if (!trainerProfileId) {
      throw new BadRequestException('Trainer profile not found');
    }
    return this.curriculumService.getTopicsForClass(
      trainerProfileId,
      gradeId,
      courseId,
      sectionId,
      academicYearId,
    );
  }

  @Get('next-topic/:trainerId')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.TRAINER)
  @ApiOperation({ summary: 'Get next recommended topic for trainer' })
  getNextTopic(
    @Param('trainerId') trainerId: string,
    @Query('academicYearId') academicYearId?: string,
  ) {
    return this.curriculumService.getNextRecommendedTopic(trainerId, academicYearId);
  }

  @Get('progress/:trainerId')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.TRAINER)
  @ApiOperation({ summary: 'Get curriculum progress for trainer' })
  getProgress(
    @Param('trainerId') trainerId: string,
    @Query('academicYearId') academicYearId?: string,
  ) {
    return this.curriculumService.getCurriculumProgress(trainerId, academicYearId);
  }

  @Post('import')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Import curriculum from Excel' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  importFromExcel(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new Error('File is required');
    }
    return this.curriculumService.importFromExcel(file);
  }

  @Get(':id')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.TRAINER)
  @ApiOperation({ summary: 'Get curriculum entry by ID' })
  findOne(@Param('id') id: string) {
    return this.curriculumService.findOne(id);
  }

  @Patch(':id')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Update curriculum entry' })
  update(@Param('id') id: string, @Body() dto: UpdateCurriculumDto) {
    return this.curriculumService.update(id, dto);
  }

  @Delete(':id')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Soft delete curriculum entry' })
  remove(@Param('id') id: string) {
    return this.curriculumService.remove(id);
  }
}

@ApiTags('Trainer Curriculum')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('api/trainer/curriculum')
export class TrainerCurriculumController {
  constructor(private curriculumService: CurriculumService) {}

  @Get()
  @Roles(Role.TRAINER)
  @ApiOperation({ summary: 'Get trainer curriculum progress and topics' })
  async getTrainerCurriculum(
    @Req() req: any,
    @Query('search') search?: string,
    @Query('month') month?: string,
    @Query('status') status?: string,
    @Query('academicYearId') academicYearId?: string,
  ) {
    const trainerProfileId = req.user.trainerProfile?.id;
    if (!trainerProfileId) {
      throw new BadRequestException('Trainer profile not found');
    }
    return this.curriculumService.getTrainerCurriculumData(trainerProfileId, {
      search,
      month,
      status,
      academicYearId,
    });
  }
}

