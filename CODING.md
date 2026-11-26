# 禾丰甲方 TMS 前端编码规范（正本）

> 来源：天枢平台正本 `C:/TMS2026/天枢平台/天枢平台资料库/MD文档/00-规范/08-编码规范.md` V1.2（冻结）+ 黄金实现 `jiafang-frontend/prototype-kit/编码规范.md`。
> 适用：`tms-frontend` 原型直出页面、组件库组件、配方骨架产出与后端最小实现。
> 视觉只认 `DESIGN.md` + `public/prototype-kit/tokens.css`；本文管结构、命名、import、状态、Mock、证据。

## 版本记录

| 版本 | 日期 | 更新内容 | 状态 |
|---|---|---|---|
| V1.0 | 2026-11-26 | 从平台正本与黄金实现恢复，补本项目契约命名与提交证据口径 | 现行（来源可追溯） |

## 一、目录与命名

```
src/views/<module>/<menu>/
  contract-<menu>.yaml        契约（唯一真相源，机器名英文）
  index.vue                   页面入口（文件名固定）
  <menu>-columns.ts           列定义，纯常量字面量
  <Xxx>Form.vue               表单抽屉/弹窗
  components/<Xxx>*.vue       页面私有公共块
  project-allow.txt           公共工具 import 白名单（随页交付）
src/api/<module>/<menu>.ts    API 封装
src/mock/<menuName>.ts        页面级 Mock（一页一文件，毕业时删除）
src/components/Tn*/           组件库本体（四件套之一）
registry/Tn*.yaml             AST 白名单登记
registry/usage/Tn*.md         用法条目
public/prototype-kit/         tokens.css / component-registry.json / library.html
```

- 文件名 kebab-case；组件文件名 PascalCase；路由 `name` = 页面组件名。
- 菜单稳定机器名取契约顶层 `menu`（对象形态取 `menu.name`），它决定 mock 文件名与 registry 对账 id，禁止用中文 label 当机器名。
- 契约字段键 `key`/`name` 与 API `doField` 分离：页面模板与 `data-token` 用前者，请求参数用后者。
- 登录页原型入口固定 `src/views/Login/`，契约 `contract-login.yaml`，字段以已冻结 PRD 与 DEC-001/004 为准。

## 二、页面结构（Vue 3 `<script setup>`）

顺序固定：类型/接口 → import → props/emits → 响应式状态 → computed → 方法 → 生命周期。

- 页面必须声明 `data-recipe="<配方名>"`；契约字段必须在页面有对应 `data-token="<key>"`，交互闸门用 `data-gate="<名称>"`。
- 查询参数只由契约 `fields[].in_search` 派生；`v-model` 只允许契约字段 + 框架查询参数。
- 列定义必须是纯常量字面量数组或 `ref(loadColumns())`（历史豁免，新页禁用）。
- 必填星号由 EP `rules` 联动，规则集合覆盖 `required=true`；辅助说明用 `TnHelpTip`，错误位用 `.tn-err-text`。
- 管理页挂全局 PageLayout 并保留 `.app-container` 四边留白；登录页按 `DESIGN.md` §二独立场景处理。

## 三、import 分级与组件调用

| 级别 | 允许 | 处理 |
|---|---|---|
| 允许 | `vue` 官方 API、注册表登记件（Tn*）、骨架本体 import、`project-allow.txt` 声明前缀 | 放行 |
| 菜单内 | `./components/*`、同目录相对引用 | 放行（门禁递归跟随 AST） |
| 禁止 | 未登记第三方、自创业务组件、`@/mock`、页面层裸 `el-*` | BLOCK |
| 豁免 | 历史 `ref(loadColumns())`、契约显式 `allow_dynamic_component` | 白名单登记后方可 |

- 组件入库四件套：本体 `.vue` + `registry/usage/<组件>.md` + `registry/<组件>.yaml`（gateRules/whitelist）+ 可运行示例，缺一不算入库。
- 组件调用前先读对应 usage 条目，禁凭记忆猜 props/events/slots。

## 四、状态、异常与交互

- 列表三态 `empty`/`loading`/`error`，用文本态，不引 skeleton/spinner。
- 失败统一顶部 toast；删除/批量删除先二次确认，成功清选中并刷新。
- 分页每页 10/20/30/50，当前页主色底白字；导出走任务中心异步。
- 登录态异常（租户定位失败、凭据错误、锁定）按契约 `apis` 的错误码给出用户可懂文案，技术细节只进日志。

## 五、Mock 纪律（原型态）

- Mock 数据必须从契约字段声明经 generator 机械生成，页面禁止手写数据结构。
- 页面级 mock 固定 `src/mock/<menuName>.ts`，路由 id 用 `<menuName>.*`；registry 同步登记/同步毕业。
- 原型态只拦白名单接口，未命中透传真 adapter；命中但生成失败不许回退真实 API。
- 毕业 = 删页面 mock + registry 对账 + 目录树无 `@/mock` 残留 + ui-smoke 真实模式 PASS + 契约 apis 请求覆盖齐全。
- 禁止用「没有记录到 Mock 请求」推断真接口已调用，请求覆盖表必须来自真实浏览器报告。

## 六、后端最小实现（S5）

- 分层 Controller → Service → Mapper；DO / VO / 创建更新 Request 分开命名。
- 表名与字段对齐契约 `doField`；租户字段由框架写入，页面不许手写 `tenantId`。
- 分页返回芋道统一 `PageResult`；路径与契约 `apis` 完全一致；导出走任务中心不返同步文件流。
- 后端就绪前不许把页面标记 Implementation Ready。

## 七、提交与证据

每个阶段提交必须附：

1. 脚本退出码：`ui_assets_gate.py` / `ui_baseline_gate.mjs` / `prototype_gate.mjs` / `ui_smoke_gate.mjs` / `state.py` 的实际 exit code；
2. 报告路径：ui-smoke JSON、门禁 report、回归日志；
3. 范围声明：哪些是契约要求、哪些是配方骨架默认、哪些是本期不打样范围。

禁止无报告声明完成、把 warning 当 PASS、由 AI 代填 `prototype_approval`。

## 八、门禁对照

| 门禁 | 检查内容 | 对应规范节 |
|---|---|---|
| `ui_assets_gate.py` | 正本/编码规范/tokens/registry/四件套 | §一/§三 |
| `ui_baseline_gate.mjs` | 正本最小章节与 PRD 公共块锚点 | `DESIGN.md` §六 |
| `prototype_gate.mjs` ①结构 | data-token/gate、v-model、必填↔rules、列定义常量 | §二 |
| `prototype_gate.mjs` ②import | 白名单分级、禁 `@/mock`、禁页面 `el-*` | §三 |
| `prototype_gate.mjs` ③毕业 | mock 删除 + registry 对账 + ui-smoke + apis 覆盖 | §五 |
| `state.py` | 阶段顺序、契约存在、冻结四字段、必停确认 | §七 |
