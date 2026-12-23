"use server";

import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";

const COOKIE = "admin";
const sessionValue = () =>
  createHash("sha256").update(`painel:${process.env.ADMIN_PASSWORD}`).digest("hex");

export async function isLoggedIn() {
  const v = (await cookies()).get(COOKIE)?.value ?? "";
  const a = Buffer.from(v);
  const b = Buffer.from(sessionValue());
  return a.length === b.length && timingSafeEqual(a, b);
}

async function requireLogin() {
  if (!(await isLoggedIn())) redirect("/admin/login");
}

export async function login(_prev: string | null, form: FormData) {
  const pw = String(form.get("password") ?? "");
  const expected = process.env.ADMIN_PASSWORD ?? "";
  if (!expected || pw.length !== expected.length || !timingSafeEqual(Buffer.from(pw), Buffer.from(expected))) {
    return "Senha incorreta.";
  }
  (await cookies()).set(COOKIE, sessionValue(), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 30,
  });
  redirect("/admin");
}

export async function logout() {
  (await cookies()).delete(COOKIE);
  redirect("/admin/login");
}

const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function saveAutomation(form: FormData) {
  await requireLogin();
  const id = text(form, "id");
  const row = {
    name: text(form, "name"),
    keyword: text(form, "keyword"),
    media_id: text(form, "media_id") || null,
    opening_text: text(form, "opening_text"),
    button_label: text(form, "button_label").slice(0, 20) || "Quero receber",
    follow_text: text(form, "follow_text"),
    link_text: text(form, "link_text"),
    link_url: text(form, "link_url"),
    public_replies: text(form, "public_replies") || null,
    reminder_text: text(form, "reminder_text") || null,
    reminder_minutes: Math.max(5, Number(text(form, "reminder_minutes")) || 60),
  };
  if (!row.name || !row.keyword || !row.opening_text || !row.follow_text || !row.link_text) {
    throw new Error("Preencha todos os campos obrigatórios.");
  }
  if (!/^https?:\/\//.test(row.link_url)) throw new Error("O link precisa começar com https://");
  const { error } = id
    ? await db.from("dm_automations").update(row).eq("id", id)
    : await db.from("dm_automations").insert(row);
  if (error) throw new Error(error.message);
  revalidatePath("/admin");
  redirect("/admin");
}

export async function toggleAutomation(form: FormData) {
  await requireLogin();
  await db.from("dm_automations").update({ active: form.get("active") === "true" }).eq("id", text(form, "id"));
  revalidatePath("/admin");
}

export async function deleteAutomation(form: FormData) {
  await requireLogin();
  await db.from("dm_automations").delete().eq("id", text(form, "id"));
  revalidatePath("/admin");
}
