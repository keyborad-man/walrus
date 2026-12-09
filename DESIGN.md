---
name: "Walrus"
description: "饥荒联机版（DST）自托管开服管理面板的暖纸角色收藏柜视觉系统，以浅色暖奶油文具纸为主面、深色午夜收藏柜为暗面。"
colors:
  berry-primary: "#c42865"
  berry-primary-hover: "#ab1e55"
  crimson-destructive: "#c42340"
  dark-berry-primary: "#ff7eb3"
  dark-berry-primary-hover: "#ff94c0"
  dark-crimson-destructive: "#f4667b"
  stationery-cream: "#fff7ea"
  rail-cream: "#faf0dd"
  paper-white: "#ffffff"
  elevated-cream: "#f5ecdc"
  secondary-lilac-mist: "#f2ecfa"
  hover-lilac: "#ede4ff"
  indigo-ink: "#2a2f5a"
  muted-indigo: "#535a80"
  warm-hairline: "#e1d6c3"
  dashed-lilac-border: "#c3bdd9"
  terminal-midnight: "#1b1e36"
  dark-cabinet-bg: "#16182b"
  dark-rail-bg: "#121424"
  dark-card-bg: "#1f233b"
  dark-elevated-bg: "#282c4a"
  dark-cream-ink: "#f6f2ec"
  dark-muted-ink: "#acb0cf"
  dark-primary-ink: "#141628"
  dark-ink-border: "#8991c7"
  dark-sticker-keyline: "#282d4d"
  shelf-blush: "#ffe5ee"
  shelf-blush-ink: "#821840"
  shelf-mint: "#e2f6ec"
  shelf-mint-ribbon: "#1e7a53"
  shelf-mint-ink: "#124d34"
  shelf-sky: "#e1f0ff"
  shelf-sky-ribbon: "#2564b8"
  shelf-sky-ink: "#173f73"
  shelf-lilac: "#ece3ff"
  shelf-lilac-ribbon: "#613cc2"
  shelf-lilac-ink: "#3b2078"
  shelf-butter: "#fff0b8"
  shelf-butter-ribbon: "#996200"
  shelf-butter-ink: "#5e3d04"
  shelf-dormant: "#ece6db"
  shelf-dormant-ribbon: "#5c607a"
  shelf-dormant-ink: "#474d6b"
  dark-shelf-blush: "#391d34"
  dark-shelf-mint: "#15332d"
  dark-shelf-sky: "#162b47"
  dark-shelf-lilac: "#2a204d"
  dark-shelf-butter: "#362c1a"
  dark-shelf-dormant: "#1d2034"
  season-autumn: "#a84414"
  season-winter: "#1e5ca8"
  season-spring: "#1a704b"
  season-summer: "#946000"
  phase-day: "#ebb134"
  phase-dusk: "#dd5667"
  phase-night: "#455999"
typography:
  display:
    fontFamily: '"Fredoka", "ZCOOL KuaiLe", "PingFang SC", "Hiragino Maru Gothic ProN", "Microsoft YaHei UI", -apple-system, BlinkMacSystemFont, sans-serif'
    fontSize: "25px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  headline:
    fontFamily: '"Fredoka", "ZCOOL KuaiLe", "PingFang SC", "Hiragino Maru Gothic ProN", "Microsoft YaHei UI", -apple-system, BlinkMacSystemFont, sans-serif'
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "0.005em"
  title:
    fontFamily: '"Fredoka", "ZCOOL KuaiLe", "PingFang SC", "Hiragino Maru Gothic ProN", "Microsoft YaHei UI", -apple-system, BlinkMacSystemFont, sans-serif'
    fontSize: "15px"
    fontWeight: 600
    lineHeight: 1.375
    letterSpacing: "0.005em"
  body:
    fontFamily: '-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei UI", "Microsoft YaHei", sans-serif'
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
  label:
    fontFamily: '-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei UI", "Microsoft YaHei", sans-serif'
    fontSize: "11.5px"
    fontWeight: 600
    lineHeight: 1.39
    letterSpacing: "0em"
  mono:
    fontFamily: '"Recursive", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace'
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1.5
    letterSpacing: "0em"
    fontVariation: '"MONO" 1, "CASL" 0'
rounded:
  sm: "8px"
  md: "10px"
  lg: "12px"
  xl: "14px"
  panel: "16px"
  card: "18px"
  popover: "20px"
  modal: "22px"
  sticker: "24px"
  full: "9999px"
spacing:
  sticker-pad: "5px"
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "20px"
  xl: "24px"
  page-x: "32px"
  rail: "72px"
  container-max: "1320px"
components:
  button-primary:
    backgroundColor: "{colors.berry-primary}"
    textColor: "{colors.paper-white}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "6px 16px"
    height: "36px"
  button-primary-hover:
    backgroundColor: "{colors.berry-primary-hover}"
    textColor: "{colors.paper-white}"
  button-outline:
    backgroundColor: "{colors.paper-white}"
    textColor: "{colors.indigo-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "6px 16px"
    height: "36px"
  button-secondary:
    backgroundColor: "{colors.secondary-lilac-mist}"
    textColor: "{colors.indigo-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "6px 16px"
    height: "36px"
  button-warning:
    backgroundColor: "{colors.shelf-butter}"
    textColor: "{colors.shelf-butter-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "6px 16px"
    height: "36px"
  button-destructive:
    backgroundColor: "{colors.crimson-destructive}"
    textColor: "{colors.paper-white}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "6px 16px"
    height: "36px"
  input-default:
    backgroundColor: "{colors.paper-white}"
    textColor: "{colors.indigo-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "6px 14px"
    height: "36px"
  card-stationery:
    backgroundColor: "{colors.paper-white}"
    textColor: "{colors.indigo-ink}"
    rounded: "{rounded.card}"
    padding: "20px"
  sticker-outer:
    backgroundColor: "{colors.paper-white}"
    textColor: "{colors.indigo-ink}"
    rounded: "{rounded.sticker}"
    padding: "5px"
  badge-default:
    backgroundColor: "{colors.shelf-lilac}"
    textColor: "{colors.shelf-lilac-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "2px 10px"
  badge-success:
    backgroundColor: "{colors.shelf-mint}"
    textColor: "{colors.shelf-mint-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "2px 10px"
  badge-warning:
    backgroundColor: "{colors.shelf-butter}"
    textColor: "{colors.shelf-butter-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "2px 10px"
  badge-destructive:
    backgroundColor: "{colors.shelf-blush}"
    textColor: "{colors.shelf-blush-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "2px 10px"
  rail-nav-active:
    backgroundColor: "{colors.shelf-lilac}"
    textColor: "{colors.shelf-lilac-ink}"
    rounded: "{rounded.panel}"
    width: "44px"
    height: "44px"
  cluster-tab-active:
    backgroundColor: "{colors.shelf-lilac}"
    textColor: "{colors.shelf-lilac-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "4px 12px"
  ribbon-flag:
    backgroundColor: "{colors.shelf-mint-ribbon}"
    textColor: "{colors.paper-white}"
    typography: "{typography.title}"
    width: "30px"
    height: "38px"
---

# Design System: Walrus

## Overview

**Creative North Star: "暖纸角色收藏柜（The Character Goods Collector's Shelf）"**

Walrus 是一款面向个人服主与好友圈的自托管《饥荒联机版》（Don't Starve Together, DST）开服管理面板。该视觉系统脱胎于 `pop-culture-shelf-character-goods-catalog` 视觉世界，彻底告别冷冰冰的深灰 SaaS/Docker 容器后台以及旧版松针夜营（Night Camp）主题，把每一份朋友共同经营的 DST 存档雕琢成陈列架上一张张带编号丝带旗、白色模切贴纸外框与幸存者角色头像的轻粉彩收藏卡，同时在信息密度、键盘效率与排障路径上保持 100% 干脆利落的运维工具水准。

整套系统以双面同等精雕的主题并行运行：**浅色模式（暖奶油文具纸，Warm Stationery Cream）**是默认主面，以暖纸纤维质感、深靛蓝墨水与六组轻粉彩展示板构成清爽温暖的日常操作台；**深色模式（午夜收藏柜，Cozy Midnight Collector's Cabinet）**则将同一套收藏架语言转译为深靛午夜底板与丝绒感暗粉彩展示板，而非简单反色或扁平纯黑。在落地实现中，系统对最初方向稿做了两处务实校准：浅色主按钮与丝带色从亮粉加深至浆果玫红（`#c42865`）以稳健满足 WCAG AA 对比度（5.47:1），桌面左侧图标导轨定型为 `72px`（`lg:w-[72px]`）以容纳圆形海象徽章与清晰点击热区。

在视觉约束上，本系统坚持只呈现真实采集的服务器状态与在线玩家，不虚构装饰性指标；所有自定义字体与角色素材均离线内置于前端构建产物，确保单二进制 / Docker 离线部署时呈现完全一致的视觉品质。

**Key Characteristics:**
- **模切贴纸双层卡片（Die-Cut Sticker Cards）**：以 5px 宽的白色（暗色下为深靛紫）胶贴外框包裹同心圆角粉彩展示板，形成可触摸的纸品收藏感。
- **缺口编号书签旗（Notched Ribbon Flags）**：每张活跃世界卡片左上角垂挂 30×38px 缺口丝带旗标（`RibbonFlag`），按崩溃优先、活跃其后的顺序编号，让异常世界一眼跳出。
- **双面平等色阶与严格 WCAG AA 对比**：浅色暖奶油文具纸与深色午夜收藏柜共享语义映射，所有主按钮、丝带旗、状态胶囊与正文对比度均实测 ≥ 5.1:1。
- **离线自托管圆润字体阶梯**：`Fredoka`（拉丁与等宽数字）+ `ZCOOL KuaiLe`（中文展示标题）+ `Recursive`（`MONO 1, CASL 0` 等宽遥测数据）三组字体本地打包。
- **超窄导轨 + 7 标签吸顶上下文**：桌面端以 72px 极简图标导轨配悬浮世界切换器，进入任意集群后由吸顶 7 胶囊栏承接概览、控制台、玩家、配置、模组、备份与文件视图。

## Colors

以暖奶油文具纸与深靛蓝墨水为底色骨架，用六组带独立底板、边框、高对比丝带色与专属深墨色的粉彩收藏色板承担语义分组，并在深色模式下完整映射为午夜丝绒色板；同时在 `@theme` 中统一覆写了 Tailwind 的 `emerald`、`amber`、`red`、`sky`、`slate` 五套色阶，确保全站所有页面与确认弹窗天然贴合本系统色调。

### Primary
- **浆果玫红主色（Berry Primary / `--primary`）** (`#c42865`，悬停 `--primary-hover` `#ab1e55`，前景色 `#ffffff`)：浅色模式下用于核心创建动作（新建世界、登录提交、启动世界、修复模组）与高亮焦点环（`--ring`）。白字对比度实测 **5.47:1**（悬停 **6.89:1**），稳过 WCAG AA。
- **流光浆果粉（Dark Berry Primary / `.dark --primary`）** (`#ff7eb3`，悬停 `#ff94c0`，前景色 `--primary-foreground` `#141628`)：深色午夜收藏柜下的主操作色与焦点环，配午夜深墨文字实现 **7.56:1**（AAA 级）对比度。
- **告警深绯红（Crimson Destructive / `--destructive`）** (浅色 `#c42340` 配 `#ffffff`，对比度 **5.74:1**；深色 `#f4667b` 配 `#141628`，对比度 **5.98:1**)：用于高危删除确认、崩服警告横幅胶囊及侧栏崩服红点。

### Secondary
六组粉彩展示板色系各自绑定 4 枚令牌（底板 `--shelf-*`、边框 `--shelf-*-border`、丝带 `--shelf-*-ribbon`、深墨 `--shelf-*-ink`）：
- **薄荷绿（Mint / 森林分片与健康运行）**：浅色底板 `#e2f6ec` / 边框 `#9fd9be` / 丝带 `#1e7a53`（白字 5.30:1） / 墨色 `#124d34`（板字 8.72:1）；深色丝绒底板 `#15332d` / 边框 `#2e7565` / 丝带 `#6de0b0`（暗字 11.01:1） / 墨色 `#cdf8e6`（11.77:1）。用于运行中徽章、森林（Master）分片节点与第 1 顺位健康世界卡。
- **晴空蓝（Sky / 洞穴分片与宿主机状态）**：浅色底板 `#e1f0ff` / 边框 `#a2ccf5` / 丝带 `#2564b8`（白字 5.84:1） / 墨色 `#173f73`（9.08:1）；深色底板 `#162b47` / 边框 `#35639c` / 丝带 `#7ec2ff`（暗字 9.40:1） / 墨色 `#d6edff`（11.84:1）。用于洞穴（Caves）分片、宿主机 CPU/RAM/磁盘摘要段及信息徽章。
- **淡丁香紫（Lilac / 选中态与全局导航高亮）**：浅色底板 `#ece3ff` / 边框 `#c3aff2` / 丝带 `#613cc2`（白字 7.16:1） / 墨色 `#3b2078`（10.22:1）；深色底板 `#2a204d` / 边框 `#5e4ca6` / 丝带 `#c5abff`（暗字 9.06:1） / 墨色 `#ebe1ff`（11.86:1）。用于激活的左侧导轨按钮、7 标签吸顶选中胶囊、命令面板高亮行及引导卡底色。
- **黄油暖黄（Butter / 警告、版本更新与过渡状态）**：浅色底板 `#fff0b8` / 边框 `#e7c966` / 丝带 `#996200`（白字 5.12:1） / 墨色 `#5e3d04`（8.58:1）；深色底板 `#362c1a` / 边框 `#7d6630` / 丝带 `#ffd670`（暗字 12.85:1） / 墨色 `#fff1c2`（12.15:1）。用于停服/回档警示按钮、Steam/面板更新提示徽章、缺失 Token 横幅及过期模组流光边框。
- **樱桃腮红（Blush / 崩服世界与危险分区）**：浅色底板 `#ffe5ee` / 边框 `#f0b0c7` / 丝带 `#c42865`（白字 5.47:1） / 墨色 `#821840`（8.22:1）；深色底板 `#391d34` / 边框 `#824069` / 丝带 `#ff85b7`（暗字 7.91:1） / 墨色 `#ffd4e6`（11.30:1）。专用于崩溃世界的展示板与日志/危险操作折叠区。
- **休眠米灰（Dormant / 已停止与归档世界）**：浅色底板 `#ece6db` / 边框 `#d2cab9` / 丝带 `#5c607a`（白字 6.16:1） / 墨色 `#474d6b`（6.65:1）；深色底板 `#1d2034` / 边框 `#353b5c` / 丝带 `#9ca2c7`（暗字 7.15:1） / 墨色 `#b8bdd9`（8.65:1）。用于底部紧凑休眠归档条与停止态徽章。

### Tertiary
DST 领域原生季节与昼夜钟表色：
- **四季文字色（`--season-*`）**：浅色下秋 `#a84414`、冬 `#1e5ca8`、春 `#1a704b`、夏 `#946000`；深色下分别提亮为秋 `#f29d72`、冬 `#82c5ff`、春 `#6de0b0`、夏 `#ffd670`。用于 `SeasonBadge` 图标与集群概览时钟读数。
- **昼夜三段钟面色（`--phase-*`）**：浅色下白昼 `#ebb134`、黄昏 `#dd5667`、黑夜 `#455999`；深色下为白昼 `#f2c45a`、黄昏 `#f27e8d`、黑夜 `#8fa4ea`。专用于 `DSTClockDial` 与 `DSTClockHeroDial` 的三段圆弧。

### Neutral
- **浅色纸面与墨水**：页面主底色 `--background` (`#fff7ea`，叠加极淡三色质数偏置纸浆斑点) + 边栏底色 `--surface-sidebar` (`#faf0dd`) + 卡片纯白面 `--card` / `--popover` / `--sticker-keyline` (`#ffffff`) + 次级抬升底 `--surface-elevated` (`#f5ecdc`) / `--muted` (`#f4ebdc`) + 次级淡紫底 `--secondary` (`#f2ecfa`) + 悬停底 `--surface-hover` (`#ede4ff`)。主墨水 `--foreground` / `--ink-border` (`#2a2f5a`，与主底色对比度 **11.95:1**)，次级说明墨水 `--muted-foreground` (`#535a80`，与主底色 **6.28:1**，与纯白卡片 **6.68:1**)。边框体系分为暖纸细线 `--border` (`#e1d6c3`)、贴纸外框线 `--sticker-outer-border` (`#ddd2be`)、输入框描边 `--input` (`#cfc7de`) 与虚线结构线 `--border-strong` (`#c3bdd9`)。
- **深色午夜收藏柜与奶油墨水**：页面主底色 `--background` (`#16182b`) + 边栏底色 `--surface-sidebar` (`#121424`) + 卡片底色 `--card` (`#1f233b`) + 浮层底色 `--popover` (`#242844`) + 抬升底 `--surface-elevated` (`#282c4a`) + 悬停底 `--surface-hover` (`#33385e`) + 输入框底 `--surface-input` (`#1a1d33`) + 贴纸外框填充 `--sticker-keyline` (`#282d4d`)。主墨水 `--foreground` (`#f6f2ec`，对主底 **15.70:1**，对卡片 **13.83:1**)，次级墨水 `--muted-foreground` (`#acb0cf`，对卡片 **7.24:1**)。边框阶梯为 `--border` (`#32375c`)、`--sticker-outer-border` (`#485082`)、`--border-strong` (`#4c5385`) 与高可见度墨线 `--ink-border` (`#8991c7`)。
- **独立终端底板（`--surface-terminal`）**：浅色下固定保持深靛黑 `#1b1e36`（边框 `#32375c`），深色下进一步压沉至 `#0e101e`（边框 `#2e3357`），确保崩服堆栈日志与控制台输出始终具备高可读性。

### Named Rules
**The AA Berry Ribbon Rule.** 所有实心主按钮与丝带旗标必须严格满足 WCAG AA（≥ 4.5:1）：浅色模式使用浆果玫红（`#c42865`）配纯白字（5.47:1），深色模式切换为流光浆果粉（`#ff7eb3`）配午夜墨字（`#141628`，7.56:1），禁止在浅粉底上直接使用白字。

**The Semantic Shelf Tint Rule.** 六组粉彩展示板具有固定语义分工：Blush 严格保留给崩溃与高危态，Dormant 专用于停止/休眠态，Butter 用于警告/更新/过渡态，Lilac 用于当前导航与选中态，Mint 与 Sky 分别对应森林/洞穴与正常运行世界（活跃世界按 `mint → sky → lilac → butter → blush` 循环区分卡片，崩溃世界始终强制 Blush）。

**The Twin-Cabinet Parity Rule.** 浅色暖奶油文具纸是默认入口面，深色午夜收藏柜是同等设计精度的暗面，通过 `localStorage['walrus-theme']` 与 `<meta name="theme-color">`（`#FFF7EA` / `#16182B`）在首屏脚本中零闪烁同步，任何新增语义表面都必须同时声明浅/深两套令牌。

## Typography

**Display Font:** `"Fredoka"`, `"ZCOOL KuaiLe"`（离线自托管于 `web/public/fonts/`，回退 `"PingFang SC"`, `"Hiragino Maru Gothic ProN"`, `"Microsoft YaHei UI"`, `-apple-system`, `sans-serif`）
**Body Font:** `-apple-system`, `BlinkMacSystemFont`, `"PingFang SC"`, `"Hiragino Sans GB"`, `"Microsoft YaHei UI"`, `"Microsoft YaHei"`, `sans-serif`
**Label/Mono Font:** `"Recursive"`（离线自托管可变字体 `recursive-latin-var.woff2`，锁定 `font-variation-settings: "MONO" 1, "CASL" 0`，回退 `ui-monospace`, `SFMono-Regular`, `Menlo`, `Consolas`, `monospace`）

**Character:** 展示层用圆润饱满的几何无衬线 `Fredoka` 搭配手写圆体 `ZCOOL KuaiLe`，为页面主标、世界卡名、丝带编号与游戏天数注入亲切的手账与收藏品气质；正文层回归清晰锐利的系统黑体以确保中文长说明、设置项和表格信息高速扫描不费力；等宽遥测层由带轻微人文暖意的 `Recursive` 承担，在保持严格等宽对齐的同时与整体圆润风貌融为一体。

### Hierarchy
- **Display** (`700` / `600`, `25px`–`26px` 桌面端、`22px` 移动端, 行高 `1.2`, 字距 `-0.01em` 到 `-0.015em`)：用于登录卡主标题（`26px`）、控制台品牌标题（`25px`）以及 `PageHeader` 的 `h1`（`22px` → `sm:25px`），启用 `.font-display` 与 `tabular-nums`。
- **Headline** (`700`, `20px`, 行高 `1.25`, 字距 `0.005em`)：用于活跃世界收藏卡标题、集群概览时钟主读数、初始化左侧品牌名以及空大厅主标题。
- **Title** (`600` / `700`, `15px`–`17px`, 行高 `1.35`–`1.4`, 字距 `0.005em`)：用于 `Dialog` 弹窗标题（`17px`）、底部在线幸存者与近期活动区标题（`16px`）、标准 `CardTitle`（`15px`）及休眠世界行标题（`15px`）。
- **Body** (`400` / `500`, `13px`, 行高 `1.6`)：全站主要正文、按钮文字、输入框内容及页面副标题（副标题约束 `max-w-2xl` 防止行宽过长）；辅助描述与表内说明使用 `12px`（行高 `1.5`）。
- **Label** (`600`, `11px`–`12px`, 行高 `1.33`–`1.4`)：用于表单 `Label`（`12px`）、状态胶囊与 `Badge`（`11.5px`）、集群子标签导航（`12px` / 移动端 `11.5px`）以及紧凑指示徽标（`10px`–`11px`）。不采用全大写字母间距拉宽的强行标签风。
- **Mono** (`500` / `600`, `10.5px`–`12px`, `tabular-nums`, `"MONO" 1, "CASL" 0`)：用于服务器端口、PID、内存 MB、运行时间、玩家名额分数（`2/6`）、`KU_ID`、`Ctrl K` 快捷键帽与崩服 Lua 错误日志。

### Named Rules
**The Self-Hosted Rounded Voice Rule.** `Fredoka`（`latin` 与 `latin-ext` 子集）、`ZCOOL KuaiLe` 与 `Recursive` 均通过 `@font-face` 从本地 `/fonts/` 加载并随二进制离线分发，禁止引入 Google Fonts 等外部在线字体链接；展示标题、丝带编号与钟表天数必须使用展示字体族。

**The Tabular Telemetry Rule.** 任何动态数字（玩家数、天数、端口、CPU/RAM/磁盘占比、内存 MB、时间戳、PID）必须启用等宽数字（`tabular-nums`），涉及连接信息、端口、标识码与日志时一律切换至 `Recursive` 等宽变体（`"MONO" 1, "CASL" 0`）。

## Layout

系统采用「超窄固定图标导轨 + 宽松居中内容画布」的操作系统式空间框架，在高信息密度运维与松弛舒适的收藏架呼吸感之间保持平衡。

- **桌面端应用骨架（`>= 1024px`）**：左侧固定 `72px` 宽的圆润图标导轨（`--surface-sidebar`，右侧虚线分隔），顶部为 `48×48px` 圆形海象徽章，中部垂直排列主导航图标按钮（按钮 `44×44px`，间距 `10px`），底部收纳主题切换、中英语言切换与退出按钮；点击世界图标在 `left: 80px; top: 72px` 处展开 `288px` 宽的「集群快速切换悬浮卡」。主内容区左偏移 `72px`，最大内容宽度 `1320px` 居中，内边距 `px-8 py-6`（`32px / 24px`）。
- **吸顶集群上下文顶栏（`>= 1024px`）**：进入任意 `/clusters/:id/*` 路由时，顶部吸顶展开双行透明磨砂栏（`bg-background/94 backdrop-blur-sm`，底边虚线），首行左为面包屑与集群下拉切换器、右为 `SeasonBadge` + `ShardStateBadge` + `Ctrl K` 触发器；次行为可横向滚动的 **7 标签胶囊导航**（概览 / 控制台 / 玩家 / 配置 / 模组 / 备份 / 文件）。
- **移动端适配（`< 1024px`）**：左侧导轨收起，切换为 `56px`（`h-14`）吸顶移动顶栏（含菜单按钮、海象徽标、当前页名、首页新建世界主 CTA 或全局搜索按钮及主题切换）；点击菜单滑出 `288px`（`max-w-[85vw]`）完整树状导航抽屉，带焦点陷阱与滚动锁定；集群子页面在顶栏下方附带紧凑集群选择器与横向滚动 7 标签条。
- **仪表盘四段纵向节律（`space-y-4` / `16px`）**：
  1. **指令优先顶栏**：左侧品牌标题 + 4 角星饰，居中胶囊状 `Ctrl K` 命令触发栏（`h-11`，`max-w-2xl`），右侧描边「导入 ZIP」与实心浆果红「新建世界」。
  2. **四段粉彩摘要彩带（SummaryRibbon）**：1 列（移动）→ 2 列（`sm`）→ 非对称 4 列 `0.95fr / 1fr / 1.45fr / 0.95fr`（`xl`），横向串联在线世界与人数（Mint）、崩服急救直达或全员健康（Blush/Lilac）、宿主机 CPU/RAM/磁盘（Sky，≥ 85% 自动切 Blush）与 DST 服务端版本/更新（Butter）。
  3. **三列收藏世界展示架**：活跃与崩溃世界按 `1` 列 → `md:2` 列 → `xl:3` 列排布（`gap-5` / `20px`；仅 1 个活跃世界时收缩为 `max-w-xl` 避免过度拉宽），崩服世界永远排在 `#1` 顺位。下方紧贴紧凑的单行化「休眠世界归档条」。
  4. **两栏底部运营带（`lg:grid-cols-12`，`gap-5`）**：左 `7` 列展示全服实时在线幸存者头像墙，右 `5` 列展示真实审计与崩服动态流。
- **集群概览与认证页面**：集群概览以 `space-y-6`（`24px`）组织：顶部双列贴纸框整合季节时钟（`5` 列）与森林/洞穴内部拓扑（`7` 列），其下为双列分片进程卡、双列快捷操作与在线玩家卡及可折叠危险区。登录页居中呈现单张 `424px` 宽的模切贴纸卡；初始化页在 `max-w-4xl` 内以 `5:7` 分布左侧丁香紫引导手册与右侧配置表单（移动端收拢为 3 枚步骤胶囊条）。
- **断点体系**：沿用 Tailwind v4 规范：`sm` (`640px`)、`md` (`768px`)、`lg` (`1024px`)、`xl` (`1280px`)。

## Elevation & Depth

系统采用「**模切贴纸双边描框 + 靛蓝微色漫反射阴影 + 虚线纸品分割**」的混合层级哲学，拒绝无边框泛光玻璃拟态，也不使用生硬的纯黑或新粗野主义实心偏移阴影。静息卡片通过 `1.5px` 清晰轮廓与极轻的底缘阴影稳贴在暖纸底板上；焦点卡（世界卡、概览主卡、认证卡）通过 `5px` 宽的白色胶贴外圈形成物理层叠感；可交互卡片在支持悬停的精密指针设备上轻抬 `-2px` 并加深描边。

### Shadow Vocabulary
- **卡片微漫反射阴影（`--card-shadow`）**：浅色 `box-shadow: 0 8px 22px -12px rgba(42, 47, 90, 0.2), 0 2px 5px -2px rgba(42, 47, 90, 0.07)`；深色 `box-shadow: 0 12px 28px -12px rgba(4, 5, 16, 0.72), 0 2px 5px rgba(4, 5, 16, 0.45)`。用于 `.surface-card`、`.sticker-card` 与 `.sticker-outer`。
- **主按钮色泽投影**：`box-shadow: 0 2px 8px -2px color-mix(in srgb, var(--primary) 45%, transparent)`。仅用于 `Button` 的 `default` 变体，禁用态自动移除。
- **导轨激活胶囊阴影**：`box-shadow: 0 4px 12px -4px rgba(42, 47, 90, 0.28)`。用于桌面左侧激活图标按钮及顶部海象徽标。
- **搜索命令栏与摘要彩带轻阴影**：`box-shadow: 0 3px 12px -6px rgba(42, 47, 90, 0.18)` / `0 4px 16px -10px rgba(42, 47, 90, 0.18)`。
- **悬浮切换卡阴影**：`box-shadow: 0 18px 48px -14px rgba(42, 47, 90, 0.28)`，配 `ring-2` 贴纸外圈。用于桌面世界快速切换 Popover。
- **模态框与命令面板深阴影**：`box-shadow: 0 24px 60px -14px rgba(26, 28, 54, 0.4)`（`CommandPalette` 尾值 `0.45`），叠加 `bg-[#1a1c36]/55 backdrop-blur-[2px]` 深靛半透遮罩与 `ring-2` 贴纸白边。
- **丝带旗与头像微浮阴影**：`RibbonFlag` 使用 `drop-shadow(0 2px 4px rgba(42, 47, 90, 0.2))`；`CharacterAvatar` 使用 `box-shadow: 0 2px 6px -2px rgba(42, 47, 90, 0.2)`。

### Named Rules
**The Die-Cut Keyline Elevation Rule.** 核心展示卡、弹窗、命令面板与角色头像的视觉层次优先依靠「外圈胶贴留白（`5px` 内距或 `ring-2` `--sticker-keyline`）+ `1.5px` 清晰边框 + 靛蓝微色投影」建立，禁止使用硬边偏移阴影或高饱和外发光。

**The Dashed Stationery Seam Rule.** 结构分区线（左侧导轨右边、集群顶栏底边、弹窗头尾分隔、卡片内部指标舱、抽屉与登录卡头部分隔）统一采用 `1px dashed` 虚线（`--border-strong` 或对应色板边框色），传递手账撕纸线与精致纸品装帧感。

## Shapes

整体形态语言围绕「**圆润同心角 + 1.5px 清晰描线 + 标志性剪影**」展开，避免锐利直角带来的工业冷感：

- **同心圆角阶梯**：
  - 紧凑操作与小按钮：`8px`（`--radius-sm`）
  - 标准按钮、输入框、选择框与列表项：`12px`（`--radius-lg`）
  - 导轨图标按钮、内部子面板与提醒块：`16px`（`rounded-2xl`）
  - 标准 `Card`、四段摘要彩带与模切贴纸内板：`18px`（`rounded-[18px]`）
  - 悬浮切换卡、底部展示卡与通知容器：`20px`（`rounded-[20px]`）
  - `Dialog` 模态框、`CommandPalette` 与移动端底部 Sheet 顶角：`22px`（`rounded-[22px]`）
  - `.sticker-outer` 模切外框与空大厅主卡：`24px`（`rounded-[24px]`）；搭配 `5px` 内距与 `18px` 内板圆角，满足 `24 - 5 ≈ 18` 的视觉同心关系。
  - 全胶囊与圆形徽章：`9999px`（`rounded-full`），用于状态 `Badge`、7 标签集群导航、分段筛选器、`Ctrl K` 搜索栏、`Switch` 开关与圆形幸存者头像。
- **边框描线策略**：常规交互控件与卡片统一 `1.5px` 实线描边（卡片弱边界用 `--border`，描边按钮与主控元素用高对比 `--ink-border`）；桌面导轨当前激活按钮提升至 `2px` 墨线，形成清晰视觉锚点。
- **专属图形剪影与纸面底纹**：
  - 缺口书签丝带旗（`RibbonFlag`）：`30×38px` 带底端 V 形燕尾缺口的 SVG 旗标，外框 `1.6px` `--ink-border` 描线。
  - 16 刻度世界时钟徽章（`DSTClockHeroDial`）：带白边外环、墨线表圈、白昼/黄昏/黑夜三段弧与居中显示天数的圆形表盘。
  - 质数偏置无网格底纹：全局 `body` 采用 `97×89px / 131×113px / 163×149px` 三组互质尺寸的微弱暖浆纸点；认证页 `.catalog-sprinkle-bg` 采用四色互质偏置糖粒点缀，天然避免呆板方格网纹。

## Components

所有组件均内建 `focus-visible` 浆果色焦点环（`2px` `--ring` 配 `2px` 偏移）、精密指针悬停保护，以及触感按压反馈（`.pressable`：`active` 时缩至 `0.975`，`150ms` 弹性缓出）。

### Buttons
干脆利落且带有按压弹性的文具按钮（`Button`，`web/src/components/ui/button.tsx`）。
- **Shape:** 圆角 `12px`（`default` 高 `36px`、`px-4`；`lg` 高 `44px`、`px-5`；`icon` `36×36px` / 桌面 `32×32px`）；`sm` 变体使用 `8px` 圆角（`min-h-8`、`px-3`、`12px` 字号）。统一 `1.5px` 边框与 `600` 字重。
- **Primary (`default`):** 实心 `--primary` 背景配 `--primary-foreground` 文字与主色轻投影；悬停切 `--primary-hover`；禁用回退至 `--secondary` 底色与 `--muted-foreground` 文字且移除投影。
- **Outline (`outline`):** 纯白/深靛卡片底色配 `1.5px` 高对比 `--ink-border` 边框，用于「导入 ZIP」「控制台」「进入世界」等次要但高频的桌面动作，悬停切 `--surface-hover`。
- **Secondary / Ghost:** `secondary` 使用 `--secondary` 底配 `--border-strong`；`ghost` 透明底仅悬停显现 `--surface-hover`。
- **Semantic (`warning` / `dangerOutline` / `destructive` / `success`):** `warning` 采用黄油色板（停服、回档）；`dangerOutline` 采用樱桃腮红色板；`destructive` 采用实心深绯红（删除集群）；`success` 采用调和后的 `emerald-600`（深色 `emerald-500` 配 `#121424` 深墨字）。

### Chips
以全胶囊圆角（`9999px`）和 4 令牌色板构成的高辨识度状态标签系统。
- **通用 `Badge`（`ui/badge.tsx`）：** `1px` 边框、内边距 `2px 10px`、`11.5px` 加粗字，提供 7 种语义变体：`default`（Lilac）、`secondary`（Elevated）、`success`（Mint）、`warning`（Butter）、`destructive`（Blush）、`info`（Sky）、`muted`（Dormant）。
- **分片状态徽章（`ShardStateBadge`）：** 沿用同款全胶囊外观，在 `running` 态前置带 `2.6s` 呼吸扩散波纹（`.dst-live-ring`）的翠绿指示点；`starting`/`stopping` 态配旋转加载图标；`degraded`/`crashed`/`stopped` 分别对应黄油、腮红与休眠色板。
- **季节与分片胶囊（`SeasonBadge` / `ShardPill`）：** `SeasonBadge` 为白底胶囊，含四季图标（或 `md` 尺寸下的迷你 `DSTClockDial`）+ 季节名 + `Fredoka` 天数；世界卡内的双联 `ShardPill` 左侧显示分片名、右侧以 `Recursive` 等宽字体直出内存占用（如 `420MB`）或异常状态。

### Cards / Containers
清晰的纸卡与双层贴纸展示架构成页面的主要信息承载面。
- **Standard Card (`Card` / `ui/card.tsx`):** 圆角 `18px`，底色 `--card`，`1.5px` `--border` 实线描边与 `--card-shadow`；头/内容区内边距移动端 `16px`、桌面 `20px`。开启 `sticker` 启用 `--sticker-outer-border`（或按分片覆盖 `--sticker-border`）；开启 `interactive` 启用悬停边线加亮与 `-2px` 轻抬。
- **Die-Cut Collectible Card (`.sticker-outer`):** 标志性双层收藏卡。外层为 `24px` 圆角、`5px` 内距、`--sticker-keyline` 填充与 `1.5px` `--sticker-outer-border`；内层嵌套 `18px` 圆角、`1.5px` 同色系边框与粉彩底板（`--shelf-*`）。用于仪表盘活跃/崩溃世界卡、集群概览主时钟拓扑卡、登录主卡与初始化左侧手册。
- **Compact Dormant Strip:** 仪表盘已停止世界收敛为单块 `18px` 圆角休眠米灰条（`--shelf-dormant`），行间由细线分隔，每行含半透明迷你时钟、标题、状态徽章与「配置 / 启动」双快捷操作。

### Inputs / Fields
简洁低噪声、高可读性的表单输入组件（`ui/input.tsx`、`ui/switch.tsx`）。
- **Input & Select:** 圆角 `12px`，高 `40px`（桌面 `36px`），内边距 `6px 14px`，`1.5px` `--input` 描边配 `--surface-input` 底色与 `13px` 正文；悬停切 `--border-strong`；聚焦切 `--ring` 边框并带 `2px` 20% 透明主色柔光环；禁用态 `55%` 透明。
- **SecretInput:** 封装 `Input` 并在右侧内置 `28×28px` 显示/隐藏明文切换按钮（带 `aria-pressed`），密码不匹配等校验错误以 `--destructive` 描边与提示文案呈现。
- **Switch:** 胶囊形开关（移动 `44×24px` 带扩展触摸热区，桌面 `36×20px`），开启态为实心 `--primary` 配主前景色圆钮，关闭态为 `--secondary` 配 `--border-strong` 描边与 `200ms` 滑移过渡。

### Navigation
轻量持久、键盘优先的多层级导航架构（`AppShell.tsx`、`ui/tabs.tsx`、`CommandPalette.tsx`）。
- **Desktop 72px Icon Rail:** 固定于左侧，按钮尺寸 `44×44px`、`16px` 圆角。默认态 `bg-card/85` 配 `1.5px` `--border`；激活态切为 `--shelf-lilac` 底色、`--shelf-lilac-ink` 图标、`2px` `--ink-border` 墨线与激活阴影。世界切换图标右上角挂载集群数量胶囊（出现崩服时自动切换为红色告警圆点）；Steam 与设置图标在有更新时挂载黄油色圆点。
- **Sticky 7-Tab Cluster Header & `TabList`:** 集群内顶部吸顶栏以 `9999px` 胶囊呈现 7 个子页面，激活态为丁香紫底 + `1.5px` `--ink-border/80` 描线。页内通用 `TabList` 支持 `bar`（底边虚线）、`segmented`（白底圆角槽）与 `pills` 三种形态，内置基于 `ResizeObserver` 与 `translate3d` 的 `200ms` 滑动高亮指示胶囊，完整支持左右方向键与 Home/End 键盘导航。
- **Command Palette (`Ctrl+K` / `/`):** 居中悬浮 `22px` 圆角面板（`max-w-xl`），`ring-2` 贴纸外框、虚线搜索头尾、丁香紫高亮选中行，并内置高危停服/重启二次确认弹窗。

### Dialogs
高对比度、无障碍完备的模态容器（`ui/dialog.tsx`、`ConfirmDialog.tsx`）。
- **Style:** `22px` 圆角（`sheet` 变体移动端贴底仅顶角 `22px`），`--popover` 底色、`1.5px` `--border-strong` 边框、`ring-2` `--sticker-keyline` 贴纸外圈与深靛遮罩；头尾均以虚线分隔，底栏附 `--surface-elevated/60` 托底，内建焦点陷阱、Escape 关闭与焦点还原。
- **ConfirmDialog:** 按 `warning` / `danger` 语义渲染警示框，删除集群等不可逆操作支持 `confirmTextMatch` 强制键入集群 ID 校验。

### Signature Components
本视觉世界最具辨识度的专属组件与动效约定：
- **Notched Corner Ribbon (`RibbonFlag` & `SparkleAccent`):** 定位在 `.sticker-outer` 左上角（`-top-1.5 left-5`），`30×38px` 缺口丝带旗标内嵌 `Fredoka` 粗体数字排名（或矢量 4 角星标，严格禁用 Unicode 符号字符）。浅色下旗内数字为纯白，深色下反转为 `#141628` 保证暗色高亮丝带上的极高可读性。
- **Illustrated DST Clock (`DSTClockHeroDial` & `DSTClockDial`):** 16 刻度表盘配白边贴纸外环、墨线表圈、三色昼夜弧段（非当前阶段降透明以聚焦当前时段）及 `500ms` 旋转指针，中心以 `Fredoka` 展示当前游戏天数。
- **Keylined Survivor Portraits & Mascot (`CharacterAvatar` & `WalrusLogo`):** 圆形幸存者头像以 `1.5px` 墨线内框 + `2px` `--sticker-keyline` 白色贴纸外环包裹，并按序循环分配 5 种粉彩衬底色；戴苏格兰贝雷帽的海象图标提供全彩贴纸 `mascot` 与继承文字色的 `mono` 两种变体。
- **Motion & Reduced-Motion Grammar:** 定义四组专属缓动曲线：`--ease-out` (`cubic-bezier(0.22, 1, 0.36, 1)`)、`--ease-bounce` (`cubic-bezier(0.16, 1, 0.3, 1)`)、`--ease-in-out` (`cubic-bezier(0.65, 0, 0.35, 1)`)、`--ease-drawer` (`cubic-bezier(0.32, 0.72, 0, 1)`)，默认过渡时长 `160ms`。含入场轻落（`.shelf-settle`，`220ms`，按卡片序号错峰 `40ms`）、在线呼吸波纹（`.dst-live-ring`）、过期模组黄油色旋转边框（`.mod-update-glow`，`3.2s`）与登录报错微震（`.auth-form-shake`，`280ms`）。在 `@media (prefers-reduced-motion: reduce)` 下全面停用位移、呼吸环、骨架扫光与摇晃动画，将旋转加载图标平滑降级为轻缓透明度脉冲。

## Do's and Don'ts

### Do:
- **Do** 在新增卡片或表面时成对维护浅色（暖奶油文具纸）与深色（午夜收藏柜）两套 CSS 自定义属性，并确保文字与背景对比度满足 WCAG AA（≥ 4.5:1）。
- **Do** 为焦点级展示卡使用 `.sticker-outer`（`24px` 外圆角 + `5px` `--sticker-keyline` 内距）嵌套 `18px` 圆角粉彩内板，保持同心圆角与纸品模切质感。
- **Do** 为结构性分隔线优先采用 `border-dashed border-[var(--border-strong)]` 虚线，并在所有动态数字、端口、PID、内存与 `KU_ID` 上应用 `tabular-nums` 与 `Recursive` 等宽字体。
- **Do** 将崩服世界置于仪表盘首位（`#1`），并强制赋予 Blush 色板、醒目 `destructive` 警告横幅与一步直达日志/模组修复的快捷路径。
- **Do** 仅使用内联 SVG 渲染 `RibbonFlag` 图标、时钟刻度、海象徽标与 Lucide 图标，确保矢量锐利度与主题色实时响应。
- **Do** 保持所有自定义字体（`Fredoka`、`ZCOOL KuaiLe`、`Recursive`）与角色头像自托管离线加载，并为所有非必要位移动效提供 `@media (prefers-reduced-motion: reduce)` 降级保护。

### Don't:
- **Don't** 在浅色模式下用低对比亮粉（如旧稿 `#FF6BA7`）直接搭配白色按钮或丝带文字；必须使用实测达标的 `#c42865`（浅色配白字）与 `#ff7eb3`（深色配 `#141628` 墨字）。
- **Don't** 将界面回退为通用深灰冷色调 Docker 后台风格、重度霓虹发光玻璃拟态，或引入不属于本世界的新粗野主义硬边偏移投影。
- **Don't** 在页面标题或区块标题上方添加无意义的装饰性全大写英文 eyebrow / kicker 小标。
- **Don't** 在 `RibbonFlag`、状态徽章或导航控件中使用 Unicode 表情或文本星号替代绘制的 SVG 图标。
- **Don't** 打破六组粉彩板的语义分工（例如将 Blush 用于正常状态，或把已停服的休眠世界放到高饱和粉彩展示卡上与在线世界抢焦点）。
- **Don't** 在未接入真实后端采集数据的情况下编造仪表盘指标、趋势曲线或假日志，也不得引入依赖外网 CDN 的字体或图标资源。
