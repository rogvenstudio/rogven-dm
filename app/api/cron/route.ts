import { db, type Automation, type Lead } from "@/lib/db";
import { sendLink } from "@/lib/flow";

// Lembrete para quem recebeu o link e não abriu. Chamado de tempos em tempos (etapa 4).
export async function GET(req: Request) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response("forbidden", { status: 403 });
  }
  const now = Date.now();
  // A Meta só deixa mandar mensagem até 24 h depois da última ação da pessoa.
  const windowStart = new Date(now - 23.5 * 3600_000).toISOString();

  const { data } = await db
    .from("dm_leads")
    .select("*, dm_automations(*)")
    .not("link_sent_at", "is", null)
    .is("link_clicked_at", null)
    .is("reminder_sent_at", null)
    .gt("last_interaction_at", windowStart)
    .limit(50);

  let sent = 0;
  for (const row of (data ?? []) as (Lead & { dm_automations: Automation })[]) {
    const a = row.dm_automations;
    if (!a.active || !a.reminder_text) continue;
    if (now - Date.parse(row.link_sent_at!) < a.reminder_minutes * 60_000) continue;
    try {
      await sendLink(row, a, a.reminder_text);
      await db.from("dm_leads").update({ reminder_sent_at: new Date().toISOString() }).eq("id", row.id);
      sent++;
    } catch (e) {
      console.error(e);
    }
  }
  return Response.json({ sent });
}
