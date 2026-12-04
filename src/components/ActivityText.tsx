"use client";

import { useId, useMemo, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { activityParts, activityPreview, type ActivityPart } from "@/lib/activity-text";
import { MentionText, type Mentions } from "./MentionText";
import { Pop, PopContent, PopTrigger } from "./kit";
import { cx } from "./ui";

const linkStyle = "cursor-pointer text-accent-fg underline decoration-accent-fg/45 underline-offset-2 hover:decoration-current";

function FileReference({ part }: { part: ActivityPart }) {
  const [copied, setCopied] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(part.path!);
      setCopied("已复制");
    } catch { setCopied("请选择上方路径手动复制"); }
  }
  return <Pop onOpenChange={() => setCopied("")}>
    <PopTrigger asChild><button type="button" className={cx(linkStyle, "text-left")} title={part.path}>{part.text}</button></PopTrigger>
    <PopContent className="w-80 space-y-2 p-3 text-xs">
      <p className="font-medium">本机文件</p>
      <code className="block select-all wrap-anywhere text-fg-2">{part.path}</code>
      <div className="flex flex-wrap items-center gap-3">
        <a href={part.href} className={linkStyle}>用 VS Code 打开</a>
        <button type="button" onClick={copy} className="cursor-pointer text-accent-fg">复制路径</button>
        <span role="status" className="text-fg-3">{copied}</span>
      </div>
    </PopContent>
  </Pop>;
}

function blocks(lines: ActivityPart[][], mentions?: Mentions) {
  const result: ReactNode[] = [];
  let list: { ordered: boolean; start: number; rows: ReactNode[] } | undefined;
  function flush() {
    if (!list) return;
    result.push(list.ordered
      ? <ol key={result.length} start={list.start} className="list-decimal space-y-1 pl-5">{list.rows}</ol>
      : <ul key={result.length} className="list-disc space-y-1 pl-5">{list.rows}</ul>);
    list = undefined;
  }
  lines.forEach((parts, i) => {
    const first = parts[0];
    const plainText = first && !first.href ? first.text : "";
    const prefix = /^\s*(?:(\d{1,6})[.)、]|[-*•])\s+/.exec(plainText);
    const heading = /^#{1,6}\s+/.exec(plainText);
    const content = parts.map((part, j) => {
      if (part.path) return <FileReference key={j} part={part} />;
      if (part.href) return <a key={j} className={linkStyle} href={part.href} target="_blank" rel="noopener noreferrer">{part.text}</a>;
      return <MentionText key={j} text={j === 0 ? part.text.slice((prefix || heading)?.[0].length ?? 0) : part.text} mentions={mentions} />;
    });
    if (prefix) {
      const ordered = !!prefix[1];
      if (list?.ordered !== ordered) flush();
      list ??= { ordered, start: Number(prefix[1] ?? 1), rows: [] };
      list.rows.push(<li key={i} value={ordered ? Number(prefix[1]) : undefined}>{content}</li>);
    } else {
      flush();
      if (!parts.length) return;
      const section = heading || (parts.length === 1 && !first.href && /^[\p{Script=Han}]{2,12}$/u.test(first.text) && !!lines[i + 1]?.length);
      result.push(<p key={result.length} className={section ? "font-semibold" : undefined}>{content}</p>);
    }
  });
  flush();
  return result;
}

export default function ActivityText({ text, mentions }: { text: string; mentions?: Mentions }) {
  const id = useId();
  const [expanded, setExpanded] = useState(false);
  const lines = useMemo(() => text.trim().split(/\r?\n/).map(activityParts), [text]);
  const preview = useMemo(() => activityPreview(lines), [lines]);
  const collapsed = preview.truncated && !expanded;
  return <div className="mt-1 min-w-0 max-w-prose wrap-anywhere">
    <div id={id} className="space-y-1.5 whitespace-pre-wrap leading-relaxed">{blocks(collapsed ? preview.lines : lines, mentions)}{collapsed && <span aria-hidden="true">…</span>}</div>
    {preview.truncated && <button type="button" aria-expanded={expanded} aria-controls={id} onClick={() => setExpanded(!expanded)}
      className="mt-1 inline-flex cursor-pointer items-center gap-1 text-xs text-accent-fg">
      {expanded ? "收起" : "展开全文"}<ChevronDown aria-hidden size={13} className={expanded ? "rotate-180" : undefined} />
    </button>}
  </div>;
}
