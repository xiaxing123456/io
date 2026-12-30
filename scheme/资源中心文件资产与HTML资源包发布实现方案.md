# 资源中心文件资产与 HTML 资源包发布实现方案

> **适用前端工程**：`D:\xiaxing\cli\io`
>
> **适用后端工程**：`D:\xiaxing\dms\project\plt-spzx`
>
> **文档性质**：后续手动实施文档；本次只新增本文档，不修改前后端源码、数据库、POM、Nacos、环境变量或锁文件。
>
> **文档版本**：1.0
>
> **编写日期**：2026-09-04

---

## 0. 先看结论

本方案把文件分成两层：

```text
物理文件层
  file-server -> MinIO
  file_resource 只保存物理文件元数据

业务关系层
  manager-server -> 资源、资源版本、附件关系、发布状态
  只保存 fileResourceId 和业务关联，不保存 objectKey
```

最终建议如下：

| 资源 | 实际二进制 | 是否进入用户文件夹管理 | 业务归属 |
| --- | --- | --- | --- |
| 资源图标 | MinIO `resource-assets/.../icon/` | 否 | 资源版本附件 |
| 资源截图 | MinIO `resource-assets/.../screenshot/` | 否 | 资源版本附件，带排序 |
| Markdown 图片 | MinIO `resource-assets/.../markdown-image/` | 否 | 资源版本 Markdown 图片引用 |
| HTML 资源原始 ZIP | MinIO `resource-packages/.../source/` | 默认否 | 资源版本的 HTML 源包 |
| HTML 资源解压文件 | MinIO `resource-packages/.../web/.../` | 否 | File Server 网页包派生文件清单 |
| 用户普通文档 | MinIO 现有文件资源路径 | 是 | `FileFolder -> FileEntry -> FileVersion` |

**图标、截图和 Markdown 图片不受文件夹拖拽/重命名/删除管理，但并不是“没有管理”。它们受资源版本、引用关系、发布状态和清理任务管理。**

HTML 资源包必须同时记录两个“根”：

```text
ZIP 内容根：ZIP 内部唯一公共顶层目录，例如 game/
  -> rootPrefix = "game/"
  -> 对外虚拟根剥离为 index.html、assets/app.js

MinIO 对象根：本次解析生成的不可变对象前缀，例如
  resource-packages/88/web/attempt-xxx/

预览 URL 根：短时会话 token，例如
  /web-previews/{token}/index.html
```

这样 ZIP 内的相对引用可以正常工作：

```html
<script src="./assets/app.js"></script>
<link rel="stylesheet" href="./assets/app.css">
<img src="./images/logo.png">
```

---

## 1. 范围和明确不做的事情

### 1.1 本文要解决的问题

本文为资源中心后续实现提供可复制的：

- 数据库表结构；
- Java 类型、Mapper、Service、Controller 代码骨架；
- File Server 上传场景和 MinIO 存储规则；
- HTML ZIP 根路径、解压、入口识别、在线预览和 Range 访问；
- admin-web 资源发布表单、上传、Markdown 图片和网页包预览代码；
- 权限、引用、删除、版本和清理规则；
- 测试和分阶段落地顺序。

### 1.2 本文不改变的边界

1. `plt-markdown-editor` 不直接导入 admin-web API。
2. 视图层不直接调用 `reqGet/reqPost`，所有请求经过 `apis/`。
3. 二进制不放 Java `resources/static`、前端 `public`、数据库 BLOB 或应用本地长期目录。
4. 不让前端自行解压复杂网页包后用 `v-html` 注入后台页面。
5. 不把 MinIO 的 `objectKey`、递增 `resourceId`、永久预签名 URL 写入业务 Markdown。
6. 不默认把图标、截图、Markdown 图片创建成 `FileEntry`。
7. 不直接把现有 `file_manage_archive` 当作资源中心业务表；文件管理器 ZIP 归档和资源网页包预览应有清晰边界。
8. 本文档中的迁移版本号、配置名和包名在真正落地前必须与实际 Flyway 历史及当前源码复核。

---

## 2. 当前代码链路和可复用能力

### 2.1 admin-web 已有上传能力

现有文件：

```text
packages/platform/admin-web/src/apis/file-upload/index.ts
packages/platform/admin-web/src/apis/file-upload/index.type.ts
packages/platform/admin-web/src/stores/modules/upload-task/use-chunk-upload.ts
packages/platform/admin-web/src/stores/modules/upload-task/index.type.ts
```

现有链路：

```text
uploadTask.startUpload(file, onComplete)
  -> 计算 SHA-256
  -> POST /file-resources/upload/check
  -> 秒传或普通小文件上传
  -> 大文件分片上传
  -> complete
  -> 返回 ChunkUploadResult.resourceId
```

后续资源中心应在现有链路上增加上传场景，而不是另写一套上传器。

### 2.2 文件管理器现有链路

```text
file_manage_folder
  -> file_manage_entry
  -> file_manage_version
  -> file_resource
```

现有文件夹初始化位于：

```text
plt-server/plt-manager-server/src/main/resources/db/migration/V6__seed_file_manager_defaults.sql
```

其中 `BUSINESS_RESOURCE` 当前是 `is_system = 1` 的系统文件夹，普通文件夹写操作由：

```text
plt-server/plt-manager-server/src/main/java/com/pimc/spzx/manager/server/verification/fileManagement/VFolderManagementImpl.java
```

统一禁止写入系统文件夹。

因此，不能把“业务附件默认不进文件夹”误解成“把业务附件塞进 `BUSINESS_RESOURCE`”。推荐方案是不创建 `FileEntry`；`BUSINESS_RESOURCE` 只作为未来需要在文件管理器中展示业务投影时的受控根节点。

### 2.3 File Server 已有能力

重点复用：

```text
plt-server/plt-file-server/src/main/java/com/pimc/spzx/file/server/service/impl/FileUploadServiceImpl.java
plt-server/plt-file-server/src/main/java/com/pimc/spzx/file/server/storage/FileStorage.java
plt-server/plt-file-server/src/main/java/com/pimc/spzx/file/server/storage/impl/MinioFileStorage.java
plt-server/plt-file-server/src/main/java/com/pimc/spzx/file/server/service/common/ZipArchiveExtractor.java
```

当前已有：

- SHA-256 去重；
- 小文件上传；
- 分片上传、断点恢复和取消；
- MinIO 对象上传、读取、Range、前缀删除；
- ZIP 流式提取、临时文件、路径校验、大小限制、压缩比限制；
- Manager 和 File Server 的内部 Feign 调用；
- `FileArchiveEntity` 和 `FileArchiveService` 的异步租约/重试模式。

资源网页包可以复用这些实现思想，但应使用独立的网页包表和预览会话，不要让普通文件列表看到 ZIP 中的数千个派生文件。

### 2.4 `plt-markdown-editor` 当前能力

现有文件：

```text
packages/platform/core/ui/src/components/plt-markdown-editor/plt-markdown-editor.vue
packages/platform/core/ui/src/types/plt-markdown-editor/plt-markdown-editor.d.ts
packages/platform/core/ui/src/components/plt-markdown-editor/composables/use-markdown-toolbar.ts
```

当前组件只负责：

- Markdown 原文编辑；
- 工具栏选区操作；
- 安全 Markdown 预览；
- `v-model` 输出原文。

它没有图片上传逻辑。后续应通过一个平台层可复用的图片上传回调接入，回调由 admin-web 提供，不能在 core-ui 中直接引用 `@admin-web/apis`。

---

## 3. 资源和文件夹的最终边界

### 3.1 推荐的数据关系

```text
resource_item                         资源商品/资源主记录
  1
  └── N resource_version               资源版本
          1
          └── N resource_version_asset  版本附件
                    N
                    └── 1 file_resource 物理文件元数据

resource_version (HTML 适配)
  └── resource_version_asset(HTML_SOURCE_PACKAGE)
          └── file_resource(original ZIP)
                    └── file_web_package(File Server 解析任务)
                            └── N file_web_package_entry(派生文件清单)
```

### 3.2 为什么业务附件默认不进入 FileFolder

如果把图标、截图、Markdown 图片都创建成文件管理器条目，会产生这些问题：

- 用户可以把已发布资源的截图拖到任意文件夹；
- 用户删除普通文件时可能误删发布资源仍在引用的图片；
- 同一张图片的业务用途和文件夹位置会产生两个互相冲突的生命周期；
- ZIP 解压后的文件会污染普通文件列表；
- 资源版本删除、下线、回滚时难以确定哪些文件可清理。

因此采用：

```text
FileFolder/FileEntry = 用户管理的普通文件
resource_version_asset = 资源业务附件
```

### 3.3 如果产品以后要求“在文件管理器里可见”

不要复制文件，也不要修改业务附件的物理存储。可以新增一个**受控投影**：

```text
同一个 file_resource
  ├── resource_version_asset 资源附件引用
  └── file_manage_entry       文件管理器只读投影（可选）
```

要求：

- 由 Manager 专用服务创建投影；
- 普通用户不能用上传、移动、删除接口操作该投影；
- 删除投影不删除 `file_resource`；
- 删除物理文件前同时检查资源附件引用和普通文件版本引用；
- `BUSINESS_RESOURCE` 继续保持系统节点或改为“可读不可写”的受控节点，不能直接设成普通可写文件夹。

---

## 4. 存储命名和两个根路径

### 4.1 MinIO 对象 key

建议一个私有 bucket，通过前缀区分用途：

```text
resource-assets/{assetPublicKey}/icon/{randomName}.png
resource-assets/{assetPublicKey}/screenshot/{randomName}.jpg
resource-assets/{assetPublicKey}/markdown-image/{randomName}.webp
resource-packages/{packagePublicKey}/source/{randomName}.zip
resource-packages/{packagePublicKey}/web/{attemptId}/{normalizedPath}
```

如果要求按资源版本排查，也可以将版本 ID 放在内部前缀中：

```text
resource-assets/version-{resourceVersionId}/icon/{randomName}.png
resource-packages/version-{resourceVersionId}/source/{randomName}.zip
resource-packages/version-{resourceVersionId}/web/{attemptId}/{normalizedPath}
```

推荐实际实现使用 `packageId` 或随机 `packagePublicKey` 作为 File Server 生成的根，不让浏览器或普通业务请求直接传入 object key：

```text
resource-packages/{packageId}/web/{attemptId}/{normalizedPath}
```

**object key 是内部实现细节，不返回给前端。**

### 4.2 ZIP 内部内容根

HTML 适配 ZIP 推荐结构：

```text
my-resource/
├── index.html
├── assets/
│   ├── app.js
│   └── app.css
├── images/
│   └── logo.png
└── audio/
    └── theme.mp3
```

解析后记录：

```text
rootPrefix = "my-resource/"
entryPath  = "index.html"
```

对外虚拟目录为：

```text
index.html
assets/app.js
assets/app.css
images/logo.png
audio/theme.mp3
```

也允许兼容根目录直接放文件的 ZIP：

```text
index.html
assets/app.js
```

此时：

```text
rootPrefix = ""
entryPath = "index.html"
```

### 4.3 HTML 根目录校验规则

服务端必须校验，前端校验只能作为用户体验优化：

1. 所有文件路径先统一为 `/`。
2. 拒绝空路径、NUL、绝对路径、盘符路径和路径穿越。
3. 拒绝大小写冲突的重复路径，例如 `A.js` 与 `a.js`。
4. 计算所有文件的公共顶层目录。
5. 若存在顶层目录，要求所有文件都位于同一个顶层目录下，或者在兼容模式下允许根目录文件。
6. 去掉公共根后必须存在 `index.html`，或由用户从 HTML 入口列表中选择一个入口。
7. HTML 入口路径只能是清单中已存在的 HTML 文件。
8. 不允许把 ZIP 中的路径直接拼接到服务器文件系统路径。

### 4.4 预览 URL 根

第一版路径式预览：

```text
https://gateway.example.com/dms-file-server/web-previews/{token}/index.html
https://gateway.example.com/dms-file-server/web-previews/{token}/assets/app.js
```

HTML 中使用相对路径时浏览器会自动带上同一个 token 根。

ZIP 中的根绝对路径：

```html
<script src="/assets/app.js"></script>
```

会请求预览域的根 `/assets/app.js`，第一版无法自动转换成 token 路径。生产最终建议使用独立 preview origin：

```text
https://p-{token}.preview.example.com/index.html
https://p-{token}.preview.example.com/assets/app.js
```

独立 preview origin 后，网页包自己的根路径、SPA History API、Worker 和同源子 iframe 才能更完整地兼容。本文先实现路径式版本，数据模型不需要推翻。

---

## 5. 状态机和完整时序

### 5.1 资源版本状态

```text
DRAFT
  -> SUBMITTED
      -> PUBLISHED
      -> REJECTED
PUBLISHED
  -> OFFLINE
OFFLINE
  -> PUBLISHED（重新发布已有版本）
DRAFT
  -> DELETED
```

### 5.2 网页包状态

```text
QUEUED
  -> PROCESSING
      -> READY
      -> FAILED
FAILED
  -> QUEUED（重试）
READY
  -> DELETING
      -> DELETED
```

### 5.3 上传和发布时序

```text
用户勾选“适配 HTML 资源”
    │
    ├─ 前端要求资源包扩展名为 .zip
    ├─ 前端调用 uploadTask.startUpload(file, callback, RESOURCE_HTML_PACKAGE)
    │
    ▼
File Server
    ├─ SHA-256/秒传/分片上传
    ├─ 保存 file_resource
    └─ 返回 fileResourceId
    │
    ▼
Manager
    ├─ 校验 fileResourceId 属于当前用户且 MIME/扩展名正确
    ├─ 写 resource_version_asset(HTML_SOURCE_PACKAGE)
    └─ 调 File Server prepare(sourceResourceId)
    │
    ▼
File Server 异步任务
    ├─ 打开原始 ZIP
    ├─ 规范化路径、校验根目录和 index.html
    ├─ 流式解压到受限临时文件
    ├─ 上传到 resource-packages/{packageId}/web/{attemptId}/
    ├─ 写 file_web_package_entry
    └─ 状态改为 READY
    │
    ▼
Manager 发布检查
    ├─ 网页包必须 READY
    ├─ 图标、截图、Markdown 引用满足规则
    └─ resource_version 状态改为 PUBLISHED
    │
    ▼
用户点击在线预览
    ├─ Manager 校验资源版本当前可见
    ├─ File Server 创建短时 preview session
    └─ iframe 加载 /web-previews/{token}/index.html
```

---

## 6. 数据库设计

> 下面的迁移只是后续复制模板，当前不执行。
>
> 当前工程已有多个 Flyway 文件，真正实施前先执行只读检查确认最后一个版本号。下面的 `V10` 只是示例名称，不得覆盖已执行的迁移。
>
> 现有工程中数据库迁移主要位于：
>
> `D:\xiaxing\dms\project\plt-spzx\plt-server\plt-manager-server\src\main\resources\db\migration`

### 6.1 资源主表和版本表

建议文件：

```text
plt-server/plt-manager-server/src/main/resources/db/migration/V10__create_resource_center_asset_tables.sql
```

```sql
-- 资源中心主表。业务资源不等同于 file_manage_entry。
CREATE TABLE resource_item
(
    id                  BIGINT        NOT NULL AUTO_INCREMENT COMMENT '资源ID',
    resource_public_key CHAR(43)      NOT NULL COMMENT '对外不可枚举资源键',
    owner_user_id       BIGINT        NOT NULL COMMENT '资源所有者用户ID',
    resource_name       VARCHAR(200)  NOT NULL COMMENT '资源名称',
    resource_category   VARCHAR(64)   NOT NULL COMMENT '资源分类',
    resource_status     VARCHAR(24)   NOT NULL DEFAULT 'DRAFT'
        COMMENT 'DRAFT/PUBLISHED/OFFLINE/DELETED',
    current_version_id  BIGINT                 DEFAULT NULL COMMENT '当前发布版本ID',
    create_user_id      BIGINT        NOT NULL COMMENT '创建人',
    update_user_id      BIGINT        NOT NULL COMMENT '修改人',
    deleted_user_id     BIGINT                 DEFAULT NULL COMMENT '删除人',
    deleted_time        DATETIME               DEFAULT NULL COMMENT '删除时间',
    create_time         DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    update_time         DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_resource_item_public_key (resource_public_key),
    KEY idx_resource_item_owner_status (owner_user_id, resource_status, id),
    KEY idx_resource_item_current_version (current_version_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='资源中心资源主表';

-- 资源版本表。description_markdown 保存原文，不保存渲染后的 HTML。
CREATE TABLE resource_version
(
    id                  BIGINT        NOT NULL AUTO_INCREMENT COMMENT '资源版本ID',
    resource_id         BIGINT        NOT NULL COMMENT '资源主表ID',
    version_no          INT           NOT NULL COMMENT '版本序号',
    version_status      VARCHAR(24)   NOT NULL DEFAULT 'DRAFT'
        COMMENT 'DRAFT/SUBMITTED/PUBLISHED/REJECTED/OFFLINE/DELETED',
    supported_platforms JSON          NOT NULL COMMENT '适配平台编码数组',
    selling_price       DECIMAL(12,2) NOT NULL DEFAULT 0 COMMENT '售价',
    description_markdown LONGTEXT     NOT NULL COMMENT 'Markdown 原文',
    submit_time         DATETIME               DEFAULT NULL COMMENT '提交审核时间',
    publish_time        DATETIME               DEFAULT NULL COMMENT '发布时间',
    create_user_id      BIGINT        NOT NULL COMMENT '创建人',
    update_user_id      BIGINT        NOT NULL COMMENT '修改人',
    create_time         DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    update_time         DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_resource_version_no (resource_id, version_no),
    KEY idx_resource_version_status (resource_id, version_status, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='资源中心资源版本表';

-- 资源版本附件关系。该表只保存 file_resource_id，不保存 bucket/object_key。
CREATE TABLE resource_version_asset
(
    id                  BIGINT        NOT NULL AUTO_INCREMENT COMMENT '附件关系ID',
    resource_version_id BIGINT        NOT NULL COMMENT '资源版本ID',
    asset_public_key    CHAR(43)      NOT NULL COMMENT '对外不可枚举附件键',
    asset_type          VARCHAR(32)   NOT NULL
        COMMENT 'ICON/SCREENSHOT/MARKDOWN_IMAGE/HTML_SOURCE_PACKAGE',
    file_resource_id    BIGINT        NOT NULL COMMENT 'file_resource.id，无跨服务外键',
    sort_no             INT           NOT NULL DEFAULT 0 COMMENT '展示排序',
    original_name       VARCHAR(255)  NOT NULL COMMENT '上传时文件名快照',
    content_type        VARCHAR(150)  NOT NULL COMMENT 'MIME 快照',
    is_active           TINYINT       NOT NULL DEFAULT 1 COMMENT '是否有效引用',
    create_user_id      BIGINT        NOT NULL COMMENT '创建人',
    create_time         DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    update_time         DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_resource_asset_public_key (asset_public_key),
    UNIQUE KEY uk_resource_version_asset_unique
        (resource_version_id, asset_type, file_resource_id),
    KEY idx_resource_version_asset_type
        (resource_version_id, asset_type, is_active, sort_no),
    KEY idx_resource_version_asset_resource (file_resource_id, is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='资源版本物理附件关系';
```

说明：

- `resource_public_key` 和 `asset_public_key` 使用随机值，不能使用数据库自增 ID 作为公开 URL。
- `file_resource_id` 不建立跨服务外键。File Server 负责物理资源表，Manager 通过内部 API 查询元数据。
- `resource_version_asset` 是所有附件的统一引用表，Markdown 图片可以通过 `asset_type = MARKDOWN_IMAGE` 区分。
- 如果后续需要记录图片替代文本、裁剪信息或 Markdown 中的出现顺序，再增加字段或单独表，不把这些业务信息放到 `file_resource`。

### 6.2 File Server 网页包表

推荐仍由 Manager 的 Flyway 执行数据库迁移，但表由 File Server 读写。这样延续当前工程的数据库初始化方式。

```sql
-- HTML 资源包解析任务。source_resource_id 唯一，保证相同物理 ZIP 只解析一次。
CREATE TABLE file_web_package
(
    id                    BIGINT        NOT NULL AUTO_INCREMENT COMMENT '网页包ID',
    package_public_key    CHAR(43)      NOT NULL COMMENT '对外不可枚举网页包键',
    source_resource_id    BIGINT        NOT NULL COMMENT '原始 ZIP file_resource.id',
    package_status        VARCHAR(24)   NOT NULL DEFAULT 'QUEUED'
        COMMENT 'QUEUED/PROCESSING/READY/FAILED/DELETING/DELETED',
    root_prefix           VARCHAR(1024) NOT NULL DEFAULT '' COMMENT 'ZIP公共根目录',
    entry_path            VARCHAR(1024)          DEFAULT NULL COMMENT '虚拟根下HTML入口',
    active_object_prefix  VARCHAR(1024)          DEFAULT NULL COMMENT '当前成功解析对象前缀',
    file_count            INT           NOT NULL DEFAULT 0 COMMENT '派生文件数',
    html_entry_count      INT           NOT NULL DEFAULT 0 COMMENT 'HTML入口数',
    expanded_size         BIGINT        NOT NULL DEFAULT 0 COMMENT '解压后总大小',
    retry_count           INT           NOT NULL DEFAULT 0 COMMENT '重试次数',
    retryable             TINYINT       NOT NULL DEFAULT 1 COMMENT '是否允许重试',
    next_retry_time       DATETIME               DEFAULT CURRENT_TIMESTAMP,
    lease_owner           VARCHAR(128)           DEFAULT NULL,
    lease_token           CHAR(36)               DEFAULT NULL,
    lease_until           DATETIME               DEFAULT NULL,
    processing_started_at DATETIME               DEFAULT NULL,
    ready_time            DATETIME               DEFAULT NULL,
    last_error_code       VARCHAR(64)            DEFAULT NULL,
    last_error            VARCHAR(1000)          DEFAULT NULL,
    create_time           DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    update_time           DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_file_web_package_public_key (package_public_key),
    UNIQUE KEY uk_file_web_package_source (source_resource_id),
    KEY idx_file_web_package_dispatch
        (package_status, retryable, next_retry_time, lease_until, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='资源中心HTML网页包解析任务';

-- 解压后的文件清单。文件本身不创建 file_resource。
CREATE TABLE file_web_package_entry
(
    id              BIGINT        NOT NULL AUTO_INCREMENT COMMENT '网页包派生文件ID',
    package_id      BIGINT        NOT NULL COMMENT 'file_web_package.id',
    normalized_path VARCHAR(1024) NOT NULL COMMENT '虚拟根下相对路径',
    object_key      VARCHAR(2048) NOT NULL COMMENT 'MinIO内部对象键',
    content_type    VARCHAR(150)  NOT NULL COMMENT '响应MIME',
    content_length  BIGINT        NOT NULL COMMENT '文件大小',
    etag            VARCHAR(256)           DEFAULT NULL,
    html_entry      TINYINT       NOT NULL DEFAULT 0 COMMENT '是否HTML入口',
    create_time     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_file_web_package_entry_path (package_id, normalized_path),
    KEY idx_file_web_package_entry_html (package_id, html_entry, normalized_path)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='HTML网页包派生文件清单';

-- 预览会话。数据库只保存 token hash，原始 token 只返回创建响应一次。
CREATE TABLE file_web_preview_session
(
    id                BIGINT        NOT NULL AUTO_INCREMENT COMMENT '预览会话ID',
    package_id        BIGINT        NOT NULL COMMENT '网页包ID',
    requester_user_id BIGINT        NOT NULL COMMENT '申请用户ID',
    token_hash        CHAR(64)      NOT NULL COMMENT 'SHA-256(token)',
    entry_path        VARCHAR(1024) NOT NULL COMMENT '会话入口路径',
    expires_at        DATETIME      NOT NULL COMMENT '过期时间',
    revoked_time      DATETIME               DEFAULT NULL COMMENT '撤销时间',
    create_time       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_file_web_preview_token_hash (token_hash),
    KEY idx_file_web_preview_expiry (expires_at, revoked_time, id),
    KEY idx_file_web_preview_package (package_id, expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='HTML网页包短时预览会话';
```

### 6.3 上传场景字段迁移

现有上传会话需要知道上传场景，否则普通文档和资源包无法使用不同策略。

在确认当前 `file_resource` 和 `file_upload_session` 表结构后，在**新的**迁移中追加类似字段：

```sql
ALTER TABLE file_resource
    ADD COLUMN usage_scene VARCHAR(40) NOT NULL DEFAULT 'DOCUMENT'
        COMMENT 'DOCUMENT/RESOURCE_ICON/RESOURCE_SCREENSHOT/MARKDOWN_IMAGE/RESOURCE_HTML_PACKAGE'
        AFTER uploader_id;

ALTER TABLE file_upload_session
    ADD COLUMN usage_scene VARCHAR(40) NOT NULL DEFAULT 'DOCUMENT'
        COMMENT '上传场景'
        AFTER transfer_key;
```

如果实际数据库已经有等价字段，不要重复添加；如果字段位置不适合当前 MySQL 版本，删除 `AFTER` 即可。

### 6.4 迁移注意事项

- 不修改已执行的 Flyway 文件。
- 不因为本文示例使用 `V10` 就覆盖现有 `V10`。
- 不在普通开发阶段执行生产数据库迁移。
- 迁移执行前先备份，并在测试库验证回滚/恢复方案。
- `file_resource` 与 Manager 业务表只用 ID 关联，不建跨服务外键。
- `file_web_package_entry` 可以与 `file_web_package` 建同库外键，也可以遵守当前工程“不跨服务强绑定”的风格统一不建；最终以现有数据库运维策略为准。

---

## 7. 公共模型和枚举

> 下列代码是后续落地模板。资源中心业务模型建议放 `plt-model`，File Server 私有的解析过程实体可以留在 File Server。

### 7.1 资源附件类型

文件：

```text
plt-model/src/main/java/com/pimc/spzx/model/enums/resource/ResourceAssetType.java
```

```java
package com.pimc.spzx.model.enums.resource;

/** 资源版本附件用途。 */
public enum ResourceAssetType {
    /** 资源图标。 */
    ICON,
    /** 资源截图。 */
    SCREENSHOT,
    /** Markdown 描述中的图片。 */
    MARKDOWN_IMAGE,
    /** HTML 资源的原始 ZIP。 */
    HTML_SOURCE_PACKAGE
}
```

### 7.2 资源状态

文件：

```text
plt-model/src/main/java/com/pimc/spzx/model/enums/resource/ResourceVersionStatus.java
```

```java
package com.pimc.spzx.model.enums.resource;

/** 资源版本状态。 */
public enum ResourceVersionStatus {
    DRAFT,
    SUBMITTED,
    PUBLISHED,
    REJECTED,
    OFFLINE,
    DELETED
}
```

### 7.3 上传场景

文件：

```text
plt-model/src/main/java/com/pimc/spzx/model/enums/file/FileUploadScene.java
```

```java
package com.pimc.spzx.model.enums.file;

/** 文件上传用途。服务端仍必须根据场景再次校验。 */
public enum FileUploadScene {
    DOCUMENT,
    RESOURCE_ICON,
    RESOURCE_SCREENSHOT,
    MARKDOWN_IMAGE,
    RESOURCE_HTML_PACKAGE
}
```

### 7.4 网页包状态

文件：

```text
plt-model/src/main/java/com/pimc/spzx/model/enums/fileServer/FileWebPackageStatus.java
```

```java
package com.pimc.spzx.model.enums.fileServer;

/** HTML 网页包解析状态。 */
public enum FileWebPackageStatus {
    QUEUED,
    PROCESSING,
    READY,
    FAILED,
    DELETING,
    DELETED
}
```

---

## 8. File Server 上传场景实现

### 8.1 上传策略

推荐的第一版策略：

| 场景 | 扩展名 | MIME | 单文件大小 | 上传方式 |
| --- | --- | --- | ---: | --- |
| `RESOURCE_ICON` | png/jpg/jpeg/webp/ico | image/* | 5 MiB | 普通上传 |
| `RESOURCE_SCREENSHOT` | png/jpg/jpeg/webp | image/* | 10 MiB | 普通上传 |
| `MARKDOWN_IMAGE` | png/jpg/jpeg/webp/gif | image/* | 10 MiB | 普通上传 |
| `RESOURCE_HTML_PACKAGE` | zip | application/zip 或 application/x-zip-compressed | 5 GiB | 分片上传 |
| `DOCUMENT` | 沿用现有策略 | 沿用现有策略 | 沿用现有策略 | 普通/分片 |

说明：

- 5 GiB 只是示例上限，按实际运营容量调整。
- 大资源包必须同步确认 Spring multipart、Gateway、反向代理和 MinIO 的超时/请求大小配置；不能只改 Java 业务校验。
- 不建议允许 SVG 作为用户可上传图片，除非服务端先做 SVG 内容清洗；SVG 可能包含脚本和外链。
- 服务端不能只相信前端扩展名和 MIME，要结合扩展名、请求 MIME、文件头和实际解析结果校验。

### 8.2 上传策略类

文件：

```text
plt-file-server/src/main/java/com/pimc/spzx/file/server/config/FileUploadPolicy.java
```

```java
package com.pimc.spzx.file.server.config;

import com.pimc.spzx.common.service.exception.GuiguException;
import com.pimc.spzx.model.enums.file.FileUploadScene;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * 按上传场景执行白名单校验。
 * <p>前端传来的场景只用于选择策略，不能代替服务端校验。</p>
 */
@Component
public class FileUploadPolicy {
    private static final Map<FileUploadScene, Long> MAX_SIZES = Map.of(
            FileUploadScene.DOCUMENT, 100L * 1024 * 1024,
            FileUploadScene.RESOURCE_ICON, 5L * 1024 * 1024,
            FileUploadScene.RESOURCE_SCREENSHOT, 10L * 1024 * 1024,
            FileUploadScene.MARKDOWN_IMAGE, 10L * 1024 * 1024,
            FileUploadScene.RESOURCE_HTML_PACKAGE, 5L * 1024 * 1024 * 1024
    );

    private static final Map<FileUploadScene, Set<String>> EXTENSIONS = Map.of(
            FileUploadScene.DOCUMENT, Set.of(),
            FileUploadScene.RESOURCE_ICON, Set.of("png", "jpg", "jpeg", "webp", "ico"),
            FileUploadScene.RESOURCE_SCREENSHOT, Set.of("png", "jpg", "jpeg", "webp"),
            FileUploadScene.MARKDOWN_IMAGE, Set.of("png", "jpg", "jpeg", "webp", "gif"),
            FileUploadScene.RESOURCE_HTML_PACKAGE, Set.of("zip")
    );

    public FileUploadScene resolve(FileUploadScene scene) {
        return scene == null ? FileUploadScene.DOCUMENT : scene;
    }

    public void validate(String originalName,
                         String contentType,
                         long fileSize,
                         FileUploadScene scene) {
        FileUploadScene actualScene = resolve(scene);
        Long maxSize = MAX_SIZES.get(actualScene);
        if (fileSize <= 0 || maxSize == null || fileSize > maxSize) {
            throw new GuiguException("文件大小不符合上传场景限制");
        }

        Set<String> extensions = EXTENSIONS.get(actualScene);
        if (extensions == null || extensions.isEmpty()) {
            return;
        }

        String extension = extension(originalName);
        if (!extensions.contains(extension)) {
            throw new GuiguException("文件类型不符合上传场景限制");
        }

        if (actualScene == FileUploadScene.RESOURCE_HTML_PACKAGE
                && !isZipContentType(contentType)) {
            throw new GuiguException("HTML资源包必须是ZIP文件");
        }
        if (actualScene != FileUploadScene.RESOURCE_HTML_PACKAGE
                && !StringUtils.hasText(contentType)) {
            throw new GuiguException("图片MIME类型不能为空");
        }
    }

    private boolean isZipContentType(String contentType) {
        if (!StringUtils.hasText(contentType)) {
            return true;
        }
        String normalized = contentType.toLowerCase(Locale.ROOT);
        return normalized.equals("application/zip")
                || normalized.equals("application/x-zip-compressed")
                || normalized.equals("application/octet-stream");
    }

    private String extension(String originalName) {
        if (!StringUtils.hasText(originalName)) {
            return "";
        }
        String name = originalName.replace('\\', '/');
        int slash = name.lastIndexOf('/');
        int dot = name.lastIndexOf('.');
        if (dot <= slash || dot == name.length() - 1) {
            return "";
        }
        return name.substring(dot + 1).toLowerCase(Locale.ROOT);
    }
}
```

### 8.3 扩展检查 DTO

文件：

```text
plt-file-server/src/main/java/com/pimc/spzx/file/server/model/dto/FileUploadCheckRequestDto.java
```

在现有 DTO 中增加：

```java
@Schema(description = "上传用途")
@NotNull
private FileUploadScene usageScene = FileUploadScene.DOCUMENT;
```

如果该 DTO 在 File Server 内部仍使用独立 package，则统一从 `plt-model` 导入 `FileUploadScene`，不要重复定义枚举。

### 8.4 分片会话保存场景

在现有 `FileUploadSessionEntity` 增加：

```java
@Schema(description = "上传用途")
private String usageScene;
```

创建会话时：

```java
session.setUsageScene(policy.resolve(request.getUsageScene()).name());
```

分片上传和完成时，从会话读取 `usageScene`，不能允许客户端在每个分片请求中变更场景。

### 8.5 `FileUploadServiceImpl` 的校验位置

现有服务中的检查逻辑应调整为以下顺序：

```java
@Override
@Transactional(rollbackFor = Exception.class)
public Result<FileUploadCheckResponseVo> check(FileUploadCheckRequestDto request) {
    Long userId = currentUserAccessor.requireUserId();
    FileUploadScene usageScene = policy.resolve(request.getUsageScene());

    // 先按场景校验声明的元数据和大小，再进入秒传/会话逻辑。
    policy.validate(
            request.getOriginalName(),
            request.getContentType(),
            request.getFileSize(),
            usageScene);

    // 下面继续复用现有 SHA-256、秒传和分片会话逻辑。
    // 同一 transferKey 必须绑定同一 usageScene，防止场景降级或升级绕过限制。
    FileUploadSessionEntity existing = sessionMapper
            .selectByUploaderAndTransferKey(userId, request.getTransferKey());
    if (existing != null
            && !usageScene.name().equals(existing.getUsageScene())) {
        throw new GuiguException("上传会话用途不一致");
    }

    // 继续执行现有 check 流程。
    return checkExistingFlow(request, usageScene);
}
```

实际合并时不要照抄不存在的 `checkExistingFlow`；应将现有 `check()` 方法的后半段保留，并把场景校验放到：

- `findReusableResource` 之前；
- 已有会话指纹校验中；
- 创建新会话时；
- 普通上传真正写入 MinIO 之前；
- 分片完成创建 `file_resource` 之前。

### 8.6 直接上传接口的场景传递

现有普通上传只有 `file` 字段，后续建议增加 `usageScene` 表单字段：

```java
@PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
@PermissionCheck
public Result<FileResourceResponseVo> upload(
        @RequestPart("file") MultipartFile file,
        @RequestParam(value = "usageScene", required = false)
        FileUploadScene usageScene) {
    return fileUploadService.upload(file, usageScene);
}
```

服务方法：

```java
Result<FileResourceResponseVo> upload(
        MultipartFile file,
        FileUploadScene usageScene);
```

服务内部：

```java
FileUploadScene actualScene = policy.resolve(usageScene);
String originalName = FileInfoUtils.sanitizeOriginalName(file.getOriginalFilename());
policy.validate(originalName, file.getContentType(), file.getSize(), actualScene);

// 下面继续复用现有 SHA-256、秒传、FileStorage.upload 和 saveOrReuse。
```

### 8.7 资源对象 key 的生成

当前 `MinioFileStorage.buildObjectKey()` 使用日期和随机文件名。建议增加场景前缀，但不要让调用方传入任意 prefix：

```java
private String buildObjectKey(String originalName, FileUploadScene scene) {
    String extension = FileInfoUtils.getExtension(originalName);
    String datePath = LocalDate.now()
            .format(DateTimeFormatter.ofPattern("yyyy/MM/dd"));
    String randomName = UUID.randomUUID().toString().replace("-", "");
    String scenePrefix = switch (scene) {
        case RESOURCE_ICON -> "resource-assets/icon";
        case RESOURCE_SCREENSHOT -> "resource-assets/screenshot";
        case MARKDOWN_IMAGE -> "resource-assets/markdown-image";
        case RESOURCE_HTML_PACKAGE -> "resource-packages/source";
        case DOCUMENT -> "documents";
    };
    String fileName = extension.isEmpty()
            ? randomName
            : randomName + "." + extension;
    return scenePrefix + "/" + datePath + "/" + fileName;
}
```

如果后续要求按资源版本分目录，不要从前端传 prefix。应由 Manager 在完成绑定后调用内部“归档/迁移对象”服务，或接受 File Server 根据受信任的业务关联生成目录。

---

## 9. Manager 资源中心后端实现

### 9.1 DTO：创建资源草稿

文件：

```text
plt-model/src/main/java/com/pimc/spzx/model/dto/resource/CreateResourceDraftDto.java
```

```java
package com.pimc.spzx.model.dto.resource;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
@Schema(description = "创建资源草稿请求")
public class CreateResourceDraftDto {
    @NotBlank
    @Size(max = 200)
    @Schema(description = "资源名称")
    private String resourceName;

    @NotBlank
    @Size(max = 64)
    @Schema(description = "资源分类")
    private String resourceCategory;
}
```

### 9.2 DTO：保存资源版本基本信息

文件：

```text
plt-model/src/main/java/com/pimc/spzx/model/dto/resource/SaveResourceVersionDto.java
```

```java
package com.pimc.spzx.model.dto.resource;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

@Data
@Schema(description = "保存资源版本请求")
public class SaveResourceVersionDto {
    @NotEmpty
    @Size(max = 10)
    @Schema(description = "适配平台编码")
    private List<@NotBlank String> supportedPlatforms;

    @DecimalMin("0.00")
    @Schema(description = "售价")
    private BigDecimal sellingPrice = BigDecimal.ZERO;

    @Schema(description = "是否适配HTML资源")
    private boolean htmlResource;

    @NotBlank
    @Schema(description = "Markdown资源描述原文")
    private String descriptionMarkdown;
}
```

### 9.3 DTO：绑定资源附件

文件：

```text
plt-model/src/main/java/com/pimc/spzx/model/dto/resource/BindResourceAssetDto.java
```

```java
package com.pimc.spzx.model.dto.resource;

import com.pimc.spzx.model.enums.resource.ResourceAssetType;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
@Schema(description = "绑定资源附件请求")
public class BindResourceAssetDto {
    @NotNull
    @Positive
    @Schema(description = "File Server 返回的资源ID")
    private Long fileResourceId;

    @NotNull
    @Schema(description = "附件用途")
    private ResourceAssetType assetType;

    @Size(max = 500)
    @Schema(description = "图片替代文本")
    private String altText;

    @Schema(description = "截图排序")
    private Integer sortNo = 0;
}
```

`altText` 如果要持久化，给 `resource_version_asset` 增加字段；不要把它拼入 `file_resource.original_name`。

### 9.4 HTML 预览公共 DTO/VO

文件：

```text
plt-model/src/main/java/com/pimc/spzx/model/dto/fileServer/PrepareWebPackageRequestDto.java
```

```java
package com.pimc.spzx.model.dto.fileServer;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PrepareWebPackageRequestDto {
    @NotNull
    @Positive
    private Long sourceResourceId;
}
```

文件：

```text
plt-model/src/main/java/com/pimc/spzx/model/vo/fileServer/FileWebPackageResponseVo.java
```

```java
package com.pimc.spzx.model.vo.fileServer;

import com.pimc.spzx.model.enums.fileServer.FileWebPackageStatus;
import lombok.Data;

import java.util.ArrayList;
import java.util.List;

@Data
public class FileWebPackageResponseVo {
    private Long packageId;
    private String packagePublicKey;
    private Long sourceResourceId;
    private FileWebPackageStatus status;
    private String rootPrefix;
    private String entryPath;
    private List<String> htmlEntries = new ArrayList<>();
    private Integer fileCount;
    private Long expandedSize;
    private String errorCode;
    private String errorMessage;
}
```

文件：

```text
plt-model/src/main/java/com/pimc/spzx/model/dto/fileServer/CreateWebPreviewSessionRequestDto.java
```

```java
package com.pimc.spzx.model.dto.fileServer;

import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CreateWebPreviewSessionRequestDto {
    @Size(max = 1024)
    private String entryPath;
}
```

文件：

```text
plt-model/src/main/java/com/pimc/spzx/model/vo/fileServer/FileWebPreviewSessionResponseVo.java
```

```java
package com.pimc.spzx.model.vo.fileServer;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Date;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class FileWebPreviewSessionResponseVo {
    /** 只在创建响应中返回一次的原始 token。 */
    private String token;
    /** 会话入口路径。 */
    private String entryPath;
    /** 过期时间。 */
    private Date expiresAt;
}
```

### 9.5 扩展已有 FileResourceInternalClient

现有文件：

```text
plt-server/plt-manager-server/src/main/java/com/pimc/spzx/manager/server/client/FileResourceInternalClient.java
```

保留现有 metadata/delete/archive 方法，在同一个 Client 中追加：

```java
@PostMapping("/web-packages/prepare")
FileWebPackageResponseVo prepareWebPackage(
        @RequestBody PrepareWebPackageRequestDto request);

@GetMapping("/web-packages/by-resource/{resourceId}")
FileWebPackageResponseVo getWebPackageStatus(
        @PathVariable("resourceId") Long resourceId);

@PostMapping("/web-packages/{packageId}/sessions")
FileWebPreviewSessionResponseVo createWebPreviewSession(
        @PathVariable("packageId") Long packageId,
        @RequestBody CreateWebPreviewSessionRequestDto request);
```

注意：

- 不新建第二个同名 `FileResourceInternalClient`。
- 保留当前 `path = "/dms-file-server/internal"` 和 `FileInternalFeignConfiguration`。
- 公共 DTO/VO 统一从 `plt-model` 导入。
- 内部接口必须继续由 internal service secret 保护，不能通过 Gateway 对普通用户直接开放。

### 9.6 Manager 服务接口

文件：

```text
plt-server/plt-manager-server/src/main/java/com/pimc/spzx/manager/server/service/ResourceCenterService.java
```

```java
package com.pimc.spzx.manager.server.service;

import com.pimc.spzx.model.dto.resource.BindResourceAssetDto;
import com.pimc.spzx.model.dto.resource.CreateResourceDraftDto;
import com.pimc.spzx.model.dto.resource.SaveResourceVersionDto;
import com.pimc.spzx.model.vo.common.result.Result;
import com.pimc.spzx.model.vo.fileServer.FileWebPackageResponseVo;
import com.pimc.spzx.model.vo.fileServer.FileWebPreviewSessionResponseVo;
import com.pimc.spzx.model.vo.resource.ResourceVersionVo;

public interface ResourceCenterService {
    Result<ResourceVersionVo> createDraft(CreateResourceDraftDto request);

    Result<ResourceVersionVo> saveVersion(
            Long resourceId,
            Long versionId,
            SaveResourceVersionDto request);

    Result<ResourceVersionVo> bindAsset(
            Long resourceId,
            Long versionId,
            BindResourceAssetDto request);

    Result<ResourceVersionVo> submit(
            Long resourceId,
            Long versionId);

    Result<ResourceVersionVo> publish(
            Long resourceId,
            Long versionId);

    Result<FileWebPackageResponseVo> prepareWebPackage(
            Long resourceId,
            Long versionId);

    Result<FileWebPackageResponseVo> webPackageStatus(
            Long resourceId,
            Long versionId);

    Result<FileWebPreviewSessionResponseVo> createPreviewSession(
            Long resourceId,
            Long versionId,
            String entryPath);
}
```

### 9.7 绑定附件的核心校验

下面是核心逻辑模板，实际需要替换为工程现有 Mapper 和 VO：

```java
private FileResourceResponseVo requireOwnedResource(
        Long fileResourceId,
        Long userId) {
    InternalFileResourceResponseVo resource =
            fileResourceInternalClient.getMetadata(fileResourceId);
    if (resource == null || !userId.equals(resource.getUploaderId())) {
        throw new GuiguException("文件资源不存在或无权使用");
    }
    return resource;
}

private void validateAsset(
        BindResourceAssetDto request,
        InternalFileResourceResponseVo resource) {
    ResourceAssetType assetType = request.getAssetType();
    String name = resource.getOriginalName().toLowerCase(Locale.ROOT);
    String contentType = resource.getContentType().toLowerCase(Locale.ROOT);

    switch (assetType) {
        case ICON -> {
            if (!isImage(contentType)
                    || !hasExtension(name, Set.of("png", "jpg", "jpeg", "webp", "ico"))) {
                throw new GuiguException("图标文件类型不正确");
            }
        }
        case SCREENSHOT, MARKDOWN_IMAGE -> {
            if (!isImage(contentType)
                    || !hasExtension(name, Set.of("png", "jpg", "jpeg", "webp", "gif"))) {
                throw new GuiguException("图片文件类型不正确");
            }
        }
        case HTML_SOURCE_PACKAGE -> {
            if (!name.endsWith(".zip")) {
                throw new GuiguException("HTML资源包必须是ZIP文件");
            }
        }
    }
}

private boolean isImage(String contentType) {
    return contentType.startsWith("image/");
}

private boolean hasExtension(String name, Set<String> allowed) {
    int dot = name.lastIndexOf('.');
    return dot >= 0 && allowed.contains(name.substring(dot + 1));
}
```

重要：

- `uploaderId` 校验只能作为第一版的所有权校验；如果未来支持团队共享，统一替换为权限服务校验，不要散落在 Controller。
- `fileResourceId` 必须通过内部 metadata 查询确认存在，不能只相信前端上传成功。
- Manager 不接收 `bucketName`、`objectKey`、MinIO URL。
- 附件绑定和资源版本必须在同一 Manager 数据库事务中完成；远程 File Server 查询失败时事务回滚。

### 9.8 HTML 适配发布校验

```java
private void validateBeforePublish(ResourceVersionEntity version) {
    List<ResourceVersionAssetEntity> assets = assetMapper
            .selectActiveByVersionId(version.getId());

    requireExactlyOne(assets, ResourceAssetType.ICON);
    requireAtLeastOneAndAtMostFive(assets, ResourceAssetType.SCREENSHOT);

    boolean htmlResource = containsHtmlPlatform(version.getSupportedPlatforms());
    List<ResourceVersionAssetEntity> packages = filter(
            assets, ResourceAssetType.HTML_SOURCE_PACKAGE);

    if (htmlResource && packages.size() != 1) {
        throw new GuiguException("适配HTML资源时必须绑定一个ZIP资源包");
    }
    if (!htmlResource && !packages.isEmpty()) {
        throw new GuiguException("未勾选HTML适配时不能绑定HTML资源包");
    }
    if (version.getDescriptionMarkdown() == null
            || version.getDescriptionMarkdown().isBlank()) {
        throw new GuiguException("资源描述不能为空");
    }
}
```

如果资源平台编码不是固定字符串 `HTML`，使用后端平台枚举，不要在多个类中硬编码。

### 9.9 Manager Controller

文件：

```text
plt-server/plt-manager-server/src/main/java/com/pimc/spzx/manager/server/controller/ResourceCenterController.java
```

```java
package com.pimc.spzx.manager.server.controller;

import com.pimc.spzx.common.service.annotation.permission.PermissionCheck;
import com.pimc.spzx.manager.server.service.ResourceCenterService;
import com.pimc.spzx.model.dto.fileServer.CreateWebPreviewSessionRequestDto;
import com.pimc.spzx.model.dto.resource.BindResourceAssetDto;
import com.pimc.spzx.model.dto.resource.CreateResourceDraftDto;
import com.pimc.spzx.model.dto.resource.SaveResourceVersionDto;
import com.pimc.spzx.model.vo.common.result.Result;
import com.pimc.spzx.model.vo.fileServer.FileWebPackageResponseVo;
import com.pimc.spzx.model.vo.fileServer.FileWebPreviewSessionResponseVo;
import com.pimc.spzx.model.vo.resource.ResourceVersionVo;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Validated
@RestController
@RequestMapping("/resource-center")
public class ResourceCenterController {
    private final ResourceCenterService resourceCenterService;

    public ResourceCenterController(ResourceCenterService resourceCenterService) {
        this.resourceCenterService = resourceCenterService;
    }

    @PostMapping("/resources")
    @PermissionCheck(menu = "resource-center", permission = "add")
    public Result<ResourceVersionVo> createDraft(
            @Valid @RequestBody CreateResourceDraftDto request) {
        return resourceCenterService.createDraft(request);
    }

    @PutMapping("/resources/{resourceId}/versions/{versionId}")
    @PermissionCheck(menu = "resource-center", permission = "edit")
    public Result<ResourceVersionVo> saveVersion(
            @PathVariable @Positive Long resourceId,
            @PathVariable @Positive Long versionId,
            @Valid @RequestBody SaveResourceVersionDto request) {
        return resourceCenterService.saveVersion(resourceId, versionId, request);
    }

    @PostMapping("/resources/{resourceId}/versions/{versionId}/assets")
    @PermissionCheck(menu = "resource-center", permission = "edit")
    public Result<ResourceVersionVo> bindAsset(
            @PathVariable @Positive Long resourceId,
            @PathVariable @Positive Long versionId,
            @Valid @RequestBody BindResourceAssetDto request) {
        return resourceCenterService.bindAsset(resourceId, versionId, request);
    }

    @PostMapping("/resources/{resourceId}/versions/{versionId}/submit")
    @PermissionCheck(menu = "resource-center", permission = "edit")
    public Result<ResourceVersionVo> submit(
            @PathVariable @Positive Long resourceId,
            @PathVariable @Positive Long versionId) {
        return resourceCenterService.submit(resourceId, versionId);
    }

    @PostMapping("/resources/{resourceId}/versions/{versionId}/publish")
    @PermissionCheck(menu = "resource-center", permission = "publish")
    public Result<ResourceVersionVo> publish(
            @PathVariable @Positive Long resourceId,
            @PathVariable @Positive Long versionId) {
        return resourceCenterService.publish(resourceId, versionId);
    }

    @PostMapping("/resources/{resourceId}/versions/{versionId}/web-preview/prepare")
    @PermissionCheck(menu = "resource-center", permission = "view")
    public Result<FileWebPackageResponseVo> prepareWebPackage(
            @PathVariable @Positive Long resourceId,
            @PathVariable @Positive Long versionId) {
        return resourceCenterService.prepareWebPackage(resourceId, versionId);
    }

    @GetMapping("/resources/{resourceId}/versions/{versionId}/web-preview")
    @PermissionCheck(menu = "resource-center", permission = "view")
    public Result<FileWebPackageResponseVo> webPackageStatus(
            @PathVariable @Positive Long resourceId,
            @PathVariable @Positive Long versionId) {
        return resourceCenterService.webPackageStatus(resourceId, versionId);
    }

    @PostMapping("/resources/{resourceId}/versions/{versionId}/web-preview/session")
    @PermissionCheck(menu = "resource-center", permission = "view")
    public Result<FileWebPreviewSessionResponseVo> createPreviewSession(
            @PathVariable @Positive Long resourceId,
            @PathVariable @Positive Long versionId,
            @Valid @RequestBody CreateWebPreviewSessionRequestDto request) {
        return resourceCenterService.createPreviewSession(
                resourceId, versionId, request.getEntryPath());
    }
}
```

这里的接口只接收资源和版本 ID，不能接收任意 `sourceResourceId` 或 `packageId`。Manager 必须从当前版本附件关系中查出 HTML 源包。

---

## 10. File Server HTML 网页包解析

### 10.1 File Server 配置

文件：

```text
plt-file-server/src/main/java/com/pimc/spzx/file/server/config/FileWebPreviewProperties.java
```

```java
package com.pimc.spzx.file.server.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.Set;

@Data
@Component
@ConfigurationProperties(prefix = "file.web-preview")
public class FileWebPreviewProperties {
    private int maxFiles = 5000;
    private int maxDirectories = 5000;
    private long maxExpandedSize = 500L * 1024 * 1024;
    private long maxEntrySize = 100L * 1024 * 1024;
    private int maxDepth = 20;
    private int maxPathLength = 1024;
    private int maxCompressionRatio = 100;
    private long minimumCompressionAllowance = 1024L * 1024;
    private long maxProcessingSeconds = 900;
    private int dispatchBatchSize = 10;
    private int maxRetryCount = 3;
    private Duration leaseDuration = Duration.ofMinutes(10);
    private Duration sessionTtl = Duration.ofMinutes(20);
    private Set<String> allowedExtensions = Set.of(
            "html", "htm", "css", "js", "mjs", "json", "map", "wasm",
            "png", "jpg", "jpeg", "gif", "webp", "avif", "ico",
            "woff", "woff2", "ttf", "otf", "eot",
            "mp3", "ogg", "wav", "aac", "flac", "mp4", "webm",
            "txt", "xml", "csv"
    );
}
```

Nacos 配置模板：

```yaml
file:
  web-preview:
    max-files: 5000
    max-directories: 5000
    max-expanded-size: 524288000
    max-entry-size: 104857600
    max-depth: 20
    max-path-length: 1024
    max-compression-ratio: 100
    minimum-compression-allowance: 1048576
    max-processing-seconds: 900
    dispatch-batch-size: 10
    max-retry-count: 3
    lease-duration: 10m
    session-ttl: 20m
    dispatch-fixed-delay-ms: 2000
    session-cleanup-fixed-delay-ms: 60000
```

### 10.2 ZIP 路径工具

文件：

```text
plt-file-server/src/main/java/com/pimc/spzx/file/server/util/WebPackagePathUtils.java
```

```java
package com.pimc.spzx.file.server.util;

import com.pimc.spzx.common.service.exception.GuiguException;

import java.nio.file.Path;
import java.util.ArrayDeque;
import java.util.Deque;

public final class WebPackagePathUtils {
    private WebPackagePathUtils() {
    }

    public static String normalizeZipEntryPath(
            String originalPath,
            int maxPathLength,
            int maxDepth) {
        if (originalPath == null || originalPath.isBlank()
                || originalPath.indexOf('\0') >= 0) {
            throw new GuiguException("ZIP包含无效文件路径");
        }

        String slashPath = originalPath.replace('\\', '/');
        if (slashPath.startsWith("/")
                || slashPath.matches("^[A-Za-z]:/.*")) {
            throw new GuiguException("ZIP包含绝对路径");
        }

        Deque<String> segments = new ArrayDeque<>();
        for (String segment : slashPath.split("/")) {
            if (segment.isBlank() || ".".equals(segment)) {
                continue;
            }
            if ("..".equals(segment)) {
                if (segments.isEmpty()) {
                    throw new GuiguException("ZIP包含路径穿越");
                }
                segments.removeLast();
                continue;
            }
            segments.addLast(segment);
        }

        if (segments.isEmpty() || segments.size() > maxDepth) {
            throw new GuiguException("ZIP路径层级超限");
        }

        String normalized = String.join("/", segments);
        if (normalized.length() > maxPathLength
                || Path.of(normalized).isAbsolute()) {
            throw new GuiguException("ZIP路径长度超限");
        }
        return normalized;
    }

    public static String stripRootPrefix(String path, String rootPrefix) {
        if (rootPrefix == null || rootPrefix.isBlank()) {
            return path;
        }
        if (!path.startsWith(rootPrefix)) {
            throw new GuiguException("ZIP公共根目录不一致");
        }
        String stripped = path.substring(rootPrefix.length());
        if (stripped.isBlank()) {
            throw new GuiguException("ZIP根目录下不存在文件");
        }
        return stripped;
    }

    public static String normalizeRequestPath(String requestPath) {
        String value = requestPath == null ? "" : requestPath;
        while (value.startsWith("/")) {
            value = value.substring(1);
        }
        return normalizeZipEntryPath(value, 1024, 20);
    }
}
```

不要在 Controller 中再次自行 URL decode。Servlet 已经处理一次路径解析，重复 decode 可能产生双重编码绕过。

### 10.3 MIME 工具

文件：

```text
plt-file-server/src/main/java/com/pimc/spzx/file/server/util/WebPreviewMimeUtils.java
```

```java
package com.pimc.spzx.file.server.util;

import java.util.Locale;
import java.util.Map;

public final class WebPreviewMimeUtils {
    private static final Map<String, String> MIME_TYPES = Map.ofEntries(
            Map.entry("html", "text/html; charset=UTF-8"),
            Map.entry("htm", "text/html; charset=UTF-8"),
            Map.entry("css", "text/css; charset=UTF-8"),
            Map.entry("js", "text/javascript; charset=UTF-8"),
            Map.entry("mjs", "text/javascript; charset=UTF-8"),
            Map.entry("json", "application/json; charset=UTF-8"),
            Map.entry("map", "application/json; charset=UTF-8"),
            Map.entry("wasm", "application/wasm"),
            Map.entry("png", "image/png"),
            Map.entry("jpg", "image/jpeg"),
            Map.entry("jpeg", "image/jpeg"),
            Map.entry("gif", "image/gif"),
            Map.entry("webp", "image/webp"),
            Map.entry("avif", "image/avif"),
            Map.entry("ico", "image/x-icon"),
            Map.entry("woff", "font/woff"),
            Map.entry("woff2", "font/woff2"),
            Map.entry("ttf", "font/ttf"),
            Map.entry("otf", "font/otf"),
            Map.entry("eot", "application/vnd.ms-fontobject"),
            Map.entry("mp3", "audio/mpeg"),
            Map.entry("ogg", "audio/ogg"),
            Map.entry("wav", "audio/wav"),
            Map.entry("aac", "audio/aac"),
            Map.entry("mp4", "video/mp4"),
            Map.entry("webm", "video/webm"),
            Map.entry("txt", "text/plain; charset=UTF-8"),
            Map.entry("xml", "application/xml; charset=UTF-8")
    );

    private WebPreviewMimeUtils() {
    }

    public static String extension(String path) {
        int slash = path.lastIndexOf('/');
        int dot = path.lastIndexOf('.');
        if (dot <= slash || dot == path.length() - 1) {
            return "";
        }
        return path.substring(dot + 1).toLowerCase(Locale.ROOT);
    }

    public static String resolve(String path) {
        return MIME_TYPES.getOrDefault(
                extension(path), "application/octet-stream");
    }

    public static boolean isHtml(String path) {
        String extension = extension(path);
        return "html".equals(extension) || "htm".equals(extension);
    }
}
```

### 10.4 Token 工具

文件：

```text
plt-file-server/src/main/java/com/pimc/spzx/file/server/util/WebPreviewTokenUtils.java
```

```java
package com.pimc.spzx.file.server.util;

import com.pimc.spzx.common.service.exception.GuiguException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;

public final class WebPreviewTokenUtils {
    private static final SecureRandom RANDOM = new SecureRandom();

    private WebPreviewTokenUtils() {
    }

    public static String createToken() {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    public static String hash(String token) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(
                    digest.digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException exception) {
            throw new GuiguException("预览令牌生成失败");
        }
    }

    public static boolean equalsHash(String expected, String actual) {
        return expected != null && actual != null
                && MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.US_ASCII),
                actual.getBytes(StandardCharsets.US_ASCII));
    }
}
```

### 10.5 网页包实体

文件：

```text
plt-file-server/src/main/java/com/pimc/spzx/file/server/model/entity/FileWebPackageEntity.java
```

```java
package com.pimc.spzx.file.server.model.entity;

import lombok.Data;

import java.util.Date;

@Data
public class FileWebPackageEntity {
    private Long id;
    private String packagePublicKey;
    private Long sourceResourceId;
    private String packageStatus;
    private String rootPrefix;
    private String entryPath;
    private String activeObjectPrefix;
    private Integer fileCount;
    private Integer htmlEntryCount;
    private Long expandedSize;
    private Integer retryCount;
    private Integer retryable;
    private Date nextRetryTime;
    private String leaseOwner;
    private String leaseToken;
    private Date leaseUntil;
    private Date processingStartedAt;
    private Date readyTime;
    private String lastErrorCode;
    private String lastError;
    private Date createTime;
    private Date updateTime;
}
```

文件：

```text
plt-file-server/src/main/java/com/pimc/spzx/file/server/model/entity/FileWebPackageEntryEntity.java
```

```java
package com.pimc.spzx.file.server.model.entity;

import lombok.Data;

import java.util.Date;

@Data
public class FileWebPackageEntryEntity {
    private Long id;
    private Long packageId;
    private String normalizedPath;
    private String objectKey;
    private String contentType;
    private Long contentLength;
    private String etag;
    private Integer htmlEntry;
    private Date createTime;
}
```

### 10.6 Mapper 接口

文件：

```text
plt-file-server/src/main/java/com/pimc/spzx/file/server/mapper/FileWebPackageMapper.java
```

```java
package com.pimc.spzx.file.server.mapper;

import com.pimc.spzx.file.server.model.entity.FileWebPackageEntity;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface FileWebPackageMapper {
    int insertQueued(
            @Param("sourceResourceId") Long sourceResourceId,
            @Param("packagePublicKey") String packagePublicKey);

    FileWebPackageEntity selectBySourceResourceId(
            @Param("sourceResourceId") Long sourceResourceId);

    FileWebPackageEntity selectById(@Param("id") Long id);

    List<FileWebPackageEntity> selectDispatchCandidates(@Param("limit") int limit);

    int tryAcquireLease(
            @Param("id") Long id,
            @Param("leaseOwner") String leaseOwner,
            @Param("leaseToken") String leaseToken,
            @Param("leaseSeconds") long leaseSeconds);

    int markReady(
            @Param("id") Long id,
            @Param("leaseOwner") String leaseOwner,
            @Param("leaseToken") String leaseToken,
            @Param("rootPrefix") String rootPrefix,
            @Param("entryPath") String entryPath,
            @Param("activeObjectPrefix") String activeObjectPrefix,
            @Param("fileCount") int fileCount,
            @Param("htmlEntryCount") int htmlEntryCount,
            @Param("expandedSize") long expandedSize);

    int markFailed(
            @Param("id") Long id,
            @Param("leaseOwner") String leaseOwner,
            @Param("leaseToken") String leaseToken,
            @Param("errorCode") String errorCode,
            @Param("lastError") String lastError,
            @Param("retryable") int retryable,
            @Param("nextRetrySeconds") long nextRetrySeconds);
}
```

文件：

```text
plt-file-server/src/main/java/com/pimc/spzx/file/server/mapper/FileWebPackageEntryMapper.java
```

```java
package com.pimc.spzx.file.server.mapper;

import com.pimc.spzx.file.server.model.entity.FileWebPackageEntryEntity;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface FileWebPackageEntryMapper {
    int insert(FileWebPackageEntryEntity entity);

    int deleteByPackageId(@Param("packageId") Long packageId);

    FileWebPackageEntryEntity selectByPackageAndPath(
            @Param("packageId") Long packageId,
            @Param("normalizedPath") String normalizedPath);

    List<String> selectHtmlEntries(@Param("packageId") Long packageId);
}
```

### 10.7 Mapper XML

文件：

```text
plt-file-server/src/main/resources/mapper/file/FileWebPackageMapper.xml
```

```xml
<?xml version="1.0" encoding="UTF-8" ?>
<!DOCTYPE mapper
        PUBLIC "-//mybatis.org//DTD Mapper 3.0//EN"
        "http://mybatis.org/dtd/mybatis-3-mapper.dtd">
<mapper namespace="com.pimc.spzx.file.server.mapper.FileWebPackageMapper">
    <insert id="insertQueued">
        INSERT INTO file_web_package (
            source_resource_id,
            package_public_key,
            package_status,
            next_retry_time
        ) VALUES (
            #{sourceResourceId},
            #{packagePublicKey},
            'QUEUED',
            CURRENT_TIMESTAMP
        )
        ON DUPLICATE KEY UPDATE update_time = CURRENT_TIMESTAMP
    </insert>

    <select id="selectBySourceResourceId"
            resultType="com.pimc.spzx.file.server.model.entity.FileWebPackageEntity">
        SELECT *
        FROM file_web_package
        WHERE source_resource_id = #{sourceResourceId}
        LIMIT 1
    </select>

    <select id="selectById"
            resultType="com.pimc.spzx.file.server.model.entity.FileWebPackageEntity">
        SELECT *
        FROM file_web_package
        WHERE id = #{id}
        LIMIT 1
    </select>

    <select id="selectDispatchCandidates"
            resultType="com.pimc.spzx.file.server.model.entity.FileWebPackageEntity">
        SELECT *
        FROM file_web_package
        WHERE (
            package_status IN ('QUEUED', 'FAILED')
            AND retryable = 1
            AND (next_retry_time IS NULL OR next_retry_time &lt;= CURRENT_TIMESTAMP)
        )
        OR (
            package_status = 'PROCESSING'
            AND lease_until IS NOT NULL
            AND lease_until &lt; CURRENT_TIMESTAMP
        )
        ORDER BY id
        LIMIT #{limit}
    </select>

    <update id="tryAcquireLease">
        UPDATE file_web_package
        SET package_status = 'PROCESSING',
            lease_owner = #{leaseOwner},
            lease_token = #{leaseToken},
            lease_until = TIMESTAMPADD(
                SECOND, #{leaseSeconds}, CURRENT_TIMESTAMP),
            processing_started_at = CURRENT_TIMESTAMP,
            last_error_code = NULL,
            last_error = NULL,
            update_time = CURRENT_TIMESTAMP
        WHERE id = #{id}
          AND (
              package_status IN ('QUEUED', 'FAILED')
              OR (
                  package_status = 'PROCESSING'
                  AND lease_until IS NOT NULL
                  AND lease_until &lt; CURRENT_TIMESTAMP
              )
          )
          AND retryable = 1
          AND (next_retry_time IS NULL OR next_retry_time &lt;= CURRENT_TIMESTAMP)
          AND (lease_until IS NULL OR lease_until &lt; CURRENT_TIMESTAMP)
    </update>

    <update id="markReady">
        UPDATE file_web_package
        SET package_status = 'READY',
            root_prefix = #{rootPrefix},
            entry_path = #{entryPath},
            active_object_prefix = #{activeObjectPrefix},
            file_count = #{fileCount},
            html_entry_count = #{htmlEntryCount},
            expanded_size = #{expandedSize},
            ready_time = CURRENT_TIMESTAMP,
            lease_owner = NULL,
            lease_token = NULL,
            lease_until = NULL,
            next_retry_time = NULL,
            retryable = 0,
            last_error_code = NULL,
            last_error = NULL,
            update_time = CURRENT_TIMESTAMP
        WHERE id = #{id}
          AND package_status = 'PROCESSING'
          AND lease_owner = #{leaseOwner}
          AND lease_token = #{leaseToken}
    </update>

    <update id="markFailed">
        UPDATE file_web_package
        SET package_status = 'FAILED',
            retry_count = retry_count + 1,
            retryable = #{retryable},
            next_retry_time = TIMESTAMPADD(
                SECOND, #{nextRetrySeconds}, CURRENT_TIMESTAMP),
            last_error_code = #{errorCode},
            last_error = #{lastError},
            lease_owner = NULL,
            lease_token = NULL,
            lease_until = NULL,
            update_time = CURRENT_TIMESTAMP
        WHERE id = #{id}
          AND package_status = 'PROCESSING'
          AND lease_owner = #{leaseOwner}
          AND lease_token = #{leaseToken}
    </update>
</mapper>
```

文件：

```text
plt-file-server/src/main/resources/mapper/file/FileWebPackageEntryMapper.xml
```

```xml
<?xml version="1.0" encoding="UTF-8" ?>
<!DOCTYPE mapper
        PUBLIC "-//mybatis.org//DTD Mapper 3.0//EN"
        "http://mybatis.org/dtd/mybatis-3-mapper.dtd">
<mapper namespace="com.pimc.spzx.file.server.mapper.FileWebPackageEntryMapper">
    <insert id="insert"
            parameterType="com.pimc.spzx.file.server.model.entity.FileWebPackageEntryEntity"
            useGeneratedKeys="true"
            keyProperty="id">
        INSERT INTO file_web_package_entry (
            package_id,
            normalized_path,
            object_key,
            content_type,
            content_length,
            etag,
            html_entry
        ) VALUES (
            #{packageId},
            #{normalizedPath},
            #{objectKey},
            #{contentType},
            #{contentLength},
            #{etag},
            #{htmlEntry}
        )
    </insert>

    <delete id="deleteByPackageId">
        DELETE FROM file_web_package_entry
        WHERE package_id = #{packageId}
    </delete>

    <select id="selectByPackageAndPath"
            resultType="com.pimc.spzx.file.server.model.entity.FileWebPackageEntryEntity">
        SELECT *
        FROM file_web_package_entry
        WHERE package_id = #{packageId}
          AND normalized_path = #{normalizedPath}
        LIMIT 1
    </select>

    <select id="selectHtmlEntries" resultType="string">
        SELECT normalized_path
        FROM file_web_package_entry
        WHERE package_id = #{packageId}
          AND html_entry = 1
        ORDER BY CASE
            WHEN normalized_path = 'index.html' THEN 0
            ELSE 1
        END, normalized_path
    </select>
</mapper>
```

### 10.8 HTML ZIP 提取器

文件：

```text
plt-file-server/src/main/java/com/pimc/spzx/file/server/service/web/HtmlWebPackageExtractor.java
```

```java
package com.pimc.spzx.file.server.service.web;

import com.pimc.spzx.common.service.exception.GuiguException;
import com.pimc.spzx.file.server.config.FileStorageProperties;
import com.pimc.spzx.file.server.config.FileWebPreviewProperties;
import com.pimc.spzx.file.server.model.entity.FileWebPackageEntryEntity;
import com.pimc.spzx.file.server.storage.FileStorage;
import com.pimc.spzx.file.server.util.WebPackagePathUtils;
import com.pimc.spzx.file.server.util.WebPreviewMimeUtils;
import org.springframework.stereotype.Component;

import java.io.BufferedInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

/**
 * 将 HTML ZIP 解压为 MinIO 派生对象。
 * <p>所有限制均基于实际读取到的字节数，而不是仅相信 ZIP header。</p>
 */
@Component
public class HtmlWebPackageExtractor {
    private static final int BUFFER_SIZE = 64 * 1024;

    private final FileStorage fileStorage;
    private final FileStorageProperties storageProperties;
    private final FileWebPreviewProperties properties;

    public HtmlWebPackageExtractor(
            FileStorage fileStorage,
            FileStorageProperties storageProperties,
            FileWebPreviewProperties properties) {
        this.fileStorage = fileStorage;
        this.storageProperties = storageProperties;
        this.properties = properties;
    }

    public ExtractedPackage extract(
            Long packageId,
            InputStream sourceInput) {
        String attemptId = UUID.randomUUID().toString().replace("-", "");
        String objectPrefix = "resource-packages/"
                + packageId + "/web/" + attemptId + "/";
        List<PendingEntry> pendingEntries = new ArrayList<>();
        Set<String> seenPaths = new HashSet<>();
        long expandedSize = 0L;
        long startedAt = System.nanoTime();

        try (ZipInputStream zip = new ZipInputStream(
                new BufferedInputStream(sourceInput))) {
            ZipEntry zipEntry;
            while ((zipEntry = zip.getNextEntry()) != null) {
                checkDeadline(startedAt);
                if (zipEntry.isDirectory()) {
                    zip.closeEntry();
                    continue;
                }
                if (zipEntry.getMethod() != ZipEntry.STORED
                        && zipEntry.getMethod() != ZipEntry.DEFLATED) {
                    throw new GuiguException("ZIP包含不支持的压缩方式");
                }
                if (pendingEntries.size() >= properties.getMaxFiles()) {
                    throw new GuiguException("ZIP文件数量超限");
                }

                String path = WebPackagePathUtils.normalizeZipEntryPath(
                        zipEntry.getName(),
                        properties.getMaxPathLength(),
                        properties.getMaxDepth());
                String pathKey = path.toLowerCase(Locale.ROOT);
                if (!seenPaths.add(pathKey)) {
                    throw new GuiguException("ZIP包含重复或大小写冲突路径");
                }
                validateExtension(path);

                Path temporaryFile = Files.createTempFile(
                        "resource-web-package-", ".entry");
                try {
                    long entrySize = copyEntry(zip, temporaryFile, startedAt);
                    expandedSize = Math.addExact(expandedSize, entrySize);
                    if (expandedSize > properties.getMaxExpandedSize()) {
                        throw new GuiguException("ZIP解压后总大小超限");
                    }
                    validateCompressionRatio(zipEntry, entrySize);
                    pendingEntries.add(new PendingEntry(
                            path, temporaryFile, entrySize));
                } catch (RuntimeException | IOException exception) {
                    Files.deleteIfExists(temporaryFile);
                    throw exception;
                } finally {
                    zip.closeEntry();
                }
            }
        } catch (ArithmeticException exception) {
            deleteTemporaryFiles(pendingEntries);
            throw new GuiguException("ZIP解压大小溢出");
        } catch (IOException exception) {
            deleteTemporaryFiles(pendingEntries);
            throw new GuiguException("ZIP读取失败");
        } catch (RuntimeException exception) {
            deleteTemporaryFiles(pendingEntries);
            throw exception;
        }

        if (pendingEntries.isEmpty()) {
            throw new GuiguException("ZIP中没有可预览文件");
        }

        String rootPrefix = resolveSingleRootPrefix(pendingEntries);
        List<String> htmlEntries = pendingEntries.stream()
                .map(PendingEntry::path)
                .map(path -> WebPackagePathUtils.stripRootPrefix(path, rootPrefix))
                .filter(WebPreviewMimeUtils::isHtml)
                .sorted()
                .toList();
        String entryPath = resolveEntryPath(htmlEntries);

        List<FileWebPackageEntryEntity> storedEntries = new ArrayList<>();
        try {
            for (PendingEntry pending : pendingEntries) {
                checkDeadline(startedAt);
                String normalizedPath = WebPackagePathUtils.stripRootPrefix(
                        pending.path(), rootPrefix);
                String objectKey = objectPrefix + normalizedPath;
                String contentType = WebPreviewMimeUtils.resolve(normalizedPath);
                FileStorage.StoredObject stored;
                try (InputStream input = new BufferedInputStream(
                        Files.newInputStream(pending.temporaryFile()))) {
                    stored = fileStorage.uploadDerived(
                            objectKey,
                            contentType,
                            pending.contentLength(),
                            input);
                }

                FileWebPackageEntryEntity entity = new FileWebPackageEntryEntity();
                entity.setPackageId(packageId);
                entity.setNormalizedPath(normalizedPath);
                entity.setObjectKey(stored.objectKey());
                entity.setContentType(contentType);
                entity.setContentLength(stored.contentLength());
                entity.setEtag(stored.etag());
                entity.setHtmlEntry(WebPreviewMimeUtils.isHtml(normalizedPath) ? 1 : 0);
                storedEntries.add(entity);
            }
        } catch (IOException exception) {
            fileStorage.deletePrefix(storageProperties.getBucket(), objectPrefix);
            throw new GuiguException("网页包临时文件读取失败");
        } catch (RuntimeException exception) {
            fileStorage.deletePrefix(storageProperties.getBucket(), objectPrefix);
            throw exception;
        } finally {
            deleteTemporaryFiles(pendingEntries);
        }

        return new ExtractedPackage(
                objectPrefix,
                rootPrefix,
                entryPath,
                expandedSize,
                storedEntries,
                htmlEntries);
    }

    private long copyEntry(
            ZipInputStream zip,
            Path target,
            long startedAt) throws IOException {
        long size = 0L;
        byte[] buffer = new byte[BUFFER_SIZE];
        try (OutputStream output = Files.newOutputStream(target)) {
            int read;
            while ((read = zip.read(buffer)) != -1) {
                checkDeadline(startedAt);
                size = Math.addExact(size, read);
                if (size > properties.getMaxEntrySize()) {
                    throw new GuiguException("ZIP单文件解压大小超限");
                }
                output.write(buffer, 0, read);
            }
        }
        return size;
    }

    private void validateCompressionRatio(ZipEntry entry, long expandedSize) {
        long compressedSize = entry.getCompressedSize();
        if (compressedSize <= 0) {
            return;
        }
        long allowance;
        try {
            allowance = Math.multiplyExact(
                    compressedSize, properties.getMaxCompressionRatio());
        } catch (ArithmeticException exception) {
            throw new GuiguException("ZIP压缩比计算溢出");
        }
        if (expandedSize > Math.max(
                allowance, properties.getMinimumCompressionAllowance())) {
            throw new GuiguException("ZIP文件压缩比异常");
        }
    }

    private String resolveSingleRootPrefix(List<PendingEntry> entries) {
        String first = entries.get(0).path();
        int slash = first.indexOf('/');
        if (slash < 0) {
            return "";
        }
        String candidate = first.substring(0, slash + 1);
        boolean allUnderCandidate = entries.stream().allMatch(entry ->
                entry.path().startsWith(candidate)
                        && entry.path().length() > candidate.length());
        return allUnderCandidate ? candidate : "";
    }

    private String resolveEntryPath(List<String> htmlEntries) {
        if (htmlEntries.contains("index.html")) {
            return "index.html";
        }
        if (htmlEntries.size() == 1) {
            return htmlEntries.get(0);
        }
        if (htmlEntries.isEmpty()) {
            throw new GuiguException("ZIP中未找到HTML入口");
        }
        return htmlEntries.get(0);
    }

    private void validateExtension(String path) {
        String extension = WebPreviewMimeUtils.extension(path);
        if (extension.isBlank()
                || !properties.getAllowedExtensions().contains(extension)) {
            throw new GuiguException("ZIP包含不允许的文件类型");
        }
    }

    private void checkDeadline(long startedAt) {
        long elapsed = System.nanoTime() - startedAt;
        long maxNanos = properties.getMaxProcessingSeconds() * 1_000_000_000L;
        if (elapsed > maxNanos) {
            throw new GuiguException("ZIP解析处理超时");
        }
    }

    private void deleteTemporaryFiles(List<PendingEntry> entries) {
        for (PendingEntry entry : entries) {
            try {
                Files.deleteIfExists(entry.temporaryFile());
            } catch (IOException ignored) {
                // 系统临时目录清理任务作为最终兜底。
            }
        }
    }

    private record PendingEntry(
            String path,
            Path temporaryFile,
            long contentLength) {
    }

    public record ExtractedPackage(
            String objectPrefix,
            String rootPrefix,
            String entryPath,
            long expandedSize,
            List<FileWebPackageEntryEntity> entries,
            List<String> htmlEntries) {
    }
}
```

> 如果希望严格强制“必须存在一个 ZIP 根目录”，把 `resolveSingleRootPrefix()` 在 `slash < 0` 或公共根为空时改为抛错即可。推荐第一版兼容根目录直接放 `index.html`，但发布校验提示用户优先上传“单一根目录 + index.html”的结构。

### 10.9 File Server 网页包 Service

文件：

```text
plt-file-server/src/main/java/com/pimc/spzx/file/server/service/web/FileWebPackageService.java
```

```java
package com.pimc.spzx.file.server.service.web;

import com.pimc.spzx.model.vo.fileServer.FileWebPackageResponseVo;

public interface FileWebPackageService {
    FileWebPackageResponseVo prepare(Long sourceResourceId);

    FileWebPackageResponseVo status(Long sourceResourceId);

    void dispatchPendingPackages();
}
```

核心 Service 代码：

```java
@Service
public class FileWebPackageServiceImpl implements FileWebPackageService {
    private final FileResourceMapper resourceMapper;
    private final FileWebPackageMapper packageMapper;
    private final FileWebPackageEntryMapper entryMapper;
    private final FileStorage fileStorage;
    private final FileStorageProperties storageProperties;
    private final FileWebPreviewProperties properties;
    private final HtmlWebPackageExtractor extractor;
    private final FileWebPackagePublisher publisher;
    private final String workerId;

    public FileWebPackageServiceImpl(
            FileResourceMapper resourceMapper,
            FileWebPackageMapper packageMapper,
            FileWebPackageEntryMapper entryMapper,
            FileStorage fileStorage,
            FileStorageProperties storageProperties,
            FileWebPreviewProperties properties,
            HtmlWebPackageExtractor extractor,
            FileWebPackagePublisher publisher) {
        this.resourceMapper = resourceMapper;
        this.packageMapper = packageMapper;
        this.entryMapper = entryMapper;
        this.fileStorage = fileStorage;
        this.storageProperties = storageProperties;
        this.properties = properties;
        this.extractor = extractor;
        this.publisher = publisher;
        this.workerId = UUID.randomUUID().toString();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public FileWebPackageResponseVo prepare(Long sourceResourceId) {
        FileResourceEntity source = requireZipResource(sourceResourceId);
        String publicKey = WebPreviewTokenUtils.createToken();
        packageMapper.insertQueued(source.getId(), publicKey);
        return toResponse(packageMapper.selectBySourceResourceId(source.getId()));
    }

    @Override
    public FileWebPackageResponseVo status(Long sourceResourceId) {
        requireZipResource(sourceResourceId);
        FileWebPackageEntity entity = packageMapper
                .selectBySourceResourceId(sourceResourceId);
        if (entity == null) {
            throw new GuiguException("网页包尚未创建");
        }
        return toResponse(entity);
    }

    @Override
    public void dispatchPendingPackages() {
        List<FileWebPackageEntity> candidates = packageMapper
                .selectDispatchCandidates(properties.getDispatchBatchSize());
        for (FileWebPackageEntity candidate : candidates) {
            String leaseToken = UUID.randomUUID().toString();
            if (packageMapper.tryAcquireLease(
                    candidate.getId(),
                    workerId,
                    leaseToken,
                    properties.getLeaseDuration().toSeconds()) != 1) {
                continue;
            }
            process(candidate, leaseToken);
        }
    }

    private void process(FileWebPackageEntity candidate, String leaseToken) {
        String activePrefix = null;
        try {
            FileResourceEntity source = requireZipResource(
                    candidate.getSourceResourceId());
            HtmlWebPackageExtractor.ExtractedPackage extracted;
            try (InputStream input = fileStorage.open(
                    source.getBucketName(), source.getObjectKey())) {
                extracted = extractor.extract(candidate.getId(), input);
                activePrefix = extracted.objectPrefix();
            }
            publisher.publish(candidate.getId(), workerId, leaseToken, extracted);
        } catch (RuntimeException exception) {
            if (activePrefix != null) {
                fileStorage.deletePrefix(
                        storageProperties.getBucket(), activePrefix);
            }
            packageMapper.markFailed(
                    candidate.getId(),
                    workerId,
                    leaseToken,
                    "WEB_PACKAGE_PROCESS_FAILED",
                    abbreviate(exception),
                    1,
                    retryDelaySeconds(candidate.getRetryCount()));
        }
    }

    private FileResourceEntity requireZipResource(Long resourceId) {
        if (resourceId == null || resourceId <= 0) {
            throw new GuiguException("文件资源ID错误");
        }
        FileResourceEntity resource = resourceMapper.selectById(resourceId);
        if (resource == null
                || resource.getOriginalName() == null
                || !resource.getOriginalName().toLowerCase(Locale.ROOT)
                .endsWith(".zip")) {
            throw new GuiguException("只有ZIP文件可以解析为HTML资源包");
        }
        return resource;
    }

    private FileWebPackageResponseVo toResponse(FileWebPackageEntity entity) {
        FileWebPackageResponseVo response = new FileWebPackageResponseVo();
        response.setPackageId(entity.getId());
        response.setPackagePublicKey(entity.getPackagePublicKey());
        response.setSourceResourceId(entity.getSourceResourceId());
        response.setStatus(FileWebPackageStatus.valueOf(entity.getPackageStatus()));
        response.setRootPrefix(entity.getRootPrefix());
        response.setEntryPath(entity.getEntryPath());
        response.setFileCount(entity.getFileCount());
        response.setExpandedSize(entity.getExpandedSize());
        response.setErrorMessage(entity.getLastError());
        if (FileWebPackageStatus.READY.name().equals(entity.getPackageStatus())) {
            response.setHtmlEntries(entryMapper.selectHtmlEntries(entity.getId()));
        }
        return response;
    }

    private long retryDelaySeconds(Integer retryCount) {
        int retry = retryCount == null ? 0 : retryCount;
        return switch (Math.min(retry + 1, 4)) {
            case 1 -> 30L;
            case 2 -> 120L;
            case 3 -> 600L;
            default -> 3600L;
        };
    }

    private String abbreviate(RuntimeException exception) {
        String message = exception.getMessage();
        if (message == null || message.isBlank()) {
            return "网页包解析失败";
        }
        return message.length() <= 900
                ? message
                : message.substring(0, 900);
    }
}
```

上述代码是核心结构，合并时必须补齐现有工程的 import、`FileResourceMapper` package 和日志实现。`publisher.publish()` 必须是独立 Bean，不能在同一个类中自调用带 `@Transactional` 的方法。

发布 Bean：

```java
@Service
public class FileWebPackagePublisher {
    private final FileWebPackageMapper packageMapper;
    private final FileWebPackageEntryMapper entryMapper;

    public FileWebPackagePublisher(
            FileWebPackageMapper packageMapper,
            FileWebPackageEntryMapper entryMapper) {
        this.packageMapper = packageMapper;
        this.entryMapper = entryMapper;
    }

    @Transactional(rollbackFor = Exception.class)
    public void publish(
            Long packageId,
            String leaseOwner,
            String leaseToken,
            HtmlWebPackageExtractor.ExtractedPackage extracted) {
        entryMapper.deleteByPackageId(packageId);
        for (FileWebPackageEntryEntity entry : extracted.entries()) {
            entryMapper.insert(entry);
        }
        int affected = packageMapper.markReady(
                packageId,
                leaseOwner,
                leaseToken,
                extracted.rootPrefix(),
                extracted.entryPath(),
                extracted.objectPrefix(),
                extracted.entries().size(),
                extracted.htmlEntries().size(),
                extracted.expandedSize());
        if (affected != 1) {
            throw new GuiguException("网页包发布状态已变化");
        }
    }
}
```

调度器：

```java
@Component
public class FileWebPackageDispatcher {
    private final FileWebPackageService service;

    public FileWebPackageDispatcher(FileWebPackageService service) {
        this.service = service;
    }

    @Scheduled(fixedDelayString =
            "${file.web-preview.dispatch-fixed-delay-ms:2000}")
    public void dispatch() {
        service.dispatchPendingPackages();
    }
}
```

不要只使用内存 `@Async`。数据库中的 `QUEUED`、`PROCESSING` 和租约过期任务必须能在服务重启后继续处理。

---

## 11. 网页预览 Session、静态资源和 Range

### 11.1 Session Mapper

文件：

```text
plt-file-server/src/main/java/com/pimc/spzx/file/server/mapper/FileWebPreviewSessionMapper.java
```

```java
@Mapper
public interface FileWebPreviewSessionMapper {
    int insert(FileWebPreviewSessionEntity entity);

    FileWebPreviewSessionEntity selectActiveByTokenHash(
            @Param("tokenHash") String tokenHash);

    int revokeExpired();
}
```

XML：

```xml
<select id="selectActiveByTokenHash"
        resultType="com.pimc.spzx.file.server.model.entity.FileWebPreviewSessionEntity">
    SELECT *
    FROM file_web_preview_session
    WHERE token_hash = #{tokenHash}
      AND revoked_time IS NULL
      AND expires_at > CURRENT_TIMESTAMP
    LIMIT 1
</select>

<update id="revokeExpired">
    UPDATE file_web_preview_session
    SET revoked_time = CURRENT_TIMESTAMP
    WHERE revoked_time IS NULL
      AND expires_at <= CURRENT_TIMESTAMP
</update>
```

### 11.2 创建 Session

File Server 内部服务：

```java
public FileWebPreviewSessionResponseVo createSession(
        Long packageId,
        Long requesterUserId,
        String entryPath) {
    FileWebPackageEntity packageEntity = requireReadyPackage(packageId);
    String selectedPath = entryPath == null || entryPath.isBlank()
            ? packageEntity.getEntryPath()
            : WebPackagePathUtils.normalizeRequestPath(entryPath);

    FileWebPackageEntryEntity entry = entryMapper.selectByPackageAndPath(
            packageId, selectedPath);
    if (entry == null || !Integer.valueOf(1).equals(entry.getHtmlEntry())) {
        throw new GuiguException("网页包入口不存在");
    }

    String rawToken = WebPreviewTokenUtils.createToken();
    FileWebPreviewSessionEntity session = new FileWebPreviewSessionEntity();
    session.setPackageId(packageId);
    session.setRequesterUserId(requesterUserId);
    session.setTokenHash(WebPreviewTokenUtils.hash(rawToken));
    session.setEntryPath(selectedPath);
    session.setExpiresAt(Date.from(Instant.now().plus(properties.getSessionTtl())));
    sessionMapper.insert(session);

    return new FileWebPreviewSessionResponseVo(
            rawToken,
            selectedPath,
            session.getExpiresAt());
}
```

### 11.3 预览资源响应

资源请求流程必须是：

```text
raw token
  -> SHA-256
  -> 查询未撤销且未过期 session
  -> package 必须 READY
  -> 规范化 requestedPath
  -> entry 清单精确匹配
  -> 从 active object 对象读取
```

核心响应代码：

```java
public ResponseEntity<StreamingResponseBody> open(
        String rawToken,
        String requestedPath,
        HttpServletRequest request,
        boolean headOnly) {
    String tokenHash = WebPreviewTokenUtils.hash(rawToken);
    FileWebPreviewSessionEntity session = sessionMapper
            .selectActiveByTokenHash(tokenHash);
    if (session == null || !WebPreviewTokenUtils.equalsHash(
            session.getTokenHash(), tokenHash)) {
        throw new GuiguException("预览会话不存在或已过期");
    }

    FileWebPackageEntity packageEntity = requireReadyPackage(
            session.getPackageId());
    String path = requestedPath == null || requestedPath.isBlank()
            ? session.getEntryPath()
            : WebPackagePathUtils.normalizeRequestPath(requestedPath);
    FileWebPackageEntryEntity entry = entryMapper.selectByPackageAndPath(
            packageEntity.getId(), path);
    if (entry == null) {
        throw new GuiguException("网页包资源不存在");
    }

    ByteRange range = parseSingleRange(
            request.getHeader(HttpHeaders.RANGE),
            entry.getContentLength());
    long offset = range == null ? 0L : range.start();
    long length = range == null
            ? entry.getContentLength()
            : range.length();
    HttpStatus status = range == null
            ? HttpStatus.OK
            : HttpStatus.PARTIAL_CONTENT;

    StreamingResponseBody body = output -> {
        if (headOnly) {
            return;
        }
        try (InputStream input = range == null
                ? fileStorage.open(
                storageProperties.getBucket(), entry.getObjectKey())
                : fileStorage.openRange(
                storageProperties.getBucket(),
                entry.getObjectKey(),
                offset,
                length)) {
            input.transferTo(output);
        }
    };

    ResponseEntity.BodyBuilder builder = ResponseEntity.status(status)
            .contentType(MediaType.parseMediaType(entry.getContentType()))
            .contentLength(length)
            .header(HttpHeaders.ACCEPT_RANGES, "bytes")
            .header("X-Content-Type-Options", "nosniff")
            .header("Referrer-Policy", "no-referrer")
            .header("Content-Security-Policy", csp())
            .cacheControl(CacheControl.maxAge(5, TimeUnit.MINUTES).cachePrivate());

    if (range != null) {
        builder.header(HttpHeaders.CONTENT_RANGE,
                "bytes " + range.start() + "-" + range.end()
                        + "/" + entry.getContentLength());
    }
    return builder.body(body);
}
```

### 11.4 单 Range 解析

```java
private ByteRange parseSingleRange(
        String rangeHeader,
        long totalLength) {
    if (rangeHeader == null || rangeHeader.isBlank()) {
        return null;
    }
    if (!rangeHeader.startsWith("bytes=")
            || rangeHeader.substring(6).contains(",")) {
        throw new UnsatisfiedRangeException(totalLength);
    }

    String value = rangeHeader.substring(6).trim();
    int separator = value.indexOf('-');
    if (separator < 0) {
        throw new UnsatisfiedRangeException(totalLength);
    }

    try {
        String startText = value.substring(0, separator).trim();
        String endText = value.substring(separator + 1).trim();
        long start;
        long end;
        if (startText.isEmpty()) {
            long suffixLength = Long.parseLong(endText);
            if (suffixLength <= 0) {
                throw new NumberFormatException();
            }
            start = Math.max(0L, totalLength - suffixLength);
            end = totalLength - 1L;
        } else {
            start = Long.parseLong(startText);
            end = endText.isEmpty()
                    ? totalLength - 1L
                    : Long.parseLong(endText);
        }
        if (start < 0 || start >= totalLength || end < start) {
            throw new UnsatisfiedRangeException(totalLength);
        }
        return new ByteRange(start, Math.min(end, totalLength - 1L));
    } catch (NumberFormatException exception) {
        throw new UnsatisfiedRangeException(totalLength);
    }
}

private record ByteRange(long start, long end) {
    long length() {
        return end - start + 1L;
    }
}
```

`UnsatisfiedRangeException` 必须由 `FileExceptionHandler` 转换为：

```text
HTTP 416
Content-Range: bytes */{totalLength}
```

否则 MP4/MP3 播放器可能无法正确工作。

### 11.5 File Server Controller

文件：

```text
plt-file-server/src/main/java/com/pimc/spzx/file/server/controller/FileWebPreviewController.java
```

```java
@RestController
@RequestMapping("/web-previews")
public class FileWebPreviewController {
    private final FileWebPreviewService previewService;

    public FileWebPreviewController(FileWebPreviewService previewService) {
        this.previewService = previewService;
    }

    @GetMapping({"/{token}", "/{token}/", "/{token}/**"})
    @AnonymousAccess
    public ResponseEntity<StreamingResponseBody> get(
            @PathVariable String token,
            HttpServletRequest request) {
        return previewService.open(
                token, extractPath(request, token), request, false);
    }

    @RequestMapping(
            value = {"/{token}", "/{token}/", "/{token}/**"},
            method = RequestMethod.HEAD)
    @AnonymousAccess
    public ResponseEntity<StreamingResponseBody> head(
            @PathVariable String token,
            HttpServletRequest request) {
        return previewService.open(
                token, extractPath(request, token), request, true);
    }

    private String extractPath(
            HttpServletRequest request,
            String token) {
        String path = (String) request.getAttribute(
                HandlerMapping.PATH_WITHIN_HANDLER_MAPPING_ATTRIBUTE);
        String prefix = "/web-previews/" + token;
        if (path == null || !path.startsWith(prefix)) {
            return "";
        }
        return path.substring(prefix.length());
    }
}
```

注意：

- `@AnonymousAccess` 只是让 Gateway 不要求 JWT，真正权限来自高熵 session token。
- 资源 Controller 不返回 JSON `Result<T>`，成功响应必须是原始二进制流。
- POST、PUT、DELETE 不允许在 `/web-previews/**` 上匿名放行。

### 11.6 File Server 内部 Controller

```java
@RestController
@RequestMapping("/internal/web-packages")
public class InternalFileWebPackageController {
    private final FileWebPackageService packageService;
    private final FileWebPreviewService previewService;

    public InternalFileWebPackageController(
            FileWebPackageService packageService,
            FileWebPreviewService previewService) {
        this.packageService = packageService;
        this.previewService = previewService;
    }

    @PostMapping("/prepare")
    public FileWebPackageResponseVo prepare(
            @Valid @RequestBody PrepareWebPackageRequestDto request) {
        return packageService.prepare(request.getSourceResourceId());
    }

    @GetMapping("/by-resource/{resourceId}")
    public FileWebPackageResponseVo status(
            @PathVariable Long resourceId) {
        return packageService.status(resourceId);
    }

    @PostMapping("/{packageId}/sessions")
    public FileWebPreviewSessionResponseVo createSession(
            @PathVariable Long packageId,
            @RequestHeader("X-Requester-User-Id") Long requesterUserId,
            @Valid @RequestBody CreateWebPreviewSessionRequestDto request) {
        return previewService.createSession(
                packageId,
                requesterUserId,
                request.getEntryPath());
    }
}
```

如果当前内部 Feign 已通过请求上下文传递用户 ID，则保留现有机制，不重复增加 Header。File Server 不应信任浏览器直接设置的 `X-Requester-User-Id`，该 Header 只能由内部鉴权配置注入或由 Manager 作为可信内部调用传递。

### 11.7 Gateway 规则

在 Gateway 鉴权过滤器中增加严格的 token 路径规则：

```java
private static final Pattern WEB_PREVIEW_PATH = Pattern.compile(
        "^/dms-file-server/web-previews/"
                + "[A-Za-z0-9_-]{43}(?:/.*)?$");

private boolean isAnonymousRead(ServerHttpRequest request) {
    String path = request.getURI().getRawPath();
    HttpMethod method = request.getMethod();
    boolean readable = method == HttpMethod.GET
            || method == HttpMethod.HEAD;
    if (!readable) {
        return false;
    }
    return WEB_PREVIEW_PATH.matcher(path).matches();
}
```

规则：

- 只放行 GET/HEAD；
- token 是 32 字节 Base64URL 无 padding，长度 43；
- `/internal/**` 继续阻断；
- 不把 JWT 放在 URL；
- 不按 packageId/resourceId 匿名访问；
- File Server 仍查询 token hash、过期时间、撤销时间和 entry 清单。

---

## 12. Markdown 图片设计

### 12.1 组件和业务层职责

```text
plt-markdown-editor
  ├── 展示图片按钮
  ├── 选择 File
  ├── 调用可选 uploadImage 回调
  └── 将回调返回的稳定 URL 插入 Markdown

admin-web
  ├── 提供 uploadImage 回调
  ├── 调 file-upload API 上传
  ├── 调 resource-center API 建立附件关系
  └── 返回业务稳定 contentUrl

Manager/File Server
  ├── 校验上传场景和资源版本权限
  ├── 保存 resource_version_asset(MARKDOWN_IMAGE)
  └── 通过业务 URL 提供图片内容
```

core-ui 禁止：

```ts
import { uploadFile } from '@admin-web/apis/file-upload';
```

### 12.2 平台组件类型扩展

文件：

```text
packages/platform/core/ui/src/types/plt-markdown-editor/plt-markdown-editor.d.ts
```

新增类型：

```ts
export interface PltMarkdownEditorImageUploadResult {
  /** 图片在 Markdown 中使用的稳定业务 URL。 */
  url: string;
  /** 插入 Markdown 时使用的默认替代文本。 */
  alt?: string;
}

export type PltMarkdownEditorImageUploader = (
  file: File
) => Promise<PltMarkdownEditorImageUploadResult>;
```

Props 增加：

```ts
/** 图片上传适配器；由业务层注入，平台组件不依赖具体 API。 */
uploadImage?: PltMarkdownEditorImageUploader;
```

工具栏枚举增加：

```ts
/** 插入图片。 */
Image = 'image',
```

工具栏项目不要强行复用普通文本选区 action。图片按钮应触发隐藏 `input[type=file]`，在选择文件后调用 `props.uploadImage`。

### 12.3 组件内部图片按钮逻辑

这是 `plt-markdown-editor.vue` 中的实现骨架：

```ts
const imageInputRef = ref<HTMLInputElement>();
const imageUploading = ref(false);

const triggerImageUpload = () => {
  if (!props.uploadImage || imageUploading.value) {
    return;
  }
  imageInputRef.value?.click();
};

const handleImageSelected = async (event: Event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) {
    return;
  }
  const file = target.files?.[0];
  target.value = '';
  if (!file || !props.uploadImage) {
    return;
  }

  imageUploading.value = true;
  try {
    const result = await props.uploadImage(file);
    const editor = editorRef.value;
    if (!editor || !result.url) {
      return;
    }
    const alt = result.alt || file.name;
    const value = editor.value;
    const position = editor.selectionStart;
    const markdown = `![${alt}](${result.url})`;
    emits('update:modelValue',
        `${value.slice(0, position)}${markdown}${value.slice(position)}`);
    emits('change',
        `${value.slice(0, position)}${markdown}${value.slice(position)}`);
  } finally {
    imageUploading.value = false;
  }
};
```

模板增加隐藏输入：

```vue
<input
  ref="imageInputRef"
  class="plt-markdown-editor__image-input"
  type="file"
  accept="image/png,image/jpeg,image/webp,image/gif"
  @change="handleImageSelected"
/>
```

按钮需要使用平台 i18n 文案，不能写死用户可见文本。若 `uploadImage` 未传入，图片按钮应隐藏或禁用。

### 12.4 admin-web 上传回调

资源版本应先创建草稿，拿到 `resourceId` 和 `versionId`，再允许 Markdown 图片上传。否则图片无法立即建立业务归属。

文件：

```text
packages/platform/admin-web/src/views/release-resources/composables/use-resource-markdown-image-upload.ts
```

```ts
import type { PltMarkdownEditorImageUploader } from '@io-platform/core-ui/src';

import { bindResourceAsset } from '@admin-web/apis/resource-center';
import { uploadResourceFile } from '@admin-web/apis/resource-center';
import { ResourceAssetType } from '@admin-web/apis/resource-center/index.type';

export const useResourceMarkdownImageUpload = (
  resourceId: number,
  versionId: number
) => {
  const uploadImage: PltMarkdownEditorImageUploader = async file => {
    const uploaded = await uploadResourceFile(file, 'MARKDOWN_IMAGE');
    const { data } = await bindResourceAsset(resourceId, versionId, {
      fileResourceId: uploaded.data.resourceId,
      assetType: ResourceAssetType.MarkdownImage,
      sortNo: 0,
    });
    const image = data.assets.find(item =>
      item.fileResourceId === uploaded.data.resourceId);
    if (!image) {
      throw new Error('Markdown图片关联失败');
    }
    return {
      url: image.contentUrl,
      alt: file.name,
    };
  };

  return { uploadImage };
};
```

实际返回 VO 的字段以资源中心 API 最终设计为准。不能让组件自己拼接资源 URL。

### 12.5 Markdown 中保存什么 URL

不保存：

```markdown
![logo](https://minio.example.com/private-bucket/2026/09/uuid.png?X-Amz-Signature=...)
```

预签名 URL 会过期。

推荐保存业务代理 URL：

```markdown
![logo](/public/resource-assets/{assetPublicKey}/content)
```

草稿状态如果不能开放公开 URL，有两个实现选择：

1. 资源中心通过同源受控接口返回带随机 opaque key 的临时预览 URL，发布时服务端将引用替换为公开业务 URL；
2. 先创建草稿资源，给每个附件生成高熵 `assetPublicKey`，由 File Server/Manager 只允许资源所有者读取，发布后同一 URL 转为公开读取。

推荐第 2 种，避免把签名 URL 永久保存。`assetPublicKey` 必须随机生成，不能使用自增 ID。

### 12.6 服务端解析 Markdown 引用

发布或保存描述时：

1. 解析 Markdown 图片链接；
2. 只允许本系统生成的业务图片 URL；
3. 拒绝外部任意 HTML、`javascript:`、事件属性和不受控协议；
4. 将实际引用的 `assetPublicKey` 与 `resource_version_asset` 对比；
5. 删除本次内容中不再引用且没有其他版本引用的 Markdown 资源时，写异步清理任务，不在请求线程直接删除 MinIO。

不能仅依赖前端组件的 Markdown 安全过滤。现有 `plt-markdown-editor` 的预览过滤只保护当前页面，服务端仍要做最终校验。

---

## 13. admin-web 上传 API 和类型

### 13.1 类型文件

文件：

```text
packages/platform/admin-web/src/apis/resource-center/index.type.ts
```

```ts
export enum ResourceAssetType {
  Icon = 'ICON',
  Screenshot = 'SCREENSHOT',
  MarkdownImage = 'MARKDOWN_IMAGE',
  HtmlSourcePackage = 'HTML_SOURCE_PACKAGE',
}

export enum ResourceVersionStatus {
  Draft = 'DRAFT',
  Submitted = 'SUBMITTED',
  Published = 'PUBLISHED',
  Rejected = 'REJECTED',
  Offline = 'OFFLINE',
  Deleted = 'DELETED',
}

export enum FileWebPackageStatus {
  Queued = 'QUEUED',
  Processing = 'PROCESSING',
  Ready = 'READY',
  Failed = 'FAILED',
  Deleting = 'DELETING',
  Deleted = 'DELETED',
}

export interface CreateResourceDraftDto {
  resourceName: string;
  resourceCategory: string;
}

export interface SaveResourceVersionDto {
  supportedPlatforms: string[];
  sellingPrice: number;
  htmlResource: boolean;
  descriptionMarkdown: string;
}

export interface BindResourceAssetDto {
  fileResourceId: number;
  assetType: ResourceAssetType;
  altText?: string;
  sortNo?: number;
}

export interface ResourceAssetVo {
  id: number;
  assetPublicKey: string;
  assetType: ResourceAssetType;
  fileResourceId: number;
  sortNo: number;
  originalName: string;
  contentType: string;
  contentUrl: string;
}

export interface ResourceVersionVo {
  resourceId: number;
  versionId: number;
  versionNo: number;
  status: ResourceVersionStatus;
  resourceName: string;
  resourceCategory: string;
  supportedPlatforms: string[];
  sellingPrice: number;
  htmlResource: boolean;
  descriptionMarkdown: string;
  assets: ResourceAssetVo[];
}

export interface FileWebPackageResponseVo {
  packageId: number;
  packagePublicKey: string;
  sourceResourceId: number;
  status: FileWebPackageStatus;
  rootPrefix: string;
  entryPath: string | null;
  htmlEntries: string[];
  fileCount: number;
  expandedSize: number;
  errorCode: string | null;
  errorMessage: string | null;
}

export interface CreateWebPreviewSessionDto {
  entryPath?: string;
}

export interface FileWebPreviewSessionResponseVo {
  token: string;
  entryPath: string;
  expiresAt: string;
}

export interface ResourceUploadResult {
  resourceId: number;
  originalName: string;
  fileSize: number;
}
```

API 列表响应若在 composable 中保存数组，使用 `shallowRef<T[]>([])`，不要使用 `ref<T[]>([])`。

### 13.2 API 层

文件：

```text
packages/platform/admin-web/src/apis/resource-center/index.ts
```

```ts
import type {
  BindResourceAssetDto,
  CreateResourceDraftDto,
  CreateWebPreviewSessionDto,
  FileWebPackageResponseVo,
  FileWebPreviewSessionResponseVo,
  ResourceUploadResult,
  ResourceVersionVo,
  SaveResourceVersionDto,
} from '@admin-web/apis/resource-center/index.type';

import { uploadTaskStore } from '@admin-web/stores/modules/upload-task';
import { reqGet, reqPost, reqPut } from '@admin-web/utils/request';

const managerServerUrl = envMicrServices.managerServer;

export const createResourceDraft = (
  params: CreateResourceDraftDto
): Vo<ResourceVersionVo> =>
  reqPost(`${managerServerUrl}/resource-center/resources`, params);

export const saveResourceVersion = (
  resourceId: number,
  versionId: number,
  params: SaveResourceVersionDto
): Vo<ResourceVersionVo> =>
  reqPut(
    `${managerServerUrl}/resource-center/resources/${resourceId}/versions/${versionId}`,
    params
  );

export const bindResourceAsset = (
  resourceId: number,
  versionId: number,
  params: BindResourceAssetDto
): Vo<ResourceVersionVo> =>
  reqPost(
    `${managerServerUrl}/resource-center/resources/${resourceId}/versions/${versionId}/assets`,
    params
  );

export const submitResourceVersion = (
  resourceId: number,
  versionId: number
): Vo<ResourceVersionVo> =>
  reqPost(
    `${managerServerUrl}/resource-center/resources/${resourceId}/versions/${versionId}/submit`,
    {}
  );

export const publishResourceVersion = (
  resourceId: number,
  versionId: number
): Vo<ResourceVersionVo> =>
  reqPost(
    `${managerServerUrl}/resource-center/resources/${resourceId}/versions/${versionId}/publish`,
    {}
  );

export const prepareResourceWebPackage = (
  resourceId: number,
  versionId: number
): Vo<FileWebPackageResponseVo> =>
  reqPost(
    `${managerServerUrl}/resource-center/resources/${resourceId}/versions/${versionId}/web-preview/prepare`,
    {}
  );

export const getResourceWebPackageStatus = (
  resourceId: number,
  versionId: number
): Vo<FileWebPackageResponseVo> =>
  reqGet(
    `${managerServerUrl}/resource-center/resources/${resourceId}/versions/${versionId}/web-preview`
  );

export const createResourceWebPreviewSession = (
  resourceId: number,
  versionId: number,
  params: CreateWebPreviewSessionDto
): Vo<FileWebPreviewSessionResponseVo> =>
  reqPost(
    `${managerServerUrl}/resource-center/resources/${resourceId}/versions/${versionId}/web-preview/session`,
    params
  );
```

> 上面代码使用了 `envMicrServices`，实际落地时补齐现有项目中的环境变量 import；视图层不直接调用这些请求函数。

文件上传不能由该 API 文件直接调用底层 `reqPost` 绕过现有上传任务。建议额外封装：

```ts
import type { UploadScene } from '@admin-web/stores/modules/upload-task/index.type';

export const uploadResourceFile = async (
  file: File,
  scene: UploadScene
): Promise<Vo<ResourceUploadResult>> => {
  const uploadTask = uploadTaskStore();
  const result = await uploadTask.startUpload(
    {
      name: file.name,
      uid: 0,
      size: file.size,
      raw: file,
    },
    undefined,
    scene
  );
  return {
    data: {
      resourceId: result.resourceId,
      originalName: result.originalName,
      fileSize: result.fileSize,
    },
  } as Vo<ResourceUploadResult>;
};
```

如果项目的 `Vo<T>` 不是可手动构造的类型，不要复制最后的包装代码；直接让该函数返回 `Promise<ResourceUploadResult>`，由调用方只消费数据。推荐最终签名：

```ts
export const uploadResourceFile = (
  file: File,
  scene: UploadScene
): Promise<ResourceUploadResult> => uploadTaskStore().uploadResourceFile(file, scene);
```

关键原则是：

- 上传任务的场景参数是新增的可选尾参数，不重排现有 `startUpload(file, onComplete?)` 参数；
- 业务视图只使用 `uploadResourceFile`，不关心 file-server URL；
- 不把原始 `File` 写入 Pinia 持久化状态；
- 不把预览 token 写入 Pinia。

### 13.3 上传任务类型和函数签名扩展

文件：

```text
packages/platform/admin-web/src/stores/modules/upload-task/index.type.ts
```

```ts
export enum UploadScene {
  Document = 'DOCUMENT',
  ResourceIcon = 'RESOURCE_ICON',
  ResourceScreenshot = 'RESOURCE_SCREENSHOT',
  MarkdownImage = 'MARKDOWN_IMAGE',
  ResourceHtmlPackage = 'RESOURCE_HTML_PACKAGE',
}
```

保留原有调用兼容性，新增可选第三参数：

```ts
const startUpload = async (
  file: FileItem,
  onComplete?: ChunkUploadCompleteHandler,
  usageScene: UploadScene = UploadScene.Document
): Promise<ChunkUploadResult> => {
  // 现有哈希、队列、重试和完成逻辑保持不变。
  // checkFileUpload 增加 usageScene。
  // uploadFile/uploadFileChunk 增加同一个 usageScene。
};
```

`checkFileUpload` 参数增加：

```ts
usageScene,
```

直接上传和分片上传 FormData 增加：

```ts
formData.append('usageScene', usageScene);
```

分片场景应以服务端创建会话时保存的值为准，服务端可以忽略后续分片重复传入的场景，或校验其必须一致。

---

## 14. 发布资源前端步骤实现

### 14.1 推荐步骤

```text
步骤 0：创建资源草稿，拿到 resourceId/versionId
步骤 1：选择资源分类和适配平台
步骤 2：上传图标和截图，返回 fileResourceId 后绑定
步骤 3：编辑 Markdown 描述，图片通过 uploadImage 回调上传并绑定
步骤 4：如果勾选 HTML 适配，上传 ZIP，绑定 HTML_SOURCE_PACKAGE
步骤 5：prepare 网页包，展示根路径和入口状态
步骤 6：提交/发布
```

不要等最后一步才第一次创建草稿，否则 Markdown 图片无法在编辑过程中建立归属关系。

### 14.2 表单状态类型

文件：

```text
packages/platform/admin-web/src/views/release-resources/components/release-new-resources/release-new-resources.type.ts
```

```ts
import type { ResourceAssetVo } from '@admin-web/apis/resource-center/index.type';

export interface ResourceReleaseFormData {
  resourceId: number | null;
  versionId: number | null;
  resourceName: string;
  resourceCategory: string;
  supportedPlatforms: string[];
  sellingPrice: number;
  htmlResource: boolean;
  descriptionMarkdown: string;
  iconAsset: ResourceAssetVo | null;
  screenshotAssets: ResourceAssetVo[];
  htmlPackageAsset: ResourceAssetVo | null;
}
```

### 14.3 上传图标、截图和 ZIP 的 composable

文件：

```text
packages/platform/admin-web/src/views/release-resources/composables/use-resource-asset-upload.ts
```

```ts
import type {
  BindResourceAssetDto,
  ResourceAssetType,
  ResourceAssetVo,
} from '@admin-web/apis/resource-center/index.type';
import type { ResourceReleaseFormData } from '@admin-web/views/release-resources/components/release-new-resources/release-new-resources.type';

import {
  bindResourceAsset,
  uploadResourceFile,
} from '@admin-web/apis/resource-center';
import { UploadScene } from '@admin-web/stores/modules/upload-task/index.type';
import { shallowRef } from 'vue';

export const useResourceAssetUpload = (
  formData: ResourceReleaseFormData
) => {
  const uploading = shallowRef(false);

  const requireDraft = () => {
    if (formData.resourceId === null || formData.versionId === null) {
      throw new Error('请先创建资源草稿');
    }
    return {
      resourceId: formData.resourceId,
      versionId: formData.versionId,
    };
  };

  const bindFile = async (
    file: File,
    assetType: ResourceAssetType,
    scene: UploadScene,
    sortNo = 0
  ): Promise<ResourceAssetVo> => {
    const draft = requireDraft();
    uploading.value = true;
    try {
      const uploaded = await uploadResourceFile(file, scene);
      const request: BindResourceAssetDto = {
        fileResourceId: uploaded.resourceId,
        assetType,
        sortNo,
      };
      const { data } = await bindResourceAsset(
        draft.resourceId,
        draft.versionId,
        request
      );
      const asset = data.assets.find(item =>
        item.fileResourceId === uploaded.resourceId
        && item.assetType === assetType);
      if (!asset) {
        throw new Error('资源附件关联失败');
      }
      return asset;
    } finally {
      uploading.value = false;
    }
  };

  const uploadIcon = (file: File) =>
    bindFile(file, ResourceAssetType.Icon, UploadScene.ResourceIcon);

  const uploadScreenshot = (file: File, sortNo: number) =>
    bindFile(
      file,
      ResourceAssetType.Screenshot,
      UploadScene.ResourceScreenshot,
      sortNo
    );

  const uploadHtmlPackage = (file: File) =>
    bindFile(
      file,
      ResourceAssetType.HtmlSourcePackage,
      UploadScene.ResourceHtmlPackage
    );

  return {
    uploading,
    uploadIcon,
    uploadScreenshot,
    uploadHtmlPackage,
  };
};
```

上面的 `ResourceAssetType`、`UploadScene` 需要在实际文件中补齐正确 import。若业务接口返回完整版本对象，应在绑定后使用接口返回的 `assets` 更新本地状态，不直接手动修改服务器事实。

### 14.4 HTML 适配的前端校验

```ts
const validateHtmlPackage = (
  htmlResource: boolean,
  file: File | undefined
) => {
  if (!htmlResource) {
    if (file) {
      throw new Error('未勾选HTML适配时不能上传HTML资源包');
    }
    return;
  }
  if (!file || !file.name.toLowerCase().endsWith('.zip')) {
    throw new Error('适配HTML资源时必须选择ZIP压缩包');
  }
};
```

这只是交互校验，后端仍必须按 `RESOURCE_HTML_PACKAGE` 再次校验。

### 14.5 Markdown 编辑器使用

```vue
<plt-markdown-editor
  v-model="formData.descriptionMarkdown"
  :upload-image="uploadImage"
  :height="520"
/>
```

`uploadImage` 在 `setup` 顶层由 composable 创建，不要在按钮回调中调用 composable。所有用户可见文案使用项目 i18n。

### 14.6 提交资源版本

```ts
const saveDraft = async () => {
  const draft = requireDraft();
  await saveResourceVersion(
    draft.resourceId,
    draft.versionId,
    {
      supportedPlatforms: formData.supportedPlatforms,
      sellingPrice: formData.sellingPrice,
      htmlResource: formData.htmlResource,
      descriptionMarkdown: formData.descriptionMarkdown,
    }
  );
};

const submit = async () => {
  await saveDraft();
  const draft = requireDraft();
  await submitResourceVersion(draft.resourceId, draft.versionId);
};
```

如果 HTML 包尚未 READY，`submit` 可以允许进入 `SUBMITTED`，但 `publish` 必须拒绝；也可以在提交时等待 READY。推荐异步 prepare + 发布前强校验，避免大 ZIP 阻塞表单请求。

---

## 15. HTML 资源在线预览前端实现

### 15.1 API 调用顺序

```text
prepareResourceWebPackage(resourceId, versionId)
  -> QUEUED/PROCESSING：每 1500ms 查询 status
  -> READY：创建 session
  -> FAILED：显示 errorCode 和可重试按钮
```

只把 `resourceId` 和 `versionId` 放到 Manager API 的 URL 中；浏览器不能直接向 File Server 发送 `sourceResourceId` 创建 session。

### 15.2 预览 composable

文件：

```text
packages/platform/admin-web/src/views/release-resources/composables/use-resource-web-preview.ts
```

```ts
import type {
  FileWebPackageResponseVo,
  FileWebPackageStatus,
} from '@admin-web/apis/resource-center/index.type';

import {
  createResourceWebPreviewSession,
  getResourceWebPackageStatus,
  prepareResourceWebPackage,
} from '@admin-web/apis/resource-center';
import { envMicrServices, envVariables } from '@admin-web/utils/env-var';
import { onBeforeUnmount, ref, shallowRef } from 'vue';

const POLL_INTERVAL_MS = 1500;
const RENEW_AHEAD_MS = 30_000;

export const useResourceWebPreview = (
  resourceId: number,
  versionId: number
) => {
  const packageInfo = ref<FileWebPackageResponseVo>();
  const htmlEntries = shallowRef<string[]>([]);
  const selectedEntry = ref('');
  const previewUrl = ref('');
  const errorMessage = ref('');
  const loading = ref(false);
  const sessionExpiresAt = ref('');
  let pollTimer: number | undefined;
  let renewTimer: number | undefined;

  const clearTimers = () => {
    if (pollTimer !== undefined) {
      window.clearTimeout(pollTimer);
    }
    if (renewTimer !== undefined) {
      window.clearTimeout(renewTimer);
    }
    pollTimer = undefined;
    renewTimer = undefined;
  };

  const buildPreviewUrl = (token: string, entryPath: string) => {
    const encodedPath = entryPath
      .split('/')
      .map(segment => encodeURIComponent(segment))
      .join('/');
    return `${envVariables.baseUrl}/${envMicrServices.fileServer}`
      + `/web-previews/${encodeURIComponent(token)}/${encodedPath}`;
  };

  const scheduleRenew = () => {
    if (renewTimer !== undefined) {
      window.clearTimeout(renewTimer);
    }
    const expiresAt = new Date(sessionExpiresAt.value).getTime();
    if (!Number.isFinite(expiresAt)) {
      return;
    }
    renewTimer = window.setTimeout(() => {
      void createSession();
    }, Math.max(1000, expiresAt - Date.now() - RENEW_AHEAD_MS));
  };

  const createSession = async () => {
    if (!selectedEntry.value) {
      return;
    }
    try {
      const { data } = await createResourceWebPreviewSession(
        resourceId,
        versionId,
        { entryPath: selectedEntry.value }
      );
      sessionExpiresAt.value = data.expiresAt;
      previewUrl.value = buildPreviewUrl(data.token, data.entryPath);
      scheduleRenew();
    } catch (error) {
      logger.error(error);
      errorMessage.value = '预览会话创建失败';
    }
  };

  const applyPackageInfo = async (data: FileWebPackageResponseVo) => {
    packageInfo.value = data;
    htmlEntries.value = data.htmlEntries || [];
    if (data.status === 'READY' as FileWebPackageStatus) {
      selectedEntry.value = selectedEntry.value
        || data.entryPath
        || htmlEntries.value[0]
        || '';
      await createSession();
      return;
    }
    if (data.status === 'FAILED' as FileWebPackageStatus) {
      errorMessage.value = data.errorMessage || '网页包解析失败';
      return;
    }
    pollTimer = window.setTimeout(() => {
      void pollStatus();
    }, POLL_INTERVAL_MS);
  };

  const pollStatus = async () => {
    try {
      const { data } = await getResourceWebPackageStatus(
        resourceId,
        versionId
      );
      await applyPackageInfo(data);
    } catch (error) {
      logger.error(error);
      errorMessage.value = '网页包状态查询失败';
    }
  };

  const prepare = async () => {
    clearTimers();
    loading.value = true;
    errorMessage.value = '';
    try {
      const { data } = await prepareResourceWebPackage(resourceId, versionId);
      await applyPackageInfo(data);
    } catch (error) {
      logger.error(error);
      errorMessage.value = '网页包准备失败';
    } finally {
      loading.value = false;
    }
  };

  const changeEntry = async (entryPath: string) => {
    selectedEntry.value = entryPath;
    previewUrl.value = '';
    await createSession();
  };

  onBeforeUnmount(clearTimers);

  return {
    packageInfo,
    htmlEntries,
    selectedEntry,
    previewUrl,
    errorMessage,
    loading,
    prepare,
    changeEntry,
  };
};
```

> 上面为了展示状态分支使用了字符串断言示意。正式代码应直接导入 `FileWebPackageStatus.Ready` 等枚举成员，避免不必要的类型断言；项目全局禁止 `any` 和 `as any`。

### 15.3 预览页面

```vue
<template>
  <div class="resource-web-preview plt-container">
    <div class="resource-web-preview__toolbar plt-header">
      <span>{{ t('resourceCenter.webPreview.title') }}</span>
      <plt-select
        v-if="htmlEntries.length > 1"
        :model-value="selectedEntry"
        @change="changeEntry"
      >
        <el-option
          v-for="entry in htmlEntries"
          :key="entry"
          :label="entry"
          :value="entry"
        />
      </plt-select>
    </div>

    <div class="resource-web-preview__main plt-main">
      <div v-if="loading" class="resource-web-preview__state">
        {{ t('resourceCenter.webPreview.preparing') }}
      </div>
      <div v-else-if="errorMessage" class="resource-web-preview__state">
        <span>{{ errorMessage }}</span>
        <plt-action-button-area
          :action-button-list="retryButtonList"
        />
      </div>
      <iframe
        v-else-if="previewUrl"
        :key="previewUrl"
        class="resource-web-preview__iframe"
        :src="previewUrl"
        :title="t('resourceCenter.webPreview.iframeTitle')"
        sandbox="allow-scripts allow-forms allow-modals allow-popups allow-downloads"
        referrerpolicy="no-referrer"
        allow="fullscreen; autoplay"
      />
      <plt-empty v-else />
    </div>
  </div>
</template>
```

第一版默认不加 `allow-same-origin`。如果必须兼容网页包内部同源 iframe、Storage 或 Worker：

1. 先部署与 admin-web 完全不同的 preview origin；
2. 确保 preview 域不共享后台 Cookie、Storage、Service Worker scope；
3. 再考虑增加 `allow-same-origin`。

不要在 admin-web 同源下同时使用 `allow-scripts allow-same-origin` 运行不可信 ZIP 页面。

---

## 16. 稳定图片 URL 和访问控制

### 16.1 公开资源图片

推荐 URL：

```text
GET /public/resource-assets/{assetPublicKey}/content
```

路由根据 `assetPublicKey` 查询：

```text
asset.is_active = 1
resource_version.status = PUBLISHED
resource_item.status = PUBLISHED
```

只有满足条件才匿名返回图片。

### 16.2 草稿图片

草稿图片不能使用公开发布规则。可选实现：

```text
GET /resource-center/draft-assets/{assetPublicKey}/content
Authorization: Bearer <JWT>
```

但 `<img src>` 不会自动带当前请求封装添加的 Authorization Header。工程如果 JWT 只放 Header，则使用以下方式之一：

- 同源 HttpOnly Cookie 认证；
- 返回短时 opaque draft preview URL；
- 由前端生成 Blob URL，仅作为编辑器当前会话预览，保存时将引用替换为业务 URL。

推荐产品流程是先创建资源草稿，服务端为附件创建随机 `assetPublicKey`，并使用专用的 draft opaque URL；发布时统一将 Markdown 图片 URL 转为公开 URL。

### 16.3 原始 ZIP

原始 ZIP 不应匿名读取：

```text
GET /file-resources/{id}/content
```

当前工程该接口存在 `@AnonymousAccess` 的历史实现，资源中心不能直接复用为公开下载入口。资源中心应增加：

```text
GET /resource-center/resources/{resourcePublicKey}/versions/{versionNo}/package/download
```

由 Manager 校验资源状态、购买/权限后，再生成短期下载 URL 或代理读取。

---

## 17. 生命周期、引用和删除

### 17.1 引用判断

物理资源删除前必须同时检查：

```text
file_manage_version.file_resource_id
sys_user.avatar_file_resource_id
resource_version_asset.file_resource_id
file_upload_session（活动上传）
file_web_package.source_resource_id
file_web_preview_session（未过期会话）
```

现有 `FileEntryServiceImpl.deleteFileEntry()` 已经检查普通文件版本和用户头像引用。资源中心接入后，必须把 `resource_version_asset` 的引用加入 File Server 删除保护，或者通过 Manager 提供引用查询内部接口。

### 17.2 草稿取消

用户取消草稿时：

1. 资源版本标记 `DELETED`；
2. 附件关系标记 `is_active = 0`；
3. 写资源附件清理 Outbox；
4. 如果原始文件没有其他业务引用，则调用 File Server 删除物理资源；
5. 如果 HTML package 已 READY，先将其标记 `DELETING`；
6. 由异步任务删除 `active_object_prefix` 下的派生对象；
7. 预览 session 全部撤销或自然过期。

不要在 Manager HTTP 请求中同步删除一个包含数千个对象的前缀。

### 17.3 版本切换

```text
资源版本 1 PUBLISHED
  -> 资源版本 2 PUBLISHED
  -> resource_item.current_version_id = 2
```

版本 1 的处理：

- 默认保留历史版本和源 ZIP；
- 历史版本的公开图片可继续保留，或根据产品规则下线；
- 旧网页包 session 可以自然过期；
- 如果必须立即失效，调用 File Server 撤销指定 package 的 session；
- 不因为 current version 改变就删除旧版本仍引用的资源。

### 17.4 相同内容复用

现有 File Server 按 SHA-256 + 大小复用 `file_resource`。因此：

```text
相同图片上传两次
  -> 可以复用同一个 file_resource
  -> 创建两个业务 asset 关系或复用业务 asset，按产品需求决定
```

HTML 网页包解析按 `source_resource_id` 唯一：

```text
相同物理 ZIP
  -> 同一个 file_web_package
  -> 只解析一次
```

### 17.5 派生对象清理

清理任务至少需要：

```text
file_web_package_cleanup_outbox
  ├── package_id
  ├── object_prefix
  ├── status
  ├── retry_count
  ├── lease_owner
  └── next_retry_time
```

清理顺序：

```text
标记 DELETING
  -> 撤销 session
  -> 删除 entry 清单
  -> 异步删除 active object prefix
  -> 标记 DELETED
```

删除失败必须可重试，不能只打日志后丢失任务。

---

## 18. HTTP 契约示例

### 18.1 创建草稿

```http
POST /api/dms-manager-server/resource-center/resources
Authorization: Bearer <jwt>
Content-Type: application/json

{
  "resourceName": "HTML 游戏模板",
  "resourceCategory": "GAME"
}
```

响应：

```json
{
  "code": 200,
  "success": true,
  "data": {
    "resourceId": 88,
    "versionId": 1,
    "versionNo": 1,
    "status": "DRAFT",
    "resourceName": "HTML 游戏模板",
    "resourceCategory": "GAME",
    "supportedPlatforms": [],
    "sellingPrice": 0,
    "htmlResource": false,
    "descriptionMarkdown": "",
    "assets": []
  }
}
```

### 18.2 上传 HTML 源包

前端先调用现有上传检查，但增加场景：

```json
{
  "originalName": "html-game.zip",
  "contentType": "application/zip",
  "fileSize": 104857600,
  "sha256": "<64位sha256>",
  "transferKey": "<幂等键>",
  "usageScene": "RESOURCE_HTML_PACKAGE"
}
```

上传完成返回：

```json
{
  "resourceId": 456,
  "originalName": "html-game.zip",
  "fileSize": 104857600
}
```

### 18.3 绑定 HTML 源包

```http
POST /api/dms-manager-server/resource-center/resources/88/versions/1/assets
Authorization: Bearer <jwt>
Content-Type: application/json

{
  "fileResourceId": 456,
  "assetType": "HTML_SOURCE_PACKAGE",
  "sortNo": 0
}
```

### 18.4 准备网页包

```http
POST /api/dms-manager-server/resource-center/resources/88/versions/1/web-preview/prepare
Authorization: Bearer <jwt>
Content-Type: application/json

{}
```

初始响应：

```json
{
  "code": 200,
  "success": true,
  "data": {
    "packageId": 300,
    "packagePublicKey": "<43位opaque key>",
    "sourceResourceId": 456,
    "status": "QUEUED",
    "rootPrefix": "",
    "entryPath": null,
    "htmlEntries": [],
    "fileCount": 0,
    "expandedSize": 0,
    "errorCode": null,
    "errorMessage": null
  }
}
```

READY 响应：

```json
{
  "code": 200,
  "success": true,
  "data": {
    "packageId": 300,
    "packagePublicKey": "<43位opaque key>",
    "sourceResourceId": 456,
    "status": "READY",
    "rootPrefix": "my-resource/",
    "entryPath": "index.html",
    "htmlEntries": [
      "index.html",
      "help/index.html"
    ],
    "fileCount": 387,
    "expandedSize": 52428800,
    "errorCode": null,
    "errorMessage": null
  }
}
```

### 18.5 创建预览会话

```http
POST /api/dms-manager-server/resource-center/resources/88/versions/1/web-preview/session
Authorization: Bearer <jwt>
Content-Type: application/json

{
  "entryPath": "index.html"
}
```

响应：

```json
{
  "code": 200,
  "success": true,
  "data": {
    "token": "<43位opaque token>",
    "entryPath": "index.html",
    "expiresAt": "2026-09-04T18:20:00+08:00"
  }
}
```

### 18.6 iframe 和静态资源

```http
GET /api/dms-file-server/web-previews/<token>/index.html
```

```http
GET /api/dms-file-server/web-previews/<token>/assets/app.js
```

```http
GET /api/dms-file-server/web-previews/<token>/audio/theme.mp3
Range: bytes=0-65535
```

音频响应：

```http
HTTP/1.1 206 Partial Content
Content-Type: audio/mpeg
Accept-Ranges: bytes
Content-Range: bytes 0-65535/1048576
Content-Length: 65536
Content-Security-Policy: default-src 'self'; ...
X-Content-Type-Options: nosniff
Referrer-Policy: no-referrer
```

---

## 19. 前端资源发布页面目录建议

```text
packages/platform/admin-web/src/
├── apis/resource-center/
│   ├── index.ts
│   └── index.type.ts
├── views/release-resources/
│   ├── release-resources.vue
│   ├── release-resources.ts
│   └── components/release-new-resources/
│       ├── release-new-resources.vue
│       ├── release-new-resources.ts
│       ├── release-new-resources.type.ts
│       ├── components/
│       │   ├── resource-category-steps.vue
│       │   ├── resource-introduction-steps.vue
│       │   ├── resource-package-steps.vue
│       │   └── resource-submit-steps.vue
│       └── composables/
│           ├── use-resource-asset-upload.ts
│           ├── use-resource-markdown-image-upload.ts
│           └── use-resource-web-package.ts
└── views/resource-web-preview/
    ├── resource-web-preview.vue
    ├── resource-web-preview.ts
    ├── resource-web-preview.type.ts
    └── composables/use-resource-web-preview.ts
```

现有 `release-new-resources.ts` 和 `resource-introduction-steps.vue` 目前是占位流程，后续实现时应拆分 composable，避免单个 Vue script 超过工程约束的 200 行。

---

## 20. 关键文件修改清单（后续实施时）

### 20.1 后端 `D:\xiaxing\dms\project\plt-spzx`

#### `plt-model`

```text
src/main/java/com/pimc/spzx/model/enums/resource/ResourceAssetType.java
src/main/java/com/pimc/spzx/model/enums/resource/ResourceVersionStatus.java
src/main/java/com/pimc/spzx/model/enums/file/FileUploadScene.java
src/main/java/com/pimc/spzx/model/enums/fileServer/FileWebPackageStatus.java
src/main/java/com/pimc/spzx/model/dto/resource/*
src/main/java/com/pimc/spzx/model/dto/fileServer/PrepareWebPackageRequestDto.java
src/main/java/com/pimc/spzx/model/dto/fileServer/CreateWebPreviewSessionRequestDto.java
src/main/java/com/pimc/spzx/model/vo/fileServer/FileWebPackageResponseVo.java
src/main/java/com/pimc/spzx/model/vo/fileServer/FileWebPreviewSessionResponseVo.java
src/main/java/com/pimc/spzx/model/vo/resource/*
```

#### Manager Server

```text
src/main/resources/db/migration/V下一版本__create_resource_center_asset_tables.sql
src/main/java/com/pimc/spzx/manager/server/client/FileResourceInternalClient.java
src/main/java/com/pimc/spzx/manager/server/controller/ResourceCenterController.java
src/main/java/com/pimc/spzx/manager/server/service/ResourceCenterService.java
src/main/java/com/pimc/spzx/manager/server/service/impl/ResourceCenterServiceImpl.java
src/main/java/com/pimc/spzx/manager/server/mapper/resource/*
```

#### File Server

```text
src/main/java/com/pimc/spzx/file/server/config/FileUploadPolicy.java
src/main/java/com/pimc/spzx/file/server/config/FileWebPreviewProperties.java
src/main/java/com/pimc/spzx/file/server/service/web/*
src/main/java/com/pimc/spzx/file/server/mapper/FileWebPackageMapper.java
src/main/java/com/pimc/spzx/file/server/mapper/FileWebPackageEntryMapper.java
src/main/java/com/pimc/spzx/file/server/mapper/FileWebPreviewSessionMapper.java
src/main/java/com/pimc/spzx/file/server/model/entity/FileWebPackageEntity.java
src/main/java/com/pimc/spzx/file/server/model/entity/FileWebPackageEntryEntity.java
src/main/java/com/pimc/spzx/file/server/model/entity/FileWebPreviewSessionEntity.java
src/main/java/com/pimc/spzx/file/server/controller/FileWebPreviewController.java
src/main/java/com/pimc/spzx/file/server/controller/internal/InternalFileWebPackageController.java
src/main/java/com/pimc/spzx/file/server/util/WebPackagePathUtils.java
src/main/java/com/pimc/spzx/file/server/util/WebPreviewMimeUtils.java
src/main/java/com/pimc/spzx/file/server/util/WebPreviewTokenUtils.java
src/main/resources/mapper/file/FileWebPackageMapper.xml
src/main/resources/mapper/file/FileWebPackageEntryMapper.xml
src/main/resources/mapper/file/FileWebPreviewSessionMapper.xml
```

#### Gateway

```text
GatewayAuthenticationFilter.java
或当前工程实际负责匿名路径判断的过滤器
```

不要只修改 Gateway 正则而省略 File Server token 校验。

### 20.2 前端 `D:\xiaxing\cli\io`

```text
packages/platform/admin-web/src/apis/resource-center/index.ts
packages/platform/admin-web/src/apis/resource-center/index.type.ts
packages/platform/admin-web/src/stores/modules/upload-task/index.type.ts
packages/platform/admin-web/src/stores/modules/upload-task/use-chunk-upload.ts
packages/platform/admin-web/src/views/release-resources/components/release-new-resources/*
packages/platform/admin-web/src/views/release-resources/composables/*
packages/platform/admin-web/src/views/resource-web-preview/*
packages/platform/admin-web/src/router/modules/management-module.ts
packages/platform/admin-web/src/views/index.ts
packages/platform/admin-web/src/i18n/langs/zh-CN/index.json
packages/platform/admin-web/src/i18n/langs/en-US/index.json
packages/platform/core/ui/src/components/plt-markdown-editor/*
packages/platform/core/ui/src/types/plt-markdown-editor/plt-markdown-editor.d.ts
```

### 20.3 默认不应修改

除非平台升级授权或实际实现明确需要：

```text
package.json
pnpm-lock.yaml
tsconfig.json
vite.config.*
根 pom.xml
无关模块的配置文件
```

---

## 21. 安全验收清单

### 21.1 上传安全

- [ ] 上传场景由服务端白名单枚举解析；
- [ ] 图标、截图、Markdown 图片和 HTML ZIP 有不同大小限制；
- [ ] 普通上传和分片完成都执行场景校验；
- [ ] `transferKey` 不能跨场景复用；
- [ ] HTML 包必须为 ZIP；
- [ ] 服务端不相信客户端 object key；
- [ ] ZIP 不能覆盖应用本地目录；
- [ ] 临时文件异常时删除；
- [ ] staging 前缀异常时异步清理；
- [ ] 限制文件数、目录数、路径深度、单文件大小、总解压大小、压缩比和处理时间。

### 21.2 ZIP 路径安全

- [ ] 拒绝 `/etc/passwd`；
- [ ] 拒绝 `C:\\Windows\\system.ini`；
- [ ] 拒绝 `../../evil.html`；
- [ ] 拒绝双编码或反斜杠路径绕过；
- [ ] 拒绝 `a.js` 和 `A.js` 冲突；
- [ ] 拒绝同一路径文件/目录冲突；
- [ ] 请求路径必须与 entry 清单精确匹配；
- [ ] 不允许通过 `..` 越出虚拟根。

### 21.3 预览安全

- [ ] token 至少 256 bit；
- [ ] 数据库只保存 token hash；
- [ ] token 过期后返回 401/404；
- [ ] token 可撤销；
- [ ] 只匿名放行 GET/HEAD；
- [ ] POST `/web-previews/**` 不匿名；
- [ ] `/internal/**` 不匿名；
- [ ] iframe 默认不加 `allow-same-origin`；
- [ ] 响应有 CSP、nosniff、Referrer-Policy；
- [ ] HTML、JS、CSS、媒体 MIME 正确；
- [ ] 多 Range 返回 416 或明确不支持；
- [ ] 不把后台 JWT 放到 URL；
- [ ] 预览网页不能访问 admin-web DOM、Cookie、Storage 或 Service Worker。

### 21.4 资源权限

- [ ] 浏览器只提交 `resourceId/versionId`，不提交 objectKey；
- [ ] Manager 校验当前用户和资源版本权限；
- [ ] 绑定的 `fileResourceId` 经过 File Server metadata 校验；
- [ ] HTML package source 必须是当前版本绑定的 ZIP；
- [ ] 只有发布资源才能公开读取图片；
- [ ] 原始 ZIP 下载需要权限或短时下载凭证；
- [ ] 业务附件删除前检查所有版本引用；
- [ ] 业务资源不受普通 FileFolder 删除接口直接影响。

---

## 22. 测试样本和验收

### 22.1 ZIP 正常样本

```text
sample-root/index.html
sample-root/assets/app.js
sample-root/assets/app.css
sample-root/images/logo.png
sample-root/audio/theme.mp3
```

预期：

```text
rootPrefix = sample-root/
entryPath = index.html
请求 /{token}/index.html 可以得到 200
请求 /{token}/assets/app.js 可以得到 200
```

### 22.2 根目录兼容样本

```text
index.html
assets/app.js
```

预期：

```text
rootPrefix = ""
entryPath = index.html
```

### 22.3 多入口样本

```text
index.html
help/index.html
demo.html
```

预期：

```text
htmlEntries = ["index.html", "demo.html", "help/index.html"]
默认入口 = index.html
用户可以选择其他 HTML 入口重新创建 session
```

### 22.4 必须拒绝的样本

```text
../../evil.html
C:\\evil.html
/a/b.html
a.js + A.js
index.html + index.html
assets（目录）与 assets（文件）冲突
超过最大文件数
单文件解压后超过限制
总解压大小超过限制
极高压缩比 ZIP
损坏 ZIP
没有任何 HTML
只有图片没有 HTML
不允许的扩展名 .exe/.class/.sh
```

### 22.5 后端测试

建议新增：

```text
WebPackagePathUtilsTest
WebPreviewMimeUtilsTest
WebPreviewTokenUtilsTest
HtmlWebPackageExtractorTest
FileWebPackageServiceTest
FileWebPreviewServiceTest
FileWebPreviewRangeTest
FileUploadPolicyTest
ResourceCenterServiceTest
ResourceCenterPublishValidationTest
GatewayWebPreviewAnonymousPathTest
```

验证重点：

- 同一 source resource prepare 幂等；
- 多实例租约只有一个成功；
- 服务重启后 QUEUED 可以恢复；
- READY 发布必须在 entry 清单写入成功后发生；
- publish 不能绑定其他用户的 fileResourceId；
- HTML 适配没有 ZIP 时发布失败；
- ZIP 只有根目录 `index.html` 时 rootPrefix 正确；
- `200/HEAD/206/416` 响应头正确；
- token hash 使用恒定时间比较；
- 过期和撤销 token 无法读取；
- 删除资源后派生 prefix 最终会清理。

### 22.6 前端测试

验证：

- 未勾选 HTML 适配时不显示 ZIP 上传控件；
- 勾选 HTML 适配后只允许 ZIP；
- 图标使用 `RESOURCE_ICON`；
- 截图使用 `RESOURCE_SCREENSHOT`；
- Markdown 图片使用 `MARKDOWN_IMAGE`；
- HTML 源包使用 `RESOURCE_HTML_PACKAGE`；
- 上传失败可以显示任务失败信息并重试；
- QUEUED/PROCESSING 会轮询；
- READY 自动创建 session；
- 多入口切换重新创建 session；
- 组件卸载停止轮询和续签计时器；
- token 不进入 Pinia/localStorage/sessionStorage；
- iframe 不使用 `v-html`；
- 前端视图不直接请求 File Server；
- 所有文案经过 i18n；
- API 数组使用 `shallowRef`。

### 22.7 后续实际验证命令

后端实施后，在后端工程执行已有 Maven 测试命令，例如：

```bash
mvn -pl plt-server/plt-file-server -am test
mvn -pl plt-server/plt-manager-server -am test
mvn -pl plt-server/plt-gateway-server -am test
```

前端实施后，在 `D:\xiaxing\cli\io` 只使用 pnpm：

```bash
pnpm eslint packages/platform/admin-web/src/apis/resource-center \
  packages/platform/admin-web/src/views/release-resources \
  packages/platform/admin-web/src/views/resource-web-preview \
  packages/platform/core/ui/src/components/plt-markdown-editor --fix
```

再执行项目现有 admin-web/core-ui 构建和类型检查命令。必须达到 ESLint 0 error；本文档阶段不执行这些修改性命令。

---

## 23. 分阶段实施顺序

### 阶段 A：确认现状和迁移

1. 只读确认 Flyway 最后版本、表结构和实际 Feign 前缀；
2. 备份测试数据库；
3. 建资源主表、版本表、附件表；
4. 建 File Server 网页包、entry、session 表；
5. 给上传会话/资源记录增加场景字段；
6. 用测试 ZIP 验证迁移。

### 阶段 B：File Server 上传和网页包

1. 增加 `FileUploadScene`；
2. 增加 `FileUploadPolicy`；
3. 让普通上传、分片、完成都保存并校验场景；
4. 实现路径/MIME/token 工具；
5. 实现 HtmlWebPackageExtractor；
6. 实现 package mapper/service/publisher/dispatcher；
7. 实现 preview session、GET/HEAD、Range 和清理；
8. 在 File Server 内部测试 MinIO。

### 阶段 C：Manager 资源中心

1. 实现资源草稿和版本；
2. 实现附件绑定和所有权校验；
3. 扩展 `FileResourceInternalClient`；
4. 实现 HTML prepare/status/session 编排；
5. 实现发布前完整性校验；
6. 实现下线、删除和引用保护。

### 阶段 D：Gateway

1. 增加严格 token 路径；
2. 只放行 GET/HEAD；
3. 验证内部接口不可从外部访问；
4. 验证过期 token、恶意 path 和 Range；
5. 最后再部署独立 preview origin。

### 阶段 E：admin-web

1. 扩展上传任务场景参数；
2. 创建资源草稿；
3. 实现图标、截图和 ZIP 上传/绑定；
4. 为 `plt-markdown-editor` 增加平台级 `uploadImage` 适配器；
5. 实现 HTML prepare/status/session 页面；
6. 补齐路由、i18n 和平台组件；
7. 完成真实浏览器端到端测试。

### 阶段 F：生命周期和运维

1. 派生 prefix 清理 Outbox；
2. 源资源删除联动；
3. 历史版本保留策略；
4. 资源引用监控；
5. MinIO 容量和 PUT/GET 监控；
6. 网页包解析耗时、失败率和孤儿对象扫描。

---

## 24. 最终决策摘要

```text
1. 图标、截图、Markdown 图片：
   - 放 MinIO；
   - 记录 file_resource；
   - 用 resource_version_asset 关联；
   - 默认不进 FileFolder。

2. HTML 资源包：
   - 原始 ZIP 是资源版本附件；
   - 不强制创建 FileEntry；
   - File Server 异步解析；
   - 派生文件只进网页包 entry 清单，不进 file_resource。

3. ZIP 根路径：
   - 推荐 ZIP 内有唯一公共根目录 + index.html；
   - 记录 rootPrefix；
   - 对外虚拟根剥离 rootPrefix；
   - 对外入口统一从 index.html 或 HTML 清单选择。

4. 在线预览：
   - 用短时高熵 preview token；
   - 数据库只存 token hash；
   - iframe 加载 /web-previews/{token}/index.html；
   - 相对路径天然可用；
   - 根绝对路径和复杂 SPA 最终升级独立 preview origin。

5. plt-markdown-editor：
   - 平台组件只接收 uploadImage 回调；
   - admin-web 负责上传和业务关联；
   - Markdown 保存稳定业务 URL，不保存预签名 URL。

6. 删除：
   - 先查所有业务引用；
   - 源 ZIP 和派生对象分开清理；
   - 大前缀删除走异步 Outbox；
   - 不在普通请求中同步删除数千个对象。
```

**本文件是后续手动实现依据。当前阶段明确不执行代码、迁移、配置和依赖修改。**
