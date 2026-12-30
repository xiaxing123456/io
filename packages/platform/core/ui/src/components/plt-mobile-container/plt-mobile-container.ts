import {
  PaneData,
  SplitpanesReadyPayload,
  SplitpanesResizedPayload,
  SplitpanesResizePayload,
} from 'splitpanes';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { PltMobileContainerProps } from '../../types/plt-mobile-container/plt-mobile-container';
import { useComputeLayout } from './composables/use-comput-layout';
import { usePaneSnap } from './composables/use-pane-snap';

export const pltMobileContainer = ({ props }: { props: PltMobileContainerProps }) => {
  const pltMobileContainerRef = ref<HTMLDivElement | null>(null);
  /** 容器尺寸 */
  const containerSize = ref(0);
  /** 窗口数据 */
  const splitpanesPanes = ref<PaneData[]>([]);
  const isContainerReady = ref(false);
  let resizeObserver: ResizeObserver | null = null;

  const splitpanesHorizontal = computed(() => props.horizontal === true);

  const updateContainerSize = () => {
    const element = pltMobileContainerRef.value;
    if (!element) return;

    const rect = element.getBoundingClientRect();
    const size = splitpanesHorizontal.value ? rect.height : rect.width;
    containerSize.value = size;
    if (size > 0) isContainerReady.value = true;
  };

  const { resolvedPanes, paneSizeInfos, getPaneSizeInfos } = useComputeLayout({
    props,
    containerSize,
    splitpanesPanes,
  });
  const { applyPaneSnap } = usePaneSnap({ resolvedPanes });

  const enrichPayload = <T extends { panes: PaneData[] }>(payload: T) => {
    const panes = applyPaneSnap(payload);
    splitpanesPanes.value = panes;

    return {
      ...payload,
      panes,
      orientation: splitpanesHorizontal.value ? ('column' as const) : ('row' as const),
      containerSize: containerSize.value,
      paneSizes: getPaneSizeInfos(panes),
    };
  };

  const onReady = (payload: SplitpanesReadyPayload) => {
    splitpanesPanes.value = payload.panes;
  };

  const onResize = (payload: SplitpanesResizePayload) => {
    return enrichPayload(payload);
  };

  const onResized = (payload: SplitpanesResizedPayload) => {
    return enrichPayload(payload);
  };

  watch(splitpanesHorizontal, () => {
    nextTick(updateContainerSize);
  });

  onMounted(() => {
    nextTick(updateContainerSize);

    if (typeof ResizeObserver !== 'undefined' && pltMobileContainerRef.value) {
      resizeObserver = new ResizeObserver(updateContainerSize);
      resizeObserver.observe(pltMobileContainerRef.value);
    }

    window.addEventListener('resize', updateContainerSize);
  });

  onBeforeUnmount(() => {
    resizeObserver?.disconnect();
    window.removeEventListener('resize', updateContainerSize);
  });

  return {
    pltMobileContainerRef,
    splitpanesHorizontal,
    isContainerReady,
    resolvedPanes,
    paneSizeInfos,
    onReady,
    onResize,
    onResized,
  };
};
