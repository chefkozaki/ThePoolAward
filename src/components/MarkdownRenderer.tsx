import React from "react";
import { cn } from "@/lib/utils";

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

function isSafeUrl(url: string): boolean {
  return (
    url.startsWith("https://") ||
    url.startsWith("http://") ||
    url.startsWith("/")
  );
}

function renderInline(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const pattern =
    /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }

    const raw = match[0];
    if (raw.startsWith("**") && raw.endsWith("**")) {
      tokens.push(
        <strong key={key++} className="font-semibold text-[#f8fafc]">
          {raw.slice(2, -2)}
        </strong>
      );
    } else if (raw.startsWith("*") && raw.endsWith("*")) {
      tokens.push(
        <em key={key++} className="italic text-[#f8fafc]/90">
          {raw.slice(1, -1)}
        </em>
      );
    } else if (raw.startsWith("`") && raw.endsWith("`")) {
      tokens.push(
        <code
          key={key++}
          className="rounded-[3px] bg-[#182028] px-1 py-0.5 text-[11px] text-[#38bdf8]"
        >
          {raw.slice(1, -1)}
        </code>
      );
    } else if (raw.startsWith("[")) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(raw);
      if (linkMatch && isSafeUrl(linkMatch[2].trim())) {
        const href = linkMatch[2].trim();
        const isExternal = href.startsWith("http");
        tokens.push(
          <a
            key={key++}
            href={href}
            target={isExternal ? "_blank" : undefined}
            rel={isExternal ? "noopener noreferrer" : undefined}
            className="text-[#38bdf8] underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9]"
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        tokens.push(raw);
      }
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }

  return tokens;
}

export function MarkdownRenderer({
  content,
  className,
}: MarkdownRendererProps) {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const line = lines[i].trim();

    if (!line) {
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,})$/.test(line)) {
      blocks.push(
        <hr key={blockKey++} className="my-3 border-white/[0.09]" />
      );
      i++;
      continue;
    }

    // Headings (# to ####)
    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(line);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2];
      const headingClass =
        level === 1
          ? "text-base font-bold text-[#f8fafc]"
          : level === 2
            ? "text-sm font-bold text-[#f8fafc]"
            : "text-xs font-semibold text-[#f8fafc]";

      if (level === 1) {
        blocks.push(
          <h3 key={blockKey++} className={headingClass}>
            {renderInline(text)}
          </h3>
        );
      } else if (level === 2) {
        blocks.push(
          <h4 key={blockKey++} className={headingClass}>
            {renderInline(text)}
          </h4>
        );
      } else {
        blocks.push(
          <h5 key={blockKey++} className={headingClass}>
            {renderInline(text)}
          </h5>
        );
      }
      i++;
      continue;
    }

    // Blockquote
    if (line.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      blocks.push(
        <blockquote
          key={blockKey++}
          className="border-l-2 border-[#38bdf8]/50 pl-3 text-xs leading-relaxed text-[#a1adb8]"
        >
          {renderInline(quoteLines.join(" "))}
        </blockquote>
      );
      continue;
    }

    // Ordered list (1. ...)
    if (/^\d+\.\s+/.test(line)) {
      const items: { num: string; text: string }[] = [];
      while (i < lines.length) {
        const current = lines[i].trim();
        const itemMatch = /^(\d+)\.\s+(.+)$/.exec(current);
        if (!itemMatch) break;
        items.push({ num: itemMatch[1], text: itemMatch[2] });
        i++;
      }
      blocks.push(
        <ol key={blockKey++} className="space-y-2">
          {items.map((item, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2 text-xs leading-relaxed text-[#a1adb8]"
            >
              <span className="mt-0.5 shrink-0 font-semibold tabular-nums text-[#38bdf8]">
                {item.num}.
              </span>
              <span>{renderInline(item.text)}</span>
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Unordered list (- ... or * ...)
    if (/^[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length) {
        const current = lines[i].trim();
        const itemMatch = /^[-*]\s+(.+)$/.exec(current);
        if (!itemMatch) break;
        items.push(itemMatch[1]);
        i++;
      }
      blocks.push(
        <ul key={blockKey++} className="space-y-1.5">
          {items.map((item, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2 text-xs leading-relaxed text-[#a1adb8]"
            >
              <span
                aria-hidden="true"
                className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#38bdf8]"
              />
              <span>{renderInline(item)}</span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Paragraph (collect contiguous plain lines)
    const paraLines: string[] = [];
    while (i < lines.length) {
      const current = lines[i].trim();
      if (
        !current ||
        /^#{1,4}\s+/.test(current) ||
        /^(\d+)\.\s+/.test(current) ||
        /^[-*]\s+/.test(current) ||
        current.startsWith(">") ||
        /^(-{3,}|\*{3,})$/.test(current)
      ) {
        break;
      }
      paraLines.push(current);
      i++;
    }
    blocks.push(
      <p key={blockKey++} className="text-xs leading-relaxed text-[#a1adb8]">
        {renderInline(paraLines.join(" "))}
      </p>
    );
  }

  return <div className={cn("space-y-2.5", className)}>{blocks}</div>;
}
