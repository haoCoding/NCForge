import { useEffect, useRef, useState } from "react";
import { DockRegion } from "../workspace/WorkbenchDock";
import { Icon } from "../ui/icon";
import { Button } from "../ui/button";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { useReleaseEnvs } from "../../hooks/useReleaseEnvs";
import { useReleaseWait } from "../../hooks/useReleaseWait";
import { useReleaseDrop } from "../../hooks/useReleaseDrop";
import { useReleaseDraft } from "../../hooks/useReleaseDraft";
import { takeReleasePackage } from "../../lib/releaseJump";
import { releaseErrorText, type ReleaseEnvs } from "../../lib/release";
import { useViewActive } from "../../lib/viewActivity";
import { requestSettingsSection } from "../../lib/settingsJump";
import { baseName } from "../../lib/workspace";
import { toast } from "../ui/toast";
import { ReleaseWaitBanner } from "./ReleaseWaitBanner";
import { ReleaseRestartDialog } from "./ReleaseRestartDialog";
import { ReleaseHistory, type RecordFilter } from "./ReleaseHistory";
import { ReleaseStart, Steps } from "./ReleaseStart";
import { ReleaseForm } from "./ReleaseForm";
import { ReleaseReview, ReleaseResults } from "./ReleaseResults";
import "../../patch.css";
import "../../release.css";
import "./releaseWorkbench.css";

function settings() {
  requestSettingsSection("发版环境");
  window.dispatchEvent(new CustomEvent("ncforge-navigate", { detail: "settings" }));
}
function Toolbar({
  history,
  change,
  clear,
  disabled,
  config,
}: {
  config: ReleaseEnvs;
  history: boolean;
  change: (filter: RecordFilter | null) => void;
  clear?: () => void;
  disabled: boolean;
}) {
  const [menu, setMenu] = useState(false);
  const [restart, setRestart] = useState(false);
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menu) return;
    const outside = (e: PointerEvent) => {
      if (!host.current?.contains(e.target as Node)) setMenu(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", key);
    };
  }, [menu]);
  return (
    <header className="rw-bar">
      <div className="rw-tabs">
        <button className={!history ? "on" : ""} aria-pressed={!history} onClick={() => change(null)}>
          新建发版
        </button>
        <button className={history ? "on" : ""} aria-pressed={history} onClick={() => change({})}>
          发版记录
        </button>
      </div>
      <Button variant="ghost" onClick={settings} aria-label="发版环境设置">
        <Icon name="settings" />
        <span>发版环境设置</span>
      </Button>
      <div ref={host} className="rw-menu">
        <Button
          variant="ghost"
          size="icon"
          disabled={disabled}
          aria-expanded={menu}
          aria-label="更多操作"
          onClick={() => setMenu(!menu)}
        >
          <Icon name="more" size={20} />
        </Button>
        {menu && (
          <div>
            <Button
              variant="ghost"
              disabled={disabled}
              onClick={() => {
                setMenu(false);
                setRestart(true);
              }}
            >
              <Icon name="power" />
              单独重启测试环境
            </Button>
            {clear && (
              <Button variant="ghost" disabled={disabled} onClick={() => { setMenu(false); clear(); }}>
                <Icon name="trash" />
                清空补丁包
              </Button>
            )}
          </div>
        )}
      </div>
      {restart && <ReleaseRestartDialog envs={config.envs} onClose={() => setRestart(false)} />}
    </header>
  );
}
function Workbench({ config }: { config: ReleaseEnvs }) {
  const active = useViewActive();
  const [history, change] = useState<RecordFilter | null>(null);
  const [review, setReview] = useState(false);
  const [incoming, setIncoming] = useState("");
  const scroll = useRef<HTMLDivElement>(null);
  const draft = useReleaseDraft(config);
  const { rows, busy, picking, results, reset } = draft;
  const hasRows = rows.length > 0;
  const hover = useReleaseDrop(scroll, !history && !results && !review && !incoming && !busy && !picking, draft.add);
  const wait = useReleaseWait();
  useEffect(() => {
    if (!active) {
      setReview(false);
      return;
    }
    const path = takeReleasePackage();
    if (!path) return;
    change(null);
    if (busy || picking) {
      toast("当前发版正在处理，请完成后再添加补丁包。", "info");
      return;
    }
    if (hasRows && !results) setIncoming(path);
    else reset(path);
  }, [active, hasRows, results, busy, picking, reset]);
  useEffect(() => {
    if (scroll.current) scroll.current.scrollTop = 0;
  }, [history, hasRows, results]);
  const ask = () => setReview(true);
  return (
    <>
      <Toolbar
        config={config}
        history={!!history}
        change={change}
        disabled={busy || picking}
        clear={hasRows && !history && !results ? reset : undefined}
      />
      <ReleaseWaitBanner wait={wait.wait} onDismiss={wait.dismiss} onCancel={wait.cancel} />
      <div ref={scroll} className="rw-scroll">
        {history ? (
          <ReleaseHistory envs={config.envs} initial={history} />
        ) : (
          <main className="rw-main">
            <Steps issue={!!results?.some((r) => !r.ok)} at={results ? 3 : busy || review ? 2 : hasRows ? 1 : 0} />
            {results ? (
              <ReleaseResults draft={draft} view={(env) => change({ env })} review={ask} />
            ) : hasRows ? (
              <ReleaseForm draft={draft} envs={config.envs} hover={hover} review={ask} />
            ) : (
              <>
                {draft.error && (
                  <p className="rw-error" role="alert">
                    {draft.error}
                  </p>
                )}
                <ReleaseStart hover={hover} picking={picking} pick={() => void draft.pick()} />
                <ReleaseHistory envs={config.envs} view={change} />
              </>
            )}
          </main>
        )}
      </div>
      {active && review && <ReleaseReview draft={draft} close={() => setReview(false)} />}
      {active && incoming && (
        <ConfirmDialog
          title="用新补丁包替换当前草稿？"
          description={baseName(incoming)}
          confirmLabel="替换草稿"
          cancelLabel="保留原草稿"
          onCancel={() => setIncoming("")}
          onConfirm={() => {
            reset(incoming);
            setIncoming("");
          }}
        />
      )}
    </>
  );
}
export default function ReleaseTab() {
  const { data, error, refetch } = useReleaseEnvs();
  return (
    <DockRegion region="document">
      <div className="rw-page">
        {data?.envs.length ? (
          <Workbench config={data} />
        ) : error ? (
          <div className="rw-empty" role="alert">
            <p>{releaseErrorText(error)}</p>
            <Button onClick={() => void refetch()}>重试</Button>
          </div>
        ) : data ? (
          <div className="rw-empty">
            <Icon name="server" size={24} />
            <h2>先添加一个发版环境</h2>
            <p>配置服务器后，即可提交补丁包并查看发版进度。</p>
            <Button onClick={settings}>
              <Icon name="plus" />
              配置发版环境
            </Button>
          </div>
        ) : (
          <div className="rw-empty">正在加载发版环境…</div>
        )}
      </div>
    </DockRegion>
  );
}
