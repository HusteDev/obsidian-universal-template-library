import { Notice, Plugin } from "obsidian";
import { BrowseModal } from "./browse-modal";
import { fetchIndex } from "./client";
import { UtlSettingTab } from "./settings";
import { DEFAULT_SETTINGS, LibraryIndex, UtlSettings } from "./types";

const STALE_MS = 24 * 60 * 60 * 1000;

export default class UtlPlugin extends Plugin {
	settings!: UtlSettings;

	async onload(): Promise<void> {
		await this.loadSettings();
		this.addRibbonIcon("library", "Browse template library", () => void this.openLibrary());
		this.addCommand({
			id: "open-library",
			name: "Browse template library",
			callback: () => void this.openLibrary(),
		});
		this.addCommand({
			id: "refresh-index",
			name: "Refresh template index",
			callback: () => void this.getIndex(true).then(() => new Notice("Template index refreshed.")).catch((e: Error) => new Notice(e.message)),
		});
		this.addSettingTab(new UtlSettingTab(this.app, this));
	}

	async loadSettings(): Promise<void> {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
	}

	async saveSettings(): Promise<void> {
		await this.saveData(this.settings);
	}

	/** Returns a fresh index when online, falling back to the cached copy offline. */
	async getIndex(force = false): Promise<{ index: LibraryIndex; offline: boolean; fetchedAt: number }> {
		const cache = this.settings.cache;
		const stale = !cache || Date.now() - cache.fetchedAt > STALE_MS;
		if (force || stale) {
			try {
				const index = await fetchIndex(this.settings.indexUrl);
				this.settings.cache = { fetchedAt: Date.now(), index };
				await this.saveSettings();
				return { index, offline: false, fetchedAt: Date.now() };
			} catch (e) {
				if (!cache) throw e;
				return { index: cache.index, offline: true, fetchedAt: cache.fetchedAt };
			}
		}
		return { index: cache.index, offline: false, fetchedAt: cache.fetchedAt };
	}

	async openLibrary(): Promise<void> {
		try {
			const { index, offline, fetchedAt } = await this.getIndex();
			if (offline) new Notice(`Offline. Showing cached library from ${new Date(fetchedAt).toLocaleString()}.`);
			new BrowseModal(this.app, this, index.templates).open();
		} catch (e) {
			new Notice(`Could not load the template library: ${(e as Error).message}`);
		}
	}
}
