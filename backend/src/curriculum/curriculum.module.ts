import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { CurriculumController, TrainerCurriculumController } from './curriculum.controller';
import { CurriculumService } from './curriculum.service';

@Module({
  imports: [
    MulterModule.register({
      limits: { fileSize: 5 * 1024 * 1024 },
      fileFilter: (req, file, cb) => {
        if (!file.originalname.match(/\.(xlsx|xls)$/)) {
          cb(new Error('Only Excel files are allowed'), false);
          return;
        }
        cb(null, true);
      },
    }),
  ],
  controllers: [CurriculumController, TrainerCurriculumController],
  providers: [CurriculumService],
  exports: [CurriculumService],
})
export class CurriculumModule {}
