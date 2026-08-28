/** 广播名称 */
export enum BroadcastName {
  /** 默认广播名称 */
  DmsGlobalBroadcast = 'io-global-broadcast',
}

/** 广播消息分类 */
export enum BroadcastType {
  /** 来自后端返回的 websocket 消息 */
  Websocket = 'websocket',

  /** 上传：文件 */
  Upload = 'upload',
}

/** 广播方法入参 */
export interface BroadcastParams {
  /** 是否接收来自所有窗口的广播（默认为 false） */
  isShareWindow?: boolean;

  /** 是否销毁组件时保留广播实例（默认为 false），通过这个属性可以看到哪个地方需要在销毁组件时依然保留广播 */
  isLeaveKeepAlive?: boolean;

  /** 自定义广播名称（默认不需要自定义） */
  customBroadcastName?: string;

  /** 广播注册类型（已有的广播类型无需注册） */
  registerTypes?: string[];

  /** 广播监听类型（如果只要发送，就不用配置） */
  watchTypes?: string[];
}

/** 广播消息体 */
export interface BroadcastInfo {
  /** 业务场景（代表广播来自 哪一个业务功能，例如：计划表导入excel，文件分片上传。。。） */
  businessSource: string;

  /** 插件id，非必传 */
  pluginId?: string;

  /** 触发来源类型 */
  sourceType?: BroadcastSourceType;

  /** 触发来源标识（插件 ID 或 'platform'） */
  sourceId?: string;

  /** 场景专属数据（新场景统一使用此字段，按 businessSource 做类型收窄） */
  payload?: unknown;
}

/** 广播消息外壳 */
export interface BroadcastEnvelope {
  windowId: string;
  msgType: string;
  msgData: BroadcastInfo;
  origin: string;
}

/** 触发来源类型 */
export type BroadcastSourceType = 'plugin' | 'platform';
