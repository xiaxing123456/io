<template>
  <div class="plt-container">
    <div v-if="gameResourceDetail" class="plt-main">
      <el-form ref="formRef" :model="formData" :rules="rules" label-position="top">
        <el-form-item label="名称">
          <el-input :disabled="true" v-model="gameResourceDetail.name"></el-input>
        </el-form-item>
        <el-form-item label="类别">
          <el-cascader
            v-model="gameResourceDetail.categoryCode"
            :options="categoryOptions"
            :show-all-levels="false"
            :props="{ emitPath: false }"
            :disabled="true"
          ></el-cascader>
        </el-form-item>
        <el-form-item label="支持平台">
          <el-checkbox-group v-model="gameResourceDetail.supportedPlatforms" :disabled="true">
            <el-checkbox label="HTML5" value="HTML5" name="type" />
          </el-checkbox-group>
        </el-form-item>
        <el-form-item label="售价">
          <el-input
            v-model="gameResourceDetail.sellingPrice"
            type="number"
            :disabled="true"
          ></el-input>
        </el-form-item>
        <el-form-item label="图标">
          <img class="icon-img" :src="generateImageFileUrl(gameResourceDetail.iconSha256)" />
        </el-form-item>
        <el-form-item label="截图">
          <img
            v-for="item in gameResourceDetail.screenshotSha256s"
            :key="item"
            class="icon-img"
            :src="generateImageFileUrl(item)"
          />
        </el-form-item>
        <el-form-item label="视频预览地址">
          <el-input v-model="gameResourceDetail.videoPreviewUrl" :disabled="true"></el-input>
        </el-form-item>
        <el-form-item label="资源描述">
          <div v-html="renderedHtml"></div>
        </el-form-item>
        <el-form-item label="资源包">
          <el-link type="primary">资源包下载连接</el-link>
        </el-form-item>
        <el-form-item label="版本号">
          <el-input v-model="gameResourceDetail.versionNo" :disabled="true"></el-input>
        </el-form-item>
        <el-form-item label="发布说明">
          <el-input v-model="gameResourceDetail.releaseNote" :disabled="true"></el-input>
        </el-form-item>
        <el-form-item label="审批意见" prop="comment">
          <el-input v-model="formData.comment" type="textarea"></el-input>
        </el-form-item>
      </el-form>
    </div>
    <div class="plt-footer">
      <el-button type="primary" @click="triggerReviews(true)">审批通过</el-button>
      <el-button type="primary" @click="triggerReviews(false)">审批不通过</el-button>
    </div>
  </div>
</template>
<script lang="ts" setup>
import type { GameResourceReviewSnapshotVo } from '@admin-web/views/release-resources-reviews/release-resources-reviews.type';

import { generateImageFileUrl } from '@admin-web/apis/file';
import { getGameResourceReviewItem, review } from '@admin-web/apis/release-resources-reviews';
import { GameResourceReviewStatus } from '@admin-web/apis/release-resources-reviews/index.type';
import { useApi } from '@admin-web/composables/use-api';
import { PageEvent } from '@admin-web/views/release-resources-reviews/release-resources-reviews.type';
import { categoryOptions } from '@admin-web/views/release-resources/composables/common';
import { useMarkdownPreview } from '@io-platform/core-ui/src/components/plt-markdown-editor/composables/use-markdown-preview';
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const gameResourceReviewData = ref<GameResourceReviewSnapshotVo>();
const gameResourceDetail = computed(() => gameResourceReviewData.value?.params);
const markdown = ref('');

const formRef = ref();
const formData = ref({
  comment: '',
});
const rules = ref({
  comment: [{ required: true, message: '审批意见必填', trigger: 'blur' }],
});
const { renderedHtml } = useMarkdownPreview(markdown);

const initPage = async () => {
  const advanceId = route.query.advanceId as string;
  try {
    const { data } = await getGameResourceReviewItem(advanceId);
    console.log(data);
    gameResourceReviewData.value = {
      ...data,
      params: JSON.parse(data.reviewSnapshot),
    };
    markdown.value = gameResourceReviewData.value.params.description;
  } catch (e) {
    logger.log(e);
  }
};

const notifyParentRefresh = () => {
  window.opener?.postMessage({ type: PageEvent.Refresh }, window.location.origin);
};

const handleCancel = () => {
  if (window.opener && !window.opener.closed) {
    window.close();
    return;
  }
};

const { loading: btnLoading, fetchResource: triggerReviews } = useApi(
  async (result: boolean) => {
    try {
      await formRef.value.validate();

      const advanceId = route.query.advanceId as string;
      const params = {
        result: result ? GameResourceReviewStatus.APPROVED : GameResourceReviewStatus.REJECTED,
        comment: formData.value.comment,
      };
      await review(advanceId, params);
      notifyParentRefresh();
      handleCancel();
    } catch (e) {
      logger.log(e);
    }
  },
  undefined,
  { showLoading: false }
);
onMounted(async () => {
  await initPage();
});
</script>

<style lang="scss" scoped>
.plt-container {
  .plt-main {
    padding: var(--plt-padding-xl);
    background: var(--plt-color-bg-dialog);
    overflow: auto;
    .icon-img {
      width: 160px;
    }
  }
  .plt-footer {
    border-top: 1px solid var(--plt-color-border);
    padding: var(--plt-padding-xl) var(--plt-padding-l);
    background: var(--plt-color-white);
    text-align: center;
  }
}
</style>
