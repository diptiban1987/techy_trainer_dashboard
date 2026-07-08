import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { GradeService } from './grade.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '@prisma/client';

@ApiTags('Grades')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('api/grades')
export class GradeController {
  constructor(private gradeService: GradeService) {}

  @Post()
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Create a grade' })
  create(@Body('name') name: string, @Body('level') level: number, @Body('sectionIds') sectionIds?: string[]) {
    return this.gradeService.create({ name, level, sectionIds });
  }

  @Get()
  @ApiOperation({ summary: 'List grades' })
  @ApiQuery({ name: 'isActive', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  findAll(@Query('isActive') isActive?: string, @Query('page') page?: string, @Query('limit') limit?: string) {
    return this.gradeService.findAll({
      isActive: isActive !== undefined ? isActive === 'true' : undefined,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get grade by ID' })
  findOne(@Param('id') id: string) {
    return this.gradeService.findOne(id);
  }

  @Patch(':id')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Update grade' })
  update(@Param('id') id: string, @Body('name') name?: string, @Body('level') level?: number, @Body('isActive') isActive?: boolean, @Body('sectionIds') sectionIds?: string[]) {
    return this.gradeService.update(id, { name, level, isActive, sectionIds });
  }

  @Delete(':id')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Soft delete grade' })
  remove(@Param('id') id: string) {
    return this.gradeService.remove(id);
  }
}
