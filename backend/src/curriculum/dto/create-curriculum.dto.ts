import { IsString, IsNotEmpty, IsOptional, IsInt, Min, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateCurriculumDto {
  @ApiProperty({ example: 'academic-year-id' })
  @IsString()
  @IsNotEmpty()
  academicYearId: string;

  @ApiProperty({ example: 'course-id' })
  @IsString()
  @IsNotEmpty()
  courseId: string;

  @ApiProperty({ example: 'grade-id' })
  @IsString()
  @IsNotEmpty()
  gradeId: string;

  @ApiProperty({ required: false, example: 'subject-id' })
  @IsOptional()
  @IsString()
  subjectId?: string;

  @ApiProperty({ example: 'January' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  month: string;

  @ApiProperty({ required: false, example: 'Chapter 1' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  chapter?: string;

  @ApiProperty({ example: 'Introduction to Algebra' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  topic: string;

  @ApiProperty({ required: false, default: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  requiredPeriods?: number;

  @ApiProperty({ required: false, example: 'High' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  weightage?: string;

  @ApiProperty({ required: false, example: 'Understand basic concepts' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  learningOutcome?: string;

  @ApiProperty({ required: false, example: 'Easy' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  difficulty?: string;

  @ApiProperty({ required: false, example: 'algebra,equations' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  keywords?: string;

  @ApiProperty({ required: false, default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  orderIndex?: number;
}
