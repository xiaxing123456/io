# PltMarkdownEditor

Markdown 双栏编辑器：左侧编辑 Markdown 原文，右侧实时预览渲染结果。组件通过 `v-model` 输出 Markdown 原文，适合资源描述、帮助文档和说明内容等场景。

## 基础用法

```vue
<template>
  <plt-markdown-editor v-model="description" />
</template>

<script setup lang="ts">
import { ref } from 'vue';

const description = ref('# 资源说明\n\n请输入 **Markdown** 内容。');
</script>
```

## 工具栏

默认显示全部基础工具：标题、粗体、斜体、删除线、引用、无序列表、有序列表、行内代码、代码块、链接和分隔线。使用 `toolbar` 可只保留指定工具：

```vue
<plt-markdown-editor
  v-model="description"
  :toolbar="[
    PltMarkdownEditorToolbarEnum.Heading1,
    PltMarkdownEditorToolbarEnum.Bold,
    PltMarkdownEditorToolbarEnum.Link,
  ]"
/>
```

选中文本后点击工具会包裹或处理选区；没有选中文本时会插入可继续输入的示例内容。编辑区内容始终是 Markdown 原文，不会被转换为 HTML 保存。

## Props

| 属性          | 类型                             | 默认值       | 说明                             |
| ------------- | -------------------------------- | ------------ | -------------------------------- |
| `modelValue`  | `string`                         | `''`         | Markdown 原文。                  |
| `placeholder` | `string`                         | 使用平台文案 | 编辑区占位提示。                 |
| `disabled`    | `boolean`                        | `false`      | 禁用编辑区和工具栏。             |
| `readonly`    | `boolean`                        | `false`      | 只读显示，保留预览并隐藏工具栏。 |
| `height`      | `number \| string`               | `520`        | 编辑器高度；数字按像素处理。     |
| `toolbar`     | `PltMarkdownEditorToolbarEnum[]` | 全部工具     | 工具栏项目。                     |

## Events

- `update:modelValue(value: string)`：Markdown 原文更新。
- `change(value: string)`：Markdown 原文更新。
- `focus(event: FocusEvent)`：编辑区获得焦点。
- `blur(event: FocusEvent)`：编辑区失去焦点。

## 预览安全

组件默认转义 Markdown 中的原始 HTML，并只允许 `http`、`https`、`mailto`、`tel`、`ftp` 和相对地址链接；图片额外允许常见的 base64 图片地址。事件属性、脚本协议和其他不安全协议不会被写入预览 DOM。Markdown 原文仍应在服务端按业务安全策略校验和存储。
