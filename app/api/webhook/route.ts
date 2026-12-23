import { createHmac, timingSafeEqual } from "node:crypto";
import { onComment, onPostback } from "@/lib/flow";

// Verificação do webhook pela Meta.
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  if (q.get("hub.mode") === "subscribe" && q.get("hub.verify_token") === process.env.WEBHOOK_VERIFY_TOKEN) {
    return new Response(q.get("hub.challenge"));
  }
  return new Response("forbidden", { status: 403 });
}

function validSignature(raw: string, header: string | null) {
  if (!header?.startsWith("sha256=")) return false;
  const expected = createHmac("sha256", process.env.META_APP_SECRET!).update(raw).digest("hex");
  const a = Buffer.from(header.slice(7));
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  const raw = await req.text();
  if (!validSignature(raw, req.headers.get("x-hub-signature-256"))) {
    return new Response("bad signature", { status: 401 });
  }
  const body = JSON.parse(raw);

  for (const entry of body.entry ?? []) {
    for (const ch of entry.changes ?? []) {
      if (ch.field !== "comments") continue;
      const v = ch.value;
      await run(() =>
        onComment({ commentId: v.id, text: v.text ?? "", fromId: v.from?.id, username: v.from?.username, mediaId: v.media?.id }),
      );
    }
    for (const m of entry.messaging ?? []) {
      if (m.postback?.payload) await run(() => onPostback(m.sender.id, m.postback.payload));
    }
  }
  // Sempre 200: senão a Meta reenvia e pode desativar o webhook.
  return new Response("ok");
}

async function run(fn: () => Promise<unknown>) {
  try {
    await fn();
  } catch (e) {
    console.error(e);
  }
}
