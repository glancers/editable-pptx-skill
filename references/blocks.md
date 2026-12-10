# VI 与区块稿件

新稿使用顶层 `vi` 及每页的 `role`、`blocks`。生成器负责几何，AI 决定视觉、内容和区块组成。已有 `layout` 稿件仍按[旧版版式](deck-format.md)读取。完整示例见 [block-workshop.json](../examples/block-workshop.json)。

## 给 AI 的生成约定

先判断受众、用途、投影环境和内容密度，再输出一个 JSON 对象。安排每页读者首先看到什么、有哪些并列信息、关系如何表达。按实际内容组合区块，使用短标题和简洁正文；表格和流程保留必要的单位、顺序与标签。

- 对比使用标题、区块标题与正文的字号阶梯，配合文字和背景的明暗分离。默认内容页使用 48 / 31 / 23 px，关键数字使用 44 px。
- 重复使用整稿共享的页眉、页码、卡片材质和图标色调。
- 对齐使用 1280×720 画布、12 列栅格与四周 72 px 安全边距。
- 亲近使用 8 px 组内间距和 24 px 组间间距。需要拆页时将关系完整的内容一起移到下一页。

## VI 字段

| 字段 | 支持内容 |
| --- | --- |
| `vi.background` | `type` 可用 `solid`、`linear`、`radial`、`halo`、`noise`、`grid`。另可提供 `color`、`stops`（HEX 字符串或 `{color,position}`）、`angle`（度）、`x`、`y`、`radius`（比例）、`noise`（强度）、`grid`（像素间隔）、`gridColor`。噪点和网格可叠加到渐变。 |
| `vi.colors` | `text` 主文字、`muted` 次文字、`panel` 面板底色。所有颜色使用 `#RRGGBB`。 |
| `vi.accents` | `blue`、`cyan`、`mint`、`indigo` 四个强调槽。槽名是标识，色值自由选。页面和区块可设置 `tone`。 |
| `vi.fonts` | `title`、`sub`（页眉）、`body` 从 `noto` 和 `smiley` 选择。当前内置字体库使用随技能分发的 Noto Sans SC 和得意黑。 |
| `vi.card` | `radius`（px）、`shadow`（`color`、`blur`、`opacity`、`y`），`material` 支持与背景相同的参数。 |
| `vi.iconColor` | 面性图标的统一 HEX 色调。 |

构建器按实际烘焙像素检查主文字与次要文字是否达到 4.5:1。先修正文字色，背景明暗跨度过大时加入暗色遮层，然后复核。背景与卡片 PNG 各生成一次。文字、步骤箭头、关系连线继续使用可编辑对象。字体按角色选用、同一字形文件去重，HTML 内含字体数据。构建产物单文件超过 40 MB 时，改用默认字体组合重新构建。若仍超限，构建会提示压缩素材。

## 页面和区块字段

页面提供 `title`、`role` 和 `blocks`。角色可用 `cover`（封面）、`section`（章节）、`content`（内容）、`data`（数据）、`quote`（引语）、`closing`（结尾）。另可提供 `section` 页眉、`notes` 备注、`tone` 强调槽。

区块可提供 `title`、`text` 或 `items`。列表项可用字符串或对象 `{title,text,value,icon}`，其中 `value` 适合关键数字。带列的区块可通过 `columns` 指定 1–4 列。

| `type` | 用法 |
| --- | --- |
| `lead` | `text` 导语或引语。 |
| `cards` | 并列专题卡片。 |
| `list` | 纵向要点。 |
| `numbers` | 关键数字与解释。 |
| `steps` | 按 `items` 顺序绘制步骤及行内方向箭头。 |
| `timeline` | 按 `items` 顺序绘制里程碑，日期写在 `title`。 |
| `compare` | 左右对照，通常使用两个项目。 |
| `matrix` | 将单元格按行优先展开为 `items`，并提供 `columns`。 |
| `relation` | `items` 是节点，`edges` 是形如 `[[0,1],[0,2]]` 的零基节点索引对。 |
| `image` | `src` 指向稿件目录的本地图片，`text` 可写说明。 |

排版引擎使用内置字体的字形宽度换行和缩号。构建时如需低于 16 px 才能放下，会提示拆页或精简内容。编辑器可逐个修改已有区块的文字、移动对象，以及新增含导语的区块页。修改区块类型、列数或节点关系时编辑 JSON 后重新构建。

## 从 IconGallery 选图标

优先在同一家族中选面性图标，根据每个区块的语义搜索。[IconGallery](https://github.com/glancers/IconGallery)

```sh
node path/to/IconGallery/skill/ig.js search "交接" --json
node path/to/IconGallery/skill/ig.js get "图标名" --lib 图标库
```

依据来源库的授权保留必要的声明。把选中的单色 SVG 保存到稿件素材目录，使用 `items[].icon` 引用，例如 `assets/icons/handoff.svg`。构建时会按 VI 色调渲染成本地 PNG，并保留为独立图片对象。生成器接受任意已准备好的本地图标数量。生成后离线编辑和 PPTX 导出均可使用这些图标。

## 自定义构图

用 `composition.title` 放置标题，给所有区块填写 `place`。每个区域用 `{column,span,y,height}` 描述，其中 `column` 从 0 开始，`span` 以栅格列计，`y` 和 `height` 以像素计。标题区域也可给 `size`。72 px 安全边距适用于这些内容区域。同一高度可摆左右两块，也可错落摆放。文字区需留足空间，并在实际画面检查交叠。

`panel:false` 可关闭卡片，`focus:true` 可放大区块首项。聚焦数字可提供 0 到 1 的 `progress` 绘制原生进度线。用有意义的真实指标填写进度，示例中的数字均为工作坊设定的目标。

```sh
node scripts/build.cjs examples/composed-workshop.json output
```

样稿演示非对称对照、唯一主指标和低干扰转场。制作新稿时按 [构图规则](composition.md) 选择视觉重心。
