import { listCommands } from "../../lib/commandRegistry";
import { APP_INFO } from "../../lib/about";
import { usePageSidebar } from "../../hooks/usePageSidebar";
import { PAGES } from "../../lib/pages";
import { toggleRail, toggleSide, useCompactRail, useRailExpanded, useSideOpen } from "../../lib/layoutStore";
import { openPalette } from "../../lib/paletteStore";
import { requestSettingsSection } from "../../lib/settingsJump";
import { setSession, useWorkspaceSelector } from "../../lib/workspaceSession";
import { Menu, MenuItem } from "../ui/Menu";
import { Icon, type IconName } from "../ui/icon";
import { restoreWorkbenchLayout, selectWorkbenchLayout, updateWorkbenchLayout, useWorkbenchLayout, WORKBENCH_MODES } from "../../lib/workbenchLayout";
import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { getStoredTheme, toggleTheme } from "../../lib/theme";
import { openResourceDownloads } from "../../lib/resourceActions";
import { useHistoryRestorePath } from "../../lib/historyRestoreGuard";

const navigate = (tab: string) => window.dispatchEvent(new CustomEvent("ncforge-navigate", { detail: tab }));

/** 历史视图 / 弹框 key：不是页面，由 App 的 ncforge-navigate 兼容分支映射到具体视图。 */
const VIEW_ACTIONS: { label: string; icon: IconName; tab: string }[] = [
  { label: "全工程搜索", icon: "search", tab: "search" },
  { label: "NC 服务", icon: "power", tab: "services" },
  { label: "补丁打包", icon: "package", tab: "patch" },
  { label: "工程关联", icon: "plug", tab: "linked" },
  { label: "数据字典", icon: "database", tab: "dict" },
];
/** 隐藏入口的页面（日志排查）由 PAGES 派生，不在菜单里再抄一份页面表（P1-15）。 */
const PAGE_ACTIONS = PAGES.filter((p) => p.railMore).map((p) => ({ label: p.label, icon: p.icon, tab: p.key }));
const APPLICATION_ACTIONS: { label: string; icon: IconName; tab: string }[] = [...VIEW_ACTIONS, ...PAGE_ACTIONS];

export function ApplicationMenu({ activeTool = "files" }: { activeTool?: string }) {
  return <Menu portal trigger={(open, toggle) => <button type="button" className="wb-header-icon" aria-label="应用菜单"
    title="应用菜单" aria-haspopup="menu" aria-expanded={open} onClick={toggle}><Icon name="more" size={20} /></button>}>
    {close => <ApplicationItems activeTool={activeTool} close={close} />}
  </Menu>;
}

function ApplicationItems({ activeTool, close }: { activeTool: string; close: () => void }) {
  const [layout, setLayout] = useState(false);
  const switcher = useRef<HTMLDivElement>(null);
  const switching = useRef(false);
  const switchMenu = () => { switching.current = true; setLayout(value => !value); };
  useLayoutEffect(() => {
    // 切换菜单内容后原来的项目会卸载，方向键需要一个仍在菜单内的焦点。
    if (switching.current) switcher.current?.querySelector("button")?.focus();
    switching.current = false;
  }, [layout]);
  const dark = getStoredTheme() === "dark";
  const settings = (section: string) => { requestSettingsSection(section); navigate("settings"); };
  if (layout) return <>
    <div ref={switcher}><MenuItem label="返回应用菜单" icon="arrowLeft" onClick={switchMenu} /></div>
    <LayoutItems activeTool={activeTool} close={close} />
  </>;
  return <>
      <MenuItem label="开发任务" icon="activity" onClick={() => { close(); window.dispatchEvent(new Event("ncforge-development-open")); }} />
      <div ref={switcher}><MenuItem label="工作台布局" icon="panel" onClick={switchMenu} /></div>
      <MenuItem label="组件下载与管理" icon="download" onClick={() => { close(); openResourceDownloads(); }} />
      <MenuItem label={dark ? "切换浅色主题" : "切换深色主题"} icon={dark ? "sun" : "moon"} onClick={() => { close(); toggleTheme(); }} />
      <div className="wb-menu-separator" role="separator" />
      <MenuItem label="命令面板" icon="terminal" onClick={() => { close(); openPalette("cmd"); }} />
      {APPLICATION_ACTIONS.map((action) => <MenuItem key={action.tab} label={action.label} icon={action.icon}
        onClick={() => { close(); navigate(action.tab); }} />)}
      <div className="wb-menu-separator" role="separator" />
      <MenuItem label="设置" icon="settings" onClick={() => { close(); navigate("settings"); }} />
      <MenuItem label="快捷键" icon="keyboard" onClick={() => { close(); settings("快捷键"); }} />
      <MenuItem label={`关于 ${APP_INFO.name}`} icon="info" onClick={() => { close(); settings("关于"); }} />
  </>;
}

type LayoutOptions = { taskActions?: (close: () => void) => ReactNode; activeTool?: string; editorActions?: (close: () => void) => ReactNode; readingActions?: (close: () => void) => ReactNode };

export function LayoutMenu(options: LayoutOptions) {
  const { editorActions, taskActions } = options;
  return <Menu portal width={taskActions ? "w-72" : "w-44"} trigger={(open, toggle) => <button type="button" className={editorActions ? "wb-outline-btn wb-code-layout-btn" : "wb-header-icon"} aria-label={editorActions ? "编辑器布局" : "工作台布局"}
    title={taskActions ? "更多编辑器操作" : editorActions ? "编辑器分组与阅读布局" : "工作台布局"} aria-haspopup="menu" aria-expanded={open} onClick={toggle}><Icon name={taskActions ? "more" : editorActions ? "columns" : "panel"} size={16} /></button>}>
    {close => <LayoutItems {...options} close={close} />}
  </Menu>;
}

function LayoutItems({ activeTool = "files", editorActions, readingActions, taskActions, close }: LayoutOptions & { close: () => void }) {
  const sideOpen = useSideOpen();
  const hasSide = usePageSidebar(activeTool);
  const compact = useCompactRail();
  const railExpanded = useRailExpanded();
  const panelOpen = useWorkspaceSelector((s) => s.panelOpen);
  const splitPath = useWorkspaceSelector((s) => s.splitPath);
  const layout = useWorkbenchLayout();
  const restoring = !!useHistoryRestorePath();
  const check = (active: boolean) => active ? <Icon name="check" size={16} /> : undefined;
  const split = listCommands().find((command) => command.id === (splitPath ? "tab.splitClose" : "tab.split"));
  return <>
    {taskActions && <><p className="wb-menu-caption">开发操作</p>{taskActions(close)}<div className="wb-menu-separator" role="separator" /></>}
    {editorActions && <><p className="wb-menu-caption">编辑器分组</p>{editorActions(close)}<div className="wb-menu-separator" role="separator" /></>}
    {readingActions && <><p className="wb-menu-caption">阅读布局</p>{readingActions(close)}<div className="wb-menu-separator" role="separator" /></>}
    {WORKBENCH_MODES.map(mode => <MenuItem key={mode.id} label={mode.label} disabled={restoring} active={layout.mode === mode.id} trailing={check(layout.mode === mode.id)}
      onClick={() => { close(); selectWorkbenchLayout(mode.id); if (activeTool !== "files") navigate("files"); }} />)}
    <MenuItem label={layout.locked ? "解除布局锁定" : "锁定当前布局"} icon="lock" active={layout.locked} trailing={check(layout.locked)} onClick={() => { close(); updateWorkbenchLayout({ locked: !layout.locked }); }} />
    <MenuItem label="恢复默认布局" icon="rollback" disabled={restoring} onClick={() => { close(); restoreWorkbenchLayout(); if (activeTool !== "files") navigate("files"); }} />
    <div className="wb-menu-separator" role="separator" />
    {hasSide && <MenuItem label={activeTool === "settings" ? "设置分类" : "资源侧栏"} icon="panel" active={sideOpen} trailing={check(sideOpen)} onClick={() => { close(); toggleSide(); }} />}
    <MenuItem disabled={compact} label={compact ? "窄窗自动收起主导航" : "展开主导航"} icon="layoutRows" active={railExpanded} trailing={check(railExpanded)} onClick={() => { close(); toggleRail(); }} />
    <MenuItem label={activeTool === "files" ? "底部面板" : "代码底部面板"} icon="terminal" disabled={restoring} active={panelOpen} trailing={check(panelOpen)} onClick={() => { close(); setSession({ panelOpen: (v) => !v }); if (activeTool !== "files") navigate("files"); }} />
    {!editorActions && <><div className="wb-menu-separator" role="separator" />
    <MenuItem label={splitPath ? "关闭代码分屏" : "代码左右分屏"} icon="columns" disabled={!split} onClick={() => { close(); split?.run(); if (activeTool !== "files") navigate("files"); }} /></>}
  </>;
}
