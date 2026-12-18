import { extractText } from "unpdf";
import { callKaroClient } from "@/lib/callkaro-client";
import { getEnv } from "@/lib/env";
import { HttpError } from "@/lib/http";
import type { ParsedResumeResult } from "@/types/candidate";

const KNOWN_SKILLS = [
  "TypeScript",
  "JavaScript",
  "Python",
  "C++",
  "Java",
  "Go",
  "Rust",
  "React",
  "Next.js",
  "Node.js",
  "Express",
  "FastAPI",
  "Django",
  "PostgreSQL",
  "MySQL",
  "MongoDB",
  "Redis",
  "Celery",
  "Kafka",
  "Docker",
  "Kubernetes",
  "AWS",
  "LangChain",
  "Qdrant",
  "WebSockets",
  "WebRTC",
  "Twilio",
  "Prisma",
  "Tailwind CSS",
  "GraphQL",
];

export class ResumeService {
  /**
   * Extracts raw text from a PDF, TXT, or MD buffer and parses structured
   * applicant metadata for pre-call injection.
   */
  async parseFile(file: File): Promise<ParsedResumeResult> {
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    const buffer = await file.arrayBuffer();

    let rawText = "";
    if (ext === "pdf" || file.type === "application/pdf") {
      const result = await extractText(new Uint8Array(buffer), {
        mergePages: true,
      });
      rawText = result.text;
    } else if (["txt", "md"].includes(ext) || file.type.startsWith("text/")) {
      rawText = new TextDecoder("utf-8").decode(buffer);
    } else {
      throw new HttpError(
        400,
        "Unsupported resume format. Please upload a .pdf, .txt, or .md file."
      );
    }

    const cleaned = rawText.replace(/\s+/g, " ").trim();
    if (!cleaned) {
      throw new HttpError(400, "Could not read any text from the uploaded file.");
    }

    const llmKey = getEnv().callkaroLlmApiKey;
    if (llmKey && !llmKey.includes("your_llm_key")) {
      try {
        return await this.extractWithCallKaroLlm(rawText);
      } catch {
        // Fall through cleanly to deterministic extraction if LLM key lacks quota/access.
      }
    }

    return this.extractHeuristic(rawText);
  }

  private async extractWithCallKaroLlm(
    rawText: string
  ): Promise<ParsedResumeResult> {
    const res = await callKaroClient.createChatCompletion({
      model: "krishna-2.5",
      temperature: 0.1,
      stream: false,
      messages: [
        {
          role: "system",
          content:
            "Extract candidate screening metadata from the resume as strict JSON with keys: name (string|null), phoneNumber (string|null), college (string|null), graduationYear (number|null), city (string|null), skills (string[]), resumeSummary (2 crisp sentences summarizing experience and top engineering projects). Return JSON only.",
        },
        { role: "user", content: rawText.slice(0, 7000) },
      ],
    });

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content ?? "";
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("Non-JSON response from LLM");
    }

    const parsed = JSON.parse(jsonMatch[0]) as Partial<ParsedResumeResult>;
    return {
      name: parsed.name || undefined,
      phoneNumber: parsed.phoneNumber || undefined,
      college: parsed.college || undefined,
      graduationYear:
        typeof parsed.graduationYear === "number"
          ? parsed.graduationYear
          : undefined,
      city: parsed.city || undefined,
      skills: Array.isArray(parsed.skills)
        ? parsed.skills.map(String).filter(Boolean).slice(0, 14)
        : [],
      resumeSummary:
        parsed.resumeSummary?.trim() || this.buildHeuristicSummary(rawText),
      extractionSource: "llm",
    };
  }

  private extractHeuristic(rawText: string): ParsedResumeResult {
    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const firstLine = lines[0] ?? "";
    const name =
      /^[A-Za-z][A-Za-z .'-]{2,40}$/.test(firstLine) &&
      !firstLine.toLowerCase().includes("resume")
        ? firstLine
        : undefined;

    const phoneMatch = rawText.match(/(?:\+?91[\s-]?)?[6-9]\d{9}/);
    const phoneNumber = phoneMatch
      ? `+91${phoneMatch[0].replace(/\D/g, "").slice(-10)}`
      : undefined;

    const collegeLine = lines.find((l) =>
      /(engineering|institute|university|college|iit|nit|iiit|bits)/i.test(l)
    );
    const college = collegeLine
      ? collegeLine
          .replace(/\b(20\d{2}|19\d{2}|present|cgpa.*)\b/gi, "")
          .replace(/[\s,|–—-]+$/g, "")
          .trim()
      : undefined;

    const cityMatch = lines
      .slice(0, 6)
      .join(" ")
      .match(/\b(Mumbai|Bengaluru|Bangalore|Pune|Delhi|Hyderabad|Chennai|Noida|Gurugram|Kolkata|Jaipur|Ahmedabad)\b/i);
    const city = cityMatch ? cityMatch[1] : undefined;

    const gradMatch = rawText.match(/(?:202[0-9])\b/g);
    const years = gradMatch ? gradMatch.map(Number).filter((y) => y >= 2020 && y <= 2030) : [];
    const graduationYear = years.length > 0 ? Math.max(...years) : undefined;

    const lower = rawText.toLowerCase();
    const skills = KNOWN_SKILLS.filter((s) => lower.includes(s.toLowerCase()));

    return {
      name,
      phoneNumber,
      college: college || undefined,
      graduationYear,
      city,
      skills,
      resumeSummary: this.buildHeuristicSummary(rawText),
      extractionSource: "heuristic",
    };
  }

  private buildHeuristicSummary(rawText: string): string {
    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.replace(/^[•\-–*\s]+/, "").trim())
      .filter((l) => l.length > 25 && !/^https?:/i.test(l));
    const highlights = lines
      .filter((l) => /(built|developed|engineered|implemented|intern|project|saas|api)/i.test(l))
      .slice(0, 2);
    if (highlights.length > 0) {
      return highlights.join(" ").slice(0, 360);
    }
    return lines.slice(1, 3).join(" ").slice(0, 360);
  }
}

export const resumeService = new ResumeService();
