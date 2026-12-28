import { newReleaseRow, type ReleaseEnvResult, type ReleaseRow } from "./release";
import { baseName, filePathKey } from "./workspace";

export function addPackages(rows: ReleaseRow[], paths: string[], replace?: number): ReleaseRow[] {
  if (!paths.length) return rows;
  const invalid = paths.find((path) => !/\.zip$/i.test(path));
  if (invalid !== undefined) throw new Error(`请选择 ZIP 格式的补丁包：${baseName(invalid)}`);
  const seen = new Set(rows.filter((_, i) => i !== replace).map((row) => filePathKey(row.path)));
  const fresh = paths
    .filter((path) => {
      const key = filePathKey(path);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map(newReleaseRow);
  if (!fresh.length) throw new Error("这个补丁包已添加。");
  if (replace === undefined) return [...rows, ...fresh];
  return rows.map((row, i) => (i === replace ? { ...fresh[0], envId: row.envId } : row));
}

export function draftMemo(rows: ReleaseRow[]): string {
  return rows
    .map((row) =>
      baseName(row.path)
        .replace(/^\d+_/, "")
        .replace(/(_\d{8})?\.zip$/i, ""),
    )
    .join("，");
}

/** 保留包的顺序。重试绝不能沿用「所有环境」，新加的环境和已建单的环境都不能再次收到补丁。 */
export function retryRows(rows: ReleaseRow[], results: ReleaseEnvResult[]): ReleaseRow[] {
  const failed = results.filter((result) => !result.ok && !result.uncertain);
  return rows.flatMap((row) =>
    failed.filter((r) => row.envId === null || row.envId === r.envId).map((r) => ({ ...row, envId: r.envId })),
  );
}
