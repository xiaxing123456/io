<template>
  <div class="plt-container">
    <!-- 暂无权限，请联系管理员 -->
    <plt-empty :description="$t('admin-web.global.span_no_permission')" :image="image"> </plt-empty>
  </div>
</template>
<script lang="ts" setup>
import image from '@admin-web/assets/images/unauthorized.webp';
</script>

<style lang="scss" scoped>
.plt-container {
  justify-content: center;
}
</style>
