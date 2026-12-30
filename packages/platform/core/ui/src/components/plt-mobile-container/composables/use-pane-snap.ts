import { pltMath } from '@io-platform/core-common';
import type { Pane, PaneData } from 'splitpanes';
import type { ComputedRef } from 'vue';
import type { ResolvedPane } from './use-comput-layout';

const { clampPercent } = pltMath;

export interface PaneSnapPayload {
  panes: PaneData[];
  prevPane?: Pane;
  nextPane?: Pane;
}

export const usePaneSnap = ({
  resolvedPanes,
}: {
  resolvedPanes: ComputedRef<ResolvedPane[]>;
}) => {
  const getSnapSize = (pane: ResolvedPane | undefined) => {
    const snapSize = pane?.config.attrs?.snapSize;
    if (typeof snapSize !== 'number' || !Number.isFinite(snapSize)) return 0;
    return clampPercent(snapSize);
  };

  const getSizeBefore = (panes: PaneData[], index: number) => {
    return panes.reduce((total, pane, paneIndex) => {
      return paneIndex < index ? total + pane.size : total;
    }, 0);
  };

  const getSizeAfter = (panes: PaneData[], index: number) => {
    return panes.reduce((total, pane, paneIndex) => {
      return paneIndex > index ? total + pane.size : total;
    }, 0);
  };

  const getPaneDataIndex = (pane: Pane, panes: PaneData[]) => {
    return Math.min(Math.max(pane.index, 0), panes.length - 1);
  };

  const applyPaneSnap = <T extends PaneSnapPayload>(payload: T) => {
    const { panes, prevPane, nextPane } = payload;
    if (!prevPane || !nextPane) return panes;

    const prevIndex = getPaneDataIndex(prevPane, panes);
    const nextIndex = getPaneDataIndex(nextPane, panes);
    const prevPaneData = panes[prevIndex];
    const nextPaneData = panes[nextIndex];
    const prevResolvedPane = resolvedPanes.value[prevIndex];
    const nextResolvedPane = resolvedPanes.value[nextIndex];

    if (!prevPaneData || !nextPaneData || nextIndex !== prevIndex + 1) return panes;

    const prevSnapSize = getSnapSize(prevResolvedPane);
    const nextSnapSize = getSnapSize(nextResolvedPane);
    if (!prevSnapSize && !nextSnapSize) return panes;

    const sizeBefore = getSizeBefore(panes, prevIndex);
    const sizeAfter = getSizeAfter(panes, nextIndex);
    const splitterPosition = sizeBefore + prevPaneData.size;
    const prevMinPosition = sizeBefore + prevPaneData.min;
    const nextMinPosition = 100 - sizeAfter - nextPaneData.min;
    let snappedPosition: number | undefined;

    if (
      prevSnapSize > 0 &&
      splitterPosition <= prevMinPosition + prevSnapSize &&
      splitterPosition > prevMinPosition
    ) {
      snappedPosition = Math.max(prevMinPosition, 100 - nextPaneData.max - sizeAfter);
    } else if (
      nextSnapSize > 0 &&
      splitterPosition >= nextMinPosition - nextSnapSize &&
      splitterPosition < nextMinPosition
    ) {
      snappedPosition = Math.min(nextMinPosition, sizeBefore + prevPaneData.max);
    }

    if (snappedPosition === undefined) return panes;

    const prevSize = clampPercent(
      snappedPosition - sizeBefore,
      prevPaneData.min,
      prevPaneData.max
    );
    const nextSize = clampPercent(
      100 - snappedPosition - sizeAfter,
      nextPaneData.min,
      nextPaneData.max
    );
    prevPane.size = prevSize;
    nextPane.size = nextSize;

    return panes.map((pane, index) => {
      if (index === prevIndex) return { ...pane, size: prevSize };
      if (index === nextIndex) return { ...pane, size: nextSize };
      return pane;
    });
  };

  return {
    applyPaneSnap,
  };
};
