# bilibili-comment-exporter (Bilibili-Evolved 组件)

一款基于 Bilibili API 的视频评论区导出工具,以 [Bilibili-Evolved](https://github.com/the1812/Bilibili-Evolved) 自定义组件的形式提供。支持导出主评论和子评论(楼中楼)为 CSV 文件,带有 UTF-8 BOM(Excel 打开不乱码),并内置 IP 属地、用户等级、性别分布的实时统计图表。

本组件由 [bilibili-comment-exporter](https://github.com/heroxv/bilibili-comment-exporter) userscript 移植而来,遵循 Bilibili-Evolved 的 registry 组件规范开发。

## 功能特性

- 📥 **视频导出**:输入视频 BV 号或链接,按热度/时间排序导出单视频评论区
- 📦 **UP主批量**:输入 UP 主 Mid 或主页链接,批量导出其投稿视频的评论区
- 🧵 **楼中楼支持**:可包含子评论,子评论自动分页抓取
- 🛡️ **防风控**:随机延迟 + 超时重试 + Wbi 签名请求
- 📊 **统计图表**:IP 属地 Top 5、用户等级分布、性别比例
- 📈 **实时进度**:抓取进度条、日志控制台、随时取消
- 🎨 **主题适配**:自动适配 Bilibili-Evolved 的明暗主题
- ⚙️ **可配置**:默认排序、默认包含子评论、默认请求延迟可在组件设置中调整

## 安装方法

### 方式一:直接下载文件导入(最简单)

1. 下载本仓库的 [export-comment.js](./export-comment.js)(构建产物,无需自行编译)
2. 打开 Bilibili-Evolved「设置面板 → 组件」
3. 点击「浏览」,选择下载的 `export-comment.js` 文件即可完成安装
4. 安装后在视频页 / 空间页的右下角功能面板中找到「导出评论区」按钮即可使用

### 方式二:通过 URL 添加

在「设置面板 → 组件」的输入框中粘贴组件地址后点击「添加」:

```
https://<你的部署地址>/export-comment.js
```

或使用本地开发服务器构建产物地址(见下文「构建方法」)。

### 使用方式

1. 安装组件后,在视频页或 UP 主空间页的右下角功能面板中会出现「导出评论区」按钮
2. 点击按钮打开导出面板,选择「视频导出」或「UP主批量」标签
3. 填写 BV 号 / 视频链接 / Mid / 主页链接,按需调整选项后点击「开始导出」
4. 抓取过程中可实时查看进度与日志,可随时「取消导出」
5. 导出完成后自动下载 CSV 文件,并展示 IP / 等级 / 性别统计图表,可「重新下载 CSV」

### 组件设置

| 设置项 | 默认值 | 说明 |
|---|---|---|
| 默认排序方式 | 热度优先 | 新面板默认的评论排序方式(热度优先 / 时间优先) |
| 默认包含子评论 | 开启 | 新面板默认是否抓取楼中楼子评论 |
| 默认请求延迟 | 500 ms | 新面板默认的请求间隔延迟 |

## 目录结构

```
export-comment/
├── export-comment.js   # 构建产物(可直接下载导入 Bilibili-Evolved)
├── index.ts            # 组件元数据(widget 入口、URL 匹配、标签)
├── Widget.vue          # 功能面板按钮(DefaultWidget)
├── ExportComment.vue   # 主面板:双 Tab 表单 + 进度面板 + 统计面板 + 导出逻辑
├── options.ts          # 组件选项定义
├── utils.ts            # 纯逻辑工具:MD5 / BV-AV 转换 / Wbi 签名 / API 请求 / CSV
├── index.md            # 组件文档(Bilibili-Evolved 内展示)
└── README.md           # 项目说明(本文件)
```

## 构建方法

仓库内的 `export-comment.js` 为已构建产物,可直接使用。如需修改源码后重新构建,源码与 Bilibili-Evolved 仓库内的 `registry/lib/components/video/export-comment/` 保持一致,构建依赖 Bilibili-Evolved 的 registry 构建体系:

### 方式一:在 Bilibili-Evolved 仓库内构建

```powershell
cd Bilibili-Evolved
pnpm install              # 首次构建前安装依赖
pnpm install --dir registry

# 构建单个组件(产物: registry/dist/components/video/export-comment.js)
# 使用 dev-server 命令客户端(需先启动 dev server):
pnpm tsx dev-tools/dev-server/index.ts          # 启动 dev server
pnpm tsx dev-tools/dev-server/command.ts build component video/export-comment

# 或全量构建所有组件:
pnpm run build-features
```

### 方式二:本地 dev-server 直接安装

启动 Bilibili-Evolved dev-server(默认端口 23333,可用 `dev/dev-server.json` 覆盖)后,在「自定义组件」中直接添加:

```
http://localhost:23333/registry/dist/components/video/export-comment.js
```

dev-server 会按需从内存构建并返回该组件,修改源码后自动生效,适合开发调试。

## 来源与许可

- 原脚本:[bilibili-comment-exporter](https://github.com/heroxv/bilibili-comment-exporter)(heroxv)
- 组件规范参考:[Bilibili-Evolved](https://github.com/the1812/Bilibili-Evolved) registry 组件体系
- 许可:MIT(见 [LICENSE](./LICENSE))
