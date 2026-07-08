import { IsString, IsNotEmpty, IsOptional, IsInt, Min, IsEnum, IsDateString, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { LectureStatus } from '@prisma/client';

export class CreateLectureDto {
  @ApiProperty({ example: 'timetable-id' })
  @IsString()
  @IsNotEmpty()
  timetableId: string;

  @ApiProperty({ example: 'trainer-profile-id' })
  @IsString()
  @IsNotEmpty()
  trainerProfileId: string;

  @ApiProperty({ example: 'section-id' })
  @IsString()
  @IsNotEmpty()
  sectionId: string;

  @ApiProperty({ example: '2026-07-06' })
  @IsDateString()
  @IsNotEmpty()
  date: string;

  @ApiProperty({ example: 'Monday' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  day: string;

  @ApiProperty({ required: false, example: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  lectureNumber?: number;

  @ApiProperty({ required: false, example: 'Introduction to Algebra' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  topicCovered?: string;

  @ApiProperty({ required: false, example: 'Lecture' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  teachingMethod?: string;

  @ApiProperty({ required: false, example: 'Solve exercise 1.1' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  homework?: string;

  @ApiProperty({ required: false, example: 'Good session' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  remarks?: string;

  @ApiProperty({ required: false, default: LectureStatus.COMPLETED, enum: LectureStatus })
  @IsOptional()
  @IsEnum(LectureStatus)
  status?: LectureStatus;

  @ApiProperty({ required: false, example: 'Sick leave' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  cancellationReason?: string;
}
