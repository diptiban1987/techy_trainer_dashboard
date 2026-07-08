import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { TimetableController, TrainerTimetableController } from './timetable.controller';
import { TimetableService } from './timetable.service';

@Module({
  imports: [
    MulterModule.register({
      limits: {
        fileSize: 10 * 1024 * 1024,
      },
    }),
  ],
  controllers: [TimetableController, TrainerTimetableController],
  providers: [TimetableService],
  exports: [TimetableService],
})
export class TimetableModule {}
