import { IsString, IsNotEmpty, IsOptional, IsInt, Min, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateTimetableDto {
  @ApiProperty({ example: 'academic-year-id' })
  @IsString()
  @IsNotEmpty()
  academicYearId: string;

  @ApiProperty({ example: 'course-id' })
  @IsString()
  @IsNotEmpty()
  courseId: string;

  @ApiProperty({ example: 'subject-id' })
  @IsString()
  @IsNotEmpty()
  subjectId: string;

  @ApiProperty({ example: 'grade-id' })
  @IsString()
  @IsNotEmpty()
  gradeId: string;

  @ApiProperty({ example: 'section-id' })
  @IsString()
  @IsNotEmpty()
  sectionId: string;

  @ApiProperty({ example: 'Monday' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  day: string;

  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  periodNumber: number;

  @ApiProperty({ example: '09:00' })
  @IsString()
  @IsNotEmpty()
  startTime: string;

  @ApiProperty({ example: '09:45' })
  @IsString()
  @IsNotEmpty()
  endTime: string;

  @ApiProperty({ required: false, example: 'Regular class' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  remarks?: string;
}
