<template>
  <el-form ref="formRef" :model="formData" label-position="top" :rules="rules">
    <el-form-item label="名称" prop="name">
      <el-input v-model="formData.name"></el-input>
    </el-form-item>
    <el-form-item label="类别" prop="categoryCode">
      <el-cascader
        v-model="formData.categoryCode"
        :options="categoryOptions"
        :show-all-levels="false"
        :props="{ emitPath: false }"
      ></el-cascader>
    </el-form-item>
  </el-form>
</template>
<script lang="ts" setup>
import { categoryOptions } from '@admin-web/views/release-resources/composables/common';
import { reactive, ref } from 'vue';

const formRef = ref();
const formData = reactive({
  name: '',
  categoryCode: '',
});

const rules = {
  name: [{ required: true, message: '请输入名称', trigger: 'blur' }],
  categoryCode: [{ required: true, message: '请选择类别', trigger: 'blur' }],
};

/** 提交 */
const onSubmit = async () => {
  await formRef.value.validate();
  return { ...formData };
};

defineExpose({
  onSubmit,
});
</script>

<style lang="scss" scoped></style>
