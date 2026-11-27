import { App, Notice, TFile, normalizePath } from "obsidian";
import { fetchVerified } from "./client";
import { InstalledRecord, TemplateEntry } from "./types";
import { sha256Hex } from "./util";

/** Best-effort lookup of the user's templates folder (reads other plugins' settings; private APIs). */
export function resolveTemplatesFolder(app: App, override: string): string {
	if (override.trim()) return normalizePath(override.trim());
	/* eslint-disable @typescript-eslint/no-explicit-any */
	const anyApp = app as any;
	try {
		const templater = anyApp.plugins?.plugins?.["templater-obsidian"]?.settings?.templates_folder;
		if (typeof templater === "string" && templater) return normalizePath(templater);
		const core = anyApp.internalPlugins?.getPluginById?.("templates")?.instance?.options?.folder;
		if (typeof core === "string" && core) return normalizePath(core);
	} catch {
		/* fall through */
	}
	return "Templates";
}

async function ensureFolder(app: App, folder: string): Promise<void> {
	const parts = normalizePath(folder).split("/").filter(Boolean);
	let cur = "";
	for (const part of parts) {
		cur = cur ? `${cur}/${part}` : part;
		if (!app.vault.getAbstractFileByPath(cur)) await app.vault.createFolder(cur);
	}
}

function uniquePath(app: App, path: string): string {
	if (!app.vault.getAbstractFileByPath(path)) return path;
	const dot = path.lastIndexOf(".");
	const stem = dot > 0 ? path.slice(0, dot) : path;
	const ext = dot > 0 ? path.slice(dot) : "";
	for (let i = 2; i < 1000; i++) {
		const candidate = `${stem} (${i})${ext}`;
		if (!app.vault.getAbstractFileByPath(candidate)) return candidate;
	}
	throw new Error(`Could not find a free filename for ${path}`);
}

/** Download, verify and write all files of a template. Never overwrites. */
export async function installTemplate(
	app: App,
	entry: TemplateEntry,
	baseFolder: string,
): Promise<InstalledRecord> {
	const dest = normalizePath(`${baseFolder}/${entry.id}`);
	await ensureFolder(app, dest);
	// Verify everything before writing anything.
	const downloaded = await Promise.all(entry.files.map(async (f) => ({ f, data: await fetchVerified(f) })));
	const record: InstalledRecord = { id: entry.id, version: entry.version, files: [] };
	for (const { f, data } of downloaded) {
		const target = uniquePath(app, normalizePath(`${dest}/${f.path}`));
		const dir = target.split("/").slice(0, -1).join("/");
		await ensureFolder(app, dir);
		if (typeof data === "string") await app.vault.create(target, data);
		else await app.vault.createBinary(target, data);
		record.files.push({ path: target, sha256: await sha256Hex(data) });
	}
	new Notice(`Installed "${entry.name}" to ${dest}`);
	return record;
}

/** Create a new note from the first markdown file of a template. */
export async function createNoteFrom(app: App, entry: TemplateEntry): Promise<TFile> {
	const md = entry.files.find((f) => f.kind === "markdown");
	if (!md) throw new Error("Template has no markdown file.");
	const content = (await fetchVerified(md)) as string;
	const path = uniquePath(app, normalizePath(`${entry.name}.md`));
	const file = await app.vault.create(path, content);
	await app.workspace.getLeaf(false).openFile(file);
	return file;
}

/** Insert the first markdown file of a template into the active editor. */
export async function insertIntoActive(app: App, entry: TemplateEntry): Promise<void> {
	const editor = app.workspace.activeEditor?.editor;
	if (!editor) {
		new Notice("Open a note in edit mode first.");
		return;
	}
	const md = entry.files.find((f) => f.kind === "markdown");
	if (!md) throw new Error("Template has no markdown file.");
	editor.replaceSelection((await fetchVerified(md)) as string);
}
