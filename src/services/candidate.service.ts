import crypto from "node:crypto";
import { HttpError } from "@/lib/http";
import { jsonStore } from "@/repositories/json-store";
import type { OutboundCallMetadata } from "@/types/callkaro";
import type { CandidateProfile } from "@/types/candidate";

export interface CreateCandidateInput {
  phoneNumber: string;
  name?: string;
  college?: string;
  graduationYear?: number;
  city?: string;
  noticePeriod?: string;
  resumeSummary?: string;
  skills?: string[];
}

export class CandidateService {
  async list(): Promise<CandidateProfile[]> {
    const store = await jsonStore.read();
    return store.candidates.sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt)
    );
  }

  async getById(id: string): Promise<CandidateProfile> {
    const store = await jsonStore.read();
    const candidate = store.candidates.find((c) => c.id === id);
    if (!candidate) {
      throw new HttpError(404, `Candidate not found: ${id}`);
    }
    return candidate;
  }

  async findByPhone(phoneNumber: string): Promise<CandidateProfile | undefined> {
    const normalized = this.normalizeDigits(phoneNumber);
    const store = await jsonStore.read();
    return store.candidates.find(
      (c) => this.normalizeDigits(c.phoneNumber) === normalized
    );
  }

  async create(input: CreateCandidateInput): Promise<CandidateProfile> {
    const now = new Date().toISOString();
    const candidate: CandidateProfile = {
      id: crypto.randomUUID(),
      phoneNumber: this.formatE164Indian(input.phoneNumber),
      name: input.name?.trim() || undefined,
      college: input.college?.trim() || undefined,
      graduationYear: input.graduationYear,
      city: input.city?.trim() || undefined,
      noticePeriod: input.noticePeriod?.trim() || undefined,
      resumeSummary: input.resumeSummary?.trim() || undefined,
      skills: input.skills?.filter(Boolean),
      createdAt: now,
      updatedAt: now,
    };

    return jsonStore.mutate((store) => {
      store.candidates.push(candidate);
      return candidate;
    });
  }

  async update(
    id: string,
    patch: Partial<CreateCandidateInput>
  ): Promise<CandidateProfile> {
    return jsonStore.mutate((store) => {
      const idx = store.candidates.findIndex((c) => c.id === id);
      if (idx === -1) {
        throw new HttpError(404, `Candidate not found: ${id}`);
      }
      const existing = store.candidates[idx];
      const updated: CandidateProfile = {
        ...existing,
        ...(patch.phoneNumber !== undefined
          ? { phoneNumber: this.formatE164Indian(patch.phoneNumber) }
          : {}),
        ...(patch.name !== undefined ? { name: patch.name.trim() || undefined } : {}),
        ...(patch.college !== undefined
          ? { college: patch.college.trim() || undefined }
          : {}),
        ...(patch.graduationYear !== undefined
          ? { graduationYear: patch.graduationYear }
          : {}),
        ...(patch.city !== undefined ? { city: patch.city.trim() || undefined } : {}),
        ...(patch.noticePeriod !== undefined
          ? { noticePeriod: patch.noticePeriod.trim() || undefined }
          : {}),
        ...(patch.resumeSummary !== undefined
          ? { resumeSummary: patch.resumeSummary.trim() || undefined }
          : {}),
        ...(patch.skills !== undefined ? { skills: patch.skills } : {}),
        updatedAt: new Date().toISOString(),
      };
      store.candidates[idx] = updated;
      return updated;
    });
  }

  /**
   * Builds CallKaro metadata payload, omitting blank keys so the agent never reads empty values.
   */
  buildCallMetadata(candidate: CandidateProfile): OutboundCallMetadata {
    const metadata: OutboundCallMetadata = {};
    if (candidate.name) metadata.name = candidate.name;
    if (candidate.college) metadata.college = candidate.college;
    if (candidate.graduationYear) {
      metadata.graduation_year = candidate.graduationYear;
    }
    if (candidate.city) metadata.city = candidate.city;
    if (candidate.resumeSummary) metadata.resume_summary = candidate.resumeSummary;
    if (candidate.skills?.length) metadata.skills = candidate.skills.join(", ");
    return metadata;
  }

  private normalizeDigits(phone: string): string {
    const digits = phone.replace(/\D/g, "");
    return digits.length === 10 ? `91${digits}` : digits;
  }

  private formatE164Indian(phone: string): string {
    const digits = this.normalizeDigits(phone);
    return `+${digits}`;
  }
}

export const candidateService = new CandidateService();
