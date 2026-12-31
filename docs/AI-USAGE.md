# 墨板 AI 使用说明

> 面向 AI 助手的自动绘图规范。按此文档生成画板 JSON，就可以在墨板里自动得到**思维导图、常用图形、流程图、Markdown 卡片、文本和待办卡片**，也可以添加批注。
>
> 当前数据结构版本：`1`。文中的 JSON 均可直接导入墨板。

墨板本身不会调用大模型，也不会把内容上传到服务器。你可以让 AI 生成一个 JSON 文件后手动导入，也可以在 AI 能控制浏览器或页面脚本时，让它直接调用页面里的导入入口。

---

## 1. 两种落地方式

### 方式 A：生成 JSON，再导入（最通用）

1. 让 AI 输出一个完整的画板 JSON 对象。
2. 保存为 `.json` 文件。
3. 在墨板中打开「文件 → 导入 JSON」，选择该文件。
4. 导入会**替换**当前活动画布，自动适应内容范围，并保存到当前浏览器的 `localStorage`。

如果只想导入 AI 生成的新内容，而当前活动画布里已有内容，请先导出旧画布，或者把旧元素一起写进新的 JSON。**导入不会追加**。页面顶部标签支持同时打开多个画布；导入只会替换当前活动画布，不会影响其他画布。

### 方式 B：在页面里直接绘制（AI 有浏览器控制能力时）

墨板页面提供以下全局入口：

```js
window.applyImportedData(board); // 用 board 对象替换当前活动画布；自动适配视图并保存到 localStorage
window.serializeBoard();         // 读取当前活动画布对象
```

例如 AI 使用浏览器自动化时，可以把画板 JSON 序列化后，在页面上下文中执行：

```js
window.applyImportedData(JSON.parse(boardJsonText));
```

如果要在现有画板后面追加内容，并且不希望丢失原有内容：

```js
const current = window.serializeBoard();
const existingIds = new Set(current.elements.map((element) => element.id));

// 生成新元素时，确保新元素的 id 不在 existingIds 中；
// 线条的 startId/endId 必须引用同一批新形状、已有形状或批注圆圈的 id。
const generatedElements = [];

window.applyImportedData({
  ...current,
  elements: [...current.elements, ...generatedElements]
});
```

注意：

- 当前实现中导入会重置撤销历史，导入后立即变为「已保存」状态。
- AI 如果只负责生成内容、由用户手动导入，直接输出方式 A 中的 JSON 即可，不需要执行脚本。
- 若 AI 只能操作鼠标键盘，也可以用 T / S / M / L / V / D / A 等快捷键手动绘制；这里的 JSON 方式更稳定，优先使用。

---

## 2. 画板顶层结构

画板 JSON 必须是一个对象，并包含 `elements` 数组：

```json
{
  "version": 1,
  "title": "未命名白板",
  "background": "dots",
  "backgroundColor": "#f6f4ee",
  "elements": [],
  "comments": []
}
```

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `version` | number | 当前固定为 `1` |
| `title` | string | 画板标题，最多 48 个字符；缺省为「未命名白板」 |
| `background` | string | 画面背景样式：`dots` 点阵、`grid` 网格、`plain` 纯色 |
| `backgroundColor` | string | 可选，背景颜色，`#rrggbb`；缺省 `#f6f4ee`，点阵/网格会叠加在颜色上 |
| `elements` | array | 画布对象数组；最多处理前 3000 个 |
| `comments` | array | 批注数组，可选，最多处理前 1000 条 |

以下字段是可选的，来自导出文件，但 AI 生成时无须提供：

- `app`、`savedAt`：导出文件里的标识和时间，会被忽略。
- `view`：导入后会按内容自动适配视图，通常不需要设置。
- `toolSettings`：工具栏当前样式；不需要设置，缺省使用墨板默认样式。
- `selectedIds`、`activeMind`、`editing`：界面状态，不会被导入。

`elements` 的数组顺序就是层级顺序（后写的内容盖在上面）。建议按以下顺序生成：

1. 所有连线（`line`）
2. 流程图、思维导图、文本等主要对象
3. 放在最上面的文字标签、标题

### 批注 `comments`

批注数据独立保存在顶层 `comments`，**不要**把它放进 `elements`，也不要使用 `type: "comment"`。同一个目标或思维导图主题节点上的多条批注会合并为一个显示数量的圆圈，点击圆圈会在圆圈原位置分两段展开为批注卡片：先横向拉成与圆圈同高的一条线，再纵向展开（展开时圆圈不再单独显示，收起后恢复）；批注仍按数组顺序保留独立编号（1、2、3……）。连线通过批注 id 引用批注，绘制时吸附到该组圆圈。

| 字段 | 必需 | 说明 |
| --- | --- | --- |
| `id` | 建议 | 批注唯一 id |
| `text` | 是 | 批注内容，非空字符串 |
| `x`、`y` | 建议 | 自由批注圆圈的中心位置，或目标不存在时的位置 |
| `targetId` | 否 | 要贴附的任意画布元素 id（形状、连线、思维导图、表格、文本、手绘、待办、Markdown、文件链接等）；省略表示自由批注 |
| `targetNodeId` | 否 | 当 `targetId` 指向思维导图时，指定树中某个主题节点的 id；省略时贴到根节点 |
| `offsetX`、`offsetY` | 否 | 兼容旧版的定位字段；当前版本会把批注圆圈自动排在目标右上角外沿，通常无须填写 |

`targetId` 若指向不存在的元素，会变成自由批注。带 `targetId` 的批注圆圈显示在目标右上角外沿（只把左下角压进目标）并跟随目标移动，同一个目标或主题节点的多个批注合并到同一个圆圈中，数量取该组批注数。`targetId` 指向思维导图时，必须用 `targetNodeId` 指向某个具体主题节点才能贴到该节点；省略或找不到节点时会回退到根节点，不会贴到整张导图。删除被批注的元素或主题节点时，批注会脱离目标并以当时的圆圈位置作为自由批注保留。批注圆圈和展开卡片按目标的图层顺序渲染（紧跟在目标之后），不再始终覆盖所有元素。批注会包含在 JSON 和本地存储中，但不会进入 PNG / SVG 导出图；引用了批注 id 的连线也不会进入导出图。

界面中右键批注圆圈可快捷删除该组全部批注，右键展开卡片中的条目可快捷删除单条批注；点击圆圈会在原位置展开整组批注，点击卡片关闭按钮恢复圆圈。

批注示例：

```json
{
  "version": 1,
  "title": "评审批注",
  "background": "dots",
  "elements": [
    {
      "id": "review_step",
      "type": "shape",
      "shape": "process",
      "x": 120,
      "y": 140,
      "w": 172,
      "h": 88,
      "text": "方案评审"
    }
  ],
  "comments": [
    {
      "id": "cmt_1",
      "text": "请补充风险说明。",
      "x": 270,
      "y": 160,
      "targetId": "review_step"
    }
  ]
}
```

要让批注贴到思维导图的某个主题节点，增加 `targetNodeId`，其值来自 `tree` 中的节点 id：

```json
{
  "version": 1,
  "title": "节点批注",
  "elements": [
    {
      "id": "map_1",
      "type": "mindmap",
      "x": 420,
      "y": 260,
      "tree": {
        "id": "root",
        "text": "项目",
        "children": [
          { "id": "node_a", "text": "需求", "children": [] }
        ]
      }
    }
  ],
  "comments": [
    {
      "id": "cmt_a",
      "text": "补充需求细节。",
      "x": 0,
      "y": 0,
      "targetId": "map_1",
      "targetNodeId": "node_a"
    }
  ]
}
```

---

## 3. 通用约束

### 坐标

- 使用世界坐标，单位是像素；原点在左上角，x 向右、y 向下。
- 坐标可以是负数，也可以是小数；建议使用整数。
- 流程图形状、文本的 `x`、`y` 是对象左上角。
- 思维导图的 `x`、`y` 是**根节点的中心点**；节点位置由导图自动排版。

### id

- 每个画布元素的 `id` 应当唯一。建议使用有语义的前缀，例如 `flow_start`、`flow_l1`、`mm_1`。
- 连线通过 `startId`、`endId` 引用画布元素或批注圆圈。没有显式 `id` 的元素系统会自动生成 id，但 AI 就无法可靠地引用它。
- 如果出现重复 id，导入时后面的元素会被重命名；引用也会跳到前面的第一个元素。因此 AI 应保证 id 不重复。
- 思维导图内部的节点 id 只在导图内部使用，不需要和画布元素 id 保持同一套体系。

### 锁定与绑定

- 所有画布元素都支持可选的 `locked: true` 和 `groupId` 字段，分别表示“锁定”和“绑定元素组”。
- 锁定对象不能拖动、方向键微移、缩放或拖动连线端点，但仍可被选中、编辑和删除。
- 多个元素使用同一个非空 `groupId` 时会组成绑定元素组：移动任意一个成员时，组内其他未锁定成员会一起移动；锁定成员保持在原位。
- 在界面中选中绑定或锁定的对象时，右侧会分别显示“绑定元素组”和“锁定组”：绑定组列出全部组成员，支持成员单独锁定/解锁、取消绑定以及整组锁定/解锁/解绑；锁定组列出全部锁定对象，支持单独解锁和全部解锁。
- 绑定组和锁定状态会随画布保存、导入和导出；不需要时省略这两个字段即可。

### 颜色

- 颜色使用十六进制：`#rrggbb`，或三位缩写 `#rgb`。
- 填充色（`fill`、`headerFill`）可以写 `"none"` 或 `"transparent"` 表示透明。
- 描边色、文字色不支持 `"none"`。
- 其他写法（颜色名、`rgb()`、`hsl()` 等）无效，会被替换为默认色。

### 坐标、尺寸与文本

- 文本会被 HTML 转义显示，字段里不要写 HTML、SVG 或脚本。
- 文本和形状文字会自动换行；字符串里的 `"\n"` 会变成实际换行。
- AI 需要为流程图和文本自行计算坐标并避免重叠；只有**思维导图**会自动布局。
- 不支持的 `type` 会被忽略；非法颜色会回退默认色；未知形状会回退为 `process`；无效的连线端点会被断开。

### 常见字段错误

| 错误写法 | 正确写法 |
| --- | --- |
| `kind` | `type` |
| `label`（文本/流程图形状） | `text` |
| `from` / `to`（连线） | `startId` / `endId` |
| `nodes`（思维导图） | `tree`，节点使用 `children` |
| `style.fontColor` | `style.textColor` |
| `fillColor` | `style.fill` |

---

## 4. 添加文本

### 字段

| 字段 | 必需 | 说明 |
| --- | --- | --- |
| `id` | 建议 | 唯一 id |
| `type` | 是 | 固定为 `"text"` |
| `x`、`y` | 是 | 文本框左上角坐标 |
| `w` | 建议 | 换行宽度，默认 240，范围 16–8000 |
| `text` | 是 | 文字内容；支持换行 |
| `style` | 否 | 字体样式，见下表 |

`h` 不需要提供。文本高度会根据内容自动计算，即使写了也会被重新计算。

在界面中编辑文本并失去焦点后，文本框宽度会自动收缩到贴合文字内容（保留约 4px 宽度余量）；重新加载或导入已有画布时也会做同样的贴合处理。如果文本是居中或右对齐，收缩时会保持文字的视觉位置。连线端点会使用这个实际文本框计算，因此给文本连线时不会指向原先默认宽框的中心。

### 样式

| 字段 | 默认值 | 说明 |
| --- | --- | --- |
| `textColor` | `#1f2937` | 文字颜色，十六进制 |
| `fontSize` | 20 | 字号，范围 8–120 |
| `fontWeight` | 400 | 可用 400 / 500 / 600 / 700 / 800 |
| `fontStyle` | `"normal"` | `"normal"` 或 `"italic"` |
| `textAlign` | `"left"` | `"left"` / `"center"` / `"right"` |

文本行高固定为字号的 1.5 倍；指定 `lineHeight` 不会改变结果。

文本没有背景；界面会在文字外围绘制一个低对比度、圆角的外置虚线框，用于增强视觉整体感。这个外置框不使用形状的实线边框，也不会改变连线按文字实际边界吸附的计算；它同样会包含在 PNG / SVG 导出中。如果需要「带底色的文字块」，请使用 `shape` 的 `note` 或 `process` 等形状。

### 排版建议

- 主标题：`fontSize: 28–34`，`fontWeight: 700`。
- 正文：`fontSize: 16–20`，`fontWeight: 400–500`。
- 辅助说明：`fontSize: 13–15`，颜色可用 `#64748b`。
- 正文宽度建议 360–640；宽度太窄会导致很多折行。
- 标题行高约等于 `fontSize × 1.5`，文本块之间建议留出 30–50px 间距。

### 文本画板示例

```json
{
  "version": 1,
  "title": "周会纪要",
  "background": "dots",
  "elements": [
    {
      "id": "title",
      "type": "text",
      "x": 96,
      "y": 96,
      "w": 520,
      "text": "本周重点",
      "style": {
        "fontSize": 34,
        "fontWeight": 700,
        "textColor": "#1f2937"
      }
    },
    {
      "id": "subtitle",
      "type": "text",
      "x": 96,
      "y": 156,
      "w": 560,
      "text": "先对齐目标，再拆分任务",
      "style": {
        "fontSize": 16,
        "textColor": "#64748b"
      }
    },
    {
      "id": "body",
      "type": "text",
      "x": 96,
      "y": 236,
      "w": 520,
      "text": "1. 完成发布计划评审\n2. 确认灰度范围\n3. 周五前同步结果",
      "style": {
        "fontSize": 20,
        "fontWeight": 500
      }
    }
  ]
}
```

---

## 5. 画流程图与常用图形

墨板没有「流程图容器」对象。常用图形和流程图符号都使用 `shape` 元素，流程图由三种元素组成：

- `shape`：形状节点，包括常用图形和流程图符号（开始、处理、判断……）
- `line`：带箭头的连线，使用 `startId`、`endId` 吸附到形状、文本、手绘、思维导图主题节点或其他画布对象、批注圆圈
- `text`：分支标签（是 / 否）、标题、说明

### 形状字段

| 字段 | 必需 | 说明 |
| --- | --- | --- |
| `id` | 建议 | 唯一 id，供连线引用 |
| `type` | 是 | 固定为 `"shape"` |
| `shape` | 是 | 形状类型，见下方「常用图形」和「流程图形状」 |
| `x`、`y` | 是 | 形状左上角坐标 |
| `w`、`h` | 建议 | 建议使用默认尺寸；缺省为 170 × 92，最小 30 × 24 |
| `text` | 否 | 形状内的文字，自动换行并居中 |
| `style` | 否 | 外观，见下表 |

#### 常用图形

| `shape` | 名称 | 建议尺寸 | 默认填充 |
| --- | --- | --- | --- |
| `rect` | 矩形 | 168 × 96 | `#ffffff` |
| `roundRect` | 圆角矩形 | 168 × 96 | `#ffffff` |
| `ellipse` | 椭圆 | 160 × 104 | `#ffffff` |
| `diamond` | 菱形 | 176 × 112 | `#ffffff` |
| `triangle` | 三角形 | 152 × 120 | `#ffffff` |
| `arrow` | 箭头 | 196 × 88 | `#ffffff` |
| `star` | 星形 | 136 × 132 | `#ffffff` |

常用图形也可以输入文字、拖动缩放并作为连线端点，适合制作非标准流程图和普通示意图。

#### 流程图形状

| `shape` | 名称 | 建议尺寸 | 默认填充 |
| --- | --- | --- | --- |
| `terminal` | 开始 / 结束 | 152 × 56 | `#e3f6ee` |
| `process` | 处理 | 172 × 88 | `#ffffff` |
| `decision` | 判断 | 196 × 108 | `#fff4dc` |
| `data` | 输入 / 输出 | 172 × 88 | `#e8f1ff` |
| `document` | 文档 | 176 × 96 | `#efeaff` |
| `database` | 数据库 | 166 × 96 | `#e2f7f8` |
| `manual` | 手动操作 | 172 × 88 | `#fdeaf4` |
| `preparation` | 准备 | 172 × 88 | `#ecfdf0` |
| `connector` | 连接点 | 84 × 84 | `#ffffff` |
| `note` | 便签 | 188 × 112 | `#fff2b2` |

#### 形状样式

| 字段 | 默认值 | 说明 |
| --- | --- | --- |
| `fill` | 对应形状的默认填充 | 可写 `"none"` 透明 |
| `stroke` | `#475569` | 边框颜色 |
| `strokeWidth` | 2 | 边框粗细，范围 1–20 |
| `fontSize` | 18 | 形状内文字字号，范围 8–96 |
| `textColor` | `#1f2937` | 形状内文字颜色 |

### 连线字段

| 字段 | 必需 | 说明 |
| --- | --- | --- |
| `id` | 建议 | 唯一 id |
| `type` | 是 | 固定为 `"line"` |
| `startId` | 是 | 起点吸附的画布元素或批注圆圈 id |
| `endId` | 是 | 终点吸附的画布元素或批注圆圈 id |
| `startNodeId` | 否 | 起点吸附到思维导图时指定的具体主题节点 id |
| `endNodeId` | 否 | 终点吸附到思维导图时指定的具体主题节点 id |
| `x1`、`y1`、`x2`、`y2` | 否 | 旧版自由端点坐标；现在仅用于绘制中的临时位置，不保存无吸附端点的连线 |
| `style` | 否 | 线条样式，见下表 |

吸附规则：

- 连线两端都必须吸附到有效目标，自动裁剪到两个目标（元素、思维导图主题节点或批注圆圈）的边框，位置随目标移动。目标如果是形状，端点会按该形状的实际轮廓裁剪（包括圆角、椭圆、菱形、箭头、星形、文档、数据库等），而不是按外接矩形。
- 在界面中如果一端没有吸附目标，会弹出候选形状框；关闭或取消候选框时，这条尚未完整吸附的线段会被删除。通过 JSON 导入的缺少 `startId` / `endId` 的连线也会被丢弃。
- 当连线两端的目标边界发生重叠时，连线会在画布和导出结果中隐藏；目标分开后恢复显示，连线数据本身仍保留。
- `startId` / `endId` 可以是画布元素的 id（`shape`、`text`、`markdown`、`table`、`mindmap`、`filelink`、`todo`、`ink`），也可以是顶层 `comments` 中批注圆圈的 id；不能引用连线，也不能直接填思维导图节点 id。
- 当 `startId` / `endId` 指向思维导图时，可以用 `startNodeId` / `endNodeId` 指向导图内部的具体主题节点；省略或节点不存在时回退到整张导图。
- 当 `startId` 指向思维导图且 `startNodeId` 为空，表示从整张导图引出；当 `endId` 指向思维导图且 `endNodeId` 为空或指向中心节点时，表示指向整张导图。这两种情况下导图外围会显示表示整体连接的虚线框；指向其他主题节点时不显示。
- 两端引用同一个元素，或引用不存在的 id 时，这条连线会被丢弃。
- 连线不支持内置文字标签；分支标签请用独立的 `text` 元素放在线的旁边。

#### 连线样式

| 字段 | 默认值 | 说明 |
| --- | --- | --- |
| `stroke` | `#475569` | 线条颜色 |
| `strokeWidth` | 2 | 粗细，范围 1–20 |
| `routing` | `"straight"` | `"straight"` 直线、`"elbow"` 折线、`"curve"` 曲线 |
| `startArrow` | `false` | 起点是否带箭头 |
| `endArrow` | `true` | 终点是否带箭头 |
| `dashed` | `false` | 是否虚线 |

### 流程图排版建议

- 最常见的结构是自上而下：开始 → 处理 → 判断 → 处理 → 结束。
- 主流程保持同一列中心线；处理框宽度用 172–200，纵向间距留 70–100。
- 判断的「是」分支可向下走主流程；「否」分支放到右侧或左侧，标签放在线的上方或右侧。
- 交叉连线可以用 `routing: "elbow"` 折线连到另一个形状；小分支也可以使用 `curve`。
- 建议把主流程的 `terminal`、`process`、`decision` 使用标准尺寸，再以固定行距放置。例如：

  `y = 160 + 行号 × 168`，同一列中心对齐。

- 连线元素放在形状之前，这样箭头和形状相接处会由形状盖住；分支标签放在形状之后，避免被连线盖住。
- 循环或回退连线：先规划好形状位置，再用 `routing: "elbow"` 绕开其他形状。
- 流程图不会自动排布。AI 需要自己确保形状、文字、标签互不重叠。

### 流程图示例

```json
{
  "version": 1,
  "title": "内容发布流程",
  "background": "dots",
  "elements": [
    {
      "id": "flow_l1",
      "type": "line",
      "startId": "flow_start",
      "endId": "flow_draft"
    },
    {
      "id": "flow_l2",
      "type": "line",
      "startId": "flow_draft",
      "endId": "flow_review"
    },
    {
      "id": "flow_l3",
      "type": "line",
      "startId": "flow_review",
      "endId": "flow_publish"
    },
    {
      "id": "flow_l4",
      "type": "line",
      "startId": "flow_review",
      "endId": "flow_revise"
    },
    {
      "id": "flow_l5",
      "type": "line",
      "startId": "flow_revise",
      "endId": "flow_draft",
      "style": {
        "routing": "elbow"
      }
    },
    {
      "id": "flow_l6",
      "type": "line",
      "startId": "flow_publish",
      "endId": "flow_end"
    },
    {
      "id": "flow_start",
      "type": "shape",
      "shape": "terminal",
      "x": 180,
      "y": 160,
      "w": 152,
      "h": 56,
      "text": "开始",
      "style": {
        "stroke": "#0f766e"
      }
    },
    {
      "id": "flow_draft",
      "type": "shape",
      "shape": "process",
      "x": 170,
      "y": 276,
      "w": 172,
      "h": 88,
      "text": "撰写内容"
    },
    {
      "id": "flow_review",
      "type": "shape",
      "shape": "decision",
      "x": 158,
      "y": 420,
      "w": 196,
      "h": 108,
      "text": "审核通过？",
      "style": {
        "stroke": "#b45309"
      }
    },
    {
      "id": "flow_revise",
      "type": "shape",
      "shape": "process",
      "x": 450,
      "y": 430,
      "w": 172,
      "h": 88,
      "text": "修改内容"
    },
    {
      "id": "flow_publish",
      "type": "shape",
      "shape": "process",
      "x": 170,
      "y": 600,
      "w": 172,
      "h": 88,
      "text": "发布内容"
    },
    {
      "id": "flow_end",
      "type": "shape",
      "shape": "terminal",
      "x": 180,
      "y": 764,
      "w": 152,
      "h": 56,
      "text": "结束",
      "style": {
        "stroke": "#0f766e"
      }
    },
    {
      "id": "flow_yes",
      "type": "text",
      "x": 270,
      "y": 544,
      "w": 28,
      "text": "是",
      "style": {
        "fontSize": 14,
        "fontWeight": 600,
        "textAlign": "center",
        "textColor": "#15803d"
      }
    },
    {
      "id": "flow_no",
      "type": "text",
      "x": 378,
      "y": 446,
      "w": 28,
      "text": "否",
      "style": {
        "fontSize": 14,
        "fontWeight": 600,
        "textAlign": "center",
        "textColor": "#b91c1c"
      }
    },
    {
      "id": "flow_loop_note",
      "type": "text",
      "x": 412,
      "y": 378,
      "w": 128,
      "text": "修改后重新提交",
      "style": {
        "fontSize": 13,
        "textColor": "#64748b"
      }
    },
    {
      "id": "flow_title",
      "type": "text",
      "x": 96,
      "y": 64,
      "w": 520,
      "text": "内容发布流程",
      "style": {
        "fontSize": 30,
        "fontWeight": 700,
        "textColor": "#1f2937"
      }
    }
  ]
}
```

---

## 6. 画思维导图

一个 `mindmap` 元素就是一张自动排版的思维导图。AI 只需要提供树结构，**不需要也不应该为节点计算坐标**。

### 字段

| 字段 | 必需 | 说明 |
| --- | --- | --- |
| `id` | 建议 | 唯一 id |
| `type` | 是 | 固定为 `"mindmap"` |
| `x`、`y` | 是 | 根节点中心点的世界坐标 |
| `theme` | 否 | 主题编号 0–5，默认 0 |
| `fontSize` | 否 | 基础字号 10–40，默认 17 |
| `tree` | 是 | 树结构，见下表 |

### `tree` 节点

| 字段 | 必需 | 说明 |
| --- | --- | --- |
| `id` | 建议 | 导图内部唯一 id |
| `text` | 是 | 节点文字 |
| `side` | 否 | 只对根节点的直接子节点有效：`"left"` 或 `"right"` |
| `children` | 否 | 子节点数组，递归结构 |

规则：

- 根节点可以省略 `side`；直接子节点如果省略 `side`，按顺序交替为右、左、右、左……
- 更深的节点没有 `side`；它们继承所属一级分支的左右方向。
- 同一侧的节点按 `children` 中的顺序从上到下排列。
- 导图连线由系统自动绘制；**不要**为导图节点创建 `line` 元素。
- 不要为节点设置 `x`、`y`、`w`、`h`；系统根据文字自动计算节点尺寸。
- 层级建议不超过 4 层；规范化时最多允许 30 层。文字过长会自动换行，节点最大宽度约 216–246px。
- 多个独立的主题请使用多个 `mindmap` 元素；每个元素有自己的 `x`、`y`。不同导图之间注意留出空间。

### 主题

| `theme` | 名称 | 主色 |
| --- | --- | --- |
| 0 | 靛蓝 | `#4f46e5` |
| 1 | 松石 | `#0f766e` |
| 2 | 柑橘 | `#ea580c` |
| 3 | 莓果 | `#db2777` |
| 4 | 琥珀 | `#b7791f` |
| 5 | 石墨 | `#334155` |

导图会自动处理根节点、一级节点、叶子节点的填色、文字颜色和连线颜色，不需要为单个节点设置样式。

### 布局建议

- 根节点 `x`、`y` 是中心。左右两侧都会扩展，给左右留出足够空间。
- 每侧多个一级分支时，导图会纵向占据较大空间；可读性优先，不要把过多主题塞进一张导图。
- 思维导图不会避开其他元素；和其他形状/文本放置时，要主动留出至少 200px 的水平或垂直间隔。

### 思维导图示例

```json
{
  "version": 1,
  "title": "季度增长计划",
  "background": "plain",
  "elements": [
    {
      "id": "mind_title",
      "type": "text",
      "x": 96,
      "y": 64,
      "w": 520,
      "text": "季度增长计划",
      "style": {
        "fontSize": 30,
        "fontWeight": 700,
        "textColor": "#1f2937"
      }
    },
    {
      "id": "mind_1",
      "type": "mindmap",
      "x": 900,
      "y": 430,
      "theme": 0,
      "fontSize": 17,
      "tree": {
        "id": "mind_root",
        "text": "增长目标",
        "children": [
          {
            "id": "mind_product",
            "text": "产品",
            "side": "right",
            "children": [
              {
                "id": "mind_product_exp",
                "text": "核心体验"
              },
              {
                "id": "mind_product_new",
                "text": "新功能",
                "children": [
                  {
                    "id": "mind_product_launch",
                    "text": "上线节奏"
                  }
                ]
              }
            ]
          },
          {
            "id": "mind_market",
            "text": "市场",
            "side": "left",
            "children": [
              {
                "id": "mind_market_brand",
                "text": "品牌活动"
              },
              {
                "id": "mind_market_channel",
                "text": "渠道合作"
              }
            ]
          },
          {
            "id": "mind_ops",
            "text": "运营",
            "side": "right",
            "children": [
              {
                "id": "mind_ops_growth",
                "text": "用户增长",
                "children": [
                  {
                    "id": "mind_ops_new",
                    "text": "拉新"
                  },
                  {
                    "id": "mind_ops_retention",
                    "text": "留存"
                  }
                ]
              },
              {
                "id": "mind_ops_content",
                "text": "内容运营"
              }
            ]
          }
        ]
      }
    }
  ]
}
```

---

## 7. Markdown、待办卡片与其他元素（按需使用）

下面列出 Markdown 卡片、待办卡片以及文件链接、表格等可选元素，AI 需要时可以使用。

### Markdown 卡片 `markdown`

| 字段 | 必需 | 说明 |
| --- | --- | --- |
| `id` | 建议 | 唯一 id |
| `type` | 是 | `"markdown"` |
| `x`、`y` | 是 | 卡片左上角 |
| `w` | 否 | 宽度，范围 220–1400，默认 440 |
| `source` | 是 | Markdown 源码字符串；不能为空 |

`h` 不需要提供，高度会按内容和宽度自动计算。Markdown 卡片支持标题、粗体、斜体、下划线（使用 `<u>…</u>`）、删除线、行内代码、链接文本、有序/无序/任务列表、引用、代码块、表格和分隔线；图片语法会渲染为 `[图片：说明]` 占位文本，链接以高亮文本显示。JSON 中的换行必须写成 `\n`。

Markdown 示例：

```json
{
  "version": 1,
  "title": "Markdown 通知",
  "background": "dots",
  "elements": [
    {
      "id": "md_notice",
      "type": "markdown",
      "x": 120,
      "y": 120,
      "w": 440,
      "source": "# 发布提醒\n\n今天是 **发布日**，请<u>提前检查回滚方案</u>。\n\n- 10:00 灰度\n- 14:00 全量\n\n> 请留意发布时间。"
    }
  ]
}
```

### 待办卡片 `todo`

| 字段 | 必需 | 说明 |
| --- | --- | --- |
| `id` | 建议 | 唯一 id，可供连线引用 |
| `type` | 是 | `"todo"` |
| `x`、`y` | 是 | 卡片左上角 |
| `w` | 否 | 宽度，范围 220–800，默认 320 |
| `title` | 否 | 标题，缺省为「待办清单」 |
| `items` | 否 | 待办数组，最多 100 条；每项为 `{ "text": "内容", "done": false }` |

`h` 不需要提供，高度会根据待办内容和宽度自动计算；宽度变化时也会重新排版。`done` 为 `true` 时显示为已完成，可以在页面上直接点击复选框切换。待办卡片属于 `elements`，可以被连线吸附，也可以被批注引用。

待办示例：

```json
{
  "version": 1,
  "title": "发布待办",
  "background": "dots",
  "elements": [
    {
      "id": "todo_release",
      "type": "todo",
      "x": 120,
      "y": 140,
      "w": 320,
      "title": "发布前检查",
      "items": [
        { "text": "准备发布材料", "done": true },
        { "text": "通知团队", "done": false },
        { "text": "检查回滚方案", "done": false }
      ]
    }
  ]
}
```

### 文件链接 `filelink`

| 字段 | 必需 | 说明 |
| --- | --- | --- |
| `id` | 建议 | 唯一 id |
| `type` | 是 | `"filelink"` |
| `x`、`y` | 是 | 卡片左上角 |
| `w` | 否 | 宽度，范围 180–900，默认 320；高度固定 68 |
| `url` | 是 | 本地文件路径、`file://`、`http(s)` 或 `mailto:` 链接 |
| `label` | 否 | 显示名称；缺省使用文件名 |

本地文件路径可以写 Windows 盘符路径或 `file://` 地址。通过 `http://` 预览访问白板时，浏览器通常会拦截直接打开本地文件，此时双击会提示并复制路径；直接打开 `index.html` 时可直接跳转。

### 表格 `table`

| 字段 | 必需 | 说明 |
| --- | --- | --- |
| `id` | 建议 | 唯一 id |
| `type` | 是 | `"table"` |
| `x`、`y`、`w`、`h` | 是 | 表格位置和尺寸 |
| `rows`、`cols` | 否 | 行数、列数，范围分别为 1–80 和 1–20；默认 3 |
| `cells` | 建议 | 二维字符串数组，`cells[行][列]` |
| `style` | 否 | `fill`、`stroke`、`strokeWidth`、`headerFill`、`fontSize`、`textColor`、`header` |

`style.header` 为 `true` 时第一行作为表头。

界面中点击表格工具会弹出 8 × 8 方格图，按住拖选行数和列数；松开后生成的表格会先跟随鼠标移动，点击画布放置，按 `Esc` 可取消。AI 生成的 JSON 仍然直接提供 `rows`、`cols` 和 `cells`。

手绘 `ink` 元素主要面向鼠标绘制，AI 自动生成时通常不需要使用。

---

## 8. 可以直接发给 AI 的提示词

```text
请先阅读 `docs/AI-USAGE.md`，并按照其中的墨板 JSON v1 规范为墨板生成画板。

硬性要求：
1. 只输出一个 JSON 对象，不要 Markdown 代码围栏，不要解释文字。
2. 顶层必须有 elements 数组；version 为 1。
3. 所有元素 id 唯一；line 的 startId/endId 只能引用实际存在的画布元素或批注圆圈 id。
4. 常用图形和流程图的形状与线段分开输出；分支标签使用单独的 text 元素。
5. 思维导图只输出 mindmap 元素，节点放在 tree.children 中，不要给节点写坐标，不要为导图连线写 line。
6. 所有颜色使用 #rrggbb 或 #rgb；坐标自行排布并避免重叠。
7. 输出前检查：JSON 可解析、id 不重复、线段的端点 id 存在。

我的需求：
<这里写你要画的主题、层级、流程分支、文本内容等>
```

如果 AI 能执行页面脚本，可在生成后追加一句：

```text
把生成的画板对象通过 window.applyImportedData(board) 传入页面。
```

---

## 9. 提交前自检

- [ ] JSON 能被解析，顶层是对象，含 `elements` 数组。
- [ ] 每个元素有正确的 `type`，画布元素 id 唯一。
- [ ] 每条 `line` 的 `startId` / `endId` 都存在，且是画布元素或批注圆圈 id，不是连线或导图节点 id。
- [ ] 批注放在顶层 `comments` 中且 `targetId` 指向存在的元素；不要把批注写进 `elements`。
- [ ] 思维导图批注使用 `targetNodeId` 指向 `tree` 中存在的主题节点，而不是只指向整张导图。
- [ ] 形状的 `shape` 是有效类型；文本和形状文字使用的是 `text` 字段。
- [ ] Markdown 卡片使用 `markdown` 元素，源码放在 `source` 字段中。
- [ ] 待办卡片使用 `todo` 元素，`items` 中每项包含 `text` 和 `done`，没有把待办写进批注。
- [ ] 文本没有写 `h`，宽度和字号合理，换行不会和其他对象重叠。
- [ ] 导图节点只写文字和 `children`，没有节点坐标；根节点直接子节点的 `side` 分布合理。
- [ ] 颜色全部是十六进制；需要透明的填充使用 `"none"`。
- [ ] 没有注释、尾随逗号或 Markdown 代码围栏（如果用户要求原始 JSON）。
- [ ] 已按最终内容验证一次导入；导入后自动缩放至全部内容，可检查整体效果。
