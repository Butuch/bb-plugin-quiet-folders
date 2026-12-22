// Draws folder headers inside bb's sidebar list. bb still renders every project and thread.
import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  experimental_resolveThreadStatus as resolveThreadStatus,
  experimental_ThreadStatusGlyph as ThreadStatusGlyph,
  experimental_usePluginId as usePluginId,
  experimental_useSidebarThreads as useSidebarThreads,
  useBbContext,
  useBbNavigate,
} from "@get-bb/plugin-sdk/app";
import type { Folder } from "./folders";
import { buildCss } from "./styles";
import { useFolders } from "./use-folders";

const PROJECT = '[data-sidebar-visibility-group^="project:"]';

/** Which folders are closed is remembered per device, not on the server. */
function readClosed(key: string): ReadonlySet<string> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    return new Set(Array.isArray(value) ? value : []);
  } catch {
    return new Set();
  }
}

/** Opening a thread opens its folder in this window; the remembered state stays. */
function useClosed(key: string, active: string | undefined, visit: string) {
  const [saved, setSaved] = useState(() => readClosed(key));
  const [revealed, setRevealed] = useState<string>();
  useEffect(() => setRevealed(active), [active, visit]);
  const closed = useMemo(() => new Set([...saved].filter((id) => id !== revealed)), [saved, revealed]);
  const toggle = useCallback(
    (id: string) => {
      const next = new Set(saved);
      if (closed.has(id)) next.delete(id);
      else next.add(id);
      setRevealed(undefined);
      setSaved(next);
      try {
        localStorage.setItem(key, JSON.stringify([...next]));
      } catch {
        // Storage is off: the folder stays closed until this window reloads.
      }
    },
    [key, saved, closed],
  );
  return { closed, toggle };
}

/** Keeps one empty element per folder inside bb's list and reports which projects are listed. */
function useHeaderHosts(folders: readonly Folder[], pluginId: string) {
  const [hosts, setHosts] = useState<ReadonlyMap<string, HTMLElement>>(new Map());
  const [listed, setListed] = useState("");
  useEffect(() => {
    const next = new Map(
      folders.map((folder) => {
        const host = document.createElement("div");
        host.dataset.quietFolder = folder.id;
        host.dataset.bbPluginRoot = "";
        host.dataset.bbPlugin = pluginId;
        return [folder.id, host] as const;
      }),
    );
    setHosts(next);
    if (folders.length === 0) return;
    let frame = 0;
    const sync = () => {
      frame = 0;
      const groups = [...document.querySelectorAll<HTMLElement>(PROJECT)];
      const list = groups[0]?.parentElement;
      const ids = groups.map((group) => group.dataset.sidebarVisibilityGroup!.slice("project:".length));
      for (const folder of folders) {
        const host = next.get(folder.id)!;
        if (!list || !folder.projects.some((id) => ids.includes(id))) host.remove();
        else if (host.parentElement !== list) list.append(host);
      }
      setListed(ids.join(" "));
    };
    const observer = new MutationObserver(() => {
      frame ||= requestAnimationFrame(sync);
    });
    observer.observe(document.body, { childList: true, subtree: true });
    sync();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      for (const host of next.values()) host.remove();
    };
  }, [folders, pluginId]);
  return { hosts, listed: useMemo(() => new Set(listed.split(" ")), [listed]) };
}

export function SidebarFolders() {
  const pluginId = usePluginId();
  const { folders } = useFolders();
  const { projectId, threadId } = useBbContext();
  const { threads } = useSidebarThreads();
  const navigate = useBbNavigate();
  // A pinned thread is already visible at the top, so it does not open a folder.
  const pinned = threads.some((thread) => thread.id === threadId && thread.isPinned);
  const active = folders.find((folder) => !pinned && projectId !== null && folder.projects.includes(projectId));
  const { closed, toggle } = useClosed(`${pluginId}:closed`, active?.id, `${projectId} ${threadId}`);
  const { hosts, listed } = useHeaderHosts(folders, pluginId);

  useEffect(() => {
    const style = document.createElement("style");
    style.dataset.bbPlugin = pluginId;
    style.textContent = buildCss(folders, closed);
    document.head.append(style);
    return () => style.remove();
  }, [folders, closed, pluginId]);

  return folders.map((folder) => {
    const host = hosts.get(folder.id);
    if (!host) return null;
    const isClosed = closed.has(folder.id);
    const status = resolveThreadStatus({
      thread: null,
      hiddenThreads: isClosed
        ? threads.filter((t) => !t.isPinned && !t.isHidden && !t.isArchived && folder.projects.includes(t.projectId))
        : [],
      hasUnsubmittedDraft: false,
      rowStatus: null,
    });
    return createPortal(
      <>
        <button type="button" className="toggle" aria-expanded={!isClosed} onClick={() => toggle(folder.id)}>
          <span className="name">{folder.name}</span>
          <svg className="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m9 18 6-6-6-6" />
          </svg>
          {isClosed ? (
            <>
              <span className="count">{folder.projects.filter((id) => listed.has(id)).length}</span>
              <ThreadStatusGlyph indicator={status.indicator} rowStatus={status.rowStatus} />
            </>
          ) : null}
        </button>
        <button type="button" className="edit" aria-label={`Edit folder ${folder.name}`} onClick={() => navigate.experimental_toSettings()}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
          </svg>
        </button>
      </>,
      host,
      folder.id,
    );
  });
}
