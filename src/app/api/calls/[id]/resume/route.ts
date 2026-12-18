import { NextRequest } from "next/server";
import { callController } from "@/controllers/call.controller";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return callController.resume(req, id);
}
