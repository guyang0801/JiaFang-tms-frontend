# 禾丰甲方 TMS · UI 规范正本（DESIGN.md）

> 项目级 UI 事实源，供人评审与 AI 写页面前必读。
> 事实源链：天枢平台正本 `C:/TMS2026/天枢平台/天枢平台资料库/MD文档/00-规范/07-UI规范.md` V2.21（强制）→ 黄金实现 `jiafang-frontend/prototype-kit/tokens.css` + `UI规范.md` → 本项目已冻结需求裁决（DEC-001/004）。
> 冲突裁决：平台正本与需求方裁决优先；本文只做项目级落地映射，不新造约定、不凭印象改数值。
> 令牌事实源：`tms-frontend/public/prototype-kit/tokens.css`；组件注册表事实源：`tms-frontend/public/prototype-kit/component-registry.json`；可视化评审入口：`tms-frontend/public/prototype-kit/library.html`。

## 版本记录

| 版本 | 日期 | 更新内容 | 状态 |
|---|---|---|---|
| V1.0 | 2026-11-26 | 从平台正本 V2.21 与黄金实现恢复；登记令牌/组件/公共块锚点；登录页按 DEC-001/004 落口径 | 已归档 |
| V1.1 | 2026-11-26 | 曾按样张照搬两栏布局（左侧品牌叙事 + 端口/场景选择） | 已废止（需求方指出属于照搬，非项目设计口径） |
| V1.2 | 2026-11-26 | 回归项目 tn 令牌：轻量居中登录卡片；取消端口/场景选择与左侧大图；样张只作气质参考 | 已归档 |
| V1.3 | 2026-11-26 | 需求方明确要左右两栏：左侧品牌栏参考样张气质，右侧保留现有登录卡片；仍不设端口/场景选择 | 已归档 |
| V1.4 | 2026-11-26 | 登录页按 Linear 精密克制 + IBM 企业级秩序重做：统一登录框内两区、去重复 logo/块状光晕、品牌区改为编号式能力清单 | 已归档 |
| V1.5 | 2026-11-26 | 登录页改满屏左右分栏：去掉外层悬浮卡片与四周留白，左品牌区/右表单区贴视口边缘，右栏内容居中限宽 | 已归档 |
| V1.6 | 2026-11-26 | 分栏比例调为 58/42，右栏表单限宽 340px；平台显示名改为「宝奇平台」 | 现行（项目级冻结确认仍由需求方登记） |
| V1.7 | 2026-11-26 | 登录页按 DEC-008 改租户编码登录：三字段=分公司编码+账号+密码；承运商填挂靠分公司编码（supersedes DEC-001/004） | 已归档 |
| V1.8 | 2026-11-26 | 公共块层入库 3 件：TnQueryDrawer（高级搜索抽屉）、TnTableToolbar（批量操作条）、TnColumnSetting（列设置）；方法层 useDirtyCheck；新增项目侧公共能力清单 capabilities.yaml 并由 capability_gate 卡点 | 现行 |
| V1.9 | 2026-11-26 | 列设置改为「锁定 3 列恒冻结 + 业务列逐列自定义冻结左/右」；公共块接管契约字段改用 `data-covers` 显式委派（prototype_gate v2.3）；租户管理页完成公共块迁移 | 已归档 |
| V2.0 | 2026-11-30 | 登录页身份选择改「内部人员/承运商」（单网址双身份）；登录字段文案「分公司编码」改「组织编码」；字段名 `tenantCode` 与接口/数据库列不变 | 现行 |

## 一、令牌与事实源

- 唯一视觉权威是 `public/prototype-kit/tokens.css`，页面与组件只能用 `--tn-*` / `--c-*` / `--n-*` 变量，禁新造颜色、字号、圆角、阴影。
- 语义色锁死：ok `#0FA87A`、warn `#E8A33D`、danger `#D64550`、info `#5B8DEF`；主色默认 blue `#0B6BD9`，渐变 `linear-gradient(135deg,#0B6BD9,#0FA87A)`，验收只认默认态。
- 中性 8 级、圆角 6/10/14px、表头渐变、胶囊浅色、遮罩层级、抽屉 500/720/960 全部取 tokens.css，正文不复写数值。
- 组件清单、gateRules、四件套登记以 `public/prototype-kit/component-registry.json` 为准；注册表改一条，本文 §七与 `library.html` 跟一条。

## 二、页面骨架（PageLayout）

- 管理类页面统一挂全局 `PageLayout`，根容器必须承载 `.app-container` 与四边留白 `--page-pad: 6px 4px`；布局层 `--app-content-padding` 归 0，禁止与页面留白叠加；禁自建侧栏/顶栏/页签/版权区。
- 页面标题由 tags-view 承担，内容区不自建大标题；列表卡、卡头标题、按钮四档排序按平台正本 §6.1。
- **登录页例外**：登录是独立入口场景，不走管理页 PageLayout/查询区/表格分页；视觉基线取平台《登录页样张 V3.0》，控件尺寸用 `large`。
- **登录页参考口径（V1.4）**：借 Linear 的「精密克制」——深色底、细网格、极细边界、单一强调色、克制留白；借 IBM Carbon 的「企业级秩序」——清晰层级、8px 网格、表单分区、无多余装饰。只借理念，不抄品牌色/字体/组件形状，全部落回项目 `--tn-*` 令牌。
- **落地结构（V1.6）**：登录页满屏左右分栏，不做外层悬浮卡片、不留四周大白。左区 58% 深色品牌层：平台标识（显示名「宝奇平台」）、`TRANSPORT MANAGEMENT SYSTEM` 眉标、「运输全链路 / 一屏协同」标题、全链路描述、01/02/03 编号式能力清单、底部平台标识；不使用块状大光晕，只用 `--shell-submenu-bg` 细网格与径向过渡。右区 42% 浅色任务层：内容居中限宽 340px，含账号登录标题、三字段、滑块验证、记住/忘记密码、渐变主按钮、承运商脚注与版权。品牌标识只出现一次，右区不重复放 logo；不设端口选择与业务场景选择（需求方 2026-11-26 明确否决）。
- 按 DEC-008 落三字段：**组织编码**（界面标签/占位写「组织编码」，如 JH-TJ-001；字段名仍为 `tenantCode`，接口与数据库列不变）、账号、密码；登录页顶部选「内部人员/承运商」身份（单网址双身份，2026-11-30 裁决），承运商显式填挂靠组织编码。注册入口、第三方图标、萌新必读营销链接本期不展示；滑块验证码默认开，「记住我」沿用芋道缓存逻辑（缓存登录名与组织编码）。

## 三、查询区

- 输入与按钮同行、垂直居中；范围概括文案并入 placeholder，不再占一行辅助说明；条件 tag 紧贴搜索框下方，可点 × 清除。
- 统一用 `TnSearch` 组件；高级搜索红角标计数由已选条件数派生，抽屉由页面提供并发 `advanced` 事件。

## 四、表格与分页

- 列表数据用 `TnTable`：表头浅蓝渐变且**所有表头文字水平居中**（`headerAlign:center`，列可单独覆盖）、行 hover `--tn-row-hover`、数字列右对齐、状态列用 `TnStatusTag`、操作列纯文字且危险色恒最后。
- 列表默认按业务时间倒序：租户列表固定 `create_time DESC, id DESC`，便于新建数据优先露出；页面不得再按前端当前页重排。
- 「创建人」列展示后端解析后的 `creatorName`，禁止直接把 `creator` 的 user id / seed 原值透给用户；无值时统一 `-`。
- 列表默认开启 `sticky-header`，表格内部滚动、表头吸顶；`max-height` 按一屏扣减页头/查询区/工具栏/分页，租户列表基线为 `calc(100vh - 340px)`。
- 批量动作未选中时一律禁用（`always:false`）；「已选 N 项」放表格标题区「共 N 个…」之后，主按钮条不重复展示；一屏只保留一个渐变主按钮，搜索用 `soft` 次强调。
- 列定义必须是纯常量字面量或 `ref(loadColumns())`，`prop` 与契约字段对齐，禁模板现拼列；文本列开 `showOverflowTooltip`。
- 分页统一 `TnPagination`：layout 六段 `total,sizes,prev,pager,next,jumper` 缺一不可，每页 10/20/30/50，默认 10。
- 锁定列（选择/序号/操作）恒显示恒冻结；列设置可见列从契约字段同源派生。

## 五、表单与抽屉

- 表单用 `TnForm` + `TnInput` / `TnSelect` / `TnDatePicker` / `TnInputNumber` / `TnCheckbox` / `TnTreeSelect`；必填星号由 EP `rules` 联动，禁止两套必填逻辑。
- 表单抽屉必须用 `TnFormSection` 分组：编号 + 标题 + 一句说明 + 浅色标题栏 + 边框卡片；抽屉顶部可放一条浅色说明条，底部左侧放「带 * 为必填项」、右侧按钮。
- 字段名后 `TnHelpTip` 行内展开，输入框下方不放说明；字符计数在框内靠右。
- 抽屉用 `TnDrawer` 三段式 head/body/foot，宽度按契约 `form.width`（500/720/960）；轻量二次确认用 `TnDialog`，其余一律抽屉。省市区统一三级 cascader，禁 radio。
- 详情抽屉统一用 `TnDetailDrawer`：上部「租户信息 + 租户配置」两组主信息，下部仅「操作记录」一个 tab；状态只在头部展示一次，备注跨两列；操作记录无真实审计时明确写「待接入」，禁拼假时间线。

## 六、公共块口径（PRD 引用锚点）

| 公共块 | 口径（正本锚点） | 依据 / 裁决来源 |
|---|---|---|
| 高级搜索 | 见本文 §三；统一 `TnSearch`（发 `advanced`）+ `TnQueryDrawer`（抽屉本体），条件行与列同源，页面不再自建搜索抽屉 | 平台 07-UI规范 §8/V1.8；黄金件客户档案 V1.7；`capabilities.yaml`→`query.advanced` |
| 列设置 | 见本文 §四；统一 `TnColumnSetting`，锁定列（选择/序号/操作）恒显示恒冻结，业务列可拖拽排序、勾选显隐、**逐列自定义冻结左/右**，恢复默认需二次确认 | 平台 07-UI规范 §9/V1.7；黄金件客户档案 V1.7；`capabilities.yaml`→`table.columns` |
| 批量操作条 | 见本文 §四；统一 `TnTableToolbar`，批量动作+工具入口，选中计数归表格标题区；危险动作恒最右 | 需求方 2026-11-26 公共块铁律；`capabilities.yaml`→`table.toolbar` |
| 分页 | 见本文 §四；`TnPagination` 六段 layout、默认 10 条 | 平台 07-UI规范 §6.1；`component-registry.json` |
| 导入导出 | 导出一律走任务中心异步，禁前端同步导出；导入六段结构固定、文案因页而异 | 平台 07-UI规范 §11.10/V2.10、V2.14；DEC-042 |
| 二次确认 | 不可逆操作用 `TnDialog` confirm，标题+内容+按钮三段 | 平台 07-UI规范 §11.4；`component-registry.json` gateRules |
| 脏检查 | 编辑态离开前按契约字段比对，未保存拦截并二次确认；只针对本对象，禁全量流水 | 平台 07-UI规范 §11.5/§11.11；需求方裁决 |

## 七、组件调用与白名单

首批入库 21 件（本体 + `registry/usage/<组件>.md` + `registry/<组件>.yaml` + 示例）：
`TnButton`、`TnStatusTag`、`TnHelpTip`、`TnTable`、`TnSelect`、`TnDatePicker`、`TnPagination`、`TnForm`、`TnInput`、`TnSearch`、`TnDrawer`、`TnCheckbox`、`TnInputNumber`、`TnTreeSelect`、`TnDialog`、`TnQueryDrawer`、`TnTableToolbar`、`TnColumnSetting`、`TnFormSection`、`TnImportDrawer`、`TnDetailDrawer`。

方法层入库 3 件：`useDirtyCheck`（脏检查/离开拦截）、`useExportTask`（异步导出任务提交/轮询/下载）、`useConfirm`（二次确认状态机，弹窗用登记件 `TnDialog`）。三者均已在 `component-registry.json` 登记，注册表共 22 件。

- 公共能力清单是「页面能调用什么」的唯一登记处：`capabilities.yaml`（`capability_gate.mjs` 在 S2/S3/S4 卡点）。清单里标 `planned` 的能力视为未封装，页面禁止自行实现；当前 `form.drawer-group`、`ui.detail-drawer`、`io.import`、`io.export` 均已可用。

- 页面只调用注册表登记件；裸用 `el-*` 恒 BLOCK，契约显式豁免除外（见技能 `07-ui.md` v2.2 门禁口径）。
- `@/api/*`、`@/utils/*` 等公共工具由页面同目录 `project-allow.txt` 声明；页面层禁 `@/mock`。
- 每件组件四件套缺一不算入库；AST 白名单登记在对应 `registry/<组件>.yaml`。
- 批量选择摘要统一放表格标题区「共 N 个…」之后，操作条不重复展示「已选 N 项」；高级搜索字段一字段一行、不做业务分组；详情抽屉固定「上部主要信息（租户信息 + 租户配置）+ 下部仅操作记录 tab」结构。

## 八、状态与交互

- 语义色只表达状态与危险动作：套餐等非状态信息用 `TnStatusTag plain` 中性文字，不占语义色；状态胶囊文字对比度 ≥ 4.5:1，`--tn-500` 仅用于 placeholder。
- hover 只提亮不掉色；focus 主色边框；disabled 置灰 + not-allowed；loading 用文本态（「提交中…」）不引骨架屏。
- 空态 `.tn-empty` 居中弱色；错误列表/详情走顶部 toast；字段错误 12px 危险色。
- 成功用 `ElMessage`，二次确认用 `TnDialog`；分页右对齐 13px。

## 九、禁止项与验收

1. 页面层禁硬编码 hex/字号/圆角、禁裸 `el-*`、禁 EP 内部覆盖。
2. 禁前端同步导出、禁拆散 TnTable 分页、禁输入框下方写说明。
3. 规范化页面必须使用 `--page-pad: 6px 4px` 的紧凑四边留白（参考列表页样张），布局层 `--app-content-padding: 0`；登录页按独立样张验收，不套管理页骨架。
4. `ui_assets_gate.py`（UA1~UA6）与 `ui_baseline_gate.mjs`（UB1~UB4）全绿才算前置齐备；原型冻结仍需需求方确认原话，AI 不代签。
