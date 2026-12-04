import { describe, expect, it } from "vitest";
import { activityParts, activityPreview } from "../src/lib/activity-text";

describe("动态正文", () => {
  it("保留 Windows 路径和行号，链接文字不展示路径", () => {
    const line = "[并发配置 (line 25)](D:/work space/项目/app/config.py:25)";
    expect(activityParts(line)).toEqual([{
      text: "并发配置 (line 25)", path: "D:/work space/项目/app/config.py:25",
      href: "vscode://file/D:/work%20space/%E9%A1%B9%E7%9B%AE/app/config.py:25",
    }]);
  });

  it("识别网页和站内链接，句尾标点留在正文中", () => {
    const parts = activityParts("[详情](/item/T2b) · [文档](https://example.org/a(b)) · (https://example.org/test)。");
    expect(parts.filter(p => p.href).map(p => p.href)).toEqual(["/item/T2b", "https://example.org/a(b)", "https://example.org/test"]);
    expect(parts.at(-1)?.text).toBe(")。");
  });

  it("未知协议和不完整的引用原样显示", () => {
    const text = "[空]( ) [外部应用](custom:action) [未结束](D:/notes";
    expect(activityParts(text)).toEqual([{ text }]);
  });

  it("预览限制显示文字与行数，保留截断处的完整目标", () => {
    const lines = [activityParts("甲".repeat(198) + "[文件引用](D:/a.py:10)")];
    expect(activityPreview(lines)).toEqual({ lines: [[{ text: "甲".repeat(198) }, { text: "文件", path: "D:/a.py:10", href: "vscode://file/D:/a.py:10" }]], truncated: true });
    expect(activityPreview(Array.from({length: 6}, () => activityParts("短行"))).lines).toHaveLength(5);
    expect(activityPreview([activityParts("短动态")]).truncated).toBe(false);
  });
});
