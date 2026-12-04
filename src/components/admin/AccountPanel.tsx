"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { UiLang } from "./schema";
import { UI, type UiKey } from "./ui-text";

type User = { id: number; email: string; created_at: string };
const ERR: Record<string, UiKey> = { wrong_password: "wrongPassword", too_short: "passwordWeak", weak: "passwordWeak", bad_email: "badEmail", exists: "adminExists" };

async function call(url: string, method: string, body?: unknown) {
  const res = await fetch(url, { method, headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  return res.ok ? { data, error: null } : { data, error: data.error ?? `HTTP ${res.status}` };
}

export function AccountPanel({ uiLang, notify }: { uiLang: UiLang; notify: (kind: "ok" | "err", text: string) => void }) {
  const ui = UI[uiLang];
  const errText = (code: string) => (ERR[code] ? ui[ERR[code]] : `${ui.genericError} ${code}`);
  const [users, setUsers] = useState<User[]>([]);
  const [me, setMe] = useState<number | null>(null);
  const [pw, setPw] = useState({ current: "", next: "", again: "" });
  const [add, setAdd] = useState({ email: "", password: "" });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const r = await call("/api/admin/users", "GET");
    if (!r.error) {
      const d = r.data as { me: number; users: User[] };
      setUsers(d.users);
      setMe(d.me);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const changePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (pw.next !== pw.again) return notify("err", ui.passwordsDiffer);
    setBusy(true);
    const r = await call("/api/admin/account", "PUT", { current: pw.current, next: pw.next });
    setBusy(false);
    if (r.error) return notify("err", errText(r.error));
    setPw({ current: "", next: "", again: "" });
    notify("ok", ui.passwordChanged);
  };

  const addAdmin = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const r = await call("/api/admin/users", "POST", add);
    setBusy(false);
    if (r.error) return notify("err", errText(r.error));
    setAdd({ email: "", password: "" });
    notify("ok", ui.adminAdded);
    load();
  };

  const remove = async (u: User) => {
    if (!window.confirm(ui.confirmRemove.replace("{email}", u.email))) return;
    const r = await call(`/api/admin/users?id=${u.id}`, "DELETE");
    if (r.error) return notify("err", errText(r.error));
    notify("ok", ui.adminRemoved);
    load();
  };

  const fmt = (iso: string) => new Intl.DateTimeFormat(uiLang === "ro" ? "ro-RO" : "de-DE", { dateStyle: "medium" }).format(new Date(iso));

  return (
    <>
      <form className="adm-field" onSubmit={changePassword}>
        <div className="adm-field-head">
          <label>{ui.changePassword}</label>
        </div>
        <div className="adm-grid">
          <label className="adm-setting">
            <span>{ui.currentPassword}</span>
            <input type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} required />
          </label>
          <span />
          <label className="adm-setting">
            <span>{ui.newPassword}</span>
            <input type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} required minLength={10} />
            <small>{ui.passwordRules}</small>
          </label>
          <label className="adm-setting">
            <span>{ui.confirmPassword}</span>
            <input type="password" autoComplete="new-password" value={pw.again} onChange={(e) => setPw({ ...pw, again: e.target.value })} required minLength={10} />
          </label>
        </div>
        <button className="adm-btn navy" type="submit" disabled={busy} style={{ justifySelf: "start" }}>
          {ui.changePassword}
        </button>
      </form>

      <div className="adm-field">
        <div className="adm-field-head">
          <label>{ui.admins}</label>
        </div>
        <ul className="adm-users">
          {users.map((u) => (
            <li key={u.id}>
              <span className="adm-avatar">{u.email[0]!.toUpperCase()}</span>
              <span className="adm-user-mail">
                <b>{u.email}</b>
                <small>
                  {ui.since} {fmt(u.created_at)}
                  {u.id === me ? ` · ${ui.you}` : ""}
                </small>
              </span>
              {u.id !== me && (
                <button type="button" className="adm-mini" onClick={() => remove(u)}>
                  {ui.remove}
                </button>
              )}
            </li>
          ))}
        </ul>
        <form onSubmit={addAdmin} className="adm-grid" style={{ marginTop: 8 }}>
          <label className="adm-setting">
            <span>{ui.username}</span>
            <input type="text" autoCapitalize="none" spellCheck={false} autoComplete="off" value={add.email} onChange={(e) => setAdd({ ...add, email: e.target.value })} required />
          </label>
          <label className="adm-setting">
            <span>{ui.password}</span>
            <input type="password" autoComplete="new-password" value={add.password} onChange={(e) => setAdd({ ...add, password: e.target.value })} required minLength={10} />
            <small>{ui.passwordRules}</small>
          </label>
          <button className="adm-btn navy" type="submit" disabled={busy} style={{ justifySelf: "start" }}>
            + {ui.addAdmin}
          </button>
        </form>
      </div>
    </>
  );
}
