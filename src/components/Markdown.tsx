"use client";

import React from "react";

/**
 * A tiny markdown renderer for note bodies — headings, bold/italic, inline and
 * fenced code, lists, blockquotes, links and rules. Renders React elements
 * directly (no dangerouslySetInnerHTML), so user content can't inject HTML.
 */

const safeHref = (url: string): string | null => {
  return /^(https?:\/\/|mailto:|\/)/i.test(url.trim()) ? url.trim() : null;
};

/** Split one text line into bold/italic/code/link spans. */
function renderInline(text: string, keyBase: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  // Tokens: **bold**, *italic*, `code`, [label](url)
  const re = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    const key = `${keyBase}-${i++}`;
    if (tok.startsWith("**")) {
      out.push(
        <strong key={key} className="font-semibold">
          {tok.slice(2, -2)}
        </strong>
      );
    } else if (tok.startsWith("`")) {
      out.push(
        <code key={key} className="rounded bg-zinc-100 px-1 py-0.5 text-[0.85em] text-indigo-700 dark:bg-zinc-800 dark:text-indigo-300">
          {tok.slice(1, -1)}
        </code>
      );
    } else if (tok.startsWith("[")) {
      const mm = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(tok);
      const href = mm ? safeHref(mm[2]) : null;
      if (mm && href) {
        out.push(
          <a key={key} href={href} target="_blank" rel="noopener noreferrer" className="text-indigo-600 underline underline-offset-2 dark:text-indigo-400">
            {mm[1]}
          </a>
        );
      } else {
        out.push(tok);
      }
    } else {
      out.push(
        <em key={key} className="italic">
          {tok.slice(1, -1)}
        </em>
      );
    }
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Markdown({ text, className = "" }: { text: string; className?: string }) {
  if (!text.trim()) return null;
  const lines = text.split("\n");
  const blocks: React.ReactNode[] = [];

  let list: { ordered: boolean; items: string[] } | null = null;
  let quote: string[] | null = null;
  let fence: string[] | null = null;

  const flushList = () => {
    if (!list) return;
    const { ordered, items } = list;
    const Tag = ordered ? "ol" : "ul";
    blocks.push(
      React.createElement(
        Tag,
        {
          key: `l${blocks.length}`,
          className: `my-2 space-y-1 pl-5 text-zinc-700 dark:text-zinc-300 ${ordered ? "list-decimal" : "list-disc"}`,
        },
        items.map((item, i) => React.createElement("li", { key: i, className: "leading-relaxed" }, renderInline(item, `li${i}`)))
      )
    );
    list = null;
  };
  const flushQuote = () => {
    if (!quote) return;
    blocks.push(
      <blockquote key={`q${blocks.length}`} className="my-2 border-l-2 border-indigo-300 pl-3 text-zinc-500 italic dark:border-indigo-500/50 dark:text-zinc-400">
        {quote.map((q, i) => (
          <p key={i}>{renderInline(q, `q${i}`)}</p>
        ))}
      </blockquote>
    );
    quote = null;
  };
  const flushFence = () => {
    if (!fence) return;
    blocks.push(
      <pre key={`p${blocks.length}`} className="my-2 overflow-x-auto rounded-lg bg-zinc-100 p-3 text-xs leading-relaxed text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
        <code>{fence.join("\n")}</code>
      </pre>
    );
    fence = null;
  };
  const flushAll = () => {
    flushList();
    flushQuote();
    flushFence();
  };

  for (const line of lines) {
    if (fence) {
      if (line.trim().endsWith("```")) flushFence();
      else fence.push(line);
      continue;
    }
    if (line.trim().startsWith("```")) {
      flushAll();
      fence = []; // the opening fence's language token is ignored
      continue;
    }
    const t = line.trim();
    if (!t) {
      flushAll();
      continue;
    }
    if (t.startsWith("#")) {
      flushAll();
      const level = Math.min(3, (t.match(/^#+/) ?? ["#"])[0].length);
      const content = t.replace(/^#+\s*/, "");
      const H = (["h3", "h4", "h5"] as const)[level - 1];
      blocks.push(
        React.createElement(
          H,
          { key: `h${blocks.length}`, className: "mt-3 mb-1 text-sm font-semibold text-zinc-900 first:mt-0 dark:text-zinc-100" },
          renderInline(content, `h${blocks.length}`)
        )
      );
      continue;
    }
    if (/^(-{3,}|\*{3,})$/.test(t)) {
      flushAll();
      blocks.push(<hr key={`r${blocks.length}`} className="my-3 border-zinc-200 dark:border-zinc-700" />);
      continue;
    }
    const ulm = /^[-*+]\s+(.*)$/.exec(t);
    const olm = /^\d+[.)]\s+(.*)$/.exec(t);
    if (ulm || olm) {
      if (quote) flushQuote();
      const item = (ulm ?? olm)![1];
      if (!list || list.ordered !== !!olm) {
        flushList();
        list = { ordered: !!olm, items: [item] };
      } else {
        list.items.push(item);
      }
      continue;
    }
    if (t.startsWith(">")) {
      flushList();
      const content = t.replace(/^>\s?/, "");
      if (!quote) quote = [content];
      else quote.push(content);
      continue;
    }
    flushAll();
    blocks.push(
      <p key={`p${blocks.length}`} className="my-1.5 leading-relaxed">
        {renderInline(t, `p${blocks.length}`)}
      </p>
    );
  }
  flushAll();

  return <div className={`text-sm text-zinc-700 dark:text-zinc-300 ${className}`}>{blocks}</div>;
}
