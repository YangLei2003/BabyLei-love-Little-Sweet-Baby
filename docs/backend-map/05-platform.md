# 05 · 平台服务与公共能力

> 参考地图，非事实基准；存在不可避免的事实偏差，与代码冲突以代码为准。
> 核对基线：2026-12-03。
> 路径根：gateway = `ruoyi-gateway/src/main/java/org/dromara/gateway/`；auth = `ruoyi-auth/src/main/java/org/dromara/auth/`；system 控制器 = `ruoyi-modules/ruoyi-system/src/main/java/org/dromara/system/controller/`；workflow = `ruoyi-modules/ruoyi-workflow/src/main/java/org/dromara/workflow/`；resource = `ruoyi-modules/ruoyi-resource/src/main/java/org/dromara/resource/`。以 `ruoyi-` 开头的写全仓库相对路径。

## 5.1 ruoyi-gateway（8080）

- `ruoyi-gateway/src/main/java/org/dromara/gateway/filter/AuthFilter.java` — Sa-Reactor 全局过滤器：登录校验、白名单、header / param 的 clientid 与 token 一致。
- `.../filter/ForwardAuthFilter.java` — 下游追加 `Same-Token`，配合各服务内 `SaServletFilter` 做内网隔离。
- `.../filter/WebCorsFilter.java`、`WebCacheRequestFilter.java`、`WebI18nFilter.java`、`GlobalLogFilter.java`、`BlackListUrlFilter.java`。
- 白名单属性：`.../config/properties/IgnoreWhiteProperties.java`（前缀 `security.ignore`，`@RefreshScope`）。
- 要点：白名单在 **Nacos** 的 `security.ignore.whites` 中维护；租户 id 由 token 携带，网关不做租户过滤。

## 5.2 ruoyi-auth（9210）

- `ruoyi-auth/src/main/java/org/dromara/auth/controller/TokenController.java` — `/login`（`@ApiEncrypt`）、`/logout`、`/register`、`/code`、`/binding/{source}`、`/tenant/list`、`/tenant/resolve`。
- `.../service/impl/{Password,Sms,Email,Social,Xcx}AuthStrategy.java` — 按 `grantType` 路由；密码登录用 `TenantHelper.dynamic` 切租户。
- `.../service/SysLoginService.java` — 租户校验、验证码、失败锁定、登录日志。
- `.../listener/UserActionListener.java` — 登录写在线记录、发登录日志、`RemoteUserService.recordLoginInfo`、推送欢迎消息。

## 5.3 ruoyi-system（9201）

入口在 `ruoyi-modules/ruoyi-system/src/main/java/org/dromara/system/controller/`：

| 能力 | 入口 |
|---|---|
| 用户 / 角色 / 部门 / 岗位 | `system/SysUserController`、`SysRoleController`、`SysDeptController`、`SysPostController` |
| 菜单 / 字典 / 参数 | `system/SysMenuController`、`SysDictTypeController` / `SysDictDataController`、`SysConfigController` |
| 租户 / 客户端 | `system/SysTenantController`、`SysClientController`、`SysAppMenuController`、`SysAppVersionController` |
| 消息 / 公告 / 序列号 | `SysMessageController`、`SysNoticeController`、`system/SysSerialNumberController` |
| 工种 | `work/SysWorkTypeController` |
| 监控 | `monitor/{SysOperlog,SysLogininfor,SysUserOnline,Cache}Controller` |

- 服务层要点：`SysUserServiceImpl` 对用户名 / 昵称 `@Cacheable`；`SysTenantServiceImpl` 负责租户套餐 / 字典 / 参数同步。
- Dubbo：18 个实现（用户 / 部门 / 角色 / 岗位 / 租户 / 客户端 / 配置 / 字典 / 权限 / 数据权限 / 日志 / 公告 / 社交 / 序列号 / 站内信 / 设备 / 任务选人 / 工种）。

## 5.4 ruoyi-workflow（9205）— warm-flow 引擎

**注意**：引擎是 Dromara warm-flow，不是 Flowable。所有相关 Bean 受 `@ConditionalOnProperty("warm-flow.enabled"=true)` 门控（`common/ConditionalOnEnable`）。

- 入口：`controller/FlwTaskController`（`/task`）、`FlwInstanceController`、`FlwDefinitionController`、`FlwCategoryController`、`FlwSpelController`。
- 门面：`service/WorkflowService` / `WorkflowServiceImpl`（业务方最常对接）；`service/impl/FlwTaskServiceImpl`（启动 / 办理 / 待办 / 退回 / 加签 / 转办）；`FlwInstanceServiceImpl`（实例 / 撤销 / 归档 / 作废）。
- 启动：HTTP `POST /workflow/task/startWorkFlow`（`StartProcessBo`）或 Dubbo `RemoteWorkflowService.startWorkFlow / startCompleteTask`。`businessId` 必填且唯一；后台系统发起需 `variables["ignore"]=true`（HTTP 入口会剥离该字段）。
- 办理：HTTP `/task/completeTask` 或 Dubbo `completeTask`；外部 HTTP 会清洗 `handler/flowStatus/ignore/ignoreDepute/ignoreCooperate`。
- 事件：`handler/FlowProcessEventHandler.java` 在**事务提交后**广播 `ProcessEvent` / `ProcessTaskEvent` / `ProcessDeleteEvent`（Spring Cloud Bus）；业务侧监听回写本地状态。
- 监听与规则：`listener/WorkflowGlobalListener`；`rule/common/SpelRuleComponent`；LIMS / AQ 专属规则在 `rule/lims/*`、`rule/aq/*`。
- Dubbo：`dubbo/RemoteWorkflowServiceImpl`、`RemoteOwnedTaskServiceImpl`。
- 受控审批：`service/support/LimsIndependentApprovalGuard.java` — LIMS 专属职责分离 / 防绕过守卫（flowCode 白名单、版本校验、禁止注入受保护变量）。
- 任务查询：`/task/pageByTaskWait`（category 必传）、`/task/listTaskWaitGroupCount`、`/task/pageByTaskFinish`、`/task/pageByTaskCopy`、`/task/getTask/{taskId}`、`/task/candidateUsers`、`/task/taskOperationUsers`；实例 `/instance/getInfo/{businessId}`、`/instance/flowHisTaskList/{businessId}`。

**坑**：流程库是独立数据源（`jp_server_workflow`），不能写跨库事务；事件 after-commit 可能跨服务，监听器必须幂等；`jcgl_result_review` 被禁止走通用 `completeTask`，必须走业务审核页。

## 5.5 ruoyi-resource（9204）

- `SysOssController` `/oss`（upload / download / list / delete）、`SysSmsController` `/sms/code`、`SysEmailController` `/email/code`。
- Dubbo：`RemoteFileService`、`RemoteSmsService`、`RemoteMailService`、`RemoteMessageService`（SSE / WS 推送）。
- 业务用法：前端上传拿 `ossId` → 业务表存 id → VO 用 `@Translation(type = TransConstant.OSS_ID_TO_URL, mapper = "ossId")`；后端取字节用 `RemoteFileService`。

## 5.6 ruoyi-common 常用能力

| 模块 | 一句话 | 最常打交道 |
|---|---|---|
| core | 基础模型 / 异常 / 工具 / 枚举 | `R<T>`、`ServiceException`、`BaseEnum`、`SpringUtils` |
| web | Web 公共配置 | `BaseController`、`GlobalExceptionHandler`、XSS、i18n |
| mybatis | ORM 增强 | `BaseEntity` / `TenantEntity`、`BaseMapperPlus<T,V>`、`PageQuery`、`TableDataInfo`、`@DataPermission` |
| redis | Redisson + 缓存 | `RedisUtils`、`CacheUtils`、`SequenceUtils` |
| satoken | 认证集成 | `LoginHelper`、`SaPermissionImpl`、`AuditContextHolder` |
| security | 服务内安全 | Same-Token、`/app/**` 仅 SYS_USER、APP 白名单 |
| tenant | 多租户 | `TenantHelper`（get / dynamic / ignore）、`FlowListenerSupport` |
| translation | 序列化翻译 | `@Translation`、`TransConstant` |
| excel / oss / log / sse / websocket / encrypt / sensitive / idempotent / ratelimiter | 导出 / 存储 / 日志 / 推送 / 加解密 / 脱敏 / 防重 / 限流 | `ExcelUtil`、`OssFactory`、`@Log`、`SseMessageUtils`、`@ApiEncrypt`、`@Sensitive`、`@RepeatSubmit`、`@RateLimiter` |
| dubbo / bus / job / push / license | RPC / 事件总线 / SnailJob / 个推 / 许可 | `@DubboReference`、`RemoteApplicationEvent`、`@JobExecutor` |

**业务开发最短路径**：实体 → Mapper → Service → Controller → 权限注解 → `@Translation` → Excel；审批走 `RemoteWorkflowService` + `ProcessEvent` 监听。

## 5.7 ruoyi-api（Dubbo 接口清单）

- 暴露方：system（18）、workflow（2）、resource（4）、aq（4）、lims（2：`IRemoteCustomerService`、`ISjhcProcurementQueryService`）、study（实现 system 的 `RemoteCertificateTypeService`）。
- 消费热度：`RemoteUserService` 110、`RemoteSerialNumberService` 62、`RemoteDeptService` 50、`RemoteWorkflowService` 35、`RemoteFileService` 34、`RemoteSysMessageService` 21。
- 重要反向依赖：workflow → system（选人）与 aq（隐患回调）；auth → system / resource；lims → system / workflow / resource；study → system / aq。

## 5.8 其他服务

- `ruoyi-job`（9203）：SnailJob 执行器，承载 aq 的超时 / 检查任务与健康体检回写等。
- `ruoyi-gen`（9202）：代码生成，路由 `/tool/**`。
- `ruoyi-license`（9207）：许可证服务。
- `ruoyi-visual`：monitor、积木报表、SnailJob Server、Seata、Nacos。

## 5.9 平台层坑

- 工作流 Bean 受 `warm-flow.enabled` 门控，关闭后 `/workflow/**` 整体不存在。
- 流程事件是 after-commit，且可能跨服务；监听器必须自己幂等、捕获异常，租户用 `FlowListenerSupport.run`。
- 网关白名单只在 Nacos `security.ignore.whites` 改；业务选项接口不要加白名单，用 OR 权限注解。
- `script/nacos_dev/` 是离线副本，与线上有差异，配置以 Nacos 为准。
