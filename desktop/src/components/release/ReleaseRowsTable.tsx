import { Button } from "../ui/button";
import { Icon } from "../ui/icon";
import { baseName } from "../../lib/workspace";
import { ALL_ENVS_LABEL, type ReleaseEnv, type ReleaseRow } from "../../lib/release";

/** 首次提交保留刚出的包。重试时首包可能已发完，允许移除，但至少留一行。 */
export function ReleaseRowsTable({ envs, rows, busy, retrying, onChange, onRemove, onAdd }: {
  envs: ReleaseEnv[];
  rows: ReleaseRow[];
  busy: boolean;
  retrying: boolean;
  onChange: (index: number, patch: Partial<ReleaseRow>) => void;
  onRemove: (index: number) => void;
  onAdd: () => void;
}) {
  return <div className="rl-field">
    <span>补丁包（{rows.length}）</span>
    <table className="rl-table">
      <colgroup><col /><col style={{ width: 116 }} /><col style={{ width: 92 }} /><col style={{ width: 84 }} /><col style={{ width: 130 }} /><col style={{ width: 32 }} /></colgroup>
      <thead><tr><th>文件</th><th>部署到</th><th>问题清单号</th><th>测试人</th><th>备注</th><th /></tr></thead>
      <tbody>{rows.map((row, i) => <tr key={row.path}>
        <td className="rl-file" title={row.path}>{baseName(row.path)}</td>
        <td><select className="rl-control" aria-label="部署到" value={row.envId ?? ""} disabled={busy}
          onChange={(e) => onChange(i, { envId: e.target.value || null })}>
          <option value="">{ALL_ENVS_LABEL}</option>
          {envs.map((env) => <option key={env.id} value={env.id}>{env.name}</option>)}
        </select></td>
        <td><input className="rl-control" aria-label="问题清单号" value={row.questionid} disabled={busy} spellCheck={false}
          onChange={(e) => onChange(i, { questionid: e.target.value })} /></td>
        <td><input className="rl-control" aria-label="测试人" value={row.tester} disabled={busy}
          onChange={(e) => onChange(i, { tester: e.target.value })} /></td>
        <td><input className="rl-control" aria-label="备注" value={row.note} disabled={busy}
          onChange={(e) => onChange(i, { note: e.target.value })} /></td>
        <td>{rows.length > 1 && (i > 0 || retrying) && <Button variant="ghost" size="icon" aria-label={`移除 ${baseName(row.path)}`} disabled={busy} onClick={() => onRemove(i)}>
          <Icon name="trash" size={16} />
        </Button>}</td>
      </tr>)}</tbody>
    </table>
    <div className="rl-add">
      <button type="button" className="pk-link" disabled={busy} onClick={onAdd}><Icon name="plus" size={16} />添加已有补丁包…</button>
      <span className="rl-hint">默认带刚出的这一包；可从输出目录再选几个 zip</span>
    </div>
  </div>;
}
