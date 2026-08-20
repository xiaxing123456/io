<template>
  <div class="app-header">
    <div class="app-header-container">
      <div class="app-header-container-left"></div>
      <div class="app-header-container-middle"></div>
      <div class="app-header-container-right">
        <plt-tooltip :content="uploadTooltip" placement="bottom" :always-show="true">
          <el-button class="text-button" @click="openFileUploadDialog">
            <plt-icon class="icon" :svg="UploadSvg"></plt-icon>
          </el-button>
        </plt-tooltip>
        <user-avatar-button></user-avatar-button>
      </div>
    </div>
    <app-header-tabs></app-header-tabs>
  </div>
  <file-upload-dialog v-model="fileUploadDialogVisible"></file-upload-dialog>
</template>

<script lang="ts" setup>
import AppHeaderTabs from '@admin-web/views/layout/components/app-header/components/app-header-tabs/app-header-tabs.vue';
import FileUploadDialog from '@admin-web/views/layout/components/app-header/components/file-upload-dialog/file-upload-dialog.vue';
import UserAvatarButton from '@admin-web/views/layout/components/app-header/components/user-avatar-button/user-avatar-button.vue';

import { appHeader } from '@admin-web/views/layout/components/app-header/app-header';
import UploadSvg from '@admin-web/assets/images/header/upload.svg?raw';

const { fileUploadDialogVisible, uploadTooltip, openFileUploadDialog } = appHeader();
</script>

<style lang="scss" scoped>
.app-header {
  width: 100%;
  color: var(--plt-color-text-primary);
  background-color: var(--plt-color-bg-container);
  border-bottom: 1px solid var(--plt-color-border-light);

  .app-header-container {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    height: 50px;
    padding: 0 var(--plt-padding-l);

    &-middle {
      flex: 1;
    }

    &-right {
      display: flex;
      align-items: center;

      .icon {
        :deep(svg) {
          margin-right: 0;
        }
      }
    }
  }
}
</style>
