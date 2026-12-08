# 07 · 任务 → 阅读路径

> 参考地图，非事实基准；存在不可避免的事实偏差，与代码冲突以代码为准。
> 用法：先明确任务属于哪一行，只打开"先读"列；"关联点"列是改之前必须确认的约束。路径根：`ruoyi-modules/ruoyi-lims/src/main/java/org/dromara/lims/`（另注除外）。

## 7.1 委托 / 样品

| 我要改… | 先读 | 关联点 |
|---|---|---|
| 委托提交 / 审批 | `wtgl/service/impl/WtglEntrustmentServiceImpl.java`（`submitEntrustment` 835） | `IntakeRuleEvaluator`、htgl 合同门禁、flow `wtgl_entrustment` |
| 委托拒收原因 / 受理规则 | `wtgl/intake/IntakeRuleCode.java`、`IntakeRuleEvaluator.java`、`IntakeDecisionServiceImpl.java`、`wtgl/intake/support/IntakeNoticeHtmlRenderer.java` | `IntakeRuleVersion`（当前 `intake-v2`）、测试 14/12 断言、文案避开全角「；」「：」 |
| 到样建样 | `wtgl/service/WtglEntrustArrivalService.java`（`confirm`） | `IYpglSamplingService.createSamplesFromEntrustment`、委托样品幂等 |
| 接样 / 寄样回执 | `ypgl/service/impl/YpglSamplingServiceImpl.java`（`receiveSampleInTx`） | `wtgl/service/SampleShipmentReceiptService`、同事务 |
| 制样完成 / 制样审核 | `YpglSamplingServiceImpl.finishPreparation`（3049）、`YpglPreparationReviewServiceImpl` | `handleFlowFinish` → `releasePreparedSamples`（4588）、`sql/workflow/ypgl_preparation_review.json` |
| 制样驳回 / 回到制备中 | `YpglPreparationReviewServiceImpl.handleFlowBack` | 子样与标签作废、母样回 `PREPARING`、QC 频次不释放 |
| 送检 / 入池 | `YpglSamplingServiceImpl.submitAssay`（4530）、`validateSubmitAssayState`（4560）、`submitPreparedSampleToAssayPool`（4695） | 送检=入池，不建化验单；化验单由 `JcglAssayExecutionServiceImpl.confirmCreateOrder` 建 |
| 样品状态新增 / 调整 | `ypgl/enums/SampleProcessStatusEnum.java` | `SampleLifecycleServiceImpl`、`SampleBoardTimelineLoader`、审核 VO 的消费方 |

## 7.2 检测 / 报告

| 我要改… | 先读 | 关联点 |
|---|---|---|
| 结果录入 / 网格 / 公式 | `jcgl/service/impl/JcglAssayResultGridServiceImpl.java`（2409） | `service/formula/AssayFormulaEngine`、zsk 分析项字段、修约 |
| 原始记录 | `jcgl/service/impl/JcglAssayRawRecordServiceImpl.java`、`jcgl/render/RawRecordHtmlRenderer.java` | 草案 → 已提交 / 冻结 |
| 三级复核 | `jcgl/service/impl/JcglResultReviewServiceImpl.java`（2580） | 节点码 `apply/result_review/team_review/director_review`、`QcJudgeService`、flow `jcgl_result_review` |
| 复测 | `jcgl/service/impl/RetestRequestServiceImpl.java`（`start`） | ypgl 二次制样 / 借样；复测不建后继化验单 |
| 报出选用 | `jcgl/service/impl/ReportedResultServiceImpl.java`（`confirm` / `approveCandidates`） | 候选制：CANDIDATE → APPROVED / SUPERSEDED |
| 结果更正 | `jcgl/service/impl/JcglResultCorrectionServiceImpl.java`（`applyApprovedInternal` 278） | `analyzeImpact`（658）、`JcglResultCorrectionImpactMapper`、批准不发事件 |
| 结果作废 / 解锁 | `jcgl/controller/JcglResultDispositionController.java` + `JcglResultDispositionServiceImpl` | 分级授权、解锁仅终审 + 质量负责人 |
| 报告就绪 / 生成 | `bggl/service/impl/BgglEntrustmentReportServiceImpl.java`（`readiness` 305） | `bggl/result/ReviewedResultResolver`、内部委托范围、blocker 即 `submittable` |
| 报告模板 / Word | `bggl/controller/BgglReportTemplate*Controller.java`、`BgglReportDocxController.java` | `render/docx/DeltaDocxRenderer`、ONLYOFFICE 白名单 |
| 报告签发 / 重试 | `bggl/controller/BgglReportSigningController.java`（`retry` 64）、`bggl/sign/BgglReportIssueRetryCommand.java` | `BgglReportIssueOrchestrator`、outbox、`SignErrorCodes.AUTO_RETRYABLE` |
| 报告修订 | `bggl/service/impl/BgglEntrustmentReportServiceImpl.createRevision`（857） | 仅 ISSUED/ARCHIVED 可建；V(n+1) DRAFT |
| 报告交付 / 下载 | `bggl/sign/BgglReportSigningService.resolveDeliverable` | 员工 / 小程序 / 使用凭证共用；更正目前不查 |

## 7.3 基础数据 / 设备 / 试剂 / 质量 / 资质

| 我要改… | 先读 | 关联点 |
|---|---|---|
| 检验项目 / 检品配置 / QC 规则 / 规格 | `pzgl/service/PzglSampleConfigResolver.java`、`IPzglQcRuleService.java`、`IPzglSpecificationService.java` | 主数据 Controller、`pzgl/trans/*` 翻译器 |
| 检测方法 / 分析项 / 环境字段 | `zsk/service/impl/ZskDetectMethodServiceImpl.java`、`ZskMethodProjectResolver.java` | 方法流程申请 4 条 flowCode、两处 `@EventListener` |
| 设备台账 / 校准 / 期间核查 | `device/service/impl/DeviceLedgerServiceImpl.java`、`DeviceIntermediateCheckTaskServiceImpl.java` | `DevicePlanningEligibilityEvaluator`、停用锁优先于状态 |
| 设备盘点 / 保养 / 维修 | `device/service/impl/DeviceStocktakingDiffServiceImpl.java`、`DeviceMaintenanceTaskServiceImpl.java` | 计划并发依赖行锁；到期 Job |
| 试剂出入库 / 化验消耗 | `sjhc/service/impl/SjhcOutboundServiceImpl.java`、`sjhc/listener/AssayConsumeListener.java` | 事务提交后扣减、行锁 + 分布式锁、失败只记日志 |
| 质量事件 / CAPA | `zlgl/service/ZlglQcEventService.java`、`ZlglQualityEventServiceImpl.java`、`ZlglCapaMonitoringServiceImpl.java` | jcgl ↔ zlgl `@Lazy`、冻结快照不可混入新事实 |
| 人员 / 岗位授权 | `zzgl/service/impl/ZzglPersonAuthorizationServiceImpl.java`、`ZzglPostAuthorizationServiceImpl.java` | jcgl 化验人员门禁、证书 / 评价 / 监督联动 |
| 客户 / 委托单位 | `khgl/service/impl/LimsCustomerWechatServiceImpl.java`、`LimsEntrustUnitController.java` | 小程序登录 Dubbo、单位只停用不删除 |
| 合同 | `htgl/service/impl/HtglContractServiceImpl.java` | flow `htgl_contract_review`、批准后建委托草稿 |

## 7.4 端与平台

| 我要改… | 先读 | 关联点 |
|---|---|---|
| 小程序接口 | `xcx/service/XcxCustomerContextService.java` + `xcx/controller/LimsXcx*Controller.java` | unit_id 数据范围、报告下载审计、意向首判 |
| App / PDA 接口 | `app/service/impl/LimsAppWorkbenchServiceImpl.java`、`LimsAppDeviceCenterService.java` | Service 内任务 / 授权守卫；与 PC 共用命令 |
| 工作台 / 看板统计 | `dashboard/service/impl/LimsDashboardServiceImpl.java` + `resources/mapper/dashboard/LimsDashboardMapper.xml` | 指标口径两处、无缓存 |
| 新增审批流程 | 业务包现有 flow 常量与两个 `@EventListener` | `sql/workflow/*.json`、`LimsIndependentApprovalGuard` 白名单 |
| 新增定时任务 | 现有 `@JobExecutor` 类（zzgl/device/bggl/ypgl） | `TenantHelper.ignore` + `dynamic`、幂等键 |
| 内报抽取 | `rpt/task/RptInspectionResultDailyExtractTask.java`、`RptExtractMapper.java` | `@DS("rpt")` + `@InterceptorIgnore` |
| 公共字典 / 换算 / 职责分离 | `common/service/impl/LimsDictServiceImpl.java`、`common/utils/MaterialUnitConverter.java`、`common/utils/MiningUnitConverter.java`、`common/utils/SeparationOfDutyChecker.java` | 字典启动构建；两种职责分离模式不可互换 |
