# 04 · 其他业务服务：aq / study

> 参考地图，非事实基准；存在不可避免的事实偏差，与代码冲突以代码为准。
> 核对基线：2026-12-03。

## 4.1 ruoyi-aq — 安全生产（541 文件，端口 9206）

路径根：`ruoyi-modules/ruoyi-aq/src/main/java/org/dromara/aq/`。业务域是矿山（井下）安全生产 / HSE；多数代码由旧单体迁移而来，类注释常保留旧路径对照。

### 4.1.1 子包总览

| 包 | 中文 | 职责 |
|---|---|---|
| `hiddenDanger` | 隐患排查治理（核心） | 隐患台账、综合大检查、领导带班、井下日检排班、设备设施、排查标准、规章制度 / 法规 |
| `riskctrl` | 风险分级管控 | 危险源 + 管控措施 + 措施检查闭环、受控状态回算、岗位告知卡 |
| `operation` | 危险作业 | 危险作业配置、台账、申请（手写状态机） |
| `aqqz` | 安全取证 / 资质 | 管理 / 特种人员取证、`TypeFunction` 全模块字典中心 |
| `health` | 职业健康 | 接害人员、体检安排、危害因素 / 噪音 / 粉尘检测、劳保发放、报表 |
| `chemistry` | 危险化学品 | 危化品类型、贮存点、进销台账 |
| `emergencyRescue` | 应急管理 | 预案、救援组织、物资、演练、防洪度汛 |
| `epiboly` | 委外 / 分包 | 承包商、分包项目申报（App 为主）、安全技术交底 |
| `pass` | 通行与检修 | 采区通行证、计划检修台账 |
| `safetyTarget` | 安全目标与事故 | 目标、完成情况、安全投入计划 / 台账、事故、伤亡 |
| `notice` / `special` | 通知 / 专项整治 | 通知发布与阅读记录；专项整治与成果反馈 |
| `basics` / `enterpriseInfo` | 企业信息 / 组织 | 企业基本信息；安委会与成员 |
| `common` | 公共设施 | 厂级部门选择器、License 校验、Javers 审计、消息门面、部门层级 |

### 4.1.2 核心子包卡片

**hiddenDanger — 隐患排查治理**
- 入口：`hiddenDanger/controller/DangerController.java`（`/aq/danger`，台账主入口）、`DangerInspectController`（综合大检查）、`LeaderInspectController`（领导带班）、`DutyScheduleController`（井下日检排班）、`JpEquipmentController`（设备设施）、`HiddenDangerRemovalController`（排查标准）、`JpInstitutionInfoController`（规章制度）、`JpLawsInfoController`（法规）。
- 主服务：`hiddenDanger/service/impl/DangerServiceImpl.java`（1878 行）；流程按 `xjType` 选 `danger_report_shot` / `danger_report_inspect` / `danger_report_leader`；状态回写由 `hiddenDanger/listener/DangerProcessEventListener.java` 监听流程事件完成。
- Dubbo：`DangerManagementServiceImpl`（被 job、study 调用）、`DutyScheduleQueryServiceImpl`（workflow 选人）、`DangerWorkflowCallbackServiceImpl`（workflow 节点回调）。
- 坑：`jp_danger` 的流程状态由 Dubbo 回调、SCB 事件、本地逻辑**三处写**，异步收敛；一个 ServiceImpl 扛 19 个职责，三种上报类型共用一张表一套 BO。

**riskctrl — 风险分级管控**
- 入口：`riskctrl/controller/JpWxyController.java`（`/aq/riskctrl/wxy`，危险源 / 措施检查 / 矿控厂控报表 / 重新辨识）；`JpPostNotificationController`（岗位告知卡）。
- 闭环：`riskctrl/service/impl/JpWxyMeasureInspectServiceImpl.java` 的 `recalculateControlledStatus` / `recalculateHierarchy` 在事务内三级级联回算；隐患终态由 `riskctrl/listener/WxyControlledStatusListener.java` 反查危险源回算。
- 坑：事件监听顺序是隐性契约（`@Order`），改顺序会影响受控状态；三级回算必须同事务。

**operation — 危险作业**
- 入口：`operation/controller/JpDangerWorkConfigController.java`（配置）、`JpHazardousOperationController.java`（台账）、`JpDangerApplyController.java`（申请）。
- 状态机：`operation/service/impl/JpDangerApplyServiceImpl.java` 手写 `1 申请待确认 → 3 作业待审批 / 2 退回；3 → 5 现场监护 / 4 退回；5 → 6 完成待验证 → 8 作业结束`，退回态 `2/4/7`。
- 坑：危险作业**不走 warm-flow**，与隐患的双模型并存；App 端审批历史返回空集合。

### 4.1.3 对外接口与依赖

| Dubbo 接口 | 提供方 | 消费方 |
|---|---|---|
| `IDangerManagementService` | `hiddenDanger/dubbo` | ruoyi-job（超时 / 检查任务）、ruoyi-study（隐患学习历史） |
| `IDangerWorkflowCallbackService` | `hiddenDanger/dubbo` | ruoyi-workflow（隐患确认 / 整改完成监听） |
| `IDutyScheduleQueryService` | `hiddenDanger/dubbo` | ruoyi-workflow（带班领导选人） |
| `IHealthTjService` | `health/dubbo` | ruoyi-job（体检完成回写） |

aq 调用 system（用户 / 部门 / 岗位 / 公告）、resource（文件 / SSE）、workflow（发起隐患流程）。模块不依赖 lims。

### 4.1.4 全局坑

- `common/config/LicenseCheckApplicationRunner` 在 `license.enabled=true`（默认）且证书无效时**直接拒绝启动**；本地启动注意覆盖配置。
- 迁移遗留契约不一致：`pass` 用 GET 做写操作；权限前缀混用 `aq:*` 与 `danger:danger:*`；SQL 散落在模块内 `resources/sql/`、`db/migration/` 与仓库根 `sql/`。
- 部门层级（矿 / 厂 / 段 / 班组，`deptLevel` 1–4）依赖 `common/utils/DeptLevelHelper` 逐级远程调用，深树时是每请求 N 次 RPC。

## 4.2 ruoyi-study — 培训学习（275 文件，端口 9208）

路径根：`ruoyi-modules/ruoyi-study/src/main/java/org/dromara/study/`。企业安全培训 / 继续教育平台，双端：管理端 + App。

### 4.2.1 子包总览

| 包 | 中文 | 职责 |
|---|---|---|
| `app` | APP 移动端 | 学习资料浏览 / 计时、学习历史、刷题、模考、个人中心 |
| `trainingPlan` | 培训与考试 | 培训计划 / 场次 / 签到；试卷自动组卷；考试管理端 + 考生端 |
| `documentMgr` | 文档与学习资料 | 资料与资源版本管理；部门学习时长统计 |
| `config` | 基础配置 | 证件类型、学习规划、刷题 / 模考规则 |
| `certificate` | 员工证书 | 证书台账、到期预警、作废 |
| `knowledgeBase` | 知识题库 | 安全知识库（含 Python 爬虫采集）、题库与知识点 |
| `eduMessage` | 教育消息 | 站内信 + 个推统一封装 |
| `dubbo` | 对外 RPC | 仅证件类型查询 |

### 4.2.2 核心卡片

**app — 移动端**
- 入口：`app/history/controller/JpStudyMaterialsController.java`（资料可学范围过滤）、`JpStudyTimeRecordController.java`（start / complete / heartbeat / pause / cancel）、`JpAppPracticeController.java`（刷题）、`JpAppMockExamController.java`（模考）、`app/personalCenter/controller/JpAppPersonalCenterController.java`（单接口聚合学时 / 刷题量 / 均分 / 证书 / 排名）。
- 服务：`app/history/service/impl/JpAppStudyMaterialsServiceImpl.java`、`JpAppStudyTimeRecordServiceImpl.java`、`app/mockExamandTest/practice/service/impl/JpAppPracticeServiceImpl.java`。
- 坑：学习计时是 Redis 状态机（TTL = 应学时长 × 2），只在 complete / 落库点累加；刷题与模考共用会话表，靠 `sessionType` 区分；`app.history` 直接反向 import `documentMgr` 的 mapper / 实体。

**trainingPlan — 培训与考试**
- 入口：`trainingPlan/planMgr/controller/JpTrainingPlanController.java`、`JpTrainingRecordController.java`（场次状态机 start / end）、`JpTrainingSignController.java`（签到二维码）、`trainingPlan/paperMgr/controller/JpExamPaperController.java`（手动 / 自动组卷）、`trainingPlan/exam/controller/JpExamController.java`（管理端）、`JpExamPortalController.java`（考生端）。
- 定时兜底：`trainingPlan/exam/job/ExamAutoProcessJob.java`（考试结束置缺考 / 自动收卷）。
- 坑：考试与考生两套状态机交织；发布 / 撤回同时走 SSE 与站内信；组卷规则含题型比例、难度、知识点比例。

**documentMgr — 学习资料与时长**
- 入口：`documentMgr/studyMaterials/controller/StudyMaterialsController.java`（资料 + 资源子表，新增 / 编辑自动升版本）、`documentMgr/studyTimecount/controller/JpStudyTimeCountController.java`。
- 服务：`documentMgr/studyTimecount/service/impl/JpStudyTimeCountServiceImpl.java`（1236 行）——跨服务全量拉部门树 + 用户，在内存按 map 聚合，厂 / 班组 / 员工多套查询。
- 坑：统计是内存聚合，SLA 与内存随组织规模线性恶化；`factoryDetail` 自行切片分页，绕过 PageHelper。

**config / certificate / knowledgeBase / eduMessage**
- `config`：`config/certificateType`、`config/studyPlan`（年度 / 新员工规划，发布 / 失效）、`config/studyRule`（刷题 / 模考规则，唯一默认）。
- `certificate`：`certificate/controller/JpCertificateController.java`，到期按证件类型 `expireWarnDays` 触发提醒。
- `knowledgeBase`：`knowledgeBase/knowledgeInfo`（三类知识 + `/crawl` 经 Nacos 发现 Python 爬虫）、`knowledgeBase/questionBank`（题库 / 选项 / 知识点）。
- `eduMessage`：`eduMessage/service/impl/EduMessageServiceImpl.java` 统一 `notifyExamPublish / notifyExamGrade / notifyExamWithdraw / notifyCertificateReminder / notifySafetyNotice`，落本地表并走 system 站内信，去重键 `bizSource + bizId`。

### 4.2.3 对外接口与依赖

- 暴露：`dubbo/RemoteCertificateTypeServiceImpl.java` 实现 api-system 的 `RemoteCertificateTypeService`，消费方为 `ruoyi-system` 的 `SysWorkTypeServiceImpl`。
- 调用：system（用户 / 部门 / 工种 / 站内信）、resource（SSE）、aq（`IDangerManagementService` 查隐患学习历史）。
