# editable-pptx

[简体中文](README.md)

Build an offline HTML slide editor and a PowerPoint deck with native text, shapes, and speaker notes from one structured source. The canvas, thumbnails, slideshow, and PPTX export share the same layout. In the editor you can edit text, move and resize objects, add and reorder slides, edit notes, and replace backgrounds and cover portraits. Export as editable PowerPoint objects or as full-slide images.

## Installation

Install Git, Node.js 22 or later, and npm. Choose a location from the project root.

| Tool | Project location | User location |
| --- | --- | --- |
| Codex | `.agents/skills/editable-pptx` | `~/.agents/skills/editable-pptx` |
| Claude Code | `.claude/skills/editable-pptx` | `~/.claude/skills/editable-pptx` |

This example installs the skill in a Codex project. Substitute the path above for Claude Code. If the directory already exists, check its installed version first.

```sh
skill_dir=.agents/skills/editable-pptx
git clone https://github.com/glancers/editable-pptx-skill.git "$skill_dir"
npm ci --omit=dev --prefix "$skill_dir"
```

For other Agent Skills hosts, put the complete folder on the host's skill search path. The CLI also works independently. Dependency installation requires internet access. Generated HTML opens, edits, and exports offline.

## Usage

Invoke `$editable-pptx` in Codex or `/editable-pptx` in Claude Code. Example prompt: “Use editable-pptx to turn this workshop outline into an offline HTML presentation and an editable PowerPoint. Preserve the speaker notes.”

For a manual build, prepare a JSON draft using the [deck format guide](references/deck-format.md) and run this from the skill directory.

```sh
node scripts/build.cjs examples/workshop.json output
```

Add `--html-only` to generate only the HTML. Asset paths are relative to the input JSON. Browser edits are stored in the current browser. Use the editor's export button to include those edits in the PPTX. See the [editor guide](references/editor.md) for controls.

For a new deck or redesign, you can generate a nine-slide AI concept sheet and define type, gradients, backgrounds, filled icons, and diagrams before rebuilding the slides as editable objects. See the [visual design guide](references/visual-design.md).

## Example

New decks can use the [structured VI and block engine](references/blocks.md) with baked gradients, built-in typefaces, and icons sourced through IconGallery. Run `node scripts/build.cjs examples/block-workshop.json output` for a six-slide sample.

The [sample workshop](examples/workshop.json) generates three Chinese-language slides: a cover, a discussion question about wait times, and a matrix comparing observations with questions to investigate. Open the HTML, right-click the discussion thumbnail, duplicate it, then export the PPTX to see the four slides and their speaker notes.

## Verification and fonts

Run `npm ci`, `npx playwright install chromium`, and `npm run verify` for browser regression checks. See the [verification guide](references/verification.md) for additional checks.

The bundled fonts are Noto Sans SC and Smiley Sans, distributed with their [Noto OFL](assets/fonts/Noto-OFL.txt) and [Smiley OFL](assets/fonts/Smiley-OFL.txt) notices. Use custom fonts that permit embedding and images you have permission to use.

Browse [free-font](https://github.com/jaywcjlove/free-font) for Chinese and English font candidates, then follow the [font selection workflow](references/visual-design.md#从字体目录选型) to verify upstream licensing and embedding format.

For discovery and invocation details, see the [Codex skill documentation](https://learn.chatgpt.com/docs/build-skills) and [Claude Code skill documentation](https://code.claude.com/docs/en/skills).
