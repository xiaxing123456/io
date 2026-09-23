<template>
  <div class="plt-center">
    <div class="">
      <p class="plt-center__title">
        <plt-icon icon="icon-plt-tongguo" color="#67c23a" size="24"></plt-icon>
        资源保存成功
      </p>
      <p class="plt-center__tip">您可以选择立即提交审核，通过后将可以选择性的发布到商店进行售卖</p>
      <p class="plt-center__tip">点击查看可编辑该资源</p>
    </div>
  </div>
</template>
<script lang="ts" setup></script>

<style lang="scss" scoped>
.plt-center {
  padding: var(--plt-padding-xl);
  &__title {
    font-size: var(--plt-font-size-l);
    font-weight: var(--plt-font-weight-bold);
    line-height: 40px;
  }
  &__tip {
    color: var(--plt-color-text-secondary);
    font-size: var(--plt-font-size-ms);
    line-height: 30px;
  }
}
</style>
