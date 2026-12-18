import { NextRequest } from "next/server";
import { candidateController } from "@/controllers/candidate.controller";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return candidateController.getById(id);
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return candidateController.update(req, id);
}
