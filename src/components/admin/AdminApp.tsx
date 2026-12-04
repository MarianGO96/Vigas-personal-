"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import type { UiLang } from "./schema";
import { UI, type UiKey } from "./ui-text";
import { Editor } from "./Editor";
import { checkDemoPassword, devStore, serverStore, type ContentStore } from "./store";

const DEMO_KEY = "vigas-demo-pass";

type Me = { mode: "db" | "demo" | "none"; email?: string | null; setupNeeded?: boolean; setupEnabled?: boolean; error?: string };
type Screen = "loading" | "none" | "dberror" | "login" | "setup" | "reset" | "demo-login" | "ready";

const ERRORS: Record<string, UiKey> = {
  invalid_credentials: "loginError",
  too_many_attempts: "tooMany",
  wrong_token: "wrongToken",
  setup_disabled: "setupDisabled",
  bad_email: "badEmail",
  too_short: "passwordWeak",
  weak: "passwordWeak",
  db_not_configured: "configMissing",
};

function Brand() {
  return (
    <div className="adm-brand">
      <svg aria-hidden="true">
        <use href="#shield" />
      </svg>
      <span>
        <b>VIGAS PERSONAL</b>
        <i>GmbH</i>
      </span>
    </div>
  );
}

export function AdminApp() {
  const [uiLang, setUiLangState] = useState<UiLang>("ro");
  const [screen, setScreen] = useState<Screen>("loading");
  const [me, setMe] = useState<Me | null>(null);
  const [demoPass, setDemoPass] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [token, setToken] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const ui = UI[uiLang];

  useEffect(() => {
    try {
      const saved = localStorage.getItem("vigas-admin-ui");
      if (saved === "de" || saved === "ro") setUiLangState(saved);
    } catch {
      /* storage blocked */
    }
  }, []);
  const setUiLang = (l: UiLang) => {
    setUiLangState(l);
    try {
      localStorage.setItem("vigas-admin-ui", l);
    } catch {
      /* storage blocked */
    }
  };

  const refresh = useCallback(async () => {
    const res = await fetch("/api/admin/me", { cache: "no-store" }).catch(() => null);
    const data = (res ? await res.json().catch(() => null) : null) as Me | null;
    if (!data) return setScreen("dberror");
    setMe(data);
    if (data.mode === "none") return setScreen("none");
    if (data.mode === "demo") {
      try {
        const saved = sessionStorage.getItem(DEMO_KEY);
        if (saved && (await checkDemoPassword(saved)) === "ok") {
          setDemoPass(saved);
          return setScreen("ready");
        }
      } catch {
        /* storage blocked */
      }
      return setScreen("demo-login");
    }
    if (data.error) return setScreen("dberror");
    if (data.email) return setScreen("ready");
    setScreen(data.setupNeeded ? "setup" : "login");
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Recreated only when the logged-in user changes, so unsaved edits are never reloaded away.
  const store: ContentStore | null = useMemo(() => {
    if (me?.mode === "demo") return demoPass ? devStore(demoPass) : null;
    if (me?.mode === "db" && me.email) return serverStore(me.email);
    return null;
  }, [me?.mode, me?.email, demoPass]);

  const show = (code?: string) => setMsg(code ? ui[ERRORS[code] ?? "genericError"] + (ERRORS[code] ? "" : ` ${code}`) : null);

  const post = async (url: string, body: unknown) => {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    return res.ok ? null : data.error ?? `HTTP ${res.status}`;
  };

  const login = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const err = await post("/api/admin/login", { email, password });
    setBusy(false);
    if (err) return show(err);
    setPassword("");
    await refresh();
  };

  const setup = async (e: FormEvent) => {
    e.preventDefault();
    if (password !== password2) return setMsg(ui.passwordsDiffer);
    setBusy(true);
    setMsg(null);
    const err = await post("/api/admin/setup", { token, email, password });
    setBusy(false);
    if (err) return show(err);
    setPassword("");
    setPassword2("");
    setToken("");
    await refresh();
  };

  const demoLogin = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const result = await checkDemoPassword(password);
    setBusy(false);
    if (result !== "ok") return setMsg(result === "missing" ? ui.demoNoPassword : ui.wrongPassword);
    try {
      sessionStorage.setItem(DEMO_KEY, password);
    } catch {
      /* storage blocked */
    }
    setDemoPass(password);
    setPassword("");
    setScreen("ready");
  };

  const logout = async () => {
    if (me?.mode === "demo") {
      try {
        sessionStorage.removeItem(DEMO_KEY);
      } catch {
        /* storage blocked */
      }
      setDemoPass(null);
      return setScreen("demo-login");
    }
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => null);
    await refresh();
  };

  if (screen === "ready" && store) {
    return <Editor store={store} uiLang={uiLang} setUiLang={setUiLang} onLogout={logout} />;
  }

  const go = (s: Screen) => {
    setMsg(null);
    setScreen(s);
  };

  return (
    <div className="adm-login">
      <div className="adm-card">
        <div className="adm-card-top">
          <Brand />
          <div className="adm-uilang" role="group" aria-label={ui.panelLang}>
            {(["ro", "de"] as UiLang[]).map((l) => (
              <button key={l} type="button" aria-pressed={uiLang === l} onClick={() => setUiLang(l)}>
                {l.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {screen === "loading" && <p className="adm-muted">{ui.loading}</p>}
        {screen === "none" && <p className="adm-msg err">{ui.configMissing}</p>}
        {screen === "dberror" && (
          <>
            <p className="adm-msg err">{ui.dbUnreachable}</p>
            <button className="adm-btn ghost" type="button" onClick={() => refresh()}>
              ↻
            </button>
          </>
        )}

        {screen === "login" && (
          <form onSubmit={login} className="adm-form">
            <h1>{ui.loginTitle}</h1>
            <p className="adm-muted">{ui.loginLead}</p>
            <label>
              <span>{ui.username}</span>
              <input type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} value={email} onChange={(e) => setEmail(e.target.value)} required />
            </label>
            <label>
              <span>{ui.password}</span>
              <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </label>
            {msg && <p className="adm-msg err">{msg}</p>}
            <button className="adm-btn gold" type="submit" disabled={busy}>
              {busy ? ui.loading : ui.login}
            </button>
            {me?.setupEnabled && (
              <button className="adm-link" type="button" onClick={() => go("reset")}>
                {ui.forgot}
              </button>
            )}
          </form>
        )}

        {(screen === "setup" || screen === "reset") && (
          <form onSubmit={setup} className="adm-form">
            <h1>{screen === "setup" ? ui.setupTitle : ui.resetTitle}</h1>
            <p className="adm-muted">{screen === "setup" ? ui.setupLead : ui.resetLead}</p>
            <label>
              <span>{ui.setupToken}</span>
              <input type="password" autoComplete="off" value={token} onChange={(e) => setToken(e.target.value)} required />
            </label>
            <label>
              <span>{ui.username}</span>
              <input type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} value={email} onChange={(e) => setEmail(e.target.value)} required />
            </label>
            <label>
              <span>{ui.newPassword}</span>
              <input type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={10} />
              <small className="adm-muted">{ui.passwordRules}</small>
            </label>
            <label>
              <span>{ui.confirmPassword}</span>
              <input type="password" autoComplete="new-password" value={password2} onChange={(e) => setPassword2(e.target.value)} required minLength={10} />
            </label>
            {msg && <p className="adm-msg err">{msg}</p>}
            <button className="adm-btn gold" type="submit" disabled={busy}>
              {busy ? ui.loading : screen === "setup" ? ui.createAccount : ui.savePassword}
            </button>
            {screen === "reset" && (
              <button className="adm-link" type="button" onClick={() => go("login")}>
                {ui.backToLogin}
              </button>
            )}
          </form>
        )}

        {screen === "demo-login" && (
          <form onSubmit={demoLogin} className="adm-form">
            <h1>{ui.loginTitle}</h1>
            <p className="adm-muted">{ui.demoLead}</p>
            <label>
              <span>{ui.password}</span>
              <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required autoFocus />
            </label>
            {msg && <p className="adm-msg err">{msg}</p>}
            <button className="adm-btn gold" type="submit" disabled={busy}>
              {busy ? ui.loading : ui.login}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
