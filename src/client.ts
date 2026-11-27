import { requestUrl } from "obsidian";
import { LibraryIndex, FileEntry } from "./types";
import { sha256Hex } from "./util";

export async function fetchIndex(url: string): Promise<LibraryIndex> {
	const res = await requestUrl({ url, method: "GET" });
	if (res.status !== 200) throw new Error(`Index fetch failed: HTTP ${res.status}`);
	const index = res.json as LibraryIndex;
	if (!index || index.schemaVersion !== 1 || !Array.isArray(index.templates)) {
		throw new Error("Unsupported or malformed library index.");
	}
	return index;
}

/** Download a file and verify its sha256 against the index. Throws on mismatch. */
export async function fetchVerified(file: FileEntry): Promise<string | ArrayBuffer> {
	const res = await requestUrl({ url: file.url, method: "GET" });
	if (res.status !== 200) throw new Error(`Download failed (${file.path}): HTTP ${res.status}`);
	const data: string | ArrayBuffer = file.kind === "markdown" ? res.text : res.arrayBuffer;
	const hash = await sha256Hex(data);
	if (hash !== file.sha256) throw new Error(`Hash mismatch for ${file.path}; refusing to install.`);
	return data;
}
