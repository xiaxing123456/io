<template>
  <plt-dialog :model-value="modelValue" title="个人信息" @show="showDialog">1111</plt-dialog>
</template>
<script lang="ts" setup>
const props = withDefaults(defineProps<{ modelValue: boolean }>(), { modelValue: false });
const emit = defineEmits<{ (e: 'update:modelValue', value: boolean): void }>();
const showDialog = () => {
  console.log('showDialog');
};
</script>

<style lang="scss" scoped></style>
