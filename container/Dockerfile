# syntax=docker/dockerfile:1

# ==============================================================================
# 编译阶段：在麒麟 Kylin V11 镜像中用自带 gcc 与 OpenSSL 3.0 从源码编译新版 Nginx
# 同时编入 headers-more-nginx-module（用于彻底移除 Server 响应头）并去除默认错误页中的 nginx 字样
# ==============================================================================
FROM cr.kylinos.cn/kylin/kylin-server-init:v11-2503 AS nginx-builder

ARG NGINX_VERSION=1.31.11
ARG HEADERS_MORE_VERSION=0.42
ARG NGINX_URL=https://nginx.org/download/nginx-${NGINX_VERSION}.tar.gz
ARG HEADERS_MORE_URL=https://github.com/openresty/headers-more-nginx-module/archive/refs/tags/v${HEADERS_MORE_VERSION}.tar.gz

RUN yum install -y gcc make openssl-devel zlib-devel tar gzip && \
    (yum install -y pcre2-devel || yum install -y pcre-devel) && \
    (command -v curl >/dev/null 2>&1 || yum install -y --allowerasing curl) && \
    yum clean all

RUN mkdir -p /tmp/build/nginx /tmp/build/headers-more && \
    curl -fsSL --retry 3 --retry-delay 2 "${NGINX_URL}" | tar -xz --strip-components=1 -C /tmp/build/nginx && \
    curl -fsSL --retry 3 --retry-delay 2 "${HEADERS_MORE_URL}" | tar -xz --strip-components=1 -C /tmp/build/headers-more && \
    cd /tmp/build/nginx && \
    # 移除内置错误页页脚中的 "<hr><center>nginx</center>" 字样
    sed -i 's|<hr><center>nginx</center>||g' src/http/ngx_http_special_response.c && \
    ./configure \
        --prefix=/etc/nginx \
        --sbin-path=/usr/sbin/nginx \
        --modules-path=/usr/lib64/nginx/modules \
        --conf-path=/etc/nginx/nginx.conf \
        --error-log-path=/var/log/nginx/error.log \
        --http-log-path=/var/log/nginx/access.log \
        --pid-path=/run/nginx.pid \
        --lock-path=/run/nginx.lock \
        --http-client-body-temp-path=/var/cache/nginx/client_temp \
        --http-proxy-temp-path=/var/cache/nginx/proxy_temp \
        --http-fastcgi-temp-path=/var/cache/nginx/fastcgi_temp \
        --http-uwsgi-temp-path=/var/cache/nginx/uwsgi_temp \
        --http-scgi-temp-path=/var/cache/nginx/scgi_temp \
        --user=nginx \
        --group=nginx \
        --with-threads \
        --with-file-aio \
        --with-http_ssl_module \
        --with-http_v2_module \
        --with-http_realip_module \
        --with-http_gzip_static_module \
        --with-http_sub_module \
        --with-http_stub_status_module \
        --add-module=/tmp/build/headers-more && \
    make -j"$(nproc)" && \
    make install

# ==============================================================================
# 运行阶段：基于同版本麒麟 Kylin V11 镜像，仅携带运行时依赖与编译产物
# 前端资源在宿主机本地构建（npm run build），此处仅将 dist 打包进镜像
# ==============================================================================
FROM cr.kylinos.cn/kylin/kylin-server-init:v11-2503

LABEL maintainer="oplus-team"
LABEL description="Oplus Web Application on Kylin with Nginx 1.31.11"

# 安装运行时依赖（OpenSSL 3.0、zlib、pcre2/pcre、用户管理工具、findutils）并生成临时自签名证书
RUN yum install -y openssl zlib shadow-utils findutils && \
    (yum install -y pcre2 || yum install -y pcre) && \
    yum clean all && \
    (getent group nginx >/dev/null || groupadd -r nginx) && \
    (getent passwd nginx >/dev/null || useradd -r -g nginx -s /sbin/nologin -d /var/cache/nginx nginx) && \
    mkdir -p /etc/nginx/conf.d \
             /etc/nginx/templates \
             /etc/nginx/ssl \
             /var/log/nginx \
             /var/cache/nginx/client_temp \
             /var/cache/nginx/proxy_temp \
             /var/cache/nginx/fastcgi_temp \
             /var/cache/nginx/uwsgi_temp \
             /var/cache/nginx/scgi_temp \
             /usr/share/nginx/html && \
    openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
        -keyout /etc/nginx/ssl/server.key \
        -out /etc/nginx/ssl/server.crt \
        -subj "/C=CN/ST=Test/L=Test/O=Oplus/CN=localhost" && \
    ln -sf /dev/stdout /var/log/nginx/access.log && \
    ln -sf /dev/stderr /var/log/nginx/error.log && \
    chown -R nginx:nginx /var/cache/nginx /var/log/nginx

# 从编译阶段复制 Nginx 二进制与 mime.types
COPY --from=nginx-builder /usr/sbin/nginx /usr/sbin/nginx
COPY --from=nginx-builder /etc/nginx/mime.types /etc/nginx/mime.types

# 复制 Nginx 主配置（含 server_tokens off + more_clear_headers Server）、站点模板和入口脚本
COPY container/nginx.conf /etc/nginx/nginx.conf
COPY container/oplus-web.conf /etc/nginx/templates/oplus-web.conf.template
COPY container/nginx-backend-url.sh /docker-entrypoint.d/30-backend-url.sh
COPY container/docker-entrypoint.sh /docker-entrypoint.sh
RUN chmod 755 /docker-entrypoint.sh && \
    chmod 755 /docker-entrypoint.d/30-backend-url.sh

# 后端服务地址由运行时环境变量 BACKEND_HOST + BACKEND_PORT 生成
# （见 container/nginx-backend-url.sh），不再内置 ENV 默认值

# 复制本地构建产物 dist 与无 nginx 特征的 50x 错误页
COPY dist/ /usr/share/nginx/html/
COPY container/50x.html /usr/share/nginx/html/50x.html

# 设置静态文件权限，并通过入口脚本渲染模板后校验完整 Nginx 配置（校验后清理临时渲染文件）
RUN chown -R nginx:nginx /usr/share/nginx/html && \
    chmod -R 755 /usr/share/nginx/html && \
    nginx -V && \
    BACKEND_HOST=127.0.0.1 BACKEND_PORT=8080 /docker-entrypoint.sh nginx -t && \
    test -s /etc/nginx/conf.d/oplus-web.conf && \
    rm -f /etc/nginx/conf.d/oplus-web.conf

# 暴露80和443端口
EXPOSE 80 443

# 启动nginx（先执行 /docker-entrypoint.d/ 中的配置脚本）
ENTRYPOINT ["/docker-entrypoint.sh"]
CMD ["nginx", "-g", "daemon off;"]
