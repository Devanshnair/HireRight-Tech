import { reportController } from "@/controllers/report.controller";

export async function GET() {
  return reportController.list();
}
