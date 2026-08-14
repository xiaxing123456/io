<template>
  <div class="plt-container">
    <div class="plt-action-bar"></div>
    <div class="plt-grid-wrap">
      <plt-tree
        ref="treeRef"
        v-bind="treeOptions"
        :menuConfig="menuConfig"
        @current-change="handleCurrentChange"
        @menuClick="triggerMenuClick"
      >
        <template #title="{ node }">
          <plt-icon :svg="Folder"></plt-icon>
          <span>{{ node.folderName }}</span>
        </template>
      </plt-tree>
    </div>
  </div>

  <!-- 新增文件夹 -->
  <add-folder-dialog
    v-if="addFolderDialogInfo.show"
    v-model="addFolderDialogInfo.show"
    :folder="addFolderDialogInfo.folder"
  ></add-folder-dialog>
</template>
<script lang="ts" setup>
import AddFolderDialog from '@admin-web/views/file-management/components/folder-tree/components/add-folder-dialog/add-folder-dialog.vue';

import Folder from '@admin-web/assets/file-icon/folder.svg?raw';

import { folderTree } from '@admin-web/views/file-management/components/folder-tree/folder-tree';

const {
  treeRef,
  treeOptions,
  handleCurrentChange,
  menuConfig,
  addFolderDialogInfo,
  triggerMenuClick,
} = folderTree();
</script>

<style lang="scss" scoped></style>
