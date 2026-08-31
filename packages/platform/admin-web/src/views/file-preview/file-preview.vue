<template>
  <div class="file-preview plt-container">
    <div class="file-preview__toolbar plt-header">
      <plt-action-button-area :action-button-list="actionButtonList" />
      <span class="file-preview__name">{{ fileName }}</span>
      <plt-select
        v-if="htmlEntries.length > 1"
        :model-value="selectedEntry"
        :placeholder="$t('admin-web.file_preview.entry_placeholder')"
        @change="changeEntry"
      >
        <el-option v-for="entry in htmlEntries" :key="entry" :label="entry" :value="entry" />
      </plt-select>
    </div>

    <div ref="previewContainerRef" class="file-preview__main plt-main">
      <div v-if="loading" class="file-preview__state">
        {{ $t('admin-web.file_preview.preparing') }}
      </div>
      <div v-else-if="errorMessage" class="file-preview__state file-preview__state--error">
        <span>{{ errorMessage }}</span>
        <el-button type="primary" @click="prepare">
          {{ $t('admin-web.file_preview.retry') }}
        </el-button>
      </div>
      <iframe
        v-else-if="previewUrl"
        :key="previewUrl"
        class="file-preview__iframe"
        :src="previewUrl"
        :title="$t('admin-web.file_preview.iframe_title')"
        sandbox="allow-scripts allow-forms allow-modals allow-popups allow-downloads"
        referrerpolicy="no-referrer"
        allow="fullscreen; autoplay"
      />
      <plt-empty v-else />
    </div>
  </div>
</template>

<script lang="ts" setup>
import { t } from '@admin-web/i18n';
import { filePreview } from '@admin-web/views/file-preview/file-preview';
import { PltActionButtonEnum } from '@io-platform/core-ui/src';
import { computed } from 'vue';

const {
  previewContainerRef,
  fileName,
  htmlEntries,
  selectedEntry,
  previewUrl,
  loading,
  errorMessage,
  prepare,
  changeEntry,
  refresh,
  toggleFullscreen,
  goBack,
} = filePreview();

const actionButtonList = computed(() => [
  {
    label: t('file_preview.back'),
    buttonType: PltActionButtonEnum.Button,
    icon: 'icon-plt-arrow-left',
    operator: goBack,
  },
  {
    label: t('file_preview.refresh'),
    buttonType: PltActionButtonEnum.Button,
    icon: 'icon-plt-refresh',
    disabled: !previewUrl.value,
    operator: refresh,
  },
  {
    label: t('file_preview.fullscreen'),
    buttonType: PltActionButtonEnum.Button,
    icon: 'icon-plt-fullscreen',
    disabled: !previewUrl.value,
    operator: toggleFullscreen,
  },
]);
</script>

<style lang="scss" scoped>
.file-preview {
  &__toolbar {
    align-items: center;
    gap: var(--plt-margin-m);
    padding-right: var(--plt-padding-s);
    padding-left: var(--plt-padding-s);
    background: var(--plt-color-bg-container);
    border-bottom: 1px solid var(--plt-color-border-light);
  }

  &__name {
    min-width: 0;
    overflow: hidden;
    color: var(--plt-color-text-primary);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__main {
    display: flex;
    background: var(--plt-color-bg-page);
  }

  &__iframe {
    width: 100%;
    height: 100%;
    border: 0;
    background: var(--plt-color-white);
  }

  &__state {
    display: flex;
    gap: var(--plt-margin-m);
    align-items: center;
    justify-content: center;
    width: 100%;
    color: var(--plt-color-text-secondary);

    &--error {
      color: var(--plt-color-danger);
    }
  }
}
</style>
