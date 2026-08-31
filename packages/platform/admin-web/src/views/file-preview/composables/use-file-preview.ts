import type { FileWebPackageResponseVo } from '@admin-web/apis/file-web-preview/index.type';

import {
  createFileWebPreviewSession,
  getFileWebPackageStatus,
  prepareFileWebPackage,
} from '@admin-web/apis/file-web-preview';
import { FileWebPackageStatus } from '@admin-web/apis/file-web-preview/index.type';
import { t } from '@admin-web/i18n';
import { envMicrServices, envVariables } from '@admin-web/utils/env-var';
import {
  FILE_WEB_PREVIEW_POLL_INTERVAL,
  FILE_WEB_PREVIEW_RENEW_AHEAD_MS,
} from '@admin-web/views/file-preview/file-preview.type';
import { computed, onBeforeUnmount, ref, shallowRef } from 'vue';

export const useFilePreview = (fileEntryId: number) => {
  const packageInfo = ref<FileWebPackageResponseVo>();
  const htmlEntries = shallowRef<string[]>([]);
  const selectedEntry = ref('');
  const previewUrl = ref('');
  const loading = ref(false);
  const errorMessage = ref('');
  const sessionExpiresAt = ref('');
  let pollTimer: number | undefined;
  let renewTimer: number | undefined;

  const isReady = computed(() => packageInfo.value?.status === FileWebPackageStatus.Ready);

  const clearTimers = () => {
    if (pollTimer !== undefined) window.clearTimeout(pollTimer);
    if (renewTimer !== undefined) window.clearTimeout(renewTimer);
    pollTimer = undefined;
    renewTimer = undefined;
  };

  const buildPreviewUrl = (token: string, entryPath: string) => {
    const encodedPath = entryPath
      .split('/')
      .map(segment => encodeURIComponent(segment))
      .join('/');
    return (
      `${envVariables.baseUrl}/${envMicrServices.fileServer}` +
      `/web-previews/${encodeURIComponent(token)}/${encodedPath}`
    );
  };

  const scheduleRenew = () => {
    if (renewTimer !== undefined) window.clearTimeout(renewTimer);
    renewTimer = undefined;
    if (!sessionExpiresAt.value) return;
    const expiresAt = new Date(sessionExpiresAt.value).getTime();
    const delay = Math.max(1000, expiresAt - Date.now() - FILE_WEB_PREVIEW_RENEW_AHEAD_MS);
    renewTimer = window.setTimeout(() => {
      void createSession();
    }, delay);
  };

  const createSession = async () => {
    if (!selectedEntry.value) return;
    try {
      const { data } = await createFileWebPreviewSession(fileEntryId, {
        entryPath: selectedEntry.value,
      });
      sessionExpiresAt.value = data.expiresAt;
      previewUrl.value = buildPreviewUrl(data.token, data.entryPath);
      scheduleRenew();
    } catch (error) {
      logger.error(error);
      errorMessage.value = t('file_preview.session_failed');
    }
  };

  const applyPackageInfo = async (data: FileWebPackageResponseVo) => {
    packageInfo.value = data;
    htmlEntries.value = data.htmlEntries || [];
    if (data.status === FileWebPackageStatus.Ready) {
      selectedEntry.value = selectedEntry.value || data.entryPath || htmlEntries.value[0] || '';
      await createSession();
      return;
    }
    if (data.status === FileWebPackageStatus.Failed) {
      errorMessage.value = data.errorMessage || t('file_preview.parse_failed');
      return;
    }
    pollTimer = window.setTimeout(() => {
      void pollStatus();
    }, FILE_WEB_PREVIEW_POLL_INTERVAL);
  };

  const pollStatus = async () => {
    try {
      const { data } = await getFileWebPackageStatus(fileEntryId);
      await applyPackageInfo(data);
    } catch (error) {
      logger.error(error);
      errorMessage.value = t('file_preview.status_failed');
    }
  };

  const prepare = async () => {
    clearTimers();
    loading.value = true;
    errorMessage.value = '';
    try {
      const { data } = await prepareFileWebPackage(fileEntryId);
      await applyPackageInfo(data);
    } catch (error) {
      logger.error(error);
      errorMessage.value = t('file_preview.prepare_failed');
    } finally {
      loading.value = false;
    }
  };

  const changeEntry = async (entryPath: string) => {
    selectedEntry.value = entryPath;
    previewUrl.value = '';
    if (renewTimer !== undefined) window.clearTimeout(renewTimer);
    renewTimer = undefined;
    try {
      await createSession();
    } catch (error) {
      logger.error(error);
      errorMessage.value = t('file_preview.session_failed');
    }
  };

  const refresh = async () => {
    previewUrl.value = '';
    await createSession();
  };

  onBeforeUnmount(clearTimers);

  return {
    packageInfo,
    htmlEntries,
    selectedEntry,
    previewUrl,
    loading,
    errorMessage,
    isReady,
    prepare,
    changeEntry,
    refresh,
  };
};
