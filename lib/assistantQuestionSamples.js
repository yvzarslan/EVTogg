import { randomUUID, timingSafeEqual } from "node:crypto";
import { gzipSync } from "node:zlib";
import { put } from "@vercel/blob";

export const ASSISTANT_QUESTION_PREFIX = "assistant-question-samples/";
export const ASSISTANT_QUESTION_RETENTION_DAYS = 30;
export const ASSISTANT_QUESTION_RETENTION_MS =
  ASSISTANT_QUESTION_RETENTION_DAYS * 24 * 60 * 60 * 1000;

export function hasValidBearerToken(request, expectedToken) {
  const authorization = request.headers.get("authorization") || "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match || !expectedToken) return false;

  const provided = Buffer.from(match[1]);
  const expected = Buffer.from(expectedToken);
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}

function redactContactDetails(question) {
  return question
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[e-posta]")
    .replace(/(?<!\w)\+?\d[\d\s().-]{7,}\d(?!\w)/g, "[telefon]");
}

export async function saveAssistantQuestion(question) {
  const createdAt = new Date();
  const datePath = createdAt.toISOString().slice(0, 10);
  const record = {
    createdAt: createdAt.toISOString(),
    question: redactContactDetails(question),
  };
  const compressed = gzipSync(JSON.stringify(record), { level: 9 });

  await put(
    `${ASSISTANT_QUESTION_PREFIX}${datePath}/${randomUUID()}.json.gz`,
    compressed,
    {
      access: "private",
      addRandomSuffix: false,
      contentType: "application/gzip",
      ttlDays: ASSISTANT_QUESTION_RETENTION_DAYS,
    }
  );
}
