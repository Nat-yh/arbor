"use client";

import { useState } from "react";
import { canFillRequirementCriteria } from "@/lib/access";
import type { WorkItem } from "@/lib/model";
import { useStore } from "@/lib/store";
import { btn2, field } from "./ui";
import { useToast } from "./Toast";

export default function RequirementCriteriaInput({ item }: { item: WorkItem }) {
  const { items, acc, fillRequirementCriteria } = useStore();
  const toast = useToast();
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!canFillRequirementCriteria(items, item, acc)) return null;

  const criteria = value.split("\n").map((line) => line.trim()).filter(Boolean);
  async function save() {
    if (busy || !criteria.length) return;
    setBusy(true);
    setError("");
    try {
      const result = await fillRequirementCriteria(item.id, criteria);
      if (result.ok) toast("需求验收标准已保存");
      else setError(result.reason ?? "需求验收标准未保存");
    } finally { setBusy(false); }
  }

  return (
    <div className="mt-2 space-y-1.5">
      <label className="block text-xs text-fg-2">
        需求验收标准 · 每行一条
        <textarea className={field + " mt-1"} rows={2} disabled={busy} value={value} onChange={(e) => setValue(e.target.value)} />
      </label>
      <button type="button" className={btn2} disabled={busy || !criteria.length} onClick={() => void save()}>
        {busy ? "保存中…" : "保存需求验收标准"}
      </button>
      {error && <p role="alert" className="text-xs text-danger">{error}</p>}
    </div>
  );
}
