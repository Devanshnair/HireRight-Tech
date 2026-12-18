import { NextRequest } from "next/server";
import { callController } from "@/controllers/call.controller";

export async function GET(req: NextRequest) {
  return callController.listSessions(req);
}
