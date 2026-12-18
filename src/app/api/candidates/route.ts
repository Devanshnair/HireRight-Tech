import { NextRequest } from "next/server";
import { candidateController } from "@/controllers/candidate.controller";

export async function GET() {
  return candidateController.list();
}

export async function POST(req: NextRequest) {
  return candidateController.create(req);
}
