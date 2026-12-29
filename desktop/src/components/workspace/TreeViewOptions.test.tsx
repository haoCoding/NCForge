// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TreeHeader } from "./TreeHeader";
import { setCompactPackages, setRevealOnOpen, setNcStructure, setPackageView } from "../../lib/treeViewPrefs";

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const h = vi.hoisted(() => ({ ncReady: false }));
vi.mock("../../hooks/useNcComponents", () => ({ useNcComponents: () => ({ bcNames: new Set(h.ncReady ? ["test"] : []) }) }));

const noop = () => {};
let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  setCompactPackages(true);
  setRevealOnOpen(true);
  setPackageView(false);
  setNcStructure(false);
  localStorage.clear();
  h.ncReady = false;
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  document.body.innerHTML = "";
});

const renderHeader = () =>
  act(async () =>
    root.render(
      <TreeHeader
        root={"C:\\w\\newar"}
        canCollapse={false}
        onCollapseAll={noop}
        onCreateFile={noop}
        onCreateDir={noop}
      />,
    ),
  );

const byLabel = (label: string) =>
  document.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
const openOptions = () => act(async () => byLabel("更多资源操作")!.click());
const option = (label: string) => Array.from(document.querySelectorAll<HTMLButtonElement>('[role="menuitemcheckbox"]')).find(button => button.textContent === label)!;

describe("树视图开关", () => {
  it("视图设置和自动定位共用一个入口", async () => {
    await renderHeader();
    expect(byLabel("自动定位")).toBeNull();
    expect(byLabel("更多资源操作")?.getAttribute("aria-expanded")).toBe("false");
    await openOptions();
    expect(option("选中并滚动").getAttribute("aria-checked")).toBe("true");
    expect(option("压缩中间包").getAttribute("aria-checked")).toBe("true");
    expect(option("NC 结构视图").disabled).toBe(true);
    expect(document.body.textContent).toContain("当前工程未登记 NC 业务组件");
  });

  it("点压缩中间包切成逐层并落盘", async () => {
    await renderHeader();
    await openOptions();
    const compact = option("压缩中间包");

    await act(async () => compact.click());
    await openOptions();
    expect(option("压缩中间包").getAttribute("aria-checked")).toBe("false");
    expect(localStorage.getItem("ncforge.tree.compactPackages")).toBe("0");
    expect(option("选中并滚动").getAttribute("aria-checked")).toBe("true");
  });

  it("包视图里 NC 结构不可用：源码根已经平铺，没有 src 层可摊平", async () => {
    h.ncReady = true;
    await renderHeader();
    await openOptions();
    expect(option("NC 结构视图").disabled).toBe(false);
    await act(async () => option("NC 结构视图").click());
    await openOptions();
    expect(option("NC 结构视图").getAttribute("aria-checked")).toBe("true");
    await act(async () => setPackageView(true));
    await openOptions();
    expect(option("NC 结构视图").disabled).toBe(true);
    // 勾选态跟着视图走：包视图里它是「点了没反应」的开关，不显示为开着
    expect(option("NC 结构视图").getAttribute("aria-checked")).toBe("false");
    expect(document.body.textContent).toContain("包视图已把源码根平铺到工程根");
    // 设置保留：切回文件视图仍然开着
    await act(async () => setPackageView(false));
    await openOptions();
    expect(option("NC 结构视图").disabled).toBe(false);
    expect(option("NC 结构视图").getAttribute("aria-checked")).toBe("true");
  });

  it("自动定位三档在菜单里单选并独立落盘", async () => {
    await renderHeader();
    await openOptions();
    expect(option("关闭（不跟随）").getAttribute("aria-checked")).toBe("false");
    expect(option("只选中，不滚动").getAttribute("aria-checked")).toBe("false");
    expect(option("选中并滚动").getAttribute("aria-checked")).toBe("true");
    await act(async () => option("只选中，不滚动").click());
    expect(localStorage.getItem("ncforge.tree.revealMode")).toBe("select");
    await openOptions();
    expect(option("只选中，不滚动").getAttribute("aria-checked")).toBe("true");
    await act(async () => option("关闭（不跟随）").click());
    expect(localStorage.getItem("ncforge.tree.revealMode")).toBe("off");
    expect(byLabel("更多资源操作")!.getAttribute("aria-expanded")).toBe("false");
    await openOptions();
    expect(option("关闭（不跟随）").getAttribute("aria-checked")).toBe("true");
    expect(option("压缩中间包").getAttribute("aria-checked")).toBe("true");
  });
});
