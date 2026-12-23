import { db } from "@/lib/db";

// Link rastreado: marca que a pessoa abriu e manda para o material.
export async function GET(_req: Request, ctx: RouteContext<"/l/[id]">) {
  const { id } = await ctx.params;
  const { data } = await db.from("dm_leads").select("link_clicked_at, dm_automations(link_url)").eq("id", id).maybeSingle();
  const url = (data?.dm_automations as unknown as { link_url: string } | null)?.link_url;
  if (!url) return new Response("Link não encontrado", { status: 404 });
  if (!data!.link_clicked_at) {
    await db.from("dm_leads").update({ link_clicked_at: new Date().toISOString() }).eq("id", id);
  }
  return Response.redirect(url, 302);
}
