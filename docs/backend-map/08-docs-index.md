# 08 · 文档与测试索引

> 参考地图，非事实基准；存在不可避免的事实偏差，与代码冲突以代码为准。本文件只指路，不复制内容。
> 核对基线：2026-12-03。路径相对仓库根 `docs/`。

## 8.1 业务手册与总览

| 文档 | 用途 |
|---|---|
| `lims-assay-result-entry-handbook.md` | 化验结果录入业务手册（对象、规则、状态机、异常拦截，最完整的一份业务说明） |
| `lims-authorization-arch.html` / `.png` | 权限 / 授权架构图 |
| `lims-authorization-business-map.html` | 授权业务地图 |

## 8.2 委托 / 采样 / 样品

| 文档 | 用途 |
|---|---|
| `2026-10-22-lims-entrustment-flow.md`（+ mmd / png / svg） | 委托全流程（含流程图） |
| `2026-11-06-lims-sampling-registration-alignment.md` | 采样登记口径对齐 |
| `design/2026-11-09-lims-sampling-entry-and-entrustment.md` | 采样入口与委托衔接设计 |
| `2026-10-23-lims-resampling-implementation-plan.md` | 重采实施方案 |
| `2026-11-17-lims-sample-config-impl-plan.md` | 检品配置实施方案 |
| `lims-sample-board-plan.md` / `lims-sample-board-delivery.md` / `lims-sample-board-acceptance.md` | 样品看板计划 / 交付 / 验收 |
| `design/2026-11-10-lims-label-print-agent.md` | 标签打印代理 |
| `design/2026-11-11-lims-app-label-print-issues.md` | App 标签打印问题 |

## 8.3 检测 / 质控 / 复测 / 报告

| 文档 | 用途 |
|---|---|
| `2026-11-03-hy002-qc-entry-checklist.md` | QC 录入检查清单 |
| `design/2026-11-02-lims-qc-capa-business-flow.md` | 质控失控 → CAPA 业务流程 |
| `lims-retest-workbench-demo.html` | 复测工作台演示 |
| `design/2026-10-14-bggl-report-compliance-m6-design.md` | 报告合规 M6 设计 |
| `2026-10-26-bggl-manual-seal.md` | 报告手动用印 |
| `design/2026-11-11-lims-report-docx-online-editing.md` / `...-followup.md` | 报告 Word 在线编辑 |

## 8.4 抽检

| 文档 | 用途 |
|---|---|
| `design/2026-10-30-lims-spot-check-requirements.md` / `...-implementation.md` | 抽检需求与实现 |
| `design/2026-11-05-lims-spot-check-flow.md` / `...-walkthrough.md` | 抽检流程与走查 |
| `2026-11-11-lims-spot-check-business.md`（+ mmd） | 抽检业务说明 |
| `lims-spot-check-demo.html` | 抽检演示 |

## 8.5 制样 / CMA / 资质 / 设备

| 文档 | 用途 |
|---|---|
| `design/2026-11-03-lims-preparation-compliance-plan.md` | 制样合规方案 |
| `2026-10-15-lims-cma-personnel-competence-implementation.md` / `design/2026-10-15-lims-cma-personnel-competence-design.md` | CMA 人员能力 |
| `2026-10-16-lims-zzgl-person-renewal.md` | 人员资质续期 |
| `2026-10-21-device-app-lifecycle.md` | App 设备生命周期 |
| `2026-10-23-device-department-authority.md` | 设备部门权限 |
| `lims-device-integration-guide.md` | 设备集成指南 |
| `lims-workload-a04-acceptance-handover.md` | 排产 / 工作量 A04 验收交接 |

## 8.6 工作流可靠性与缺陷归档

| 文档 | 用途 |
|---|---|
| `design/2026-11-04-lims-workflow-event-context-reliability-design.md` | 流程事件上下文可靠性设计 |
| `design/2026-11-04-flow-event-loss-timeline.*` / `root-cause.*` / `target-arch.*` | 流程事件丢失时间线 / 根因 / 目标架构 |
| `lims-workflow-repair-list-20261123.md` | 工作流修复清单 |
| `2026-11-13-aq-study-saas-business-report.md` / `...-todo.md` | aq / study SaaS 业务报告与待办 |
| `2026-11-13-aq-web-404-todo.md` | aq Web 404 待办 |

## 8.7 aq 模块内文档

路径：`ruoyi-modules/ruoyi-aq/docs/`

| 文档 | 用途 |
|---|---|
| `hidden-danger-flow-overview.md` | 三种隐患流程节点 / 审批人 / 对照（最有价值） |
| `hazardous-operation-migration.md` | 危险作业迁移说明 |
| `equipment-danger-association-analysis.md` / `-adaptation-plan.md` | 设备-隐患关联分析与适配 |
| `hidden-danger-leader-factory-safety-officer-plan.md` | 领导带班 / 厂安全员方案 |
| `2026-08-19-aq-test-defects-backend-triage.md` | 后端缺陷根因归档 |

## 8.8 测试与数据

- 单测：`ruoyi-modules/ruoyi-lims/src/test/java/org/dromara/lims/<包名>/`（约 260 个测试类，bggl / jcgl / ypgl 最密）。
- 建表 / 菜单 SQL：lims 内 `src/main/resources/sql/`、模块内 `sql/`；aq 内 `src/main/resources/sql/` 与 `db/migration/`；仓库根 `sql/`（工作流 JSON 在 `sql/workflow/`）。
- 演示 / 原型：`docs/prototype/`、`docs/images/`、`docs/test-reports/`。
