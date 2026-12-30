<template>
  <div class="plt-search-button" :style="visible ? { width: inputWidth } : undefined">
    <el-button v-show="!visible" class="text-button" :disabled="disabled" @click="triggerVisible">
      <plt-icon
        icon="icon-plt-uiserach"
        class="plt-search-button__trigger-icon plt-theme-font"
        :size="16"
      />
      {{ searchText }}
    </el-button>

    <el-input
      v-if="visible"
      ref="searchInput"
      v-bind="attrs"
      v-model="searchValue"
      class="plt-search-button__input"
      :class="{
        'is-real-time': realTime || isShowSearchIcon,
        'has-background': needBackground,
        'has-search-button': showButton && !showInput,
      }"
      :placeholder="placeholder"
      :style="{ width: inputWidth }"
      clearable
      :validate-event="false"
      @blur="inputBlur"
      @clear="clear"
      @input="onInput"
      @keyup.enter="handleSearch"
    >
      <template #suffix>
        <plt-icon
          v-if="(realTime || isShowSearchIcon) && !searchValue"
          icon="icon-plt-uiserach"
          :size="18"
        />
        <el-button
          v-else-if="showButton && !showInput"
          type="primary"
          :data-uuid="searchButtonId"
          @click="handleSearch"
        >
          <plt-icon icon="icon-plt-uiserach" :size="16" />
        </el-button>
      </template>
    </el-input>
  </div>
</template>

<script lang="ts" setup>
import type {
  PltSearchButtonEmits,
  PltSearchButtonProps,
} from '../../types/plt-search-button/plt-search-button';

import { ref, useAttrs } from 'vue';
import PltIcon from '../plt-icon/plt-icon.vue';
import { pltSearchButton, type PltSearchInputInstance } from './plt-search-button';

defineOptions({
  name: 'PltSearchButton',
  inheritAttrs: false,
});

const props = withDefaults(defineProps<PltSearchButtonProps>(), {
  modelValue: '',
  placeholder: '',
  showInput: false,
  showButton: true,
  width: 240,
  realTime: false,
  disabled: false,
  isShowSearchIcon: false,
  isClearToSearch: true,
  needBackground: false,
  isTrimBlank: true,
});
const emits = defineEmits<PltSearchButtonEmits>();
const attrs = useAttrs();
const searchInput = ref<PltSearchInputInstance>();

const {
  clear,
  clearSearchValue,
  closeSearch,
  handleSearch,
  inputBlur,
  inputWidth,
  onInput,
  placeholder,
  searchButtonId,
  searchText,
  searchValue,
  triggerVisible,
  visible,
} = pltSearchButton(props, emits, searchInput);

defineExpose({ closeSearch, clearSearchValue, searchValue });
</script>

<style lang="scss" scoped>
.plt-search-button {
  overflow: hidden;

  &__input {
    --plt-search-button-suffix-width: calc(
      var(--plt-btn-height) + var(--plt-icon-size-common) + var(--plt-margin-s)
    );

    :deep(.el-input__suffix) {
      right: 0;

      .el-button {
        display: flex;
        width: var(--plt-btn-height);
        min-width: var(--plt-btn-height);
        max-width: var(--plt-btn-height);
        align-items: center;
        justify-content: center;
        padding: 0;
        border-radius: 0 var(--plt-radius-s) var(--plt-radius-s) 0;
      }
    }
  }

  &__trigger-icon {
    margin-right: var(--plt-margin-s);
  }

  &__input.has-search-button {
    :deep(.el-input__wrapper) {
      padding-right: 0;
    }

    :deep(.el-input__suffix) {
      display: flex;
      width: var(--plt-search-button-suffix-width);
      flex: 0 0 var(--plt-search-button-suffix-width);
      align-items: center;
      justify-content: flex-end;
    }

    :deep(.el-input__suffix-inner > .el-input__clear) {
      order: 1;
      margin: 0 var(--plt-margin-s) 0 0;
    }

    :deep(.el-input__suffix-inner > .el-button) {
      order: 2;
      margin-left: 0;
    }
  }

  &__input.is-real-time {
    :deep(.el-input__inner) {
      padding-right: var(--plt-padding-m);
      padding-left: var(--plt-padding-m);
    }
  }

  &__input.has-background {
    :deep(.el-input__inner) {
      width: calc(100% - 2px);
      background: var(--plt-color-fill-light);
      flex-grow: initial;
    }
  }

  :deep(.el-input__prefix) {
    margin-left: var(--plt-margin-s);
  }

  :deep(.el-input__clear) {
    margin-right: var(--plt-margin-s);
    font-size: var(--plt-font-size-ms) !important;
  }
}
</style>
