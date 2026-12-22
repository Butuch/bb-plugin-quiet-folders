// The folder editor on the plugin's page in bb's settings.
import { experimental_useSidebarThreads as useSidebarThreads } from "@get-bb/plugin-sdk/app";
import { COLORS, type Color, type Folder } from "./folders";
import { useFolders } from "./use-folders";

const button =
  "h-8 cursor-pointer rounded-md border border-border bg-transparent px-2.5 text-sm text-foreground hover:bg-accent disabled:cursor-default disabled:opacity-40";
const field = "h-8 rounded-md border border-input bg-background px-2.5 text-sm text-foreground";

const newId = () => `folder-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function FolderSettings() {
  const { folders, save, error } = useFolders();
  const projects = useSidebarThreads().projects.filter((project) => !project.isPersonal);

  const change = (id: string, patch: Partial<Folder>) =>
    save(folders.map((folder) => (folder.id === id ? { ...folder, ...patch } : folder)));
  const add = () => {
    const colors = Object.keys(COLORS) as Color[];
    const color = colors.find((name) => !folders.some((folder) => folder.color === name)) ?? "gray";
    save([...folders, { id: newId(), name: `Folder ${folders.length + 1}`, color, projects: [] }]);
  };
  const move = (index: number, by: number) => {
    const next = [...folders];
    next.splice(index + by, 0, ...next.splice(index, 1));
    save(next);
  };
  const assign = (projectId: string, folderId: string) => {
    // Inside a folder, projects keep the order they have in bb.
    const rank = (id: string) => projects.findIndex((project) => project.id === id);
    save(
      folders.map((folder) => {
        const rest = folder.projects.filter((id) => id !== projectId);
        if (folder.id === folderId) rest.push(projectId);
        return { ...folder, projects: rest.sort((a, b) => rank(a) - rank(b)) };
      }),
    );
  };

  return (
    <div className="flex flex-col gap-6">
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-medium">Folders</h3>
        {folders.map((folder, index) => (
          <div key={folder.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-border p-2.5">
            <input
              key={folder.name}
              className={`${field} min-w-32 flex-1`}
              aria-label="Folder name"
              defaultValue={folder.name}
              maxLength={60}
              onFocus={(event) => event.target.select()}
              onBlur={(event) => {
                const name = event.target.value.trim();
                if (name === "") event.target.value = folder.name;
                else if (name !== folder.name) change(folder.id, { name });
              }}
              onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
            />
            <div role="radiogroup" aria-label={`Color of ${folder.name}`} className="flex">
              {(Object.keys(COLORS) as Color[]).map((name) => (
                <button
                  key={name}
                  type="button"
                  role="radio"
                  aria-checked={folder.color === name}
                  aria-label={name}
                  className="grid size-7 cursor-pointer place-items-center rounded-md border-0 bg-transparent hover:bg-accent"
                  onClick={() => change(folder.id, { color: name })}
                >
                  <span
                    className="size-3.5 rounded"
                    style={{
                      background: COLORS[name],
                      boxShadow: folder.color === name ? "0 0 0 2px var(--background), 0 0 0 4px var(--foreground)" : undefined,
                    }}
                  />
                </button>
              ))}
            </div>
            <button type="button" className={button} aria-label={`Move ${folder.name} up`} disabled={index === 0} onClick={() => move(index, -1)}>↑</button>
            <button type="button" className={button} aria-label={`Move ${folder.name} down`} disabled={index === folders.length - 1} onClick={() => move(index, 1)}>↓</button>
            <button type="button" className={button} aria-label={`Remove folder ${folder.name}`} onClick={() => save(folders.filter((item) => item !== folder))}>Remove</button>
          </div>
        ))}
        <button type="button" className={`${button} self-start`} onClick={add}>Add folder</button>
        {folders.length > 0 ? (
          <p className="text-xs text-muted-foreground">
            Folders show when the sidebar is organized by project: ⋯ in the thread list → Organize → By project.
          </p>
        ) : null}
      </section>
      {folders.length > 0 ? (
        <section className="flex flex-col gap-2">
          <h3 className="text-sm font-medium">Projects</h3>
          <div className="rounded-lg border border-border">
            {projects.map((project) => (
              <label key={project.id} className="flex items-center justify-between gap-3 border-b border-border px-2.5 py-1.5 text-sm last:border-b-0">
                <span className="min-w-0 truncate">{project.name}</span>
                <select
                  className={field}
                  value={folders.find((folder) => folder.projects.includes(project.id))?.id ?? ""}
                  onChange={(event) => assign(project.id, event.target.value)}
                >
                  <option value="">No folder</option>
                  {folders.map((folder) => (
                    <option key={folder.id} value={folder.id}>{folder.name}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
