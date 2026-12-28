// @vitest-environment jsdom
/**
 * 提交发版对话框：
 * - 每行的「部署到」原样下发（所有环境 = null），发送方式一并下发；
 * - 部分成功：行与选择都保留，按钮仍是「提交」，并提醒不要在已成功的环境重复建单；
 * - 全部成功：换成结果页。
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type * as Release from "../../lib/release";

const mocks = vi.hoisted(() => ({ submit: vi.fn() }));

vi.mock("../../lib/tauri", () => ({ invoke: vi.fn(), listen: vi.fn(async () => () => {}) }));
vi.mock("../../lib/filePicker", () => ({ pickFile: vi.fn() }));
vi.mock("../../lib/release", async (original) => ({
  ...(await original<typeof Release>()),
  releaseSubmit: mocks.submit,
}));

import { ReleaseSubmitDialog } from "./ReleaseSubmitDialog";
import { pickFile } from "../../lib/filePicker";

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const env = (id: string) => ({ id, name: `测试${id.toUpperCase()}`, url: `http://${id}`, user: "u", hasSecret: true });
const ZIP = "D:/p/7691_改造_20261226.zip";
let root: Root;

const mount = async () => {
  const container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root.render(<QueryClientProvider client={new QueryClient()}>
      <ReleaseSubmitDialog zipPath={ZIP} envs={{ envs: [env("a"), env("b")], serial: false }} onClose={() => {}} onShowRecent={() => {}} />
    </QueryClientProvider>);
  });
};

const button = (text: string) =>
  [...document.querySelectorAll("button")].find((b) => b.textContent?.trim() === text) as HTMLButtonElement | undefined;
const target = () => document.querySelector<HTMLSelectElement>('select[aria-label="部署到"]')!;
const result = (envId: string, ok: boolean, msg: string) => ({ envId, name: `测试${envId.toUpperCase()}`, ok, msg, uncertain: !ok });

beforeEach(() => mocks.submit.mockReset());
afterEach(async () => {
  await act(async () => root.unmount());
  document.body.innerHTML = "";
});

describe("ReleaseSubmitDialog", () => {
  it("部分成功：行和「部署到」都保留，按钮仍是提交，并提醒别重复建单", async () => {
    mocks.submit.mockResolvedValue([result("a", true, "已建单"), result("b", false, "审批失败")]);
    await mount();
    expect(document.body.textContent).toContain("将发往：测试A、测试B");
    await act(async () => document.querySelectorAll<HTMLInputElement>('input[name="rl-mode"]')[1].click());
    await act(async () => button("提交")!.click());

    expect(mocks.submit).toHaveBeenCalledWith("", false, true, [expect.objectContaining({ path: ZIP, envId: null, questionid: "7691" })]);
    const text = document.body.textContent ?? "";
    expect(text).toContain("【测试A】已建单");
    expect(text).toContain("【测试B】提交失败：审批失败（单据可能已建好");
    expect(text).toContain("补丁表格已保留");
    expect(target().value).toBe("");
    expect(button("提交")).toBeTruthy();
  });

  it("首包已发完时可移除，重试只提交失败环境的包", async () => {
    const second = "D:/p/b.zip";
    vi.mocked(pickFile).mockResolvedValueOnce(second);
    mocks.submit.mockResolvedValueOnce([result("a", true, "已建单"), { ...result("b", false, "连不上"), uncertain: false }])
      .mockResolvedValueOnce([result("b", true, "已建单")]);
    await mount();
    await act(async () => button("添加已有补丁包…")!.click());
    const picks = document.querySelectorAll<HTMLSelectElement>('select[aria-label="部署到"]');
    for (const [i, id] of ["a", "b"].entries()) {
      await act(async () => {
        picks[i].value = id;
        picks[i].dispatchEvent(new Event("change", { bubbles: true }));
      });
    }
    const removeFirst = () => document.querySelector<HTMLButtonElement>('button[aria-label="移除 7691_改造_20261226.zip"]');
    expect(removeFirst()).toBeNull();
    await act(async () => button("提交")!.click());
    expect(removeFirst()).not.toBeNull();
    await act(async () => removeFirst()!.click());
    expect(document.querySelector('button[aria-label^="移除 "]')).toBeNull();
    await act(async () => button("提交")!.click());
    expect(mocks.submit).toHaveBeenLastCalledWith("", false, false, [expect.objectContaining({ path: second, envId: "b" })]);
  });

  it("「部署到」选了某个环境就只发它，全部成功换成结果页", async () => {
    mocks.submit.mockResolvedValue([result("b", true, "已建单")]);
    await mount();
    await act(async () => {
      target().value = "b";
      target().dispatchEvent(new Event("change", { bubbles: true }));
    });
    expect(document.body.textContent).toContain("将发往：测试B");
    await act(async () => button("提交")!.click());

    expect(mocks.submit.mock.calls[0][3][0].envId).toBe("b");
    expect(document.body.textContent).toContain("【测试B】已建单");
    expect(button("查看最近发版")).toBeTruthy();
    expect(target()).toBeNull();
  });
});
