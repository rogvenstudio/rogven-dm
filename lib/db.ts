import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Criado na primeira chamada, não no build (no build as chaves não existem).
let client: SupabaseClient | undefined;
export const db = new Proxy({} as SupabaseClient, {
  get: (_t, k) => {
    client ??= createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { persistSession: false },
    });
    return Reflect.get(client, k, client);
  },
});

export type Automation = {
  id: string;
  name: string;
  keyword: string;
  media_id: string | null;
  opening_text: string;
  button_label: string;
  follow_text: string;
  link_text: string;
  link_url: string;
  public_replies: string | null;
  reminder_text: string | null;
  reminder_minutes: number;
  active: boolean;
};

export type Lead = {
  id: string;
  automation_id: string;
  ig_user_id: string;
  status: string;
  last_interaction_at: string;
  link_sent_at: string | null;
  link_clicked_at: string | null;
  reminder_sent_at: string | null;
};
