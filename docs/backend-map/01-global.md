# 01 · 全局视图

> 参考地图，非事实基准；存在不可避免的事实偏差，与代码冲突以代码为准。
> 核对基线：2026-12-03。路径根：`ruoyi-modules/ruoyi-lims/src/main/java/org/dromara/lims/`。

## 1.1 服务与端口

| 服务 | 端口 | 职责 |
|---|---|---|
| ruoyi-gateway | 8080 | 唯一外网入口：Sa-Token 校验、白名单、Same-Token 内网隔离 |
| ruoyi-auth | 9210 | 登录、发 token、客户端 / 租户解析 |
| ruoyi-system | 9201 | 用户 / 部门 / 角色 / 岗位 / 字典 / 租户 / 参数 / 消息中心 / 序列号 |
| ruoyi-gen | 9202 | 代码生成 |
| ruoyi-job | 9203 | SnailJob 执行器 |
| ruoyi-resource | 9204 | OSS / 邮件 / 短信 / SSE 推送 |
| ruoyi-workflow | 9205 | warm-flow 审批引擎、流程事件（Spring Cloud Bus） |
| ruoyi-aq | 9206 | 安全生产（隐患排查、风险管控、危险作业、应急、职业健康等） |
| ruoyi-license | 9207 | 许可证 |
| ruoyi-study | 9208 | 培训学习（题库、考试、培训计划、证书） |
| ruoyi-lims | 9209 | 化验室主业务（本目录主体） |

## 1.2 请求链路与跨服务机制

- 外部请求 → gateway：做登录校验、白名单（`security.ignore.whites`）、Same-Token 透传；**租户 id 由 token 携带**，不要在网关层做租户过滤。
- 服务间调用：Dubbo 3（`ruoyi-api-*` 接口 + Mock 降级）；文件 / 消息 / 序列号 / 用户部门统一走 system、resource。
- 流程事件：workflow 在事务提交后经 Spring Cloud Bus 广播 `ProcessEvent` / `ProcessTaskEvent` / `ProcessDeleteEvent`；业务侧监听回写本地状态。
- 配置：各服务 `application.yml` 只写端口、名称、Nacos 地址；真实配置在 Nacos（`application-common.yml` → `datasource.yml` → `${服务名}.yml`，namespace = profile）。`script/nacos_dev/` 是离线副本，**不是权威**。

## 1.3 包名解码（拼音缩写 → 中文）

| 缩写 | 中文 | 缩写 | 中文 |
|---|---|---|---|
| wtgl | 委托管理 | ypgl | 样品管理 |
| jcgl | 检测管理 | bggl | 报告管理 |
| pzgl | 配置管理（检验主数据） | zsk | 知识库（标准 / 方法） |
| device | 设备管理 | sjhc | 试剂耗材 |
| zzgl | 人员资质与培训 | zlgl | 质量体系（事件 / CAPA / 内审） |
| khgl | 客户与委托单位 | htgl | 检测合同 |
| hjgl | 设施环境 | spot | 抽检（盲样） |
| workload | 排班与工作量 | quality | 质量数据分析 |
| xcx | 微信小程序端 | app | App / PDA 端 |
| dashboard | 工作台聚合 | rpt | 生产内报抽取 |

## 1.4 LIMS 一级模块总表

| 包 | 中文名 | 文件数 | 一句话定位 |
|---|---|---|---|
| bggl | 报告管理 | 329 | 报告工作台、模板 / 渲染、审批、签发签章、验真、日报 |
| device | 设备管理 | 318 | 设备全生命周期：台账 / 校准 / 期间核查 / 保养 / 盘点 / 维修 / 报废 |
| jcgl | 检测管理 | 242 | 化验单建单与执行、结果录入 / 复核 / 复测 / 报出 |
| zzgl | 人员资质与培训 | 234 | 人员 / 企业资质、授权、培训、能力评价、监督 |
| sjhc | 试剂耗材 | 204 | 试剂主数据、采购 / 入库 / 领用 / 出库 / 盘点、实验消耗 |
| pzgl | 配置管理 | 203 | 检验主数据与配置中心（项目 / 方法 / 规则 / 规格） |
| ypgl | 样品管理 | 198 | 采样 / 接样 / 制样 / 库存 / 借还 / 处置 / 标签 / 看板 |
| zlgl | 质量体系 | 185 | 质量事件、CAPA、内审、管理评审 |
| wtgl | 委托管理 | 108 | 合同→委托→到样→建样准入、受理判定 |
| zsk | 知识库 | 99 | 检测标准、检测方法、采样方法、方法流程申请 |
| workload | 排班与工作量 | 65 | 方法定额、资源日历、人员资格、排产与执行轮次 |
| hjgl | 设施环境 | 56 | 检测区域、环境记录、巡检、预警、外来人员 |
| xcx | 小程序端 | 54 | 客户自助：送样意向、委托进度、报告调取、寄样 |
| app | App / PDA 端 | 48 | 工作台扫码、设备、结果审核、质量事件、环境 |
| spot | 抽检 | 36 | 抽检任务、限值、判定台账 |
| khgl | 客户 | 32 | 客户、委托单位、微信身份 |
| quality | 质量分析 | 16 | CRM / RPD / OOS 只读分析；主数据指令幂等 |
| dashboard | 工作台 | 13 | PC 工作台聚合读模型 |
| htgl | 合同 | 12 | 检测合同与三级评审 |
| common | 公共能力 | 8 | 枚举字典、单位换算、职责分离、审批辅助 |
| rpt | 内报抽取 | 3 | 独立数据源日快照抽取 |
| workflow | 流程适配 | 2 | 审批人 / 可撤回翻译器（不是流程引擎） |

## 1.5 服务依赖速览

```
gateway ──► auth / system / resource / workflow / aq / study / lims
auth    ──► system（用户/客户端/租户）、resource（消息）
lims    ──► system（用户/部门/岗位/序列号/消息/配置/文件）、workflow、resource
aq      ──► system、workflow（隐患流程）、resource（文件/消息）
study   ──► system、aq（隐患学习历史）、resource
workflow──► system（选人/部门/角色/岗位）、aq（隐患审批回调）
```
跨服务一律走 `ruoyi-api-*` 的 Dubbo 接口；同服务内（lims 各包）直接注入 Service + Mapper。

## 1.6 开发约定（写代码前的默认姿势）

- 实体 `extends TenantEntity`（多租户）或 `BaseEntity`；Mapper `extends BaseMapperPlus<T,V>`；Controller `extends BaseController`，返回 `R<T>` / `TableDataInfo<T>`。
- 权限 `@SaCheckPermission("模块:资源:动作")`；操作日志 `@Log`；防重 `@RepeatSubmit`；列表字段翻译 `@Translation`；导出 `ExcelUtil`。
- 审批：业务侧存 `workflow_business_id`，`RemoteWorkflowService` 起流程 / 办理；监听 `ProcessEvent`（终态）与 `ProcessTaskEvent`（当前节点 / 审批人）；回调里用 `FlowListenerSupport.run` 切租户。
- 定时任务：SnailJob `@JobExecutor`；跨租户任务必须 `TenantHelper.ignore`（扫描）+ `TenantHelper.dynamic`（执行）成对使用。
- 列表翻译器缺失会出空白列；新增主数据时记得补 `trans/*` 翻译实现。

## 1.7 定位关键词 → 包

| 关键词 | 包 | 关键词 | 包 |
|---|---|---|---|
| 委托 / 到样 / 受理 / 拒收 | wtgl | 样品 / 接样 / 制样 / 库存 / 标签 | ypgl |
| 化验单 / 结果 / 复核 / 复测 / 报出 | jcgl | 报告 / 模板 / 签发 / 签章 / 验真 | bggl |
| 检验项目 / QC 规则 / 规格 / 班次 | pzgl | 检测方法 / 标准 / 环境字段 | zsk |
| 设备 / 校准 / 期间核查 / 保养 | device | 试剂 / 耗材 / 采购 / 出入库 | sjhc |
| 资质 / 授权 / 培训 / 监督 | zzgl | 质量事件 / CAPA / 内审 / 管评 | zlgl |
| 客户 / 委托单位 | khgl | 合同 | htgl |
| 环境 / 巡检 / 预警 | hjgl | 抽检 / 盲样 | spot |
| 排班 / 定额 / 资格 / 轮次 | workload | 质量分析 / CRM / RPD / OOS | quality |
| 小程序 / 客户自助 | xcx | App / PDA / 扫码 | app |
| 工作台 / 看板 | dashboard | 内报 / 日抽取 | rpt |
