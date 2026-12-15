# syntax=docker/dockerfile:1

# 运行阶段：基于麒麟 Kylin Server 镜像，yum 安装 nginx 提供静态文件服务
# 前端资源在宿主机本地构建（make container 先执行 npm run build），
# 此处仅将 dist 打包进镜像
FROM cr.kylinos.cn/kylin/kylin-server-init:v11-2503

LABEL maintainer="oplus-team"
LABEL description="Oplus Web Application on Kylin with Nginx"

# 安装 nginx 与 openssl，并生成一个临时自签名证书，用于HTTPS测试
RUN yum install -y nginx openssl && \
    yum clean all && \
    mkdir -p /etc/nginx/ssl && \
    openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
    -keyout /etc/nginx/ssl/server.key \
    -out /etc/nginx/ssl/server.crt \
    -subj "/C=CN/ST=Test/L=Test/O=Oplus/CN=localhost" && \
    rm -f /etc/nginx/conf.d/default.conf && \
    sed -i 's/^http {/http {\n    server_tokens off;/' /etc/nginx/nginx.conf && \
    grep -q 'server_tokens off;' /etc/nginx/nginx.conf && \
    mkdir -p /etc/nginx/templates

# 将 access/error 日志输出到标准输出/错误（容器 logs 可见）
RUN ln -sf /dev/stdout /var/log/nginx/access.log && \
    ln -sf /dev/stderr /var/log/nginx/error.log

# 复制自定义nginx配置模板、启动脚本和入口脚本（路径相对构建上下文根目录）
COPY container/oplus-web.conf /etc/nginx/templates/oplus-web.conf.template
COPY container/nginx-backend-url.sh /docker-entrypoint.d/30-backend-url.sh
COPY container/docker-entrypoint.sh /docker-entrypoint.sh
RUN chmod 755 /docker-entrypoint.sh && \
    chmod 755 /docker-entrypoint.d/30-backend-url.sh

# 后端服务地址由运行时环境变量 BACKEND_HOST + BACKEND_PORT 生成
# （见 docker/nginx-backend-url.sh），不再内置 ENV 默认值

# 复制本地构建产物 dist 到 nginx 默认静态文件目录
COPY dist/ /usr/share/nginx/html/

# 设置正确的文件权限
RUN chown -R nginx:nginx /usr/share/nginx/html && \
    chmod -R 755 /usr/share/nginx/html

# 创建nginx运行所需的缓存目录并赋权给 nginx 用户
RUN mkdir -p /var/cache/nginx/client_temp && \
    mkdir -p /var/cache/nginx/proxy_temp && \
    mkdir -p /var/cache/nginx/fastcgi_temp && \
    mkdir -p /var/cache/nginx/uwsgi_temp && \
    mkdir -p /var/cache/nginx/scgi_temp && \
    chown -R nginx:nginx /var/cache/nginx

# 暴露80和443端口
EXPOSE 80 443

# 启动nginx（先执行 /docker-entrypoint.d/ 中的配置脚本）
ENTRYPOINT ["/docker-entrypoint.sh"]
CMD ["nginx", "-g", "daemon off;"]
