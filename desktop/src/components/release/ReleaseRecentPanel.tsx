import { useState } from "react";
import { useIsFetching, useQueryClient } from "@tanstack/react-query";
import { Icon } from "../ui/icon";
import { ReleaseRestartDialog } from "./ReleaseRestartDialog";
import { ReleaseRecentGroup } from "./ReleaseRecentGroup";
import { RELEASE_RECENT_KEY } from "../../hooks/useReleaseRecent";
import type { ReleaseEnvs } from "../../lib/release";

/** 补丁页「最近发版」页签：所有环境按环境分组、只读，点单号展开行；右上角可重启测试环境。 */
export function ReleaseRecentPanel({ envs, onPickZip }: { envs: ReleaseEnvs; onPickZip: () => void }) {
  const [restarting, setRestarting] = useState(false);
  const queryClient = useQueryClient();
  const fetching = useIsFetching({ queryKey: RELEASE_RECENT_KEY }) > 0;
  return <>
    <div className="rl-panel-head">
      <span className="rl-hint">我在各环境提交的最近 10 张</span>
      <span className="pk-sp" />
      <button type="button" className="pk-btn" onClick={onPickZip}><Icon name="upload" size={16} />选择补丁包提交…</button>
      <button type="button" className="pk-btn" onClick={() => setRestarting(true)}><Icon name="power" size={16} />重启测试环境…</button>
      <button type="button" className="pk-btn" disabled={fetching} onClick={() => void queryClient.refetchQueries({ queryKey: RELEASE_RECENT_KEY })}>
        <Icon name="refresh" size={16} className={fetching ? "animate-spin" : undefined} />刷新</button>
    </div>
    <div className="rl-panel">
      {envs.envs.map((env) => <ReleaseRecentGroup key={env.id} env={env} />)}
    </div>
    {restarting && <ReleaseRestartDialog envs={envs.envs} onClose={() => setRestarting(false)} />}
  </>;
}
