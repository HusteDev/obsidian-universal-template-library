import * as ed from "@noble/ed25519";

/** Ed25519 public key (hex) for the official library. Rotating it requires a plugin update. */
export const OFFICIAL_PUBLIC_KEY_HEX = "8dd9aae4b5db72a4a4553cd21b8b2d0ac5bde1ae8ac460634120e893e6b81fc5";

function hexToBytes(hex: string): Uint8Array {
	const out = new Uint8Array(hex.length / 2);
	for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
	return out;
}

function b64ToBytes(b64: string): Uint8Array {
	const bin = atob(b64.trim());
	const out = new Uint8Array(bin.length);
	for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
	return out;
}

/** Verifies the detached base64 signature over the exact index text. */
export async function verifyIndexSignature(indexText: string, sigB64: string): Promise<boolean> {
	try {
		return await ed.verifyAsync(
			b64ToBytes(sigB64),
			new TextEncoder().encode(indexText),
			hexToBytes(OFFICIAL_PUBLIC_KEY_HEX),
		);
	} catch {
		return false;
	}
}
