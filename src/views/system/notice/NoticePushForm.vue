<script lang="ts" setup>
// 推送公告弹窗 · 就地 Tn 化（保持原文件名；口径：产品需求-消息中心 V1.2 DEC-MSG-005）
// 推送 = 把公告内容发站内信给用户；本弹窗即推送执行前的二次确认（原生 SSE/WebSocket 通道选择不在原型口径内）
import { ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnDialog } from '@/components/TnDialog'
import * as NoticeApi from '@/api/system/notice'

defineOptions({ name: 'SystemNoticePushForm' })

const message = useMessage()
const emit = defineEmits(['success'])

const visible = ref(false)
const submitting = ref(false)
const pushing = ref<{ id?: number; title?: string }>({})

/** 打开弹窗：row 为待推送的公告行 */
const open = (row: any) => {
  pushing.value = { id: row.id, title: row.title }
  visible.value = true
}
defineExpose({ open })

/** 确认推送 */
const submit = async () => {
  submitting.value = true
  try {
    await NoticeApi.pushNotice(pushing.value.id!)
    message.success('推送成功，公告内容已作为站内信发给用户')
    visible.value = false
    emit('success')
  } catch {
    // 请求层已统一提示，页面不重复弹
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <TnDialog :model-value="visible" title="推送公告" width="440px" @update:modelValue="visible = $event">
    <p class="push-text">
      将把公告<span class="push-title" data-token="title">「{{ pushing.title || '-' }}」</span>的内容作为站内信发送给用户，
      接收人可在「我的站内信」查看；推送立即生效，请确认后执行。
    </p>
    <template #footer>
      <div class="push-foot">
        <TnButton @click="visible = false">取 消</TnButton>
        <TnButton variant="primary" :loading="submitting" @click="submit">
          {{ submitting ? '推送中…' : '确认推送' }}
        </TnButton>
      </div>
    </template>
  </TnDialog>
</template>

<style scoped lang="scss">
.push-text {
  margin: 0;
  color: var(--tn-600);
  font-size: var(--fs-aux);
  line-height: 1.9;
}

.push-title {
  color: var(--tn-800);
  font-weight: 600;
}

.push-foot {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
</style>
