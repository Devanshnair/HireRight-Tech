import { NextRequest } from "next/server";
import { handleControllerError, HttpError, ok } from "@/lib/http";
import { resumeService } from "@/services/resume.service";

export const runtime = "nodejs";

const MAX_FILE_BYTES = 8 * 1024 * 1024; // 8 MB

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const entry = formData.get("file");

    if (!entry || !(entry instanceof File)) {
      throw new HttpError(400, "Please upload a resume file under the 'file' field.");
    }

    if (entry.size === 0) {
      throw new HttpError(400, "Uploaded resume file is empty.");
    }

    if (entry.size > MAX_FILE_BYTES) {
      throw new HttpError(400, "Resume file exceeds the 8 MB size limit.");
    }

    const parsed = await resumeService.parseFile(entry);
    return ok(parsed);
  } catch (err) {
    return handleControllerError(err);
  }
}
