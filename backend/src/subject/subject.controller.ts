import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SubjectService } from './subject.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

@ApiTags('Subjects')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/subjects')
export class SubjectController {
  constructor(private subjectService: SubjectService) {}

  @Get()
  @ApiOperation({ summary: 'List active subjects' })
  findAll() {
    return this.subjectService.findAll();
  }
}
