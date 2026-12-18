import { NextRequest } from "next/server";
import { callController } from "@/controllers/call.controller";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return callController.getSession(id);
}
