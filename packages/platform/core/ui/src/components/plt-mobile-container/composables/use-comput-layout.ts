import { pltMath } from '@io-platform/core-common';
import { PaneData } from 'splitpanes';
import { computed, type Ref } from 'vue';
import { parseSize } from '../../../composables/use-style';
import type {
  PltMobileContainerPaneConfig,
  PltMobileContainerPaneSizeInfo,
  PltMobileContainerProps,
} from '../../../types/plt-mobile-container/plt-mobile-container';

const { clampPercent, roundNumber } = pltMath;
const PERCENT_PRECISION = 0.0001;

export interface ResolvedPaneConfig extends PltMobileContainerPaneConfig {
  class?: unknown;
  style?: unknown;
}

export interface ResolvedPane {
  key: string | number;
  config: ResolvedPaneConfig;
  class?: unknown;
  style?: unknown;
  attrs?: Record<string, unknown>;
  size?: number;
  minSize?: number;
  maxSize?: number;
}

interface PanePercentConfig {
  size?: number;
  minSize: number;
  maxSize: number;
  flex: number;
  isAuto: boolean;
}

const isValidNumber = (value: unknown): value is number => {
  return typeof value === 'number' && Number.isFinite(value);
};

const normalizePercent = (value?: number) => {
  if (!isValidNumber(value)) return undefined;
  return roundNumber(clampPercent(value));
};

const getFlex = (flex?: number) => {
  if (flex === undefined) return 1;
  return isValidNumber(flex) && flex > 0 ? flex : 0;
};

const distributePercent = (
  sizes: number[],
  configs: PanePercentConfig[],
  targetIndexes: number[],
  amount: number,
  direction: 'grow' | 'shrink'
) => {
  let remaining = Math.max(0, amount);
  let indexes = [...targetIndexes];

  while (remaining > PERCENT_PRECISION && indexes.length) {
    const totalFlex = indexes.reduce((total, index) => total + configs[index].flex, 0);
    const defaultFlex = totalFlex > 0 ? 0 : 1;
    let used = 0;
    const nextIndexes: number[] = [];

    indexes.forEach(index => {
      const config = configs[index];
      const flex = totalFlex > 0 ? config.flex : defaultFlex;
      if (flex <= 0) return;

      const capacity =
        direction === 'grow' ? config.maxSize - sizes[index] : sizes[index] - config.minSize;

      if (capacity <= PERCENT_PRECISION) return;

      const share = (remaining * flex) / (totalFlex || indexes.length);
      const delta = Math.min(share, capacity);
      sizes[index] += direction === 'grow' ? delta : -delta;
      used += delta;

      if (capacity - delta > PERCENT_PRECISION) {
        nextIndexes.push(index);
      }
    });

    if (used <= PERCENT_PRECISION) break;

    remaining -= used;
    indexes = nextIndexes;
  }
};

const resolvePaneSizes = (configs: PanePercentConfig[]) => {
  const sizes = configs.map(config => {
    const initialSize = config.isAuto ? config.minSize : (config.size ?? config.minSize);
    return clampPercent(initialSize, config.minSize, config.maxSize);
  });

  const autoIndexes = configs
    .map((config, index) => (config.isAuto ? index : -1))
    .filter(index => index > -1);
  const explicitIndexes = configs
    .map((config, index) => (!config.isAuto ? index : -1))
    .filter(index => index > -1);

  let totalSize = sizes.reduce((total, size) => total + size, 0);

  if (totalSize < 100) {
    distributePercent(sizes, configs, autoIndexes, 100 - totalSize, 'grow');

    totalSize = sizes.reduce((total, size) => total + size, 0);
    if (totalSize < 100) {
      distributePercent(
        sizes,
        configs,
        [...autoIndexes, ...explicitIndexes],
        100 - totalSize,
        'grow'
      );
    }
  }

  totalSize = sizes.reduce((total, size) => total + size, 0);
  if (totalSize > 100) {
    distributePercent(sizes, configs, explicitIndexes, totalSize - 100, 'shrink');

    totalSize = sizes.reduce((total, size) => total + size, 0);
    if (totalSize > 100) {
      distributePercent(
        sizes,
        configs,
        [...explicitIndexes, ...autoIndexes],
        totalSize - 100,
        'shrink'
      );
    }
  }

  return sizes.map(size => roundNumber(clampPercent(size)));
};

export const useComputeLayout = ({
  props,
  containerSize,
  splitpanesPanes,
}: {
  props: PltMobileContainerProps;
  containerSize: Ref<number>;
  splitpanesPanes: Ref<PaneData[]>;
}) => {
  const sizeToPercent = (size?: number | string) => {
    const parsedSize = parseSize(size);
    if (!parsedSize) return undefined;

    if (parsedSize.type === 'percent') {
      return normalizePercent(parsedSize.value);
    }

    if (!containerSize.value) return undefined;
    return normalizePercent((parsedSize.value / containerSize.value) * 100);
  };

  const percentToPx = (percent: number) => {
    if (!containerSize.value) return 0;
    return roundNumber((percent / 100) * containerSize.value);
  };

  const resolvedPanes = computed<ResolvedPane[]>(() => {
    const percentConfigs = props.data.map((pane): PanePercentConfig => {
      const minSize = sizeToPercent(pane.minWidth) ?? 0;
      const rawMaxSize = sizeToPercent(pane.maxWidth);
      const maxSize = Math.max(minSize, rawMaxSize ?? 100);
      const size = sizeToPercent(pane.width);

      return {
        size: size === undefined ? undefined : clampPercent(size, minSize, maxSize),
        minSize,
        maxSize,
        flex: getFlex(pane.flex),
        isAuto: size === undefined,
      };
    });
    const sizes = resolvePaneSizes(percentConfigs);

    return props.data.map((pane, index) => ({
      key: pane.key ?? index,
      config: pane,
      class: pane.class,
      style: pane.style,
      attrs: pane.attrs,
      size: sizes[index],
      minSize: percentConfigs[index].minSize,
      maxSize: percentConfigs[index].maxSize,
    }));
  });

  const getPaneSizeInfos = (panes: PaneData[] = splitpanesPanes.value) => {
    const resolved = resolvedPanes.value;
    const length = Math.max(resolved.length, panes.length);

    return Array.from({ length }, (_, index): PltMobileContainerPaneSizeInfo => {
      const resolvedPane = resolved[index];
      const pane = panes[index];
      const sizePercent = roundNumber(pane?.size ?? resolvedPane?.size ?? 0);
      const minSizePercent = roundNumber(pane?.min ?? resolvedPane?.minSize ?? 0);
      const maxSizePercent = roundNumber(pane?.max ?? resolvedPane?.maxSize ?? 100);

      return {
        index,
        key: resolvedPane?.key,
        sizePercent,
        minSizePercent,
        maxSizePercent,
        sizePx: percentToPx(sizePercent),
        minSizePx: percentToPx(minSizePercent),
        maxSizePx: percentToPx(maxSizePercent),
        config: resolvedPane?.config,
      };
    });
  };

  const paneSizeInfos = computed(() => getPaneSizeInfos());

  return {
    resolvedPanes,
    paneSizeInfos,
    getPaneSizeInfos,
  };
};
