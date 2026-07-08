import { IsString, IsEnum, IsBoolean, IsOptional } from 'class-validator';
import { HolidayType } from '@prisma/client';

export class CreateHolidayDto {
  @IsString()
  academicYearId: string;

  @IsString()
  name: string;

  @IsString()
  date: string;

  @IsEnum(HolidayType)
  type: HolidayType;

  @IsBoolean()
  isRecurring: boolean;

  @IsOptional()
  @IsString()
  description?: string;
}
