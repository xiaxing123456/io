<template>
  <div ref="pageRef" class="plt-container" v-if="!editReleaseResourcesInfo.show">
    <div class="resources-details-page">
      <el-card body-class="resources-details">
        <div class="resources-details-base-info">
          <div class="resources-details-base-info__img">
            <img :src="generateImageFileUrl(gameResourceDetail!.iconSha256)" />
          </div>
          <div class="resources-details-base-info__content">
            <!-- 标题 -->
            <div class="resources-details-base-info__title">
              {{ gameResourceDetail!.name }}
              <!-- 最新版本 -->
              <span class="resources-details-base-info__latest-version">
                {{ latestVersion!.versionNo }}
              </span>
              <!-- 审核状态 -->
              <el-tag :type="versionStatus.type">
                <!-- 是否首发 -->
                <span v-show="!gameResourceDetail.publishedVersionId">（首发）</span>
                <span>{{ versionStatus.name }}</span>
                <!-- 审批意见 -->
                <!-- <span v-show="">{{  }}</span> -->
              </el-tag>
              <!-- 上架状态 -->
              <el-tag :type="resourceStatus.type">
                {{ resourceStatus.name }}
              </el-tag>
            </div>
            <!-- 类别 -->
            <div class="resources-details-base-info__item">
              <p>类型</p>
              <p>{{ gameResourceDetail.categoryCode }}</p>
            </div>
            <!-- 售价 -->
            <div class="resources-details-base-info__item">
              <p>售价</p>
              <p>{{ gameResourceDetail.sellingPrice }}</p>
            </div>
            <!-- 最后更新时间 -->
            <div class="resources-details-base-info__item">
              <p>最后更新时间</p>
              <p>{{ latestVersion.updateTime }}</p>
            </div>
          </div>
          <div class="resources-details-base-info__operation">
            <plt-cascader-menu :options="cascaderMenuOptions" @change="handleMenuOperationChange">
              <el-button>
                <plt-icon icon="icon-plt-liebiao_Light"></plt-icon>
              </el-button>
            </plt-cascader-menu>
          </div>
        </div>
        <div class="resources-details-description">
          <div v-html="renderedHtml"></div>
        </div>
        <div class="resources-details-carousel"></div>
        <el-carousel :interval="4000" type="card" height="300px">
          <el-carousel-item v-for="item in gameResourceDetail.screenshotSha256s" :key="item">
            <img :src="generateImageFileUrl(item)" />
          </el-carousel-item>
        </el-carousel>
      </el-card>
      <el-card body-class="resources-versions">
        <template #header>
          <div class="resources-versions__header">
            <div class="resources-versions__header-title">
              <span>版本管理</span>
            </div>
            <div class="resources-versions__header-operation">
              <el-button
                v-if="gameResourceDetail.latestVersionId === gameResourceDetail.publishedVersionId"
                type="primary"
                @click="handlePublishNewResource"
              >
                发布新版本
              </el-button>
            </div>
          </div>
        </template>
        <div class="resources-versions__content">
          <plt-grid ref="pltGridRef" v-bind="pltGridOption">
            <template #operation="{ row }">
              <plt-icon
                v-if="row.versionStatus === GameResourceVersionStatus.APPROVED"
                icon="icon-plt-fabu_Light"
                color="#2fc6f4"
                class="operation-icon"
                @click="handlePublishResource(row.resourceId, row.id)"
              ></plt-icon>
            </template>
          </plt-grid>
        </div>
      </el-card>
    </div>
  </div>
  <!-- 编辑资源页面 -->
  <edit-release-resources
    v-if="editReleaseResourcesInfo.show"
    :resource-id="editReleaseResourcesInfo.resourceId"
    :version-id="editReleaseResourcesInfo.versionId"
    :type="editReleaseResourcesInfo.type"
    :data="editReleaseResourcesInfo.data"
    @callback="handleEditReleaseResourcesInfoClose"
  ></edit-release-resources>
</template>
<script lang="ts" setup>
import EditReleaseResources from '@admin-web/views/release-resources/components/edit-release-resources/edit-release-resources.vue';

import { generateImageFileUrl } from '@admin-web/apis/file';
import { GameResourceVersionStatus } from '@admin-web/apis/release-resources/index.type';
import { releaseResourcesDetails } from '@admin-web/views/release-resources/components/release-resources-details/release-resources-details';

const props = withDefaults(defineProps<{ resourceCode: string }>(), {});

const {
  pageRef,
  gameResourceDetail,
  renderedHtml,
  latestVersion,
  versionStatus,
  resourceStatus,

  pltGridRef,
  pltGridOption,

  cascaderMenuOptions,
  editReleaseResourcesInfo,
  handleEditReleaseResourcesInfoClose,
  handlePublishNewResource,
  handleMenuOperationChange,
  handlePublishResource,
} = releaseResourcesDetails({ props });
</script>

<style lang="scss" scoped>
.resources-details-page {
  overflow: auto;
  :deep(.el-card) {
    overflow: clip;
  }
  :deep(.el-card:nth-child(2)) {
    margin-top: var(--plt-margin-xl);
  }
  .resources-versions {
    margin-top: var(--plt-margin-xl);
    &__header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    // &__header-title {
    // }
    // &__header-operation {
    // }
    &__content {
      min-height: 300px;

      .operation-icon {
        cursor: pointer;
      }
    }
  }
}
.resources-details {
  .resources-details-base-info {
    display: flex;
    align-items: flex-start;

    &__img {
      width: 160px;
      img {
        width: 100%;
      }
    }
    &__content {
      flex: 1;
      margin-left: 20px;
    }
    &__title {
      font-size: var(--plt-font-size-l);
      font-weight: var(--plt-font-weight-bold);
    }
    &__latest-version {
      margin-left: var(--plt-margin-ms);
      color: var(--plt-color-text-secondary);
    }

    .el-tag {
      margin-left: var(--plt-margin-l);
    }

    &__item {
      color: var(--plt-color-text-secondary);
      margin-top: var(--plt-margin-m);
    }
  }
  .resources-details-description {
    border-top: 1px solid var(--plt-color-border);
    padding-top: var(--plt-padding-l);
    line-height: 30px;
  }
  .el-carousel__item img {
    height: 300px;
  }
}
</style>
