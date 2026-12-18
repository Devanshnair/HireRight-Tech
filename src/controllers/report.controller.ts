import { handleControllerError, ok } from "@/lib/http";
import { reportService } from "@/services/report.service";

export class ReportController {
  async list() {
    try {
      const reports = await reportService.list();
      return ok(reports);
    } catch (err) {
      return handleControllerError(err);
    }
  }

  async getByCallSid(callSid: string) {
    try {
      const report = await reportService.getByCallSid(callSid);
      return ok(report);
    } catch (err) {
      return handleControllerError(err);
    }
  }
}

export const reportController = new ReportController();
