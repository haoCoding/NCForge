import { useQuery } from "@tanstack/react-query";
import { releaseRecent, type Bill, type ReleaseEnv } from "../lib/release";
import { useAppHidden } from "../lib/appVisibility";

export const RELEASE_RECENT_KEY = ["release-recent"] as const;

/**
 * 一个环境的「最近发版」：只在页签挂载且窗口可见时取，切回页签或手动刷新才再取；不轮询。
 * 每次查询都是一次签名请求，服务端要查库，所以不跟随窗口聚焦自动重取；没设密钥的环境不查。
 */
export function useReleaseRecent(env: ReleaseEnv) {
  const hidden = useAppHidden();
  return useQuery<Bill[]>({
    queryKey: [...RELEASE_RECENT_KEY, env.id],
    queryFn: () => releaseRecent(env.id),
    enabled: !hidden && env.hasSecret,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
    retry: false,
  });
}
