import type { ReleaseDraft } from "../../hooks/useReleaseDraft";
import { baseName } from "../../lib/workspace";
import { Button } from "../ui/button";
import { Icon } from "../ui/icon";
import { ConfirmDialog } from "../ui/ConfirmDialog";

/** 环境没有生产标记，不能从名称推断安全性。所有提交都列出实际分组供用户核对。 */
export function ReleaseReview({ draft, close }: { draft: ReleaseDraft; close: () => void }) {
  const { targets, sending, results, restart } = draft;
  return (
    <ConfirmDialog
      title={results ? "仅重试以下环境？" : "确认提交发版？"}
      variant={restart ? "destructive" : "default"}
      description={
        restart ? "本次还会请求上线并重启测试环境。请核对服务器和补丁包。" : "请核对目标服务器和补丁包，尤其是生产环境。"
      }
      confirmDisabled={!!draft.problem || !targets.length}
      cancelLabel="返回检查"
      confirmLabel={results ? "确认重试" : "确认提交"}
      onCancel={close}
      onConfirm={() => {
        close();
        void draft.submit();
      }}
    >
      <div className="rw-verify">
        {targets.map((e) => (
          <section key={e.id}>
            <b>{e.name}</b>
            <small>{e.url}</small>
            {sending
              .filter((r) => r.envId === null || r.envId === e.id)
              .map((r) => (
                <p key={r.path} title={r.path}>
                  <Icon name="package" />
                  {baseName(r.path)}
                </p>
              ))}
          </section>
        ))}
      </div>
    </ConfirmDialog>
  );
}

export function ReleaseResults({
  draft,
  view,
  review,
}: {
  draft: ReleaseDraft;
  view: (env?: string) => void;
  review: () => void;
}) {
  const { results, busy, problem, error, sending } = draft;
  if (!results) return null;
  const passed = results.filter((r) => r.ok).length;
  const ok = passed === results.length;
  const unknown = results.some((r) => r.uncertain);
  return (
    <section className="rw-result" aria-live="polite">
      <div className={"rw-symbol" + (!ok ? " warn" : "")}>
        <Icon name={ok ? "check" : "alertTriangle"} size={24} />
      </div>
      <h2>{ok ? "发版单已提交" : passed ? "部分环境已提交" : unknown ? "提交结果待确认" : "提交失败"}</h2>
      <p>
        {unknown
          ? "待确认的环境可能已建单，请先查看发版记录，避免重复提交。"
          : ok
            ? "已向 " + passed + " 个环境提交，审批和上线进度请查看发版记录。"
            : "仅可重试明确提交失败的环境。"}
      </p>
      <div className="rw-list">
        {results.map((r) => (
          <button key={r.envId} className="rw-receipt" disabled={busy || (!r.ok && !r.uncertain)} onClick={() => view(r.envId)}>
            <b>{r.name}</b>
            <span className="rw-status" data-tone={r.ok ? "ok" : r.uncertain ? "warn" : "bad"}>
              <i />
              {r.ok ? "已提交" : r.uncertain ? "待确认" : "提交失败"}
            </span>
            <span>{r.msg}</span>
            {(r.ok || r.uncertain) && <Icon name="chevronRight" />}
          </button>
        ))}
      </div>
      {(error || problem) && (
        <p role="alert" className="rw-error">
          {problem || error}
        </p>
      )}
      <div className="rw-actions">
        <Button variant="outline" disabled={busy} onClick={() => view()}>
          查看发版记录
        </Button>
        <Button variant={sending.length ? "outline" : "default"} onClick={() => draft.reset()} disabled={busy}>
          继续发版
        </Button>
        {!!sending.length && (
          <Button isLoading={busy} disabled={!!problem} onClick={review}>
            仅重试失败环境
          </Button>
        )}
      </div>
    </section>
  );
}
