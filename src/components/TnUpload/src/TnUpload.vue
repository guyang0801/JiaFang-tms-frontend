<script lang="ts" setup>
// TnUpload · 文件/图片上传（tn 外壳）
// 内核：UploadFile（芋道全局上传件，infra 文件服务）——Tn 薄封装只做皮肤与口径归一，不写业务字段
// 单文件（limit=1）回写 string；多文件回写 string[]；disabled 模式为只读文件清单（详情复用）
import UploadFile from '@/components/UploadFile/src/UploadFile.vue'

defineOptions({ name: 'TnUpload' })

const props = defineProps({
  modelValue: { type: [String, Array] as any, required: true },
  fileType: { type: Array, default: () => ['doc', 'xls', 'ppt', 'txt', 'pdf'] }, // 扩展名白名单，空数组不限制
  fileSize: { type: Number, default: 5 }, // 大小限制(MB)
  limit: { type: Number, default: 5 }, // 数量限制
  drag: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false }, // true=只读清单（详情展示用）
  isShowTip: { type: Boolean, default: true }, // 大小/格式提示
  directory: { type: String }, // 上传目录
  width: { type: String, default: '100%' }
})

const emit = defineEmits<{
  (e: 'update:modelValue', v: any): void
}>()
</script>

<template>
  <div class="tn-upload" :style="{ width }">
    <UploadFile
      :model-value="modelValue"
      :file-type="fileType"
      :file-size="fileSize"
      :limit="limit"
      :drag="drag"
      :disabled="disabled"
      :is-show-tip="isShowTip"
      :directory="directory"
      v-bind="$attrs"
      @update:model-value="emit('update:modelValue', $event)"
    />
  </div>
</template>

<style scoped lang="scss">
.tn-upload {
  font-family: var(--tn-font);
  font-size: var(--tn-fs-ctl);

  /* 触发按钮归一 tn 口径：高度令牌与表单控件一致（DESIGN §五） */
  :deep(.el-button) {
    --el-component-size: var(--tn-input-h);
    font-family: var(--tn-font);
    font-size: var(--tn-fs-ctl);
  }

  /* 大小/格式提示归一 tn 次要文字口径 */
  :deep(.el-upload__tip) {
    color: var(--tn-600);
    font-size: var(--fs-mini);
  }

  /* 只读文件清单（disabled 模式）归一卡片口径 */
  :deep(.file-list-item) {
    border-color: var(--tn-200);
    border-radius: var(--tn-radius-md);
    color: var(--tn-800);
    font-size: var(--fs-aux);
  }
}
</style>
