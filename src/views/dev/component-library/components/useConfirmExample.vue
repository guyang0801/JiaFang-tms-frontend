<script lang="ts" setup>
import { ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnDialog } from '@/components/TnDialog'
import { useConfirm } from '@/hooks/web/useConfirm'

defineOptions({ name: 'UseConfirmExample' })

const lastAction = ref('（尚未执行）')

const { confirmState, confirmLoading, askConfirm, closeConfirm, runConfirm } = useConfirm()

const askDelete = () => {
  askConfirm('删除示例数据', '删除后不可恢复，请确认继续。', async () => {
    await new Promise((resolve) => setTimeout(resolve, 400))
    lastAction.value = '已执行删除'
  })
}

const askDisable = () => {
  askConfirm('停用示例账号', '停用后该账号无法登录。', async () => {
    await new Promise((resolve) => setTimeout(resolve, 400))
    lastAction.value = '已执行停用'
  }, true, '停用')
}
</script>

<template>
  <div class="example-block">
    <p class="example-tip">二次确认状态机由 useConfirm 统一维护，弹窗用登记件 TnDialog。</p>
    <div class="example-actions">
      <TnButton type="danger" @click="askDelete">危险确认</TnButton>
      <TnButton @click="askDisable">普通确认（自定义文案）</TnButton>
    </div>
    <p class="example-result">最近操作：{{ lastAction }}</p>

    <TnDialog
      v-model="confirmState.visible"
      :title="confirmState.title"
      :danger="confirmState.danger"
      :ok-text="confirmState.okText"
      :loading="confirmLoading"
      @close="closeConfirm"
      @confirm="runConfirm"
    >
      {{ confirmState.text }}
    </TnDialog>
  </div>
</template>

<style scoped>
.example-block {
  padding: 12px;
}
.example-tip {
  margin: 0 0 12px;
  color: var(--tn-text-secondary, #64748b);
  font-size: 13px;
}
.example-actions {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}
.example-result {
  margin: 0;
  font-size: 13px;
}
</style>
