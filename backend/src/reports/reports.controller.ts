import { Controller, Get, Param, Query, Res, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { Response } from 'express';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '@prisma/client';

@ApiTags('Reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('api/reports')
export class ReportsController {
  constructor(private reportsService: ReportsService) {}

  @Get('trainer/:trainerId')
  @ApiOperation({ summary: 'Get trainer report' })
  @ApiQuery({ name: 'dateFrom', required: false })
  @ApiQuery({ name: 'dateTo', required: false })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'pdf', 'excel', 'csv'] })
  async getTrainerReport(
    @Param('trainerId') trainerId: string,
    @Query('dateFrom') dateFrom: string,
    @Query('dateTo') dateTo: string,
    @Query('format') format: string,
    @Res() res: Response,
  ) {
    const result = await this.reportsService.getTrainerReport(trainerId, dateFrom, dateTo, format || 'json');

    if (format === 'pdf') {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=trainer-report-${trainerId}.pdf`);
      res.send(result);
      return;
    }

    if (format === 'excel') {
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename=trainer-report-${trainerId}.xlsx`);
      res.send(result);
      return;
    }

    if (format === 'csv') {
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=trainer-report-${trainerId}.csv`);
      res.send(result);
      return;
    }

    res.json(result);
  }

  @Get('admin/:type')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Get admin reports by type' })
  @ApiQuery({ name: 'academicYearId', required: false })
  @ApiQuery({ name: 'dateFrom', required: false })
  @ApiQuery({ name: 'dateTo', required: false })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'pdf', 'excel', 'csv'] })
  async getAdminReport(
    @Param('type') type: string,
    @Query('academicYearId') academicYearId: string,
    @Query('dateFrom') dateFrom: string,
    @Query('dateTo') dateTo: string,
    @Query('format') format: string,
    @Res() res: Response,
  ) {
    const result = await this.reportsService.getAdminReport(type, { academicYearId, dateFrom, dateTo }, format || 'json');

    if (format === 'pdf') {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=${type}-report.pdf`);
      res.send(result);
      return;
    }

    if (format === 'excel') {
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename=${type}-report.xlsx`);
      res.send(result);
      return;
    }

    if (format === 'csv') {
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=${type}-report.csv`);
      res.send(result);
      return;
    }

    res.json(result);
  }

  @Get('daily/:date')
  @ApiOperation({ summary: 'Get daily report' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'pdf', 'excel', 'csv'] })
  async getDailyReport(
    @Param('date') date: string,
    @Query('format') format: string,
    @Res() res: Response,
  ) {
    const result = await this.reportsService.getDailyReport(date);

    if (format === 'pdf') {
      const pdf = await this.reportsService.exportToPdf(result, 'daily-report');
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=daily-report-${date}.pdf`);
      res.send(pdf);
      return;
    }

    if (format === 'excel') {
      const excel = await this.reportsService.exportToExcel(result, 'Daily Report');
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename=daily-report-${date}.xlsx`);
      res.send(excel);
      return;
    }

    if (format === 'csv') {
      const headers = Object.keys(Array.isArray(result) ? result[0] || {} : result).map(k => ({ id: k, title: k }));
      const csv = await this.reportsService.exportToCsv(result, headers);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=daily-report-${date}.csv`);
      res.send(csv);
      return;
    }

    res.json(result);
  }

  @Get('weekly/:year/:week')
  @ApiOperation({ summary: 'Get weekly report' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'pdf', 'excel', 'csv'] })
  async getWeeklyReport(
    @Param('year') year: string,
    @Param('week') week: string,
    @Query('format') format: string,
    @Res() res: Response,
  ) {
    const result = await this.reportsService.getWeeklyReport(parseInt(year, 10), parseInt(week, 10));

    if (format === 'pdf') {
      const pdf = await this.reportsService.exportToPdf(result, 'weekly-report');
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=weekly-report-${year}-w${week}.pdf`);
      res.send(pdf);
      return;
    }

    if (format === 'excel') {
      const excel = await this.reportsService.exportToExcel(result.dailyBreakdown, 'Weekly Report');
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename=weekly-report-${year}-w${week}.xlsx`);
      res.send(excel);
      return;
    }

    if (format === 'csv') {
      const headers = [
        { id: 'date', title: 'Date' },
        { id: 'dayName', title: 'Day' },
        { id: 'total', title: 'Total' },
        { id: 'completed', title: 'Completed' },
        { id: 'cancelled', title: 'Cancelled' },
      ];
      const csv = await this.reportsService.exportToCsv(result.dailyBreakdown, headers);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=weekly-report-${year}-w${week}.csv`);
      res.send(csv);
      return;
    }

    res.json(result);
  }

  @Get('monthly/:year/:month')
  @ApiOperation({ summary: 'Get monthly report' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'pdf', 'excel', 'csv'] })
  async getMonthlyReport(
    @Param('year') year: string,
    @Param('month') month: string,
    @Query('format') format: string,
    @Res() res: Response,
  ) {
    const result = await this.reportsService.getMonthlyReport(parseInt(year, 10), parseInt(month, 10));

    if (format === 'pdf') {
      const pdf = await this.reportsService.exportToPdf(result, 'monthly-report');
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=monthly-report-${year}-${month}.pdf`);
      res.send(pdf);
      return;
    }

    if (format === 'excel') {
      const excel = await this.reportsService.exportToExcel(result.dailyBreakdown, 'Monthly Report');
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename=monthly-report-${year}-${month}.xlsx`);
      res.send(excel);
      return;
    }

    if (format === 'csv') {
      const headers = [
        { id: 'day', title: 'Day' },
        { id: 'total', title: 'Total' },
        { id: 'completed', title: 'Completed' },
        { id: 'cancelled', title: 'Cancelled' },
      ];
      const csv = await this.reportsService.exportToCsv(result.dailyBreakdown, headers);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=monthly-report-${year}-${month}.csv`);
      res.send(csv);
      return;
    }

    res.json(result);
  }

  @Get('yearly/:academicYearId')
  @ApiOperation({ summary: 'Get yearly report' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'pdf', 'excel', 'csv'] })
  async getYearlyReport(
    @Param('academicYearId') academicYearId: string,
    @Query('format') format: string,
    @Res() res: Response,
  ) {
    const result = await this.reportsService.getYearlyReport(academicYearId);

    if (format === 'pdf') {
      const pdf = await this.reportsService.exportToPdf(result, 'yearly-report');
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=yearly-report-${academicYearId}.pdf`);
      res.send(pdf);
      return;
    }

    if (format === 'excel') {
      const excel = await this.reportsService.exportToExcel(result.monthlyBreakdown, 'Yearly Report');
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename=yearly-report-${academicYearId}.xlsx`);
      res.send(excel);
      return;
    }

    if (format === 'csv') {
      const headers = [
        { id: 'month', title: 'Month' },
        { id: 'monthName', title: 'Month Name' },
        { id: 'total', title: 'Total' },
        { id: 'completed', title: 'Completed' },
        { id: 'cancelled', title: 'Cancelled' },
      ];
      const csv = await this.reportsService.exportToCsv(result.monthlyBreakdown, headers);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=yearly-report-${academicYearId}.csv`);
      res.send(csv);
      return;
    }

    res.json(result);
  }
}
