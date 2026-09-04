<template>
  <el-form ref="formRef" :model="formData" label-position="top">
    <el-form-item label="资源包">
      <el-upload>
        <el-button>上传</el-button>
      </el-upload>
    </el-form-item>
    <el-form-item label="版本号">
      <el-input v-model="formData.version"></el-input>
    </el-form-item>
  </el-form>
</template>
<script lang="ts" setup>
import { reactive, ref } from 'vue';

const formRef = ref();
const formData = reactive({
  resourcePack: null as File | null,
  version: '',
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
