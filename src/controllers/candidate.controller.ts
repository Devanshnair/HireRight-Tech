import { NextRequest } from "next/server";
import { z } from "zod";
import { created, handleControllerError, ok } from "@/lib/http";
import { candidateService } from "@/services/candidate.service";

const createCandidateSchema = z.object({
  phoneNumber: z.string().min(10, "Valid phone number is required"),
  name: z.string().optional(),
  college: z.string().optional(),
  graduationYear: z.number().int().min(1990).max(2035).optional(),
  city: z.string().optional(),
  noticePeriod: z.string().optional(),
  resumeSummary: z.string().optional(),
  skills: z.array(z.string()).optional(),
});

const updateCandidateSchema = createCandidateSchema.partial();

export class CandidateController {
  async list() {
    try {
      const candidates = await candidateService.list();
      return ok(candidates);
    } catch (err) {
      return handleControllerError(err);
    }
  }

  async getById(id: string) {
    try {
      const candidate = await candidateService.getById(id);
      return ok(candidate);
    } catch (err) {
      return handleControllerError(err);
    }
  }

  async create(req: NextRequest) {
    try {
      const body = createCandidateSchema.parse(await req.json());
      const candidate = await candidateService.create(body);
      return created(candidate);
    } catch (err) {
      return handleControllerError(err);
    }
  }

  async update(req: NextRequest, id: string) {
    try {
      const body = updateCandidateSchema.parse(await req.json());
      const candidate = await candidateService.update(id, body);
      return ok(candidate);
    } catch (err) {
      return handleControllerError(err);
    }
  }
}

export const candidateController = new CandidateController();
