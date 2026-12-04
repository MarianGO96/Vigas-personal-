"use client";

import { useState } from "react";

export function CopyButton({ value, label, done }: { value: string; label: string; done: string }) {
  const [ok, setOk] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setOk(true);
      setTimeout(() => setOk(false), 1600);
    } catch {
      /* clipboard refused: the address stays selectable */
    }
  };
  return (
    <button type="button" className={`copy${ok ? " ok" : ""}`} onClick={copy} aria-label={ok ? done : `${label}: ${value}`}>
      <svg className="icon" aria-hidden="true">
        <use href="#i-copy" />
      </svg>
      <span>{ok ? done : label}</span>
    </button>
  );
}
