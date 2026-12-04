import type { Settings, T } from "@/lib/content";
import type { Locale } from "@/lib/i18n";
import { Icon, Logo, initials } from "./ui";
import { CopyButton } from "./CopyButton";

type P = { t: T; s: Settings; locale: Locale };

export function TopBar({ s, locale }: Omit<P, "t">) {
  return (
    <div className="top">
      <div className="wrap">
        <Logo href={`/${locale}`} companyName={s.companyName} />
        <div className="top-info">
          <span className="ti">
            <Icon name="i-pin" />
            <span>
              {s.street}
              <br />
              {s.city}
            </span>
          </span>
          <a className="ti" href={`tel:${s.phoneHref}`}>
            <Icon name="i-phone" />
            <b>{s.phoneDisplay}</b>
          </a>
          <span className="ti">
            <Icon name="i-mail" />
            <b>{s.email}</b>
          </span>
        </div>
      </div>
    </div>
  );
}

/** Second title line: text between *stars* is gold; without stars the last word is. */
function goldLine(line: string) {
  if (!line.includes("*")) {
    const cut = line.lastIndexOf(" ");
    return cut < 0 ? <em>{line}</em> : (
      <>
        {line.slice(0, cut + 1)}
        <em>{line.slice(cut + 1)}</em>
      </>
    );
  }
  return line.split(/(\*[^*]+\*)/g).map((part, i) => (part.startsWith("*") && part.endsWith("*") ? <em key={i}>{part.slice(1, -1)}</em> : part));
}

export function Hero({ t, s }: P) {
  return (
    <section className="hero" id="top">
      <div className="hero-img">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={s.heroImage} width={1672} height={941} alt={t("hero.alt")} fetchPriority="high" />
      </div>
      <div className="wrap">
        <div className="hero-in">
          <p className="eyebrow">{t("hero.eyebrow")}</p>
          <h1>
            {t("hero.l1")}
            <br />
            {goldLine(t("hero.l2"))}
          </h1>
          <p className="lead">{t("hero.lead")}</p>
          <div className="cta-row">
            <a className="btn btn-gold" href="#kontakt" data-tab="comp">
              <Icon name="i-users" />
              <span>{t("hero.ctaComp")}</span>
              <Icon name="i-arrow" />
            </a>
            <a className="btn btn-line" href="#kontakt" data-tab="cand">
              <Icon name="i-brief" />
              <span>{t("aca.cta")}</span>
              <Icon name="i-arrow" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Features({ t }: P) {
  const icons = ["i-users", "i-shieldc", "i-bolt", "i-hands"];
  return (
    <div className="feat-band">
      <div className="wrap">
        <div className="feats">
          {icons.map((ic, i) => (
            <div className="feat" key={ic}>
              <span className="fi">
                <Icon name={ic} />
              </span>
              <div>
                <h3>{t(`f${i + 1}.t`)}</h3>
                <p>{t(`f${i + 1}.d`)}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function BuildingArt() {
  const wins: JSX.Element[] = [];
  for (let r = 0; r < 12; r++)
    for (let c = 0; c < 4; c++)
      wins.push(<rect key={`a${r}${c}`} className="win" x={80 + c * 24} y={92 + r * 19} width={14} height={10} style={{ animationDelay: `${((r * 7 + c * 13) % 23) * 0.35}s` }} />);
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 2; c++)
      wins.push(<rect key={`b${r}${c}`} className="win" x={160 + c * 26} y={166 + r * 19} width={16} height={10} style={{ animationDelay: `${((r * 5 + c * 11) % 19) * 0.4}s` }} />);
  return (
    <svg viewBox="0 0 220 340" preserveAspectRatio="xMidYMax slice">
      <rect x="70" y="70" width="110" height="270" fill="#1A3360" />
      <rect x="70" y="70" width="110" height="10" fill="#D4A443" />
      <rect x="150" y="150" width="70" height="190" fill="#15305A" />
      <g>{wins}</g>
      <rect x="0" y="322" width="220" height="18" fill="#0B1F3A" />
      <circle cx="60" cy="318" r="14" fill="#1F5A45" />
      <circle cx="82" cy="322" r="11" fill="#2A6B52" />
      <circle cx="200" cy="320" r="12" fill="#1F5A45" />
    </svg>
  );
}

function PeopleArt() {
  return (
    <svg viewBox="0 0 220 340" preserveAspectRatio="xMidYMax slice">
      <g opacity=".9">
        <rect x="128" y="40" width="4" height="150" fill="#B5C0D3" />
        <rect x="132" y="42" width="66" height="14" fill="#111" />
        <rect x="132" y="56" width="66" height="14" fill="#C8102E" />
        <rect x="132" y="70" width="66" height="14" fill="#FFCE00" />
      </g>
      <g transform="translate(40 190)">
        <circle cx="40" cy="38" r="22" fill="#DCE3EE" />
        <path d="M0 150c0-40 18-70 40-70s40 30 40 70Z" fill="#2B4A7A" />
        <circle cx="112" cy="26" r="26" fill="#FFFFFF" />
        <path d="M84 12a28 24 0 0 1 56 0h6v8H78v-8Z" fill="#F1CB76" />
        <path d="M62 150c0-48 22-82 50-82s50 34 50 82Z" fill="#D4A443" />
        <path d="M98 70h28l-6 80h-16Z" fill="#E7EB5A" opacity=".8" />
      </g>
    </svg>
  );
}

export function Audience({ t }: P) {
  const card = (k: "aco" | "aca", icon: string, tab: "comp" | "cand", cta: string, art: JSX.Element, id?: string) => (
    <article className="aud-card rv" id={id}>
      <div className="aud-txt">
        <span className="ai">
          <Icon name={icon} />
        </span>
        <h3>{t(`${k}.t`)}</h3>
        <p>{t(`${k}.d`)}</p>
        <ul>
          {[1, 2, 3].map((i) => (
            <li key={i}>
              <Icon name="i-check" />
              <span>{t(`${k}.l${i}`)}</span>
            </li>
          ))}
        </ul>
        <a className="btn btn-navy btn-sm" href="#kontakt" data-tab={tab}>
          <span>{cta}</span>
          <Icon name="i-arrow" />
        </a>
      </div>
      <div className="aud-art" aria-hidden="true">
        {art}
      </div>
    </article>
  );
  return (
    <section className="sec wrap" id="unternehmen">
      <div className="aud">
        {card("aco", "i-bldg", "comp", t("hero.ctaComp"), <BuildingArt />)}
        {card("aca", "i-users", "cand", t("aca.cta"), <PeopleArt />, "bewerber")}
      </div>
    </section>
  );
}

export function Advantages({ t }: P) {
  return (
    <section className="sec wrap" id="vorteile" style={{ paddingTop: 0 }}>
      <div className="sec-head center rv">
        <p className="eyebrow">{t("vt.eyebrow")}</p>
        <h2>{t("vt.title")}</h2>
        <p>{t("vt.lead")}</p>
      </div>
      <div className="vt">
        <article className="vt-card vt-co rv">
          <header>
            <span className="vt-ic">
              <Icon name="i-bldg" />
            </span>
            <div>
              <small>{t("aco.t")}</small>
              <h3>{t("vt.co.t")}</h3>
            </div>
          </header>
          <ul className="vt-list">
            {t.list("vt.co.list").map((x, i) => (
              <li key={i}>{x}</li>
            ))}
          </ul>
          <a className="btn btn-navy btn-sm" href="#kontakt" data-tab="comp">
            <span>{t("hero.ctaComp")}</span>
            <Icon name="i-arrow" />
          </a>
        </article>
        <article className="vt-card vt-ca rv">
          <header>
            <span className="vt-ic">
              <Icon name="i-users" />
            </span>
            <div>
              <small>{t("aca.t")}</small>
              <h3>{t("vt.ca.t")}</h3>
            </div>
          </header>
          <ul className="vt-list">
            {t.list("vt.ca.list").map((x, i) => (
              <li key={i}>{x}</li>
            ))}
          </ul>
          <a className="btn btn-gold btn-sm" href="#kontakt" data-tab="cand">
            <span>{t("aca.cta")}</span>
            <Icon name="i-arrow" />
          </a>
        </article>
      </div>
    </section>
  );
}

export function Services({ t }: P) {
  const item = (k: "s1" | "s2", icon: string) => (
    <article className="svc-item">
      <div className="svc-top">
        <span className="svc-ic">
          <Icon name={icon} />
        </span>
        <h3>
          <span>{t(`${k}.t`)}</span>
          <small>{t(`${k}.sub`)}</small>
        </h3>
      </div>
      <p>{t(`${k}.d`)}</p>
      <ul>
        {[1, 2, 3, 4].map((i) => (
          <li key={i}>
            <Icon name="i-check" />
            <span>{t(`${k}.l${i}`)}</span>
          </li>
        ))}
      </ul>
      <div className="emp">
        <Icon name="i-badge" />
        <span>{t(`${k}.emp`)}</span>
      </div>
    </article>
  );
  return (
    <section className="sec wrap" id="leistungen" style={{ paddingTop: 0 }}>
      <div className="sec-head center rv">
        <p className="eyebrow">{t("svc.eyebrow")}</p>
        <h2>{t("svc.title")}</h2>
      </div>
      <div className="svc rv">
        {item("s1", "i-swap")}
        {item("s2", "i-search")}
      </div>
    </section>
  );
}

export function Process({ t }: P) {
  return (
    <section className="sec wrap" id="ablauf">
      <div className="sec-head rv">
        <p className="eyebrow">{t("proc.eyebrow")}</p>
        <h2>{t("proc.title")}</h2>
      </div>
      <div className="steps-box rv">
        <div className="steps-rail" aria-hidden="true">
          <div className="steps-fill" />
        </div>
        <ol className="steps">
          {[1, 2, 3, 4].map((i) => (
            <li className="step" key={i}>
              <span className="step-n">{i}</span>
              <span className="step-m">{t(`p${i}.m`)}</span>
              <h3>{t(`p${i}.t`)}</h3>
              <p>{t(`p${i}.d`)}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function About({ t, s }: P) {
  return (
    <section className="sec wrap" id="ueber-uns" style={{ paddingTop: 0 }}>
      <div className="about">
        <div className="txt rv">
          <p className="eyebrow">{t("ab.eyebrow")}</p>
          <div className="sec-head" style={{ margin: 0 }}>
            <h2>{t("ab.title")}</h2>
          </div>
          <p>{t("ab.p1")}</p>
          <p>{t("ab.p2")}</p>
          <div className="values">
            {[1, 2, 3, 4].map((i) => (
              <span key={i}>{t(`v${i}`)}</span>
            ))}
          </div>
        </div>
        <aside className="gf rv">
          <div className="gf-who">
            <span className="gf-av">{initials(s.managingDirector)}</span>
            <div>
              <b>{s.managingDirector}</b>
              <span>{t("gf.role")}</span>
            </div>
          </div>
          <dl>
            <dt>{t("gf.co")}</dt>
            <dd>{s.companyName}</dd>
            <dt>{t("gf.seat")}</dt>
            <dd>
              {s.street}, {s.city}
            </dd>
            <dt>{t("gf.field")}</dt>
            <dd>{t("gf.fieldv")}</dd>
            <dt>{t("gf.phone")}</dt>
            <dd>{s.phoneDisplay}</dd>
          </dl>
        </aside>
      </div>
    </section>
  );
}

export function Faq({ t, s }: P) {
  return (
    <section className="sec wrap" id="faq" style={{ paddingTop: 0 }}>
      <div className="faq-grid">
        <div className="faq-side">
          <div className="sec-head rv" style={{ margin: 0 }}>
            <p className="eyebrow">FAQ</p>
            <h2>{t("faq.title")}</h2>
            <p>{t("faq.lead")}</p>
          </div>
          <figure className="faq-photo rv">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.faqImage} width={1200} height={800} alt={t("faq.alt")} loading="lazy" />
          </figure>
        </div>
        <div className="faq rv">
          {t.faq("faq.items").map((item, i) => (
            <details key={i} open={i === 0}>
              <summary>
                <span>{item.q}</span>
                <span className="pm" aria-hidden="true" />
              </summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ContactSide({ t, s }: P) {
  return (
    <aside className="side">
      <p className="eyebrow">{t("ct.eyebrow")}</p>
      <h2>{t("ct.title")}</h2>
      <p>{t("ct.lead")}</p>
      <div className="info">
        <div className="info-row">
          <span className="ico">
            <Icon name="i-phone" />
          </span>
          <div>
            <small>{t("side.phone")}</small>
            <a href={`tel:${s.phoneHref}`}>{s.phoneDisplay}</a>
          </div>
          <CopyButton value={s.phoneHref} label={t("copy")} done={t("copied")} />
        </div>
        <div className="info-row">
          <span className="ico">
            <Icon name="i-mail" />
          </span>
          <div>
            <small>{t("side.mail")}</small>
            <a href={`mailto:${s.email}`}>{s.email}</a>
          </div>
          <CopyButton value={s.email} label={t("copy")} done={t("copied")} />
        </div>
        <div className="info-row">
          <span className="ico">
            <Icon name="i-pin" />
          </span>
          <div>
            <small>{t("side.addr")}</small>
            <span>
              {s.street}, {s.city}
            </span>
          </div>
        </div>
        <div className="info-row">
          <span className="ico">
            <Icon name="i-clock" />
          </span>
          <div>
            <small>{t("side.hours")}</small>
            <span>{t("side.hoursv")}</span>
          </div>
        </div>
      </div>
    </aside>
  );
}

export function Footer({ t, s, locale }: P) {
  const links: [string, string][] = [
    ["top", "nav.home"],
    ["unternehmen", "nav.comp"],
    ["bewerber", "nav.cand"],
    ["leistungen", "nav.svc"],
    ["ueber-uns", "nav.about"],
    ["kontakt", "nav.contact"],
  ];
  return (
    <footer className="foot" id="footer">
      <div className="wrap">
        <div className="foot-grid">
          <div className="foot-brand">
            <Logo href={`/${locale}`} companyName={s.companyName} />
            <p>{t("foot.tag")}</p>
          </div>
          <div>
            <h4>{t("foot.quick")}</h4>
            <ul>
              {links.map(([id, key]) => (
                <li key={id}>
                  <a href={`/${locale}#${id}`}>{t(key)}</a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4>{t("foot.co")}</h4>
            <ul>
              <li>{s.companyName}</li>
              <li>{s.street}</li>
              <li>{s.city}</li>
              <li>{t("foot.country")}</li>
              <li style={{ marginTop: 6 }}>
                {t("gf.role")}: {s.managingDirector}
              </li>
              <li style={{ color: "var(--on-navy-muted)", fontSize: 13 }}>{t("foot.reg")}</li>
            </ul>
          </div>
          <div>
            <h4>{t("nav.contact")}</h4>
            <ul>
              <li className="ci">
                <Icon name="i-phone" />
                <a href={`tel:${s.phoneHref}`}>{s.phoneDisplay}</a>
              </li>
              <li className="ci">
                <Icon name="i-mail" />
                <a href={`mailto:${s.email}`}>{s.email}</a>
              </li>
              <li className="ci">
                <Icon name="i-clock" />
                <span>{t("side.hoursv")}</span>
              </li>
            </ul>
          </div>
        </div>
        <div className="bigword" aria-hidden="true">
          VIGAS
        </div>
        <div className="foot-bottom">
          <span>
            © {new Date().getFullYear()} {s.companyName}. {t("foot.rights")}
          </span>
          <nav>
            <a href={`/${locale}/impressum`}>{t("foot.imp")}</a>
            <a href={`/${locale}/datenschutz`}>{t("foot.priv")}</a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
