<template>
  <div class="release-resources-play plt-container">
    <header class="release-resources-play__header">
      <div class="release-resources-play__heading">
        <div class="release-resources-play__mark" aria-hidden="true">
          <span></span>
          <span></span>
          <span></span>
        </div>
        <div class="release-resources-play__title-group">
          <h1 class="release-resources-play__title">
            {{ $t('admin-web.file_preview.title') }}
          </h1>
          <p class="release-resources-play__subtitle">
            {{ $t('admin-web.file_preview.subtitle') }}
          </p>
        </div>
      </div>
      <div
        class="release-resources-play__status"
        :class="{ 'is-ready': previewUrl, 'is-error': previewError }"
      >
        <span class="release-resources-play__status-dot" aria-hidden="true"></span>
        <span>
          {{
            previewError
              ? $t('admin-web.file_preview.error')
              : previewUrl
                ? $t('admin-web.file_preview.ready')
                : $t('admin-web.file_preview.loading')
          }}
        </span>
      </div>
    </header>

    <main class="release-resources-play__main plt-main">
      <div class="release-resources-play__stage">
        <div v-if="!previewUrl" class="release-resources-play__loading" role="status">
          <div class="release-resources-play__loading-orbit" aria-hidden="true">
            <span></span>
            <span></span>
            <span></span>
          </div>
          <p class="release-resources-play__loading-title">
            {{ $t('admin-web.file_preview.loading_title') }}
          </p>
          <p class="release-resources-play__loading-description">
            {{ $t('admin-web.file_preview.loading_description') }}
          </p>
        </div>
        <iframe
          v-else
          class="release-resources-play__iframe"
          :src="previewUrl"
          :title="$t('admin-web.file_preview.iframe_title')"
          sandbox="allow-scripts allow-forms allow-modals allow-popups allow-downloads"
          referrerpolicy="no-referrer"
          allow="fullscreen; autoplay"
        />
      </div>
    </main>
  </div>
</template>

<script lang="ts" setup>
import { releaseResourcesPlay } from '@admin-web/views/release-resources-play/release-resources-play';

const { previewError, previewUrl } = releaseResourcesPlay();
</script>

<style lang="scss" scoped>
.release-resources-play {
  overflow: hidden;
  background: var(--plt-color-bg-page);

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--plt-margin-m);
    min-height: var(--plt-btn-height);
    padding: var(--plt-padding-s) var(--plt-padding-l);
    border-bottom: 1px solid var(--plt-color-border-light);
    background: var(--plt-color-bg-container);
  }

  &__heading {
    display: flex;
    align-items: center;
    min-width: 0;
    gap: var(--plt-margin-s);
  }

  &__mark {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    align-items: end;
    gap: var(--plt-margin-xs);
    width: var(--plt-icon-size-header);
    height: var(--plt-icon-size-header);
    padding: var(--plt-padding-xs);
    border-radius: var(--plt-radius-m);
    background: rgba(var(--plt-color-primary-rgb), 0.12);

    span {
      display: block;
      border-radius: var(--plt-radius-xs);
      background: var(--plt-color-primary);

      &:first-child {
        height: 45%;
      }

      &:nth-child(2) {
        height: 70%;
      }

      &:last-child {
        height: 100%;
      }
    }
  }

  &__title-group {
    min-width: 0;
  }

  &__title {
    margin: 0;
    overflow: hidden;
    color: var(--plt-color-text-primary);
    font-size: var(--plt-font-size-ms);
    font-weight: var(--plt-font-weight-medium);
    line-height: var(--plt-btn-height);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__subtitle {
    margin: 0;
    overflow: hidden;
    color: var(--plt-color-text-secondary);
    font-size: var(--plt-font-size-xxs);
    line-height: var(--plt-btn-height);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__status {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: var(--plt-margin-xs);
    color: var(--plt-color-text-secondary);
    font-size: var(--plt-font-size-xxs);

    &.is-ready {
      color: var(--plt-color-success);
    }
  }

  &__status-dot {
    width: var(--plt-font-size-xxs);
    height: var(--plt-font-size-xxs);
    border-radius: 50%;
    background: var(--plt-color-text-secondary);
    box-shadow: 0 0 0 var(--plt-margin-xs) rgba(var(--plt-color-primary-rgb), 0.06);

    .is-ready & {
      background: var(--plt-color-success);
      box-shadow: 0 0 0 var(--plt-margin-xs) rgba(var(--plt-color-primary-rgb), 0.12);
    }
  }

  &__main {
    display: flex;
    min-height: 0;
    padding: var(--plt-padding-l);
    background: var(--plt-color-bg-page);
  }

  &__stage {
    position: relative;
    display: flex;
    flex: 1;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
    align-items: center;
    justify-content: center;
    border: 1px solid rgba(var(--plt-color-primary-rgb), 0.18);
    border-radius: var(--plt-radius-m);
    background-color: var(--plt-color-bg-elevated);
    background-image:
      linear-gradient(rgba(var(--plt-color-primary-rgb), 0.06) 1px, transparent 1px),
      linear-gradient(90deg, rgba(var(--plt-color-primary-rgb), 0.06) 1px, transparent 1px);
    background-size: var(--plt-btn-height) var(--plt-btn-height);
    box-shadow: var(--plt-shadow-popup);
  }

  &__stage::after {
    position: absolute;
    inset: 0;
    pointer-events: none;
    content: '';
    background: radial-gradient(
      circle at 50% 50%,
      rgba(var(--plt-color-primary-rgb), 0.11),
      transparent 60%
    );
  }

  &__iframe {
    position: relative;
    z-index: 1;
    width: 100%;
    height: 100%;
    border: 0;
    border-radius: var(--plt-radius-s);
    background: var(--plt-color-white);
    box-shadow: var(--plt-shadow-popup);
  }

  &__loading {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--plt-margin-s);
    padding: var(--plt-padding-xxl);
    text-align: center;
  }

  &__loading-orbit {
    display: flex;
    align-items: flex-end;
    gap: var(--plt-margin-xs);
    height: var(--plt-icon-size-header);

    span {
      width: var(--plt-font-size-xxs);
      border-radius: var(--plt-radius-xs);
      background: var(--plt-color-primary);
      animation: release-resources-play-pulse 1.1s ease-in-out infinite;

      &:first-child {
        height: 45%;
      }

      &:nth-child(2) {
        height: 75%;
        animation-delay: 0.14s;
      }

      &:last-child {
        height: 100%;
        animation-delay: 0.28s;
      }
    }
  }

  &__loading-title {
    margin: 0;
    color: var(--plt-color-text-primary);
    font-size: var(--plt-font-size-s);
    font-weight: var(--plt-font-weight-medium);
  }

  &__loading-description {
    max-width: calc(var(--plt-btn-height) * 10);
    margin: 0;
    color: var(--plt-color-text-secondary);
    font-size: var(--plt-font-size-xs);
  }
}

@keyframes release-resources-play-pulse {
  0%,
  100% {
    opacity: 0.35;
    transform: scaleY(0.75);
  }

  50% {
    opacity: 1;
    transform: scaleY(1);
  }
}

@media (max-width: 640px) {
  .release-resources-play {
    &__header {
      align-items: flex-start;
      flex-direction: column;
    }

    &__main {
      padding: var(--plt-padding-s);
    }
  }
}
</style>
