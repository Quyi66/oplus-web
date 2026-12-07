# Oplus Web 部署文档

本文档说明如何构建并部署 oplus-web Docker 镜像。

## 1. 构建镜像

项目在宿主机本地编译前端（node_modules 已随仓库提交，无需网络），再基于麒麟镜像 `cr.kylinos.cn/kylin/kylin-server-init:v11-2503` 打包运行镜像，仅将 `dist` 与 nginx 配置（位于 `container/`）打包进镜像提供静态文件服务。

> `make container` 会先执行 `make flow` 编译 flow 模块（webpack 5 独立构建，产物为 `app/modules/flow/dist/oplus-flow.js`），再执行主构建 `npm run build`。

```bash
# macOS 使用 container 命令，其他平台使用 docker，构建 oplus-web:<VERSION>
make container VERSION=1.1

# 或直接使用 Docker
docker build -f container/Dockerfile -t oplus-web:1.1 .

# 或使用多架构构建脚本（构建并导出 amd64/arm64 镜像 tar 包到 build/）
bash build-docker.sh
```

> 构建完成后自动清理中间产物 `tmp/`。如需同时生成给同事测试部署的 `test-package/`，设置环境变量：`BUILD_TEST_PACKAGE=1 make container` 或 `BUILD_TEST_PACKAGE=1 npm run build`。

## 2. 启动容器

### 2.1 通过 Makefile（推荐）

```bash
# 创建并启动容器（后端地址由 BACKEND_HOST + BACKEND_PORT 生成）
make container-start

# 开发模式：挂载宿主 dist 目录到容器，dist 变更后刷新浏览器即可生效
make container-dev-start

# 停止并删除容器
make container-stop
```

环境变量（可通过 `make` 参数覆盖，如 `make container-start BACKEND_HOST=10.1.40.228 BACKEND_PORT=18080`）：

- `BACKEND_HOST`：后端服务主机名/IP（默认 `oplus-backend`）
- `BACKEND_PORT`：后端服务端口（默认 `80`）

### 2.2 手动创建容器

```bash
container create --name oplus-web \
  -e BACKEND_HOST=oplus-backend \
  -e BACKEND_PORT=80 \
  -d oplus-web:latest
```

> 兼容旧配置：若显式传入 `BACKEND_URL`，则直接使用该值。

### 2.3 通过 docker-compose

`container/docker-compose.yml` 中 `oplus-web` 服务已配置 `BACKEND_HOST` / `BACKEND_PORT`，可与 `oplus-backend`、`oplus-be-db` 一起编排：

```bash
cd container && docker compose up -d --no-deps oplus-web
```

## 3. 验证部署

### 3.1 检查容器状态

```bash
# 查看容器状态
container ps | grep oplus-web

# 查看容器日志
container logs oplus-web
```

## 4. 容器管理

### 4.1 基本操作

```bash
# 停止容器
container stop oplus-web

# 启动容器
container start oplus-web

# 删除容器
container stop oplus-web && container rm oplus-web
```

### 4.2 清理构建产物与临时文件

```bash
# 清理 dist / test-package / build / tmp / output
make clean
```

## 5. 故障排查

```bash
# 检查容器状态
container ps -a | grep oplus-web

# 测试 nginx 配置
container exec oplus-web nginx -t

# 查看 nginx 生成的代理配置
container exec oplus-web cat /etc/nginx/conf.d/oplus-web.conf

# 查看错误日志
container exec oplus-web cat /var/log/nginx/error.log
```
