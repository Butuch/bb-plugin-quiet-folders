import { COLORS, type Folder } from "./folders";

const PROJECT = '[data-sidebar-visibility-group^="project:"]';
const LIST = `:has(> ${PROJECT})`;
const HEADER = "[data-quiet-folder]";
/** Everything bb draws under a project's own row. */
const THREADS = '[data-sidebar-project-id] > [data-sidebar-rename-row] > [data-sidebar-sticky-tier="label"] ~ div';
/** bb leaves off-screen rows empty, so a row without a link still counts as a thread. */
const EMPTY = ":not(:has(a[data-sidebar-thread-id], [data-sidebar-windowed-item]))";
const TOUCH = "@media (max-width:767px) and (pointer:coarse)";
const STRIDE = 1000;

const tint = (color: string, percent: number) => `color-mix(in srgb,${color} ${percent}%,transparent)`;

/**
 * The whole look is this stylesheet. bb's own elements are never edited: if bb
 * renames its markup, the rules match nothing and its normal list is back.
 */
export function buildCss(folders: readonly Folder[], folded: ReadonlySet<string>): string {
  if (folders.length === 0) return "";
  const rules = [
    `${LIST}{display:flex;flex-direction:column}`,
    `${LIST}>*{margin-block:0}`,
    `${LIST}>[data-sidebar-visibility-group="pinned"]{order:-1;margin-block-end:16px}`,
    `${LIST}>[data-sidebar-visibility-group="threads"]{order:${(folders.length + 1) * STRIDE};margin-block-start:20px}`,
    `${LIST}>${PROJECT}{padding-block:3px}`,
    `${LIST}>${PROJECT}:not(${EMPTY}){padding-block-end:10px}`,
    `${LIST}>${PROJECT}${EMPTY} ${THREADS}{display:none}`,
    `${LIST}>${PROJECT} ${THREADS}{margin-inline-start:8px;border-inline-start:1px solid ${tint("var(--foreground)", 35)}}`,
    `${LIST}>${HEADER}{position:relative;margin-block:14px 4px}`,
    `${HEADER} button{border:0;border-radius:6px;background:none;color:inherit;font:inherit;cursor:pointer}`,
    `${HEADER} button:focus-visible{outline:2px solid var(--sidebar-ring,var(--ring))}`,
    `${HEADER} .toggle{display:flex;width:100%;align-items:center;gap:8px;min-height:28px;padding:0 8px;color:var(--sidebar-foreground,var(--foreground));font-size:14px;font-weight:600;text-align:start}`,
    `${HEADER} .toggle::before{content:"";flex:none;width:9px;height:9px;border-radius:3px;background:var(--folder)}`,
    `${HEADER}:hover .toggle{background:var(--sidebar-accent,var(--accent))}`,
    `${HEADER} .name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}`,
    `${HEADER} svg{width:12px;height:12px;flex:none;color:var(--muted-foreground)}`,
    `${HEADER} .chevron{margin-inline-start:-2px;transition:transform .15s}`,
    `${HEADER} [aria-expanded="true"] .chevron{transform:rotate(90deg)}`,
    `${HEADER} .count{margin-inline-start:auto;font-weight:400;color:var(--muted-foreground)}`,
    `${HEADER} .edit{position:absolute;inset-block:0;inset-inline-end:0;display:grid;place-items:center;width:28px;opacity:0}`,
    `${HEADER} .edit svg{width:14px;height:14px}`,
    `${HEADER}:hover .edit,${HEADER} .edit:focus-visible{opacity:1}`,
    `${HEADER}:has(.edit:is(:hover,:focus-visible)) .count,${HEADER}:hover .count{margin-inline-end:20px}`,
    `${TOUCH}{${LIST}>${PROJECT}{padding-block-start:6px}${HEADER} .toggle{min-height:44px;padding-inline-end:44px}${HEADER} .edit{width:44px;opacity:1}}`,
  ];
  folders.forEach((folder, index) => {
    const base = (index + 1) * STRIDE;
    const color = COLORS[folder.color];
    rules.push(`[data-quiet-folder="${folder.id}"]{order:${base};--folder:${color}}`);
    folder.projects.forEach((id, position) =>
      rules.push(
        `${LIST}>[data-sidebar-visibility-group="project:${id}"]{order:${base + 1 + position};margin-inline-start:11px;padding-inline-start:4px;border-inline-start:2px solid ${tint(color, 60)}${folded.has(folder.id) ? ";display:none" : ""}}`,
      ),
    );
  });
  return rules.join("\n");
}
