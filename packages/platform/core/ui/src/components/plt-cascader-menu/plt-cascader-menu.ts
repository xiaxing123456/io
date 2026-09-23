import type { CSSProperties } from 'vue';
import type {
  CascaderMenuOption,
  PltCascaderMenuEmits,
  PltCascaderMenuProps,
} from '../../types/plt-cascader-menu/plt-cascader-menu';

import { useEventListener } from '@vueuse/core';
import { throttle } from 'lodash-es';
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { useTextWidth } from '../../composables/use-text-width';

const VIEWPORT_MARGIN = 20;
const HOVER_CLOSE_DELAY = 150;
const CHANGE_THROTTLE_DELAY = 100;

interface SubmenuPosition {
  left: number;
  top: number;
  width: number;
  maxHeight: number;
}

export interface CascaderSubmenu {
  parent: CascaderMenuOption;
  level: number;
  options: CascaderMenuOption[];
  style: CSSProperties;
}

/**
 * 级联菜单的交互及定位逻辑。
 * 模板只负责渲染触发器、主菜单和当前悬停路径对应的子菜单。
 */
export const pltCascaderMenu = (
  props: Readonly<PltCascaderMenuProps>,
  emits: PltCascaderMenuEmits
) => {
  const cascaderShow = ref(false);
  const cascaderRef = ref<HTMLElement>();
  const menuRootRef = ref<HTMLElement>();
  const rootMenuListRef = ref<HTMLElement>();
  const triggerRef = ref<HTMLElement>();
  const cascadeTop = ref(0);
  const space = ref(0);
  const isMenuAlongUp = ref(Boolean(props.isAlongUp));
  const cascaderItemHeight = ref(37);
  const hoveredPath = ref<CascaderMenuOption[]>([]);
  const submenuPositions = ref<Map<number, SubmenuPosition>>(new Map());

  let hoverTimeout: ReturnType<typeof setTimeout> | undefined;
  let textWidthTarget: HTMLElement | undefined;

  const clearHoverTimeout = () => {
    if (hoverTimeout === undefined) return;
    clearTimeout(hoverTimeout);
    hoverTimeout = undefined;
  };

  /** 不修改调用方数据，只在渲染时过滤配置为隐藏的节点。 */
  const filterVisibleOptions = (options?: CascaderMenuOption[]) => {
    const hiddenField = props.hiddenField || 'hidden';
    return (options || []).filter(option => !option[hiddenField]);
  };

  const visibleOptions = computed(() => filterVisibleOptions(props.options));

  const getVisibleChildren = (option: CascaderMenuOption) =>
    option.hiddenChild ? [] : filterVisibleOptions(option.children);

  const hasChildren = (option: CascaderMenuOption) => getVisibleChildren(option).length > 0;

  const rootMenuStyle = computed<CSSProperties>(() => ({
    maxHeight: `${Math.max(space.value - VIEWPORT_MARGIN, cascaderItemHeight.value)}px`,
    overflowY: 'auto',
  }));

  const getRootMenuHeight = () => {
    const estimatedHeight = visibleOptions.value.length * cascaderItemHeight.value;
    return Math.max(rootMenuListRef.value?.scrollHeight || 0, estimatedHeight);
  };

  const getRootMenuPosition = (targetElement: HTMLElement) => {
    const { top, bottom } = targetElement.getBoundingClientRect();
    const availableAbove = Math.max(top, 0);
    const availableBelow = Math.max(window.innerHeight - bottom, 0);
    const menuHeight = getRootMenuHeight();
    const availableMenuSpaceAbove = Math.max(availableAbove - VIEWPORT_MARGIN, 0);
    const availableMenuSpaceBelow = Math.max(availableBelow - VIEWPORT_MARGIN, 0);

    return {
      availableAbove,
      availableBelow,
      isAlongUp:
        Boolean(props.isAlongUp) ||
        (menuHeight > availableMenuSpaceBelow &&
          (menuHeight <= availableMenuSpaceAbove ||
            availableMenuSpaceAbove > availableMenuSpaceBelow)),
    };
  };

  /**
   * 根据触发元素在视口中的位置放置 Teleport 菜单。
   * 使用 fixed 定位，避免页面已有滚动距离影响 getBoundingClientRect 的结果。
   */
  const positionCascader = (targetElement: HTMLElement) => {
    const element = cascaderRef.value;
    if (!element) return;

    const { left, top, bottom, height, width } = targetElement.getBoundingClientRect();
    const { availableAbove, availableBelow, isAlongUp } = getRootMenuPosition(targetElement);
    isMenuAlongUp.value = isAlongUp;

    const availableSpace = isMenuAlongUp.value ? availableAbove : availableBelow;
    const menuWidth = Math.max(element.getBoundingClientRect().width, width);
    const maxLeft = Math.max(VIEWPORT_MARGIN, window.innerWidth - menuWidth - VIEWPORT_MARGIN);
    const safeLeft = Math.min(Math.max(left, VIEWPORT_MARGIN), maxLeft);

    cascadeTop.value = top + height;
    element.style.left = `${safeLeft}px`;
    element.style.minWidth = `${width}px`;

    if (isMenuAlongUp.value) {
      element.style.top = 'unset';
      element.style.bottom = `${window.innerHeight - top}px`;
      space.value = availableSpace;
      return;
    }

    element.style.top = `${bottom}px`;
    element.style.bottom = 'unset';
    space.value = availableSpace;
  };

  /** 打开或关闭菜单，并在打开后等待 Teleport DOM 更新再定位。 */
  const cascaderToggle = async (visible: boolean, event?: MouseEvent) => {
    clearHoverTimeout();
    if (props.disabled) return;

    cascaderShow.value = visible;
    if (!visible) {
      hoveredPath.value = [];
      submenuPositions.value.clear();
      return;
    }

    const targetElement = (event?.currentTarget as HTMLElement | null) || triggerRef.value;
    if (!targetElement) return;

    await nextTick();
    positionCascader(targetElement);
  };

  /** 叶节点可点击；配置 isClick 后，有子节点的节点也可点击。 */
  const handleOptionClick = (option: CascaderMenuOption) => {
    if (option.disabled || (hasChildren(option) && !option.isClick)) return;
    cascaderChange(option);
  };

  const cascaderChange = throttle((option: CascaderMenuOption) => {
    emits('change', option);
    void cascaderToggle(false);
  }, CHANGE_THROTTLE_DELAY);

  /** 根据文字宽度预估子菜单宽度，以便在渲染前完成左右边界判断。 */
  const getSubmenuWidth = (options: CascaderMenuOption[], minimumWidth: number) => {
    const target = textWidthTarget || menuRootRef.value;
    const calculateTextWidth = target ? useTextWidth(target).calculateTextWidth : undefined;
    const textWidth = calculateTextWidth
      ? Math.max(0, ...options.map(option => calculateTextWidth(option.label)))
      : 0;
    return Math.max(minimumWidth, textWidth + 64);
  };

  /**
   * 记录当前菜单项的位置。子菜单统一相对主菜单根节点绝对定位，
   * 因此任意层级都可以根据当前项和根节点的视口坐标直接换算。
   */
  const calculateSubmenuPosition = (
    option: CascaderMenuOption,
    level: number,
    targetElement: HTMLElement
  ) => {
    const menuRoot = menuRootRef.value;
    if (!menuRoot) return;

    const children = getVisibleChildren(option);
    const itemRect = targetElement.getBoundingClientRect();
    const rootRect = menuRoot.getBoundingClientRect();
    const preferredWidth = getSubmenuWidth(children, itemRect.width);
    const width = Math.min(
      preferredWidth,
      Math.max(window.innerWidth - VIEWPORT_MARGIN * 2, itemRect.width)
    );
    const estimatedHeight = children.length * cascaderItemHeight.value;
    const maxHeight = Math.max(window.innerHeight - VIEWPORT_MARGIN * 2, cascaderItemHeight.value);
    const actualHeight = Math.min(estimatedHeight, maxHeight);
    const availableRight = window.innerWidth - itemRect.right - VIEWPORT_MARGIN;
    const availableLeft = itemRect.left - VIEWPORT_MARGIN;
    const opensToRight = !props.turnLeft
      ? true
      : availableRight >= width || (availableLeft < width && availableRight >= availableLeft);
    const preferredLeft = opensToRight ? itemRect.right : itemRect.left - width;
    const maxLeft = Math.max(VIEWPORT_MARGIN, window.innerWidth - width - VIEWPORT_MARGIN);
    const viewportLeft = Math.min(Math.max(preferredLeft, VIEWPORT_MARGIN), maxLeft);

    const viewportTop = Math.min(
      Math.max(itemRect.top, VIEWPORT_MARGIN),
      window.innerHeight - actualHeight - VIEWPORT_MARGIN
    );

    submenuPositions.value.set(level, {
      left: viewportLeft - rootRect.left,
      top: viewportTop - rootRect.top,
      width,
      maxHeight,
    });
  };

  const handleOptionMouseEnter = (option: CascaderMenuOption, level: number, event: MouseEvent) => {
    clearHoverTimeout();

    hoveredPath.value = hoveredPath.value.slice(0, level);
    submenuPositions.value.forEach((_position, positionLevel) => {
      if (positionLevel >= level) submenuPositions.value.delete(positionLevel);
    });

    if (!hasChildren(option)) return;

    hoveredPath.value[level] = option;
    calculateSubmenuPosition(option, level, event.currentTarget as HTMLElement);
  };

  const submenus = computed<CascaderSubmenu[]>(() =>
    hoveredPath.value.flatMap((parent, level) => {
      const position = submenuPositions.value.get(level);
      const options = getVisibleChildren(parent);
      if (!position || options.length === 0) return [];

      return [
        {
          parent,
          level,
          options,
          style: {
            left: `${position.left}px`,
            top: `${position.top}px`,
            width: `${position.width}px`,
            maxHeight: `${position.maxHeight}px`,
          },
        },
      ];
    })
  );

  /** 离开触发器和 Teleport 菜单组成的整体区域后，延迟关闭以允许鼠标跨越间隙。 */
  const checkMouseLeave = (event: MouseEvent) => {
    const relatedTarget = event.relatedTarget as Node | null;
    if (
      relatedTarget &&
      (triggerRef.value?.contains(relatedTarget) || cascaderRef.value?.contains(relatedTarget))
    ) {
      return;
    }

    clearHoverTimeout();
    hoverTimeout = setTimeout(() => {
      void cascaderToggle(false);
    }, HOVER_CLOSE_DELAY);
  };

  const handleClickOutside = (event: MouseEvent) => {
    if (!cascaderShow.value) return;

    const target = event.target as Node;
    if (!triggerRef.value?.contains(target) && !cascaderRef.value?.contains(target)) {
      void cascaderToggle(false);
    }
  };

  const handleWindowBlur = () => {
    if (cascaderShow.value) void cascaderToggle(false);
  };

  /** 获取首个菜单项的实际高度，子菜单边界计算不依赖固定主题尺寸。 */
  const setMenuItemRef = (element: unknown) => {
    if (!(element instanceof HTMLElement)) return;
    textWidthTarget ||= element;
    if (element.offsetHeight) cascaderItemHeight.value = element.offsetHeight;
  };

  const getOptionKey = (option: CascaderMenuOption, index: number) =>
    option.value ?? option.key ?? `${option.label}-${index}`;

  useEventListener(document, 'click', handleClickOutside, { capture: true });
  useEventListener(window, 'blur', handleWindowBlur);
  useEventListener(window, 'resize', handleWindowBlur);
  useEventListener(window, 'scroll', handleWindowBlur, { capture: true });

  watch(
    () => props.options,
    () => {
      hoveredPath.value = [];
      submenuPositions.value.clear();
    },
    { deep: true }
  );

  onBeforeUnmount(() => {
    clearHoverTimeout();
    cascaderChange.cancel();
  });

  return {
    cascadeTop,
    cascaderRef,
    cascaderShow,
    cascaderToggle,
    isMenuAlongUp,
    checkMouseLeave,
    getOptionKey,
    handleOptionClick,
    handleOptionMouseEnter,
    hasChildren,
    menuRootRef,
    rootMenuListRef,
    rootMenuStyle,
    setMenuItemRef,
    submenus,
    triggerRef,
    visibleOptions,
  };
};
