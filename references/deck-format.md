# 稿件格式与版式

每份稿件由一个 UTF-8 JSON 文件描述。素材路径相对稿件文件。构建产物写入指定目录，文件名取自课件标题。

```json
{
  "id": "store-review",
  "title": "门店服务复盘",
  "timeZone": "Asia/Shanghai",
  "slides": [
    {"layout": "cover", "title": "门店服务复盘", "coverDay": "工作坊", "body": "从顾客反馈确定改进动作"},
    {"layout": "question", "section": "案例", "title": "顾客为什么会觉得等待太久？", "notes": "请先收集学员的观察，再揭晓案例中的记录。"},
    {"layout": "matrix", "section": "复盘", "title": "从现象到验证", "diagramCenter": "看到的现象｜还要验证", "body": [
      "到店｜进店后在等候区停留｜等待多久才收到回应",
      "交接｜顾客向两位店员重复诉求｜交接信息是否完整"
    ]}
  ]
}
```

顶层可选项包括作者 `author`、背景图路径 `background`、时区 `timeZone`、自定义字体 `fonts` 和稳定标识 `id`。同一稿件迭代时保留 `id`，不同稿件使用不同标识。浏览器本地编辑记录与 HTML 稿件是两份状态，经编辑器导出的 PPTX 取当前网页状态。更换原稿结构重新生成后，检查旧浏览器记录是否影响新稿。

每页包含 `layout`、`title`，可包含 `body`、`section` 和 `notes`。可选 `tone` 使用 `blue`、`cyan`、`mint` 或 `indigo`。指定 `titleSize`、`bodySize` 时单位是 1280×720 画布上的像素。素材可用每页 `background` 覆盖，尽量提前裁切到 16:9。生成器等比填充画幅，超出部分会被裁切。封面照片用 `portrait`，推荐透明 PNG。封面可填 `coverCourse`、`coverEnglish`、`coverDay`。填写 `coverCourse` 时，`title` 作为该场次标题。

`visual.style` 可选 `flat`（默认浅底、实色图形）或 `glass`（深底、渐变材质）。按内容选材质和色彩。可用 `visual.backgroundColor` 设置底色，`visual.accents` 调整四个色槽，`visual.colors.white`、`muted`、`navy` 分别调整主要文字、次要文字、浅色模式面板。所有颜色使用 `#RRGGBB`。使用 `flat` 时也可通过 `visual.border` 设置细边框。提供背景图片时优先使用图片。玻璃模式的纹理有自身色调，定制品牌外观时需配合调整共享材质。编辑器外壳独立使用黑色。

`body` 可为字符串或字符串数组。数组每项为一条信息。用全角竖线 `｜` 分隔同一项字段，段内手动换行可用 `\u2028`。不要把竖线当作可见标点。

| 版式 | 内容组织 |
|---|---|
| `cover`、`hero`、`question`、`metric` | 主标题加可选副标题。提问页把答案留到合适的后续页。 |
| `recap` | 三条并列短句。 |
| `cards`、`list`、`case` | 一至六项。每项可用 `标签｜说明`。三项分别使用横向卡片、纵向列表、横向案例链。 |
| `compare` | 两项 `标签｜说明`。可用 `diagramCenter` 自定义中间短词。 |
| `steps` | 一至五项 `步骤｜做法`。 |
| `loop` | 四项 `模块｜说明`。前三项构成循环，第四项放支持条件。 |
| `matrix` | 一至六项 `维度｜左栏｜右栏`。用 `diagramCenter` 指定两栏栏名。 |
| `swimlane` | 两项 `路径｜阶段一｜阶段二｜阶段三`。用 `diagramCenter` 指定三个逐行对照的维度名。 |
| `stack` | 一至五项 `模块｜要点一｜要点二｜要点三`。 |
| `tree` | 三项。第一项为判断问题，另两项用 `条件｜处理动作｜后续动作`。 |
| `orbit` | 五条环形节点，可追加两条侧重点。格式为 `节点｜说明`。 |
| `roadmap` | 五条阶梯路径。每条按 `阶段名｜层次｜问题｜说明｜步骤一｜步骤二｜步骤三｜产出`。用 `diagramCenter` 指定 `副标题｜底栏标题｜成果一｜成果二｜成果三｜路径说明｜页脚`。 |
| `worksheet` | 一至八项 `项目｜填写提示`，从上到下排在一张连续的表内。 |
| `iceberg` | 两项。第一项是 `水线上标签｜表现一｜表现二`，第二项是 `水下标签｜因素一｜因素二｜因素三｜因素四｜因素五`。文字可独立编辑。 |
| `network` | 四项。第一项是 `核心团队｜职责说明`，之后三项各为 `一级节点｜二级节点｜三级节点`，呈现三条并行分支。 |

封面可设 `coverTopicSingleLine: true`。填写 `coverCourse` 时，场次标题会在照片左侧按可用宽度缩小并保持单行。

网页里新建的页面用 `scripts/layout.cjs` 的 `layoutSamples` 生成占位内容，字段写法与上面的表格一致，创建后再双击改字。新增页沿用当前稿件的配色，导出时与稿件页一样经过同一套布局和字体流程。

字体配置按 `title`、`sub`、`body` 指定，文件使用有权嵌入的静态 TrueType 字体。每个角色可提供 `path`、`style`、`license`。标题支持 `regular` 或 `bold`，副标题支持 `regular` 或 `italic`，正文用 `regular`。自带标题和正文使用 Noto Sans SC，副标题使用得意黑。需要阿里妈妈数黑体时使用用户提供或可合法使用的字体文件，按 `fonts.title` 指定其路径和 `bold` 样式。字体软件的嵌入标记和使用许可都要符合交付用途。

## 构建

```bash
node <skill目录>/scripts/build.cjs <稿件.json> <输出目录> [node_modules目录] [--html-only]
```

独立安装时，在技能目录使用 Node.js 22 或更新版本运行 `npm ci --omit=dev`。生成器使用 `pptxgenjs`、`jszip`、`pngjs` 和 `sharp`。环境未配置这些依赖时，可在用户授权的构建目录安装，再显式传入该目录的 `node_modules`。生成的 HTML 内含编辑器、字体、图片和导出组件，打开和导出时可离线运行。

用户只需要可编辑网页时，添加 `--html-only`，只生成 HTML 文件。网页内的 PPTX 导出按钮仍可使用。
