/**
 * 系统语言枚举
 */
export enum SystemLanguage {
    /** 英语 */
    EnUs = 'en-US',
    /** 简体中文 */
    ZhCn = 'zh-CN',
}

export type LocaleMessageValue =
    | string
    | number
    | boolean
    | null
    | LocaleMessages
    | LocaleMessageValue[];

/** 单个语言下支持嵌套结构的翻译资源 */
export interface LocaleMessages {
    [key: string]: LocaleMessageValue;
}

export type ImportLocaleFn = () => Promise<{ default: LocaleMessages }>;

/** 同时支持本地静态资源、动态导入和服务端语言资源。 */
export type LocaleMessageLoader = (
    locale: SystemLanguage
) => LocaleMessages | undefined | Promise<LocaleMessages | undefined>;

/** 可独立注册、替换和移除的语言资源源。 */
export interface LocaleSource {
    /** 全局唯一名称；重复注册时使用新资源源替换旧资源源。 */
    name: string;
    /** 合并优先级，数值越大越晚合并；同优先级按注册顺序合并。 */
    priority?: number;
    /** 根据目标语言返回该资源源的翻译内容。 */
    load: LocaleMessageLoader;
}

/**
 * @zh_CN 国际化配置项
 */
export interface LocaleSetupOptions {
    /**
     * Default language
     * @default zh-CN
     */
    defaultLocale?: SystemLanguage;
}
