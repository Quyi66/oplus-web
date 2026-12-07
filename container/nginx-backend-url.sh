#!/bin/sh
set -e

# 生成后端代理地址：
#   1. 若指定了 BACKEND_HOST 与 BACKEND_PORT（推荐），拼接生成 http://<host>:<port>
#   2. 否则若显式指定了 BACKEND_URL（向后兼容），直接使用
#   3. 否则使用内置默认地址
if [ -n "${BACKEND_HOST}" ] && [ -n "${BACKEND_PORT}" ]; then
    BACKEND_URL="http://${BACKEND_HOST}:${BACKEND_PORT}"
elif [ -z "${BACKEND_URL}" ]; then
    BACKEND_URL="http://10.1.40.228:18080"
fi

template="/etc/nginx/templates/oplus-web.conf.template"
output="/etc/nginx/conf.d/oplus-web.conf"

if [ ! -f "$template" ]; then
    echo "Template not found: $template" >&2
    exit 1
fi

# 使用 sed 替代 envsubst，避免依赖 gettext
sed -e "s|\${BACKEND_URL}|${BACKEND_URL}|g" \
    "$template" > "$output"

echo "Nginx config generated: BACKEND_URL=${BACKEND_URL}"
