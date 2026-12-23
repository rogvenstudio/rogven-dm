// Instagram API com login unificado (graph.facebook.com + token de usuário de sistema).
const GRAPH = "https://graph.facebook.com";

async function call(path: string, init?: RequestInit) {
  const res = await fetch(`${GRAPH}/${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${process.env.IG_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
    },
  });
  const body = await res.json();
  if (!res.ok || body.error) throw new Error(`Instagram API ${path}: ${JSON.stringify(body.error ?? body)}`);
  return body;
}

export type Button =
  | { type: "postback"; title: string; payload: string }
  | { type: "web_url"; title: string; url: string };

type Recipient = { id: string } | { comment_id: string };

export function sendButtons(recipient: Recipient, text: string, buttons: Button[]) {
  return call(`${process.env.IG_USER_ID}/messages`, {
    method: "POST",
    body: JSON.stringify({
      recipient,
      message: {
        attachment: {
          type: "template",
          payload: { template_type: "button", text, buttons },
        },
      },
    }),
  });
}

export function replyToComment(commentId: string, message: string) {
  return call(`${commentId}/replies`, { method: "POST", body: JSON.stringify({ message }) });
}

export async function followsUs(igsid: string): Promise<boolean> {
  const u = await call(`${igsid}?fields=is_user_follow_business`);
  return u.is_user_follow_business === true;
}
