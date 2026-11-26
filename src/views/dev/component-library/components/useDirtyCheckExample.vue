<script lang="ts" setup>
import { reactive, ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnDialog } from '@/components/TnDialog'
import { TnInput } from '@/components/TnInput'
import { useDirtyCheck } from '@/hooks/web/useDirtyCheck'

defineOptions({ name: 'UseDirtyCheckExample' })

const message = useMessage()

const form = reactive({
  id: 1,
  name: '华东物流有限公司',
  contact: '张伟',
  updatedTime: ''
})

// id / updatedTime 不参与比对
// 注意：必须解构取 ref，模板才会自动解包；写 dirty.isDirty 拿到的是 Ref 对象（恒真）
const { isDirty, changedFields, snapshot, restore, guard } = useDirtyCheck(() => form, {
  ignore: ['updatedTime']
})

const askVisible = ref(false)
let resolveAsk: ((v: boolean) => void) | null = null

const ask = () =>
  new Promise<boolean>((resolve) => {
    resolveAsk = resolve
    askVisible.value = true
  })

const answer = (ok: boolean) => {
  askVisible.value = false
  resolveAsk?.(ok)
  resolveAsk = null
}

const loadDetail = () => {
  form.name = '华东物流有限公司'
  form.contact = '张伟'
  snapshot()
  message.info('已回填详情并登记基线')
}

const leave = async () => {
  const ok = await guard(ask)
  if (!ok) return
  message.success('已离开（脏检查放行）')
}

const undo = () => {
  restore()
  message.info('已撤销到基线')
}

loadDetail()
</script>

<template>
  <div class="tn-example">
    <div class="ex-section">
      <h3>useDirtyCheck（脏检查：按契约字段比对，离开前拦截）</h3>
      <div class="ex-row">
        <TnInput v-model="form.name" placeholder="客户全称" style="width: 240px" />
        <TnInput v-model="form.contact" placeholder="联系人" style="width: 180px" />
      </div>
      <p class="ex-tip">
        是否脏：<b>{{ isDirty ? '是' : '否' }}</b>
        <span v-if="changedFields.length">（变更字段：{{ changedFields.join('、') }}）</span>
      </p>
      <div class="ex-row">
        <TnButton @click="loadDetail">重载详情并登记基线</TnButton>
        <TnButton :disabled="!isDirty" @click="undo">撤销修改</TnButton>
        <TnButton variant="primary" @click="leave">离开页面</TnButton>
      </div>

      <TnDialog v-model="askVisible" title="未保存的修改" width="420px">
        <p class="ex-text">当前表单有未保存的修改，离开后将丢失，是否继续？</p>
        <template #footer>
          <div class="ex-foot">
            <TnButton @click="answer(false)">留在本页</TnButton>
            <TnButton variant="primary" @click="answer(true)">放弃修改</TnButton>
          </div>
        </template>
      </TnDialog>
    </div>
  </div>
</template>

<style scoped lang="scss">
.tn-example {
  padding: 16px;
  font-family: var(--tn-font);
}
.ex-section h3 {
  margin: 0 0 10px;
  color: var(--tn-900);
  font-size: 14px;
}
.ex-row {
  display: flex;
  gap: 10px;
  align-items: center;
  flex-wrap: wrap;
}
.ex-tip {
  margin: 10px 0;
  color: var(--tn-500);
  font-size: var(--fs-aux);

  b {
    color: var(--tn-primary);
  }
}
.ex-text {
  margin: 0;
  color: var(--tn-800);
  font-size: var(--fs-body);
  line-height: 1.7;
}
.ex-foot {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
</style>
