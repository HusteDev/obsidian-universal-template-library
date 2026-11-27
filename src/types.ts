export type Syntax = "plain" | "core" | "templater" | "dataview" | "quickadd";
export type Risk = "none" | "low" | "elevated" | "high";

export interface FileEntry {
	path: string;
	sha256: string;
	kind: "markdown" | "asset";
	url: string;
}

export interface TemplateEntry {
	id: string;
	name: string;
	version: string;
	description: string;
	author: string;
	license: string;
	category: string;
	tags: string[];
	syntax: Syntax;
	risk: Risk;
	updated: string;
	requires?: { plugins?: { id: string; minVersion?: string }[] };
	files: FileEntry[];
}

export interface LibraryIndex {
	schemaVersion: number;
	generated: string;
	templates: TemplateEntry[];
	revoked?: { id: string; version?: string; reason: string }[];
}

export interface InstalledRecord {
	id: string;
	version: string;
	files: { path: string; sha256: string }[];
}

export interface CachedIndex {
	fetchedAt: number;
	index: LibraryIndex;
}

export interface UtlSettings {
	indexUrl: string;
	installFolder: string;
	allowScriptTemplates: boolean;
	cache: CachedIndex | null;
	installed: Record<string, InstalledRecord>;
}

export const DEFAULT_SETTINGS: UtlSettings = {
	indexUrl: "https://HusteDev.github.io/utl-templates/index.json",
	installFolder: "",
	allowScriptTemplates: false,
	cache: null,
	installed: {},
};
