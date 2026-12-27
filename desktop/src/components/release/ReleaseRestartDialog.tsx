import { useState } from "react";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { releaseErrorText, releaseRestart, type ReleaseEnv } from "../../lib/release";
import { toast } from "../ui/toast";

/**
 * 重启勾选的测试环境（默认一个不勾，免得顺手重启了别人正在用的环境）。是否允许由服务端决定，
 * 客户端不按环境名猜；确认后各环境一起重启，进度看补丁页顶部的等待横幅。
 */
export function ReleaseRestartDialog({ envs, onClose }: { envs: ReleaseEnv[]; onClose: () => void }) {
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const restart = async () => {
    setBusy(true);
    try {
      const results = await releaseRestart(envs.filter((e) => picked.includes(e.id)).map((e) => e.id));
      const text = results.map((r) => `【${r.name}】${r.ok ? r.msg || "已发出重启命令" : `重启失败：${r.msg}`}`).join("\n");
      toast(text, results.every((r) => r.ok) ? "success" : "error");
      onClose();
    } catch (e) {
      toast(`重启失败：${releaseErrorText(e)}`, "error");
      setBusy(false);
    }
  };
  const toggle = (id: string, on: boolean) => setPicked((prev) => on ? [...prev, id] : prev.filter((p) => p !== id));
  return <ConfirmDialog open title="重启测试环境？" variant="destructive" confirmLabel={busy ? "重启中…" : "重启"} confirmDisabled={busy || picked.length === 0}
    description="会用服务端配置的脚本停止并重新启动 NC，期间测试环境不可用。有发版行正在执行时服务端会拒绝。"
    onCancel={onClose} onConfirm={() => void restart()}>
    <div className="rl-field" role="group" aria-label="重启哪些环境"><span>重启哪些环境</span>
      {envs.map((env) => <label key={env.id} className="rl-check">
        <input type="checkbox" checked={picked.includes(env.id)} disabled={busy || !env.hasSecret}
          onChange={(e) => toggle(env.id, e.target.checked)} />{env.name}
        {!env.hasSecret && <span className="rl-hint">（还没设置个人密钥）</span>}
      </label>)}
    </div>
  </ConfirmDialog>;
}
