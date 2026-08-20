<template>
  <div class="plt-container">
    <div class="plt-header">
      <plt-action-button-area :actionButtonList="actionButtonList"> </plt-action-button-area>
    </div>
    <div class="plt-main">
      <plt-grid ref="pltGridRef" v-bind="pltGridOption"> </plt-grid>
    </div>
  </div>

  <multiple-upload
    v-if="multipleUploadDialogInfo.show"
    v-model="multipleUploadDialogInfo.show"
    :folder="multipleUploadDialogInfo.folder"
  ></multiple-upload>
</template>
<script lang="ts" setup>
import MultipleUpload from '@admin-web/views/file-management/components/file-table/components/multiple-upload/multiple-upload.vue';

import { fileTable } from '@admin-web/views/file-management/components/file-table/file-table';

const {
  pltGridRef,
  selectedList,
  pltGridOption,

  actionButtonList,
  multipleUploadDialogInfo,
} = fileTable();
</script>

<style lang="scss" scoped></style>
