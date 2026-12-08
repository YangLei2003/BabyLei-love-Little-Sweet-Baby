# 02 · LIMS 主链：委托 → 样品 → 检测 → 报告

> 参考地图，非事实基准；与代码冲突时以代码为准并按 README 修正协议处理。
> 核对基线：2026-12-03。路径根：`ruoyi-modules/ruoyi-lims/src/main/java/org/dromara/lims/`（下文 lims 路径均相对此根；跨目录另注）。
> 覆盖：wtgl / ypgl / jcgl / bggl。本文件只写对象、时序、状态锚点与结构性陷阱；业务规则不在此。

## 2.1 对象链（主干 + 单据级实体）

```
wtgl/domain/WtglEntrustment                    委托单
 ├ wtgl/domain/WtglEntrustmentItem             委托项目（客户要求检测的项目）
 └ wtgl/domain/WtglEntrustmentSample           委托样品（客户要求）
    └ ypgl/domain/YpglSampling                  样品登记 / 接样（实物主记录）
       ├ ypgl/domain/YpglSamplingTestItem       登记时选择的检测项目
       ├ ypgl/domain/YpglPreparation            制样记录
       ├ ypgl/domain/YpglSampleStorage          库存（借还 / 处置对象）
       └ ypgl/domain/YpglSubSample              子样（送检单位）
          └ jcgl/domain/JcglAssayAnalysis       化验单
             ├ jcgl/domain/JcglAssayItem        分析项（结果录入 / 公式的配置粒度）
             ├ jcgl/domain/JcglAssayTask        检测任务（+ JcglAssayTaskAssignment 指派）
             ├ jcgl/domain/JcglAssayResult      结果行
             ├ jcgl/domain/JcglResultReview     审核单（三级复核载体）
             └ jcgl/domain/LimsJcglReportedResult  报出项
                └ bggl/domain/BgglReport        报告
                   ├ bggl/domain/BgglReportVersion              报告版本
                   ├ bggl/domain/BgglReportSubmissionRevision   提交修订
                   ├ bggl/domain/BgglReportArtifact             报告制品
                   └ bggl/domain/BgglReportSignStep             签署步骤
```

易混旁支：
- `wtgl/domain/WtglSampleShipment` 是寄样预告，不等于样品；正式建样只走"到样确认"。
- `ypgl/domain/YpglSampleStorageLedger` 是库存流水（不可变），不是库存本身。
- `jcgl/domain/JcglAssaySample` 是化验单与分析样的关联，不是样品实体。
- `bggl/domain/BgglReportApproval` / `BgglReportSignature` 是审批与签字记录，不是制品。

## 2.2 主链衔接表

| # | 触发 | 下一环 | 状态 / 事件 | 事务 / 异步 |
|---|---|---|---|---|
| 1 | `wtgl/service/impl/WtglEntrustmentServiceImpl.submitEntrustment`（835） | workflow `wtgl_entrustment`；判定 `REJECT` 则不起流程，直接置 `INVALID`（`rejectEntrustment`） | 委托 `flow_status` 由流程事件回写 | 同步提交；流程事件异步 |
| 2 | `wtgl/service/WtglEntrustArrivalService.confirm` | `IYpglSamplingService.createSamplesFromEntrustment` | `SAMPLED(0)` 待接样 | 同步调用 |
| 3 | `ypgl/service/impl/YpglSamplingServiceImpl.receiveSampleInTx` | `wtgl/service/SampleShipmentReceiptService` | `RECEIVED(1)` | 同步；同一事务回写寄样回执 |
| 4 | `YpglSamplingServiceImpl.finishPreparation`（3049）→ 审核通过 → `releasePreparedSamples`（4588） | QC 计划 / 子样 / 频次在 `finishPreparation` 内完成；审核闸门只闸"入库 + 入池"；`finishPreparation` 末尾**同事务自动 `submitReview`**（无独立提审中间态） | 母样 `PREPARED(3)` → `SENT_FOR_ASSAY(6)`（4768）；`STORAGE(5)` 是库存记录 / 借还复位，不是母样停留态（12月3日修正） | 同步；release 失败置 `poolReleaseStatus=FAILED`，可重放 |
| 5 | `YpglSamplingServiceImpl.submitAssay`（4530，兼容补送检） | `submitPreparedSampleToAssayPool`（入池，4695）；门禁 `validateSubmitAssayState`（4560） | 母样 `SENT_FOR_ASSAY(6)`；**不建化验单，固定返回 null**（12月3日修正） | 同步；只允许审核 `FINISH` 且 `poolReleaseStatus=FAILED` |
| 5b | `jcgl/service/impl/JcglAssayExecutionServiceImpl.confirmCreateOrder`（366） | 从待检池成员建化验单 | 化验单 `wait_assign / assigned` | 同步 |
| 6 | `jcgl/JcglAssayTaskServiceImpl` → `JcglAssayExecutionServiceImpl.startAssay` → `JcglAssayResultGridServiceImpl` | `jcgl/service/qc/QcJudgeService` 判定 | `accepted → assaying → completed` | 同步 |
| 7 | `jcgl/JcglAssayRawRecordServiceImpl` + `jcgl/render/RawRecordHtmlRenderer` | — | 原始记录：草案 → 已提交 / 冻结 | 同步 |
| 8 | `jcgl/JcglResultReviewServiceImpl` | workflow `jcgl_result_review`（apply → result_review → team_review → director_review） | `result_audit → result_audit_complete` | 提交同步；流程事件异步 |
| 9 | `jcgl/RetestRequestServiceImpl.start` | `ypgl` 建二次制样 / 借样 | `PENDING → PREPARING / UNDERWAY → COMPLETED` | 同步 |
| 10 | `jcgl/ReportedResultServiceImpl.confirm` → `approveCandidates` | — | `CANDIDATE → APPROVED / SUPERSEDED` | 同步 |
| 11 | `jcgl/event/JcglResultReviewPassedEvent` | `bggl/event/BgglReportAutoGenerateListener` | 仅建报告草稿 | **AFTER_COMMIT 异步** |
| 12 | `bggl/BgglEntrustmentReportServiceImpl.readiness` | `bggl/result/ReviewedResultResolver` + 内部委托范围校验 | blockers 为空才可提交 | 同步读 |
| 13 | bggl 报告提交 / 审批 | workflow `bggl_report` | `DRAFT → SUBMITTED → IN_REVIEW → APPROVED` | 提交同步；流程事件异步 |
| 14 | **已有**手动重试端点 `BgglReportSigningController.retry`（`POST /bggl/report-versions/{versionId}/signing/retry`，权限 `bggl:report:signRetry`）→ `BgglReportSigningService.retry` → `BgglReportIssueRetryCommand.prepareRetry` | `BgglReportIssueOrchestrator` → outbox + `bggl/task/BgglReportIssueRecoveryTask` | `APPROVED → SIGNING → ISSUED`；失败 `SIGN_FAILED`；任务 `FAILED` 可重试 | 异步；at-least-once；人工与自动重试同一入口 |

## 2.3 分支与回退路径

| 分支 | 入口 | 关键点 |
|---|---|---|
| 内部委托（`source=1`） | `wtgl/controller/WtglInternalEntrustmentController` + `WtglInternalEntrustmentServiceImpl` | `scope_status` 独立于 `flow_status`；存量 `scope_status IS NULL` 为"待核实"兼容态 |
| 小程序意向首判 | `xcx/controller/LimsXcxSampleIntentController` → `XcxSampleIntentServiceImpl.submit` | 意向单不等于委托；首判直接在意向侧调 `IntakeDecisionService` + `IIntakeNoticeService` |
| 寄样 → 接样 | `wtgl/controller/WtglSampleShipmentController` → `YpglSamplingServiceImpl.receiveSampleInTx` | 寄样只是预告；接样同事务回写寄样回执 |
| 退样 / 重采 | `YpglSamplingServiceImpl`（状态 `4` / `12`） | 重采生成下一轮，旧记录保留为历史终态 |
| 制样审核驳回 | `YpglPreparationReviewServiceImpl.handleFlowBack` | 作废子样与标签，母样回 `PREPARING`；**QC 频次计数器只增不减**（`YpglQcFrequencyService` 无释放 API），反复驳回/重做会推移 QC 序号 |
| 复测 | `jcgl/controller/JcglRetestController` → `RetestRequestServiceImpl.start` → ypgl | 复测不建后继化验单；开工后只能作废 |
| 结果更正 | `JcglResultCorrectionController`（`jcgl_result_correction`）→ `JcglResultCorrectionServiceImpl.applyApprovedInternal`（278） | 批准时按 item 原子生效，并把化验单由 `RESULT_AUDIT_COMPLETE` 降回 `COMPLETED`（`markAssayReopened`）；**批准路径不发领域事件**；`analyzeImpact`（658）已算受影响报告并写 `impact_summary`（仅审核工作台读取）；精确影响查询在 `JcglResultCorrectionImpactMapper.selectImpactedReports`，bggl 侧 `countAppliedCorrections` 是按委托粗计数（12月3日修正） |
| 结果作废 / 解锁 | `jcgl/controller/JcglResultDispositionController` | 分级授权；解锁仅终审 + 质量负责人 |
| 报告驳回重提 | `BgglEntrustmentReportController.submitVersion`（工作台） | `REJECTED` 后重提**同一版本**，不改版本号 |
| 已签发后修订 | `BgglEntrustmentReportServiceImpl.createRevision`（857） | 仅 `ISSUED/ARCHIVED` 可建修订，生成 V(n+1) `DRAFT` + `lifecycleStatus=REVISING`；不自动提审 / 签发 |
| 签发失败重试 | 见 §2.2 第 14 行 | 必须复用 `prepareRetry`（行锁 + `lease_epoch+1`）；`FAILED` 可重试、`CANCELLED` 不可；自动重试白名单 `SignErrorCodes.AUTO_RETRYABLE = {RENDER_FAILED, DOWNLOAD_FAILED}` |

## 2.4 写入权属

| 实体 | 写入方 | 主要读取方 | 约束 |
|---|---|---|---|
| `WtglEntrustment` / `WtglEntrustmentItem` / `WtglEntrustmentSample` | wtgl（`WtglEntrustmentServiceImpl`、`WtglEntrustArrivalService`） | ypgl、jcgl、bggl、xcx | 状态由流程事件回写；其他包只读 |
| `YpglSampling` / `YpglPreparation` / `YpglSubSample` / `YpglSampleStorage` | ypgl（`YpglSamplingServiceImpl`、`SampleLifecycleServiceImpl`） | wtgl、jcgl、bggl、app | 样品状态只由 ypgl 写 |
| `JcglAssayAnalysis` / `JcglAssayTask` / `JcglAssayResult` | jcgl（结果唯一入口 `IJcglResultVersionService`） | bggl、wtgl、app、zlgl | 结果写入必须走 VersionService（CAS `revision_no`） |
| `JcglResultReview` | jcgl（`JcglResultReviewServiceImpl`） | bggl、app | 流程事件只回写本单状态 |
| `LimsJcglReportedResult` | jcgl（`ReportedResultServiceImpl`） | bggl | 候选制：`CANDIDATE → APPROVED / SUPERSEDED` |
| `BgglReport` / `BgglReportVersion` / `BgglReportArtifact` / `BgglReportSignStep` | bggl（`BgglEntrustmentReportServiceImpl`、`BgglReportIssueOrchestrator`） | xcx、wtgl | 主状态、签署步骤、签发任务三套状态机 |

- 报告交付唯一出口：`BgglReportSigningService.resolveDeliverable`（员工 `signed-file` 与小程序下载共用）；改交付规则只能改这里。
- 更正影响判定：精确口径在 `JcglResultCorrectionImpactMapper.selectImpactedReports`（按 result_id + 版本/提交状态）；`BgglReportCorrectionImpactMapper.countAppliedCorrections` 是按委托粗计数且无时间/版本基线，会导致"更正 → 修订 → 重新签发"被永久阻断。

## 2.5 wtgl — 委托管理（108 文件）

**范围**：`wtgl/`（controller、service、intake、enums、mapper、domain）
**子包**：`intake/` 受理判定（`IntakeFactResolver`（实现 `support/DbIntakeFactResolver`）取数 → `IntakeRuleEvaluator` 规则 → `IntakeDecisionService` + `IntakeDecisionSupport` 结论 → `IIntakeNoticeService` + `wtgl/intake/support/IntakeNoticeHtmlRenderer` 告知书；规则版本 `IntakeRuleVersion.INTAKE_RULE_VERSION`，改规则必须升版）
**职责**：LIMS 业务起点——合同→委托单→到样→建样准入；内部委托范围管理；来样受理判定。
**主流程**：提交审批（`wtgl_entrustment`）→ 到样确认 → 调 ypgl 建样 → 进度聚合（现算，不落库）；判定 `REJECT` 时不起流程，直接置 `flowStatus=INVALID`。
**核心入口**：
- `wtgl/controller/WtglEntrustmentController.java` — 委托单 CRUD / 提交审批 / 追加样品
- `wtgl/controller/WtglEntrustArrivalController.java` — 到样确认（正式委托进入样品登记的唯一入口）
- `wtgl/controller/WtglInternalEntrustmentController.java` — 内部委托范围（只读 + 关闭范围）
- `wtgl/service/impl/WtglEntrustmentServiceImpl.java`（1696 行）— 合同门禁 / 审批 / 受理判定 / 流程回调；`submitEntrustment` 在 835 行
- `wtgl/service/WtglEntrustArrivalService.java`（357 行）— 行锁 + 按委托样品幂等建样
- `wtgl/intake/IntakeRuleCode.java` — 受理判定错误码契约（机器码唯一来源，中文描述也在枚举上）
- `wtgl/intake/IntakeRuleVersion.java` — 规则版本（当前 `intake-v2`）
**依赖**：→ ypgl 建样；→ htgl 合同门禁；→ xcx 客户意向转委托；→ pzgl/zsk/khgl 基础数据；← jcgl/bggl 回读委托进度。
**坑**：`source=0` 正式 / `1` 内部，权限与审批语义不同；内部委托 `scope_status` 独立于 `flow_status`；受理判定按 `IntakeRuleCode` 机器码分支，禁匹配中文文案；新增规则码必须升 `IntakeRuleVersion` 并同步测试的 14/12 规模断言；告知书无模板文件，文案唯一来源是 `IntakeRuleCode.description`（避开全角「；」「：」且 ≤512 字）。（12月3日修正）
**深挖**：`docs/2026-10-22-lims-entrustment-flow.md`、`docs/design/2026-11-09-lims-sampling-entry-and-entrustment.md`；回归测试 `src/test/java/org/dromara/lims/wtgl/`（16 个）

## 2.6 ypgl — 样品管理（198 文件）

**范围**：`ypgl/`（controller、service、task、utils、validate、convert、enums、mapper、domain）
**子包**：`service/support` 业务日期 / 看板 / 可见性；`task/` 自动下样与到期提醒；`utils/` 重量与借还量换算；`validate/` 登记校验
**职责**：采样登记、接样、制样与制样审核、子样、库存与流转、留样借还、报废处置、留样到期、二维码标签、样品看板与谱系。
**主流程**：登记 `0` → 接样 `1` → 制备 `2` → 制样审核 `3` → **母样送检 `6`** → 复检出库 `8` → 报废 `99`；`5 已入库` 是库存记录 / 子样入库与借还复位，不是母样停留态；旁支 `4/12` 重采、`7` 退样、`10` 报废处理中（`SampleProcessStatusEnum`）。
**核心入口**：
- `ypgl/controller/YpglSamplingController.java` — 登记 / 接样 / 制样 / 送检主入口
- `ypgl/controller/YpglPreparationReviewController.java` — 审核列表 / 详情 / 提交 / 驳回；**审批通过走 workflow 待办，本 Controller 无 approve 端点**
- `ypgl/service/impl/YpglSamplingServiceImpl.java`（5269 行，全仓最大）— `receiveSampleInTx`、`savePreparation`、`finishPreparation`（3049）、`releasePreparedSamples`（4588）、`submitAssay`（4530）、`validateSubmitAssayState`（4560）
- 状态消费方（新增状态需回查）：`SampleLifecycleServiceImpl`、`SampleBoardTimelineLoader`、`YpglPreparationReviewVo` / `YpglPreparationDetailVo`
- `ypgl/service/impl/SampleLifecycleServiceImpl.java`（1000 行）— 13 阶段生命周期装配
- `ypgl/service/YpglQcSampleGenerationService.java`（947 行）— MAIN/QC/BACKUP 样品计划
- `ypgl/service/impl/YpglPreparationReviewServiceImpl.java` — 制样审核（`ypgl_preparation_review`）
- `ypgl/service/YpglQcFrequencyService.java` — QC 频次计数器（只增不减，无释放 API）
**流程定义**：`sql/workflow/ypgl_preparation_review.json`（仓库根，非 lims 包内；节点 `submit → preparation_review → end`，驳回回 `submit`）。
**依赖**：→ wtgl 读委托与委托样品；→ pzgl 类型/采样点/班次/制样规则/QC 规则；→ workload 制样任务与执行轮次；→ jcgl 送检建化验单、复测二次制样；→ bggl 判断报告是否已签发。
**坑**：QC 计划 / 子样 / 频次在 `finishPreparation` 提审前完成，审核闸门只闸"入库 + 入池"；`finishPreparation` 末尾同事务自动提审；送检 = 入池，不建化验单（化验单由 jcgl 从池成员建单）；`releasePreparedSamples` 失败置 `poolReleaseStatus=FAILED`（独立事务，不回滚审批事实）；QC 频次计数器无释放 API；制样审核无条件触发，没有跳过开关；自动下样 Job 跨租户需 `TenantHelper.ignore` + `dynamic` 成对使用。
**深挖**：`docs/design/2026-11-03-lims-preparation-compliance-plan.md`、`docs/lims-sample-board-plan.md`；回归测试 `src/test/java/org/dromara/lims/ypgl/`（34 个）

## 2.7 jcgl — 检测管理（242 文件）

**范围**：`jcgl/`（controller、service、event、render、enums、mapper、domain）
**子包**：`service/qc` 质控判定（`QcJudge` 纯函数 / `QcJudgeService` 取数 / `QcReviewGate` 提审门禁）；`service/formula` 公式与修约（`AssayFormulaEngine`）；`service/support` 有效性 / 检出限 / 复测份次；`render/` 原始记录 HTML/PDF（`RawRecordHtmlRenderer`）；`event/` 领域事件
**职责**：化验单建单与执行、任务指派、结果录入网格与公式、原始记录、质控判定、三级结果审核、复测、报出选用、结果更正/作废/解锁、趋势。
**主流程**：建单 → 派任务 → 开工 → 录入 → 质控 → 三级复核 → 报出 → 审核通过事件；复测、更正、作废/解锁是旁支。
**核心入口**：
- `jcgl/controller/JcglAssayExecutionController.java` — 待检池 / 建单 / 编排 / 开工 / 录入网格
- `jcgl/service/impl/JcglAssayExecutionServiceImpl.java`（2285 行）— `confirmCreateOrder`、`startAssay`
- `jcgl/service/impl/JcglAssayResultGridServiceImpl.java`（2409 行）— 结果网格 / 公式 / 修约
- `jcgl/service/impl/JcglResultReviewServiceImpl.java`（2580 行）— 三级审核与流程回调
- `jcgl/service/impl/JcglResultCorrectionServiceImpl.java`（1113 行）— 更正批准；**不发领域事件**，批准后化验单降回 `COMPLETED`；`analyzeImpact`（658）算影响面并写 `impact_summary`
- `jcgl/mapper/JcglResultCorrectionImpactMapper.java` — `selectImpactedReports`（精确到 result_id 与版本 / 提交状态）；`analyzeImpact`（658）算影响面并写 `impact_summary`
- `jcgl/mapper/JcglResultCorrectionImpactMapper.java` — `selectImpactedReports`（精确到 result_id 与版本/提交状态）
- `jcgl/service/impl/RetestRequestServiceImpl.java`（1947 行）— `start` 复测计划与份次
- `jcgl/service/impl/ReportedResultServiceImpl.java`（1730 行）— `confirm` / `approveCandidates`
- `jcgl/service/IJcglResultVersionService.java` — **结果写入唯一入口**（CAS `revision_no`）
- `jcgl/enums/AssayAnalysisStatusEnum.java`、`RetestRequestStatusEnum.java`、`JcglReviewLevelEnum.java`
**依赖**：→ ypgl 分析样 / 子样 / 备样 / 复测制样；→ pzgl 项目 / QC 规则 / 规格；→ zsk 方法 / 分析项 / 环境字段；→ device 设备授权与使用日志；→ workload 执行轮次；→ zzgl 人员授权门禁；→ zlgl QC 失控立案；→ sjhc 发布 `AssayStartedEvent` 触发试剂扣减。
**坑**：审核节点码 `apply/result_review/team_review/director_review` 由流程定义固定；报出是候选制（确认只生成 CANDIDATE）；复测是原化验单内份次，不建后继化验单；抽检盲样化验单必须从通用查询排除；更正批准不发事件，报告同步需另补。
**深挖**：`docs/lims-assay-result-entry-handbook.md`、`docs/design/2026-11-02-lims-qc-capa-business-flow.md`；回归测试 `src/test/java/org/dromara/lims/jcgl/`（45 个）

## 2.8 bggl — 报告管理（329 文件）

**范围**：`bggl/`（controller、service、result、render、sign、office、event、task、enums、mapper、domain）
**子包**：`result/` 报告结果唯一口径（`ReviewedResultResolver` + `ReviewedResultBlocker`）；`render/` Delta→HTML→PDF（`block/` 数据块、`catalog/` 字段、`docx/` POI 渲染）；`sign/` 签发编排 + 重试 + outbox + provider SPI + validator；`office/` ONLYOFFICE JWT；`event/` 报告事件与监听；`task/` 日报 / 归档 / 签发恢复
**职责**：委托报告工作台与就绪校验、模板/版本、Word 在线编辑、渲染 PDF、审批、电子签章签发、验真、水印、使用凭证、日报、归档。
**核心入口**：
- `bggl/controller/BgglEntrustmentReportController.java` — 报告工作台 / readiness / 新建（新报告唯一入口）
- `bggl/controller/BgglReportSigningController.java` — summary / signatureDetails / **retry（已有手动重试）** / authorize / cancel / signedFile
- `bggl/controller/BgglReportDocxController.java` — Word 在线编辑（ONLYOFFICE，网关白名单）
- `bggl/service/impl/BgglEntrustmentReportServiceImpl.java`（2301 行）— 工作台 / readiness / 草稿 / 提交 / 签发 / 归档；`createRevision`（857）已签发后修订唯一路径
- `bggl/sign/BgglReportIssueOrchestrator.java`（1251 行）— 准备 → 签署 → 最终校验
- `bggl/sign/BgglReportIssueRetryCommand.java` — 人工/自动重试唯一共享入口 `prepareRetry`（行锁 + 阶段恢复 + `lease_epoch+1`）
- `bggl/sign/BgglReportSigningService.java`（531 行）— 签署执行；`resolveDeliverable` 是交付唯一出口
- `bggl/sign/BgglReportIssueTaskWriter.java` / `BgglReportSignStateWriter.java` / `BgglReportSignStepWriter.java` — 三套状态写入
- `bggl/sign/BgglReportIssueOutboxRelay.java` + `bggl/task/BgglReportIssueRecoveryTask.java` — at-least-once 与崩溃恢复
- `bggl/sign/SignErrorCodes.java` — 自动重试白名单
- `bggl/mapper/BgglReportCorrectionImpactMapper.java` — 更正影响统计（当前半成品门禁）
- `bggl/enums/BgglReportStatusEnum.java`、`BgglSignStepStatusEnum.java`、`BgglReportIssueTaskStatusEnum.java`
**依赖**：← jcgl `ReviewedResultResolver` / `JcglResultReviewPassedEvent`；→ wtgl 委托与内部委托范围；→ ypgl 采样/制样数据；→ htgl 合同；→ xcx 客户下载与验真。
**坑**：**三套状态机**（报告主状态 / 签署步骤 / 签发任务）；`FAILED` 既是终态又可重试，`CANCELLED` 不可复活；制品分层不可混用（REVIEW_PDF / ISSUED_PDF_UNSIGNED / SIGNED / LEGACY）；outbox 消费必须按 eventId 幂等；readiness 的 blocker 是 `submittable` 唯一依据；自动生成在 AFTER_COMMIT 异步线程、无 Sa-Token 上下文；`regenerateArtifact` 是 LEGACY 渲染重试，签发模式必须走 `signing/retry`；更正门禁只在 `issueVersion` 非 LEGACY 分支，`prepareIssue` / `prepareRetry` / `resolveDeliverable` / `submitVersion` 均未检查；内容哈希变化会触发 `markStale`（submission=STALE、version=REJECTED、report=REVISING）。（12月3日修正）
**深挖**：`docs/2026-10-26-bggl-manual-seal.md`、`docs/design/2026-10-14-bggl-report-compliance-m6-design.md`、`docs/design/2026-11-11-lims-report-docx-online-editing.md`；回归测试 `src/test/java/org/dromara/lims/bggl/`（58 个）

## 2.9 状态锚点

| 环节 | 枚举 | 取值（仅列已核验的） |
|---|---|---|
| 委托 | `wtgl/enums/WtglProgressStatusEnum` | 以枚举为准 |
| 样品 | `ypgl/enums/SampleProcessStatusEnum` | 0 待接样 / 1 已接样 / 2 制备中 / 3 制样待审核 / 4 待重新采样 / 5 已入库 / 6 已送检 / 7 退样 / 8 复检出库 / 10 报废处理中 / 12 已重新采样 / 99 已报废 |
| 化验单 | `jcgl/enums/AssayAnalysisStatusEnum` | wait_assign / assigned / accepted / pending_assay / assaying / completed / result_audit / result_audit_complete / cancelled |
| 复测 | `jcgl/enums/RetestRequestStatusEnum` | 以枚举为准 |
| 报告 | `bggl/enums/BgglReportStatusEnum` | DRAFT / SUBMITTED / IN_REVIEW / REJECTED / REVISING / APPROVED / SIGNING / SIGN_FAILED / ISSUED / ARCHIVED / VOID |
| 签署步骤 | `bggl/enums/BgglSignStepStatusEnum` | WAITING_PERSON / SUBMITTING / PENDING / RECONCILING / VALIDATING / SUCCEEDED / FAILED / CANCELLED |
| 签发任务 | `bggl/enums/BgglReportIssueTaskStatusEnum` | CREATED / PREPARING / AWAITING_ISSUE_CONFIRMATION / WAITING_PERSON / RENDERING / READY_TO_SIGN / SUBMITTING / PENDING / RECONCILING / DOWNLOADING / VALIDATING / SUCCEEDED / FAILED / CANCELLED |

补充转换：更正批准时化验单 `result_audit_complete → completed`（`markAssayReopened`），依赖 `result_audit_complete` 的报告取数会暂时消失，需重新审核后恢复。

## 2.10 主链改动检查清单

- 改样品状态：先改 `SampleProcessStatusEnum` 再查引用——该状态被多包当作判断依据。
- 改审核通过逻辑：`JcglResultReviewPassedEvent` 是 AFTER_COMMIT 事件，所有消费方必须幂等。
- 改审批节点：flowCode 在 `@EventListener(condition=...)` 中是字符串；新增或改名要同步两个监听（ProcessEvent / ProcessTaskEvent），并更新 `sql/workflow/*.json` 与 `LimsIndependentApprovalGuard` 白名单。
- 改受理规则：升 `IntakeRuleVersion`、同步测试的 14/12 规模断言、文案避开全角「；」「：」且 ≤512 字。
- 改结果写入：唯一入口是 `IJcglResultVersionService`（CAS `revision_no`），绕过会破坏版本链。
- 改报告制品或签发：先确认制品层级；签发 outbox 是 at-least-once，恢复任务会重放；重试只能复用 `BgglReportIssueRetryCommand.prepareRetry`。
- 改交付/下载：唯一出口是 `BgglReportSigningService.resolveDeliverable`，不要在各 Controller 自行判断。
- 改送检 / 入池：`submitAssay` 只入池、不建化验单；闸门在 `validateSubmitAssayState` 与 `submitPreparedSampleToAssayPool`，不要拦 `confirmCreateOrder`。
- 改报告交付门禁：`issueVersion` 的 LEGACY 分支会提前返回；`prepareIssue` / `prepareRetry` / `resolveDeliverable` / `submitVersion` 目前都没有更正检查。
- 主链跨包调用优先走已有 Service 接口；不要在别的包直接写对方表或 mapper。
