import { nim, NVIDIA_EMBED } from "../client";
import { db } from "@/lib/prisma";
import { MemoryType, Prisma } from "@prisma/client";

export async function embedText(text: string): Promise<number[]> {
  const res = await fetch("https://integrate.api.nvidia.com/v1/embeddings", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${process.env.NVIDIA_API_KEY!}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: NVIDIA_EMBED,
      input: text,
      input_type: "query",
      truncate: "END",
    }),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`NVIDIA embed error ${res.status}: ${err}`);
  }
  const json = await res.json() as { data: { embedding: number[] }[] };
  return json.data[0].embedding;
}

export async function storeMemory(params: {
  userId: string;
  clientId?: string;
  type: MemoryType;
  content: string;
  source?: string;
  tags?: string[];
}) {
  const embedding = await embedText(params.content);

  return db.$executeRaw`
    INSERT INTO "Memory" (id, "userId", "clientId", type, content, embedding, source, tags, "createdAt", importance)
    VALUES (
      ${Prisma.raw(`'${crypto.randomUUID()}'`)},
      ${params.userId},
      ${params.clientId ?? null},
      ${params.type}::"MemoryType",
      ${params.content},
      ${JSON.stringify(embedding)}::vector,
      ${params.source ?? null},
      ${params.tags ?? []}::text[],
      NOW(),
      5
    )
  `;
}

export async function retrieveMemories(params: {
  query: string;
  userId: string;
  clientId?: string;
  limit?: number;
}) {
  const embedding = await embedText(params.query);
  const embeddingStr = JSON.stringify(embedding);
  const limit = params.limit ?? 8;

  if (params.clientId) {
    return db.$queryRaw<{ id: string; content: string; type: string; summary: string | null; similarity: number }[]>`
      SELECT id, content, type::text, summary,
             1 - (embedding <=> ${embeddingStr}::vector) AS similarity
      FROM "Memory"
      WHERE "userId" = ${params.userId}
        AND "clientId" = ${params.clientId}
        AND embedding IS NOT NULL
      ORDER BY embedding <=> ${embeddingStr}::vector
      LIMIT ${limit}
    `;
  }

  return db.$queryRaw<{ id: string; content: string; type: string; summary: string | null; similarity: number }[]>`
    SELECT id, content, type::text, summary,
           1 - (embedding <=> ${embeddingStr}::vector) AS similarity
    FROM "Memory"
    WHERE "userId" = ${params.userId}
      AND embedding IS NOT NULL
    ORDER BY embedding <=> ${embeddingStr}::vector
    LIMIT ${limit}
  `;
}
