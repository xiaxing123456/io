<template>
  <div class="plt-action-button-area" v-bind="attrs">
    <template v-for="(item, index) in visibleButtonList" :key="getItemKey(item, index)">
      <div class="plt-action-button-area__item">
        <el-button
          v-if="item.buttonType === 'button'"
          v-bind="getButtonAttrs(item)"
          :class="{ 'text-button': !item.clearTextButtonClass }"
          :disabled="item.disabled"
          :type="item.type || 'default'"
          @click="handleButtonClick(item)"
        >
          <plt-icon
            v-if="!item.hiddenIcon"
            :class="{ 'plt-action-button-area__svg-icon': item.beforeSvg }"
            :icon="item.icon"
            :svg="item.beforeSvg"
            :color="item.iconColor || '#ad53ce'"
          />
          {{ item.label }}
        </el-button>

        <plt-cascader-menu
          v-else-if="item.buttonType === 'cascader'"
          :disabled="item.disabled"
          :options="item.children"
          :is-along-up="item.isAlongUp"
          :turn-left="item.turnLeft"
          hidden-field="isHide"
          @change="option => handleCascaderChange(item, option)"
        >
          <el-button
            v-bind="getButtonAttrs(item)"
            class="text-button menu-button"
            :disabled="item.disabled"
            type="default"
          >
            <plt-icon :icon="item.beforeIcon" :color="item.beforeIconColor || '#ff9946'" />
            <span class="plt-action-button-area__text">{{ item.label }}</span>
            <plt-icon :icon="item.afterIcon" :color="item.afterIconColor || 'unset'" />
          </el-button>
        </plt-cascader-menu>

        <el-popover
          v-else-if="item.buttonType === 'hover-checkbox-menu'"
          :visible="getHoverDropdownVisible(item, index)"
          trigger="hover"
          placement="bottom-start"
          :width="136"
          popper-class="plt-action-button-area__checkbox-popper"
          @update:visible="visible => setHoverDropdownVisible(item, index, visible)"
        >
          <template #reference>
            <el-button
              v-bind="getButtonAttrs(item)"
              class="text-button menu-button"
              :disabled="item.disabled"
              :type="item.type || 'default'"
            >
              <plt-icon
                v-if="!item.hiddenIcon"
                :class="{ 'plt-action-button-area__svg-icon': item.beforeSvg }"
                :icon="item.icon"
                :svg="item.beforeSvg"
                :color="item.iconColor || '#ad53ce'"
              />
              <span class="plt-action-button-area__text">{{ item.label }}</span>
            </el-button>
          </template>

          <div class="plt-action-button-area__checkbox-panel">
            <el-checkbox-group
              :model-value="getHoverDropdownSelections(item, index)"
              class="plt-action-button-area__checkbox-group"
              @change="value => setHoverDropdownSelections(item, index, value as string[])"
            >
              <el-checkbox
                v-for="option in item.hoverCheckboxOptions || []"
                :key="`${getItemKey(item, index)}-${option.value}`"
                class="plt-action-button-area__checkbox-item"
                :value="option.value"
                :disabled="Boolean(item.hoverCheckboxOptionsDisabled || option.disabled)"
              >
                <plt-tooltip :content="option.label" placement="top" always-show>
                  <span class="plt-action-button-area__checkbox-label">{{ option.label }}</span>
                </plt-tooltip>
              </el-checkbox>
            </el-checkbox-group>
            <div class="plt-action-button-area__checkbox-footer">
              <el-button
                type="primary"
                size="small"
                class="plt-action-button-area__checkbox-confirm"
                :disabled="
                  Boolean(item.hoverCheckboxOptionsDisabled) ||
                  !getHoverDropdownSelections(item, index).length
                "
                @click="handleHoverDropdownConfirm(item, index)"
              >
                {{ resolvedConfirmText }}
              </el-button>
            </div>
          </div>
        </el-popover>
      </div>
    </template>

    <slot />
  </div>
</template>

<script lang="ts" setup>
import type {
  PltActionButtonAreaProps,
  PltActionButtonItem,
} from '../../types/plt-action-button-area/plt-action-button-area';
import type { CascaderMenuOption } from '../../types/plt-cascader-menu/plt-cascader-menu';

import { computed, reactive, useAttrs } from 'vue';
import { translatePlatform } from '../../locale';
import { PltActionButtonEnum } from '../../enums/plt-action-button-area/plt-action-button-area.enum';
import PltCascaderMenu from '../plt-cascader-menu/plt-cascader-menu.vue';
import PltIcon from '../plt-icon/plt-icon.vue';
import PltTooltip from '../plt-tooltip/plt-tooltip.vue';

defineOptions({
  name: 'PltActionButtonArea',
  inheritAttrs: false,
});

const props = withDefaults(defineProps<PltActionButtonAreaProps>(), {
  actionButtonList: () => [],
  expandButtonKey: '',
});

const resolvedConfirmText = computed(
  () => props.confirmText || translatePlatform('common.confirm')
);
const attrs = useAttrs();
const hoverDropdownSelectionMap = reactive<Record<string, string[]>>({});
const hoverDropdownVisibleMap = reactive<Record<string, boolean>>({});

const supportedButtonTypes = new Set<string>(Object.values(PltActionButtonEnum));
const visibleButtonList = computed(() =>
  props.actionButtonList.filter(
    item =>
      !item.isHide &&
      !item.hidden &&
      Boolean(item.buttonType && supportedButtonTypes.has(item.buttonType))
  )
);

const getItemKey = (item: PltActionButtonItem, index: number) =>
  `${props.expandButtonKey}-${item.value ?? item.label ?? item.targetId ?? item.elementId ?? index}`;

const internalButtonFields = new Set([
  'afterIcon',
  'afterIconColor',
  'beforeIcon',
  'beforeIconColor',
  'beforeSvg',
  'buttonType',
  'children',
  'clearTextButtonClass',
  'click',
  'elementId',
  'hidden',
  'hiddenIcon',
  'hoverCheckboxOptions',
  'hoverCheckboxOptionsDisabled',
  'hoverCheckboxSelectedValues',
  'icon',
  'iconColor',
  'isAlongUp',
  'isHide',
  'label',
  'operator',
  'targetId',
  'turnLeft',
  'value',
]);

/** 仅将非组件配置字段透传给 Element Plus，避免内部回调或 children 落到 DOM。 */
const getButtonAttrs = (item: PltActionButtonItem) =>
  Object.fromEntries(Object.entries(item).filter(([key]) => !internalButtonFields.has(key)));

const getActionHandler = (item: PltActionButtonItem) => item.operator || item.click;

const handleButtonClick = (item: PltActionButtonItem) => {
  void getActionHandler(item)?.();
};

const handleCascaderChange = (item: PltActionButtonItem, option: CascaderMenuOption) => {
  void getActionHandler(item)?.(option);
};

const getHoverDropdownSelections = (item: PltActionButtonItem, index: number) => {
  const itemKey = getItemKey(item, index);
  return hoverDropdownSelectionMap[itemKey] ?? item.hoverCheckboxSelectedValues ?? [];
};

const setHoverDropdownSelections = (
  item: PltActionButtonItem,
  index: number,
  selectedValues: string[]
) => {
  hoverDropdownSelectionMap[getItemKey(item, index)] = selectedValues;
};

const getHoverDropdownVisible = (item: PltActionButtonItem, index: number) =>
  hoverDropdownVisibleMap[getItemKey(item, index)] ?? false;

const setHoverDropdownVisible = (item: PltActionButtonItem, index: number, visible: boolean) => {
  hoverDropdownVisibleMap[getItemKey(item, index)] = visible;
};

const handleHoverDropdownConfirm = async (item: PltActionButtonItem, index: number) => {
  const selectedValues = getHoverDropdownSelections(item, index);
  if (!selectedValues.length) return;

  await getActionHandler(item)?.(selectedValues);
  setHoverDropdownVisible(item, index, false);
};
</script>

<style lang="scss" scoped>
.plt-action-button-area {
  display: flex;
  flex-wrap: wrap;
  gap: var(--plt-basic-padding-xs, 4px) 0;

  &__item {
    display: inline-flex;
  }

  &__svg-icon {
    margin-right: var(--plt-basic-margin-s, 8px);
  }

  &__text {
    min-width: 0;
  }

  &__checkbox-panel {
    min-width: 120px;
    padding: var(--plt-basic-padding-s, 8px);
  }

  &__checkbox-group {
    display: flex;
    flex-direction: column;
    gap: var(--plt-basic-padding-xs, 4px);
  }

  &__checkbox-item {
    width: 100%;
    margin-right: 0 !important;
  }

  &__checkbox-label {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  &__checkbox-footer {
    display: flex;
    justify-content: center;
    padding-top: var(--plt-basic-padding-s, 8px);
    margin-top: var(--plt-basic-padding-s, 8px);
    border-top: 1px solid var(--plt-basic-border-color-minor, var(--el-border-color-lighter));
  }

  &__checkbox-confirm {
    min-width: 56px;
  }
}
</style>

<style lang="scss">
.plt-action-button-area__checkbox-popper {
  padding: 0 !important;
}
</style>
