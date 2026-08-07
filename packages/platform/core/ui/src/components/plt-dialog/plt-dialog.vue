<template>
  <vxe-modal ref="pltDialogRef" v-bind="modalAttrs" :show-footer="showFooter">
    <template v-for="slotName in passthroughSlotNames" :key="slotName" #[slotName]="slotProps">
      <slot :name="slotName" v-bind="slotProps || {}" />
    </template>
    <template #title="slotProps">
      <slot v-if="$slots.title" name="title" v-bind="slotProps"></slot>
      <plt-tooltip v-else :content="props.title">
        <span>{{ props.title }}</span>
      </plt-tooltip>
    </template>
    <template v-if="showFooter" #footer="slotProps">
      <slot name="footer" v-bind="slotProps"></slot>
    </template>
  </vxe-modal>
</template>
<script lang="ts" setup>
import type { PltDialogEmits, PltDialogProps } from '../../types/plt-dialog/plt-dialog';

import { computed, useSlots } from 'vue';
import { pltDialog } from './plt-dialog';

defineOptions({
  name: 'PltDialog',
  inheritAttrs: false,
});

const props = withDefaults(defineProps<PltDialogProps>(), {
  showZoom: true,
  resize: true,
  showMinimize: false,
  escClosable: true,
  minWidth: 320,
  minHeight: 280,
  width: '40%',
  height: '70%',
  mask: false,
  maskClosable: false,
  showFooter: undefined,
  className: '',
});
const emits = defineEmits<PltDialogEmits>();
const slots = useSlots();

/**
 * footer 插槽存在时默认显示底部区域，不再要求调用方重复传入 show-footer。
 * 若业务明确需要隐藏已提供的 footer，可通过 :show-footer="false" 覆盖自动行为。
 */
const showFooter = computed(() => props.showFooter ?? Boolean(slots.footer));

const dialogInnerSlotNames = ['title', 'footer'];
const passthroughSlotNames = computed(() =>
  Object.keys(slots).filter(slotName => !dialogInnerSlotNames.includes(slotName))
);

const { pltDialogRef, modalAttrs } = pltDialog(props, emits);
</script>

<style lang="scss">
@use './plt-dialog.scss';
</style>
