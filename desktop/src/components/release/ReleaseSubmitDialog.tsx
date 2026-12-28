import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Modal } from "../ui/Modal";
import { DialogHeader, DialogTitle } from "../ui/dialog";
import { Button } from "../ui/button";
import { Icon } from "../ui/icon";
import { ReleaseRowsTable } from "./ReleaseRowsTable";
import { pickFile } from "../../lib/filePicker";
import { baseName, dirName, filePathKey } from "../../lib/workspace";
import { errorToast } from "../../lib/errorToast";
import { RELEASE_RECENT_KEY } from "../../hooks/useReleaseRecent";
import { RELEASE_ENVS_KEY } from "../../hooks/useReleaseEnvs";
import {
  newReleaseRow, releaseErrorText, releaseResultLine, releaseSubmit, releaseTargets,
  type ReleaseEnvResult, type ReleaseEnvs, type ReleaseRow,
} from "../../lib/release";

/**
 * 提交发版。第一行是刚出的包，每行选「部署到」；每个环境只收选了它或「所有环境」的行。
 * 提交中全部输入禁用；全部成功换成结果页，部分成功保留表格并提醒别在已成功的环境重复建单。
 */
export function ReleaseSubmitDialog({ zipPath, envs, onClose, onShowRecent }: {
  zipPath: string;
  envs: ReleaseEnvs;
  onClose: () => void;
  onShowRecent: () => void;
}) {
  const [rows, setRows] = useState<ReleaseRow[]>(() => [newReleaseRow(zipPath)]);
  const [memo, setMemo] = useState("");
  const [restart, setRestart] = useState(false);
  const [serial, setSerial] = useState(envs.serial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState<ReleaseEnvResult[] | null>(null);
  const queryClient = useQueryClient();
  const targets = releaseTargets(envs.envs, rows);

  const addZip = async () => {
    try {
      const path = await pickFile({ title: "选择要一起提交的补丁包", extensions: ["zip"], defaultPath: dirName(zipPath) });
      if (!path) return;
      if (!path.toLowerCase().endsWith(".zip")) return setError(`只能提交 zip 补丁包：${baseName(path)}`);
      setRows((prev) => prev.some((r) => filePathKey(r.path) === filePathKey(path)) ? prev : [...prev, newReleaseRow(path)]);
    } catch (e) {
      errorToast("打开文件选择框", e);
    }
  };
  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      setResults(await releaseSubmit(memo, restart, serial, rows));
      void queryClient.invalidateQueries({ queryKey: RELEASE_RECENT_KEY });
      // 后端已记住发送方式，下次打开对话框要拿到新值
      void queryClient.invalidateQueries({ queryKey: RELEASE_ENVS_KEY });
    } catch (e) {
      // 后端在发出任何请求之前校验完全部环境、密钥与补丁包，抛错就是一个都没发
      setError(`提交失败：${releaseErrorText(e)}`);
    } finally {
      setBusy(false);
    }
  };
  const allOk = results !== null && results.every((r) => r.ok);
  const resultText = results?.map(releaseResultLine).join("\n") ?? "";

  return <Modal open onClose={busy ? () => {} : onClose} closeOnOverlay={false} ariaLabel="提交发版"
    className="w-[var(--w-modal-lg)] rounded-[var(--r-card)] modal-surface p-5">
    <DialogHeader><DialogTitle>提交发版</DialogTitle>
      <Button variant="ghost" size="icon" aria-label="关闭" disabled={busy} onClick={onClose}><Icon name="close" size={16} /></Button>
    </DialogHeader>
    {allOk ? <>
      <div className="rl-result" data-tone="ok" role="status"><Icon name="check" size={16} /><span>{resultText}</span></div>
      <p className="rl-hint" style={{ marginTop: 10 }}>如果发出了重启命令，进度会显示在补丁页顶部，可以关闭本窗口。</p>
      <div className="rl-foot"><Button variant="outline" onClick={onShowRecent}>查看最近发版</Button><Button onClick={onClose}>关闭</Button></div>
    </> : <>
      <div className="rl-form">
        <ReleaseRowsTable envs={envs.envs} rows={rows} busy={busy} retrying={results !== null} onAdd={() => void addZip()}
          onChange={(i, patch) => setRows((prev) => prev.map((r, j) => (j === i ? { ...r, ...patch } : r)))}
          onRemove={(i) => setRows((prev) => prev.filter((_, j) => j !== i))} />
        <label className="rl-field"><span>发版说明</span>
          <textarea className="rl-control" value={memo} disabled={busy} placeholder="这次发版改了什么" onChange={(e) => setMemo(e.target.value)} /></label>
        <div className="rl-modes" role="radiogroup" aria-label="发送方式"><span className="rl-hint">发送方式</span>
          <label className="rl-check"><input type="radio" name="rl-mode" checked={!serial} disabled={busy} onChange={() => setSerial(false)} />同时发</label>
          <label className="rl-check"><input type="radio" name="rl-mode" checked={serial} disabled={busy} onChange={() => setSerial(true)} />按顺序发</label>
          <span className="rl-hint">将发往：{targets.map((e) => e.name).join("、") || "无"}</span>
        </div>
        <label className="rl-check"><input type="checkbox" checked={restart} disabled={busy} onChange={(e) => setRestart(e.target.checked)} />
          <span>打完补丁后发版上线并重启测试环境<small>是否允许重启由服务端决定，生产环境会拒绝；重启期间可以继续工作，完成后弹通知</small></span></label>
        {error && <div className="rl-result" data-tone="bad" role="alert"><Icon name="alertTriangle" size={16} /><span>{error}</span></div>}
        {results && <div className="rl-result" data-tone="bad" role="alert"><Icon name="alertTriangle" size={16} />
          <span>{resultText}{"\n"}补丁表格已保留：直接再提交会在已成功的环境重复建单，请先把「部署到」改成未成功的环境，或移除已发完的补丁</span></div>}
      </div>
      <div className="rl-foot">{results && <Button variant="outline" disabled={busy} onClick={onShowRecent}>查看最近发版</Button>}
        <Button variant="outline" disabled={busy} onClick={onClose}>取消</Button>
        <Button isLoading={busy} loadingText={serial ? "按顺序上传中" : "上传中"} disabled={targets.length === 0} onClick={() => void submit()}>
          <Icon name="upload" size={16} />提交</Button></div>
    </>}
  </Modal>;
}
