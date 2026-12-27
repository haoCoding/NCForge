import { describe, expect, it, vi } from "vitest";

vi.mock("./tauri", () => ({ invoke: vi.fn(), listen: vi.fn(async () => () => {}) }));

import { newReleaseRow, releaseErrorText, releaseResultLine, releaseTargets, statusTone, waitText } from "./release";
import { IpcError } from "./ipcError";

describe("发版连接器的纯函数", () => {
  it("新行默认部署到所有环境，按「清单号_描述_日期.zip」预填清单号", () => {
    expect(newReleaseRow("D:\\p\\7691_改造_20261223.zip")).toEqual({
      path: "D:\\p\\7691_改造_20261223.zip", envId: null, questionid: "7691", tester: "", note: "",
    });
    expect(newReleaseRow("D:/p/改造_20261223.zip").questionid).toBe("");
  });

  it("状态文字粗分色调，不认识的中性", () => {
    expect(statusTone("已发版上线")).toBe("ok");
    expect(statusTone("执行成功")).toBe("ok");
    expect(statusTone("审批不通过")).toBe("bad");
    expect(statusTone("执行失败")).toBe("bad");
    expect(statusTone("已回滚")).toBe("bad");
    expect(statusTone("已提交，待审批")).toBe("warn");
    expect(statusTone("审批通过")).toBeUndefined();
    expect(statusTone("未执行")).toBeUndefined();
  });

  it("等待文字：每个环境用自己的计时，完成用各自用时", () => {
    expect(waitText({ label: "测试A", phase: "down", elapsedMs: 72_000, doneMs: null })).toBe("测试A：已停止，等待启动 1 分 12 秒");
    expect(waitText({ label: "测试A", phase: "up", elapsedMs: 221_000, doneMs: 221_000 })).toBe("测试A用时 3 分 41 秒");
    expect(waitText({ label: "测试B", phase: "notDown", elapsedMs: 121_000, doneMs: 121_000 })).toContain("可能没有重启");
  });

  it("发往哪些环境：有一行选所有环境就全发，否则取各行选中的，按设置顺序", () => {
    const env = (id: string) => ({ id, name: id, url: `http://${id}`, user: "u", hasSecret: true });
    const envs = [env("a"), env("b"), env("c")];
    const row = (envId: string | null) => ({ ...newReleaseRow("D:/p.zip"), envId });
    expect(releaseTargets(envs, [row("b"), row(null)]).map((e) => e.id)).toEqual(["a", "b", "c"]);
    expect(releaseTargets(envs, [row("c"), row("a")]).map((e) => e.id)).toEqual(["a", "c"]);
    expect(releaseTargets(envs, [row("gone")])).toEqual([]);
  });

  it("提交结果：可能已建单的失败提醒先查再重发", () => {
    const r = { envId: "a", name: "测试A", ok: true, msg: "已创建", uncertain: false };
    expect(releaseResultLine(r)).toBe("【测试A】已创建");
    expect(releaseResultLine({ ...r, ok: false, msg: "签名校验失败" })).toBe("【测试A】提交失败：签名校验失败");
    expect(releaseResultLine({ ...r, ok: false, msg: "审批失败", uncertain: true }))
      .toBe("【测试A】提交失败：审批失败（单据可能已建好，请先刷新最近发版再决定是否重发）");
  });

  it("后端的中文报错原样显示，带上建议", () => {
    const e = new IpcError({ code: "release.secretUnreadable", class: "environment", detail: "密钥解不开", hint: "请重新填写密钥" });
    expect(releaseErrorText(e)).toBe("密钥解不开（请重新填写密钥）");
    const rejected = new IpcError({ code: "release.rejected", class: "data", detail: "签名校验失败" });
    expect(releaseErrorText(rejected)).toBe("签名校验失败");
  });
});
