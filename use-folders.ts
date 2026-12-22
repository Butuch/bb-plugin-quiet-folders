import { useCallback, useEffect, useState } from "react";
import { useRealtime, useRealtimeConnectionState, useRpc } from "@get-bb/plugin-sdk/app";
import type { Folder } from "./folders";
import type { rpcContract } from "./server";

const NONE: Folder[] = [];

/** The saved folders, kept current across windows and devices. */
export function useFolders() {
  const rpc = useRpc<typeof rpcContract>();
  const connection = useRealtimeConnectionState();
  const [folders, setFolders] = useState(NONE);
  const [error, setError] = useState<string>();
  const load = useCallback(() => {
    rpc.call("load", null).then(
      (next) => {
        setFolders((now) => (JSON.stringify(now) === JSON.stringify(next) ? now : next));
        setError(undefined);
      },
      (cause: unknown) => setError(String(cause)),
    );
  }, [rpc]);
  useRealtime("changed", load);
  useEffect(() => {
    if (connection === "connected") load();
  }, [connection, load]);
  const save = useCallback(
    (next: Folder[]) => {
      setFolders(next);
      rpc.call("save", next).then(
        () => setError(undefined),
        (cause: unknown) => {
          load();
          setError(String(cause));
        },
      );
    },
    [rpc, load],
  );
  return { folders, save, error };
}
