<template>
  <el-form ref="formRef" :model="formData" label-position="top" :rules="rules">
    <el-form-item label="资源包">
      <el-upload
        ref="upload"
        accept=".zip"
        :limit="1"
        :auto-upload="false"
        :on-change="handleResourcePackChange"
        :on-exceed="handleExceed"
      >
        <el-button>上传</el-button>
        <template #tip>
          <div class="el-upload__tip">zip 文件不能超过100mb</div>
        </template>
      </el-upload>
    </el-form-item>
    <el-form-item label="版本号" prop="versionNo">
      <el-input v-model="formData.versionNo"></el-input>
    </el-form-item>
  </el-form>
</template>
<script lang="ts" setup>
import type { FormRules, UploadInstance, UploadProps, UploadRawFile } from 'element-plus';
import { genFileId } from 'element-plus';

import { reactive, ref } from 'vue';

const formRef = ref();
const formData = reactive({
  resourcePack: null as File | null,
  versionNo: '',
});

const rules = reactive<FormRules>({
  versionNo: [{ required: true, message: '请输入版本号', trigger: 'blur' }],
});

const upload = ref<UploadInstance>();

const handleResourcePackChange: UploadProps['onChange'] = _uploadFile => {
  formData.resourcePack = _uploadFile.raw || null;
};
const handleExceed: UploadProps['onExceed'] = files => {
  upload.value!.clearFiles();
  const file = files[0] as UploadRawFile;
  file.uid = genFileId();
  upload.value!.handleStart(file);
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
