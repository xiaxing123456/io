<template>
  <div class="plt-empty">
    <div class="plt-empty__image">
      <slot name="image">
        <div :style="imageStyle">
          <img :src="image" />
        </div>
      </slot>
    </div>
    <div class="plt-empty__description">
      <slot name="description">
        <p>{{ emptyDescription }}</p>
      </slot>
    </div>
    <div class="plt-empty__bottom">
      <slot></slot>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue';
import empty from '../../assets/images/empty/table-empty.webp';
import { translatePlatform } from '../../locale';
import { PltEmptyProps } from '../../types/plt-empty/plt-empty';

defineOptions({
  name: 'PltEmpty',
});

const props = withDefaults(defineProps<PltEmptyProps>(), {
  image: empty,
  width: '',
  height: '',
});

const emptyDescription = computed(
  () => props.description || translatePlatform('empty.description')
);

const imageWidth = computed(() => {
  if (typeof props.width === 'number') return `${props.width}px`;
  return props.width;
});

const imageHeight = computed(() => {
  if (typeof props.height === 'number') return `${props.height}px`;
  return props.height;
});

const imageStyle = computed(() => {
  const params = {} as Record<string, string>;
  if (imageHeight.value) params.height = imageHeight.value;
  if (imageWidth.value) params.width = imageWidth.value;
  return params;
});
</script>

<style lang="scss" scoped>
.plt-empty {
  display: flex;
  justify-content: center;
  align-items: center;
  flex-direction: column;
  box-sizing: border-box;
}

.plt-empty .plt-empty__image img {
  user-select: none;
  width: 100%;
  height: 100%;
  vertical-align: top;
  object-fit: contain;
}

.plt-empty .plt-empty__description {
  margin-top: var(--plt-padding-s);
  font-size: var(--plt-font-size-xs);
  box-sizing: border-box;
}

.plt-empty .plt-empty__bottom {
  margin-top: var(--plt-padding-xl);
}

.plt-empty .plt-empty__bottom .el-button + .el-button {
  margin-left: var(--plt-padding-xxl);
}
</style>
