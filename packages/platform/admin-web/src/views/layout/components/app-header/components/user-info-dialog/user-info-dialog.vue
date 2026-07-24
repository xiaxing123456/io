<template>
  <plt-dialog
    :model-value="modelValue"
    title="个人信息"
    show-footer
    :before-hide-method="handleClose"
    @show="showDialog"
  >
    <div ref="dialogRef" class="plt-container">
      <el-form ref="formRef" :model="formData" label-position="top">
        <el-form-item label="账户">
          <el-input v-model="formData.accountName" maxlength="22"></el-input>
        </el-form-item>
        <el-form-item label="姓名">
          <el-input v-model="formData.username" maxlength="50"></el-input>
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
import { getRoleListByUserId, updateProfileInfo } from '@admin-web/apis/users';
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
  username: '',
  accountName: '',
  phone: '',
  description: '',
});

const initDialog = useApi(async () => {
  try {
    const { data } = await getRoleListByUserId({ userId: props.userId });
    console.log(data);
    if (!userAccess.userInfo) return;
    formData.username = userAccess.userInfo?.nickname;
    formData.accountName = userAccess.userInfo?.accountName;
    formData.phone = userAccess.userInfo?.phone;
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
    const params = {
      accountName: formData.accountName,
      nickname: formData.username,
      phone: formData.phone,
      description: formData.description,
      avatar: '',
    };
    await updateProfileInfo(params);
  } catch (error) {
    logger.log(error);
  }
}, dialogRef).fetchResource;
</script>

<style lang="scss" scoped></style>
