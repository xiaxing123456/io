<template>
  <plt-dialog
    :model-value="modelValue"
    title="个人信息"
    :before-hide-method="handleClose"
    @show="showDialog"
  >
    <div ref="dialogRef" class="plt-dialog-container">
      <el-form ref="formRef" :model="formData" label-position="top" :rules="rules">
        <el-form-item label="账户" prop="accountName">
          <el-input v-model="formData.accountName" maxlength="20"></el-input>
        </el-form-item>
        <template v-if="type === DialogTypeEnum.Add">
          <el-form-item label="密码" prop="password">
            <el-input v-model="formData.password" maxlength="20"></el-input>
          </el-form-item>
          <el-form-item label="二次确认" prop="checkPass">
            <el-input v-model="formData.checkPass" maxlength="20"></el-input>
          </el-form-item>
        </template>
        <el-form-item label="姓名" prop="nickname">
          <el-input v-model="formData.nickname" maxlength="50"></el-input>
        </el-form-item>
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="formData.email" maxlength="255"></el-input>
        </el-form-item>
        <el-form-item label="电话">
          <el-input v-model="formData.phone" maxlength="11"></el-input>
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="formData.status">
            <el-radio :value="1">有效</el-radio>
            <el-radio :value="0">无效</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="角色">
          <el-select v-model="formData.roleIds" multiple>
            <el-option
              v-for="item in roleList"
              :key="item.id"
              :label="item.roleName"
              :value="item.id"
            ></el-option>
          </el-select>
        </el-form-item>
      </el-form>
    </div>
    <template #footer>
      <el-button @click="handleClose">取消</el-button>
      <el-button type="primary" :loading="confirmBtnDisabled" @click="confirm">确定</el-button>
    </template>
  </plt-dialog>
</template>
<script lang="ts" setup>
import type { SysRoleEntity } from '@admin-web/apis/company-role/index.type';
import type { SysUserInfo } from '@admin-web/apis/users/index.type';

import { getAllRoleList } from '@admin-web/apis/company-role';
import {
  accountNameRepeat,
  addSysUser,
  editSysUser,
  emailRepeat,
  getUserInfoByUserId,
} from '@admin-web/apis/company-user';
import { AddSysUserDto, UpdateSysUserDto } from '@admin-web/apis/company-user/index.type';
import { useApi } from '@admin-web/composables/use-api';
import { useRSAEncrypt } from '@admin-web/composables/use-rsa-encrypt';
import { DialogTypeEnum } from '@admin-web/enums/global.enum';
import { reactive, ref } from 'vue';

const props = withDefaults(
  defineProps<{
    modelValue: Boolean;
    type: DialogTypeEnum;
    res: SysUserInfo | null;
  }>(),
  {
    modelValue: () => false,
  }
);

const emits = defineEmits(['update:modelValue', 'callback']);

const { encrypt } = useRSAEncrypt();

const dialogRef = ref();
const roleList = ref<SysRoleEntity[]>([]);
const formRef = ref();
const formData = reactive({
  accountName: '',
  password: '',
  checkPass: '',
  nickname: '',
  email: '',
  phone: '',
  status: 1,
  roleIds: [] as number[],
});

/** 验证账户名称 */
const validateName = async (_rule: any, value: string, callback: any) => {
  try {
    const params: { accountName: string; userId?: number } = {
      accountName: value.trim(),
    };
    props.type === DialogTypeEnum.Edit && (params.userId = props.res?.id);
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
    };
    props.type === DialogTypeEnum.Edit && (params.userId = props.res?.id);
    const { data } = await emailRepeat(params);
    callback(data ? new Error('邮箱已存在') : undefined);
  } catch (error: any) {
    callback(new Error(error?.data?.message || '邮箱已存在'));
  }
};

/** 校验密码 */
const validatePass = (_rule: any, _value: string, callback: any) => {
  if (formData.checkPass !== '') {
    formRef.value.validateField('checkPass');
  }
  callback();
};

/** 校验密码 */
const validatePass2 = (_rule: any, value: string, callback: any) => {
  callback(value !== formData.password ? new Error('两次输入密码不一致') : undefined);
};

const rules = reactive({
  accountName: [
    { required: true, message: '请输入账户名称', trigger: 'blur' },
    { asyncValidator: validateName, trigger: 'blur' },
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { required: true, validator: validatePass, trigger: 'blur' },
  ],
  checkPass: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { required: true, validator: validatePass2, trigger: 'blur' },
  ],
  nickname: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { asyncValidator: validateEmailRepeat, trigger: 'blur' },
  ],
});

const initDialog = useApi(async () => {
  try {
    const { data } = await getAllRoleList();
    roleList.value = data;

    if (props.type === DialogTypeEnum.Edit && props.res) {
      const { data: userInfo } = await getUserInfoByUserId(props.res?.id);
      formData.accountName = userInfo.accountName;
      formData.nickname = userInfo.nickname;
      formData.email = userInfo.email;
      formData.phone = userInfo.phone;
      formData.status = userInfo.status;
      formData.roleIds = userInfo.roleIds;
    }
  } catch (error) {
    logger.error(error);
  }
}, dialogRef).fetchResource;
const showDialog = async () => {
  await initDialog();
};
const handleClose = () => {
  emits('update:modelValue', false);
};

const confirmBtnDisabled = ref(false);
/** 确定 */
const confirm = async () => {
  try {
    await formRef.value.validate();
    if (confirmBtnDisabled.value) return;
    confirmBtnDisabled.value = true;
    const baseParams = {
      accountName: formData.accountName,
      nickname: formData.nickname,
      email: formData.email,
      phone: formData.phone,
      status: formData.status,
      roleIds: formData.roleIds,
    };

    if (props.type === DialogTypeEnum.Add) {
      const { encrypted } = await encrypt(formData.password);
      const params: AddSysUserDto = {
        ...baseParams,
        password: encrypted,
      };
      await addSysUser(params);
    } else if (props.res) {
      const params: UpdateSysUserDto = {
        ...baseParams,
        id: props.res.id,
      };
      await editSysUser(params);
    }
    emits('callback');
    handleClose();
  } catch (error) {
    logger.error(error);
  } finally {
    confirmBtnDisabled.value = false;
  }
};
</script>

<style lang="scss" scoped></style>
