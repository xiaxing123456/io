<template>
  <plt-dialog
    :model-value="modelValue"
    title="新建文件夹"
    width="400px"
    height="400px"
    :before-hide-method="handleClose"
    @show="showDialog"
  >
    <div class="plt-dialog-container">
      <el-form ref="formRef" label-position="top" :model="formData" :rules="rules">
        <el-form-item label="名称" prop="folderName">
          <el-input v-model="formData.folderName"> </el-input>
        </el-form-item>
        <el-form-item label="父节点">
          <el-input
            :model-value="formData.paraentFolder?.folderName"
            class="input-picker"
            readonly
            clearable
          >
            <template #suffix>
              <el-button class="text-button" @click="triggerFolderTreeDialog">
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
      <el-button type="primary" :loading="confirmBtnLoading" @click="handleConfirm">确定</el-button>
    </template>
  </plt-dialog>

  <folder-tree-dialog
    v-if="folderTreeDialogInfo.show"
    v-model="folderTreeDialogInfo.show"
    @callback="callbackNode"
  ></folder-tree-dialog>
</template>
<script lang="ts" setup>
import FolderTreeDialog from '@admin-web/views/file-management/components/folder-tree/components/folder-tree-dialog/folder-tree-dialog.vue';

import type { FileFolderNodeVo } from '@admin-web/apis/file-management/index.type';

import { checkFileFolderName, createFileFolder } from '@admin-web/apis/file-management';
import { useApi } from '@admin-web/composables/use-api';
import { reactive, ref } from 'vue';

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

const formRef = ref();
const formData = ref({
  folderName: '',
  paraentFolder: null as FileFolderNodeVo | null,
});

const validateFolderName = async (_rule: unknown, value: string, callback: any) => {
  try {
    const params = {
      folderName: value,
      parentId: formData.value.paraentFolder?.id || 0,
    };
    const { data } = await checkFileFolderName(params);
    callback(data ? new Error('文件夹名称已存在') : undefined);
  } catch (error) {
    callback(new Error('文件夹名称已存在'));
  }
};
const rules = reactive({
  folderName: [
    { required: true, message: '请输入文件夹名称', trigger: 'blur' },
    { asyncValidator: validateFolderName, trigger: 'blur' },
  ],
});

const showDialog = () => {
  formData.value.paraentFolder = props.folder;
};

const folderTreeDialogInfo = ref({
  show: false,
});
const triggerFolderTreeDialog = () => {
  folderTreeDialogInfo.value.show = true;
};

const callbackNode = (node: FileFolderNodeVo) => {
  formData.value.paraentFolder = node;

  if (!formRef.value) return;
  formRef.value.validate();
};
/** 关闭弹窗 */
const handleClose = () => {
  emits('update:modelValue', false);
};

const { loading: confirmBtnLoading, fetchResource: handleConfirm } = useApi(
  async () => {
    try {
      await formRef.value.validate();

      const params = {
        folderName: formData.value.folderName,
        parentId: formData.value.paraentFolder?.id || 0,
      };
      const { data } = await createFileFolder(params);
      emits('callback', data);
      emits('update:modelValue', false);
    } catch (error) {
      logger.log(error);
    }
  },
  undefined,
  { showLoading: false }
);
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
