# Universal Template Library

Browse, preview and install curated templates from an online library, inside Obsidian. Works on desktop and mobile.

Status: pre-release scaffold (0.0.1). Design: [docs/DESIGN.md](docs/DESIGN.md).

## Features (current scaffold)
- Fuzzy search over the library index.
- Preview rendered with Obsidian's own Markdown renderer.
- Save a template to your templates folder, create a note from it, or insert it into the active note.
- The index is verified against an embedded ed25519 public key; every downloaded file is verified against a sha256 hash from the signed index.
- Cached index for offline browsing.
- Script-bearing templates hidden until you opt in.

## Network use
The plugin contacts only the configured library index URL (default: `https://HusteDev.github.io/utl-templates/index.json`) and the file URLs that index lists. It does so when you open the library, refresh, or install. It sends no data about you or your vault. No telemetry.

## Development
```
npm install
npm run dev     # watch build
npm run build   # typecheck + production build
```

## License
MIT
