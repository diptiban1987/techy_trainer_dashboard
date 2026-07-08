import { IsArray, ValidateNested, ArrayMinSize } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { CreateTimetableDto } from './create-timetable.dto';

export class BulkCreateTimetableDto {
  @ApiProperty({ type: [CreateTimetableDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateTimetableDto)
  timetables: CreateTimetableDto[];
}
