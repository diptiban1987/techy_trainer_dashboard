import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AcademicYearService } from './academic-year.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '@prisma/client';

@ApiTags('Academic Years')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('api/academic-years')
export class AcademicYearController {
  constructor(private academicYearService: AcademicYearService) {}

  @Post()
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Create an academic year' })
  create(@Body('name') name: string, @Body('startDate') startDate: string, @Body('endDate') endDate: string, @Body('isCurrent') isCurrent?: boolean) {
    return this.academicYearService.create({ name, startDate, endDate, isCurrent });
  }

  @Get()
  @ApiOperation({ summary: 'List all academic years' })
  findAll() {
    return this.academicYearService.findAll();
  }

  @Get('current')
  @ApiOperation({ summary: 'Get current academic year' })
  getCurrent() {
    return this.academicYearService.getCurrent();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get academic year by ID' })
  findOne(@Param('id') id: string) {
    return this.academicYearService.findOne(id);
  }

  @Patch(':id')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Update academic year' })
  update(@Param('id') id: string, @Body('name') name?: string, @Body('startDate') startDate?: string, @Body('endDate') endDate?: string, @Body('isCurrent') isCurrent?: boolean) {
    return this.academicYearService.update(id, { name, startDate, endDate, isCurrent });
  }

  @Delete(':id')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Delete academic year' })
  remove(@Param('id') id: string) {
    return this.academicYearService.remove(id);
  }

  @Post(':id/set-current')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Set as current academic year' })
  setCurrent(@Param('id') id: string) {
    return this.academicYearService.setCurrent(id);
  }
}
