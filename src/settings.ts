import { App, PluginSettingTab, Setting } from "obsidian";
import type UtlPlugin from "./main";

export class UtlSettingTab extends PluginSettingTab {
	constructor(app: App, private plugin: UtlPlugin) {
		super(app, plugin);
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();
		new Setting(containerEl)
			.setName("Library index URL")
			.setDesc("Fetched over the network when you open the library or refresh. Nothing about your vault is sent.")
			.addText((t) =>
				t.setValue(this.plugin.settings.indexUrl).onChange(async (v) => {
					this.plugin.settings.indexUrl = v.trim();
					await this.plugin.saveSettings();
				}),
			);
		new Setting(containerEl)
			.setName("Install folder")
			.setDesc("Leave empty to use your Templater or core Templates folder.")
			.addText((t) =>
				t.setValue(this.plugin.settings.installFolder).onChange(async (v) => {
					this.plugin.settings.installFolder = v;
					await this.plugin.saveSettings();
				}),
			);
		new Setting(containerEl)
			.setName("Allow script templates")
			.setDesc("Show templates containing scripts (Templater, Dataview JS). You review every script before install.")
			.addToggle((t) =>
				t.setValue(this.plugin.settings.allowScriptTemplates).onChange(async (v) => {
					this.plugin.settings.allowScriptTemplates = v;
					await this.plugin.saveSettings();
				}),
			);
	}
}
