import { useSyncExternalStore } from "react";
import { hasWorkbenchSidebar } from "../lib/pages";
import { svnSession } from "../lib/svnSession";
import { getSession, useWorkspaceSelector } from "../lib/workspaceSession";

// 首次打开和打包表单直接占用正文，避免为没有内容的侧栏预留宽度。
export function pageHasSidebar(tool: string, empty = getSession().root === null, packing = svnSession.get().page === "patch") {
  return hasWorkbenchSidebar(tool) && !(tool === "files" && empty) && !(tool === "svn" && packing);
}

export function usePageSidebar(tool: string) {
  const empty = useWorkspaceSelector(s => s.root === null);
  const packing = useSyncExternalStore(svnSession.subscribe, () => tool === "svn" && svnSession.get().page === "patch");
  return pageHasSidebar(tool, empty, packing);
}
