<template>
  <div ref="pltMobileContainerRef" class="plt-mobile-container">
    <Splitpanes
      v-if="isContainerReady"
      :class="['plt-mobile-container__splitpanes', props.splitpanesClass]"
      :style="props.splitpanesStyle"
      :rtl="props.rtl"
      :first-splitter="props.firstSplitter"
      :horizontal="splitpanesHorizontal"
      :push-other-panes="props.pushOtherPanes"
      :maximize-panes="props.dblClickSplitter"
      @ready="onReady"
      @resize="handleResize"
      @resized="handleResized"
    >
      <Pane
        v-for="(pane, index) in resolvedPanes"
        :key="pane.key"
        v-bind="getPaneAttrs(pane)"
        :class="['plt-mobile-container__pane', pane.class]"
        :style="pane.style"
        :size="pane.size"
        :min-size="pane.minSize"
        :max-size="pane.maxSize"
      >
        <slot
          :name="getPaneSlotName(pane, index)"
          :pane="pane.config"
          :index="index"
          :size="paneSizeInfos[index]"
          :data="pane.config.data"
        >
          <slot
            name="default"
            :pane="pane.config"
            :index="index"
            :size="paneSizeInfos[index]"
            :data="pane.config.data"
          />
        </slot>
      </Pane>
    </Splitpanes>
  </div>
</template>

<script lang="ts" setup>
import type {
  PltMobileContainerProps,
  PltMobileContainerResizePayload,
  PltMobileContainerResizedPayload,
} from '../../types/plt-mobile-container/plt-mobile-container';

import { Pane, Splitpanes } from 'splitpanes';
import 'splitpanes/dist/splitpanes.css';
import { pltMobileContainer } from './plt-mobile-container';
import './plt-mobile-container.scss';

const props = withDefaults(defineProps<PltMobileContainerProps>(), {
  rtl: false,
  firstSplitter: false,
  horizontal: false,
  pushOtherPanes: false,
  dblClickSplitter: false,
});
const emits = defineEmits<{
  (event: 'resize', payload: PltMobileContainerResizePayload): void;
  (event: 'resized', payload: PltMobileContainerResizedPayload): void;
  (event: 'size-change', payload: PltMobileContainerResizedPayload): void;
}>();

const {
  pltMobileContainerRef,
  splitpanesHorizontal,
  isContainerReady,
  resolvedPanes,
  paneSizeInfos,
  onReady,
  onResize,
  onResized,
} = pltMobileContainer({ props });

const handleResize = (payload: Parameters<typeof onResize>[0]) => {
  emits('resize', onResize(payload));
};

const handleResized = (payload: Parameters<typeof onResized>[0]) => {
  const enrichedPayload = onResized(payload);
  emits('resized', enrichedPayload);
  emits('size-change', enrichedPayload);
};

const getPaneAttrs = (pane: (typeof resolvedPanes.value)[number]) => {
  const attrs = { ...pane.attrs };
  delete attrs.class;
  delete attrs.style;
  delete attrs.snapSize;
  return attrs;
};

const getPaneSlotName = (pane: (typeof resolvedPanes.value)[number], index: number) => {
  return pane.config.slot || `pane-${index}`;
};

defineOptions({
  name: 'PltMobileContainer',
});

defineExpose({
  pltMobileContainerRef,
});
</script>

<style lang="scss" scoped></style>
