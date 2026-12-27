import { useState } from "react";
import { useReleaseEnvs } from "./useReleaseEnvs";
import { useReleaseWait } from "./useReleaseWait";

/** 补丁页上发版连接器的全部状态。`envs` 为 null = 没配置发版环境，补丁页不出现任何发版入口。 */
export function useReleaseConnector() {
  const { data } = useReleaseEnvs();
  const wait = useReleaseWait();
  const [submitZip, setSubmitZip] = useState<string | null>(null);
  const envs = data && data.envs.length > 0 ? data : null;
  return { envs, wait, submitZip, setSubmitZip };
}

export type ReleaseConnector = ReturnType<typeof useReleaseConnector>;
