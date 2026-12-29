// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TreeHeader } from "./TreeHeader";
import { treeFilterFor } from "../../lib/treeFilter";
import { setPackageView, setRevealOnOpen } from "../../lib/treeViewPrefs";
import { useImportDialog } from "../../lib/projectImport";

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
const createFile = vi.fn(), createDir = vi.fn();
const collapse = vi.fn();
beforeEach(() => {
  localStorage.clear(); createFile.mockClear(); createDir.mockClear();
  treeFilterFor("C:/w").set({ text: "", open: false }); setPackageView(false); setRevealOnOpen(false);
  host = document.createElement("div"); document.body.append(host); root = createRoot(host);
  collapse.mockClear();
  act(() => root.render(<TreeHeader root="C:/w" projectCount={2} canCollapse onCollapseAll={collapse}
    onCreateFile={createFile} onCreateDir={createDir} />));
});
afterEach(() => { act(() => root.unmount()); host.remove(); document.body.innerHTML = ""; });
const more = () => act(async () => host.querySelector<HTMLButtonElement>('[aria-label="更多资源操作"]')!.click());
const menuItem = (label: string) => Array.from(document.querySelectorAll<HTMLButtonElement>('[role="menu"]:not([aria-hidden="true"]) button')).find(button => button.textContent === label)!;

it("标题行保留工程数量和名称过滤，文件与包视图从菜单切换", async () => {
  act(() => host.querySelector<HTMLButtonElement>('[aria-label="过滤资源树入口"]')!.click());
  expect(treeFilterFor("C:/w").get().open).toBe(true);
  expect(host.querySelector(".wb-code-tree-heading h2")?.textContent).toBe("工程文件");
  expect(host.querySelector(".wb-tree-scope")?.textContent).toBe("2 个工程");
  expect(host.querySelector('[aria-label="全工程搜索"]')).toBeNull();
  await more();
  await act(async () => menuItem("包视图").click());
  await more();
  expect(menuItem("包视图").getAttribute("aria-checked")).toBe("true");
  expect(menuItem("文件视图").getAttribute("aria-checked")).toBe("false");
  expect(document.body.textContent).not.toContain("更换工作区目录");
  expect(document.body.textContent).not.toContain("最近工作区");
});
it.each([[1, "导入工程…"], [3, "导入或管理工程…"]] as const)("%i 个工程时从菜单打开导入和管理窗口", async (projectCount, label) => {
  function Probe() {
    const { open } = useImportDialog();
    return <span data-testid="import-open">{open ? "open" : "closed"}</span>;
  }
  act(() => root.render(<><TreeHeader root="C:/w" projectCount={projectCount} canCollapse onCollapseAll={collapse}
    onCreateFile={createFile} onCreateDir={createDir} /><Probe /></>));
  await more();
  await act(async () => menuItem(label).click());
  expect(host.querySelector('[data-testid="import-open"]')?.textContent).toBe("open");
});
it("新建文件与文件夹保持独立动作", async () => {
  for (const label of ["新建文件", "新建文件夹"]) {
    await more();
    await act(async () => menuItem(label).click());
  }
  expect(createFile).toHaveBeenCalledTimes(1); expect(createDir).toHaveBeenCalledTimes(1);
});
it("全部折叠仍可直接操作", () => {
  const button = host.querySelector<HTMLButtonElement>('[aria-label="全部折叠"]')!;
  act(() => button.click());
  expect(collapse).toHaveBeenCalledOnce();
});
