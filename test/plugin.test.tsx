import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { act, fireEvent, within } from "@testing-library/react";
import { createFakePluginHost } from "@get-bb/plugin-sdk/testing";
import { loadPluginApp, renderSlot } from "@get-bb/plugin-sdk/testing/app";
import { afterEach, beforeEach, expect, test } from "vitest";
import { parseFolders, type Folder } from "../folders";
import plugin from "../server";

const FOLDERS: Folder[] = [
  { id: "work", name: "Work", color: "violet", projects: ["proj_a", "proj_b"] },
  { id: "home", name: "Home", color: "teal", projects: ["proj_c"] },
];
const PROJECTS = ["proj_x", "proj_a", "proj_b", "proj_c"];
const THREAD = '<div data-sidebar-windowed-item=""><a data-sidebar-thread-id="t">t</a></div>';
const OFFSCREEN = '<div data-sidebar-windowed-item="" style="height:30px"></div>';

let list: HTMLElement;
let slot: any;
const settle = () => act(async () => void (await new Promise((done) => setTimeout(done, 50))));
function mountList(ids: string[], bodies: Record<string, string> = {}) {
  const rows = ids.map((id) => `<div data-sidebar-visibility-group="project:${id}"><div data-sidebar-project-id="${id}"><div data-sidebar-rename-row=""><div data-sidebar-sticky-tier="label">${id}</div><div class="threads">${bodies[id] ?? "No threads"}</div></div></div></div>`);
  document.body.innerHTML = `<div><div data-sidebar-visibility-group="pinned"></div>${rows.join("")}<div data-sidebar-visibility-group="threads"></div></div>`;
  list = document.body.firstElementChild as HTMLElement;
}
const group = (id: string) => list.querySelector<HTMLElement>(`[data-sidebar-visibility-group="project:${id}"]`)!;
const visible = (element: Element) => getComputedStyle(element).display !== "none";
const toggle = (id: string) => list.querySelector<HTMLElement>(`[data-quiet-folder="${id}"] .toggle`);
async function start(folders: Folder[], options: any = {}) {
  const app: any = await loadPluginApp(() => import("../app"));
  slot = renderSlot((app.experimental_appOverlays ?? app.appOverlays)[0], {}, { rpc: { load: () => folders, save: (x: any) => x }, ...options } as any);
  await settle();
}
beforeEach(() => localStorage.clear());
afterEach(() => { slot?.lifecycle.unmount(); slot = undefined; document.body.innerHTML = ""; });

test("folders and their projects are in order, loose projects stay on top", async () => {
  mountList(PROJECTS);
  await start(FOLDERS);
  const order = [...list.children].map((e: any) => [e.dataset.sidebarVisibilityGroup ?? e.dataset.quietFolder, Number(getComputedStyle(e).order || 0)] as const);
  expect([...order].sort((a, b) => a[1] - b[1]).map(([id]) => id)).toEqual(["pinned", "project:proj_x", "work", "project:proj_a", "project:proj_b", "home", "project:proj_c", "threads"]);
});
test("without folders bb's list is untouched", async () => {
  mountList(PROJECTS);
  const before = document.body.innerHTML;
  await start([]);
  expect(document.body.innerHTML.startsWith(before)).toBe(true);
  expect(document.querySelector("style[data-bb-plugin]")?.textContent ?? "").toBe("");
});
test("only projects without threads collapse to one line, off-screen threads count", async () => {
  mountList(PROJECTS, { proj_a: THREAD, proj_b: OFFSCREEN });
  await start(FOLDERS);
  expect(["proj_c", "proj_a", "proj_b"].map((id) => visible(group(id).querySelector(".threads")!))).toEqual([false, true, true]);
});
test("closing a folder hides only its projects and is remembered", async () => {
  mountList(PROJECTS);
  await start(FOLDERS);
  fireEvent.click(toggle("work")!);
  expect(PROJECTS.map((id) => visible(group(id)))).toEqual([true, false, false, true]);
  expect(toggle("work")!.textContent).toContain("2");
  expect(Object.values(localStorage)).toEqual(['["work"]']);
});
test("opening a thread opens its folder without changing what is remembered", async () => {
  mountList(PROJECTS);
  localStorage.setItem("test-plugin:closed", '["home"]');
  await start(FOLDERS, { context: { projectId: "proj_c", threadId: "t" } });
  expect(visible(group("proj_c"))).toBe(true);
  expect(localStorage.getItem("test-plugin:closed")).toBe('["home"]');
});
test("survives bb redrawing or renaming its markup, and cleans up", async () => {
  mountList(PROJECTS);
  await start(FOLDERS);
  mountList(["proj_a"]);
  await settle();
  expect([!!toggle("work"), !!toggle("home")]).toEqual([true, false]);
  document.body.innerHTML = "<main></main>";
  await settle();
  expect(document.querySelector("[data-quiet-folder]")).toBeNull();
  mountList(PROJECTS);
  await settle();
  slot.lifecycle.unmount();
  slot = undefined;
  expect(document.querySelector("[data-quiet-folder], style[data-bb-plugin]")).toBeNull();
});
test("settings: add, rename, recolor, assign, remove", async () => {
  const app: any = await loadPluginApp(() => import("../app"));
  let saved: Folder[] = [];
  slot = renderSlot(app.settingsSections[0], {}, { rpc: { load: () => saved, save: (x: any) => (saved = x) }, sidebarThreads: { projects: [{ id: "proj_a", name: "website", isPersonal: false }] } as any } as any);
  await settle();
  const ui = within(slot.container ?? document.body);
  fireEvent.click(ui.getByText("Add folder")); await settle();
  const name = ui.getByLabelText("Folder name");
  fireEvent.change(name, { target: { value: "Work" } }); fireEvent.blur(name); await settle();
  fireEvent.click(ui.getByLabelText("rose")); await settle();
  fireEvent.change(ui.getByRole("combobox"), { target: { value: saved[0]!.id } }); await settle();
  expect(saved).toMatchObject([{ name: "Work", color: "rose", projects: ["proj_a"] }]);
  fireEvent.click(ui.getByLabelText("Remove folder Work")); await settle();
  expect(saved).toEqual([]);
});
test("the server refuses bad data and returns what it saved", async () => {
  const { bb, harness } = createFakePluginHost({ pluginId: "quiet-folders" });
  plugin(bb);
  await harness.behavior.callRpc("save", FOLDERS);
  expect(await harness.behavior.callRpc("load", null)).toEqual(FOLDERS);
  await expect(harness.behavior.callRpc("save", [{ ...FOLDERS[0], id: 'x"]{}' }])).rejects.toThrow();
  await harness.lifecycle.dispose();
  for (const bad of [null, [null], [{ ...FOLDERS[0], color: "toString" }], [FOLDERS[0], FOLDERS[0]], [{ ...FOLDERS[0], projects: ["a b"] }]])
    expect(() => parseFolders(bad)).toThrow();
});
test("the safety check catches a planted network call, import and dependency", () => {
  const run = (change: (dir: string) => void) => {
    const dir = mkdtempSync(join(tmpdir(), "qf-"));
    for (const file of readdirSync(".").filter((f) => /\.(tsx?|json|mjs)$/.test(f))) cpSync(file, join(dir, file));
    change(dir);
    try { execFileSync(process.execPath, ["scripts/check-safe.mjs", dir], { stdio: "pipe" }); return "passed"; } catch { return "refused"; } finally { rmSync(dir, { recursive: true }); }
  };
  expect(run(() => {})).toBe("passed");
  expect(run((dir) => writeFileSync(join(dir, "x.ts"), 'fetch("//example.com")'))).toBe("refused");
  expect(run((dir) => writeFileSync(join(dir, "x.ts"), 'import fs from "fs";'))).toBe("refused");
  expect(run((dir) => writeFileSync(join(dir, "package.json"), '{"bb":{},"dependencies":{"x":"1"}}'))).toBe("refused");
});
