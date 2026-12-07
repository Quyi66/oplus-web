# Oplus Modules

> 企业级自动化运维平台前端模块

## 项目简介

Oplus 是一个无代理模式的自动化运维平台，可以助力完成系统巡检、漏洞扫描、软件包安装、用户权限管理、信息采集等运维工作的自动化。

本项目为 Oplus 平台的前端模块，基于 AngularJS 1.5.8 构建，提供丰富的运维管理功能界面。

## 主要功能

- **资产管理** - 设备信息统一管理和自动化纳管
- **脚本管理** - 运维脚本版本控制和统一管理  
- **作业编排** - 可视化作业流程编排和执行
- **低代码开发** - 数据看板和报表的可视化开发
- **用户权限** - 细粒度的用户和权限管理
- **系统监控** - 实时监控和巡检功能

## 环境要求

- **Node.js**: >=18.0.0（见 package.json `engines`）
- **npm**: >=9.0.0
- **依赖**: 依赖已提交至仓库，支持内网离线编译（编译过程无需访问网络）

## 快速开始

### 1. 安装依赖

```bash
# 安装项目依赖
npm install
```

### 2. 构建项目

```bash
# 构建生产版本（等价于 npm run build）
npm run build

# 或使用 make 构建并打包 Docker 镜像（推荐）
make container VERSION=1.1
```

> 说明：`make container` / `make all` 会先编译 `flow` 模块（webpack 5 独立构建），
> 再执行主构建（webpack 5）并打包镜像。详见 [构建流程](#构建流程)。

### 3. 启动开发服务器

```bash
# 启动开发服务器
npm run serve
```

### 4. 访问应用

开发服务器启动后，可通过以下地址访问：

- 根路径: `http://localhost:8080/`
- 标准路径: `http://localhost:8080/oplus/base/` (推荐，匹配生产环境)

## 项目结构

```
oplus-modules/
├── src/
│   └── webapp/                 # 前端源码
│       ├── app/
│       │   └── modules/        # 功能模块
│       │       ├── acm/        # 资产管理
│       │       ├── dts/        # 数据采集
│       │       ├── jao/        # 作业编排
│       │       ├── flow/       # 流程编排（独立 webpack 5 构建）
│       │       │   └── dist/   # flow 模块独立编译产物
│       │       ├── udp/        # 低代码开发
│       │       └── ...         # 其他模块
│       ├── content/            # 样式和静态资源
│       ├── i18n/               # 国际化文件（zh-cn / en）
│       └── index.html          # 主页面
├── container/                  # Docker 镜像构建配置
├── dist/                       # 构建输出目录
├── docs/                       # 项目文档
├── webpack.config.js           # 主构建配置（webpack 5，传统 script 标签模式）
├── Makefile                    # 构建任务（make all / container / flow）
├── package.json                # 依赖配置
└── README.md                   # 本文档
```

## 开发指南

### 构建流程

项目采用「主构建 + 独立模块构建」的两级构建方式：

1. **flow 模块**（独立构建）：`src/webapp/app/modules/flow/` 拥有自己的 `package.json` 和 webpack 5 配置，
   编译产出 `flow/dist/oplus-flow.js` / `oplus-flow.css`，由 `index.html` 通过 script 标签直接引用。
   这是唯一需要单独编译的模块，其他模块均为主构建直接拷贝源码。
2. **主构建**（webpack 5，传统 script 标签模式）：`npm run build` 编译 HTML、合并国际化
   （`I18nCombinePlugin` 从 `src/webapp/i18n/` 生成 `oplus-lang.js`）、拷贝静态资源至 `dist/`。

`make all` / `make container` 已内置该顺序：先 `make flow` 编译 flow 模块，再执行主构建。

### 可用命令

```bash
# Make 构建（推荐）
make all                 # 生成合并文档 + 编译 flow + 主构建 + 打包镜像
make flow                # 仅编译 flow 模块（自动补齐依赖）
make container VERSION=x # 编译 flow + 主构建 + 打包 Docker 镜像
make container-start     # 创建并启动容器
make container-dev-start # 开发模式：挂载宿主 dist 目录
make container-stop      # 停止并删除容器
make clean               # 清理构建结果和临时文件

# 开发相关
npm run dev              # 开发模式构建和监听
npm run build-dev        # 构建开发版本
npm run serve            # 启动开发服务器
npm run watch            # 监听文件变化（等价于 npm run dev）

# 构建相关
npm run build            # 构建生产版本
npm run clean            # 清理构建文件
npm run dist             # 打包发布版本（等价于 npm run build）

# 构建分析
npm run analyze          # 构建并输出 webpack-bundle-analyzer 报告
npm run optimize:build   # 构建并优化 dist 体积
npm run analyze:static   # 静态资源体积分析

# 工具相关
npm run translator       # 启动翻译工具
npm run detect-cn        # 检测中文文本
npm run combine          # 生成合并版用户文档（docsify-combine）
```

### 模块开发

每个功能模块位于 `src/webapp/app/modules/` 目录下，包含：

- `*.js` - 控制器、服务、指令等JavaScript代码
- `*.html` - HTML模板文件
- `*.scss` - 样式文件
- `assets/` - 模块静态资源

### 国际化

项目支持多语言，语言文件位于 `src/webapp/i18n/` 目录：

- `zh-cn/` - 简体中文
- `en/` - 英文

构建时 `I18nCombinePlugin` 会合并各语言 JSON 生成 `app/modules/oplus-lang.js`，`index.html` 通过 script 标签加载。

> 注意：已移除繁体中文（zh-tw）切换功能及相关依赖（OpenCC）。如需新增语言，在 `src/webapp/i18n/` 下添加对应目录的 JSON 文件即可。

## 常见问题

### Node.js 版本问题

主构建基于 webpack 5，要求 Node >=18（见 package.json `engines`）。flow 模块已同步升级到 webpack 5，同样要求 Node >=18，无需额外参数：

```bash
# 单独编译 flow（已与主构建同为 webpack 5，无需 --openssl-legacy-provider）
npm run build --prefix src/webapp/app/modules/flow
```

### /oplus/base 路径访问问题

如果访问 `http://localhost:8080/oplus/base/` 时遇到静态资源加载失败：

1. 确保已重新构建项目：`npm run build-dev`
2. 重新启动开发服务器：`npm run serve`
3. 开发服务器已配置路径重写，支持两种访问方式

### 内存不足问题

如果构建时遇到内存不足错误，可通过环境变量增加 Node 内存限制：

```bash
# 手动设置 Node 内存上限（例如 4GB）
NODE_OPTIONS="--max-old-space-size=4096" npm run build
```

> 注意：主构建为 webpack 5，Node 引擎要求 `>=18`（见 package.json `engines`）。

## 技术栈

- **前端框架**: AngularJS 1.5.8
- **UI组件**: Bootstrap 3.3.7
- **路由**: UI-Router
- **主构建工具**: Webpack 5（传统 script 标签模式）
- **flow 模块构建**: Webpack 5（独立构建）
- **样式**: SCSS
- **模块化**: AMD/UMD
- **容器化**: Docker（麒麟 Kylin Server + Nginx）

## 文档

- 用户指南位于 `src/webapp/help/`，可通过 `npm run combine` 重新生成合并版文档
- [部署文档](DEPLOYMENT.md) - Docker 镜像部署说明
- [变更记录](CHANGES.md) - 版本变更历史

## 支持与反馈

如遇到问题，请查看：

1. [修复记录](FIX_SUMMARY.md) - 查看已知问题和解决方案
2. [常见问题](#常见问题) - 检查常见问题的解决方法
3. 项目 Issues - 提交新的问题反馈

## 更新日志

- **2026-08**: 移除繁体中文（zh-tw）切换功能及相关依赖（OpenCC）；新增 `make flow` 目标，`make all` / `make container` 先编译 flow 模块；flow 模块由 webpack 4 升级到 webpack 5，与主构建版本一致
- **2025-01-12**: 修复 `/oplus/base` 路径访问问题，完善开发服务器配置
- **2024**: 完成从 Bower 到 NPM 的依赖迁移，解决各种构建问题

## 许可证

本项目为企业内部项目，请遵循企业相关使用规定。
