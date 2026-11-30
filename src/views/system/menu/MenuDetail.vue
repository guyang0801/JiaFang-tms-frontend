<script lang="ts" setup>
// 菜单详情抽屉（只读）：完整配置一览（基本信息 / 路由与组件 / 权限与展示）
import { computed, ref } from 'vue'
import { TnDetailDrawer } from '@/components/TnDetailDrawer'
import type { TnDetailTab } from '@/components/TnDetailDrawer'
import { formatDate } from '@/utils/formatTime'
import { commonStatusMetaOf } from '@/constants/commonStatus'
import { menuTypeMetaOf } from './menu-options'
import * as MenuApi from '@/api/system/menu'

defineOptions({ name: 'SystemMenuDetail' })

const props = defineProps<{ rows?: any[] }>()

const visible = ref(false)
const activeTab = ref('refs')
const view = ref<any>({})

const parentNameOf = (parentId: any) => {
  const parent = (props.rows || []).find((row: any) => Number(row.id) === Number(parentId))
  return parent ? parent.name : Number(parentId) === 0 ? '根目录' : '-'
}

const fillView = (row: any) => {
  view.value = {
    name: row.name,
    type: Number(row.type),
    typeLabel: menuTypeMetaOf(Number(row.type)).label,
    parentName: parentNameOf(row.parentId),
    path: row.path,
    component: row.component,
    componentName: row.componentName,
    permission: row.permission,
    icon: row.icon,
    iconLabel: row.icon || '-',
    sort: row.sort,
    status: Number(row.status),
    visible: row.visible === false ? '隐藏' : '显示',
    keepAlive: row.keepAlive === true ? '缓存' : '不缓存',
    alwaysShow: row.alwaysShow === true ? '总是显示' : '跟随默认',
    createTime: row.createTime ? formatDate(row.createTime, 'YYYY-MM-DD HH:mm') : '-',
    creatorName: row.creatorName || '-'
  }
}

const open = (row: any) => {
  fillView(row)
  activeTab.value = 'refs'
  visible.value = true
  // 详情兜底：先按行数据渲染，再取服务端最新数据回填（失败静默保持行数据）
  MenuApi.getMenu(Number(row.id))
    .then((fresh: any) => {
      if (fresh && Number(fresh.id) === Number(row.id)) fillView(fresh)
    })
    .catch(() => {})
}
defineExpose({ open })

const statusMeta = computed(() => commonStatusMetaOf(view.value.status))
const tabs: TnDetailTab[] = [{ name: 'refs', label: '引用关系' }]

const baseFields = computed(() => [
  { key: 'typeLabel', label: '菜单类型' },
  { key: 'parentName', label: '上级菜单' },
  { key: 'sort', label: '显示排序' },
  { key: 'iconLabel', label: '显示图标' },
  { key: 'createTime', label: '创建时间' },
  { key: 'creatorName', label: '操作人' }
])

const routeFields = computed(() =>
  Number(view.value.type) === 3
    ? []
    : [
        { key: 'path', label: '路由地址' },
        ...(Number(view.value.type) === 2
          ? [
              { key: 'component', label: '组件路径' },
              { key: 'componentName', label: '组件名称' },
              { key: 'visible', label: '是否可见' },
              { key: 'keepAlive', label: '是否缓存' }
            ]
          : [{ key: 'alwaysShow', label: '总是显示' }])
      ]
)
</script>

<template>
  <TnDetailDrawer
    :model-value="visible"
    title="菜单详情"
    size="720px"
    :name="view.name"
    :status-text="statusMeta.label"
    :status-tone="statusMeta.tone"
    :tabs="tabs"
    :active-tab="activeTab"
    @update:active-tab="activeTab = $event"
    @update:modelValue="visible = $event"
  >
    <template #main>
      <div class="detail-section">
        <div class="detail-main-title">基本信息</div>
        <div class="detail-grid">
          <div v-for="f in baseFields" :key="f.key" class="detail-item">
            <span class="detail-label">{{ f.label }}</span>
            <span class="detail-value">{{ view[f.key] || '-' }}</span>
          </div>
          <div class="detail-item detail-item--full">
            <span class="detail-label">权限标识</span>
            <span class="detail-value">{{ view.permission || '-' }}</span>
          </div>
        </div>
      </div>

      <div v-if="routeFields.length" class="detail-section">
        <div class="detail-main-title">路由与组件</div>
        <div class="detail-grid">
          <div v-for="f in routeFields" :key="f.key" class="detail-item">
            <span class="detail-label">{{ f.label }}</span>
            <span class="detail-value">{{ view[f.key] || '-' }}</span>
          </div>
        </div>
      </div>
    </template>

    <template #tab-refs>
      <ul class="detail-timeline">
        <li class="timeline-item">
          <span class="timeline-dot timeline-dot--primary"></span>
          <div>
            <div class="timeline-title">角色分配</div>
            <div class="timeline-desc">该菜单出现在「角色管理 → 分配菜单权限」的权限树中，删除前会被引用检查拦截（DEC-MENU-002）。</div>
          </div>
        </li>
        <li class="timeline-item">
          <span class="timeline-dot timeline-dot--primary"></span>
          <div>
            <div class="timeline-title">租户套餐</div>
            <div class="timeline-desc">该菜单可被「租户套餐」勾选下发；停用后套餐内各租户导航同步消失。</div>
          </div>
        </li>
        <li class="timeline-item">
          <span class="timeline-dot timeline-dot--primary"></span>
          <div>
            <div class="timeline-title">动态路由</div>
            <div class="timeline-desc">菜单类型节点按 path/component 生成登录后导航；停用或删除后即时下线。</div>
          </div>
        </li>
      </ul>
    </template>
  </TnDetailDrawer>
</template>

<style scoped lang="scss">
.detail-section {
  margin-bottom: 18px;
}

.detail-main-title {
  margin-bottom: 12px;
  color: var(--tn-900);
  font-size: var(--fs-body);
  font-weight: 600;
}

.detail-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px 22px;
}

.detail-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.detail-item--full {
  grid-column: 1 / -1;
}

.detail-label {
  color: var(--tn-600);
  font-size: var(--fs-mini);
}

.detail-value {
  color: var(--tn-800);
  font-size: var(--fs-body);
  line-height: 1.6;
  word-break: break-all;
}

.detail-timeline {
  padding: 0;
  margin: 0;
  list-style: none;
}

.timeline-item {
  display: flex;
  gap: 10px;
  padding-bottom: 10px;
}

.timeline-dot {
  width: 8px;
  height: 8px;
  margin-top: 6px;
  border-radius: 50%;
  background: var(--tn-400);
  flex: none;
}

.timeline-dot--primary {
  background: var(--tn-primary);
}

.timeline-title {
  color: var(--tn-800);
  font-size: var(--fs-body);
}

.timeline-desc {
  margin-top: 2px;
  color: var(--tn-600);
  font-size: var(--fs-mini);
  line-height: 1.7;
}
</style>
