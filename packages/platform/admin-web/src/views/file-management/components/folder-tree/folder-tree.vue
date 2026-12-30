<template>
  <div class="plt-container">
    <div class="plt-header">
      <plt-search-button
        v-model="treeOptions.filterValue"
        width="100%"
        showInput
        isShowSearchIcon
      ></plt-search-button>
    </div>
    <div class="plt-main">
      <plt-tree
        ref="treeRef"
        v-bind="treeOptions"
        :menuConfig="menuConfig"
        @current-change="handleCurrentChange"
        @menu-click="triggerMenuClick"
        @node-dblclick="handleNodeDblclick"
        @node-dragend="handleNodeDragend"
      >
        <template #title="{ node }">
          <div
            v-if="editingNodeId === node.id"
            class="folder-node folder-node--editing"
            @click.stop
            @dblclick.stop
          >
            <plt-icon class="folder-node__icon" :svg="Folder"></plt-icon>
            <div class="folder-rename-editor">
              <el-input
                ref="renameInputRef"
                v-model="renameValue"
                :class="{ 'folder-rename-editor__input--error': renameError }"
                :disabled="renameSubmitting"
                @input="value => handleRenameInput(node, value)"
                @blur="submitRename(node)"
              ></el-input>
              <span v-if="renameError" class="folder-rename-editor__error">{{ renameError }}</span>
            </div>
          </div>
          <div v-else class="folder-node">
            <plt-icon class="folder-node__icon" :svg="Folder"></plt-icon>
            <div class="folder-node__name-wrapper">
              <plt-tooltip :content="node.folderName">
                <span class="folder-node__name">{{ node.folderName }}</span>
              </plt-tooltip>
            </div>
          </div>
        </template>
      </plt-tree>
    </div>
  </div>

  <!-- 新增文件夹 -->
  <add-folder-dialog
    v-if="addFolderDialogInfo.show"
    v-model="addFolderDialogInfo.show"
    :folder="addFolderDialogInfo.folder"
    @callback="callbackAddFolderNode"
  ></add-folder-dialog>

  <!-- 移动文件夹 -->
</template>
<script lang="ts" setup>
import AddFolderDialog from '@admin-web/views/file-management/components/folder-tree/components/add-folder-dialog/add-folder-dialog.vue';

import Folder from '@admin-web/assets/file-icon/folder.svg?raw';

import { folderTree } from '@admin-web/views/file-management/components/folder-tree/folder-tree';

const emits = defineEmits(['node-click']);

const {
  treeRef,
  selectNode,
  treeOptions,
  handleCurrentChange,
  handleNodeDragend,

  menuConfig,
  addFolderDialogInfo,
  callbackAddFolderNode,
  triggerMenuClick,

  renameInputRef,
  editingNodeId,
  renameValue,
  renameError,
  renameSubmitting,
  handleNodeDblclick,
  handleRenameInput,
  submitRename,
} = folderTree({ emits });

defineExpose({
  selectNode,
});
</script>

<style lang="scss" scoped>
.folder-node {
  display: flex;
  align-items: center;
  min-width: 0;

  &--editing {
    width: 100%;
    padding: var(--plt-padding-xs) 0;
  }

  &__icon {
    flex-shrink: 0;
    margin-right: var(--plt-margin-xs);
  }

  &__name-wrapper {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.folder-rename-editor {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  line-height: normal;

  &__input--error {
    :deep(.el-input__wrapper) {
      box-shadow: 0 0 0 1px var(--plt-color-danger) inset;
    }
  }

  &__error {
    margin-top: var(--plt-margin-xs);
    color: var(--plt-color-danger);
    font-size: var(--plt-font-size-xxs);
  }
}

:deep(.vxe-tree--node-wrapper:has(.folder-node--editing) > .vxe-tree--node-item) {
  height: auto;
  min-height: var(--vxe-ui-tree-node-height);
  line-height: normal;
}
</style>
