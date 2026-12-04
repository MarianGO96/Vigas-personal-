import { SPRITE } from "./sprite";

export function Sprite() {
  return <div aria-hidden="true" dangerouslySetInnerHTML={{ __html: SPRITE }} />;
}

export function Icon({ name, className = "icon" }: { name: string; className?: string }) {
  return (
    <svg className={className} aria-hidden="true">
      <use href={`#${name}`} />
    </svg>
  );
}

export function Logo({ href, companyName }: { href: string; companyName: string }) {
  return (
    <a className="logo" href={href} aria-label={companyName}>
      <svg aria-hidden="true">
        <use href="#shield" />
      </svg>
      <span className="wm">
        <b>VIGAS PERSONAL</b>
        <i>GmbH</i>
        <small>Personal Services · Langfristig · Zuverlässig</small>
      </span>
    </a>
  );
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0]!.toUpperCase())
    .slice(0, 2)
    .join("");
}
