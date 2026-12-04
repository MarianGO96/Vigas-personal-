"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase-browser";
import type { UiLang } from "./schema";
import { UI } from "./ui-text";
import { Editor } from "./Editor";
import { checkDemoPassword, devStore, supabaseStore } from "./store";

const DEMO_KEY = "vigas-demo-pass";

type State = "loading" | "login" | "recovery" | "noaccess" | "ready";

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
  const supabase = getSupabase();
  const [uiLang, setUiLangState] = useState<UiLang>("ro");
  const [state, setState] = useState<State>("loading");
  const [session, setSession] = useState<Session | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<{ kind: "err" | "ok"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const ui = UI[uiLang];
  const userId = session?.user.id;
  // Recreate only when the user changes, not on token refresh, so unsaved edits are never reloaded away.
  const store = useMemo(
    () => (supabase && session ? supabaseStore(supabase, session) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [supabase, userId],
  );
  // Local demo (npm run dev without Supabase): password-protected, remembered only for this browser tab.
  const [demoPass, setDemoPass] = useState<string | null>(null);
  const demoStore = useMemo(() => (demoPass ? devStore(demoPass) : null), [demoPass]);
  useEffect(() => {
    if (supabase) return;
    try {
      const saved = sessionStorage.getItem(DEMO_KEY);
      if (saved) checkDemoPassword(saved).then((r) => (r === "ok" ? setDemoPass(saved) : sessionStorage.removeItem(DEMO_KEY)));
    } catch {
      /* storage blocked */
    }
  }, [supabase]);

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

  useEffect(() => {
    if (!supabase) return;
    const check = async (s: Session | null) => {
      setSession(s);
      if (!s) return setState("login");
      const { data } = await supabase.from("admins").select("user_id").eq("user_id", s.user.id).maybeSingle();
      setState(data ? "ready" : "noaccess");
    };
    supabase.auth.getSession().then(({ data }) => check(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === "PASSWORD_RECOVERY") {
        setSession(s);
        setState("recovery");
      } else if (event === "SIGNED_IN" || event === "SIGNED_OUT") check(s);
    });
    return () => sub.subscription.unsubscribe();
  }, [supabase]);

  if (!supabase) {
    if (process.env.NODE_ENV === "development") {
      if (demoStore) {
        const logout = () => {
          try {
            sessionStorage.removeItem(DEMO_KEY);
          } catch {
            /* storage blocked */
          }
          setPassword("");
          setDemoPass(null);
        };
        return <Editor store={demoStore} uiLang={uiLang} setUiLang={setUiLang} onLogout={logout} />;
      }
      const demoLogin = async (e: FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setMsg(null);
        const result = await checkDemoPassword(password);
        setBusy(false);
        if (result === "ok") {
          try {
            sessionStorage.setItem(DEMO_KEY, password);
          } catch {
            /* storage blocked */
          }
          setDemoPass(password);
        } else setMsg({ kind: "err", text: result === "missing" ? ui.demoNoPassword : ui.wrongPassword });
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
            <form onSubmit={demoLogin} className="adm-form">
              <h1>{ui.loginTitle}</h1>
              <p className="adm-muted">{ui.demoLead}</p>
              <label>
                <span>{ui.password}</span>
                <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required autoFocus />
              </label>
              {msg && <p className={`adm-msg ${msg.kind}`}>{msg.text}</p>}
              <button className="adm-btn gold" type="submit" disabled={busy}>
                {busy ? ui.loading : ui.login}
              </button>
            </form>
          </div>
        </div>
      );
    }
    return (
      <div className="adm-login">
        <div className="adm-card">
          <Brand />
          <p className="adm-msg err">{ui.configMissing}</p>
        </div>
      </div>
    );
  }

  const login = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) setMsg({ kind: "err", text: ui.loginError });
  };

  const forgot = async () => {
    if (!email.trim()) return setMsg({ kind: "err", text: ui.needEmail });
    await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/admin` });
    setMsg({ kind: "ok", text: ui.resetSent });
  };

  const savePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return setMsg({ kind: "err", text: ui.passwordShort });
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) return setMsg({ kind: "err", text: error.message });
    setPassword("");
    setMsg(null);
    const { data } = await supabase.auth.getSession();
    setSession(data.session);
    setState("loading");
    const { data: row } = await supabase.from("admins").select("user_id").eq("user_id", data.session?.user.id ?? "").maybeSingle();
    setState(row ? "ready" : "noaccess");
  };

  const langSwitch = (
    <div className="adm-uilang" role="group" aria-label={ui.panelLang}>
      {(["ro", "de"] as UiLang[]).map((l) => (
        <button key={l} type="button" aria-pressed={uiLang === l} onClick={() => setUiLang(l)}>
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );

  if (state === "ready" && store) {
    return <Editor store={store} uiLang={uiLang} setUiLang={setUiLang} onLogout={() => supabase.auth.signOut()} />;
  }

  return (
    <div className="adm-login">
      <div className="adm-card">
        <div className="adm-card-top">
          <Brand />
          {langSwitch}
        </div>
        {state === "loading" && <p className="adm-muted">{ui.loading}</p>}

        {state === "noaccess" && (
          <>
            <p className="adm-msg err">{ui.noAccess}</p>
            <button className="adm-btn ghost" type="button" onClick={() => supabase.auth.signOut()}>
              {ui.logout}
            </button>
          </>
        )}

        {state === "login" && (
          <form onSubmit={login} className="adm-form">
            <h1>{ui.loginTitle}</h1>
            <p className="adm-muted">{ui.loginLead}</p>
            <label>
              <span>{ui.email}</span>
              <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </label>
            <label>
              <span>{ui.password}</span>
              <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </label>
            {msg && <p className={`adm-msg ${msg.kind}`}>{msg.text}</p>}
            <button className="adm-btn gold" type="submit" disabled={busy}>
              {busy ? ui.loading : ui.login}
            </button>
            <button className="adm-link" type="button" onClick={forgot}>
              {ui.forgot}
            </button>
          </form>
        )}

        {state === "recovery" && (
          <form onSubmit={savePassword} className="adm-form">
            <h1>{ui.newPassword}</h1>
            <label>
              <span>{ui.newPassword}</span>
              <input type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
            </label>
            {msg && <p className={`adm-msg ${msg.kind}`}>{msg.text}</p>}
            <button className="adm-btn gold" type="submit" disabled={busy}>
              {ui.savePassword}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
