# 03 · LIMS 支撑模块

> 参考地图，非事实基准；存在不可避免的事实偏差，与代码冲突以代码为准。
> 核对基线：2026-12-03。路径根：`ruoyi-modules/ruoyi-lims/src/main/java/org/dromara/lims/`。
> 回归测试统一在 `src/test/java/org/dromara/lims/<包名>/`；本文件只写定位与结构，不写业务规则。

## 3.1 pzgl — 配置管理（203 文件）

**范围**：`pzgl/`（controller、service、mapper、domain、enums、trans）
**职责**：检验主数据与配置中心：样品来源 / 类型 / 采样点、检验项目、制样方法与拆分规则、班次、登记模板与自动下样规则、检品配置、标签模板、QC 规则、业务规格（版本化限值）。
**核心入口**：
- `pzgl/service/PzglSampleConfigResolver.java` — 检品配置唯一解析口径（`allowedMethodIds` / `configuredTestItemIds`）
- `pzgl/service/IPzglQcRuleService.java` — QC 规则判定数据源（jcgl / ypgl 共用）
- `pzgl/service/IPzglSpecificationService.java` — 业务规格限值 `resolve()`
- `pzgl/service/impl/PzglSpecificationServiceImpl.java` — 规格发布走 `quality.command.MasterCommandService` 命令幂等，**不走 warm-flow**
- `pzgl/service/impl/PrepareMethodMatcher.java` — 制样方法匹配（越具体越优先，纯静态可单测）
- `pzgl/trans/*` — 7 个翻译器，被全模块 VO 的 `@Translation` 复用
**依赖**：被 jcgl(17 处)、ypgl(14)、zzgl(9)、wtgl(6)、zsk(5)、zlgl(4) 读取；反向读 zsk 方法、ypgl 制样事实；无审批流。
**坑**：自动下样"规则在 pzgl、执行在 ypgl"（`PzglAutoSamplingRule` vs `ypgl/task/YpglAutoSamplingDispatchJob`）；`production_shift` 可能存名称而非 ID；Lambda 条件传 null 会渲染为 `field = NULL`（`PzglQcRuleServiceImpl` 内有规避）。
**深挖**：`docs/design/2026-11-17-lims-sample-config-impl-plan.md`

## 3.2 zsk — 知识库（99 文件）

**范围**：`zsk/`（controller、service、mapper、domain、enums、utils）
**职责**：检测标准、检测方法（标准 / 企业 / 自定义）及其子配置（项目、分析项、环境字段、设备类型、试剂、样品类型、步骤）、采样方法、方法流程申请（4 类）。
**核心入口**：
- `zsk/controller/ZskDetectMethodController.java` — 方法主档与子配置
- `zsk/service/impl/ZskDetectMethodServiceImpl.java` — `queryAvailableMethodIdsByTestItems`（ypgl / wtgl 选方法统一入口）
- `zsk/utils/ZskMethodProjectResolver.java` — 方法→项目解析（jcgl 多处使用）
- `zsk/service/impl/ZskMethodFlowApplyServiceImpl.java` — 4 条 flowCode 的提交与事件回调
**依赖**：被 jcgl(19)、zzgl(8)、pzgl(6)、ypgl(5)、wtgl(4)、device(2) 读取；反向读 pzgl 项目、device 设备类型。
**坑**：4 条 flowCode 以字符串写在 `@EventListener(condition=...)`，新增申请类型必须同步两处注解；分析项 / 环境字段的校验分散在两个 ServiceImpl。
**深挖**：—

## 3.3 device — 设备管理（318 文件）

**范围**：`device/`（controller、service、service/support、supports、task、enums、mapper、domain）
**职责**：设备全生命周期：台账 / 采购 / 验收 / 领用 / 校准 / 期间核查 / 保养 / 盘点 / 维修 / 报废 / 使用日志与利用率。
**核心入口**：
- `device/service/impl/DeviceLedgerServiceImpl.java` — `createFromAcceptance` / `checkDeviceUsable` / `updateDeviceStatus` / `resolveByScanContent`
- `device/service/support/DevicePlanningEligibilityEvaluator.java` — 排产可用性判定（jcgl 候选设备共用）
- `device/service/support/DeviceAppAccessService.java` — App 读 / 办 / 授权三权分离
- `device/service/impl/DeviceIntermediateCheckTaskServiceImpl.java` — 期间核查任务与停用锁
- `device/service/impl/DeviceStocktakingDiffServiceImpl.java` — 盘点差异处置
- `device/task/*` — 校准到期、期间核查派发、保养派发
**依赖**：被 app(20)、jcgl(5)、hjgl(2)、workload、dashboard 使用；反向读 sjhc 供应商、pzgl 项目、zsk 方法；4 条流程（`device_purchase` / `device_receive_request` / `device_scrap_approve` / `device_stocktaking_approve`）。
**坑**：期间核查 `intermediateCheckBlocked=BLOCKED` 优先于设备状态，设备"正常"也可能排不进计划；多计划并发激活依赖 Mapper 行锁，漏锁会产生重叠计划。
**深挖**：`docs/2026-10-21-device-app-lifecycle.md`、`docs/2026-10-23-device-department-authority.md`、`docs/lims-device-integration-guide.md`

## 3.4 sjhc — 试剂耗材（204 文件）

**范围**：`sjhc/`（controller、service、listener、dubbo、enums、mapper、domain）
**职责**：试剂主数据、供应商、双仓库存与批次、采购 / 入库 / 领用 / 出库 / 调拨 / 盘点、预警规则、标准溶液、化验开始后的试剂消耗。
**核心入口**：
- `sjhc/service/impl/SjhcOutboundServiceImpl.java` — 出库流程 + `consumeForAssay` 实验消耗
- `sjhc/service/impl/SjhcStorageServiceImpl.java` / `SjhcRequisitionServiceImpl.java` / `SjhcStockCheckServiceImpl.java` / `SjhcTransferServiceImpl.java`
- `sjhc/service/impl/SjhcInventoryBatchServiceImpl.java` — 行锁 + 分布式锁防超扣
- `sjhc/listener/AssayConsumeListener.java` — 监听 `AssayStartedEvent`，AFTER_COMMIT 按批次 FIFO 扣实验室仓
- `sjhc/dubbo/SjhcProcurementQueryServiceImpl.java` — 对外 Dubbo（workflow 采购审批 SpEL 调用）
**依赖**：被 device（采购 / 验收）、jcgl（试剂计划）、dashboard 读取；流程 7 条（`sjhc_*`）。
**坑**：化验消耗在事务提交后独立执行，失败只记日志、不回滚化验开始；批次扣减同时有行锁与分布式锁，改逻辑必须两套都保留。
**深挖**：—

## 3.5 zzgl — 人员资质与培训（234 文件）

**范围**：`zzgl/`（controller、service、service/support、task、enums、mapper、domain）
**职责**：人员 / 企业资质与续期、资质体系文件、人员授权、岗位授权、培训计划 / 记录 / 参与人 / 评估 / 修订、能力评价、人员监督。
**核心入口**：
- `zzgl/service/impl/ZzglPersonAuthorizationServiceImpl.java` — `isAuthorizedForItemMethod` / `selectAuthorizedDetectMethodIds`（jcgl 化验人员门禁）
- `zzgl/service/impl/ZzglPostAuthorizationServiceImpl.java` — 岗位→项目 / 方法范围
- `zzgl/service/impl/ZzglTrainingPlanServiceImpl.java` — 培训计划（warm-flow）
- `zzgl/service/impl/ZzglSkillAssessServiceImpl.java` + `zzgl/service/support/AssessLimitRule.java`
- `zzgl/service/impl/ZzglSupervisionRecordServiceImpl.java` — 监督与整改
- `zzgl/task/*` — 8 个 SnailJob（评价到期、授权 / 证书到期、续期生成、监督到期）
**依赖**：jcgl(3) 调用人员授权；读 pzgl(9) 项目、zsk(8) 方法；Dubbo 引用最多（User / Post / Config / SysMessage / SerialNumber / File / Dept / Workflow）。
**坑**：企业资质续期与人员资质续期是两套高度相似的类名，改错一边常见；定时任务幂等依赖 system 端去重与草稿预检，通知失败只记日志。
**深挖**：`docs/2026-10-15-lims-cma-personnel-competence-implementation.md`、`docs/2026-10-16-lims-zzgl-person-renewal.md`

## 3.6 zlgl — 质量体系（185 文件）

**范围**：`zlgl/`（controller、service、task、constant、enums、mapper、domain）
**职责**：质量事件（OOS / OOT / QC 失控）、事件调查、根因分析、CAPA 与有效性监控、内审、管理评审、调查清单模板。
**核心入口**：
- `zlgl/service/ZlglQcEventService.java` — **jcgl 唯一调用的对外服务**（QC 失控立案 / 去重）
- `zlgl/service/impl/ZlglQualityEventServiceImpl.java` / `ZlglQualityEventInvestigationServiceImpl.java` / `ZlglQualityCapaServiceImpl.java`
- `zlgl/service/impl/ZlglCapaMonitoringServiceImpl.java` — CAPA 监控轮次、冻结快照、有效性审批
- `zlgl/service/impl/ZlglAuditPlanServiceImpl.java` / `ZlglMgmtReviewPlanServiceImpl.java` — 内审 / 管评
- `zlgl/task/CapaMonitoringStatisticJob.java` — 每日统计不可变事实账本
**依赖**：jcgl(5)、wtgl(2)、app(3) 调用；反向读 jcgl 结果与 `QcJudgeService`、pzgl QC 规则、ypgl 子样；4 条流程（`capa_*` / `zlgl_*`）。
**坑**：zlgl ↔ jcgl 双向往来，调查通过后要通知 jcgl 重测，构造环用 `@Lazy` 打断；CAPA 监控轮次状态机极绕，历史 / 失败 / 归档轮次严禁混入新事实，并发撤销时草稿轮次不得复用。
**深挖**：`docs/design/2026-11-02-lims-qc-capa-business-flow.md`、`docs/2026-10-15-zlgl-internal-audit.sql`

## 3.7 khgl — 客户与委托单位（32 文件）

**范围**：`khgl/`（controller、service、wechat、properties、dubbo、domain）
**职责**：小程序客户与微信身份、委托单位台账（只停用 / 启用、不删除）。
**核心入口**：
- `khgl/controller/LimsCustomerController.java` / `LimsEntrustUnitController.java`
- `khgl/service/impl/LimsCustomerWechatServiceImpl.java` — `getOrRegisterByOpenid`（并发靠 openid 唯一索引冲突后回查）
- `khgl/dubbo/RemoteCustomerServiceImpl.java` — 被 `ruoyi-auth` 的 `XcxAuthStrategy` 调用
- `khgl/wechat/WechatAccessTokenService.java` — access_token 缓存
**依赖**：被 htgl、wtgl、xcx、ypgl 读取；向 auth 暴露 `IRemoteCustomerService`。
**坑**：AppSecret / 公钥严禁下发前端，请求 / 响应公钥分两套且带 version，配置错版本会静默解密失败。
**深挖**：—

## 3.8 htgl — 检测合同（12 文件）

**范围**：`htgl/`（controller、service、enums、domain）
**职责**：检测合同主体与附件、三级评审（班长 → 主任 → 技术负责人），批准后同事务生成委托草稿。
**核心入口**：
- `htgl/controller/HtglContractController.java`
- `htgl/service/impl/HtglContractServiceImpl.java` — 唯一服务类：编号 / 流程 / 附件 / 建委托草稿
**依赖**：workflow `htgl_contract_review`；khgl 委托单位；wtgl `IWtglEntrustmentService`（`@Lazy` 断环）；xcx 意向转合同（推测）。
**坑**：htgl ↔ wtgl 双向依赖；全部逻辑在一个 ServiceImpl，改动面大。
**深挖**：—

## 3.9 hjgl — 设施环境（56 文件）

**范围**：`hjgl/`（controller、service、task、enums、domain）
**职责**：检测区域与参数、环境记录、日常巡检、环境预警、外来人员登记。
**核心入口**：
- `hjgl/service/impl/HjglAreaServiceImpl.java` / `HjglEnvRecordServiceImpl.java`
- `hjgl/service/impl/HjglInspectionServiceImpl.java` — 复用 `device.supports.MaintenanceItemSupport`
- `hjgl/service/impl/HjglAlertServiceImpl.java` — 预警合并 + 受影响在检化验单
- `hjgl/service/impl/HjglVisitServiceImpl.java` — 外来人员状态机
- `hjgl/task/HjglNotifier.java` — 事务提交后通知
**依赖**：读 jcgl 化验单状态、device 巡检项支持；被 app 使用；无 workflow。
**坑**：预警合并靠 DB 生成列唯一键，并发撞键直接抛错让用户重试；区域参数逻辑删除后整组重建，历史对比依赖记录自带快照。
**深挖**：—

## 3.10 spot — 抽检（36 文件）

**范围**：`spot/`（controller、service、listener、support、enums、domain）
**职责**：从已完成化验单按"样品 × 项目"抽检：盲号、匿名子样、借备样、建抽检化验单、审核通过后偏差判定与处置台账。
**核心入口**：
- `spot/service/impl/SpotTaskServiceImpl.java`（1014 行）— 候选 / 建任务 / 取消 / 关闭 / 判定
- `spot/support/SpotJudge.java` — 相对 / 绝对偏差纯函数
- `spot/listener/SpotJudgeListener.java` — 监听 `JcglResultReviewPassedEvent`（AFTER_COMMIT，异常只记日志）
- `spot/service/impl/SpotLedgerServiceImpl.java` — 台账与处置结论
**依赖**：jcgl 化验单 / 结果 / 分析服务；ypgl 库存 / 借样 / 子样 / 标签；zsk 方法 / 试剂配方。
**坑**：建任务是跨三包的长事务（借样 + 匿名子样 + 化验单 + 试剂计划），失败面大；抽检化验单与普通化验单同表，判定走 at-least-once + 明细幂等。
**深挖**：`docs/design/2026-10-30-lims-spot-check-requirements.md`、`docs/design/2026-11-05-lims-spot-check-flow.md`、`docs/2026-11-11-lims-spot-check-business.md`

## 3.11 workload — 排班与工作量（65 文件）

**范围**：`workload/`（service、support、mapper、domain）
**职责**：方法定额、资源日历、人员资格、排产预览 / 确认、制样任务指派、执行轮次、设备使用核实。
**核心入口**：
- `workload/service/impl/SchedulingServiceImpl.java` — 预览不落库；确认时按固定锁序重验资格 / 容量 / 日历
- `workload/service/impl/EligibilityServiceImpl.java` — 授权 + 证书 + 证书要求三表合成判定
- `workload/service/impl/ResourceCalendarServiceImpl.java` / `PreparationTaskServiceImpl.java` / `ExecutionRoundServiceImpl.java`
- `workload/support/DuePolicy.java` — 期限优先级：明确检测承诺 > 报告承诺 > SLA > 无
**依赖**：jcgl / ypgl / device / zzgl；被这些包反向调用。
**坑**：**URL 不按包名**——Controller 挂在 `/jcgl/scheduling`、`/pzgl/workloadProfile`、`/ypgl/preparationTask`、`/zzgl/certificateRequirement`；并发正确性靠固定锁序 + DB 唯一键 + 版本令牌，新写路径必须遵守锁序。
**深挖**：`docs/lims-workload-a04-acceptance-handover.md`

## 3.12 quality — 质量分析（16 文件）

**范围**：`quality/analytics`、`quality/command`
**职责**：CRM / RPD / OOS 只读分析（不可变事实表）与通用主数据指令幂等。
**核心入口**：
- `quality/analytics/service/QualityAnalysisFactRecorder.java` — 提审事务内沉淀事实；写失败只记日志
- `quality/analytics/service/QualityAnalysisCalculator.java` — 无 Spring 依赖的纯函数
- `quality/analytics/service/impl/LimsQualityAnalyticsServiceImpl.java` / `quality/analytics/controller/LimsQualityAnalyticsController.java`
- `quality/command/MasterCommandService.java` — `clientCommandId` 幂等（被 pzgl / jcgl 主数据复用）
**依赖**：jcgl 结果与判定、pzgl 规格与质控限、ypgl QC 快照、wtgl；`LimsQualityAnalysisFactMapper extends DataPermissionMapper`。
**坑**：事实只增不改，统计口径修复只能补新事实；名字有误导——质量**事件**在 zlgl，`quality/command` 也不是质量业务。
**深挖**：—

## 3.13 dashboard — 工作台（13 文件）

**范围**：`dashboard/`（controller、service、mapper、domain/vo）
**职责**：PC 工作台聚合读模型：试剂 / 设备 / 采样 / 制样 / 化验统计、同环比、检测趋势、到期提醒、公告、委托拒收原因。
**核心入口**：
- `dashboard/service/impl/LimsDashboardServiceImpl.java` — 编排各业务统计并算同环比
- `dashboard/mapper/LimsDashboardMapper.java` + `resources/mapper/dashboard/LimsDashboardMapper.xml` — 多表统计 SQL
- `dashboard/controller/LimsDashboardController.java` — 5 个接口
**依赖**：sjhc / device / ypgl / jcgl 的统计服务；wtgl 受理判定明细；notice / user。
**坑**：指标口径分裂在 Mapper XML 与各业务统计方法两处；每次请求现算，无缓存。
**深挖**：—

## 3.14 rpt — 内报抽取（3 文件）

**范围**：`rpt/`（task、service、mapper）
**职责**：独立数据源 `rpt`，读视图 `v_rpt_inspection_daily`，写快照表；业务过滤全部在视图内。
**核心入口**：
- `rpt/task/RptInspectionResultDailyExtractTask.java` — SnailJob，参数为业务日
- `rpt/service/RptExtractWriter.java` — `delete + insert ... select` 同事务
- `rpt/mapper/RptExtractMapper.java` — `@DS("rpt")` + `@InterceptorIgnore(tenantLine, dataPermission)`
**依赖**：无 lims 内依赖。
**坑**：定时任务无租户上下文，必须显式忽略拦截器并逐租户循环；跨库一致性靠单条 `INSERT…SELECT` 与批次表，不能部分重试。
**深挖**：—

## 3.15 app — App / PDA 端（48 文件）

**范围**：`app/`（controller、service、domain、mapper）
**职责**：移动端接口层：工作台扫码、设备台账 / 中心 / 保养 / 期间核查 / 盘点、结果审核、质量事件、设施环境、接样。
**核心入口**：
- `app/service/impl/LimsAppWorkbenchServiceImpl.java` — 扫码分流（`DEV:` → 设备，否则样品标签）
- `app/service/impl/LimsAppDeviceCenterService.java` — 设备台账 / 资格 / 历史 / 流水边界
- `app/service/impl/LimsAppDeviceServiceImpl.java` — 使用起止、校准登记、维修
- `app/service/impl/LimsAppQualityServiceImpl.java` / `LimsAppResultReviewServiceImpl.java` / `LimsAppSamplingReceiptServiceImpl.java`
**依赖**：device（最重）、ypgl、jcgl、zlgl、hjgl、wtgl；Dubbo 用户 / 部门 / 本人任务。
**坑**：App 鉴权多在 Service 守卫（任务参与人 / 授权设备），不在 Controller 注解；同一动作常与 PC 共用命令服务，改动要回源命令。
**深挖**：`docs/2026-10-21-device-app-lifecycle.md`

## 3.16 xcx — 微信小程序端（54 文件）

**范围**：`xcx/`（controller、service、support、enums、domain）
**职责**：客户自助：送样意向、委托进度、报告调取、寄样、通知书 / 风险告知书；身份来自 `XcxLoginUser`，数据范围强制按 `unit_id`。
**核心入口**：
- `xcx/service/XcxCustomerContextService.java` — token → 微信身份 → 业务客户 → 委托单位
- `xcx/service/impl/XcxSampleIntentServiceImpl.java` — 意向提交 / 预检 / 确认（接 wtgl intake）
- `xcx/service/impl/XcxEntrustmentServiceImpl.java` — 委托进度（客户态多表现算）
- `xcx/service/impl/XcxReportServiceImpl.java` — 报告列表 / 下载（复用 bggl 门禁）
- `xcx/support/XcxReportDownloadAuditor.java` — `REQUIRES_NEW` 审计，先审计后出字节
**依赖**：wtgl（`wtgl.intake`）、khgl、bggl、pzgl、zsk、ypgl。
**坑**：客户态与进度百分比在 Service 现算，列表全量现算后内存分页（单页上限 20）；报告下载合规链任一环失败即中断，不能异步补记。
**深挖**：`docs/2026-11-06-lims-sampling-registration-alignment.md`

## 3.17 common — LIMS 公共能力（8 文件）

**范围**：`common/`（controller、service、utils）
**职责**：枚举字典、单位换算、职责分离、审批作者快照、审批 RPC 辅助。
**核心入口**：
- `common/controller/LimsDictController.java` + `common/service/impl/LimsDictServiceImpl.java` — 启动扫描 `BaseEnum` 建只读字典缓存
- `common/utils/MaterialUnitConverter.java` — 质量 / 体积换算（库存）
- `common/utils/MiningUnitConverter.java` — %、ppm、g/t、mg/kg、mg/L 换算（痕量结果）
- `common/utils/SeparationOfDutyChecker.java` — `ensureDistinct`（同步入口抛异常）/ `isSamePerson`（流程回调只告警）
- `common/utils/LimsApprovalAuthors.java` — 审批作者快照
- `common/WorkflowRpcHelper.java` — **全仓无调用方（死代码）**，勿当通用入口
**依赖**：被 jcgl(6)、ypgl(4)、wtgl(2)、sjhc(1)、zsk(1) 引用。
**坑**：字典启动时构建，新增枚举不重启不生效；职责分离两种模式不可互换；`WorkflowRpcHelper` 是死代码。
**深挖**：—

## 3.18 workflow（lims 内，2 文件）

**范围**：`workflow/`（仅两个翻译器）
**职责**：不是流程引擎；为前端翻译"当前审批人"与"是否可撤回"。
**核心入口**：
- `workflow/CurrentApproverTranslationImpl.java` — `TransConstant.BUSINESS_ID_TO_CURRENT_APPROVER`
- `workflow/CanWithdrawTranslationImpl.java` — `TransConstant.BUSINESS_ID_TO_CAN_WITHDRAW`
**依赖**：`RemoteWorkflowService`；被各业务 VO 的 `@Translation` 使用。
**坑**：翻译失败吞异常返回空 / false，列表显示"无审批人"而非报错，排查时别误判为流程配置问题。
**深挖**：—
