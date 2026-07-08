import { Module } from '@nestjs/common';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { CurriculumModule } from './curriculum/curriculum.module';
import { TimetableModule } from './timetable/timetable.module';
import { LectureModule } from './lecture/lecture.module';
import { HolidayModule } from './holiday/holiday.module';
import { ReportsModule } from './reports/reports.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { SettingsModule } from './settings/settings.module';
import { AcademicYearModule } from './academic-year/academic-year.module';
import { CourseModule } from './course/course.module';
import { GradeModule } from './grade/grade.module';
import { SectionModule } from './section/section.module';
import { SubjectModule } from './subject/subject.module';

@Module({
  imports: [
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 100,
      },
    ]),
    PrismaModule,
    AuthModule,
    UsersModule,
    CurriculumModule,
    TimetableModule,
    LectureModule,
    HolidayModule,
    ReportsModule,
    DashboardModule,
    SettingsModule,
    AcademicYearModule,
    CourseModule,
    GradeModule,
    SectionModule,
    SubjectModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
