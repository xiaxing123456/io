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
                formRef[step.id] = el;
              }
            "
          ></component>
        </div>
      </div>
      <template #footer>
        <div class="card-footer">
          <el-button type="primary" @click="triggerNext">下一步</el-button>
        </div>
      </template>
    </el-card>
  </div>
</template>
<script lang="ts" setup>
import { releaseNewResources } from '@admin-web/views/release-resources/components/release-new-resources/release-new-resources';

const { activeStep, steps, formRef, triggerNext } = releaseNewResources();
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
