import type { Ref } from 'vue';

import { ref } from 'vue';

export const usePreviewFullscreen = (previewContainerRef: Ref<HTMLElement | undefined>) => {
  const fullscreen = ref(false);

  const toggleFullscreen = async () => {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      fullscreen.value = false;
      return;
    }
    if (!previewContainerRef.value) return;
    await previewContainerRef.value.requestFullscreen();
    fullscreen.value = true;
  };

  return { fullscreen, toggleFullscreen };
};
