<template>
  <div class="file-preview plt-container">
    <iframe
      class="file-preview__iframe"
      :src="previewUrl"
      :title="$t('admin-web.file_preview.iframe_title')"
      sandbox="allow-scripts allow-forms allow-modals allow-popups allow-downloads"
      referrerpolicy="no-referrer"
      allow="fullscreen; autoplay"
    />
  </div>
</template>

<script lang="ts" setup>
import { filePreview } from '@admin-web/views/file-preview/file-preview';

const { previewUrl } = filePreview();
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
