# 福建风展红复材科技有限公司

风展红复材品牌展示官网，使用 Nuxt 4、Vue 3 与 TypeScript 构建。网站提供公司介绍、碳纤维车圈及匹克球拍产品展示、制造能力和合作联系入口，不含购物车、订单或支付功能。

产品目录按现有产品资料整理，包含 12 款轮组（公路 8 款、山地 2 款、铁三计时 2 款）和 3 种匹克球拍（防守型、均衡型、进攻型）。轮组图册标明相关图片和规格为示例；匹克球拍页面展示画册规格，并明确使用生产车间实景图，不将其标作单款球拍照片。

## 本地运行

需要 Node.js 22.22.3 或更新版本，或 Node.js 24.15 或更新版本。

安装依赖：

    npm install

启动开发服务器：

    npm run dev

默认地址为 http://localhost:3000。

本地管理入口为 http://localhost:3000/admin。只有在未设置管理员环境变量且首次创建本地数据库时，才使用开发默认账号 admin 和密码 change-this-local-admin-password。

## 检查与部署

运行类型检查和生产构建：

    npm run typecheck
    npm test
    npm run build

npm test 需要运行中的本地官网和 Docker。测试会验证产品管理，并用独立临时卷演练数据库和上传图片的备份恢复，结束后删除测试数据。

依赖审计覆盖已修复的 minimatch 和 tar 传递依赖版本；升级 Nuxt 后重新运行 npm audit，再调整覆盖版本。

### Docker 容器部署

将 `.env.example` 复制为 `.env`，设置管理员账号、唯一管理员密码、至少 32 位的会话密钥和网站正式域名，然后构建并启动官网容器：

    Copy-Item .env.example .env
    docker compose up -d --build

官网默认地址为 http://localhost:8088，产品管理入口为 http://localhost:8088/admin。FENGZHANHONG_WEBSITE_PORT 可设置主机端口。首次创建产品数据库时，.env 中的 NUXT_ADMIN_USERNAME 和 NUXT_ADMIN_PASSWORD 会创建系统负责人账号；完成初始化后，后台账号由数据库管理。

生成随机密码或会话密钥：

    [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(48))

查看容器状态：

    docker compose ps

停止并移除官网容器：

    docker compose down

Docker 使用 Node.js 运行 Nuxt 服务端渲染应用。SQLite 产品数据库和上传图片保存在 Docker 持久卷中；docker compose down 不会删除产品资料。网站不提供购物车、订单或支付功能。

### Hostinger 生产部署

生产环境有两个 Compose 项目。将 `deployment/hostinger/docker-compose.website-edge-gateway.yml` 放在 VPS 的 `/docker/edge-gateway/docker-compose.yml`，先用 `docker compose up -d` 启动 Caddy 并创建官网入口网络。Caddy 监听 80 和 443，处理 `fengzhanhong.com` 的 HTTPS，并将 `www.fengzhanhong.com` 重定向至主域名。

将 `deployment/hostinger/docker-compose.fengzhanhong-production-website.yml` 放在 VPS 的 `/docker/fengzhanhong-company-website/docker-compose.yml`。在同目录的 `.env` 中设置 `FENGZHANHONG_WEBSITE_RELEASE`（GitHub 上已推送的完整提交 SHA）、`NUXT_ADMIN_USERNAME`、`NUXT_ADMIN_PASSWORD` 和 `NUXT_ADMIN_SESSION_SECRET`。密码用于首次创建数据库中的管理员，后续通过后台修改。

在 VPS 的官网项目目录执行以下命令。Hostinger Docker 管理器可以查看容器状态，首次部署和更新都先在 VPS 上显式构建镜像。

    cd /docker/fengzhanhong-company-website
    docker compose config --quiet
    docker compose build company-website
    docker compose up -d --no-build --wait --wait-timeout 120

官网只通过 Docker 网络接受 Caddy 转发。产品目录 API 通过容器健康检查后，备份服务才会启动。更新后，用正式域名验证首页、`/api/health`、`/products/` 和 `/admin`。上一版镜像仍在时可将环境文件里的发布 SHA 改回上一版并重新启动；如果涉及数据库迁移，先检查版本兼容性及部署前的备份。

### 后台账号管理

进入 /admin 后，在“账号与安全”中修改当前密码或管理后台账号。系统负责人可以创建系统负责人和内容管理员、重置密码、停用或删除账号；内容管理员可以维护产品并修改自己的密码。系统会阻止停用或删除最后一个可用的系统负责人。密码以 scrypt 哈希保存在 SQLite 中，密码重置或停用账号会立即撤销其后台会话。

### 产品数据备份与恢复

Compose 会运行独立的备份容器：启动后创建快照，之后每 24 小时备份一次，默认保留 14 天。备份使用 SQLite 在线备份并包含上传图片，保存在独立的 Docker 数据卷中。可在 .env 中设置 WEBSITE_BACKUP_INTERVAL_HOURS 和 WEBSITE_BACKUP_RETENTION_DAYS。

立即创建备份：

    docker compose exec -T company-website-backup node scripts/backup-company-website-data.mjs --once

查看备份文件：

    docker compose exec -T company-website-backup ls -lh /backups

将备份复制到主机的 backups 目录：

    New-Item -ItemType Directory -Force backups
    docker compose cp company-website-backup:/backups/备份文件名.tar.gz ./backups/

恢复前先启动并停止官网及自动备份容器：

    docker compose up -d
    docker compose stop company-website company-website-backup
    docker compose cp ./backups/备份文件名.tar.gz company-website-backup:/backups/
    docker compose --profile maintenance run --rm --no-deps company-website-restore 备份文件名.tar.gz --confirm
    docker compose up -d

恢复时会先保存当前数据；新数据通过数据库完整性检查后才算恢复完成，检查失败会回滚。把备份复制到 Docker 主机之外，才能覆盖主机或磁盘故障；docker compose down -v 会删除产品数据卷和备份数据卷。

## 网站内容

- 中文首页：/
- 英文首页：/en/
- 公司介绍：/company/、/en/company/
- 产品目录：/products/
- 制造能力：/manufacturing/、/en/manufacturing/
- 定制服务：/customization/、/en/customization/
- 联系工厂：/contact/、/en/contact/
- 后台首页：/admin/
- 产品资料：/admin/products/
- 产品分类：/admin/products/categories/
- 账号与权限：/admin/accounts/
- 前台路径定义：shared/company-website-public-route-paths.ts
- 站点地图：/sitemap.xml
- 完整产品资料：server/data/company-website-initial-product-catalog.ts
- 产品管理：/admin/products/
- 官网图片：public/images
- 站点文案：app/data/company-showcase-copy.ts
- 页面路由：app/pages
- 后台导航定义：app/data/company-website-admin-navigation.ts
- 产品数据库：SQLite，存储于 Docker 持久化数据卷
- 上传图片：存储于 Docker 持久化数据卷
- 后台默认本地账号：admin / change-this-local-admin-password
- Vue 类型检查：npm run typecheck
- 容器构建：Dockerfile
- 容器编排：docker-compose.yml

电话和邮箱尚未出现在现有公司画册中，联系页面只使用已确认的公司地址。
