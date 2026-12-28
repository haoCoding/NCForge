import { useQueries, useQuery } from "@tanstack/react-query";
import { releaseRecent, type Bill, type ReleaseEnv } from "../lib/release";
import { useAppHidden } from "../lib/appVisibility";

export const RELEASE_RECENT_KEY = ["release-recent"] as const;

/**
 * 一个环境的「最近发版」：只在页签挂载且窗口可见时取，切回页签或手动刷新才再取；不轮询。
 * 每次查询都是一次签名请求，服务端要查库，所以不跟随窗口聚焦自动重取；没设密钥的环境不查。
 */
function recentQuery(env: ReleaseEnv, hidden: boolean) {
  return {
    // 编辑环境仍保留 id，切换服务器或账号后不能短暂显示旧账号的发版单。
    queryKey: [...RELEASE_RECENT_KEY, env.id, env.url, env.user],
    queryFn: () => releaseRecent(env.id),
    enabled: !hidden && env.hasSecret,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
    retry: false,
  };
}

export function useReleaseRecent(env: ReleaseEnv) {
  return useQuery<Bill[]>(recentQuery(env, useAppHidden()));
}

export function useReleaseRecords(envs: ReleaseEnv[]) {
  const hidden = useAppHidden();
  return useQueries({ queries: envs.map(env => recentQuery(env, hidden)) });
}
