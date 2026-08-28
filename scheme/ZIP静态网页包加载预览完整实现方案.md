# ZIP 静态网页包加载与预览完整实现方案

> 适用工程
>
> - 前端：`D:\xiaxing\cli\io\packages\platform\admin-web`
> - 后端：`D:\xiaxing\dms\project\plt-spzx`
> - 文档版本：1.0
> - 编写日期：2026-08-28
> - 本文只提供实施代码和操作步骤，当前未修改任何业务源码、数据库、POM、环境变量或 Nacos 配置。

---

## 1. 目标与结论

目标是在现有文件管理中支持以下完整流程：

```text
选择 ZIP
  -> 复用现有 SHA-256 / 秒传 / 分片上传
  -> 创建 file_manage_entry 与 file_manage_version
  -> 用户点击“网页预览”
  -> Manager 校验逻辑文件与查看权限
  -> File Server 创建持久化解析任务
  -> 流式解压 ZIP 并将派生文件写入 MinIO
  -> 用户轮询解析状态
  -> Manager 创建短时 opaque 预览会话
  -> iframe 加载入口 HTML
  -> HTML/CSS/JS/图片/字体/音视频继续按 HTTP 路径加载
```

推荐实现不是“前端下载 ZIP 后用 Blob URL 重写 HTML”，而是将 ZIP 视为一个**静态网页包**：

- 原始 ZIP 仍作为 `file_resource` 保存；
- 解压文件作为派生对象保存在 MinIO，不进入普通文件列表；
- Manager Server 负责业务文件、当前版本和权限；
- File Server 负责 ZIP 解析、派生对象、Range 响应和预览会话；
- Gateway 仅匿名放行带高熵短时 token 的预览资源 GET/HEAD；
- admin-web 只负责触发、轮询和 iframe 展示。

这种方式能够支持类似 `supermario-game.com` 中实际使用的静态站点结构：入口 HTML、CSS、主脚本、动态关卡脚本、字体、音频和嵌套 iframe。

---

## 2. 第一阶段范围

### 2.1 支持

- ZIP 文件上传后手动触发网页预览；
- 默认识别根目录 `index.html`；
- 自动剥离唯一公共顶层目录；
- 多个 HTML 入口列表及手动切换；
- HTML、CSS、JS、MJS、JSON、WASM；
- 图片、SVG、字体、音频、视频；
- HTML/CSS/JS 的相对路径；
- 嵌套 iframe 的相对路径；
- 单 Range 请求和 206 响应；
- 持久化异步解析、失败重试、多实例租约；
- 短时、不可枚举、可撤销的预览会话；
- 原始 ZIP 与解析结果幂等复用。

### 2.2 第一阶段明确不支持

- 加密 ZIP；
- ZIP64 超大包；
- 多段 ZIP；
- 一次请求多个 Range；
- 服务端执行 ZIP 内代码；
- PHP/JSP/Node/Python 等动态后端页面；
- 将 ZIP 中的 HTML 直接插入 admin-web DOM；
- 同一域下允许不可信页面注册 Service Worker；
- 路径式预览下对 `/assets/app.js` 这类站点根绝对路径的自动兼容；
- 路径式预览下 History API SPA 任意路由回退。

### 2.3 路径式第一版与独立域升级

第一版可使用：

```text
/api/dms-file-server/web-previews/{token}/index.html
/api/dms-file-server/web-previews/{token}/assets/app.js
```

它能自然支持 `./assets/app.js`、`../images/a.png` 等相对路径。但 ZIP 页面中的：

```html
<script src="/assets/app.js"></script>
```

会请求 admin-web 域根路径，无法自动保留 token 前缀。

生产最终形态建议为独立预览域，最好每个会话一个子域：

```text
https://p-{token}.preview.example.com/index.html
https://p-{token}.preview.example.com/assets/app.js
```

独立域同时解决根路径、同源动态请求和管理后台隔离问题。本文代码先给出可落地的路径式实现，并在第 18 章说明独立域升级方式。

---

## 3. 已核实的现有代码链路

## 3.1 admin-web 上传与文件绑定

现有前端已经具备：

- 上传检查：`packages/platform/admin-web/src/apis/file-upload/index.ts`
- 小文件直传；
- 分片上传、进度、完成、取消；
- SHA-256 与秒传：`stores/modules/upload-task/use-chunk-upload.ts`
- 逻辑文件绑定：`apis/file-management/index.ts` 中的 `addFileEntry`
- 文件列表：`views/file-management/components/file-table`

现有真实链路：

```text
uploadTask.startUpload(file, addDocFileEntry)
  -> checkFileUpload
  -> uploadFile / uploadFileChunk
  -> completeFileUpload
  -> ChunkUploadResult.resourceId
  -> addFileEntry({ folderId, fileResourceId, fileName, fileType })
```

本方案不重写上传链路。

## 3.2 Manager Server

现有 Manager 已经维护：

```text
file_manage_entry
  -> current_version_id
  -> file_manage_version.file_resource_id
  -> file_resource
```

可复用代码：

- `FileEntryController`
- `FileEntryServiceImpl`
- `FileEntryMapper.selectFileEntryViewColumnsById`
- `FileResourceInternalClient`
- `@PermissionCheck(menu = "file-management", permission = "view")`

前端触发预览时只传 `fileEntryId`。Manager 从当前版本取得 `fileResourceId`，禁止前端自行指定物理资源 ID。

## 3.3 File Server 与 MinIO

现有 File Server 已经具备：

- `InternalFileResourceService.openContent(Long id)`；
- `FileStorage.open(bucketName, objectKey)`；
- `MinioFileStorage`；
- `FileUploadCleanupTask` 与 `FileDeleteTaskDispatcher` 的定时持久化任务模式；
- 原始文件元数据、SHA-256、大小和 Content-Type。

新增网页包功能应继续放在 File Server。

## 3.4 Gateway 与 iframe 认证约束

现有 admin-web 请求封装通过 `Authorization` 请求头发送 JWT，但普通 iframe 导航不能使用该封装追加请求头。

现有 Gateway 将普通文件内容 GET 匹配为匿名地址。网页预览不能直接使用可枚举的 `resourceId` 匿名访问，而应使用：

```text
随机原始 token -> 数据库只保存 SHA-256(token) -> 短时过期 -> 可撤销
```

---

## 4. 总体架构

```text
┌──────────────────────────────────────────┐
│ admin-web                                │
│ 文件列表 -> prepare/status/session -> iframe │
└────────────────┬─────────────────────────┘
                 │ Bearer JWT
                 ▼
┌──────────────────────────────────────────┐
│ Gateway                                  │
│ - Manager API 走认证                     │
│ - 预览资源 token 路径只允许 GET/HEAD      │
└──────────────┬───────────────────────────┘
               │
       ┌───────▼────────┐  internal secret  ┌──────────────────────┐
       │ Manager Server │───────────────────►│ File Server          │
       │ Entry/Version  │                    │ ZIP/Session/Range    │
       │ 业务权限       │                    │                      │
       └────────────────┘                    └──────────┬───────────┘
                                                       │
                                                       ▼
                                             ┌──────────────────────┐
                                             │ MinIO                │
                                             │ 原始 ZIP + 派生文件   │
                                             └──────────────────────┘
```

### 4.1 数据关系

```text
file_manage_entry
  1 -> current file_manage_version
  1 -> file_resource (原始 ZIP)
  1 -> file_web_package (按 source_resource_id 唯一)
  1 -> N file_web_package_entry
  1 -> N file_web_preview_session
```

### 4.2 MinIO 对象键

原始 ZIP 保持现状：

```text
2026/08/28/{uuid}.zip
```

派生对象使用：

```text
web-packages/{packageId}/staging/{attemptId}/{normalizedPath}
```

成功后数据库将 `object_prefix` 指向本次 staging 前缀。对象存储没有目录原子重命名，因此“发布”的原子性由数据库状态完成：

```text
PROCESSING 时不可读
所有 entry 与对象写完
  -> 同一事务写 entry 清单并将 package 改 READY
  -> READY 后可读
```

失败的 staging 前缀由清理任务删除。

---

## 5. 状态机与时序

## 5.1 网页包状态

```text
QUEUED
  -> PROCESSING
      -> READY
      -> FAILED
FAILED
  -> QUEUED（显式重试或到达可重试时间）
READY
  -> DELETING（源文件永久删除或版本清理）
```

## 5.2 前端状态

```text
prepare
  -> QUEUED / PROCESSING：每 1500 ms 轮询
  -> READY：创建 session
  -> FAILED：展示 errorMessage，可重试
session
  -> iframe URL
  -> 会话过期或 401/404：重新创建 session 并刷新 iframe
```

## 5.3 完整时序

```text
User     admin-web        Manager          File Server        MySQL/MinIO
 |          |                |                  |                  |
 | click    |                |                  |                  |
 |--------->| POST prepare   |                  |                  |
 |          |--------------->| validate Entry  |                  |
 |          |                | POST internal   |                  |
 |          |                |---------------->| upsert QUEUED    |
 |          |                |<----------------|                  |
 |          |<---------------| status          |                  |
 |          | GET status     |                  |                  |
 |          |--------------->|----------------->| query package    |
 |          |<---------------|<-----------------|                  |
 |          |                |                  | scheduler lease  |
 |          |                |                  |----------------->|
 |          |                |                  | open ZIP         |
 |          |                |                  |----------------->|
 |          |                |                  | validate/extract |
 |          |                |                  |----------------->|
 |          |                |                  | mark READY       |
 |          |                |                  |----------------->|
 |          | POST session   |                  |                  |
 |          |--------------->| validate Entry  |                  |
 |          |                |----------------->| create token     |
 |          |<---------------|<-----------------|                  |
 | iframe GET /web-previews/{token}/index.html                     |
 |          |----------------------------------->| resolve + stream |
```

---

## 6. 数据库迁移

> 真实落地文件建议：
>
> `plt-server/plt-manager-server/src/main/resources/db/migration/V7__create_file_web_preview_tables.sql`
>
> 当前 Flyway 只在 Manager Server POM 中声明，但数据库由 Manager/File 共用，延续现有 V4 的做法即可。实际写盘数据库迁移前必须先备份并由你确认。

```sql
CREATE TABLE file_web_package
(
    id                    BIGINT        NOT NULL AUTO_INCREMENT COMMENT '网页包ID',
    source_resource_id    BIGINT        NOT NULL COMMENT '原始ZIP file_resource.id',
    package_status        VARCHAR(24)   NOT NULL DEFAULT 'QUEUED'
        COMMENT 'QUEUED/PROCESSING/READY/FAILED/DELETING',
    root_prefix           VARCHAR(512)           DEFAULT '' COMMENT '被剥离的ZIP公共顶层目录',
    entry_path            VARCHAR(512)           DEFAULT NULL COMMENT '默认HTML入口，规范化相对路径',
    object_prefix         VARCHAR(512)           DEFAULT NULL COMMENT '本次成功解析的MinIO对象前缀',
    file_count            INT           NOT NULL DEFAULT 0 COMMENT '解压文件数',
    html_entry_count      INT           NOT NULL DEFAULT 0 COMMENT 'HTML入口数量',
    expanded_size         BIGINT        NOT NULL DEFAULT 0 COMMENT '解压后总字节数',
    retry_count           INT           NOT NULL DEFAULT 0 COMMENT '解析重试次数',
    next_retry_time       DATETIME               DEFAULT NULL COMMENT '下次允许重试时间',
    last_error            VARCHAR(1000)           DEFAULT NULL COMMENT '脱敏错误',
    lease_owner           VARCHAR(128)            DEFAULT NULL COMMENT '解析任务租约持有者',
    lease_until           DATETIME                DEFAULT NULL COMMENT '解析租约到期时间',
    processing_started_at DATETIME                DEFAULT NULL COMMENT '开始解析时间',
    ready_time            DATETIME                DEFAULT NULL COMMENT '完成时间',
    version               INT           NOT NULL DEFAULT 0 COMMENT 'CAS版本',
    create_time           DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    update_time           DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_file_web_package_source (source_resource_id),
    KEY idx_file_web_package_dispatch
        (package_status, next_retry_time, lease_until, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='ZIP静态网页包';

CREATE TABLE file_web_package_entry
(
    id              BIGINT        NOT NULL AUTO_INCREMENT COMMENT '网页包文件ID',
    package_id      BIGINT        NOT NULL COMMENT 'file_web_package.id',
    normalized_path VARCHAR(512)   NOT NULL COMMENT '对外规范化相对路径',
    object_key      VARCHAR(1024)  NOT NULL COMMENT 'MinIO对象键',
    content_type    VARCHAR(150)   NOT NULL COMMENT '服务端推断MIME',
    content_length  BIGINT        NOT NULL COMMENT '文件长度',
    etag            VARCHAR(256)            DEFAULT NULL COMMENT '对象ETag',
    html_entry      TINYINT       NOT NULL DEFAULT 0 COMMENT '是否为HTML入口候选',
    create_time     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_file_web_package_entry_path (package_id, normalized_path),
    KEY idx_file_web_package_entry_html (package_id, html_entry, normalized_path),
    CONSTRAINT fk_file_web_package_entry_package
        FOREIGN KEY (package_id) REFERENCES file_web_package (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='网页包派生文件清单';

CREATE TABLE file_web_preview_session
(
    id               BIGINT       NOT NULL AUTO_INCREMENT COMMENT '预览会话ID',
    package_id       BIGINT       NOT NULL COMMENT '网页包ID',
    requester_user_id BIGINT      NOT NULL COMMENT '申请用户ID',
    token_hash       CHAR(64)     NOT NULL COMMENT '原始opaque token的SHA-256',
    entry_path       VARCHAR(512) NOT NULL COMMENT '本会话入口路径',
    expires_at       DATETIME     NOT NULL COMMENT '过期时间',
    revoked_time     DATETIME              DEFAULT NULL COMMENT '撤销时间',
    create_time      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_file_web_preview_token_hash (token_hash),
    KEY idx_file_web_preview_expiry (expires_at, revoked_time, id),
    KEY idx_file_web_preview_package (package_id, expires_at),
    CONSTRAINT fk_file_web_preview_session_package
        FOREIGN KEY (package_id) REFERENCES file_web_package (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='短时网页预览会话';
```

### 6.1 为什么不让每个解压文件都进入 `file_resource`

一份网页 ZIP 可能含数千个 JS、图片、字体和声音。若全部进入 `file_resource`：

- 普通文件资源表急剧膨胀；
- 删除与版本引用难以管理；
- 内部派生文件可能被错误显示为用户文件；
- 一个 ZIP 需要创建数千条业务资源关系。

因此派生文件只进入 `file_web_package_entry`，生命周期随 package 统一管理。

---

## 7. File Server 完整文件结构

建议新增：

```text
plt-file-server/src/main/java/com/pimc/spzx/file/server/
├── config/
│   └── FileWebPreviewProperties.java
├── controller/
│   ├── FileWebPreviewController.java
│   └── internal/InternalFileWebPackageController.java
├── mapper/
│   ├── FileWebPackageMapper.java
│   ├── FileWebPackageEntryMapper.java
│   └── FileWebPreviewSessionMapper.java
├── model/
│   ├── dto/
│   │   ├── InternalPrepareWebPackageRequestDto.java
│   │   └── InternalCreateWebPreviewSessionRequestDto.java
│   ├── entity/
│   │   ├── FileWebPackageEntity.java
│   │   ├── FileWebPackageEntryEntity.java
│   │   └── FileWebPreviewSessionEntity.java
│   ├── enums/
│   │   └── FileWebPackageStatus.java
│   └── vo/
│       ├── FileWebPackageResponseVo.java
│       └── FileWebPreviewSessionResponseVo.java
├── service/
│   ├── FileWebPackageService.java
│   ├── FileWebPreviewService.java
│   └── impl/
│       ├── FileWebPackageServiceImpl.java
│       ├── FileWebPreviewServiceImpl.java
│       └── ZipWebPackageExtractor.java
├── task/
│   ├── FileWebPackageDispatcher.java
│   └── FileWebPreviewCleanupTask.java
└── util/
    ├── WebPackagePathUtils.java
    ├── WebPreviewMimeUtils.java
    └── WebPreviewTokenUtils.java

plt-file-server/src/main/resources/mapper/file/
├── FileWebPackageMapper.xml
├── FileWebPackageEntryMapper.xml
└── FileWebPreviewSessionMapper.xml
```

---

## 8. File Server 类型与配置代码

> 下面的 Java 代码按当前工程的 Spring Boot 3 / Java 21 语法书写。代码块用于后续逐文件落地，不能直接把多个同名 DTO/VO 同时保留在 File Server 和 `plt-model`；第 15 章说明跨服务公共类型的最终归属。

## 8.1 状态枚举

文件：`model/enums/FileWebPackageStatus.java`

```java
package com.pimc.spzx.file.server.model.enums;

public enum FileWebPackageStatus {
    QUEUED,
    PROCESSING,
    READY,
    FAILED,
    DELETING
}
```

## 8.2 配置

文件：`config/FileWebPreviewProperties.java`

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
    private long maxExpandedSize = 500L * 1024 * 1024;
    private long maxEntrySize = 100L * 1024 * 1024;
    private int maxDepth = 20;
    private int maxPathLength = 512;
    private int maxCompressionRatio = 100;
    private int dispatchBatchSize = 10;
    private int maxRetryCount = 3;
    private Duration leaseDuration = Duration.ofMinutes(10);
    private Duration sessionTtl = Duration.ofMinutes(20);
    private Duration failedStagingRetention = Duration.ofHours(24);
    private Set<String> allowedExtensions = Set.of(
            "html", "htm", "css", "js", "mjs", "json", "map", "wasm",
            "png", "jpg", "jpeg", "gif", "webp", "avif", "svg", "ico",
            "woff", "woff2", "ttf", "otf", "eot",
            "mp3", "ogg", "wav", "aac", "flac", "mp4", "webm",
            "txt", "xml", "csv"
    );
}
```

Nacos 的 `file-server.yaml` 后续新增：

```yaml
file:
  web-preview:
    max-files: 5000
    max-expanded-size: 524288000
    max-entry-size: 104857600
    max-depth: 20
    max-path-length: 512
    max-compression-ratio: 100
    dispatch-batch-size: 10
    max-retry-count: 3
    lease-duration: 10m
    session-ttl: 20m
    failed-staging-retention: 24h
```

## 8.3 Entity

文件：`model/entity/FileWebPackageEntity.java`

```java
package com.pimc.spzx.file.server.model.entity;

import lombok.Data;

import java.util.Date;

@Data
public class FileWebPackageEntity {
    private Long id;
    private Long sourceResourceId;
    private String packageStatus;
    private String rootPrefix;
    private String entryPath;
    private String objectPrefix;
    private Integer fileCount;
    private Integer htmlEntryCount;
    private Long expandedSize;
    private Integer retryCount;
    private Date nextRetryTime;
    private String lastError;
    private String leaseOwner;
    private Date leaseUntil;
    private Date processingStartedAt;
    private Date readyTime;
    private Integer version;
    private Date createTime;
    private Date updateTime;
}
```

文件：`model/entity/FileWebPackageEntryEntity.java`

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

文件：`model/entity/FileWebPreviewSessionEntity.java`

```java
package com.pimc.spzx.file.server.model.entity;

import lombok.Data;

import java.util.Date;

@Data
public class FileWebPreviewSessionEntity {
    private Long id;
    private Long packageId;
    private Long requesterUserId;
    private String tokenHash;
    private String entryPath;
    private Date expiresAt;
    private Date revokedTime;
    private Date createTime;
}
```

## 8.4 DTO 与 VO

文件：`model/dto/InternalPrepareWebPackageRequestDto.java`

```java
package com.pimc.spzx.file.server.model.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Data;

@Data
public class InternalPrepareWebPackageRequestDto {
    @NotNull
    @Positive
    private Long sourceResourceId;
}
```

文件：`model/dto/InternalCreateWebPreviewSessionRequestDto.java`

```java
package com.pimc.spzx.file.server.model.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class InternalCreateWebPreviewSessionRequestDto {
    @NotNull
    @Positive
    private Long requesterUserId;

    @NotBlank
    @Size(max = 512)
    private String entryPath;
}
```

文件：`model/vo/FileWebPackageResponseVo.java`

```java
package com.pimc.spzx.file.server.model.vo;

import lombok.Data;

import java.util.ArrayList;
import java.util.List;

@Data
public class FileWebPackageResponseVo {
    private Long packageId;
    private Long sourceResourceId;
    private String status;
    private String entryPath;
    private List<String> htmlEntries = new ArrayList<>();
    private Integer fileCount;
    private Long expandedSize;
    private String errorMessage;
}
```

文件：`model/vo/FileWebPreviewSessionResponseVo.java`

```java
package com.pimc.spzx.file.server.model.vo;

import lombok.AllArgsConstructor;
import lombok.Data;

import java.util.Date;

@Data
@AllArgsConstructor
public class FileWebPreviewSessionResponseVo {
    private String token;
    private String entryPath;
    private Date expiresAt;
}
```

---

## 9. 路径、MIME 与 token 安全工具

## 9.1 ZIP 路径规范化

文件：`util/WebPackagePathUtils.java`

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
        if (slashPath.startsWith("/") || slashPath.matches("^[A-Za-z]:/.*")) {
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
            throw new GuiguException("ZIP文件路径层级超限");
        }

        String normalized = String.join("/", segments);
        if (normalized.length() > maxPathLength
                || Path.of(normalized).isAbsolute()) {
            throw new GuiguException("ZIP文件路径长度超限");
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
            throw new GuiguException("ZIP文件路径不能为空");
        }
        return stripped;
    }

    public static String normalizeRequestPath(String requestPath) {
        String decoded = requestPath == null ? "" : requestPath;
        while (decoded.startsWith("/")) {
            decoded = decoded.substring(1);
        }
        return normalizeZipEntryPath(decoded, 512, 20);
    }
}
```

说明：Servlet 容器会解析一次 URL。Controller 必须读取已解析路径，禁止自行反复 URL decode，否则可能引入双重编码绕过。

## 9.2 MIME 映射

文件：`util/WebPreviewMimeUtils.java`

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
            Map.entry("svg", "image/svg+xml"),
            Map.entry("ico", "image/x-icon"),
            Map.entry("woff", "font/woff"),
            Map.entry("woff2", "font/woff2"),
            Map.entry("ttf", "font/ttf"),
            Map.entry("otf", "font/otf"),
            Map.entry("eot", "application/vnd.ms-fontobject"),
            Map.entry("mp3", "audio/mpeg"),
            Map.entry("ogg", "audio/ogg"),
            Map.entry("wav", "audio/wav"),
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

## 9.3 opaque token

文件：`util/WebPreviewTokenUtils.java`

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
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private WebPreviewTokenUtils() {
    }

    public static String createRawToken() {
        byte[] bytes = new byte[32];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    public static String hash(String rawToken) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(
                    digest.digest(rawToken.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException exception) {
            throw new GuiguException("预览令牌生成失败");
        }
    }

    public static boolean hashesEqual(String left, String right) {
        return left != null && right != null && MessageDigest.isEqual(
                left.getBytes(StandardCharsets.US_ASCII),
                right.getBytes(StandardCharsets.US_ASCII));
    }
}
```

数据库只保存 `hash(rawToken)`；原始 token 仅创建时返回一次。

---

## 10. FileStorage 与 MinIO 扩展

现有 `FileStorage` 需要增加派生对象和 Range 能力。

文件：`storage/FileStorage.java`，追加：

```java
/** 上传网页包派生文件。 */
StoredObject uploadDerived(
        String objectKey,
        String contentType,
        long contentLength,
        InputStream inputStream);

/** 按字节范围打开对象。 */
InputStream openRange(
        String bucketName,
        String objectKey,
        long offset,
        long length);

/** 删除指定前缀下的所有对象。 */
void deletePrefix(String bucketName, String objectPrefix);

record StoredObject(
        String bucketName,
        String objectKey,
        String contentType,
        long contentLength,
        String etag) {
}
```

文件：`storage/impl/MinioFileStorage.java`，追加实现：

```java
@Override
public StoredObject uploadDerived(
        String objectKey,
        String contentType,
        long contentLength,
        InputStream inputStream) {
    try {
        minioClient.putObject(
                PutObjectArgs.builder()
                        .bucket(properties.getBucket())
                        .object(objectKey)
                        .stream(inputStream, contentLength, properties.getChunkSize())
                        .contentType(contentType)
                        .build()
        );
        StatObjectResponse stat = minioClient.statObject(
                StatObjectArgs.builder()
                        .bucket(properties.getBucket())
                        .object(objectKey)
                        .build()
        );
        return new StoredObject(
                properties.getBucket(), objectKey, contentType,
                stat.size(), stat.etag());
    } catch (Exception exception) {
        throw new GuiguException(ResultCodeEnum.FAIL_FILE_STORAGE);
    }
}

@Override
public InputStream openRange(
        String bucketName,
        String objectKey,
        long offset,
        long length) {
    if (offset < 0 || length <= 0) {
        throw new GuiguException("文件范围参数错误");
    }
    try {
        return minioClient.getObject(
                GetObjectArgs.builder()
                        .bucket(bucketName)
                        .object(objectKey)
                        .offset(offset)
                        .length(length)
                        .build()
        );
    } catch (Exception exception) {
        throw new GuiguException(50022, "文件读取失败");
    }
}

@Override
public void deletePrefix(String bucketName, String objectPrefix) {
    Iterable<Result<Item>> objects = minioClient.listObjects(
            ListObjectsArgs.builder()
                    .bucket(bucketName)
                    .prefix(objectPrefix)
                    .recursive(true)
                    .build()
    );
    try {
        for (Result<Item> result : objects) {
            minioClient.removeObject(
                    RemoveObjectArgs.builder()
                            .bucket(bucketName)
                            .object(result.get().objectName())
                            .build()
            );
        }
    } catch (Exception exception) {
        throw new GuiguException(ResultCodeEnum.FAIL_FILE_STORAGE);
    }
}
```

需要新增 import：

```java
import io.minio.ListObjectsArgs;
import io.minio.Result;
import io.minio.messages.Item;
```

注意：大规模前缀删除的生产实现应改为批量删除并纳入持久化清理任务。上面代码足够完成第一版，但不能在请求线程同步清理几千个对象。

---

## 11. MyBatis Mapper 实现

## 11.1 Package Mapper

文件：`mapper/FileWebPackageMapper.java`

```java
package com.pimc.spzx.file.server.mapper;

import com.pimc.spzx.file.server.model.entity.FileWebPackageEntity;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface FileWebPackageMapper {
    int insertQueued(@Param("sourceResourceId") Long sourceResourceId);

    FileWebPackageEntity selectBySourceResourceId(
            @Param("sourceResourceId") Long sourceResourceId);

    FileWebPackageEntity selectById(@Param("id") Long id);

    List<FileWebPackageEntity> selectDispatchCandidates(
            @Param("limit") int limit);

    int tryAcquireLease(
            @Param("id") Long id,
            @Param("leaseOwner") String leaseOwner,
            @Param("leaseSeconds") long leaseSeconds);

    int markReady(
            @Param("id") Long id,
            @Param("leaseOwner") String leaseOwner,
            @Param("rootPrefix") String rootPrefix,
            @Param("entryPath") String entryPath,
            @Param("objectPrefix") String objectPrefix,
            @Param("fileCount") int fileCount,
            @Param("htmlEntryCount") int htmlEntryCount,
            @Param("expandedSize") long expandedSize);

    int markFailed(
            @Param("id") Long id,
            @Param("leaseOwner") String leaseOwner,
            @Param("lastError") String lastError,
            @Param("nextRetrySeconds") long nextRetrySeconds);
}
```

文件：`resources/mapper/file/FileWebPackageMapper.xml`

```xml
<?xml version="1.0" encoding="UTF-8" ?>
<!DOCTYPE mapper
        PUBLIC "-//mybatis.org//DTD Mapper 3.0//EN"
        "http://mybatis.org/dtd/mybatis-3-mapper.dtd">
<mapper namespace="com.pimc.spzx.file.server.mapper.FileWebPackageMapper">

    <insert id="insertQueued">
        INSERT INTO file_web_package (
            source_resource_id, package_status, next_retry_time
        ) VALUES (
            #{sourceResourceId}, 'QUEUED', CURRENT_TIMESTAMP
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
        WHERE package_status IN ('QUEUED', 'FAILED')
          AND (next_retry_time IS NULL OR next_retry_time &lt;= CURRENT_TIMESTAMP)
          AND (lease_until IS NULL OR lease_until &lt; CURRENT_TIMESTAMP)
        ORDER BY id
        LIMIT #{limit}
    </select>

    <update id="tryAcquireLease">
        UPDATE file_web_package
        SET package_status = 'PROCESSING',
            lease_owner = #{leaseOwner},
            lease_until = TIMESTAMPADD(SECOND, #{leaseSeconds}, CURRENT_TIMESTAMP),
            processing_started_at = CURRENT_TIMESTAMP,
            last_error = NULL,
            version = version + 1,
            update_time = CURRENT_TIMESTAMP
        WHERE id = #{id}
          AND package_status IN ('QUEUED', 'FAILED')
          AND (lease_until IS NULL OR lease_until &lt; CURRENT_TIMESTAMP)
    </update>

    <update id="markReady">
        UPDATE file_web_package
        SET package_status = 'READY',
            root_prefix = #{rootPrefix},
            entry_path = #{entryPath},
            object_prefix = #{objectPrefix},
            file_count = #{fileCount},
            html_entry_count = #{htmlEntryCount},
            expanded_size = #{expandedSize},
            ready_time = CURRENT_TIMESTAMP,
            lease_owner = NULL,
            lease_until = NULL,
            next_retry_time = NULL,
            last_error = NULL,
            version = version + 1,
            update_time = CURRENT_TIMESTAMP
        WHERE id = #{id}
          AND package_status = 'PROCESSING'
          AND lease_owner = #{leaseOwner}
    </update>

    <update id="markFailed">
        UPDATE file_web_package
        SET package_status = 'FAILED',
            retry_count = retry_count + 1,
            next_retry_time = TIMESTAMPADD(
                SECOND, #{nextRetrySeconds}, CURRENT_TIMESTAMP),
            last_error = #{lastError},
            lease_owner = NULL,
            lease_until = NULL,
            version = version + 1,
            update_time = CURRENT_TIMESTAMP
        WHERE id = #{id}
          AND package_status = 'PROCESSING'
          AND lease_owner = #{leaseOwner}
    </update>
</mapper>
```

## 11.2 Entry Mapper

文件：`mapper/FileWebPackageEntryMapper.java`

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

文件：`resources/mapper/file/FileWebPackageEntryMapper.xml`

```xml
<?xml version="1.0" encoding="UTF-8" ?>
<!DOCTYPE mapper
        PUBLIC "-//mybatis.org//DTD Mapper 3.0//EN"
        "http://mybatis.org/dtd/mybatis-3-mapper.dtd">
<mapper namespace="com.pimc.spzx.file.server.mapper.FileWebPackageEntryMapper">
    <insert id="insert"
            parameterType="com.pimc.spzx.file.server.model.entity.FileWebPackageEntryEntity"
            useGeneratedKeys="true" keyProperty="id">
        INSERT INTO file_web_package_entry (
            package_id, normalized_path, object_key,
            content_type, content_length, etag, html_entry
        ) VALUES (
            #{packageId}, #{normalizedPath}, #{objectKey},
            #{contentType}, #{contentLength}, #{etag}, #{htmlEntry}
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

## 11.3 Session Mapper

文件：`mapper/FileWebPreviewSessionMapper.java`

```java
package com.pimc.spzx.file.server.mapper;

import com.pimc.spzx.file.server.model.entity.FileWebPreviewSessionEntity;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

@Mapper
public interface FileWebPreviewSessionMapper {
    int insert(FileWebPreviewSessionEntity entity);

    FileWebPreviewSessionEntity selectActiveByTokenHash(
            @Param("tokenHash") String tokenHash);

    int revokeExpired();
}
```

文件：`resources/mapper/file/FileWebPreviewSessionMapper.xml`

```xml
<?xml version="1.0" encoding="UTF-8" ?>
<!DOCTYPE mapper
        PUBLIC "-//mybatis.org//DTD Mapper 3.0//EN"
        "http://mybatis.org/dtd/mybatis-3-mapper.dtd">
<mapper namespace="com.pimc.spzx.file.server.mapper.FileWebPreviewSessionMapper">
    <insert id="insert"
            parameterType="com.pimc.spzx.file.server.model.entity.FileWebPreviewSessionEntity"
            useGeneratedKeys="true" keyProperty="id">
        INSERT INTO file_web_preview_session (
            package_id, requester_user_id, token_hash,
            entry_path, expires_at
        ) VALUES (
            #{packageId}, #{requesterUserId}, #{tokenHash},
            #{entryPath}, #{expiresAt}
        )
    </insert>

    <select id="selectActiveByTokenHash"
            resultType="com.pimc.spzx.file.server.model.entity.FileWebPreviewSessionEntity">
        SELECT *
        FROM file_web_preview_session
        WHERE token_hash = #{tokenHash}
          AND revoked_time IS NULL
          AND expires_at &gt; CURRENT_TIMESTAMP
        LIMIT 1
    </select>

    <update id="revokeExpired">
        UPDATE file_web_preview_session
        SET revoked_time = CURRENT_TIMESTAMP
        WHERE revoked_time IS NULL
          AND expires_at &lt;= CURRENT_TIMESTAMP
    </update>
</mapper>
```

---

## 12. ZIP 流式解析器

## 12.1 解析结果类型

文件：`service/impl/ZipWebPackageExtractor.java`

下面代码是真实实现骨架。它不将整个 ZIP 放入内存，每一个 entry 先写受限临时文件，再上传 MinIO。

```java
package com.pimc.spzx.file.server.service.impl;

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

@Component
public class ZipWebPackageExtractor {
    private static final int BUFFER_SIZE = 64 * 1024;

    private final FileStorage fileStorage;
    private final FileStorageProperties storageProperties;
    private final FileWebPreviewProperties previewProperties;

    public ZipWebPackageExtractor(
            FileStorage fileStorage,
            FileStorageProperties storageProperties,
            FileWebPreviewProperties previewProperties) {
        this.fileStorage = fileStorage;
        this.storageProperties = storageProperties;
        this.previewProperties = previewProperties;
    }

    public ExtractedPackage extract(
            Long packageId,
            InputStream zipInputStream) {
        String attemptId = UUID.randomUUID().toString().replace("-", "");
        String objectPrefix = "web-packages/" + packageId
                + "/staging/" + attemptId + "/";
        List<PendingEntry> pendingEntries = new ArrayList<>();
        Set<String> normalizedPathKeys = new HashSet<>();
        long expandedSize = 0L;

        try (ZipInputStream zip = new ZipInputStream(
                new BufferedInputStream(zipInputStream))) {
            ZipEntry zipEntry;
            while ((zipEntry = zip.getNextEntry()) != null) {
                if (zipEntry.isDirectory()) {
                    zip.closeEntry();
                    continue;
                }
                if (zipEntry.getMethod() != ZipEntry.STORED
                        && zipEntry.getMethod() != ZipEntry.DEFLATED) {
                    throw new GuiguException("ZIP包含不支持的压缩方式");
                }

                String path = WebPackagePathUtils.normalizeZipEntryPath(
                        zipEntry.getName(),
                        previewProperties.getMaxPathLength(),
                        previewProperties.getMaxDepth());
                String caseInsensitiveKey = path.toLowerCase(Locale.ROOT);
                if (!normalizedPathKeys.add(caseInsensitiveKey)) {
                    throw new GuiguException("ZIP包含重复或大小写冲突路径: " + path);
                }
                if (pendingEntries.size() >= previewProperties.getMaxFiles()) {
                    throw new GuiguException("ZIP文件数量超限");
                }
                validateExtension(path);

                Path temporaryFile = Files.createTempFile(
                        "web-package-" + packageId + "-", ".entry");
                try {
                    long entrySize = copyEntry(zip, temporaryFile);
                    expandedSize = Math.addExact(expandedSize, entrySize);
                    if (expandedSize > previewProperties.getMaxExpandedSize()) {
                        throw new GuiguException("ZIP解压后总大小超限");
                    }
                    validateCompressionRatio(zipEntry, entrySize);
                    pendingEntries.add(new PendingEntry(path, temporaryFile, entrySize));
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

        String rootPrefix = resolveRootPrefix(pendingEntries);
        List<FileWebPackageEntryEntity> storedEntries = new ArrayList<>();
        try {
            for (PendingEntry pending : pendingEntries) {
                String publicPath = WebPackagePathUtils.stripRootPrefix(
                        pending.path(), rootPrefix);
                String objectKey = objectPrefix + publicPath;
                String contentType = WebPreviewMimeUtils.resolve(publicPath);
                try (InputStream input = new BufferedInputStream(
                        Files.newInputStream(pending.temporaryFile()))) {
                    FileStorage.StoredObject stored = fileStorage.uploadDerived(
                            objectKey, contentType, pending.contentLength(), input);
                    FileWebPackageEntryEntity entity = new FileWebPackageEntryEntity();
                    entity.setPackageId(packageId);
                    entity.setNormalizedPath(publicPath);
                    entity.setObjectKey(stored.objectKey());
                    entity.setContentType(contentType);
                    entity.setContentLength(stored.contentLength());
                    entity.setEtag(stored.etag());
                    entity.setHtmlEntry(
                            WebPreviewMimeUtils.isHtml(publicPath) ? 1 : 0);
                    storedEntries.add(entity);
                }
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

        List<String> htmlEntries = storedEntries.stream()
                .filter(entry -> Integer.valueOf(1).equals(entry.getHtmlEntry()))
                .map(FileWebPackageEntryEntity::getNormalizedPath)
                .sorted()
                .toList();
        String entryPath = resolveEntryPath(htmlEntries);
        return new ExtractedPackage(
                objectPrefix, rootPrefix, entryPath,
                expandedSize, storedEntries, htmlEntries);
    }

    private long copyEntry(ZipInputStream zip, Path target) throws IOException {
        long size = 0L;
        byte[] buffer = new byte[BUFFER_SIZE];
        try (OutputStream output = Files.newOutputStream(target)) {
            int read;
            while ((read = zip.read(buffer)) != -1) {
                size += read;
                if (size > previewProperties.getMaxEntrySize()) {
                    throw new GuiguException("ZIP单文件解压大小超限");
                }
                output.write(buffer, 0, read);
            }
        }
        return size;
    }

    private void validateCompressionRatio(ZipEntry entry, long expandedSize) {
        long compressedSize = entry.getCompressedSize();
        if (compressedSize > 0 && expandedSize > compressedSize
                * (long) previewProperties.getMaxCompressionRatio()) {
            throw new GuiguException("ZIP文件压缩比异常");
        }
    }

    private void validateExtension(String path) {
        String extension = WebPreviewMimeUtils.extension(path);
        if (extension.isBlank()
                || !previewProperties.getAllowedExtensions().contains(extension)) {
            throw new GuiguException("ZIP包含不允许的文件类型: " + extension);
        }
    }

    private String resolveRootPrefix(List<PendingEntry> entries) {
        String firstPath = entries.get(0).path();
        int firstSlash = firstPath.indexOf('/');
        if (firstSlash < 0) {
            return "";
        }
        String prefix = firstPath.substring(0, firstSlash + 1);
        boolean allUnderPrefix = entries.stream()
                .allMatch(entry -> entry.path().startsWith(prefix)
                        && entry.path().length() > prefix.length());
        return allUnderPrefix ? prefix : "";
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

    private void deleteTemporaryFiles(List<PendingEntry> entries) {
        for (PendingEntry entry : entries) {
            try {
                Files.deleteIfExists(entry.temporaryFile());
            } catch (IOException ignored) {
                // 临时文件由系统临时目录清理机制兜底。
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

### 12.1 重要修正：不要仅依赖 ZIP header 的大小

`ZipEntry.getSize()` 和 `getCompressedSize()` 可以未知或被伪造。因此代码在真实输出字节上执行：

- 单文件限制；
- 总解压大小限制；
- `Math.addExact` 溢出检测；
- 能读取 compressed size 时再补充压缩比检测。

### 12.2 更严格的生产策略

JDK `ZipInputStream` 不直接提供“是否加密”属性。加密条目通常会读取失败，最终标记为失败。若未来要在解压前明确识别加密标志、ZIP64、中央目录元数据，可单独确认后引入 Apache Commons Compress；当前工程未包含该依赖，因此第一版不修改 POM。

---

## 13. File Server 业务服务与调度器

## 13.1 Service 接口

文件：`service/FileWebPackageService.java`

```java
package com.pimc.spzx.file.server.service;

import com.pimc.spzx.file.server.model.vo.FileWebPackageResponseVo;

public interface FileWebPackageService {
    FileWebPackageResponseVo prepare(Long sourceResourceId);

    FileWebPackageResponseVo statusBySourceResourceId(Long sourceResourceId);

    void dispatchPendingPackages();
}
```

文件：`service/FileWebPreviewService.java`

```java
package com.pimc.spzx.file.server.service;

import com.pimc.spzx.file.server.model.vo.FileWebPreviewSessionResponseVo;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

public interface FileWebPreviewService {
    FileWebPreviewSessionResponseVo createSession(
            Long packageId,
            Long requesterUserId,
            String entryPath);

    ResponseEntity<StreamingResponseBody> open(
            String rawToken,
            String requestedPath,
            HttpServletRequest request,
            boolean headOnly);

    void revokeExpiredSessions();
}
```

## 13.2 Package Service 实现

文件：`service/impl/FileWebPackageServiceImpl.java`

```java
package com.pimc.spzx.file.server.service.impl;

import com.pimc.spzx.common.service.exception.GuiguException;
import com.pimc.spzx.file.server.config.FileStorageProperties;
import com.pimc.spzx.file.server.config.FileWebPreviewProperties;
import com.pimc.spzx.file.server.mapper.FileWebPackageEntryMapper;
import com.pimc.spzx.file.server.mapper.FileWebPackageMapper;
import com.pimc.spzx.file.server.mapper.FileResourceMapper;
import com.pimc.spzx.file.server.model.entity.FileResourceEntity;
import com.pimc.spzx.file.server.model.entity.FileWebPackageEntity;
import com.pimc.spzx.file.server.model.entity.FileWebPackageEntryEntity;
import com.pimc.spzx.file.server.model.enums.FileWebPackageStatus;
import com.pimc.spzx.file.server.model.vo.FileWebPackageResponseVo;
import com.pimc.spzx.file.server.service.FileWebPackageService;
import com.pimc.spzx.file.server.storage.FileStorage;
import com.pimc.spzx.file.server.util.FileInfoUtils;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.InputStream;
import java.net.InetAddress;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class FileWebPackageServiceImpl implements FileWebPackageService {
    private final FileWebPackageMapper packageMapper;
    private final FileWebPackageEntryMapper entryMapper;
    private final FileResourceMapper resourceMapper;
    private final FileStorage fileStorage;
    private final FileStorageProperties storageProperties;
    private final FileWebPreviewProperties previewProperties;
    private final ZipWebPackageExtractor extractor;
    private final String workerId;

    public FileWebPackageServiceImpl(
            FileWebPackageMapper packageMapper,
            FileWebPackageEntryMapper entryMapper,
            FileResourceMapper resourceMapper,
            FileStorage fileStorage,
            FileStorageProperties storageProperties,
            FileWebPreviewProperties previewProperties,
            ZipWebPackageExtractor extractor) {
        this.packageMapper = packageMapper;
        this.entryMapper = entryMapper;
        this.resourceMapper = resourceMapper;
        this.fileStorage = fileStorage;
        this.storageProperties = storageProperties;
        this.previewProperties = previewProperties;
        this.extractor = extractor;
        this.workerId = resolveWorkerId();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public FileWebPackageResponseVo prepare(Long sourceResourceId) {
        FileResourceEntity resource = requireZipResource(sourceResourceId);
        try {
            packageMapper.insertQueued(resource.getId());
        } catch (DuplicateKeyException ignored) {
            // source_resource_id 唯一，重复 prepare 直接复用。
        }
        return toResponse(packageMapper.selectBySourceResourceId(sourceResourceId));
    }

    @Override
    public FileWebPackageResponseVo statusBySourceResourceId(Long sourceResourceId) {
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
                .selectDispatchCandidates(previewProperties.getDispatchBatchSize());
        for (FileWebPackageEntity candidate : candidates) {
            long leaseSeconds = previewProperties.getLeaseDuration().toSeconds();
            if (packageMapper.tryAcquireLease(
                    candidate.getId(), workerId, leaseSeconds) != 1) {
                continue;
            }
            process(candidate.getId());
        }
    }

    private void process(Long packageId) {
        FileWebPackageEntity packageEntity = packageMapper.selectById(packageId);
        if (packageEntity == null) {
            return;
        }
        String objectPrefix = null;
        try {
            FileResourceEntity source = requireZipResource(
                    packageEntity.getSourceResourceId());
            ZipWebPackageExtractor.ExtractedPackage extracted;
            try (InputStream input = fileStorage.open(
                    source.getBucketName(), source.getObjectKey())) {
                extracted = extractor.extract(packageId, input);
                objectPrefix = extracted.objectPrefix();
            }
            publish(packageId, extracted);
        } catch (Exception exception) {
            if (objectPrefix != null) {
                fileStorage.deletePrefix(storageProperties.getBucket(), objectPrefix);
            }
            long retryDelay = retryDelaySeconds(packageEntity.getRetryCount());
            packageMapper.markFailed(
                    packageId,
                    workerId,
                    FileInfoUtils.abbreviateError(exception),
                    retryDelay);
        }
    }

    @Transactional(rollbackFor = Exception.class)
    protected void publish(
            Long packageId,
            ZipWebPackageExtractor.ExtractedPackage extracted) {
        entryMapper.deleteByPackageId(packageId);
        for (FileWebPackageEntryEntity entry : extracted.entries()) {
            entryMapper.insert(entry);
        }
        int affected = packageMapper.markReady(
                packageId,
                workerId,
                extracted.rootPrefix(),
                extracted.entryPath(),
                extracted.objectPrefix(),
                extracted.entries().size(),
                extracted.htmlEntries().size(),
                extracted.expandedSize());
        if (affected != 1) {
            throw new GuiguException("网页包发布状态已经变化");
        }
    }

    private FileResourceEntity requireZipResource(Long sourceResourceId) {
        if (sourceResourceId == null || sourceResourceId <= 0) {
            throw new GuiguException("文件资源ID错误");
        }
        FileResourceEntity resource = resourceMapper.selectById(sourceResourceId);
        if (resource == null) {
            throw new GuiguException("文件资源不存在");
        }
        String originalName = resource.getOriginalName().toLowerCase(Locale.ROOT);
        if (!originalName.endsWith(".zip")) {
            throw new GuiguException("只有ZIP文件可以解析为网页包");
        }
        return resource;
    }

    private FileWebPackageResponseVo toResponse(FileWebPackageEntity entity) {
        FileWebPackageResponseVo response = new FileWebPackageResponseVo();
        response.setPackageId(entity.getId());
        response.setSourceResourceId(entity.getSourceResourceId());
        response.setStatus(entity.getPackageStatus());
        response.setEntryPath(entity.getEntryPath());
        response.setFileCount(entity.getFileCount());
        response.setExpandedSize(entity.getExpandedSize());
        response.setErrorMessage(entity.getLastError());
        if (FileWebPackageStatus.READY.name().equals(entity.getPackageStatus())) {
            response.setHtmlEntries(entryMapper.selectHtmlEntries(entity.getId()));
        }
        return response;
    }

    private long retryDelaySeconds(Integer currentRetryCount) {
        int retry = currentRetryCount == null ? 0 : currentRetryCount;
        if (retry >= previewProperties.getMaxRetryCount()) {
            return 86400;
        }
        return switch (Math.min(retry + 1, 4)) {
            case 1 -> 30;
            case 2 -> 120;
            case 3 -> 600;
            default -> 3600;
        };
    }

    private String resolveWorkerId() {
        try {
            return InetAddress.getLocalHost().getHostName()
                    + "-" + UUID.randomUUID();
        } catch (Exception ignored) {
            return "file-server-" + UUID.randomUUID();
        }
    }
}
```

### 13.2 事务代理注意

同类内直接调用带 `@Transactional` 的 `publish` 不会经过 Spring 代理。真实实现应将发布事务拆成独立 Bean，例如 `FileWebPackagePublisher`：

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
            String workerId,
            ZipWebPackageExtractor.ExtractedPackage extracted) {
        entryMapper.deleteByPackageId(packageId);
        for (FileWebPackageEntryEntity entry : extracted.entries()) {
            entryMapper.insert(entry);
        }
        if (packageMapper.markReady(
                packageId,
                workerId,
                extracted.rootPrefix(),
                extracted.entryPath(),
                extracted.objectPrefix(),
                extracted.entries().size(),
                extracted.htmlEntries().size(),
                extracted.expandedSize()) != 1) {
            throw new GuiguException("网页包发布状态已经变化");
        }
    }
}
```

然后 `FileWebPackageServiceImpl` 注入 `FileWebPackagePublisher` 并调用它。最终落地时应采用这个拆分版本。

## 13.3 调度器

文件：`task/FileWebPackageDispatcher.java`

```java
package com.pimc.spzx.file.server.task;

import com.pimc.spzx.file.server.service.FileWebPackageService;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class FileWebPackageDispatcher {
    private final FileWebPackageService packageService;

    public FileWebPackageDispatcher(FileWebPackageService packageService) {
        this.packageService = packageService;
    }

    @Scheduled(fixedDelayString =
            "${file.web-preview.dispatch-fixed-delay-ms:2000}")
    public void dispatch() {
        packageService.dispatchPendingPackages();
    }
}
```

不要只用 `@Async` 提交内存任务。应用重启时 `QUEUED` 数据仍在，调度器会继续处理。

---

## 14. 预览会话、资源响应与 Range

## 14.1 Session Service 实现

文件：`service/impl/FileWebPreviewServiceImpl.java`

```java
package com.pimc.spzx.file.server.service.impl;

import com.pimc.spzx.common.service.exception.GuiguException;
import com.pimc.spzx.file.server.config.FileStorageProperties;
import com.pimc.spzx.file.server.config.FileWebPreviewProperties;
import com.pimc.spzx.file.server.mapper.FileWebPackageEntryMapper;
import com.pimc.spzx.file.server.mapper.FileWebPackageMapper;
import com.pimc.spzx.file.server.mapper.FileWebPreviewSessionMapper;
import com.pimc.spzx.file.server.model.entity.FileWebPackageEntity;
import com.pimc.spzx.file.server.model.entity.FileWebPackageEntryEntity;
import com.pimc.spzx.file.server.model.entity.FileWebPreviewSessionEntity;
import com.pimc.spzx.file.server.model.enums.FileWebPackageStatus;
import com.pimc.spzx.file.server.model.vo.FileWebPreviewSessionResponseVo;
import com.pimc.spzx.file.server.service.FileWebPreviewService;
import com.pimc.spzx.file.server.storage.FileStorage;
import com.pimc.spzx.file.server.util.WebPackagePathUtils;
import com.pimc.spzx.file.server.util.WebPreviewTokenUtils;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

import java.io.InputStream;
import java.time.Instant;
import java.util.Date;
import java.util.concurrent.TimeUnit;

@Service
public class FileWebPreviewServiceImpl implements FileWebPreviewService {
    private static final String CONTENT_SECURITY_POLICY =
            "default-src 'self' data: blob:; "
            + "script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; "
            + "style-src 'self' 'unsafe-inline' data:; "
            + "img-src 'self' data: blob: https:; "
            + "font-src 'self' data: blob:; "
            + "media-src 'self' data: blob:; "
            + "connect-src 'self' https: wss:; "
            + "worker-src 'self' blob:; "
            + "frame-src 'self' https:; "
            + "object-src 'none'; base-uri 'self';";

    private final FileWebPackageMapper packageMapper;
    private final FileWebPackageEntryMapper entryMapper;
    private final FileWebPreviewSessionMapper sessionMapper;
    private final FileStorage fileStorage;
    private final FileStorageProperties storageProperties;
    private final FileWebPreviewProperties previewProperties;

    public FileWebPreviewServiceImpl(
            FileWebPackageMapper packageMapper,
            FileWebPackageEntryMapper entryMapper,
            FileWebPreviewSessionMapper sessionMapper,
            FileStorage fileStorage,
            FileStorageProperties storageProperties,
            FileWebPreviewProperties previewProperties) {
        this.packageMapper = packageMapper;
        this.entryMapper = entryMapper;
        this.sessionMapper = sessionMapper;
        this.fileStorage = fileStorage;
        this.storageProperties = storageProperties;
        this.previewProperties = previewProperties;
    }

    @Override
    public FileWebPreviewSessionResponseVo createSession(
            Long packageId,
            Long requesterUserId,
            String entryPath) {
        FileWebPackageEntity packageEntity = requireReadyPackage(packageId);
        String normalizedEntry = WebPackagePathUtils
                .normalizeRequestPath(entryPath);
        FileWebPackageEntryEntity entry = entryMapper.selectByPackageAndPath(
                packageId, normalizedEntry);
        if (entry == null || !Integer.valueOf(1).equals(entry.getHtmlEntry())) {
            throw new GuiguException("网页包入口不存在");
        }

        String rawToken = WebPreviewTokenUtils.createRawToken();
        Date expiresAt = Date.from(Instant.now()
                .plus(previewProperties.getSessionTtl()));
        FileWebPreviewSessionEntity session = new FileWebPreviewSessionEntity();
        session.setPackageId(packageEntity.getId());
        session.setRequesterUserId(requesterUserId);
        session.setTokenHash(WebPreviewTokenUtils.hash(rawToken));
        session.setEntryPath(normalizedEntry);
        session.setExpiresAt(expiresAt);
        sessionMapper.insert(session);
        return new FileWebPreviewSessionResponseVo(
                rawToken, normalizedEntry, expiresAt);
    }

    @Override
    public ResponseEntity<StreamingResponseBody> open(
            String rawToken,
            String requestedPath,
            HttpServletRequest request,
            boolean headOnly) {
        String tokenHash = WebPreviewTokenUtils.hash(rawToken);
        FileWebPreviewSessionEntity session = sessionMapper
                .selectActiveByTokenHash(tokenHash);
        if (session == null || !WebPreviewTokenUtils.hashesEqual(
                session.getTokenHash(), tokenHash)) {
            throw new GuiguException("预览会话不存在或已过期");
        }

        FileWebPackageEntity packageEntity = requireReadyPackage(
                session.getPackageId());
        String normalizedPath = WebPackagePathUtils.normalizeRequestPath(
                requestedPath == null || requestedPath.isBlank()
                        ? session.getEntryPath() : requestedPath);
        FileWebPackageEntryEntity entry = entryMapper.selectByPackageAndPath(
                packageEntity.getId(), normalizedPath);
        if (entry == null) {
            throw new GuiguException("网页包资源不存在");
        }

        ByteRange range = parseSingleRange(
                request.getHeader(HttpHeaders.RANGE), entry.getContentLength());
        long offset = range == null ? 0 : range.start();
        long length = range == null
                ? entry.getContentLength() : range.length();
        HttpStatus status = range == null ? HttpStatus.OK
                : HttpStatus.PARTIAL_CONTENT;

        StreamingResponseBody body = output -> {
            if (headOnly) {
                return;
            }
            try (InputStream input = range == null
                    ? fileStorage.open(
                            storageProperties.getBucket(), entry.getObjectKey())
                    : fileStorage.openRange(
                            storageProperties.getBucket(), entry.getObjectKey(),
                            offset, length)) {
                input.transferTo(output);
            }
        };

        ResponseEntity.BodyBuilder builder = ResponseEntity.status(status)
                .contentType(MediaType.parseMediaType(entry.getContentType()))
                .contentLength(length)
                .header(HttpHeaders.ACCEPT_RANGES, "bytes")
                .header("X-Content-Type-Options", "nosniff")
                .header("Referrer-Policy", "no-referrer")
                .header("Content-Security-Policy", CONTENT_SECURITY_POLICY)
                .cacheControl(CacheControl.maxAge(5, TimeUnit.MINUTES)
                        .cachePrivate());
        if (range != null) {
            builder.header(HttpHeaders.CONTENT_RANGE,
                    "bytes " + range.start() + "-" + range.end()
                            + "/" + entry.getContentLength());
        }
        return builder.body(body);
    }

    @Override
    public void revokeExpiredSessions() {
        sessionMapper.revokeExpired();
    }

    private FileWebPackageEntity requireReadyPackage(Long packageId) {
        FileWebPackageEntity entity = packageMapper.selectById(packageId);
        if (entity == null || !FileWebPackageStatus.READY.name()
                .equals(entity.getPackageStatus())) {
            throw new GuiguException("网页包尚未就绪");
        }
        return entity;
    }

    private ByteRange parseSingleRange(String rangeHeader, long totalLength) {
        if (rangeHeader == null || rangeHeader.isBlank()) {
            return null;
        }
        if (!rangeHeader.startsWith("bytes=")
                || rangeHeader.substring(6).contains(",")) {
            throw new GuiguException("暂不支持多段Range请求");
        }
        String value = rangeHeader.substring(6).trim();
        int separator = value.indexOf('-');
        if (separator < 0) {
            throw new GuiguException("Range格式错误");
        }
        String startText = value.substring(0, separator).trim();
        String endText = value.substring(separator + 1).trim();
        try {
            long start;
            long end;
            if (startText.isEmpty()) {
                long suffixLength = Long.parseLong(endText);
                if (suffixLength <= 0) {
                    throw new NumberFormatException();
                }
                start = Math.max(0, totalLength - suffixLength);
                end = totalLength - 1;
            } else {
                start = Long.parseLong(startText);
                end = endText.isEmpty()
                        ? totalLength - 1 : Long.parseLong(endText);
            }
            if (start < 0 || end < start || start >= totalLength) {
                throw new GuiguException("请求范围无法满足");
            }
            end = Math.min(end, totalLength - 1);
            return new ByteRange(start, end);
        } catch (NumberFormatException exception) {
            throw new GuiguException("Range格式错误");
        }
    }

    private record ByteRange(long start, long end) {
        long length() {
            return end - start + 1;
        }
    }
}
```

### 14.2 416 处理

上面的业务异常默认会被全局处理器映射为业务错误。生产实现应为 Range 错误增加专用异常，并由 `FileExceptionHandler` 返回：

```text
HTTP 416 Range Not Satisfiable
Content-Range: bytes */{totalLength}
```

否则音视频播放器可能无法正确识别。建议类型：

```java
public class UnsatisfiedRangeException extends RuntimeException {
    private final long totalLength;

    public UnsatisfiedRangeException(long totalLength) {
        super("请求范围无法满足");
        this.totalLength = totalLength;
    }

    public long getTotalLength() {
        return totalLength;
    }
}
```

## 14.3 资源 Controller

文件：`controller/FileWebPreviewController.java`

> 该 Controller 的资源方法返回原始流，不使用项目的 JSON `Result<T>` 包装；因此必须确认网关和 File Server 的异常处理对资源请求不会写入 JSON 正文。`@AnonymousAccess` 只代表应用层跳过登录拦截，真正授权仍由 session token 完成。

```java
package com.pimc.spzx.file.server.controller;

import com.pimc.spzx.common.service.annotation.permission.AnonymousAccess;
import com.pimc.spzx.file.server.service.FileWebPreviewService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.HandlerMapping;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

@RestController
@RequestMapping("/web-previews")
public class FileWebPreviewController {
    private final FileWebPreviewService previewService;

    public FileWebPreviewController(FileWebPreviewService previewService) {
        this.previewService = previewService;
    }

    @GetMapping({"/{token}", "/{token}/", "/{token}/**"})
    @AnonymousAccess
    public ResponseEntity<StreamingResponseBody> content(
            @PathVariable String token,
            HttpServletRequest request) {
        return previewService.open(
                token, extractPath(request, token), request, false);
    }

    @RequestMapping(
            value = {"/{token}", "/{token}/", "/{token}/**"},
            method = org.springframework.web.bind.annotation.RequestMethod.HEAD)
    @AnonymousAccess
    public ResponseEntity<StreamingResponseBody> head(
            @PathVariable String token,
            HttpServletRequest request) {
        return previewService.open(
                token, extractPath(request, token), request, true);
    }

    private String extractPath(HttpServletRequest request, String token) {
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

Spring MVC 没有单独的 HEAD 映射注解，所以上面的示例应使用 `@RequestMapping(method = RequestMethod.HEAD)`。最终文件正确 import 为：

```java
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RestController;
```

## 14.4 内部 Controller

文件：`controller/internal/InternalFileWebPackageController.java`

```java
package com.pimc.spzx.file.server.controller.internal;

import com.pimc.spzx.file.server.model.dto.InternalCreateWebPreviewSessionRequestDto;
import com.pimc.spzx.file.server.model.dto.InternalPrepareWebPackageRequestDto;
import com.pimc.spzx.file.server.model.vo.FileWebPackageResponseVo;
import com.pimc.spzx.file.server.model.vo.FileWebPreviewSessionResponseVo;
import com.pimc.spzx.file.server.service.FileWebPackageService;
import com.pimc.spzx.file.server.service.FileWebPreviewService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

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
            @Valid @RequestBody InternalPrepareWebPackageRequestDto request) {
        return packageService.prepare(request.getSourceResourceId());
    }

    @GetMapping("/by-resource/{resourceId}")
    public FileWebPackageResponseVo status(
            @PathVariable Long resourceId) {
        return packageService.statusBySourceResourceId(resourceId);
    }

    @PostMapping("/{packageId}/sessions")
    public FileWebPreviewSessionResponseVo createSession(
            @PathVariable Long packageId,
            @Valid @RequestBody
            InternalCreateWebPreviewSessionRequestDto request) {
        return previewService.createSession(
                packageId,
                request.getRequesterUserId(),
                request.getEntryPath());
    }
}
```

## 14.5 清理任务

文件：`task/FileWebPreviewCleanupTask.java`

```java
package com.pimc.spzx.file.server.task;

import com.pimc.spzx.file.server.service.FileWebPreviewService;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class FileWebPreviewCleanupTask {
    private final FileWebPreviewService previewService;

    public FileWebPreviewCleanupTask(FileWebPreviewService previewService) {
        this.previewService = previewService;
    }

    @Scheduled(fixedDelayString =
            "${file.web-preview.session-cleanup-fixed-delay-ms:60000}")
    public void revokeExpiredSessions() {
        previewService.revokeExpiredSessions();
    }
}
```

派生对象删除还需后续增加 `file_web_package_cleanup_task` 或将 prefix 删除扩展进现有 `file_delete_task`。不要在源文件删除事务中同步删除数千个对象。

---

## 15. Manager Server 编排与鉴权

## 15.1 Model 公共 DTO/VO

由于 Manager Feign 需要复用 File Server 的内部请求/响应类型，推荐将以下类型放在 `plt-model`，而不是让 Manager 依赖 File Server：

```text
plt-model/src/main/java/com/pimc/spzx/model/
├── dto/fileServer/
│   ├── PrepareWebPackageRequestDto.java
│   └── CreateWebPreviewSessionRequestDto.java
└── vo/fileServer/
    ├── FileWebPackageResponseVo.java
    └── FileWebPreviewSessionResponseVo.java
```

示例：

```java
package com.pimc.spzx.model.dto.fileServer;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PrepareWebPackageRequestDto {
    private Long sourceResourceId;
}
```

```java
package com.pimc.spzx.model.dto.fileServer;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CreateWebPreviewSessionRequestDto {
    private Long requesterUserId;
    private String entryPath;
}
```

```java
package com.pimc.spzx.model.vo.fileServer;

import lombok.Data;

import java.util.ArrayList;
import java.util.List;

@Data
public class FileWebPackageResponseVo {
    private Long packageId;
    private Long sourceResourceId;
    private String status;
    private String entryPath;
    private List<String> htmlEntries = new ArrayList<>();
    private Integer fileCount;
    private Long expandedSize;
    private String errorMessage;
}
```

```java
package com.pimc.spzx.model.vo.fileServer;

import lombok.Data;

import java.util.Date;

@Data
public class FileWebPreviewSessionResponseVo {
    private String token;
    private String entryPath;
    private Date expiresAt;
}
```

File Server 改用这些 `plt-model` 类型，避免类型重复定义。

## 15.2 扩展 Feign Client

文件：`manager/server/client/FileResourceInternalClient.java`

> 以下代码片段与现有文件资源接口合并后的完整 Client 结构有关。生产代码必须保留现有类的 package/import，并确保 `InternalFileResourceResponseVo`、`FileWebPackageResponseVo`、`FileWebPreviewSessionResponseVo` 统一从 `plt-model` 导入。

```java
package com.pimc.spzx.manager.server.client;

import com.pimc.spzx.manager.server.client.config.FileInternalFeignConfiguration;
import com.pimc.spzx.model.dto.fileServer.CreateWebPreviewSessionRequestDto;
import com.pimc.spzx.model.dto.fileServer.PrepareWebPackageRequestDto;
import com.pimc.spzx.model.vo.fileServer.FileWebPackageResponseVo;
import com.pimc.spzx.model.vo.fileServer.FileWebPreviewSessionResponseVo;
import com.pimc.spzx.model.vo.fileServer.InternalFileResourceResponseVo;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

@FeignClient(
        name = "file-server",
        contextId = "fileResourceInternalClient",
        path = "/dms-file-server/internal",
        configuration = FileInternalFeignConfiguration.class
)
public interface FileResourceInternalClient {
    @GetMapping("/file-resources/{id}")
    InternalFileResourceResponseVo getMetadata(@PathVariable Long id);

    @PostMapping("/web-packages/prepare")
    FileWebPackageResponseVo prepareWebPackage(
            @RequestBody PrepareWebPackageRequestDto request);

    @GetMapping("/web-packages/by-resource/{resourceId}")
    FileWebPackageResponseVo getWebPackageStatus(
            @PathVariable Long resourceId);

    @PostMapping("/web-packages/{packageId}/sessions")
    FileWebPreviewSessionResponseVo createWebPreviewSession(
            @PathVariable Long packageId,
            @RequestBody CreateWebPreviewSessionRequestDto request);
}
```

原接口的 `path` 是 `/dms-file-server/internal/file-resources`。这里提升为 `/dms-file-server/internal`，所以原 metadata 方法补 `/file-resources/{id}`。

## 15.3 强化逻辑文件校验

现有 `VFileEntryManagement` 只校验重名，建议增加：

```java
FileEntryVo requireActiveFileEntry(Long fileEntryId);
```

接口：

```java
public interface VFileEntryManagement {
    Boolean checkFileRepeat(
            Long folderId,
            String fileName,
            String fileType);

    FileEntryVo requireActiveFileEntry(Long fileEntryId);
}
```

实现：

```java
@Override
public FileEntryVo requireActiveFileEntry(Long fileEntryId) {
    if (fileEntryId == null || fileEntryId <= 0) {
        throw new GuiguException("文件ID错误");
    }
    FileEntryVo entry = fileEntryMapper
            .selectFileEntryViewColumnsById(fileEntryId);
    if (entry == null || !"ACTIVE".equals(entry.getEntryStatus())) {
        throw new GuiguException("文件不存在或已被删除");
    }
    if (entry.getCurrentVersionId() == null
            || entry.getFileResourceId() == null) {
        throw new GuiguException("文件当前版本不存在");
    }
    return entry;
}
```

> 当前项目的文件列表权限主要由菜单 `view` 控制，尚未实现逐文件 ACL。第一版沿用该边界。未来若添加共享/所有者 ACL，必须在这里集中校验，而不是只比较 `ownerUserId`。

## 15.4 Manager Service

新增接口：`manager/server/service/FileWebPreviewService.java`

```java
package com.pimc.spzx.manager.server.service;

import com.pimc.spzx.model.vo.common.result.Result;
import com.pimc.spzx.model.vo.fileServer.FileWebPackageResponseVo;
import com.pimc.spzx.model.vo.fileServer.FileWebPreviewSessionResponseVo;

public interface FileWebPreviewService {
    Result<FileWebPackageResponseVo> prepare(Long fileEntryId);

    Result<FileWebPackageResponseVo> status(Long fileEntryId);

    Result<FileWebPreviewSessionResponseVo> createSession(
            Long fileEntryId,
            String entryPath);
}
```

实现：`manager/server/service/impl/FileWebPreviewServiceImpl.java`

```java
package com.pimc.spzx.manager.server.service.impl;

import com.pimc.spzx.common.service.auth.CurrentUserAccessor;
import com.pimc.spzx.common.service.exception.GuiguException;
import com.pimc.spzx.manager.server.client.FileResourceInternalClient;
import com.pimc.spzx.manager.server.service.FileWebPreviewService;
import com.pimc.spzx.manager.server.verification.fileManagement.VFileEntryManagement;
import com.pimc.spzx.model.dto.fileServer.CreateWebPreviewSessionRequestDto;
import com.pimc.spzx.model.dto.fileServer.PrepareWebPackageRequestDto;
import com.pimc.spzx.model.vo.common.result.Result;
import com.pimc.spzx.model.vo.file.FileEntryVo;
import com.pimc.spzx.model.vo.fileServer.FileWebPackageResponseVo;
import com.pimc.spzx.model.vo.fileServer.FileWebPreviewSessionResponseVo;
import org.springframework.stereotype.Service;

import java.util.Locale;

@Service
public class FileWebPreviewServiceImpl implements FileWebPreviewService {
    private final VFileEntryManagement fileEntryManagement;
    private final FileResourceInternalClient fileResourceClient;
    private final CurrentUserAccessor currentUserAccessor;

    public FileWebPreviewServiceImpl(
            VFileEntryManagement fileEntryManagement,
            FileResourceInternalClient fileResourceClient,
            CurrentUserAccessor currentUserAccessor) {
        this.fileEntryManagement = fileEntryManagement;
        this.fileResourceClient = fileResourceClient;
        this.currentUserAccessor = currentUserAccessor;
    }

    @Override
    public Result<FileWebPackageResponseVo> prepare(Long fileEntryId) {
        FileEntryVo entry = requireZipEntry(fileEntryId);
        FileWebPackageResponseVo response = fileResourceClient
                .prepareWebPackage(new PrepareWebPackageRequestDto(
                        entry.getFileResourceId()));
        verifySource(entry, response);
        return Result.success(response);
    }

    @Override
    public Result<FileWebPackageResponseVo> status(Long fileEntryId) {
        FileEntryVo entry = requireZipEntry(fileEntryId);
        FileWebPackageResponseVo response = fileResourceClient
                .getWebPackageStatus(entry.getFileResourceId());
        verifySource(entry, response);
        return Result.success(response);
    }

    @Override
    public Result<FileWebPreviewSessionResponseVo> createSession(
            Long fileEntryId,
            String entryPath) {
        FileEntryVo entry = requireZipEntry(fileEntryId);
        FileWebPackageResponseVo packageResponse = fileResourceClient
                .getWebPackageStatus(entry.getFileResourceId());
        verifySource(entry, packageResponse);
        if (!"READY".equals(packageResponse.getStatus())) {
            throw new GuiguException("网页包尚未就绪");
        }
        String selectedEntry = entryPath == null || entryPath.isBlank()
                ? packageResponse.getEntryPath() : entryPath;
        FileWebPreviewSessionResponseVo response = fileResourceClient
                .createWebPreviewSession(
                        packageResponse.getPackageId(),
                        new CreateWebPreviewSessionRequestDto(
                                currentUserAccessor.requireUserId(),
                                selectedEntry));
        return Result.success(response);
    }

    private FileEntryVo requireZipEntry(Long fileEntryId) {
        FileEntryVo entry = fileEntryManagement
                .requireActiveFileEntry(fileEntryId);
        if (!"zip".equals(entry.getFileType().toLowerCase(Locale.ROOT))) {
            throw new GuiguException("只有ZIP文件可以进行网页预览");
        }
        return entry;
    }

    private void verifySource(
            FileEntryVo entry,
            FileWebPackageResponseVo response) {
        if (response == null || !entry.getFileResourceId()
                .equals(response.getSourceResourceId())) {
            throw new GuiguException("网页包与文件当前版本不一致");
        }
    }
}
```

## 15.5 Manager Controller

新增 DTO：`plt-model/.../dto/file/CreateWebPreviewSessionDto.java`

```java
package com.pimc.spzx.model.dto.file;

import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class CreateWebPreviewSessionDto {
    @Size(max = 512)
    private String entryPath;
}
```

新增 Controller：

```java
package com.pimc.spzx.manager.server.controller;

import com.pimc.spzx.common.service.annotation.permission.PermissionCheck;
import com.pimc.spzx.manager.server.service.FileWebPreviewService;
import com.pimc.spzx.model.dto.file.CreateWebPreviewSessionDto;
import com.pimc.spzx.model.vo.common.result.Result;
import com.pimc.spzx.model.vo.fileServer.FileWebPackageResponseVo;
import com.pimc.spzx.model.vo.fileServer.FileWebPreviewSessionResponseVo;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Validated
@RestController
@RequestMapping("/file-manager/entries/{fileEntryId}/web-preview")
public class FileWebPreviewController {
    private final FileWebPreviewService previewService;

    public FileWebPreviewController(FileWebPreviewService previewService) {
        this.previewService = previewService;
    }

    @PostMapping("/prepare")
    @PermissionCheck(menu = "file-management", permission = "view")
    public Result<FileWebPackageResponseVo> prepare(
            @PathVariable @Positive Long fileEntryId) {
        return previewService.prepare(fileEntryId);
    }

    @GetMapping
    @PermissionCheck(menu = "file-management", permission = "view")
    public Result<FileWebPackageResponseVo> status(
            @PathVariable @Positive Long fileEntryId) {
        return previewService.status(fileEntryId);
    }

    @PostMapping("/session")
    @PermissionCheck(menu = "file-management", permission = "view")
    public Result<FileWebPreviewSessionResponseVo> createSession(
            @PathVariable @Positive Long fileEntryId,
            @Valid @RequestBody CreateWebPreviewSessionDto request) {
        return previewService.createSession(
                fileEntryId, request.getEntryPath());
    }
}
```

三个接口都只接收 `fileEntryId`，不接受 `sourceResourceId` 或 `packageId`，避免绕过 Manager 业务关系。

---

## 16. Gateway 放行代码

文件：`GatewayAuthenticationFilter.java`

现有 `ANONYMOUS` 中含 `/dms-file-server/file-resources`，并另有普通文件内容正则。新增：

```java
private static final Pattern PUBLIC_WEB_PREVIEW_PATH = Pattern.compile(
        "^/dms-file-server/web-previews/"
                + "[A-Za-z0-9_-]{43}(?:/.*)?$"
);
```

`isAnonymousPath` 改成：

```java
private boolean isAnonymousPath(ServerHttpRequest request) {
    String path = request.getURI().getRawPath();
    HttpMethod method = request.getMethod();

    if (ANONYMOUS.contains(path)) {
        return true;
    }

    boolean readableMethod = method == HttpMethod.GET
            || method == HttpMethod.HEAD;
    if (!readableMethod) {
        return false;
    }

    return PUBLIC_FILE_CONTENT_PATH.matcher(path).matches()
            || PUBLIC_WEB_PREVIEW_PATH.matcher(path).matches();
}
```

关键点：

- 只放行 GET/HEAD；
- token 固定为 32 字节 Base64URL 无 padding，长度 43；
- File Server 仍校验 token hash、过期和撤销状态；
- 不允许 `/internal/**`；
- 不允许 `POST /web-previews/**`；
- 不把 JWT 放在 URL query；
- 不按 `packageId` 或 `resourceId` 匿名访问。

---

## 17. admin-web API 实现

目录：

```text
packages/platform/admin-web/src/apis/file-web-preview/
├── index.ts
└── index.type.ts
```

## 17.1 类型

文件：`index.type.ts`

```typescript
/** 网页包解析状态 */
export enum FileWebPackageStatus {
  Queued = 'QUEUED',
  Processing = 'PROCESSING',
  Ready = 'READY',
  Failed = 'FAILED',
  Deleting = 'DELETING',
}

/** 网页包状态 */
export interface FileWebPackageResponseVo {
  /** 网页包 ID */
  packageId: number;
  /** 原始物理文件资源 ID */
  sourceResourceId: number;
  /** 解析状态 */
  status: FileWebPackageStatus;
  /** 默认入口 */
  entryPath: string | null;
  /** 全部 HTML 入口 */
  htmlEntries: string[];
  /** 文件数量 */
  fileCount: number;
  /** 解压后总大小 */
  expandedSize: number;
  /** 失败原因 */
  errorMessage: string | null;
}

/** 创建预览会话请求 */
export interface CreateWebPreviewSessionDto {
  /** 选定入口；不传时使用默认入口 */
  entryPath?: string;
}

/** 预览会话 */
export interface FileWebPreviewSessionResponseVo {
  /** 原始短时 token，仅返回一次 */
  token: string;
  /** 入口路径 */
  entryPath: string;
  /** 过期时间 */
  expiresAt: string;
}
```

## 17.2 API

文件：`index.ts`

```typescript
import type {
  CreateWebPreviewSessionDto,
  FileWebPackageResponseVo,
  FileWebPreviewSessionResponseVo,
} from '@admin-web/apis/file-web-preview/index.type';

import { envMicrServices } from '@admin-web/utils/env-var';
import { reqGet, reqPost } from '@admin-web/utils/request';

const managerServerUrl = envMicrServices.managerServer;

/** 创建或复用网页包解析任务 */
export const prepareFileWebPackage = (
  fileEntryId: number
): Vo<FileWebPackageResponseVo> =>
  reqPost(
    `${managerServerUrl}/file-manager/entries/${fileEntryId}/web-preview/prepare`,
    {}
  );

/** 查询网页包状态 */
export const getFileWebPackageStatus = (
  fileEntryId: number
): Vo<FileWebPackageResponseVo> =>
  reqGet(
    `${managerServerUrl}/file-manager/entries/${fileEntryId}/web-preview`
  );

/** 创建短时预览会话 */
export const createFileWebPreviewSession = (
  fileEntryId: number,
  params: CreateWebPreviewSessionDto
): Vo<FileWebPreviewSessionResponseVo> =>
  reqPost(
    `${managerServerUrl}/file-manager/entries/${fileEntryId}/web-preview/session`,
    params
  );
```

视图层不直接调用 `reqGet/reqPost`。

---

## 18. admin-web 预览页面

建议目录：

```text
views/file-preview/
├── file-preview.vue
├── file-preview.ts
├── file-preview.type.ts
├── file-preview.enum.ts
├── README.md
└── composables/
    ├── use-file-preview.ts
    └── use-preview-fullscreen.ts
```

## 18.1 页面类型

文件：`file-preview.type.ts`

```typescript
/** 文件预览页面路由参数 */
export interface FilePreviewRouteQuery {
  fileEntryId: number;
  fileName: string;
}
```

文件：`file-preview.enum.ts`

```typescript
/** 轮询间隔 */
export const FILE_WEB_PREVIEW_POLL_INTERVAL = 1500;
/** 会话到期前提前刷新时间 */
export const FILE_WEB_PREVIEW_RENEW_AHEAD_MS = 30_000;
```

## 18.2 核心 composable

文件：`composables/use-file-preview.ts`

> 以下示例使用 Vue 的 `Ref` 参数作为显式契约，并在页面组件卸载时清理所有计时器。实际实现时应让 `createSession` 与 `prepare` 对错误统一处理，避免计时器回调产生未处理 Promise。

```typescript
import type { FileWebPackageResponseVo } from '@admin-web/apis/file-web-preview/index.type';

import {
  createFileWebPreviewSession,
  getFileWebPackageStatus,
  prepareFileWebPackage,
} from '@admin-web/apis/file-web-preview';
import { FileWebPackageStatus } from '@admin-web/apis/file-web-preview/index.type';
import { t } from '@admin-web/i18n';
import { envMicrServices, envVariables } from '@admin-web/utils/env-var';
import {
  FILE_WEB_PREVIEW_POLL_INTERVAL,
  FILE_WEB_PREVIEW_RENEW_AHEAD_MS,
} from '@admin-web/views/file-preview/file-preview.enum';
import { computed, onBeforeUnmount, ref, shallowRef } from 'vue';

export const useFilePreview = (fileEntryId: number) => {
  const packageInfo = ref<FileWebPackageResponseVo>();
  const htmlEntries = shallowRef<string[]>([]);
  const selectedEntry = ref('');
  const previewUrl = ref('');
  const loading = ref(false);
  const errorMessage = ref('');
  const sessionExpiresAt = ref('');
  let pollTimer: number | undefined;
  let renewTimer: number | undefined;

  const isReady = computed(
    () => packageInfo.value?.status === FileWebPackageStatus.Ready
  );

  const clearTimers = () => {
    if (pollTimer !== undefined) window.clearTimeout(pollTimer);
    if (renewTimer !== undefined) window.clearTimeout(renewTimer);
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
    if (renewTimer !== undefined) window.clearTimeout(renewTimer);
    renewTimer = undefined;
    if (!sessionExpiresAt.value) return;
    const expiresAt = new Date(sessionExpiresAt.value).getTime();
    const delay = Math.max(
      1000,
      expiresAt - Date.now() - FILE_WEB_PREVIEW_RENEW_AHEAD_MS
    );
    renewTimer = window.setTimeout(() => {
      void createSession();
    }, delay);
  };

  const createSession = async () => {
    if (!selectedEntry.value) return;
    try {
      const { data } = await createFileWebPreviewSession(fileEntryId, {
        entryPath: selectedEntry.value,
      });
      sessionExpiresAt.value = data.expiresAt;
      previewUrl.value = buildPreviewUrl(data.token, data.entryPath);
      scheduleRenew();
    } catch (error) {
      logger.error(error);
      errorMessage.value = t('file_preview.session_failed');
    }
  };

  const applyPackageInfo = async (data: FileWebPackageResponseVo) => {
    packageInfo.value = data;
    htmlEntries.value = data.htmlEntries || [];
    if (data.status === FileWebPackageStatus.Ready) {
      selectedEntry.value = selectedEntry.value
        || data.entryPath
        || htmlEntries.value[0]
        || '';
      await createSession();
      return;
    }
    if (data.status === FileWebPackageStatus.Failed) {
      errorMessage.value = data.errorMessage || t('file_preview.parse_failed');
      return;
    }
    pollTimer = window.setTimeout(() => {
      void pollStatus();
    }, FILE_WEB_PREVIEW_POLL_INTERVAL);
  };

  const pollStatus = async () => {
    try {
      const { data } = await getFileWebPackageStatus(fileEntryId);
      await applyPackageInfo(data);
    } catch (error) {
      logger.error(error);
      errorMessage.value = t('file_preview.status_failed');
    }
  };

  const prepare = async () => {
    clearTimers();
    loading.value = true;
    errorMessage.value = '';
    try {
      const { data } = await prepareFileWebPackage(fileEntryId);
      await applyPackageInfo(data);
    } catch (error) {
      logger.error(error);
      errorMessage.value = t('file_preview.prepare_failed');
    } finally {
      loading.value = false;
    }
  };

  const changeEntry = async (entryPath: string) => {
    selectedEntry.value = entryPath;
    previewUrl.value = '';
    if (renewTimer !== undefined) window.clearTimeout(renewTimer);
    renewTimer = undefined;
    try {
      await createSession();
    } catch (error) {
      logger.error(error);
      errorMessage.value = t('file_preview.session_failed');
    }
  };

  const refresh = async () => {
    previewUrl.value = '';
    await createSession();
  };

  onBeforeUnmount(clearTimers);

  return {
    packageInfo,
    htmlEntries,
    selectedEntry,
    previewUrl,
    loading,
    errorMessage,
    isReady,
    prepare,
    changeEntry,
    refresh,
  };
};
```

注意：

- API 返回的 `htmlEntries` 用 `shallowRef<string[]>([])`；
- composable 在 setup 顶层调用；
- 没有解构 props/reactive；
- 示例代码不使用宽泛类型、函数类型或不安全的强制类型转换；
- 页面销毁会清除轮询和续期计时器；
- token 不写入 Pinia 或持久化存储。

## 18.3 全屏 composable

文件：`composables/use-preview-fullscreen.ts`

```typescript
import type { Ref } from 'vue';

import { ref } from 'vue';

export const usePreviewFullscreen = (
  previewContainerRef: Ref<HTMLElement | undefined>
) => {
  const fullscreen = ref(false);

  const toggleFullscreen = async () => {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      fullscreen.value = false;
      return;
    }
    if (!previewContainerRef.value) return;
    await previewContainerRef.value.requestFullscreen();
    fullscreen.value = true;
  };

  return { fullscreen, toggleFullscreen };
};
```

## 18.4 页面组合文件

文件：`file-preview.ts`

```typescript
import { useFilePreview } from '@admin-web/views/file-preview/composables/use-file-preview';
import { usePreviewFullscreen } from '@admin-web/views/file-preview/composables/use-preview-fullscreen';
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

export const filePreview = () => {
  const route = useRoute();
  const router = useRouter();
  const previewContainerRef = ref<HTMLElement>();
  const fileEntryId = Number(route.query.fileEntryId);
  const fileName = computed(() => String(route.query.fileName || ''));

  const preview = useFilePreview(fileEntryId);
  const { fullscreen, toggleFullscreen } = usePreviewFullscreen(
    previewContainerRef
  );

  const goBack = () => router.back();

  onMounted(() => {
    if (Number.isInteger(fileEntryId) && fileEntryId > 0) {
      void preview.prepare();
    }
  });

  return {
    ...preview,
    previewContainerRef,
    fileName,
    fullscreen,
    toggleFullscreen,
    goBack,
  };
};
```

## 18.5 Vue 页面

文件：`file-preview.vue`

> 这是页面级组件选型示例。项目落地时如果平台已提供对应按钮/选择器封装，应优先替换 Element Plus 原始组件；代码中的每个可见文本均通过 i18n 获取。

```vue
<template>
  <div class="file-preview plt-container">
    <div class="file-preview__toolbar plt-header">
      <plt-action-button-area :action-button-list="actionButtonList" />
      <span class="file-preview__name">{{ fileName }}</span>
      <plt-select
        v-if="htmlEntries.length > 1"
        :model-value="selectedEntry"
        :placeholder="$t('admin-web.file_preview.entry_placeholder')"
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

    <div ref="previewContainerRef" class="file-preview__main plt-main">
      <div v-if="loading" class="file-preview__state">
        {{ $t('admin-web.file_preview.preparing') }}
      </div>
      <div v-else-if="errorMessage" class="file-preview__state file-preview__state--error">
        <span>{{ errorMessage }}</span>
        <el-button type="primary" @click="prepare">
          {{ $t('admin-web.file_preview.retry') }}
        </el-button>
      </div>
      <iframe
        v-else-if="previewUrl"
        :key="previewUrl"
        class="file-preview__iframe"
        :src="previewUrl"
        :title="$t('admin-web.file_preview.iframe_title')"
        sandbox="allow-scripts allow-forms allow-modals allow-popups allow-downloads"
        referrerpolicy="no-referrer"
        allow="fullscreen; autoplay"
      />
      <plt-empty v-else />
    </div>
  </div>
</template>

<script lang="ts" setup>
import { t } from '@admin-web/i18n';
import { filePreview } from '@admin-web/views/file-preview/file-preview';
import { PltActionButtonEnum } from '@io-platform/core-ui/src';
import { computed } from 'vue';

const { 
  previewContainerRef,
  fileName,
  htmlEntries,
  selectedEntry,
  previewUrl,
  loading,
  errorMessage,
  prepare,
  changeEntry,
  refresh,
  toggleFullscreen,
  goBack,
} = filePreview();

const actionButtonList = computed(() => [
  {
    label: t('file_preview.back'),
    buttonType: PltActionButtonEnum.Button,
    icon: 'icon-plt-arrow-left',
    operator: goBack,
  },
  {
    label: t('file_preview.refresh'),
    buttonType: PltActionButtonEnum.Button,
    icon: 'icon-plt-refresh',
    disabled: !previewUrl.value,
    operator: refresh,
  },
  {
    label: t('file_preview.fullscreen'),
    buttonType: PltActionButtonEnum.Button,
    icon: 'icon-plt-fullscreen',
    disabled: !previewUrl.value,
    operator: toggleFullscreen,
  },
]);
</script>

<style lang="scss" scoped>
.file-preview {
  &__toolbar {
    align-items: center;
    gap: var(--plt-margin-m);
    padding-right: var(--plt-padding-s);
    padding-left: var(--plt-padding-s);
    background: var(--plt-color-bg-container);
    border-bottom: 1px solid var(--plt-color-border-light);
  }

  &__name {
    min-width: 0;
    overflow: hidden;
    color: var(--plt-color-text-primary);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__main {
    display: flex;
    background: var(--plt-color-bg-page);
  }

  &__iframe {
    width: 100%;
    height: 100%;
    border: 0;
    background: var(--plt-color-white);
  }

  &__state {
    display: flex;
    gap: var(--plt-margin-m);
    align-items: center;
    justify-content: center;
    width: 100%;
    color: var(--plt-color-text-secondary);

    &--error {
      color: var(--plt-color-danger);
    }
  }
}
</style>
```

### 18.6 iframe sandbox 取舍

上面的第一版没有 `allow-same-origin`，安全性更强，但 ZIP 页面会获得 opaque origin，以下能力受限：

- 同源存储；
- 部分 Worker；
- 部分动态模块/CORS 场景；
- 父子 iframe 同源访问。

若目标必须兼容类似 Mario 外层与内层 iframe 的 `contentWindow` 同源访问，应满足两个前提后再加入 `allow-same-origin`：

1. 预览资源使用与 admin-web 完全不同的独立 origin；
2. 预览域不共享 admin-web cookie、storage、Service Worker scope。

此时可使用：

```html
sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-popups allow-downloads"
```

不要在 admin-web 同域同时启用 `allow-scripts + allow-same-origin`。

---

## 19. 路由与文件列表接入

## 19.1 viewComponent

`views/index.ts` 增加：

```typescript
FilePreview: () => import('@admin-web/views/file-preview/file-preview.vue'),
```

## 19.2 路由

`router/modules/management-module.ts` 增加：

```typescript
{
  path: '/file-preview',
  name: 'file-preview',
  component: viewComponent.FilePreview,
  meta: {
    title: '文件预览',
    [RouteMetaCustomizeOpsKey.Name]: {
      isIgnoreAuth: true,
    },
  },
},
```

说明：

- 这里的 `isIgnoreAuth` 只忽略前端 `menuCanAccess(to.name)`，避免系统中没有 `file-preview` 菜单编码导致 403；
- 它不设置 `isIgnoreLogin`，因此仍要求登录；
- 后端三个 Manager API 仍强制检查 `file-management:view`。

路由 meta 的 title 当前项目仍存在硬编码历史写法，但用户可见标题最终建议进入路由 i18n 体系。

## 19.3 表格操作列

`use-grid.ts` 中追加列：

```typescript
{
  field: 'operation',
  title: t('global.field_operation'),
  width: 120,
  slots: {
    default: 'operation',
  },
},
```

并在顶部 import：

```typescript
import { t } from '@admin-web/i18n';
```

`file-table.vue` 增加 slot：

```vue
<template #operation="{ row }">
  <el-button
    v-if="canPreviewAsWebPackage(row)"
    class="text-button"
    @click="triggerWebPreview(row)"
  >
    {{ $t('admin-web.file_preview.preview') }}
  </el-button>
</template>
```

建议新增 composable：

`views/file-management/components/file-table/composables/use-file-web-preview.ts`

```typescript
import type { FileEntryVo } from '@admin-web/apis/file-management/index.type';

import { useRouter } from 'vue-router';

export const useFileWebPreview = () => {
  const router = useRouter();

  const canPreviewAsWebPackage = (row: FileEntryVo) =>
    row.fileType.toLowerCase() === 'zip';

  const triggerWebPreview = (row: FileEntryVo) =>
    router.push({
      name: 'file-preview',
      query: {
        fileEntryId: String(row.id),
        fileName: `${row.fileName}.${row.fileType}`,
      },
    });

  return { canPreviewAsWebPackage, triggerWebPreview };
};
```

在 `file-table.ts` 顶层调用并返回：

```typescript
const { canPreviewAsWebPackage, triggerWebPreview } = useFileWebPreview();
```

不要在回调或条件中调用 composable。

---

## 20. i18n

`zh-CN/index.json` 的 `admin-web` 下增加：

```json
"file_preview": {
  "preview": "网页预览",
  "back": "返回",
  "refresh": "刷新",
  "fullscreen": "全屏",
  "entry_placeholder": "请选择 HTML 入口",
  "preparing": "正在解析网页包…",
  "retry": "重试",
  "iframe_title": "网页包预览",
  "parse_failed": "网页包解析失败",
  "status_failed": "网页包状态查询失败",
  "prepare_failed": "网页包准备失败",
  "session_failed": "预览会话创建失败"
}
```

`en-US/index.json` 增加：

```json
"file_preview": {
  "preview": "Web preview",
  "back": "Back",
  "refresh": "Refresh",
  "fullscreen": "Fullscreen",
  "entry_placeholder": "Select an HTML entry",
  "preparing": "Preparing web package…",
  "retry": "Retry",
  "iframe_title": "Web package preview",
  "parse_failed": "Failed to parse the web package",
  "status_failed": "Failed to query web package status",
  "prepare_failed": "Failed to prepare the web package",
  "session_failed": "Failed to create a preview session"
}
```

所有用户可见文本均通过 `t()` 或 `$t()`。

---

## 21. 当前上传回调时序问题

当前 `multiple-upload.vue` 监听：

```vue
@callback="handleMultipleUploadDialogClose"
```

但当前 `multiple-upload.ts` 没有执行：

```typescript
emits('callback')
```

并且 `handleSave` 启动异步上传后立即关闭弹窗。结果可能是：

```text
弹窗关闭
  -> 表格未刷新
  -> 后台稍后才 addFileEntry
```

这不阻塞“用户稍后从文件列表点击预览”，但若要做“上传完成后自动预览”，必须先修正完成时机。

推荐真实修正：让 `addDocFileEntry` 返回创建出的 `FileEntryVo`，并在全部逻辑文件绑定完成后 emit callback。由于当前 `startUpload` 已返回 Promise，可写为：

```typescript
const addDocFileEntry = async (res: ChunkUploadResult) => {
  const params = {
    folderId: props.folder.id,
    fileResourceId: res.resourceId,
    fileName: getFileName(res.originalName),
    fileType: getFileType(res.originalName),
  };
  const { data } = await addFileEntry(params);
  return data;
};

const uploadAndBindFile = async (file: File) => {
  const result = await uploadTask.startUpload({
    name: file.name,
    uid: 0,
    size: file.size,
    raw: file,
  });
  return addDocFileEntry(result);
};

const handleSave = async () => {
  const files = uploadFileList.value.map(fileInfo => fileInfo.file);
  if (!files.length) return;
  try {
    await Promise.all(files.map(uploadAndBindFile));
    emits('callback');
    handleClose();
  } catch (error) {
    logger.error(error);
  }
};
```

但这种写法会让上传弹窗一直等待所有大文件完成。更符合当前全局上传任务设计的方式是：

- 仍立即关闭弹窗；
- 每次 `addFileEntry` 成功后通过全局广播刷新列表；
- 或由 upload task store 保存 `FileEntryVo` 绑定完成事件。

此项应作为上传体验的独立任务处理，不与 ZIP 预览首期绑在一起。

---

## 22. 接口契约示例

## 22.1 准备网页包

```http
POST /api/dms-manager-server/file-manager/entries/123/web-preview/prepare
Authorization: Bearer <jwt>
Content-Type: application/json

{}
```

响应：

```json
{
  "code": 200,
  "success": true,
  "data": {
    "packageId": 88,
    "sourceResourceId": 456,
    "status": "QUEUED",
    "entryPath": null,
    "htmlEntries": [],
    "fileCount": 0,
    "expandedSize": 0,
    "errorMessage": null
  }
}
```

## 22.2 查询状态

```http
GET /api/dms-manager-server/file-manager/entries/123/web-preview
Authorization: Bearer <jwt>
```

READY 响应：

```json
{
  "code": 200,
  "success": true,
  "data": {
    "packageId": 88,
    "sourceResourceId": 456,
    "status": "READY",
    "entryPath": "index.html",
    "htmlEntries": [
      "index.html",
      "help/index.html"
    ],
    "fileCount": 387,
    "expandedSize": 52428800,
    "errorMessage": null
  }
}
```

## 22.3 创建会话

```http
POST /api/dms-manager-server/file-manager/entries/123/web-preview/session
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
    "token": "l6wHDuvVORJNEUl-2TzAH2CWLd-Uyob8GOAPhEUrfi8",
    "entryPath": "index.html",
    "expiresAt": "2026-08-28T12:20:00+08:00"
  }
}
```

## 22.4 iframe 内容

```http
GET /api/dms-file-server/web-previews/l6wHDuvVORJNEUl-2TzAH2CWLd-Uyob8GOAPhEUrfi8/index.html
```

响应头：

```http
HTTP/1.1 200 OK
Content-Type: text/html; charset=UTF-8
X-Content-Type-Options: nosniff
Referrer-Policy: no-referrer
Content-Security-Policy: ...
Accept-Ranges: bytes
Cache-Control: private, max-age=300
```

音频：

```http
GET /api/dms-file-server/web-previews/{token}/Sounds/theme.mp3
Range: bytes=0-65535
```

响应：

```http
HTTP/1.1 206 Partial Content
Content-Type: audio/mpeg
Accept-Ranges: bytes
Content-Range: bytes 0-65535/1048576
Content-Length: 65536
```

---

## 23. 错误码建议

建议在 `ResultCodeEnum` 增加稳定业务错误：

| Code | 含义 |
|---:|---|
| 52001 | 仅 ZIP 可以解析为网页包 |
| 52002 | 网页包尚未创建 |
| 52003 | 网页包解析中 |
| 52004 | 网页包解析失败 |
| 52005 | ZIP 路径不安全 |
| 52006 | ZIP 文件数量超限 |
| 52007 | ZIP 解压大小超限 |
| 52008 | ZIP 未找到 HTML 入口 |
| 52009 | 网页包入口不存在 |
| 52010 | 预览会话不存在或已过期 |
| 52011 | 网页包资源不存在 |
| 52012 | Range 无法满足 |

前端不应依赖中文 message 判断状态，只使用稳定状态和 code。

---

## 24. 安全设计清单

## 24.1 ZIP 安全

- [ ] 替换反斜杠并统一规范路径；
- [ ] 拒绝绝对路径和盘符；
- [ ] 规范化后禁止越过虚拟根；
- [ ] 大小写不敏感去重；
- [ ] 限制路径长度和目录深度；
- [ ] 限制文件数量；
- [ ] 限制单文件真实输出大小；
- [ ] 限制总真实输出大小；
- [ ] 压缩大小可用时限制压缩比；
- [ ] 限制扩展名；
- [ ] 不执行服务端脚本；
- [ ] 不解压到应用静态目录；
- [ ] staging 失败不发布；
- [ ] 失败 staging 异步清理。

## 24.2 权限

- [ ] 浏览器只提交 `fileEntryId`；
- [ ] Manager 查询当前 version 与 resource；
- [ ] Manager 使用 `file-management:view`；
- [ ] File Server 内部 API 只允许 service-secret；
- [ ] Gateway 继续阻断 `/internal/**`；
- [ ] token 至少 256 bit；
- [ ] 数据库只存 token hash；
- [ ] token 可过期和撤销；
- [ ] 不把 JWT 放 URL；
- [ ] 不按递增 ID 匿名访问。

## 24.3 浏览器隔离

- [ ] 使用 iframe，不用 `v-html`；
- [ ] 默认不加 `allow-same-origin`；
- [ ] `referrerpolicy=no-referrer`；
- [ ] File Server 设置 CSP；
- [ ] `X-Content-Type-Options=nosniff`；
- [ ] 最终使用独立 preview origin；
- [ ] preview 域不共享后台 Cookie；
- [ ] preview 域禁止影响后台 Service Worker scope；
- [ ] 外链能力按业务调整 CSP，而不是默认完全开放。

当前示例 CSP 为了兼容常见静态包允许 `unsafe-inline`、`unsafe-eval` 和 HTTPS 外链，属于兼容模式。若网页包来源不可信，应提供“严格模式”：禁用外链、`unsafe-eval`、弹窗和下载。

---

## 25. 并发、性能与容量

### 25.1 解析并发

初始建议：

```text
单实例同时解析：2
调度批次：10
租约：10 分钟
失败重试：30s / 120s / 600s / 3600s
```

当前 Dispatcher 示例顺序处理。生产可用固定大小线程池，但必须先抢数据库租约，并限制并发，不能对每个 ZIP 无界 `@Async`。

### 25.2 数据库批量写

示例逐条 insert 便于展示。网页包数千文件时，应将 Entry Mapper 改为每批 200～500 条批量插入，减少数据库往返。

### 25.3 MinIO

每个文件一个对象方便静态访问，但大量小文件会增加 MinIO 元数据压力。容量估算应同时考虑：

```text
原始 ZIP 存储
+ 派生总大小
+ staging 失败残留
+ 数据库 entry 行数
```

建议监控：

- queued/processing/failed package 数；
- 单包文件数和解压比；
- 解析耗时 P95/P99；
- MinIO PUT/GET 错误率；
- Range 请求量；
- staging 残留字节；
- session 创建与过期数量。

---

## 26. 删除、版本与缓存规则

### 26.1 同一内容复用

现有物理上传按 SHA-256 与大小秒传复用 `file_resource`。网页包以 `source_resource_id` 唯一，因此相同物理 ZIP 只解析一次。

### 26.2 新版本

逻辑文件上传新版本后：

```text
file_manage_entry.current_version_id 改变
  -> Manager 获取新的 fileResourceId
  -> prepare 创建/复用新 package
  -> 老 session 仍指向老 package，直到短时过期
```

如果业务要求版本切换后立即失效，需要 Manager 调内部接口撤销旧 package 的 session。

### 26.3 永久删除

永久删除原始资源前应检查：

- 是否仍被任何 file_manage_version 引用；
- 对应 web package 是否仍有未过期 session；
- 将 package 置 `DELETING`；
- 写持久化 prefix cleanup task；
- 删除 entry 清单；
- 最后删除 package。

不要直接级联删除数据库后遗留 MinIO 派生对象。

### 26.4 缓存

由于 URL token 每个会话不同：

- HTML：建议 `private, max-age=0` 或很短；
- 哈希静态资源：可 `private, max-age=300`；
- 第一版统一 private 5 分钟较简单；
- session 过期后 File Server 必须拒绝，即使浏览器本地缓存可能继续显示已加载内容。

---

## 27. 独立预览域升级

生产推荐：

```text
admin.example.com
preview.example.com
```

更高兼容性：

```text
{token}.preview.example.com
```

Gateway 根据 Host 提取 token，将：

```text
GET https://{token}.preview.example.com/assets/app.js
```

内部转为：

```text
GET /dms-file-server/web-previews/{token}/assets/app.js
```

这样 ZIP 内：

```text
/assets/app.js
fetch('/config.json')
new Worker('/worker.js')
```

均正常工作。

安全要求：

- preview 域 Cookie Domain 不得设置为 `.example.com`；
- admin token 不进入 preview 域；
- preview 响应不允许设置后台 Cookie；
- wildcard DNS 与 TLS 证书；
- 限制允许的 Host 格式；
- 防止 Host Header 注入；
- CSP 的 `connect-src` 与 `frame-src` 按业务收紧。

---

## 28. 测试方案

## 28.1 ZIP 测试样本

至少准备：

1. 根目录 `index.html` + CSS + 图片；
2. 唯一顶层目录 + `index.html`；
3. 多 HTML；
4. 动态 JS `fetch('./data.json')`；
5. 嵌套 iframe；
6. WOFF2；
7. MP3 和 MP4 Range；
8. 没有 HTML；
9. `../../evil.html`；
10. `C:\evil.html`；
11. `a.js` 与 `A.js` 冲突；
12. 超 5000 文件；
13. 单文件超限；
14. 总大小超限；
15. 极高压缩比；
16. 加密 ZIP；
17. 损坏 ZIP。

## 28.2 后端单元测试

建议：

```text
WebPackagePathUtilsTest
WebPreviewMimeUtilsTest
WebPreviewTokenUtilsTest
ZipWebPackageExtractorTest
FileWebPackageServiceTest
FileWebPreviewServiceTest
FileWebPreviewControllerRangeTest
GatewayAuthenticationFilterWebPreviewTest
```

验证：

- token hash 恒定时间比较；
- 过期 token 404/401；
- POST 预览路径不匿名；
- internal 路径仍 404；
- 越权 entry 无法创建 session；
- current version 与 package source 不一致时拒绝；
- 200、HEAD、206、416 响应头正确。

## 28.3 前端测试

验证：

- ZIP 行才显示“网页预览”；
- 点击后只传 entry ID；
- QUEUED/PROCESSING 持续轮询；
- FAILED 展示 i18n 错误并可重试；
- READY 自动建 session；
- 多入口切换重签 token；
- 页面卸载停止轮询；
- 到期前续签；
- 刷新、返回、全屏可用；
- iframe 脚本无法访问 admin-web DOM/storage。

## 28.4 命令

后端实际实施后，在 `D:\xiaxing\dms\project\plt-spzx`：

```bash
mvn -pl plt-server/plt-file-server -am test
mvn -pl plt-server/plt-manager-server -am test
mvn -pl plt-server/plt-gateway-server -am test
```

前端实际实施后，在 `D:\xiaxing\cli\io`，只使用 pnpm：

```bash
pnpm eslint packages/platform/admin-web/src/apis/file-web-preview \
  packages/platform/admin-web/src/views/file-preview \
  packages/platform/admin-web/src/views/file-management/components/file-table --fix
```

然后调用 admin-web scoped verify skill，并执行工程已有构建命令。必须达到 ESLint 0 error。

---

## 29. 分阶段实施顺序

### 阶段 A：数据库与 File Server 解析

1. 备份数据库；
2. 确认 V7 migration；
3. 新增 package/entry/session 表；
4. 新增类型、Mapper 与 XML；
5. 扩展 FileStorage；
6. 完成 ZIP 路径工具与 extractor；
7. 完成持久化 dispatcher；
8. 用 MinIO 验证派生对象与 READY 原子发布。

### 阶段 B：File Server 资源服务

1. opaque token；
2. session；
3. GET/HEAD；
4. MIME；
5. Range/416；
6. CSP 与安全头；
7. session 清理。

### 阶段 C：Manager 编排

1. 公共 DTO/VO 放 `plt-model`；
2. 扩展 Feign；
3. 强化逻辑文件校验；
4. prepare/status/session；
5. 验证当前版本一致性；
6. 后端权限测试。

### 阶段 D：Gateway

1. 严格 token path 正则；
2. 只放行 GET/HEAD；
3. 验证 `/internal/**` 仍被阻断；
4. 验证 token 过期；
5. 后续部署独立域。

### 阶段 E：admin-web

1. API 与类型；
2. 文件列表 ZIP 操作；
3. 预览路由；
4. composable；
5. iframe 页面；
6. i18n；
7. 真实浏览器端到端验证。

### 阶段 F：生命周期

1. prefix cleanup task；
2. 源资源永久删除联动；
3. 版本切换 session 策略；
4. 监控指标；
5. 容量与限流。

---

## 30. 逐文件修改清单

## 30.1 `D:\xiaxing\dms\project\plt-spzx`

### 必改

- `plt-server/plt-manager-server/src/main/resources/db/migration/V7__create_file_web_preview_tables.sql`
- `plt-model/src/main/java/com/pimc/spzx/model/dto/fileServer/*`
- `plt-model/src/main/java/com/pimc/spzx/model/vo/fileServer/*`
- `plt-model/src/main/java/com/pimc/spzx/model/dto/file/CreateWebPreviewSessionDto.java`
- File Server 第 7 章所列新增文件；
- `FileStorage.java`
- `MinioFileStorage.java`
- `FileResourceInternalClient.java`
- `VFileEntryManagement.java`
- `VFileEntryManagementImpl.java`
- Manager 新增 `FileWebPreviewService/Impl/Controller`
- `GatewayAuthenticationFilter.java`

### 配置确认后改

- Nacos `file-server.yaml`
- 网关 preview host/route 配置
- 独立域 DNS/TLS

### 当前第一版不需要修改

- 根 `pom.xml`
- `plt-file-server/pom.xml`

因为使用 JDK `ZipInputStream`，无需新依赖。

## 30.2 `D:\xiaxing\cli\io`

### 必改

- `packages/platform/admin-web/src/apis/file-web-preview/index.ts`
- `packages/platform/admin-web/src/apis/file-web-preview/index.type.ts`
- `packages/platform/admin-web/src/views/file-preview/**`
- `packages/platform/admin-web/src/views/index.ts`
- `packages/platform/admin-web/src/router/modules/management-module.ts`
- `packages/platform/admin-web/src/views/file-management/components/file-table/file-table.vue`
- `packages/platform/admin-web/src/views/file-management/components/file-table/file-table.ts`
- `packages/platform/admin-web/src/views/file-management/components/file-table/composables/use-grid.ts`
- 新增 `composables/use-file-web-preview.ts`
- `i18n/langs/zh-CN/index.json`
- `i18n/langs/en-US/index.json`

### 配置确认后改

当前 `.env.production` 缺少 `VITE_FILE_SERVER`，而 `.env.development` 已有。生产构建前必须补：

```dotenv
VITE_FILE_SERVER=dms-file-server
```

`.env`、POM、package.json、pnpm-lock.yaml 等基础设施文件不能在普通开发中未经确认写盘。

---

## 31. 验收清单

### 上传与绑定

- [ ] 复用现有 SHA-256、秒传、分片和断点恢复；
- [ ] 上传成功后存在当前 `file_manage_version`；
- [ ] 前端不直接预览尚未绑定的 `resourceId`。

### 解析

- [ ] prepare 幂等；
- [ ] 多实例只有租约持有者解析；
- [ ] 应用重启后 QUEUED 可恢复；
- [ ] 路径穿越被拒绝；
- [ ] 文件数、单文件、总大小、压缩比均受限；
- [ ] 失败 staging 被清理；
- [ ] READY 发布原子可见；
- [ ] 多 HTML 入口正确返回。

### 权限

- [ ] 外部接口只传 fileEntryId；
- [ ] Manager 只使用当前版本；
- [ ] 没有 `file-management:view` 时拒绝；
- [ ] 内部接口无法通过 Gateway 调用；
- [ ] token 不可枚举、只存 hash、会过期；
- [ ] POST 预览资源路径不匿名。

### 资源

- [ ] HTML 为正确 Content-Type；
- [ ] CSS/JS/字体/图片正常；
- [ ] MP3/MP4 返回 206；
- [ ] HEAD 不返回正文；
- [ ] 无效 Range 返回 416；
- [ ] 不存在资源返回 404；
- [ ] CSP、nosniff、referrer policy 生效。

### 前端

- [ ] 只有 ZIP 显示网页预览；
- [ ] 列表和 composable 遵守平台组件与 API 层约束；
- [ ] API 列表使用 shallowRef；
- [ ] 用户文本均 i18n；
- [ ] iframe 不使用 v-html；
- [ ] 页面卸载无残留轮询；
- [ ] 多入口、刷新、全屏、返回正常；
- [ ] ESLint 0 error；
- [ ] admin-web verify 通过。

---

## 32. 最终建议

针对当前代码，最稳妥的落地边界是：

```text
admin-web：交互和 iframe
Manager：Entry/Version/权限/编排
File Server：ZIP/MinIO/Session/静态资源/Range
Gateway：严格匿名 token 路径
```

不要让前端自行解压复杂站点，也不要将 ZIP 内 HTML 注入后台 DOM；不要公开递增资源 ID；不要在应用本地目录长期保存解压文件；不要使用无持久化的无界异步任务。

第一版先完成路径式预览并明确相对路径契约；若要完整运行包含根绝对路径、复杂 SPA、Worker、嵌套同源 iframe 的网页包，再将资源入口升级到独立 preview origin。这条演进路线不需要推翻数据库、解析器、Manager 编排或前端页面，只需替换预览 URL 生成和网关路由方式。
