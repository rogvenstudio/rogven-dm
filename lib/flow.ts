import { db, type Automation, type Lead } from "./db";
import { followsUs, replyToComment, sendButtons } from "./ig";
import { matchesKeyword } from "./keyword";

const CHECK = "CHECK:";
const appUrl = () => process.env.APP_URL!.replace(/\/$/, "");

export async function onComment(c: {
  commentId: string;
  text: string;
  fromId: string;
  username?: string;
  mediaId?: string;
}) {
  if (c.fromId === process.env.IG_USER_ID) return; // comentário do próprio perfil

  const { data: autos } = await db.from("dm_automations").select("*").eq("active", true);
  const auto = (autos as Automation[] | null)?.find(
    (a) => (!a.media_id || a.media_id === c.mediaId) && matchesKeyword(c.text, a.keyword),
  );
  if (!auto) return;

  // Só a primeira vez por pessoa e automação.
  const { data: lead } = await db
    .from("dm_leads")
    .upsert(
      { automation_id: auto.id, ig_user_id: c.fromId, username: c.username, comment_id: c.commentId },
      { onConflict: "automation_id,ig_user_id", ignoreDuplicates: true },
    )
    .select()
    .maybeSingle();
  if (!lead) return;

  await sendButtons({ comment_id: c.commentId }, auto.opening_text, [
    { type: "postback", title: auto.button_label, payload: CHECK + lead.id },
  ]);

  const replies = auto.public_replies?.split("\n").map((r) => r.trim()).filter(Boolean) ?? [];
  if (replies.length) {
    // Falha na resposta pública não pode impedir a DM, que já foi enviada.
    await replyToComment(c.commentId, replies[Math.floor(Math.random() * replies.length)]).catch((e) =>
      console.error("resposta pública falhou", e),
    );
  }
}

export async function onPostback(senderId: string, payload: string) {
  if (!payload.startsWith(CHECK)) return;
  const { data } = await db
    .from("dm_leads")
    .select("*, dm_automations(*)")
    .eq("id", payload.slice(CHECK.length))
    .eq("ig_user_id", senderId)
    .maybeSingle();
  if (!data) return;
  const lead = data as Lead & { dm_automations: Automation };
  const auto = lead.dm_automations;
  const now = new Date().toISOString();

  if (await followsUs(senderId)) {
    await sendLink(lead, auto, auto.link_text);
    await db.from("dm_leads").update({ status: "link_sent", link_sent_at: now, last_interaction_at: now }).eq("id", lead.id);
  } else {
    const profile = `https://www.instagram.com/${process.env.IG_USERNAME}/`;
    await sendButtons({ id: senderId }, auto.follow_text, [
      { type: "web_url", title: "Ir para o perfil", url: profile },
      { type: "postback", title: "Já segui", payload: CHECK + lead.id },
    ]);
    await db.from("dm_leads").update({ status: "asked_follow", last_interaction_at: now }).eq("id", lead.id);
  }
}

export function sendLink(lead: Lead, auto: Automation, text: string) {
  return sendButtons({ id: lead.ig_user_id }, text, [
    { type: "web_url", title: "Abrir", url: `${appUrl()}/l/${lead.id}` },
  ]);
}
