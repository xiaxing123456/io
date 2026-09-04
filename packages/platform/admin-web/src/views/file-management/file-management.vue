<template>
  <div class="plt-container">
    <plt-mobile-container v-bind="layoutOption">
      <template #tree>
        <folder-tree ref="treeRef"></folder-tree>
      </template>
      <template #content>
        <file-table v-if="folderNode" :folderNode="folderNode"></file-table>
      </template>
      <template #details>
        <file-details></file-details>
      </template>
    </plt-mobile-container>
  </div>
</template>
<script lang="ts" setup>
import FileDetails from '@admin-web/views/file-management/components/file-details/file-details.vue';
import FileTable from '@admin-web/views/file-management/components/file-table/file-table.vue';
import FolderTree from '@admin-web/views/file-management/components/folder-tree/folder-tree.vue';

import { fileManagement } from '@admin-web/views/file-management/file-management';

const { layoutOption, treeRef, folderNode } = fileManagement();
</script>

<style lang="scss" scoped></style>
