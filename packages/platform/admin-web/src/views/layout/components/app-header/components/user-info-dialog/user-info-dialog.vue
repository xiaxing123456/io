<template>
  <plt-dialog
    :model-value="modelValue"
    title="个人信息"
    show-footer
    :before-hide-method="handleClose"
    @show="showDialog"
  >
    <div ref="dialogRef" class="plt-dialog-container">
      <el-form ref="formRef" :model="formData" label-position="top" :rules="rules">
        <el-form-item label="用户头像">
          <plt-image-cropper :size="100" @crop="callbackAvatarUpload"></plt-image-cropper>
        </el-form-item>
        <el-form-item label="账户" prop="accountName">
          <el-input v-model="formData.accountName" maxlength="22"></el-input>
        </el-form-item>
        <el-form-item label="姓名" prop="nickname">
          <el-input v-model="formData.nickname" maxlength="50"></el-input>
        </el-form-item>
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="formData.email" maxlength="50"></el-input>
        </el-form-item>
        <el-form-item label="电话">
          <el-input v-model="formData.phone" maxlength="11"></el-input>
        </el-form-item>
        <el-form-item label="个人描述">
          <el-input v-model="formData.description" type="textarea" maxlength="255"></el-input>
        </el-form-item>
      </el-form>
    </div>
    <template #footer>
      <span class="plt-dialog-footer">
        <el-button @click="handleClose">
          {{ t('global.cancel_btn') }}
        </el-button>
        <el-button type="primary" @click="handleSubmit">
          {{ t('global.confirm_btn') }}
        </el-button>
      </span>
    </template>
  </plt-dialog>
</template>
<script lang="ts" setup>
import type { PltImageCropperResult } from '@io-platform/core-ui/src';

import { accountNameRepeat, emailRepeat } from '@admin-web/apis/company-user';
import { updateProfileInfo } from '@admin-web/apis/users';
import { useApi } from '@admin-web/composables/use-api';
import { t } from '@admin-web/i18n';
import { userAccessStore } from '@admin-web/stores/modules/user-access';
import { reactive, ref } from 'vue';

const props = withDefaults(defineProps<{ modelValue: boolean; userId: number }>(), {
  modelValue: false,
});
const emit = defineEmits<{ (e: 'update:modelValue', value: boolean): void }>();

const userAccess = userAccessStore();

const dialogRef = ref();

const formRef = ref();
const formData = reactive({
  accountName: '',
  nickname: '',
  phone: '',
  description: '',
  email: '',
});

/** 验证账户名称 */
const validateName = async (_rule: any, value: string, callback: any) => {
  try {
    const params: { accountName: string; userId?: number } = {
      accountName: value.trim(),
      userId: props.userId,
    };
    const { data } = await accountNameRepeat(params);
    callback(data ? new Error('账户名称已存在') : undefined);
  } catch (error: any) {
    callback(new Error(error?.data?.message || '账户名称已存在'));
  }
};

/** 验证邮箱重复名称 */
const validateEmailRepeat = async (_rule: any, value: string, callback: any) => {
  try {
    const params: { email: string; userId?: number } = {
      email: value.trim(),
      userId: props.userId,
    };
    const { data } = await emailRepeat(params);
    callback(data ? new Error('邮箱已存在') : undefined);
  } catch (error: any) {
    callback(new Error(error?.data?.message || '邮箱已存在'));
  }
};

const rules = reactive({
  accountName: [
    { required: true, message: '请输入账户名称', trigger: 'blur' },
    { asyncValidator: validateName, trigger: 'blur' },
  ],
  nickname: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { asyncValidator: validateEmailRepeat, trigger: 'blur' },
  ],
});

const avatarFile = ref();
const initDialog = useApi(async () => {
  try {
    if (!userAccess.userInfo) return;
    formData.nickname = userAccess.userInfo?.nickname;
    formData.accountName = userAccess.userInfo?.accountName;
    formData.phone = userAccess.userInfo?.phone;
    formData.description = userAccess.userInfo?.description;
    formData.email = userAccess.userInfo?.email;
  } catch (error) {
    logger.log(error);
  }
}, dialogRef).fetchResource;

const showDialog = async () => {
  await initDialog();
};

const handleClose = () => {
  emit('update:modelValue', false);
};

const handleSubmit = useApi(async () => {
  try {
    await formRef.value.validate();
    const params = {
      accountName: formData.accountName,
      nickname: formData.nickname,
      email: formData.email,
      phone: formData.phone,
      description: formData.description,
    };

    const formDataParams = new FormData();

    Object.entries(params).forEach(([key, value]) => {
      formDataParams.append(key, value ?? '');
    });

    if (avatarFile.value) {
      formDataParams.append('avatarFile', avatarFile.value);
    }
    await updateProfileInfo(formDataParams);
    handleClose();
  } catch (error) {
    logger.log(error);
  }
}, dialogRef).fetchResource;

/** 上传头像回调 */
const callbackAvatarUpload = (res: PltImageCropperResult) => {
  avatarFile.value = res.file;
};
</script>

<style lang="scss" scoped></style>
