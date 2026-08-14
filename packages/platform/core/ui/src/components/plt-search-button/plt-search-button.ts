import type {
  PltSearchButtonEmits,
  PltSearchButtonProps,
} from '../../types/plt-search-button/plt-search-button';
import type { Ref } from 'vue';

import { generateUUID } from '@io-platform/core-common';
import { debounce } from 'lodash-es';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { translatePlatform } from '../../locale';

export interface PltSearchInputInstance {
  focus: () => void;
}

export const pltSearchButton = (
  props: Readonly<PltSearchButtonProps>,
  emits: PltSearchButtonEmits,
  searchInput: Ref<PltSearchInputInstance | undefined>
) => {
  const visible = ref(Boolean(props.showInput));
  const searchValue = ref(props.modelValue ?? '');
  const searchButtonId = generateUUID();

  const placeholder = computed(() => props.placeholder || translatePlatform('common.placeholder'));
  const inputWidth = computed(() =>
    typeof props.width === 'number' ? `${props.width}px` : props.width
  );
  const searchText = computed(() => translatePlatform('common.search'));

  watch(
    () => props.modelValue,
    value => {
      const nextValue = value ?? '';
      if (nextValue !== searchValue.value) searchValue.value = nextValue;
    }
  );

  watch(
    () => searchValue.value,
    value => {
      emits('update:modelValue', value);
    }
  );

  watch(
    () => props.showInput,
    value => {
      visible.value = Boolean(value);
    }
  );

  const focusInput = async () => {
    await nextTick();
    searchInput.value?.focus();
  };

  watch(
    () => visible.value,
    value => {
      if (value) void focusInput();
    }
  );

  onMounted(() => {
    if (visible.value) void focusInput();
  });

  const hideVisible = () => {
    if (!props.showInput) visible.value = false;
  };

  const triggerVisible = () => {
    visible.value = !visible.value;
    if (visible.value) emits('focused');
  };

  const search = () => {
    if (!props.realTime && !searchValue.value) hideVisible();
    emits('search', searchValue.value.trim());
  };
  const handleSearch = debounce(search, 500);

  const onInput = (value: string | undefined) => {
    const nextValue = value ?? '';
    searchValue.value = nextValue;
    emits('input', nextValue);
    if (props.realTime) handleSearch();
  };

  const inputBlur = (event: FocusEvent) => {
    if (props.isTrimBlank && searchValue.value) {
      searchValue.value = searchValue.value.trim();
    }

    if (searchValue.value) return;

    const relatedTarget = event.relatedTarget;
    const relatedElement = relatedTarget instanceof HTMLElement ? relatedTarget : undefined;
    if (relatedElement?.dataset.uuid === searchButtonId) handleSearch();
    hideVisible();
    emits('inputBlur');
  };

  const clear = async () => {
    if (props.isClearToSearch === false) return;

    searchValue.value = '';
    searchInput.value?.focus();
    emits('clear');
    await nextTick();
    if (!props.realTime) emits('search', '');
  };

  const closeSearch = () => {
    searchValue.value = '';
    visible.value = false;
  };

  const clearSearchValue = () => {
    searchValue.value = '';
  };

  onBeforeUnmount(() => {
    handleSearch.cancel();
  });

  return {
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
  };
};
