import { useEffect, useRef, useState, type RefObject } from "react";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import { useAppHidden } from "../lib/appVisibility";
import { errorToast } from "../lib/errorToast";

/** 浏览器 File.name 没有完整路径。用 Tauri 原生拖放，只接收落在当前发版区的文件。 */
export function useReleaseDrop(host: RefObject<HTMLElement>, enabled: boolean, add: (paths: string[]) => void) {
  const [hover, setHover] = useState(false);
  const hidden = useAppHidden();
  const receive = useRef(add);
  useEffect(() => {
    receive.current = add;
  }, [add]);
  useEffect(() => {
    if (hidden || !enabled) return;
    let disposed = false;
    const listen = async () =>
      getCurrentWebview().onDragDropEvent(({ payload }) => {
        if (disposed) return;
        if (payload.type === "leave") return setHover(false);
        const { x, y } = payload.position;
        const hit = document.elementFromPoint(x / window.devicePixelRatio, y / window.devicePixelRatio);
        const inside = !!hit && !!host.current?.contains(hit);
        setHover(inside && payload.type !== "drop");
        if (inside && payload.type === "drop") receive.current(payload.paths);
      });
    const subscription = listen().catch((e) => {
      if (!disposed) errorToast("启用补丁包拖放", e);
    });
    return () => {
      disposed = true;
      setHover(false);
      void subscription.then((off) => off?.());
    };
  }, [enabled, hidden, host]);
  return hover;
}
