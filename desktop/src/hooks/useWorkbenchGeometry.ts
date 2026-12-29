import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { PanelTab } from "../components/workspace/BottomPanel";
import { getWorkbenchLayout, panelHeight, panelMaxHeight, updateWorkbenchLayout, useWorkbenchLayout } from "../lib/workbenchLayout";
import { frameTask } from "../lib/frameTask";

import { useRailExpanded } from "../lib/layoutStore";

const viewportSize = () => ({ height: window.innerHeight, width: window.innerWidth });

export function useWorkbenchGeometry(panel: PanelTab, sideKey = "files") {
  const layout = useWorkbenchLayout();
  const [viewport, setViewport] = useState(viewportSize);
  const expanded = useRailExpanded();
  const cleanup = useRef<(() => void) | null>(null);
  const enterAt = useRef({ side: -Infinity, bottom: -Infinity });
  useEffect(() => {
    const resized = () => setViewport(viewportSize());
    window.addEventListener("resize", resized);
    return () => { window.removeEventListener("resize", resized); cleanup.current?.(); };
  }, []);
  const bottomMax = panelMaxHeight(panel, viewport.height);
  const bottomHeight = panelHeight(layout, panel, viewport.height);
  // 预留正文和外壳边距。仅限制显示值，窗口重新放大后仍能读回该页的原宽度。
  const sideMax = Math.max(230, Math.min(420, viewport.width - (expanded ? 144 : 64) - 558));
  const preferred = layout.sides[sideKey] ?? (sideKey === "search" ? 320 : sideKey === "svn" ? 280 : sideKey === "db" ? 236 : layout.side);
  const sideWidth = Math.min(sideMax, preferred);
  const setSize = (axis: "side" | "bottom", value: number) => axis === "side"
    ? updateWorkbenchLayout({ sides: { ...getWorkbenchLayout().sides, [sideKey]: Math.max(180, Math.min(sideMax, value)) } })
    : updateWorkbenchLayout({ compact: false, heights: { ...getWorkbenchLayout().heights, [panel]: Math.max(140, Math.min(bottomMax, value)) } });
  /**
   * `capture` 来自手柄的 pointerdown：指针捕获保证拖出 WebView 之后仍能收到
   * pointermove / pointerup。原先只监听 window，指针在窗口外松手会丢掉 pointerup，
   * `pointermove` 常驻，回到窗口后继续改宽度（幽灵拖拽）。
   */
  const resize = (axis: "side" | "bottom", start: number, value: number, capture?: { id: number; element: HTMLElement }) => {
    cleanup.current?.();
    const captureEl = capture?.element;
    if (capture) {
      try { captureEl?.setPointerCapture(capture.id); } catch { /* 指针已释放，退回 window 监听 */ }
    }
    const pending = frameTask<number>(next => setSize(axis, next));
    const move = (event: PointerEvent) => {
      if (capture && event.pointerId !== capture.id) return;
      pending.schedule(value + (axis === "side" ? event.clientX - start : start - event.clientY));
    };
    const finish = (event?: Event) => {
      const pe = event instanceof PointerEvent ? event : undefined;
      if (capture && pe && pe.pointerId !== capture.id) return;
      pending.flush();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
      window.removeEventListener("lostpointercapture", finish);
      if (capture) {
        try { captureEl?.releasePointerCapture(capture.id); } catch { /* 已自动释放 */ }
      }
      cleanup.current = null;
    };
    cleanup.current = () => { pending.cancel(); finish(); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
    window.addEventListener("lostpointercapture", finish);
  };
  const onSeparatorKey = (event: KeyboardEvent, axis: "side" | "bottom") => {
    if (event.key === "Enter") {
      event.preventDefault(); const now = performance.now();
      if (now - enterAt.current[axis] < 600) { setSize(axis, axis === "side" ? sideKey === "search" ? 320 : sideKey === "db" ? 236 : 240 : panel === "svc" ? 360 : panel === "debug" ? 260 : 200); enterAt.current[axis] = -Infinity; }
      else enterAt.current[axis] = now;
      return;
    }
    const grow = axis === "side" ? "ArrowRight" : "ArrowUp", shrink = axis === "side" ? "ArrowLeft" : "ArrowDown";
    if (event.key !== grow && event.key !== shrink) return;
    event.preventDefault(); setSize(axis, (axis === "side" ? sideWidth : bottomHeight) + (event.key === grow ? 10 : -10));
  };
  return { layout, sideWidth, sideMax, bottomHeight, bottomMax, resize, onSeparatorKey };
}
