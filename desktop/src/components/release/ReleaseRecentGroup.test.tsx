// @vitest-environment jsdom
/**
 * 「最近发版」按环境分组：不同环境的单号可能相同，各组各自展开；没设密钥的环境不发查询。
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import type * as Release from "../../lib/release";

const mocks = vi.hoisted(() => ({ recent: vi.fn() }));

vi.mock("../../lib/tauri", () => ({ invoke: vi.fn(), listen: vi.fn(async () => () => {}) }));
vi.mock("../../lib/appVisibility", () => ({ useAppHidden: () => false }));
vi.mock("../../lib/release", async (original) => ({
  ...(await original<typeof Release>()),
  releaseRecent: mocks.recent,
}));

import { ReleaseRecentGroup } from "./ReleaseRecentGroup";

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const env = (id: string, hasSecret = true) => ({ id, name: `测试${id.toUpperCase()}`, url: `http://${id}`, user: "u", hasSecret });
const bill = (memo: string) => ({
  vbillcode: "FB0001", time: "2026-12-26 10:00", status: "执行成功", memo,
  rows: [{ crowno: "10", files: `${memo}.zip`, questionid: "7691", tester: "", state: "执行成功", failreason: "" }],
});
let root: Root;

afterEach(async () => {
  await act(async () => root.unmount());
  document.body.innerHTML = "";
});

describe("ReleaseRecentGroup", () => {
  it("同一单号在两个环境各自展开，没密钥的环境只提示不查询", async () => {
    mocks.recent.mockImplementation(async (id: string) => [bill(`环境${id}的单`)]);
    const container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => {
      root.render(<QueryClientProvider client={new QueryClient()}>
        <ReleaseRecentGroup env={env("a")} /><ReleaseRecentGroup env={env("b")} /><ReleaseRecentGroup env={env("c", false)} />
      </QueryClientProvider>);
    });
    // 等查询结果落到界面（react-query 在宏任务里通知订阅者）
    await act(async () => new Promise((resolve) => setTimeout(resolve, 20)));

    expect(mocks.recent.mock.calls.map((c) => c[0]).sort()).toEqual(["a", "b"]);
    expect(container.textContent).toContain("还没有设置个人密钥");
    const heads = [...container.querySelectorAll<HTMLButtonElement>(".rl-bill-head")];
    expect(heads).toHaveLength(2);
    await act(async () => heads[0].click());
    expect(heads.map((h) => h.getAttribute("aria-expanded"))).toEqual(["true", "false"]);
    expect(container.textContent).toContain("环境a的单.zip");
    expect(container.textContent).not.toContain("环境b的单.zip");
  });
});
