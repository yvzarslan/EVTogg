import { del, list } from "@vercel/blob";
import {
  ASSISTANT_QUESTION_PREFIX,
  ASSISTANT_QUESTION_RETENTION_MS,
  hasValidBearerToken,
} from "@/lib/assistantQuestionSamples";

export const runtime = "nodejs";

export async function GET(request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    return Response.json(
      { error: "Temizlik görevi henüz yapılandırılmadı." },
      { status: 503 }
    );
  }
  if (!hasValidBearerToken(request, cronSecret)) {
    return Response.json({ error: "Yetkisiz erişim." }, { status: 401 });
  }

  const cutoff = Date.now() - ASSISTANT_QUESTION_RETENTION_MS;
  const expiredPathnames = [];
  let cursor;
  let hasMore = true;

  while (hasMore) {
    const page = await list({
      prefix: ASSISTANT_QUESTION_PREFIX,
      limit: 1000,
      cursor,
    });
    expiredPathnames.push(
      ...page.blobs
        .filter((blob) => blob.uploadedAt.getTime() < cutoff)
        .map((blob) => blob.pathname)
    );
    hasMore = page.hasMore;
    cursor = page.cursor;
  }

  for (let index = 0; index < expiredPathnames.length; index += 500) {
    await del(expiredPathnames.slice(index, index + 500));
  }

  return Response.json({ deleted: expiredPathnames.length });
}
