SHELL := /bin/bash

# 构建命令选择：macOS 使用 container 命令，其他平台使用 docker
OS := $(shell uname -s)
ifeq ($(OS),Darwin)
    BUILD_CMD := container
else
    BUILD_CMD := docker
endif

IMAGE_NAME ?= oplus-web
VERSION ?= latest

# 运行容器相关配置
CONTAINER_NAME ?= oplus-web
BACKEND_HOST ?= oplus-backend
BACKEND_PORT ?= 80
IMAGE ?= $(IMAGE_NAME):latest

.PHONY: all docs flow container container-start container-dev-start container-stop clean

# 默认目标：生成合并文档 + 构建镜像
all: docs flow container

# 生成合并文档 (docsify-combine)
docs:
	@echo ">> 生成合并文档 (docsify-combine)"
	npm run combine
	@echo ">> 文档生成完成"

# 编译 flow 模块（独立 webpack 构建）
# 依赖：flow 模块内需先有 node_modules；vendored 组件 bpmn-js-token-simulation
#       还需其自己的 min-dom@0.2.0（含 lib/query，npm 不会自动装到该位置）；
#       bpmnlint-plugin-oplus 的规则通过 ../../i18n-bpmn/customTranslate 引用组件目录下的
#       i18n-bpmn，npm 以复制方式安装 file: 依赖后该相对路径无法解析，需改为软链。
# 注意：以下路径均相对 $(FLOW_DIR)（flow 目标内会先 cd 到该目录）
FLOW_DIR := src/webapp/app/modules/flow
FLOW_VENDOR_MIN_DOM := components/bpmn-js-token-simulation/node_modules/min-dom

flow:
	@echo ">> 编译 flow 模块"
	cd $(FLOW_DIR) && \
		([ -d node_modules ] || npm install --no-audit --no-fund) && \
		([ -d "$(FLOW_VENDOR_MIN_DOM)/lib" ] || (mkdir -p "$(FLOW_VENDOR_MIN_DOM)" && cp -R node_modules/bpmn-js-token-simulation/node_modules/min-dom/* "$(FLOW_VENDOR_MIN_DOM)"/)) && \
		([ -L node_modules/bpmnlint-plugin-oplus ] || (rm -rf node_modules/bpmnlint-plugin-oplus && ln -s ../components/bpmnlint-plugin-oplus node_modules/bpmnlint-plugin-oplus)) && \
		npm run build
	@echo ">> flow 模块编译完成"

# 本地构建前端资源，再打包镜像，如：make container VERSION=1.1
container: flow
	@echo ">> 本地构建前端资源"
	npm run build
	@echo ">> 使用 $(BUILD_CMD) 打包镜像 $(IMAGE_NAME):$(VERSION)"
	$(BUILD_CMD) build -f container/Dockerfile -t $(IMAGE_NAME):$(VERSION) .
	@echo ">> 镜像 $(IMAGE_NAME):$(VERSION) 构建完成"

# 创建并启动 oplus-web 容器
container-start:
	-$(BUILD_CMD) rm -f $(CONTAINER_NAME) 2>/dev/null || true
	$(BUILD_CMD) create --name $(CONTAINER_NAME) -e BACKEND_HOST=$(BACKEND_HOST) -e BACKEND_PORT=$(BACKEND_PORT) -d $(IMAGE)
	$(BUILD_CMD) start $(CONTAINER_NAME)
	@echo ">> 容器 $(CONTAINER_NAME) 已启动"

# 开发模式：挂载宿主 dist 目录到容器静态目录，dist 变更后刷新浏览器即可
container-dev-start:
	-$(BUILD_CMD) rm -f $(CONTAINER_NAME) 2>/dev/null || true
	$(BUILD_CMD) create --name $(CONTAINER_NAME) -e BACKEND_HOST=$(BACKEND_HOST) -e BACKEND_PORT=$(BACKEND_PORT) -v $(CURDIR)/dist:/usr/share/nginx/html -d $(IMAGE)
	$(BUILD_CMD) start $(CONTAINER_NAME)
	@echo ">> 容器 $(CONTAINER_NAME) 已启动（挂载宿主 dist 目录）"

# 停止并删除 oplus-web 容器
container-stop:
	-$(BUILD_CMD) stop $(CONTAINER_NAME) 2>/dev/null || true
	-$(BUILD_CMD) rm -f $(CONTAINER_NAME) 2>/dev/null || true
	@echo ">> 容器 $(CONTAINER_NAME) 已停止并删除"

# 清理构建结果和临时文件
clean:
	rm -rf dist test-package build tmp output
	@echo ">> 构建结果与临时文件已清理"
