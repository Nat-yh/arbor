"use client";

import StateBoundary from "@/components/StateBoundary";

import { useState } from "react";
import { ArrowDown } from "lucide-react";
import { Avatar, Card, NoAccess, PageHeader, cx } from "@/components/ui";
import { useStore } from "@/lib/store";
import { performanceRows, type RateMetric } from "@/lib/performance";
import { EvidenceDialog } from "@/components/EvidenceDialog";
import { performanceEvidence, type PerfMetric } from "@/lib/evidence";
import { person, today } from "@/lib/model";

type Col = { label: string; order: "desc" | "asc"; group: string; tip: string } & (
  | { key: RateMetric; unit: "%" }
  | { key: Exclude<PerfMetric, RateMetric>; unit?: "天" }
);

const COLS: Col[] = [
  { key: "delivered", label: "负责交付的需求", order: "desc", group: "交付效率", tip: "近 90 天作为负责人完成、具有完成日期的需求数" },
  { key: "completedTasks", label: "完成的任务", order: "desc", group: "交付效率", tip: "近 90 天本人执行并完成的任务。已拆分的任务只计最下级子任务" },
  { key: "cycleDays", label: "需求周期", unit: "天", order: "asc", group: "交付效率", tip: "开始 → 完成天数中位数" },
  { key: "onTime", label: "需求按期率", unit: "%", order: "desc", group: "交付效率", tip: "截止日期前（含当天）完成的需求占比" },
  { key: "firstPass", label: "一次通过", unit: "%", order: "desc", group: "质量", tip: "已交付且有独立评审/验收记录的需求中，首次记录通过的占比" },
  { key: "escape", label: "缺陷逃逸", unit: "%", order: "asc", group: "质量", tip: "上线后发现的缺陷占比" },
  { key: "rework", label: "返工率", unit: "%", order: "asc", group: "质量", tip: "有独立评审/验收记录的已交付需求中，被打回或重开的占比" },
  { key: "riskReports", label: "主动报风险", order: "desc", group: "主动性", tip: "近90天、截止前由本人标记阻塞的结构化记录数；旧记录不猜测" },
  { key: "verifierCount", label: "担任验证者", order: "desc", group: "主动性", tip: "为他人评审 / 验收次数" },
  { key: "badCases", label: "Bad Case 贡献", order: "desc", group: "主动性", tip: "近90天有登记日期的 Bad Case 数；旧记录缺日期时样本不足" },
];

export default function Performance() {
  return <StateBoundary><PerformanceContent /></StateBoundary>;
}

function PerformanceContent() {
  const { can, acc, me, items, people } = useStore();
  const [evidence, setEvidence] = useState<{ person: string; key: PerfMetric; label: string } | null>(null);
  const data = performanceRows(items, people, today());
  const [sortKey, setSortKey] = useState<PerfMetric>("delivered");
  const rows = data.filter((r) => acc.perf === "all" || r.person === me).sort((a, b) => {
    const c = COLS.find((x) => x.key === sortKey)!;
    if (a[sortKey] === null) return b[sortKey] === null ? 0 : 1;
    if (b[sortKey] === null) return -1;
    const d = (b[sortKey] as number) - (a[sortKey] as number);
    return c.order === "desc" ? d : -d;
  });

  if (!can("performance")) return <NoAccess text="你的账号没有开通「绩效看板」，请联系管理员。" />;

  return (
    <div className="mx-auto max-w-[1360px]">
      <PageHeader title="绩效看板" desc={acc.perf === "self" ? "近 90 天 · 你只能看到自己的数据" : "近 90 天 · 按成员查看需求交付、任务执行和协作记录"} />

      {evidence && <EvidenceDialog title={`${person(evidence.person).name} · ${evidence.label}`} rows={performanceEvidence(items, evidence.person, evidence.key, today())} onClose={() => setEvidence(null)} />}
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[1008px] table-fixed border-separate border-spacing-0 text-[13px]">
          <colgroup>
            <col className="w-[116px]" />
            {COLS.map((c) => <col key={c.key} className={cx(c.key === "delivered" && "w-[12%]", c.key === "badCases" && "w-[11%]")} />)}
          </colgroup>
          <thead className="bg-canvas text-xs text-fg-4">
            <tr>
              <th rowSpan={2} className="sticky left-0 z-10 border-b border-r border-line bg-canvas px-3 py-2 text-left font-normal">成员</th>
              {["交付效率", "质量", "主动性"].map((g) => (
                <th key={g} colSpan={COLS.filter((c) => c.group === g).length} className={cx("border-b border-line px-2 py-1.5 text-center font-medium text-fg-2", g !== "交付效率" && "border-l")}>{g}</th>
              ))}
            </tr>
            <tr>
              {COLS.map((c, i) => (
                <th key={c.key} scope="col" aria-sort={sortKey === c.key ? (c.order === "asc" ? "ascending" : "descending") : undefined}
                    className={cx("border-b border-line px-1 py-2 text-center font-normal", i > 0 && COLS[i - 1].group !== c.group && "border-l")}>
                  <button title={c.tip} onClick={() => setSortKey(c.key)} className={cx("relative whitespace-nowrap hover:text-fg", sortKey === c.key && "font-medium text-fg")}>
                    {c.label}{sortKey === c.key && <ArrowDown aria-hidden="true" className={cx("absolute left-full top-1/2 size-[9px] -translate-y-1/2", c.order === "asc" && "rotate-180")} />}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.person} className="group hover:bg-hover">
                <th scope="row" className="sticky left-0 z-10 border-r border-line bg-surface px-3 py-2 text-left font-normal group-hover:bg-hover group-not-last:border-b">
                  <div className="flex items-start gap-1.5">
                    <Avatar id={r.person} size={5} />
                    <div className="min-w-0">
                      <div className="truncate leading-5" title={person(r.person).name}>{person(r.person).name}</div>
                      <div className="truncate text-xs leading-4 text-fg-4" title={person(r.person).title}>{person(r.person).title}</div>
                    </div>
                  </div>
                </th>
                {COLS.map((c, i) => {
                  const v = r[c.key];
                  const sample = c.unit === "%" ? r.samples[c.key] : undefined;
                  return (
                    <td key={c.key} className={cx("border-line px-1 py-2 text-center align-top tabular-nums group-not-last:border-b", i > 0 && COLS[i - 1].group !== c.group && "border-l")}>
                      {v === null ? <span title="样本不足" aria-label="样本不足" className="block leading-5 text-fg-4">—</span> : (
                        <button
                          className="mx-auto block whitespace-nowrap rounded px-1 text-center hover:bg-active"
                          aria-label={`${person(r.person).name}的${c.label}明细，${v}${c.unit ?? ""}${sample ? `（${sample.matched}/${sample.total}）` : ""}`}
                          onClick={() => setEvidence({ person: r.person, key: c.key, label: c.label })}
                        >
                          <span className="block leading-5 underline decoration-dotted underline-offset-4">{v}{c.unit}</span>
                          {sample && <span className="block text-xs leading-4 text-fg-3">({sample.matched}/{sample.total})</span>}
                        </button>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <div className="mt-3 flex flex-wrap gap-4 text-xs text-fg-4">
        <span>点击数字查看明细，括号内为符合条件的记录数 / 总样本数。</span>
      </div>

      <details className="mt-5 border-t border-line pt-3 text-xs text-fg-4">
        <summary className="cursor-pointer hover:text-fg-2">口径说明与使用约定</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>指标是面谈依据，不直接换算成分数；任务难度不同，需结合具体项目看。</li>
          <li>不统计代码行数、AI 生成占比、Token 用量作为个人绩效。</li>
          <li>需求按负责人统计，多人共同执行的任务在每位执行人名下各计一次。任务拆分后只计最下级子任务，直接挂在项目下的任务也计入。两项均以近 90 天内有完成日期的已完成记录为准。</li>
          <li>需求周期和按期率以负责交付的需求为样本。一次通过和返工率只看有独立评审或验收记录的需求。缺少有效样本时显示「—」。</li>
          <li>数据来自当前可见项目的工作项、验证和缺陷记录，每次刷新重新计算。取消项及其下级不计入，归档保留历史。</li>
        </ul>
      </details>
    </div>
  );
}
