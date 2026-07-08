import { IsString, IsNotEmpty, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ImportTimetableDto {
  @ApiProperty({ example: 'academic-year-id' })
  @IsString()
  @IsNotEmpty()
  academicYearId: string;

  @ApiPropertyOptional({ example: 'trainer-profile-id' })
  @IsOptional()
  @IsString()
  trainerProfileId?: string;
}
