import { App, Component, MarkdownRenderer, Modal, Notice, prepareFuzzySearch } from "obsidian";
import type UtlPlugin from "./main";
import { fetchVerified } from "./client";
import { createNoteFrom, insertIntoActive, installTemplate, resolveTemplatesFolder } from "./installer";
import { TemplateEntry } from "./types";

export class BrowseModal extends Modal {
	private query = "";
	private listEl!: HTMLElement;
	private previewEl!: HTMLElement;
	private previewComponent = new Component();

	constructor(app: App, private plugin: UtlPlugin, private templates: TemplateEntry[]) {
		super(app);
	}

	onOpen(): void {
		this.previewComponent.load();
		const { contentEl } = this;
		contentEl.addClass("utl-modal");
		contentEl.createEl("h2", { text: "Template library" });
		const search = contentEl.createEl("input", { type: "search", placeholder: "Search templates" });
		search.addClass("utl-search");
		search.addEventListener("input", () => {
			this.query = search.value;
			this.renderList();
		});
		const body = contentEl.createDiv({ cls: "utl-body" });
		this.listEl = body.createDiv({ cls: "utl-list" });
		this.previewEl = body.createDiv({ cls: "utl-preview" });
		this.renderList();
	}

	onClose(): void {
		this.previewComponent.unload();
		this.contentEl.empty();
	}

	private visible(): TemplateEntry[] {
		const s = this.plugin.settings;
		let items = this.templates.filter((t) => s.allowScriptTemplates || t.risk === "none");
		if (this.query.trim()) {
			const match = prepareFuzzySearch(this.query.trim());
			items = items
				.map((t) => ({ t, r: match(`${t.name} ${t.tags.join(" ")} ${t.description}`) }))
				.filter((x) => x.r)
				.sort((a, b) => (b.r?.score ?? 0) - (a.r?.score ?? 0))
				.map((x) => x.t);
		}
		return items;
	}

	private renderList(): void {
		this.listEl.empty();
		const items = this.visible();
		if (!items.length) this.listEl.createDiv({ text: "No templates found." });
		for (const t of items) {
			const row = this.listEl.createDiv({ cls: "utl-row" });
			row.createDiv({ cls: "utl-row-title", text: t.name });
			row.createDiv({ cls: "utl-row-meta", text: `${t.category} · v${t.version} · ${t.author}` });
			row.addEventListener("click", () => void this.showPreview(t));
		}
	}

	private async showPreview(t: TemplateEntry): Promise<void> {
		this.previewComponent.unload();
		this.previewComponent = new Component();
		this.previewComponent.load();
		this.previewEl.empty();
		this.previewEl.createEl("h3", { text: t.name });
		this.previewEl.createDiv({ text: t.description });
		this.previewEl.createDiv({
			cls: "utl-row-meta",
			text: `License ${t.license} · syntax ${t.syntax} · risk ${t.risk}`,
		});
		const actions = this.previewEl.createDiv({ cls: "utl-actions" });
		const act = (label: string, fn: () => Promise<void>) => {
			const b = actions.createEl("button", { text: label });
			b.addEventListener("click", () => {
				fn().catch((e: Error) => new Notice(e.message));
			});
		};
		act("Save to templates folder", async () => {
			const base = resolveTemplatesFolder(this.app, this.plugin.settings.installFolder);
			const rec = await installTemplate(this.app, t, base);
			this.plugin.settings.installed[t.id] = rec;
			await this.plugin.saveSettings();
		});
		act("Create note", async () => void (await createNoteFrom(this.app, t)));
		act("Insert into note", () => insertIntoActive(this.app, t));

		const md = t.files.find((f) => f.kind === "markdown");
		if (!md) return;
		const box = this.previewEl.createDiv({ cls: "utl-render" });
		try {
			const text = (await fetchVerified(md)) as string;
			await MarkdownRenderer.render(this.app, text, box, "", this.previewComponent);
		} catch (e) {
			box.setText((e as Error).message);
		}
	}
}
