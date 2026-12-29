import { useOperationActive } from "../../lib/operations";
import { setPackageView, usePackageView } from "../../lib/treeViewPrefs";
import { TreeViewOptions } from "./TreeViewOptions";
import { Icon } from "../ui/icon";
import { Menu, MenuItem } from "../ui/Menu";
import { treeFilterFor, useTreeFilter } from "../../lib/treeFilter";
import { openImportDialog } from "../../lib/projectImport";
import "../../reading-tools.css";

type ViewMode = "problems" | "changes";
export function TreeHeader({ root, projectCount = 1, viewMode, onToggleMode, canCollapse, onCollapseAll, onCreateFile, onCreateDir }: {
  root: string;
  projectCount?: number;
  viewMode?: ViewMode | null;
  onToggleMode?: (mode: ViewMode) => void;
  canCollapse: boolean;
  onCollapseAll: () => void;
  onCreateFile: () => void;
  onCreateDir: () => void;
}) {
  const packageView = usePackageView();
  const switching = useOperationActive("workspace.switch");
  const filter = useTreeFilter(root);
  return <>
    <div className="wb-code-tree-heading">
      <h2 title={root}>工程文件</h2>
      <span className="wb-tree-scope" title="各工程均可编译、查看 SVN">{projectCount} 个工程</span>
      <div className="wb-pane-acts">
        <button type="button" className="wb-icon-btn" aria-label="全部折叠" title="全部折叠"
          disabled={switching || !canCollapse} onClick={onCollapseAll}><Icon name="collapseAll" size={16} /></button>
        <button type="button" className="wb-icon-btn" aria-label="过滤资源树入口" title="过滤文件名和包名" aria-expanded={filter.open} aria-pressed={!!filter.text}
          onClick={() => treeFilterFor(root).set({ open: !filter.open, ...(!filter.open ? {} : { text: "" }) })}><Icon name="filter" size={16} /></button>
        <Menu portal width="w-72" trigger={(open, toggle) => <button type="button" className="wb-icon-btn" aria-label="更多资源操作" title="资源树设置与新建" disabled={switching} aria-haspopup="menu" aria-expanded={open} onClick={toggle}><Icon name="more" size={16} /></button>}>
          {close => <>
            <MenuItem label="新建文件" icon="filePlus" onClick={() => { close(); onCreateFile(); }} />
            <MenuItem label="新建文件夹" icon="folderPlus" onClick={() => { close(); onCreateDir(); }} />
            <MenuItem label={projectCount > 1 ? "导入或管理工程…" : "导入工程…"} icon="folderPlus" onClick={() => { close(); openImportDialog(); }} />
            <div className="wb-menu-separator" role="separator" />
            <p className="wb-menu-caption">视图设置</p>
            <MenuItem label="文件视图" checked={!packageView} onClick={() => { close(); setPackageView(false); }} />
            <MenuItem label="包视图" checked={packageView} onClick={() => { close(); setPackageView(true); }} />
            {onToggleMode && <>
              <MenuItem label="只看问题" icon="alertTriangle" checked={viewMode === "problems"} onClick={() => { close(); onToggleMode("problems"); }} />
              <MenuItem label="只看改动" icon="gitBranch" checked={viewMode === "changes"} onClick={() => { close(); onToggleMode("changes"); }} />
            </>}
            <TreeViewOptions root={root} onClose={close} />
          </>}
        </Menu>
      </div>
    </div>
    {viewMode && <button type="button" className="wb-tree-active-filter" onClick={() => onToggleMode?.(viewMode)} title="清除筛选">
      {viewMode === "problems" ? "只看问题" : "只看改动"}<Icon name="close" size={16} />
    </button>}
  </>;
}
