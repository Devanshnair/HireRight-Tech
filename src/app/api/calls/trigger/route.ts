import { NextRequest } from "next/server";
import { callController } from "@/controllers/call.controller";

export async function POST(req: NextRequest) {
  return callController.trigger(req);
}
