<template>
  <div
    ref="triggerRef"
    :class="['plt-cascader-menu-box', { 'cascader-show': cascaderShow }]"
    @click="cascaderToggle(true, $event)"
    @mouseenter="cascaderToggle(true, $event)"
    @mouseleave="checkMouseLeave"
  >
    <slot />
  </div>

  <Teleport to="body">
    <Transition :name="isMenuAlongUp ? 'el-zoom-in-bottom' : 'el-zoom-in-top'">
      <div
        v-show="cascaderShow"
        ref="cascaderRef"
        :class="['plt-cascader-menu-list-wrap', { 'along-up': isMenuAlongUp }, props.popperClass]"
        @mouseenter="cascaderToggle(true)"
        @mouseleave="checkMouseLeave"
      >
        <div ref="menuRootRef" class="plt-cascader-menu-root">
          <div
            ref="rootMenuListRef"
            class="plt-cascader-menu-list plt-cascader-menu-list--root"
            :style="rootMenuStyle"
          >
            <div
              v-for="(option, index) in visibleOptions"
              :key="getOptionKey(option, index)"
              :ref="setMenuItemRef"
              class="plt-cascader-menu-item"
              @mouseenter="handleOptionMouseEnter(option, 0, $event)"
              @click.stop="handleOptionClick(option)"
            >
              <div
                :class="[
                  'plt-cascader-item-text',
                  {
                    'has-children': hasChildren(option),
                    'is-click': option.isClick,
                    'is-disabled': option.disabled,
                  },
                ]"
              >
                <plt-icon
                  v-if="option.icon"
                  class="plt-cascader-item-icon"
                  :icon="option.icon"
                  :color="option.color"
                />
                <span class="plt-cascader-item-label">{{ option.label }}</span>
                <span v-if="hasChildren(option)" class="plt-cascader-item-arrow">›</span>
              </div>
            </div>
          </div>

          <div
            v-for="submenu in submenus"
            :key="`${getOptionKey(submenu.parent, submenu.level)}-${submenu.level}`"
            class="plt-cascader-menu-list plt-cascader-menu-list--submenu"
            :style="submenu.style"
          >
            <div
              v-for="(option, index) in submenu.options"
              :key="getOptionKey(option, index)"
              :ref="setMenuItemRef"
              class="plt-cascader-menu-item"
              @mouseenter="handleOptionMouseEnter(option, submenu.level + 1, $event)"
              @click.stop="handleOptionClick(option)"
            >
              <div
                :class="[
                  'plt-cascader-item-text',
                  {
                    'has-children': hasChildren(option),
                    'is-click': option.isClick,
                    'is-disabled': option.disabled,
                  },
                ]"
              >
                <plt-icon
                  v-if="option.icon"
                  class="plt-cascader-item-icon"
                  :icon="option.icon"
                  :color="option.color"
                />
                <span class="plt-cascader-item-label">{{ option.label }}</span>
                <span v-if="hasChildren(option)" class="plt-cascader-item-arrow">›</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script lang="ts" setup>
import type {
  PltCascaderMenuEmits,
  PltCascaderMenuProps,
} from '../../types/plt-cascader-menu/plt-cascader-menu';

import { pltCascaderMenu } from './plt-cascader-menu';

const props = withDefaults(defineProps<PltCascaderMenuProps>(), {
  options: () => [],
  disabled: false,
  isAlongUp: false,
  turnLeft: true,
  popperClass: '',
  hiddenField: 'hidden',
});
const emits = defineEmits<PltCascaderMenuEmits>();

const {
  cascaderRef,
  cascaderShow,
  cascaderToggle,
  checkMouseLeave,
  isMenuAlongUp,
  getOptionKey,
  handleOptionClick,
  handleOptionMouseEnter,
  hasChildren,
  menuRootRef,
  rootMenuStyle,
  setMenuItemRef,
  submenus,
  triggerRef,
  visibleOptions,
} = pltCascaderMenu(props, emits);

defineOptions({
  name: 'PltCascaderMenu',
});
</script>

<style lang="scss">
.plt-cascader-menu-box {
  position: relative;
  display: inline-block;
}

.plt-cascader-menu-list-wrap {
  position: fixed;
  z-index: 1200;
  padding-top: 5px;

  &.along-up {
    padding-top: 0;
    padding-bottom: 5px;
  }
}

.plt-cascader-menu-root {
  position: relative;
}

.plt-cascader-menu-list {
  position: relative;
  z-index: 1200;
  min-width: 100%;
  overflow-x: hidden;
  border: 1px solid var(--plt-dropdown-background-color, var(--el-border-color-light));
  background-color: var(--plt-dropdown-background-color, var(--el-bg-color-overlay));
  box-shadow: var(--el-box-shadow-light);
  box-sizing: border-box;
  transform: scaleY(1.001);

  &--submenu {
    position: absolute;
    overflow-y: auto;
  }
}

.plt-cascader-menu-item {
  position: relative;
  min-height: var(--plt-form-input-height, 36px);
  color: var(--el-text-color-regular);
  font-size: var(--plt-font-size-xs, 14px);
  line-height: var(--plt-form-input-height, 36px);
  white-space: nowrap;
}

.plt-cascader-item-text {
  display: flex;
  min-width: 0;
  align-items: center;
  padding: 0 var(--plt-margin-m, 12px);
  cursor: pointer;
  transition:
    color 0.15s,
    background-color 0.15s;

  &:hover:not(.is-disabled) {
    color: var(--plt-color-primary, var(--el-color-primary));
    background-color: rgba(var(--plt-color-primary-rgb, 64, 158, 255), 0.1);
  }

  &.has-children:not(.is-click) {
    cursor: default;
  }

  &.is-click {
    cursor: pointer;
  }

  &.is-disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }
}

.plt-cascader-item-icon {
  flex: none;
  margin-right: 8px;
}

.plt-cascader-item-label {
  min-width: 0;
  flex: 1;
}

.plt-cascader-item-arrow {
  flex: none;
  margin-left: 16px;
  color: var(--el-text-color-secondary);
  font-family: Arial, sans-serif;
  font-size: 18px;
  line-height: 1;
}
</style>
