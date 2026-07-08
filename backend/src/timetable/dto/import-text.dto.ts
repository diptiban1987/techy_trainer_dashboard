import { IsString, IsNotEmpty, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ImportTextDto {
  @ApiProperty({ example: 'academic-year-id' })
  @IsString()
  @IsNotEmpty()
  academicYearId: string;

  @ApiProperty({ example: 'Monday\t3\t11:50\t12:40\tRobotics\t7\tJ\tScratch\t' })
  @IsString()
  @IsNotEmpty()
  text: string;

  @ApiPropertyOptional({ example: 'trainer-profile-id' })
  @IsOptional()
  @IsString()
  trainerProfileId?: string;
}
