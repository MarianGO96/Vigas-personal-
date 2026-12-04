import { Fragment, type ReactNode } from "react";

/** Inline **bold**; everything else is plain text (React escapes it). */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? <strong key={i}>{part.slice(2, -2)}</strong> : <Fragment key={i}>{part}</Fragment>,
  );
}

function lines(text: string): ReactNode[] {
  return text.split("\n").flatMap((line, i) => (i === 0 ? inline(line) : [<br key={`br${i}`} />, ...inline(line)]));
}

/**
 * Tiny renderer for the legal pages, which the admin edits as plain text:
 * "## Heading", "> note", blank line = new paragraph, single line break kept.
 */
export function Markdown({ source }: { source: string }) {
  const blocks = source.replace(/\r\n/g, "\n").split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return (
    <>
      {blocks.map((block, i) => {
        if (block.startsWith("## ")) return <h2 key={i}>{inline(block.slice(3))}</h2>;
        if (block.startsWith("> ")) return <p key={i} className="md-note">{lines(block.replace(/^> ?/gm, ""))}</p>;
        return <p key={i}>{lines(block)}</p>;
      })}
    </>
  );
}
