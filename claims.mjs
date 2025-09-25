// netlify/functions/claims.mjs
import { getStore } from "@netlify/blobs";

const store = getStore({ name: "claims", consistency: "strong" });

export default async (req, context) => {
  if (req.method === "GET") {
    const { blobs } = await store.list({ prefix: "gift:" });
    const out = {};
    for (const b of blobs) {
      out[b.key] = await store.get(b.key, { type: "json", consistency: "strong" });
    }
    return json(out);
  }

  if (req.method === "POST") {
    const body = await req.json().catch(() => ({}));
    const id = Number(body?.id);
    if (!Number.isFinite(id)) return json({ error: "Invalid id" }, 400);

    const claimed = !!body?.claimed;
    const claimed_by = claimed ? String(body?.claimed_by || "").slice(0, 80) : null;

    const data = {
      claimed,
      claimed_by,
      claimed_at: claimed ? new Date().toISOString() : null,
    };

    await store.setJSON(`gift:${id}`, data);
    return json({ ok: true });
  }

  return json({ error: "Method Not Allowed" }, 405);
};

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json" },
  });
}
