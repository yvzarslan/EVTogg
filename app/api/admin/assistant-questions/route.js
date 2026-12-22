import { get, list } from "@vercel/blob";
import { gunzipSync } from "node:zlib";
import {
  ASSISTANT_QUESTION_PREFIX,
  ASSISTANT_QUESTION_RETENTION_MS,
  hasValidBearerToken,
} from "@/lib/assistantQuestionSamples";

export const runtime = "nodejs";

export async function GET(request) {
  const adminToken = process.env.ASSISTANT_LOGS_ADMIN_TOKEN;
  if (!adminToken) {
    return Response.json(
      { error: "Soru kayıtlarına erişim henüz yapılandırılmadı." },
      { status: 503 }
    );
  }
  if (!hasValidBearerToken(request, adminToken)) {
    return Response.json({ error: "Yetkisiz erişim." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const requestedLimit = Number(searchParams.get("limit") || 100);
  if (!Number.isInteger(requestedLimit) || requestedLimit < 1 || requestedLimit > 100) {
    return Response.json(
      { error: "limit değeri 1 ile 100 arasında bir tam sayı olmalı." },
      { status: 400 }
    );
  }

  const cursor = searchParams.get("cursor") || undefined;
  const page = await list({
    prefix: ASSISTANT_QUESTION_PREFIX,
    limit: requestedLimit,
    cursor,
  });
  const cutoff = Date.now() - ASSISTANT_QUESTION_RETENTION_MS;
  const recentBlobs = page.blobs.filter(
    (blob) => blob.uploadedAt.getTime() >= cutoff
  );
  const questions = await Promise.all(
    recentBlobs.map(async (blob) => {
      const result = await get(blob.pathname, { access: "private" });
      if (!result || result.statusCode !== 200 || !result.stream) {
        throw new Error(`Could not read assistant question sample: ${blob.pathname}`);
      }

      const compressed = Buffer.from(await new Response(result.stream).arrayBuffer());
      return JSON.parse(gunzipSync(compressed).toString("utf8"));
    })
  );

  return Response.json(
    {
      questions,
      nextCursor: page.hasMore ? page.cursor : null,
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
