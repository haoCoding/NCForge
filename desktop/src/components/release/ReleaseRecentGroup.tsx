import { useState } from "react";
import { Icon } from "../ui/icon";
import { useReleaseRecent } from "../../hooks/useReleaseRecent";
import { releaseErrorText, statusTone, type Bill, type ReleaseEnv } from "../../lib/release";

function BillRows({ bill }: { bill: Bill }) {
  if (bill.rows.length === 0) return <p className="rl-hint">这张单子没有补丁行</p>;
  return <table className="rl-table">
    <colgroup><col style={{ width: 44 }} /><col /><col style={{ width: 80 }} /><col style={{ width: 64 }} /><col style={{ width: 76 }} /><col style={{ width: "28%" }} /></colgroup>
    <thead><tr><th>行号</th><th>补丁包</th><th>问题单号</th><th>测试人</th><th>执行状态</th><th>失败原因</th></tr></thead>
    <tbody>{bill.rows.map((row, i) => <tr key={`${i}-${row.crowno}`}>
      <td>{row.crowno}</td><td className="rl-file">{row.files}</td><td>{row.questionid}</td><td>{row.tester}</td>
      <td><span className="rl-tag" data-tone={statusTone(row.state)}>{row.state}</span></td>
      <td className={row.failreason ? "rl-error" : undefined}>{row.failreason || "—"}</td>
    </tr>)}</tbody>
  </table>;
}

/** 「最近发版」里一个环境的一组：各自查询、各自展开——不同环境的单号可能相同。 */
export function ReleaseRecentGroup({ env }: { env: ReleaseEnv }) {
  const recent = useReleaseRecent(env);
  const [open, setOpen] = useState<string | null>(null);
  const bills = recent.data ?? [];
  const updated = recent.dataUpdatedAt ? new Date(recent.dataUpdatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";
  return <section aria-label={`环境 ${env.name}`}>
    <div className="rl-group-head"><b>{env.name}</b>{updated && <span className="rl-hint">{updated} 更新</span>}
      {recent.isFetching && <Icon name="refresh" size={16} className="animate-spin" />}</div>
    {!env.hasSecret ? <div className="rl-empty">还没有设置个人密钥，到设置 · 发版环境里填写后再查</div>
      : recent.error ? <div className="rl-result" data-tone="bad" role="alert" style={{ margin: 12 }}>
        <Icon name="alertTriangle" size={16} /><span>查询失败：{releaseErrorText(recent.error)}</span></div>
      : recent.isPending ? <div className="rl-empty">正在查询…</div>
      : bills.length === 0 ? <div className="rl-empty">这个环境还没有我提交的发版单</div>
      : bills.map((bill) => <div key={bill.vbillcode} className="rl-bill">
        <button type="button" className="rl-bill-head" aria-expanded={open === bill.vbillcode}
          onClick={() => setOpen(open === bill.vbillcode ? null : bill.vbillcode)}>
          <Icon name={open === bill.vbillcode ? "chevronDown" : "chevronRight"} size={16} />
          <code>{bill.vbillcode}</code><span className="rl-tag" data-tone={statusTone(bill.status)}>{bill.status}</span>
          <span className="rl-bill-memo" title={bill.memo}>{bill.memo}</span><span className="rl-hint">{bill.time}</span>
        </button>
        {open === bill.vbillcode && <div className="rl-bill-body"><BillRows bill={bill} /></div>}
      </div>)}
  </section>;
}
