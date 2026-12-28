import { showWorkbenchDocument } from "./dockEvents";

// 页面首次进入时会懒加载，先保留路径，待发版页激活后再消费。
let pending: string | null = null;
export function openReleasePage(path: string) {
  pending = path;
  window.dispatchEvent(new CustomEvent("ncforge-navigate", { detail: "release" }));
  showWorkbenchDocument();
}
export function takeReleasePackage() {
  const path = pending;
  pending = null;
  return path;
}
