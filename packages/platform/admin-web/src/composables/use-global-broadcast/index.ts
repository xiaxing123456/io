import type {
  BroadcastInfo,
  BroadcastParams,
} from '@admin-web/composables/use-global-broadcast/index.type';

import {
  BroadcastName,
  BroadcastType,
} from '@admin-web/composables/use-global-broadcast/index.type';
import { useSupported } from '@vueuse/core';
import { onBeforeUnmount, ref } from 'vue';

/** 广播消息外壳 */
export interface BroadcastEnvelope {
  windowId: string;
  msgType: string;
  msgData: BroadcastInfo;
  origin: string;
}

const isBroadcastEnvelope = (value: unknown): value is BroadcastEnvelope => {
  if (!value || typeof value !== 'object') return false;
  const envelope = value as Record<string, unknown>;
  return (
    typeof envelope.windowId === 'string' &&
    typeof envelope.msgType === 'string' &&
    typeof envelope.origin === 'string' &&
    Boolean(envelope.msgData && typeof envelope.msgData === 'object')
  );
};

export const useGlobalBroadcast = (
  params: BroadcastParams = {},
  handleBroadcastMessage?: (msg: BroadcastEnvelope) => void,
  handleBroadcastError?: (err: Error) => void
) => {
  /** 是否支持广播API */
  const isSupported = useSupported(() => window && 'BroadcastChannel' in window);
  /** 广播名称 */
  const currentBroadcastName = params.customBroadcastName || BroadcastName.DmsGlobalBroadcast;
  /** 广播实例 */
  const broadcast: { value: BroadcastChannel | undefined } = { value: undefined };
  /** 广播连接状态 */
  const isConnect = ref(false);
  /** 当前广播类型（因为存在离开组件时不销毁的情况，所以内部存一份类型） */
  const currentBroadcastType = ref<string[]>([BroadcastType.Websocket, BroadcastType.Upload]);

  /** 接收广播消息 */
  const onListenerMessage = (event: MessageEvent<string>) => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(event.data);
    } catch (error) {
      handleBroadcastError?.(
        error instanceof Error ? error : new Error('Invalid broadcast message')
      );
      return;
    }
    if (!isBroadcastEnvelope(parsed) || window.origin !== parsed.origin) return;
    const curWatchTypes = params.watchTypes || [];
    if (!curWatchTypes.includes(parsed.msgType)) return;
    if (params.isShareWindow || parsed.windowId === window.name) {
      handleBroadcastMessage?.(parsed);
    }
  };

  /** 接收广播错误 */
  const onListenerMessageError = () => {
    const error = new Error('BroadcastChannel message error');
    logger.error(error);
    handleBroadcastError?.(error);
  };

  /** 初始化广播 */
  const initBroadcast = () => {
    if (!isSupported.value) {
      logger.error('当前浏览器不支持广播功能');
      return;
    }
    if (!broadcast.value || !isConnect.value) {
      broadcast.value = new BroadcastChannel(currentBroadcastName);
    }
    isConnect.value = true;
    if (handleBroadcastMessage) {
      broadcast.value.addEventListener('message', onListenerMessage);
    }
    if (handleBroadcastError) {
      broadcast.value.addEventListener('messageerror', onListenerMessageError);
    }
  };

  /**
   * 发送广播消息
   * @param msgType BroadcastType 广播类型
   * @param msgData 广播消息体，其中 businessSource 必传
   */
  const sendBroadcast = (msgType: BroadcastType, msgData: BroadcastInfo) => {
    if (!broadcast.value || !isConnect.value) {
      logger.error('广播未连接或已注销，无法发送广播消息');
      return;
    }
    if (!currentBroadcastType.value.includes(msgType)) {
      logger.error(`发送广播的类型不存在：${msgType}`);
      return;
    }
    broadcast.value.postMessage(
      JSON.stringify({
        windowId: window.name,
        msgType,
        msgData,
        origin: window.origin,
      })
    );
  };

  /** 关闭广播 */
  const closeBroadcast = () => {
    if (!broadcast.value || !isConnect.value) return;
    if (handleBroadcastMessage) {
      broadcast.value.removeEventListener('message', onListenerMessage);
    }
    if (handleBroadcastError) {
      broadcast.value.removeEventListener('messageerror', onListenerMessageError);
    }
    broadcast.value.close();
    broadcast.value = undefined;
    isConnect.value = false;
  };

  initBroadcast();

  onBeforeUnmount(() => {
    if (!params.isLeaveKeepAlive) closeBroadcast();
  });

  return {
    isConnect,
    broadcast,
    initBroadcast,
    sendBroadcast,
    closeBroadcast,
  };
};
