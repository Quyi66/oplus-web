#!/bin/sh
# vim:sw=4:ts=4:et

# 兼容官方 nginx 镜像的 /docker-entrypoint.d 机制：
#   1. 遍历 /docker-entrypoint.d/ 下的可执行 shell 脚本并按序执行
#   2. 最后 exec 透传容器 command（如 "nginx -g daemon off;"）

set -e

entrypoint_log() {
    if [ -z "${NGINX_ENTRYPOINT_QUIET_LOGS:-}" ]; then
        echo "$@"
    fi
}

if [ "$1" = "nginx" ] || [ "$1" = "nginx-debug" ]; then
    if find "/docker-entrypoint.d/" -mindepth 1 -maxdepth 1 -type f -print -quit 2>/dev/null | read -r v; then
        entrypoint_log "$0: /docker-entrypoint.d/ is not empty, will attempt to perform configuration"

        entrypoint_log "$0: Looking for shell scripts in /docker-entrypoint.d/"
        find "/docker-entrypoint.d/" -follow -maxdepth 1 -type f -name '*.sh' -print | sort -V | while read -r f; do
            if [ -x "$f" ]; then
                entrypoint_log "$0: Launching $f"
                "$f"
            else
                # 部分离线构建会丢失可执行位，此时仍通过 sh 运行，保证配置脚本必然生效
                entrypoint_log "$0: Running $f (not executable, via sh)"
                sh "$f"
            fi
        done

        entrypoint_log "$0: Configuration complete; ready for start up"
    else
        entrypoint_log "$0: No files found in /docker-entrypoint.d/, skipping configuration"
    fi
fi

exec "$@"
