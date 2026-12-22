// The one thing this plugin stores: a list of folders.

export const COLORS = {
  violet: "#a855f7",
  teal: "#14b8a6",
  rose: "#f43f5e",
  green: "#65a30d",
  amber: "#d97706",
  blue: "#3b82f6",
  gray: "#8b8b8b",
} as const;

export type Color = keyof typeof COLORS;

export interface Folder {
  id: string;
  name: string;
  color: Color;
  /** bb project ids. A project is in one folder at most. */
  projects: string[];
}

const ID = /^[\w-]{1,80}$/;

/** Checks everything that is saved or loaded. Throws on anything unexpected. */
export function parseFolders(value: unknown): Folder[] {
  if (!Array.isArray(value) || value.length > 50) throw new Error("Expected up to 50 folders");
  const seen = new Set<string>();
  const unique = (id: unknown): string => {
    // Ids end up in CSS selectors, so only plain characters get through.
    if (typeof id !== "string" || !ID.test(id)) throw new Error("Invalid id");
    if (seen.has(id)) throw new Error(`Duplicate id ${id}`);
    seen.add(id);
    return id;
  };
  return value.map((item: Partial<Folder> | null) => {
    const name = typeof item?.name === "string" ? item.name.trim().slice(0, 60) : "";
    const color = item?.color;
    if (!item || name === "" || !color || !Object.hasOwn(COLORS, color) || !Array.isArray(item.projects))
      throw new Error("Invalid folder");
    return { id: unique(item.id), name, color, projects: item.projects.map(unique) };
  });
}
