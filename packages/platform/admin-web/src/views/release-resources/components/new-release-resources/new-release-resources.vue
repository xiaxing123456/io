<template>
  <div class="plt-container">
    <el-card>
      <template #header>
        <span>发布资源</span>
      </template>
      <div class="plt-container">
        <el-steps :active="activeStep" align-center finish-status="success">
          <el-step v-for="step in steps" :key="step.id" :title="step.title" />
        </el-steps>
        <div v-for="step in steps" :key="step.id" v-show="activeStep === step.id">
          <component
            :is="step.component"
            :ref="
              (el: any) => {
                formRef[step.name] = el;
              }
            "
          ></component>
        </div>
      </div>
      <template #footer>
        <div class="card-footer">
          <template v-if="!isSubmitReviewStep">
            <el-button type="primary" @click="triggerNext">下一步</el-button>
          </template>
          <template v-else>
            <el-button @click="triggerCheck">查看</el-button>
            <el-button type="success" @click="triggerPreview">预览</el-button>
            <el-button type="primary" @click="triggerNext">提交审核</el-button>
          </template>
        </div>
      </template>
    </el-card>
  </div>
</template>
<script lang="ts" setup>
import { releaseNewResources } from '@admin-web/views/release-resources/components/new-release-resources/new-release-resources';

const emits = defineEmits(['callback', 'check', 'preview']);
const {
  activeStep,
  isSubmitReviewStep,
  steps,
  formRef,
  triggerNext,
  triggerCheck,
  triggerPreview,
} = releaseNewResources({
  emits,
});
</script>

<style lang="scss" scoped>
.plt-container {
  .plt-header {
    flex-direction: column;
  }
}
.card-footer {
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
