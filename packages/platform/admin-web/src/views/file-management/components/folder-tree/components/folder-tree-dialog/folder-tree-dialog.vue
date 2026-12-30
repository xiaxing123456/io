<template>
  <plt-dialog
    :model-value="modelValue"
    title="选择文件夹目录树"
    width="600px"
    :before-hide-method="handleClose"
    @show="showDialog"
  >
    <div ref="pltDialogRef" class="plt-dialog-container">
      <div class="plt-header">
        <plt-search-button
          v-model="treeOptions.filterValue"
          width="100%"
          showInput
          isShowSearchIcon
        ></plt-search-button>
      </div>
      <div class="plt-main">
        <plt-tree ref="treeRef" v-bind="treeOptions" @current-change="handleCurrentChange">
          <template #title="{ node }">
            <plt-icon :svg="Folder"></plt-icon>
            <span>{{ node.folderName }}</span>
          </template>
        </plt-tree>
      </div>
    </div>

    <template #footer>
      <el-button @click="handleClose">取消</el-button>
      <el-button type="primary" :disabled="!selectNode" @click="handleConfirm">确定</el-button>
    </template>
  </plt-dialog>
</template>
<script lang="ts" setup>
import Folder from '@admin-web/assets/file-icon/folder.svg?raw';

import type { FileFolderNodeVo } from '@admin-web/apis/file-management/index.type';
import type { PltTreeProps } from '@io-platform/core-ui/src';

import { getFileFolderList } from '@admin-web/apis/file-management';
import { useApi } from '@admin-web/composables/use-api';
import { flattenTreeUtils } from '@io-platform/core-common';
import { ref } from 'vue';

const props = withDefaults(
  defineProps<{
    modelValue: boolean;
    folderNodes?: FileFolderNodeVo[];
  }>(),
  {
    modelValue: false,
    folderNodes: () => [],
  }
);

const emits = defineEmits<{
  (event: 'update:modelValue', value: boolean): void;
  (event: 'callback', folder: FileFolderNodeVo): void;
}>();

const pltDialogRef = ref();
const treeRef = ref();
const selectNode = ref<FileFolderNodeVo | null>(null);
const treeOptions = ref<PltTreeProps<FileFolderNodeVo>>({
  titleField: 'folderName',
  keyField: 'id',
  parentField: 'parentId',
  transform: true,
  expandAll: true,
  filterValue: '',
  data: [],
});

const initDialog = useApi(async () => {
  try {
    const { data } = await getFileFolderList();

    treeOptions.value.data = flattenTreeUtils.filterFlattenNode(data, props.folderNodes);
  } catch (error) {
    logger.log(error);
  }
}, pltDialogRef).fetchResource;

/** 选中节点 */
const handleCurrentChange = ({ node }: { node: FileFolderNodeVo }) => {
  selectNode.value = node;
};

const showDialog = async () => {
  await initDialog();
};
/** 关闭弹窗 */
const handleClose = () => {
  emits('update:modelValue', false);
};

/** 确定 */
const handleConfirm = () => {
  if (!selectNode.value) return;
  emits('callback', selectNode.value);
  handleClose();
};
</script>

<style lang="scss" scoped></style>
