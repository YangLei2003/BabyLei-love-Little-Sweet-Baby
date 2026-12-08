# 06 · 跨模块关系

> 参考地图，非事实基准；存在不可避免的事实偏差，与代码冲突以代码为准。
> 核对基线：2026-12-03。flowCode 以代码中的 `condition` 与常量文件为准，动态拼接的未全部覆盖。

## 6.1 工作流 flowCode 注册表

| 承载包 | flowCode | 用途 |
|---|---|---|
| wtgl | `wtgl_entrustment` | 委托审批 |
| ypgl | `ypgl_preparation_review` / `ypgl_disposal_approve` | 制样审核 / 样品处置 |
| jcgl | `jcgl_result_review` / `jcgl_result_correction` | 三级结果审核 / 已审结果更正 |
| bggl | `bggl_report` | 报告审批 |
| htgl | `htgl_contract_review` | 合同三级评审 |
| zsk | `zsk_method_review` / `zsk_standard_method_verify` / `zsk_non_standard_method_confirm` / `zsk_deviation_permission` | 方法流程申请 4 类 |
| sjhc | `sjhc_procurement_application` / `sjhc_storage` / `sjhc_requisition` / `sjhc_outbound` / `sjhc_outbound_storage` / `sjhc_transfer` / `sjhc_stock_check` / `sjhc_solution_production` | 采购 / 入库 / 领用 / 出库 / 调拨 / 盘点 / 溶液配制 |
| device | `device_purchase` / `device_receive_request` / `device_scrap_approve` / `device_stocktaking_approve` | 采购 / 领用 / 报废 / 盘点 |
| zlgl | `zlgl_audit_plan` / `zlgl_mgmt_review_plan` / `capa_monitoring_plan` / `capa_effectiveness_confirm` | 内审 / 管评 / CAPA |
| zzgl | `zzgl_training_plan` / `zzgl_training_revision` | 培训计划 / 修订 |

**统一姿势**：业务侧 `RemoteWorkflowService.startCompleteTask` 起流程并保存 `workflow_business_id`；各挂一个 `ProcessEvent` 监听（终态回写业务）+ 一个 `ProcessTaskEvent` 监听（回填当前审批人）；flowCode 在注解里是字符串，新增 / 改名必须同步两处，并更新 `sql/workflow/*.json` 与 `LimsIndependentApprovalGuard` 白名单。

## 6.2 Dubbo 接口

**提供方**

| 服务 | 接口 | 主要消费方 |
|---|---|---|
| system | `RemoteUserService` / `RemoteDeptService` / `RemoteRoleService` / `RemotePostService` / `RemoteConfigService` / `RemoteDictService` / `RemoteSerialNumberService` / `RemoteSysMessageService` / `RemoteFileService`(resource) 等 18 个 | 全业务服务 |
| workflow | `RemoteWorkflowService` / `RemoteOwnedTaskService` | lims、aq、App |
| resource | `RemoteFileService` / `RemoteSmsService` / `RemoteMailService` / `RemoteMessageService` | lims、aq、study、auth |
| aq | `IDangerManagementService` / `IDangerWorkflowCallbackService` / `IDutyScheduleQueryService` / `IHealthTjService` | job、study、workflow |
| lims | `IRemoteCustomerService` / `ISjhcProcurementQueryService` | auth（小程序登录）、workflow（采购审批 SpEL） |
| study | 实现 system 的 `RemoteCertificateTypeService` | system（工种 / 证书类型） |

**消费关系速览**

```
auth ──► system, resource
lims ──► system, workflow, resource
aq   ──► system, resource, workflow
study──► system, resource, aq
workflow ──► system（选人）、aq（隐患回调）
```
跨服务一律走 `ruoyi-api-*`；同服务内（lims 各包）直接注入 Service + Mapper。

## 6.3 领域事件与异步

| 生产者 | 事件 | 消费方 / 作用 |
|---|---|---|
| workflow | `ProcessEvent` / `ProcessTaskEvent` / `ProcessDeleteEvent` | 各业务包回写状态 / 审批人；**after-commit + Spring Cloud Bus** |
| jcgl | `JcglResultReviewPassedEvent` | bggl 建报告草稿；spot 偏差判定 |
| jcgl | `JcglRetestRequestedEvent` / `JcglResultUnlockedEvent` | jcgl 内部复测 / 解锁联动 |
| jcgl | `AssayStartedEvent` | sjhc `AssayConsumeListener` 按批次 FIFO 扣试剂 |
| bggl | `BgglReportCreated/Submitted/Approved/Issued/Void/Archived` | 报告审批 / 签发 / 通知链 |
| bggl | `BgglReportRenderRequested` / `BgglReportIssueRequested` | 渲染 / 签发加速（不是事实来源） |
| bggl | 签发 outbox | `BgglReportIssueRecoveryTask` 重投，at-least-once |

**约定**：跨事务事件必须幂等；outbox 的 `eventId` 稳定；监听器异常只记日志不拖垮主事务；租户用 `FlowListenerSupport.run`。

## 6.4 定时任务（SnailJob）

| 包 | 任务 | 说明 |
|---|---|---|
| bggl | `bgglDailyReportGenerateTask` / `bgglReportArchiveTask` / `bgglReportIssueRecoveryTask` | 日报 / 归档 / 签发恢复（每分钟） |
| device | `deviceCalibrationExpireRemind` / `deviceIntermediateCheckDispatch` / `deviceMaintenanceTaskDispatch` | 校准到期 / 期间核查 / 保养派发 |
| ypgl | `ypglAutoSamplingDispatch` / `ypglSampleExpiryRemind` | 自动下样（每 5 分钟）/ 留样到期 |
| zzgl | `zzglAssessDueJob` / `zzglAssessRemindJob` / `zzglAuthExpireRemind` / `zzglCertExpireRemind` / `zzglPersonRenewalGen` / `zzglQualificationRenewalGen` / `zzglSupervisionDueJob` | 评价 / 授权 / 证书 / 续期 / 监督 |
| zlgl | `capaMonitoringStatisticJob` | CAPA 有效性监控 |
| rpt | `rptInspectionResultDailyExtract` | 独立数据源日快照（`@DS("rpt")`） |
| study | `ExamAutoProcessJob` | 考试结束置缺考 / 自动收卷 |
| job 模块 | `DangerTimeoutJob` / `DangerInspectJob` / `HealthTjCompleteJob` | 调 aq 的 Dubbo 接口 |

**约定**：跨租户任务必须 `TenantHelper.ignore`（扫描）+ `TenantHelper.dynamic`（执行）成对使用；rpt 任务还要 `@InterceptorIgnore(tenantLine, dataPermission)`；幂等靠 system 端去重键或业务预检。
