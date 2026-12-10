# editable-pptx

[English](README.en.md)

从结构化稿件生成可离线编辑和放映的 HTML，以及带原生文字、形状和演讲者备注的 PowerPoint。网页画布、缩略图、放映和 PPTX 导出共用布局。编辑器支持改文字、移动和缩放元素、增删及重排页面、编辑备注、替换背景和封面人物。导出时可选择原生可编辑版或整页图片版。

## 安装

需要 Git、Node.js 22 或更新版本和 npm。在目标项目根目录选择一个安装位置。

| 工具 | 项目安装目录 | 用户安装目录 |
| --- | --- | --- |
| Codex | `.agents/skills/editable-pptx` | `~/.agents/skills/editable-pptx` |
| Claude Code | `.claude/skills/editable-pptx` | `~/.claude/skills/editable-pptx` |

以下命令以 Codex 项目安装为例。Claude Code 使用表中的对应目录。目录已存在时，请先检查其中的版本。

```sh
skill_dir=.agents/skills/editable-pptx
git clone https://github.com/glancers/editable-pptx-skill.git "$skill_dir"
npm ci --omit=dev --prefix "$skill_dir"
```

其他支持 Agent Skills 的工具可将整个目录放入其技能搜索路径。命令行也可直接运行。首次安装依赖需要联网，生成后的 HTML 可离线打开、编辑和导出。

## 使用

在 Codex 中调用 `$editable-pptx`，在 Claude Code 中调用 `/editable-pptx`。例如「用 editable-pptx 把这份课程大纲做成课件，保留演讲者备注，同时交付网页和可编辑 PPTX」。手动构建时，按[稿件格式](references/deck-format.md)准备 JSON，从技能目录运行以下命令。

```sh
node scripts/build.cjs examples/workshop.json output
```

只生成网页时追加 `--html-only`。素材路径相对稿件文件解析。网页中的改动保存在当前浏览器，使用网页的导出按钮把改动写进 PPTX。界面操作见[编辑器说明](references/editor.md)。

新稿或改版可先用 AI 生成九页九宫格参考，并建立字体、渐变、背景、面性图标和信息图 VI，再按稿件重建可编辑对象。见[演示视觉设计](references/visual-design.md)。

## 效果示例

新版稿件可使用 [结构化 VI 与区块引擎](references/blocks.md)，支持多种渐变、内置字体选型和 IconGallery 本地图标。运行 `node scripts/build.cjs examples/block-workshop.json output` 查看六页示例。

[门店服务复盘样稿](examples/workshop.json)会生成三页。封面提出工作坊主题，提问页引导学员讨论等待体验，矩阵页并列「看到的现象」与「还要验证」的信息。打开输出的 HTML 后可右键复制提问页，再导出 PPTX 查看四页及随页备注。

## 验证与字体

运行 `npm ci`、`npx playwright install chromium`、`npm run verify` 可执行浏览器回归。更多核验项目见[验证指南](references/verification.md)。

默认字体为 Noto Sans SC 和得意黑，随附 [Noto OFL](assets/fonts/Noto-OFL.txt) 和 [得意黑 OFL](assets/fonts/Smiley-OFL.txt)。自定义字体须有相应使用与嵌入许可，图片须有使用授权。

可从 [free-font](https://github.com/jaywcjlove/free-font) 查找中英文字体候选，按[字体选型流程](references/visual-design.md#从字体目录选型)核对上游许可和嵌入格式。

安装位置与调用方式参考 [Codex 技能文档](https://learn.chatgpt.com/docs/build-skills)及 [Claude Code 技能文档](https://code.claude.com/docs/en/skills)。
