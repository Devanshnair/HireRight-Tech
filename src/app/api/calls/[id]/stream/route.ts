import { NextRequest } from "next/server";
import { callController } from "@/controllers/call.controller";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return callController.stream(req, id);
}
