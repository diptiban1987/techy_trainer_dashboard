import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { SectionService } from './section.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '@prisma/client';

@ApiTags('Sections')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('api/sections')
export class SectionController {
  constructor(private sectionService: SectionService) {}

  @Post()
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Create a section' })
  create(@Body('name') name: string, @Body('gradeId') gradeId: string, @Body('academicYearId') academicYearId: string) {
    return this.sectionService.create({ name, gradeId, academicYearId });
  }

  @Get()
  @ApiOperation({ summary: 'List sections' })
  @ApiQuery({ name: 'gradeId', required: false })
  @ApiQuery({ name: 'academicYearId', required: false })
  @ApiQuery({ name: 'isActive', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  findAll(
    @Query('gradeId') gradeId?: string,
    @Query('academicYearId') academicYearId?: string,
    @Query('isActive') isActive?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.sectionService.findAll({
      gradeId,
      academicYearId,
      isActive: isActive !== undefined ? isActive === 'true' : undefined,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get section by ID' })
  findOne(@Param('id') id: string) {
    return this.sectionService.findOne(id);
  }

  @Patch(':id')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Update section' })
  update(@Param('id') id: string, @Body('name') name?: string, @Body('gradeId') gradeId?: string, @Body('academicYearId') academicYearId?: string, @Body('isActive') isActive?: boolean) {
    return this.sectionService.update(id, { name, gradeId, academicYearId, isActive });
  }

  @Delete(':id')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Soft delete section' })
  remove(@Param('id') id: string) {
    return this.sectionService.remove(id);
  }
}
