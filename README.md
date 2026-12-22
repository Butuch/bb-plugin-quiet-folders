# Quiet Folders

Sort your [bb](https://getbb.app) projects into colored, collapsible sidebar folders.

![Two folders in the bb sidebar](screenshots/folders.png)

```sh
bb plugin install git:https://github.com/Butuch/bb-plugin-quiet-folders.git@^1.0.0
```

Then open **Settings → Plugins → Quiet Folders**, add a folder and pick a folder for each project.
Folders show when the sidebar is organized by project: **⋯** in the thread list → **Organize** → **By project**.

## Check it before you install

A bb plugin runs with full access to bb, so it is fair to look first. This one is made to be read:

| File | What it does |
| --- | --- |
| [`server.ts`](server.ts) | Saves and loads the folder list. The only server code. |
| [`folders.ts`](folders.ts) | What a folder is, and the check every saved list goes through. |
| [`sidebar.tsx`](sidebar.tsx) | Adds folder headings to bb's list. |
| [`styles.ts`](styles.ts) | The whole look, as one stylesheet. |
| [`settings.tsx`](settings.tsx), [`use-folders.ts`](use-folders.ts), [`app.tsx`](app.tsx) | The folder editor and the wiring. |

- **No network, files or processes.** [`scripts/check-safe.mjs`](scripts/check-safe.mjs) fails the build if such code appears. It is a text check, not a sandbox: it makes surprises hard to miss, not impossible.
- **No dependencies and no install scripts.** The packages in `devDependencies` are for tests and types; bb does not install them.
- **What it stores:** folder names, colors and project ids in your bb, and which folders are closed in the browser.
- **What it reads:** the project of each thread, whether it is pinned, hidden or archived, and its status. Not titles, not messages.
- **What it changes:** nothing in your projects or threads.

Or ask your own agent: *"Read every file in this repository and tell me what it can access."*

## Remove

```sh
bb plugin remove quiet-folders
```

## Develop

```sh
npm ci --ignore-scripts
npm run check
```

MIT license.
