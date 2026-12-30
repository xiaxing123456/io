# Apache Karaf 常用命令与插件排查

看到 `karaf@root()>`，说明已经进入 **Apache Karaf 控制台**。在这里可以查 OSGi 插件（Bundle）、看日志、检查服务注册，也可以单独更新一个插件，不必每次都重启整个容器。

本文以 **Karaf 4.4.5** 为例。以下命令直接在 `karaf@root()>` 后输入，不用复制提示符，也不需要在 PowerShell 或 Bash 里执行。`bundle:`、`log:`、`service:` 是命令的作用域，冒号后面是具体操作。

## 一、启动后先找自己的插件

将 `demo` 换成插件名称中的关键词：

```shell
bundle:list | grep -i demo
```

假设得到以下结果（仅展示关键列）：

```text
ID  | State  | Lvl | Version        | Name
256 | Active | 80  | 1.0.0.SNAPSHOT | demo-plugin
```

第一列 `256` 是当前容器分配的 **Bundle ID**，`80` 是启动级别，不是 ID。下文所有 `256` 都要替换成实际 ID。重装插件或重建容器后，先重新查询。

### 1.1 常用命令速查

| 想查什么 | 命令 |
| --- | --- |
| 当前插件列表 | `bundle:list` |
| 按符号名称查插件 | `bundle:list -s \| grep -i demo` |
| 包括低启动级别的 Bundle | `bundle:list -t 0` |
| 指定插件为什么没启动 | `bundle:diag 256` |
| 哪些 Bundle 有待诊断的问题 | `bundle:diag` |
| 插件的清单和包版本要求 | `bundle:headers 256` |
| 插件提供了哪些服务 | `bundle:services 256` |
| 插件正在使用哪些服务 | `bundle:services -u 256` |
| 最近的错误日志 | `log:display -l ERROR -n 100` |
| 最近一次记录的异常堆栈 | `log:exception-display` |
| 实时日志 | `log:tail` |

如果按名称查不到，先执行 `bundle:list -t 0 -s` 查看符号名称，再用 `bundle:list -t 0 -u` 按 JAR 名称或 Maven 坐标查找。仍然没有对应条目时，先核对插件是否部署到了当前容器，而不是尝试重启一个猜出来的 ID。

### 1.2 怎么看 State

| 状态 | 含义 | 下一步 |
| --- | --- | --- |
| `Installed` | 已安装，尚未完成依赖解析 | 执行 `bundle:diag 256`，看缺哪个包或版本 |
| `Resolved` | 依赖已解析，当前未运行 | 确认是否应该启动；Fragment 依附宿主，通常停在这里 |
| `Starting` | 正在启动 | 如果长时间不变，结合诊断和日志检查等待项 |
| `Active` | Bundle 已启动 | 如果业务不可用，继续查服务注册和接口端点 |
| `Stopping` | 正在停止 | 如果长时间不变，检查停止阶段的日志 |

::: tip 为什么 Active 了，接口还是 404？
`Active` 说明 Bundle 已启动，不代表 Blueprint 已完成 Bean 初始化，也不代表 REST 接口已注册。先查服务和端点，再决定是否需要重启。
:::

## 二、查看日志和异常

### 2.1 还原一次请求的现场

先查看近期记录，再实时跟踪：

```shell
log:display -n 100
log:display | grep -i demo
log:exception-display
log:tail
```

启动 `log:tail` 后，在另一个窗口复现一次问题，记下请求时间和关联 ID。按 `Ctrl+C` 停止跟踪，返回控制台。`log:exception-display` 取的是最近一次记录的异常，可能来自其他插件；要对照时间、线程和类名判断。

如果用 `grep` 只看到了异常标题，去掉过滤查看上下文。堆栈中的 `Caused by` 行不一定包含插件名。

### 2.2 临时打开某个包的 DEBUG 日志

把 `com.example.demo` 换成实际日志记录器名称或 Java 包名。先查原配置：

```shell
log:get ALL
log:get com.example.demo
```

在 Log4j2 环境中，单查一个包名可能返回从上级继承的生效级别。先在 `log:get ALL` 中核对是否有该名称的独立配置，必要时对照日志配置文件。记下原来是否单独设置过级别及其原值，再开启 DEBUG：

```shell
log:set DEBUG com.example.demo
log:tail
```

复现结束后按 `Ctrl+C`。如果原先显式设置了级别，就恢复原值；如果原先继承上级配置，用下面的命令撤销临时设置：

```shell
log:set DEFAULT com.example.demo
```

不要为了排查一个插件就把整个容器切到 DEBUG。对外分享日志前，先去掉令牌、用户信息和业务数据。

## 三、排查依赖和服务

### 3.1 插件停在 Installed，提示缺包

```shell
bundle:diag 256
bundle:headers 256
package:imports -b 256
```

先从 `bundle:diag` 找缺失的包名，再从 `bundle:headers` 的 `Import-Package` 确认版本范围。`package:imports` 用 **`-b`** 按 Bundle ID 筛选；尚未完成解析时，不能只依赖已建立的包关联来判断缺少什么。

例如报错指向 `com.example.api`，可以查谁导出了这个包，以及目标类在哪个 Bundle 中：

```shell
package:exports -p com.example.api
bundle:find-class com.example.api.OrderService
```

如果插件要求 `[2.0,3.0)`，表示接受 `2.0` 及以上、但低于 `3.0` 的版本。即使能找到这个类，提供方只导出了 `1.9` 或 `3.0`，也不满足要求。**类存在、包已导出、版本匹配是三个不同的检查项。**

### 3.2 插件是 Active，但提示服务不可用

以 `com.example.api.OrderService` 为例，用实际接口全限定名替换：

```shell
service:list com.example.api.OrderService
bundle:services 256
bundle:services -u 256
```

- `service:list`：整个容器中有没有注册该接口的服务。
- `bundle:services`：这个 Bundle 向外提供了什么。
- `bundle:services -u`：这个 Bundle 当前实际使用了什么，不是全部声明过的依赖。

没有注册记录时，查**提供方**的 Bundle 状态和初始化日志。已有注册记录但调用方仍拿不到服务时，核对引用的接口、服务属性过滤条件和包版本。

### 3.3 插件是 Active，但 REST 接口返回 404

使用 Apache CXF 的项目可以先检查当前容器是否提供端点查询命令：

```shell
help | grep -i cxf
```

如果有 `cxf:list-endpoints`，执行：

```shell
cxf:list-endpoints -f
```

| 观察结果 | 优先检查 |
| --- | --- |
| 没有 `cxf:` 命令 | 当前容器是否安装了 CXF 命令扩展，不能据此判定接口没有注册 |
| 没有预期端点 | 检查 Blueprint 初始化日志、依赖服务、JAX-RS 服务装配和所在的 CXF Bus |
| 端点已启动 | 对照实际请求的端口、代理前缀、端点地址、类和方法上的 `@Path` 以及 HTTP 方法 |

如果报错的是 JS、CSS 或 HTML 等静态资源，优先检查静态资源映射和打包内容，不要把它当作 REST 端点排查。

## 四、重启、更新和刷新有什么区别

| 目的 | 命令 | 实际行为 |
| --- | --- | --- |
| 启动已停止的普通 Bundle | `bundle:start 256` | 启动当前已安装的版本 |
| 暂停插件 | `bundle:stop 256` | 停止插件，依赖它的服务可能暂时不可用 |
| 重新初始化插件 | `bundle:restart 256` | 停止再启动，**不会主动读取新 JAR** |
| 加载重新打包的插件 | `bundle:update 256` | 从更新位置读取 Bundle 内容 |
| 重新建立包依赖关系 | `bundle:refresh 256` | 刷新依赖绑定，可能连带影响其他 Bundle |

### 修改 Java 代码后，为什么重启插件没生效？

先查容器会从哪里读取更新，再检查目标 Bundle 的清单：

```shell
bundle:list -u --no-ellipsis
bundle:headers 256
```

按 ID 找到对应行。在 Karaf 4.4.5 中，`bundle:list -l` 和 `bundle:list -u` 显示的是同一个位置：清单中有 `Bundle-UpdateLocation` 时优先使用它，没有时才回退到安装位置。要确认最初的安装来源，还需对照部署配置，不能靠比较这两个选项判断。

若位置以 `mvn:` 开头，核对坐标、版本和容器实际解析到的制品；若以 `file:` 开头，核对目标文件。仅在工程的 `target` 目录里生成了新 JAR，并不代表容器已经拿到了它。

确认目标 ID 和更新来源都正确后，在本地开发环境执行：

```shell
bundle:update 256
```

再用 `bundle:list`、`bundle:services 256` 和日志检查启动结果，最后验证本次修改的实际行为。相同 `SNAPSHOT` 版本号不能证明加载的是新代码。

::: warning 操作范围
更新、停止和刷新都可能影响依赖插件。共享环境先确认影响范围和恢复方式，不要把 `refresh` 当成每次更新都要执行的步骤。
:::

## 五、查看配置、版本和命令帮助

### 5.1 只读查看配置

先列出配置标识（PID），找到目标后再查对应配置。下面第二条以 `com.example.demo` 为例：

```shell
config:list -s | grep -i demo
config:list "(service.pid=com.example.demo)"
```

`-s` 只显示 PID。完整配置可能含密码或连接信息，不要直接粘贴到工单或聊天中。

### 5.2 确认容器和 Java 版本

```shell
system:version
system:property java.version
system:property karaf.home
system:property karaf.base
```

同时开着多个本地插座时，先看 `karaf.base`，确认操作的是哪个实例。启动日志中的 `Listening for transport dt_socket at address: 5005` 表示 JVM 正在监听调试端口，`5005` 不是业务 HTTP 端口。

### 5.3 查命令和退出

```shell
help | grep bundle:
bundle:list --help
log:display --help
```

在控制台输入 `bundle:` 后按 `Tab` 可以查看候选命令。不同发行包安装的扩展不同，命令和选项以当前控制台的帮助为准。

如果确实要关闭**整个本地 Karaf 实例**，使用 `system:shutdown` 并按提示确认。如果只是想退出实时日志，用 `Ctrl+C` 即可。
