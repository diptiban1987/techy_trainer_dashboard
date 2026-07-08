import { Module } from '@nestjs/common';
import { HolidayController, TrainerHolidayController } from './holiday.controller';
import { HolidayService } from './holiday.service';

@Module({
  controllers: [HolidayController, TrainerHolidayController],
  providers: [HolidayService],
  exports: [HolidayService],
})
export class HolidayModule {}
