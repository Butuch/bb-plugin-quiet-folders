// Stores the folder list in bb's own database and tells open windows when it changes.
// Nothing else runs on the server: no files, no processes, no network.
import { defineRpcContract, type BbPluginApi } from "@get-bb/plugin-sdk";
import { parseFolders, type Folder } from "./folders";

/** A bb RPC schema (Standard Schema) around a plain function, so no library is needed. */
function schema<T>(parse: (value: unknown) => T) {
  return {
    "~standard": {
      version: 1 as const,
      vendor: "quiet-folders",
      types: undefined as unknown as { input: T; output: T },
      validate: (value: unknown) => {
        try {
          return { value: parse(value) };
        } catch (error) {
          return { issues: [{ message: error instanceof Error ? error.message : "Invalid value" }] };
        }
      },
    },
  };
}

const nothing = schema((): null => null);
const list = schema<Folder[]>(parseFolders);

export const rpcContract = defineRpcContract({
  load: { input: nothing, output: list },
  save: { input: list, output: list },
});

export default function plugin(bb: BbPluginApi) {
  bb.rpc.register(rpcContract, {
    load: async () => (await bb.storage.kv.get<Folder[]>("folders")) ?? [],
    save: async (folders) => {
      await bb.storage.kv.set("folders", folders);
      bb.realtime.publish("changed", null);
      return folders;
    },
  });
}
