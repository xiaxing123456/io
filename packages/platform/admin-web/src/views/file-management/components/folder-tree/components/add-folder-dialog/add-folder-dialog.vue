<template>
  <plt-dialog
    :model-value="modelValue"
    title="新建文件夹"
    width="400px"
    height="300px"
    :before-hide-method="handleClose"
    @show="showDialog"
  >
    <div class="plt-dialog-container">
      <el-form ref="formRef" label-position="top" :model="formData">
        <el-form-item label="名称">
          <el-input v-model="formData.folderName"> </el-input>
        </el-form-item>
        <el-form-item label="父节点">
          <el-input v-model="formData.paraentFolder" class="input-picker" readonly>
            <template #suffix>
              <el-button class="text-button">
                <plt-icon
                  class="suffix-icon"
                  icon="icon-plt-wenjianjia_kai_Light"
                  color="#ff9946"
                ></plt-icon>
              </el-button>
            </template>
          </el-input>
        </el-form-item>
      </el-form>
    </div>
    <template #footer>
      <el-button @click="handleClose">取消</el-button>
      <el-button type="primary">确定</el-button>
    </template>
  </plt-dialog>
</template>
<script lang="ts" setup>
import type { FileFolderNodeVo } from '@admin-web/apis/file-management/index.type';
import { ref } from 'vue';

const props = withDefaults(
  defineProps<{
    modelValue: boolean;
    folder?: FileFolderNodeVo | null;
  }>(),
  {
    modelValue: false,
    folder: null,
  }
);

const emits = defineEmits<{
  (event: 'update:modelValue', value: boolean): void;
  (event: 'callback', folder: FileFolderNodeVo): void;
}>();

const formData = ref({
  folderName: '',
  paraentFolder: null,
});
/** 关闭弹窗 */
const handleClose = () => {
  emits('update:modelValue', false);
};

const showDialog = () => {};
</script>

<style lang="scss" scoped>
.input-picker {
  :deep(.el-input__wrapper) {
    padding-right: 0;
  }

  button.el-button {
    height: var(--el-input-inner-height);
    .suffix-icon {
      margin-right: 0;
    }
  }
}
</style>
