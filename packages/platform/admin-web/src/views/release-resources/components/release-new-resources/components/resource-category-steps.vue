<template>
  <el-form ref="formRef" :model="formData" label-position="top">
    <el-form-item label="名称">
      <el-input v-model="formData.name"></el-input>
    </el-form-item>
    <el-form-item label="类别">
      <el-cascader
        v-model="formData.category"
        :options="categoryOptions"
        :show-all-levels="false"
      ></el-cascader>
    </el-form-item>
  </el-form>
</template>
<script lang="ts" setup>
import { reactive, ref } from 'vue';

const categoryOptions = ref([
  {
    value: '源码',
    label: '源码',
  },
  {
    value: '美术素材',
    label: '美术素材',
    children: [
      {
        value: 'UI',
        label: 'UI',
      },
      {
        value: '特效',
        label: '特效',
      },
      {
        value: '字体',
        label: '字体',
      },
      {
        value: '人物',
        label: '人物',
      },
      {
        value: '场景',
        label: '场景',
      },
      {
        value: '3D模型',
        label: '3D模型',
      },
      {
        value: 'IP素材包',
        label: 'IP素材包',
      },
    ],
  },
]);
const formRef = ref();
const formData = reactive({
  name: '',
  category: '',
});

/** 提交 */
const onSubmit = async () => {
  await formRef.value.validate();
};

defineExpose({
  onSubmit,
});
</script>

<style lang="scss" scoped></style>
