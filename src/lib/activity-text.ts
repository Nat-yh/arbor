export type ActivityPart = { text: string; href?: string; path?: string };

function reference(text: string, target: string): ActivityPart | undefined {
  if (/^https?:\/\//i.test(target)) {
    try {
      return { text, href: new URL(target).href };
    } catch { return; }
  }
  // Editors use the local absolute path followed by an optional line and column.
  if (!/^(?:[a-z]:[\\/]|\/(?![\\/]))/i.test(target) || /[\u0000-\u001f]/u.test(target)) return;
  if (target.startsWith("/") && !/^\/(?:Users|home|Volumes|private|tmp|opt|mnt|var|usr|etc)\//.test(target) && !/:\d+(?::\d+)?$/.test(target)) {
    if (target.includes("\\")) return;
    return { text, href: target };
  }
  const path = target.replaceAll("\\", "/");
  try {
    const encoded = path.split("/").map(encodeURIComponent).join("/").replaceAll("%3A", ":");
    return { text, path: target, href: "vscode://file/" + encoded.replace(/^\//, "") };
  } catch { return; }
}

export function activityParts(line: string): ActivityPart[] {
  // File references pasted from editors often contain unescaped spaces and parentheses.
  const links = /\[([^\][\n]+)\]\(((?:[^()\n]|\([^()\n]*\))+)\)|(https?:\/\/[^\s<>"'，。；、！？（）【】]+)/gi;
  const parts: ActivityPart[] = [];
  let offset = 0;
  for (const match of line.matchAll(links)) {
    let raw = match[0];
    let target = match[2]?.trim();
    if (match[2] !== undefined && !target) continue;
    if (target === undefined) {
      raw = raw.replace(/[.,;:!?\]}]+$/, "");
      const trailing = raw.match(/\)+$/)?.[0].length ?? 0;
      if (trailing) {
        const extra = raw.split(")").length - raw.split("(").length;
        if (extra > 0) raw = raw.slice(0, -Math.min(extra, trailing));
      }
      target = raw;
    }
    const part = reference(match[1] ?? raw, target);
    if (!part) continue;
    if (offset < match.index) parts.push({ text: line.slice(offset, match.index) });
    parts.push(part);
    offset = match.index + raw.length;
  }
  if (offset < line.length) parts.push({ text: line.slice(offset) });
  return parts;
}

export function activityPreview(lines: ActivityPart[][]) {
  const preview: ActivityPart[][] = [];
  let remaining = 200;
  for (const line of lines) {
    if (preview.length === 5 || remaining === 0) return { lines: preview, truncated: true };
    const parts: ActivityPart[] = [];
    preview.push(parts);
    for (const part of line) {
      const chars = Array.from(part.text);
      if (chars.length > remaining) {
        if (remaining) parts.push({ ...part, text: chars.slice(0, remaining).join("") });
        return { lines: preview, truncated: true };
      }
      parts.push(part);
      remaining -= chars.length;
    }
  }
  return { lines: preview, truncated: false };
}
