import { definePluginApp } from "@get-bb/plugin-sdk/app";
import { FolderSettings } from "./settings";
import { SidebarFolders } from "./sidebar";

export default definePluginApp((app) => {
  app.slots.experimental_appOverlay({ id: "folders", component: SidebarFolders });
  app.slots.settingsSection({ id: "folders", component: FolderSettings });
});
