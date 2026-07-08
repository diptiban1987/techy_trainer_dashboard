import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { TrainersController } from './trainers.controller';

@Module({
  controllers: [UsersController, TrainersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
