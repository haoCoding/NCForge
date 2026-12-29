import { useState, useEffect, useRef } from "react";
import type { ReleaseDraft } from "../../hooks/useReleaseDraft";
import type { ReleaseEnv } from "../../lib/release";
import { ReleasePackages } from "./ReleasePackages";
import { Icon } from "../ui/icon";
import { Button } from "../ui/button";

export function ReleaseForm({
  draft,
  envs,
  hover,
  review,
}: {
  draft: ReleaseDraft;
  envs: ReleaseEnv[];
  hover: boolean;
  review: () => void;
}) {
  const [more, setMore] = useState(false);
  const options = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (more) options.current?.scrollIntoView?.({ block: "nearest" });
  }, [more]);
  const { rows, targets, serial, restart, busy, picking, patch, memo, reset, problem, error } = draft;
  return (
    <fieldset className="rw-form" disabled={busy || picking}>
      <div className="rw-form-body">
      <ReleasePackages draft={draft} envs={envs} hover={hover} />
      <h3>
        <label htmlFor="rw-memo">发版说明</label>
      </h3>
      <textarea id="rw-memo" placeholder="这次发版改了什么？" value={memo} onChange={(e) => patch({ memo: e.target.value })} />
      <button className="rw-more" aria-expanded={more} onClick={() => setMore(!more)}>
        <Icon name={more ? "chevronDown" : "chevronRight"} />
        更多选项
        <small>
          {serial ? "按顺序发送" : "同时发送"} · {restart ? "发版后重启" : "不重启"}
        </small>
      </button>
      {more && (
        <div className="rw-options" ref={options}>
          <div>
            发送方式
            <label>
              <input name="rw-mode" type="radio" checked={!serial} onChange={() => patch({ serial: false })} />
              同时发送
            </label>
            <label>
              <input name="rw-mode" type="radio" checked={serial} onChange={() => patch({ serial: true })} />
              按顺序发送
            </label>
          </div>
          <label>
            <input type="checkbox" checked={restart} onChange={(e) => patch({ restart: e.target.checked })} />
            打完补丁后上线并重启测试环境
          </label>
          {restart && <small>重启期间测试环境不可用，生产环境会拒绝重启请求。</small>}
        </div>
      )}
      </div>
      <footer className="rw-line">
        {(problem || error) && (
          <p role="alert" className="rw-error">
            {problem || error}
          </p>
        )}
        <span>
          {rows.length} 个补丁包 · {targets.length} 个环境
        </span>
        <Button variant="ghost" onClick={() => reset()}>
          清空
        </Button>
        <Button size="lg" disabled={!targets.length || !!problem} isLoading={busy} loadingText="提交中" onClick={review}>
          <Icon name="upload" />
          下一步，核对环境{targets.length > 1 ? "（" + targets.length + "）" : ""}
        </Button>
      </footer>
    </fieldset>
  );
}
