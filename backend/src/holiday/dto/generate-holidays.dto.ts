import { IsString, IsInt, Min } from 'class-validator';

export class GenerateHolidaysDto {
  @IsString()
  academicYearId: string;

  @IsInt()
  @Min(2020)
  year: number;
}
