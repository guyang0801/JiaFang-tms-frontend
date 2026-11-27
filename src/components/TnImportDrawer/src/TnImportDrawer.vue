<script lang="ts" setup>
import { computed, ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnDrawer } from '@/components/TnDrawer'
import { TnStatusTag } from '@/components/TnStatusTag'

defineOptions({ name: 'TnImportDrawer' })

const props = withDefaults(
  defineProps<{
    title?: string
    importTabLabel?: string
    description?: string
    requirements?: string[]
    templateColumns?: string[]
    templateSample?: string
    templateFileName?: string
    validationRules?: { column: string; rule: string }[]
    accept?: string
    submitImport?: (file: File) => Promise<void> | void
    downloadTask?: (id: string) => Promise<void> | void
  }>(),
  {
    title: '导入',
    importTabLabel: '导入',
    description: '',
    requirements: () => [],
    templateColumns: () => [],
    templateSample: '',
    templateFileName: 'import-template.csv',
    validationRules: () => [],
    accept: '.csv,.xlsx',
    submitImport: undefined,
    downloadTask: undefined
  }
)

const emit = defineEmits<{
  (e: 'import', file: File): void
  (e: 'download', id: string): void
}>()

const message = useMessage()
const visible = ref(false)
const activeTab = ref<'import' | 'task'>('import')
const fileName = ref('')
const importing = ref(false)
const file = ref<File | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)
const tasks = ref<any[]>([])

const taskCount = computed(() => tasks.value.length)
const canImport = computed(() => !!file.value && !importing.value)

const open = (tab: 'import' | 'task' = 'import') => {
  activeTab.value = tab
  visible.value = true
}

const downloadTemplate = () => {
  const rows = [props.templateColumns.join(','), props.templateSample]
  const blob = new Blob([`\ufeff${rows.join('\n')}`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = props.templateFileName
  link.click()
  URL.revokeObjectURL(url)
  message.success('模板已下载')
}

const pickFile = () => fileInput.value?.click()

const onFileChange = (event: Event) => {
  const input = event.target as HTMLInputElement
  file.value = input.files?.[0] || null
  fileName.value = file.value?.name || ''
}

const startImport = async () => {
  if (!file.value) {
    message.warning('请先选择导入文件')
    return
  }
  importing.value = true
  try {
    if (props.submitImport) await props.submitImport(file.value)
    else emit('import', file.value)
    message.success('导入任务已提交，结果见任务中心')
  } finally {
    importing.value = false
  }
}

const addTask = (task: any) => {
  tasks.value.unshift(task)
  activeTab.value = 'task'
}

const onDownload = (t: any) => {
  // 任务项自带 download 回调时优先（如导入失败明细），否则回退到统一的 downloadTask(id) 适配
  if (typeof t.download === 'function') {
    void t.download()
    return
  }
  if (props.downloadTask) void props.downloadTask(t.id)
  else emit('download', t.id)
}

const canDownload = (t: any) => t.status === '成功' || typeof t.download === 'function'

const shortId = (id: string) => (id.length > 18 ? `${id.slice(0, 8)}…${id.slice(-6)}` : id)

defineExpose({ open, addTask })
</script>

<template>
  <TnDrawer
    :model-value="visible"
    :title="title"
    size="720px"
    @update:model-value="visible = $event"
  >
    <div class="tn-import-tabs">
      <button
        type="button"
        class="tn-import-tab"
        :class="{ 'tn-import-tab--active': activeTab === 'import' }"
        @click="activeTab = 'import'"
      >
        {{ importTabLabel }}
      </button>
      <button
        type="button"
        class="tn-import-tab"
        :class="{ 'tn-import-tab--active': activeTab === 'task' }"
        @click="activeTab = 'task'"
      >
        任务中心<span v-if="taskCount" class="tn-import-tab-count">{{ taskCount }}</span>
      </button>
    </div>

    <div v-if="activeTab === 'import'" class="tn-import-body">
      <div class="tn-import-hero">
        <div class="tn-import-hero-text">
          <strong>先下载模板，再上传填写好的文件</strong>
          <p>支持 {{ accept }}；系统按行校验，失败行单独拒绝，不整批失败。</p>
        </div>
        <div class="tn-import-hero-actions">
          <TnButton icon="ep:download" @click="downloadTemplate">下载模板</TnButton>
          <TnButton variant="soft" icon="ep:upload" @click="pickFile">选择文件</TnButton>
        </div>
      </div>

      <p v-if="description" class="tn-import-desc">{{ description }}</p>

      <h4 class="tn-import-subtitle">填写要求</h4>
      <ul class="tn-import-list">
        <li v-for="(item, index) in requirements" :key="index">{{ item }}</li>
      </ul>

      <details class="tn-import-rules">
        <summary>校验规则（{{ validationRules.length }} 项）</summary>
        <table class="tn-import-table">
          <thead>
            <tr><th>列名</th><th>规则</th></tr>
          </thead>
          <tbody>
            <tr v-for="r in validationRules" :key="r.column">
              <td>{{ r.column }}</td>
              <td>{{ r.rule }}</td>
            </tr>
          </tbody>
        </table>
      </details>

      <h4 class="tn-import-subtitle">模板与下拉说明</h4>
      <div class="tn-import-template">
        <span>模板含 {{ templateColumns.length }} 列，请按列顺序填写。</span>
        <span class="tn-import-template-hint">使用上方「下载模板」获取文件</span>
      </div>

      <h4 class="tn-import-subtitle">上传文件</h4>
      <label class="tn-import-upload" :class="{ 'tn-import-upload--ready': fileName }">
        <input
          ref="fileInput"
          type="file"
          :accept="accept"
          class="tn-import-file"
          @change="onFileChange"
        />
        <span class="tn-import-upload-title">{{ fileName || '点击选择文件' }}</span>
        <span class="tn-import-upload-hint">
          {{ fileName ? '文件已就绪，可点击「开始导入」' : `支持 ${accept}` }}
        </span>
      </label>
    </div>

    <div v-else class="tn-task-body">
      <div v-if="!taskCount" class="tn-task-empty">暂无任务。导入或导出后在此查看进度与失败明细。</div>
      <table v-else class="tn-import-table tn-task-table">
        <thead>
          <tr><th>任务号</th><th>类型</th><th>文件</th><th>状态</th><th>结果</th><th>提交时间</th><th>操作</th></tr>
        </thead>
        <tbody>
          <tr v-for="t in tasks" :key="t.id">
            <td :title="t.id">{{ shortId(t.id) }}</td>
            <td>{{ t.type }}</td>
            <td>{{ t.name }}</td>
            <td><TnStatusTag :tone="t.tone" :text="t.status" /></td>
            <td>{{ t.summary }}</td>
            <td>{{ t.time }}</td>
            <td>
              <TnButton
                v-if="canDownload(t)"
                variant="text"
                @click="onDownload(t)"
              >
                {{ t.downloadLabel || '下载' }}
              </TnButton>
              <span v-else class="tn-task-muted">—</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <template #footer>
      <div class="tn-import-actions">
        <TnButton @click="visible = false">{{ activeTab === 'import' ? '取 消' : '关 闭' }}</TnButton>
        <TnButton
          v-if="activeTab === 'import'"
          variant="primary"
          :loading="importing"
          :disabled="!canImport"
          @click="startImport"
        >
          {{ importing ? '提交中…' : '开始导入' }}
        </TnButton>
      </div>
    </template>
  </TnDrawer>
</template>

<style scoped lang="scss">
.tn-import-tabs {
  display: flex;
  gap: 6px;
  margin-bottom: 14px;
  border-bottom: 1px solid var(--tn-200);
}

.tn-import-tab {
  padding: 8px 14px;
  border: 0;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: var(--tn-600);
  font-family: var(--tn-font);
  font-size: var(--fs-body);
  cursor: pointer;

  &--active {
    border-bottom-color: var(--tn-primary);
    color: var(--tn-primary);
    font-weight: 600;
  }
}

.tn-import-tab-count {
  display: inline-block;
  min-width: 16px;
  margin-left: 5px;
  padding: 0 4px;
  border-radius: var(--tn-radius-sm);
  background: var(--tn-100);
  color: var(--tn-600);
  font-size: var(--fs-count);
  line-height: 16px;
  text-align: center;
}

.tn-import-hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 14px;
  padding: 14px 16px;
  border: 1px solid var(--pill-info-bd);
  border-radius: var(--tn-radius-md);
  background: var(--pill-info-bg);
}

.tn-import-hero-text {
  min-width: 0;

  strong {
    color: var(--tn-900);
    font-size: var(--fs-body);
  }

  p {
    margin: 4px 0 0;
    color: var(--tn-600);
    font-size: var(--fs-aux);
    line-height: 1.6;
  }
}

.tn-import-hero-actions {
  display: flex;
  gap: 8px;
  flex: none;
}

.tn-import-desc {
  margin: 0 0 14px;
  padding: 10px 12px;
  border-radius: var(--tn-radius-md);
  background: var(--tn-050);
  color: var(--tn-600);
  font-size: var(--fs-aux);
  line-height: 1.8;
}

.tn-import-subtitle {
  margin: 16px 0 8px;
  color: var(--tn-900);
  font-size: var(--fs-body);
  font-weight: 600;
}

.tn-import-list {
  margin: 0;
  padding-left: 18px;
  color: var(--tn-600);
  font-size: var(--fs-aux);
  line-height: 1.9;
}

.tn-import-rules {
  margin-top: 14px;
  border: 1px solid var(--tn-200);
  border-radius: var(--tn-radius-md);
  background: var(--tn-0);

  summary {
    padding: 9px 12px;
    color: var(--tn-600);
    font-size: var(--fs-aux);
    cursor: pointer;
    user-select: none;
  }
}

.tn-import-table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--fs-aux);

  th,
  td {
    padding: 8px 10px;
    border: 1px solid var(--tn-200);
    text-align: left;
  }

  th {
    background: var(--tn-thead);
    color: var(--tn-900);
    font-weight: 600;
  }

  td {
    color: var(--tn-600);
  }
}

.tn-import-rules .tn-import-table {
  border-top: 0;
}

.tn-import-template {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 12px;
  border: 1px dashed var(--tn-300);
  border-radius: var(--tn-radius-md);
  color: var(--tn-600);
  font-size: var(--fs-aux);
}

.tn-import-template-hint {
  color: var(--tn-600);
  flex: none;
}

.tn-import-upload {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  padding: 22px 12px;
  border: 1px dashed var(--tn-300);
  border-radius: var(--tn-radius-md);
  background: var(--tn-050);
  color: var(--tn-500);
  font-size: var(--fs-aux);
  cursor: pointer;

  &:hover,
  &--ready {
    border-color: var(--tn-primary);
    background: var(--pill-info-bg);
    color: var(--tn-primary);
  }
}

.tn-import-upload-title {
  color: var(--tn-800);
  font-size: var(--fs-body);
  font-weight: 600;
}

.tn-import-upload-hint {
  color: var(--tn-600);
}

.tn-import-file {
  display: none;
}

.tn-import-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.tn-task-empty {
  padding: 40px 0;
  color: var(--tn-600);
  font-size: var(--fs-aux);
  text-align: center;
}

.tn-task-table {
  th,
  td {
    padding: 7px 8px;
  }
}

.tn-task-muted {
  color: var(--tn-400);
}
</style>
