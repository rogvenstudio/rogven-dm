import Link from "next/link";
import { redirect } from "next/navigation";
import { db, type Automation } from "@/lib/db";
import { deleteAutomation, isLoggedIn, logout, saveAutomation, toggleAutomation } from "./actions";

// Painel pessoal: sempre lê na hora, sem pré-render.
export const instant = false;

const EMPTY: Omit<Automation, "id" | "active"> = {
  name: "",
  keyword: "",
  media_id: null,
  opening_text: "Oi! Que bom que você comentou. Toca no botão aqui embaixo que eu te mando o material 👇",
  button_label: "Quero receber",
  follow_text: "Pra liberar o material, me segue aqui no perfil e depois toca em \"Já segui\" 😉",
  link_text: "Aqui está o seu material! Toca no botão pra abrir:",
  link_url: "",
  public_replies: "Te mandei no direct! 📩\nAcabei de te enviar, confere o direct 😉\nEnviado! Dá uma olhada no direct 🙌",
  reminder_text: "Vi que você ainda não abriu o material. Ele continua aqui pra você 👇",
  reminder_minutes: 60,
};

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  if (!(await isLoggedIn())) redirect("/admin/login");
  const { edit } = await searchParams;

  const { data: autos } = await db.from("dm_automations").select("*").order("created_at", { ascending: false });
  // shortcut: conta os leads em memória; trocar por uma view com count se passar de alguns milhares.
  const { data: leads } = await db.from("dm_leads").select("automation_id, link_sent_at, link_clicked_at");
  const stats = (id: string) => {
    const l = (leads ?? []).filter((x) => x.automation_id === id);
    return { total: l.length, link: l.filter((x) => x.link_sent_at).length, open: l.filter((x) => x.link_clicked_at).length };
  };

  const editing =
    edit === "new" ? { ...EMPTY, id: "" } : (autos as Automation[] | null)?.find((a) => a.id === edit);

  return (
    <main className="wrap">
      <header className="top">
        <h1>Automações</h1>
        <div className="row">
          <Link href="/admin?edit=new" className="btn">Nova automação</Link>
          <form action={logout}><button className="ghost">Sair</button></form>
        </div>
      </header>

      {editing && (
        <form action={saveAutomation} className="card">
          <h2>{editing.id ? "Editar automação" : "Nova automação"}</h2>
          <input type="hidden" name="id" value={editing.id} />
          <Field label="Nome (só pra você)" name="name" value={editing.name} required />
          <Field label="Palavra-chave do comentário" name="keyword" value={editing.keyword} required />
          <Field label="ID do post/reel (deixe vazio para valer em todos)" name="media_id" value={editing.media_id ?? ""} />
          <Area label="1ª mensagem no direct" name="opening_text" value={editing.opening_text} required />
          <Field label="Texto do botão (até 20 letras)" name="button_label" value={editing.button_label} maxLength={20} required />
          <Area label="Mensagem para quem ainda não segue" name="follow_text" value={editing.follow_text} required />
          <Area label="Mensagem junto do link" name="link_text" value={editing.link_text} required />
          <Field label="Link do material" name="link_url" value={editing.link_url} type="url" required />
          <Area label="Resposta pública no comentário (uma por linha, o sistema sorteia; vazio = não responde)" name="public_replies" value={editing.public_replies ?? ""} />
          <Area label="Lembrete (deixe vazio para não mandar)" name="reminder_text" value={editing.reminder_text ?? ""} />
          <Field label="Mandar lembrete depois de quantos minutos sem abrir" name="reminder_minutes" value={String(editing.reminder_minutes)} type="number" min={5} />
          <div className="row">
            <button>Salvar</button>
            <Link href="/admin" className="btn ghost">Cancelar</Link>
          </div>
        </form>
      )}

      {(autos as Automation[] | null)?.length ? (
        (autos as Automation[]).map((a) => {
          const s = stats(a.id);
          return (
            <section key={a.id} className="card">
              <div className="top">
                <div>
                  <h2>{a.name} {!a.active && <span className="tag">pausada</span>}</h2>
                  <p className="muted">Palavra-chave: <b>{a.keyword}</b> · {a.media_id ? `post ${a.media_id}` : "todos os posts"}</p>
                  <p className="muted">{s.total} pessoas · {s.link} receberam o link · {s.open} abriram</p>
                </div>
                <div className="row">
                  <Link href={`/admin?edit=${a.id}`} className="btn ghost">Editar</Link>
                  <form action={toggleAutomation}>
                    <input type="hidden" name="id" value={a.id} />
                    <input type="hidden" name="active" value={String(!a.active)} />
                    <button className="ghost">{a.active ? "Pausar" : "Ativar"}</button>
                  </form>
                  <form action={deleteAutomation}>
                    <input type="hidden" name="id" value={a.id} />
                    <button className="danger">Excluir</button>
                  </form>
                </div>
              </div>
            </section>
          );
        })
      ) : (
        !editing && <p className="muted">Nenhuma automação ainda. Clique em “Nova automação”.</p>
      )}
    </main>
  );
}

function Field({ label, ...p }: { label: string; name: string; value: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const { value, ...rest } = p;
  return <label>{label}<input defaultValue={value} {...rest} /></label>;
}

function Area({ label, value, ...p }: { label: string; name: string; value: string; required?: boolean }) {
  return <label>{label}<textarea defaultValue={value} rows={3} {...p} /></label>;
}
