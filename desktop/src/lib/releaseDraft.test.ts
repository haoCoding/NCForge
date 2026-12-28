import { expect, it } from "vitest";
import { newReleaseRow } from "./release";
import { addPackages, draftMemo, retryRows } from "./releaseDraft";

it("合并拖入或多选的包，去重并根据文件名建议说明", () => {
  const rows = addPackages([], ["D:/a/10_采购_20261228.zip", "d:\\a\\10_采购_20261228.ZIP", "D:/b/库存.zip"]);
  expect(rows).toHaveLength(2);
  expect(rows[0]).toMatchObject({ questionid: "10", envId: null });
  expect(draftMemo(rows)).toBe("采购，库存");
  expect(() => addPackages(rows, ["wrong.txt"])).toThrow(/ZIP/);
  expect(() => addPackages(rows, [rows[0].path], 1)).toThrow(/已添加/);
  expect(addPackages([{ ...rows[0], envId: "qa" }], ["new.zip"], 0)[0].envId).toBe("qa");
});

it("重试按环境收窄所有环境的包，保留原顺序，排除已成功及可能已建单的目标", () => {
  const rows = [
    newReleaseRow("shared.zip"),
    { ...newReleaseRow("a.zip"), envId: "a" },
    { ...newReleaseRow("b.zip"), envId: "b" },
  ];
  const results = ["a", "b", "c", "d"].map((envId) => ({
    envId,
    name: envId,
    msg: "",
    ok: envId === "a",
    uncertain: envId === "c",
  }));
  expect(retryRows(rows, results).map((r) => [r.path, r.envId])).toEqual([
    ["shared.zip", "b"],
    ["shared.zip", "d"],
    ["b.zip", "b"],
  ]);
});
