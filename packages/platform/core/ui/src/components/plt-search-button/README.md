# plt-search-button 搜索组件

用于搜索列表数据，支持折叠搜索入口、输入框搜索和实时搜索。

## 基础用法

```vue
<plt-search-button v-model="keyword" @search="handleSearch" />
```

## 参数

| 名称                | 描述                         | 类型             | 默认值         |
| ------------------- | ---------------------------- | ---------------- | -------------- |
| model-value         | 输入框绑定值                 | string           | `''`           |
| placeholder         | 输入框占位符                 | string           | 平台默认占位符 |
| show-input          | 是否直接显示输入框           | boolean          | `false`        |
| show-button         | 是否显示输入框内的搜索按钮   | boolean          | `true`         |
| width               | 输入框宽度                   | number \| string | `240`          |
| real-time           | 是否启用 500ms 防抖实时搜索  | boolean          | `false`        |
| disabled            | 是否禁用搜索                 | boolean          | `false`        |
| is-show-search-icon | 输入框为空时是否显示搜索图标 | boolean          | `false`        |
| is-clear-to-search  | 清空后是否触发搜索           | boolean          | `true`         |
| need-background     | 是否使用背景色输入框         | boolean          | `false`        |
| is-trim-blank       | 失焦时是否去除首尾空格       | boolean          | `true`         |

## 事件

| 名称              | 描述                 | 参数            |
| ----------------- | -------------------- | --------------- |
| search            | 搜索事件             | `value: string` |
| clear             | 清空输入框           | -               |
| input             | 输入事件             | `value: string` |
| update:modelValue | 更新绑定值           | `value: string` |
| inputBlur         | 输入框失焦并关闭     | -               |
| focused           | 展开搜索框并获得焦点 | -               |

## 实例方法

通过模板 ref 调用：

| 名称             | 描述                     |
| ---------------- | ------------------------ |
| closeSearch      | 清空并关闭搜索框         |
| clearSearchValue | 清空搜索内容但不触发搜索 |
