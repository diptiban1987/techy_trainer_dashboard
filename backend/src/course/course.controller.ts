import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { CourseService } from './course.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '@prisma/client';

@ApiTags('Courses')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('api/courses')
export class CourseController {
  constructor(private courseService: CourseService) {}

  @Post()
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Create a course' })
  create(@Body('name') name: string, @Body('code') code?: string, @Body('description') description?: string, @Body('subjectIds') subjectIds?: string[]) {
    return this.courseService.create({ name, code, description, subjectIds });
  }

  @Get()
  @ApiOperation({ summary: 'List courses' })
  @ApiQuery({ name: 'isActive', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  findAll(@Query('isActive') isActive?: string, @Query('page') page?: string, @Query('limit') limit?: string) {
    return this.courseService.findAll({
      isActive: isActive !== undefined ? isActive === 'true' : undefined,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get course by ID' })
  findOne(@Param('id') id: string) {
    return this.courseService.findOne(id);
  }

  @Patch(':id')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Update course' })
  update(@Param('id') id: string, @Body('name') name?: string, @Body('code') code?: string, @Body('description') description?: string, @Body('isActive') isActive?: boolean, @Body('subjectIds') subjectIds?: string[]) {
    return this.courseService.update(id, { name, code, description, isActive, subjectIds });
  }

  @Delete(':id')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Soft delete course' })
  remove(@Param('id') id: string) {
    return this.courseService.remove(id);
  }
}
