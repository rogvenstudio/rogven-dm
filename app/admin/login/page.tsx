"use client";

import { useActionState } from "react";
import { login } from "../actions";

export default function LoginPage() {
  const [error, action, pending] = useActionState(login, null);
  return (
    <main className="wrap narrow">
      <h1>Painel</h1>
      <form action={action} className="card">
        <label>
          Senha
          <input type="password" name="password" required autoFocus />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button disabled={pending}>Entrar</button>
      </form>
    </main>
  );
}
