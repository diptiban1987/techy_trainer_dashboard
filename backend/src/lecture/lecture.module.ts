import { Module } from '@nestjs/common';
import { LectureController, TrainerLectureController } from './lecture.controller';
import { LectureService } from './lecture.service';
import { TimetableModule } from '../timetable/timetable.module';

@Module({
  imports: [TimetableModule],
  controllers: [LectureController, TrainerLectureController],
  providers: [LectureService],
  exports: [LectureService],
})
export class LectureModule {}
