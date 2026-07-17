<template>
  <plt-dialog
    :model-value="modelValue"
    title="个人信息"
    show-footer
    :before-hide-method="handleClose"
    @show="showDialog"
  >
    <div ref="dialogRef" class="">
      <el-form ref="formRef" :model="formData" label-position="top">
        <el-form-item label="姓名">
          <el-input v-model="formData.username"></el-input>
        </el-form-item>
        <el-form-item label="账户">
          <el-input v-model="formData.accountName"></el-input>
        </el-form-item>
        <el-form-item label="电话">
          <el-input v-model="formData.phone"></el-input>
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
import { getRoleListByUserId } from '@admin-web/apis/users';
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

const handleSubmit = () => {};
</script>

<style lang="scss" scoped></style>
