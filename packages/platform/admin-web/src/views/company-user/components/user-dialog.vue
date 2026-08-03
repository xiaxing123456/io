<template>
  <plt-dialog
    :model-value="modelValue"
    title="个人信息"
    :before-hide-method="handleClose"
    @show="showDialog"
  >
    <div ref="dialogRef" class="plt-container">
      <el-form>
        <el-form-item label="账户">
          <el-input v-model="formData.accountName" maxlength="22"></el-input>
        </el-form-item>
        <el-form-item label="姓名">
          <el-input v-model="formData.accountName" maxlength="22"></el-input>
        </el-form-item>
        <el-form-item label="邮箱">
          <el-input v-model="formData.accountName" maxlength="22"></el-input>
        </el-form-item>
        <el-form-item label="电话">
          <el-input v-model="formData.accountName" maxlength="22"></el-input>
        </el-form-item>
        <el-form-item label="状态">
          <el-input v-model="formData.accountName" maxlength="22"></el-input>
        </el-form-item>
        <el-form-item label="角色">
          <el-input v-model="formData.accountName" maxlength="22"></el-input>
        </el-form-item>
      </el-form>
    </div>
  </plt-dialog>
</template>
<script lang="ts" setup>
import { reactive } from 'vue';

const props = withDefaults(
  defineProps<{
    modelValue: Boolean;
  }>(),
  {
    modelValue: () => false,
  }
);

const emits = defineEmits(['update:modelValue']);

const formData = reactive({
  accountName: '',
});

const showDialog = () => {};
const handleClose = () => {
  emits('update:modelValue', false);
};
</script>

<style lang="scss" scoped></style>
