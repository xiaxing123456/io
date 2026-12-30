<template>
  <!--
    图片裁剪弹窗：
    图片本身和裁剪框的移动、缩放、旋转由 Cropper.js 管理，组件只负责组织工具栏和结果输出。
  -->
  <plt-dialog
    v-model="showImageCropperDialog"
    :title="t('title')"
    width="720px"
    height="680px"
    :min-height="560"
    :resize="false"
  >
    <div class="plt-image-cropper__dialog">
      <div class="plt-image-cropper__stage">
        <!-- Cropper.js 会以该 img 为基础创建画布、遮罩层和可拖拽裁剪框。 -->
        <img
          ref="cropImageRef"
          class="plt-image-cropper__source"
          :src="sourceObjectUrl"
          :alt="t('sourceAlt')"
        />
      </div>

      <div class="plt-image-cropper__toolbar">
        <!-- 使用第二个 el-upload 实现弹窗内换图，选择后弹窗不会关闭。 -->
        <el-upload
          ref="replaceUploadRef"
          action="#"
          :show-file-list="false"
          :auto-upload="false"
          :accept="imgTypes.join(',')"
          :on-change="handleReplaceFileChange"
        >
          <el-button text type="primary">{{ t('replace') }}</el-button>
        </el-upload>

        <div class="plt-image-cropper__tools">
          <el-tooltip :content="t('zoomIn')" placement="top">
            <el-button
              class="plt-image-cropper__tool-button"
              text
              :aria-label="t('zoomInAria')"
              @click="zoomImage(ZOOM_STEP)"
            >
              <el-icon><ZoomIn /></el-icon>
            </el-button>
          </el-tooltip>
          <el-tooltip :content="t('zoomOut')" placement="top">
            <el-button
              class="plt-image-cropper__tool-button"
              text
              :aria-label="t('zoomOutAria')"
              @click="zoomImage(-ZOOM_STEP)"
            >
              <el-icon><ZoomOut /></el-icon>
            </el-button>
          </el-tooltip>
          <el-tooltip :content="t('rotate')" placement="top">
            <el-button
              class="plt-image-cropper__tool-button"
              text
              :aria-label="t('rotateAria')"
              @click="rotateImage"
            >
              <el-icon><RefreshRight /></el-icon>
            </el-button>
          </el-tooltip>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="plt-image-cropper__footer">
        <el-button @click="handleCancel">{{ t('cancel') }}</el-button>
        <el-button type="primary" :loading="cropping" @click="handleConfirm">
          {{ t('confirm') }}
        </el-button>
      </div>
    </template>
  </plt-dialog>

  <!-- 页面中的上传入口：确认裁剪后会在这里显示最终图片。 -->
  <el-upload
    ref="uploadRef"
    class="plt-image-cropper__uploader"
    :style="{ '--plt-image-cropper-size': `${safeSize}px` }"
    action="#"
    :show-file-list="false"
    :auto-upload="false"
    :accept="imgTypes.join(',')"
    :on-change="handleInitialFileChange"
  >
    <img
      v-if="previewUrl"
      class="plt-image-cropper__preview"
      :src="previewUrl"
      :alt="t('previewAlt')"
    />
    <div v-else class="plt-image-cropper__placeholder">
      <el-icon class="plt-image-cropper__upload-icon"><Plus /></el-icon>
      <span>{{ t('select') }}</span>
    </div>
  </el-upload>
</template>

<script lang="ts" setup>
import type { UploadFile, UploadInstance } from 'element-plus';
import type {
  PltImageCropperProps,
  PltImageCropperResult,
} from '../../types/plt-image-cropper/plt-image-cropper';

import { Plus, RefreshRight, ZoomIn, ZoomOut } from '@element-plus/icons-vue';
import Cropper from 'cropperjs';
import 'cropperjs/dist/cropper.css';
import { ElMessage } from 'element-plus';
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { translatePlatform } from '../../locale';

defineOptions({
  name: 'PltImageCropper',
});

/**
 * 对外属性：
 * - modelValue：当前图片地址，确认裁剪后组件会将其更新为 data URL；
 * - imgTypes：文件选择器和运行时校验共同使用的 MIME 类型白名单；
 * - aspectRatio：裁剪框宽高比，头像默认使用 1:1；
 * - size：页面上传预览区域的边长，单位为像素。
 */
const props = withDefaults(defineProps<PltImageCropperProps>(), {
  modelValue: '',
  imgTypes: () => ['image/jpeg', 'image/png'],
  aspectRatio: 1,
  size: 178,
});

const t = (key: string, params: Record<string, unknown> = {}) =>
  translatePlatform(
    key === 'cancel' || key === 'confirm' ? `common.${key}` : `imageCropper.${key}`,
    params
  );

/**
 * 事件类型写在 defineEmits 内部，而不引用外部重载接口。
 * 这样 Vue SFC 编译器可以在开发环境直接解析，避免外部 .d.ts 触发类型解析报错。
 */
const emits = defineEmits<{
  'update:modelValue': [value: string];
  crop: [result: PltImageCropperResult];
  error: [error: Error];
}>();

/** 每次点击放大/缩小按钮时调整 10%。 */
const ZOOM_STEP = 0.1;

/** 两个上传入口需要独立 ref，以便选择完成后分别清空文件列表。 */
const uploadRef = ref<UploadInstance>();
const replaceUploadRef = ref<UploadInstance>();
/** Cropper.js 直接绑定的原始 img 元素。 */
const cropImageRef = ref<HTMLImageElement>();
const showImageCropperDialog = ref(false);
const previewUrl = ref(props.modelValue);
const cropping = ref(false);

/**
 * 防御无效比例：0、负数、NaN 和 Infinity 都回退为 1:1。
 * 该值既用于初始化 Cropper，也用于运行时更新裁剪框。
 */
const safeAspectRatio = computed(() =>
  Number.isFinite(props.aspectRatio) && props.aspectRatio > 0 ? props.aspectRatio : 1
);

/** 防御无效尺寸：非有限数值或非正数回退为默认预览边长。 */
const safeSize = computed(() => {
  console.log(props.size);
  return Number.isFinite(props.size) && props.size > 0 ? props.size : 178;
});

/** 当前 Cropper 实例。弹窗每次打开创建、关闭销毁。 */
let cropper: Cropper | undefined;
/** 当前待裁剪的原始文件，用于确认时还原文件名和 MIME 类型。 */
let sourceFile: File | undefined;
/** 当前本地图片的临时地址，销毁或替换时必须 revoke，防止内存泄漏。 */
let sourceObjectUrl = '';

/** 父组件主动更新 modelValue 时，同步外部上传框中的预览。 */
watch(
  () => props.modelValue,
  value => {
    previewUrl.value = value;
  }
);

/** 调用方动态修改比例时，无需重新打开弹窗即可更新裁剪框。 */
watch(safeAspectRatio, ratio => {
  cropper?.setAspectRatio(ratio);
});

/**
 * 弹窗必须渲染完成后才能初始化 Cropper，否则图片容器尺寸为 0。
 * 关闭时统一销毁实例并释放临时 URL；取消操作不会修改已经确认的预览。
 */
watch(showImageCropperDialog, async visible => {
  if (visible) {
    await nextTick();
    initializeCropper();
    return;
  }
  destroyCropper();
  releaseSourceUrl();
  sourceFile = undefined;
});

/** 将错误同时展示给用户并交给父组件，调用方可按需记录日志。 */
const reportError = (message: string) => {
  const error = new Error(message);
  ElMessage.error(message);
  emits('error', error);
};

/**
 * 释放当前 object URL。
 * object URL 指向浏览器内存中的 File；只清空字符串而不 revoke 会持续占用内存。
 */
const releaseSourceUrl = () => {
  if (sourceObjectUrl) URL.revokeObjectURL(sourceObjectUrl);
  sourceObjectUrl = '';
};

/** 销毁实例会同时移除 Cropper.js 创建的 DOM、事件监听和内部状态。 */
const destroyCropper = () => {
  cropper?.destroy();
  cropper = undefined;
};

/**
 * 初始化参考图式裁剪器：
 * - viewMode 1：限制裁剪框不越出图片可见区域；
 * - dragMode move：在裁剪框外拖动时移动底图；
 * - autoCropArea 0.72：首次打开保留一部分图片背景，突出可操作裁剪框；
 * - movable/resizable：裁剪框可移动，也可拖边缘和四角调整大小；
 * - zoomOnWheel：保留常见的鼠标滚轮缩放交互。
 */
const initializeCropper = () => {
  const image = cropImageRef.value;
  if (!image || !sourceObjectUrl) return;

  destroyCropper();
  cropper = new Cropper(image, {
    aspectRatio: safeAspectRatio.value,
    viewMode: 1,
    dragMode: 'move',
    autoCropArea: 0.72,
    background: false,
    responsive: true,
    restore: false,
    guides: true,
    center: true,
    highlight: true,
    movable: true,
    rotatable: true,
    scalable: false,
    zoomable: true,
    zoomOnTouch: true,
    zoomOnWheel: true,
    wheelZoomRatio: ZOOM_STEP,
    cropBoxMovable: true,
    cropBoxResizable: true,
    toggleDragModeOnDblclick: false,
  });
};

/** 先预加载图片，确保文件确实可解码，避免用损坏文件替换当前裁剪内容。 */
const preloadImage = (url: string) =>
  new Promise<void>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve();
    image.onerror = () => reject(new Error(t('loadFailed')));
    image.src = url;
  });

/** MIME 白名单校验同时服务于首次上传和重新上传。 */
const validateFile = (file: File) => {
  if (props.imgTypes.includes(file.type)) return true;
  reportError(t('typeUnsupported', { types: props.imgTypes.join('、') }));
  return false;
};

/**
 * 加载或替换待裁剪图片。
 * 先创建并预加载新 URL，成功后再释放旧 URL，因此重新上传失败不会破坏当前图片。
 */
const setSourceFile = async (file: File, replace: boolean) => {
  if (!validateFile(file)) return;

  const nextObjectUrl = URL.createObjectURL(file);
  try {
    await preloadImage(nextObjectUrl);
  } catch (error) {
    URL.revokeObjectURL(nextObjectUrl);
    reportError(error instanceof Error ? error.message : t('loadFailed'));
    return;
  }

  const previousObjectUrl = sourceObjectUrl;
  sourceObjectUrl = nextObjectUrl;
  sourceFile = file;

  if (replace && cropper) {
    // Cropper.replace 会重置旋转、缩放和裁剪框，重新上传后从干净状态开始。
    cropper.replace(nextObjectUrl);
  } else {
    showImageCropperDialog.value = true;
  }

  if (previousObjectUrl) URL.revokeObjectURL(previousObjectUrl);
};

/** 首次上传：打开裁剪弹窗。清空列表后，相同文件也可以再次选择。 */
const handleInitialFileChange = async (uploadFile: UploadFile) => {
  const file = uploadFile.raw;
  uploadRef.value?.clearFiles();
  if (!file) return;
  await setSourceFile(file, false);
};

/** 弹窗内重新上传：保留弹窗，只替换 Cropper 中的图片。 */
const handleReplaceFileChange = async (uploadFile: UploadFile) => {
  const file = uploadFile.raw;
  replaceUploadRef.value?.clearFiles();
  if (!file) return;
  await setSourceFile(file, true);
};

/** 按固定步长缩放；Cropper.js 负责约束图片与裁剪区域的关系。 */
const zoomImage = (ratio: number) => {
  cropper?.zoom(ratio);
};

/** 每次顺时针旋转 90°，最终 getCroppedCanvas 会输出旋转后的实际画面。 */
const rotateImage = () => {
  cropper?.rotate(90);
};

/** 只对浏览器能够稳定编码的格式沿用原类型，其余格式统一输出 PNG。 */
const getOutputType = (file: File) =>
  ['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ? file.type : 'image/png';

/** 在原文件名后添加 cropped，避免父组件上传时与原文件名称混淆。 */
const getOutputFileName = (file: File, outputType: string) => {
  const baseName = file.name.replace(/\.[^.]+$/, '') || 'image';
  const extension = outputType === 'image/jpeg' ? 'jpg' : outputType.split('/')[1] || 'png';
  return `${baseName}-cropped.${extension}`;
};

/**
 * HTMLCanvasElement.toBlob 是回调 API，这里包装成 Promise 以便确认流程顺序清晰。
 * quality 仅对 JPEG/WebP 生效，PNG 会自动忽略该参数。
 */
const canvasToBlob = (canvas: HTMLCanvasElement, type: string) =>
  new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error(t('cropFailed')))), type, 0.92);
  });

/**
 * 根据当前可移动/可缩放裁剪框生成最终结果。
 * getCroppedCanvas 已包含用户执行的缩放、移动和旋转，所以预览与输出保持一致。
 */
const createCropResult = async (): Promise<PltImageCropperResult> => {
  const file = sourceFile;
  const currentCropper = cropper;
  if (!file || !currentCropper) throw new Error(t('selectFirst'));

  const canvas = currentCropper.getCroppedCanvas({
    imageSmoothingEnabled: true,
    imageSmoothingQuality: 'high',
    fillColor: getOutputType(file) === 'image/jpeg' ? '#fff' : 'transparent',
  });
  if (!canvas) throw new Error(t('cropFailed'));

  const outputType = getOutputType(file);
  const dataUrl = canvas.toDataURL(outputType, 0.92);
  const blob = await canvasToBlob(canvas, outputType);
  const outputFile = new File([blob], getOutputFileName(file, outputType), {
    type: outputType,
    lastModified: Date.now(),
  });

  return { dataUrl, blob, file: outputFile };
};

/**
 * 确认后同时更新 v-model 和发送完整结果：
 * dataUrl 用于即时预览，Blob/File 用于表单或文件服务上传。
 */
const handleConfirm = async () => {
  if (cropping.value) return;
  cropping.value = true;
  try {
    const result = await createCropResult();
    previewUrl.value = result.dataUrl;
    emits('update:modelValue', result.dataUrl);
    emits('crop', result);
    showImageCropperDialog.value = false;
  } catch (error) {
    reportError(error instanceof Error ? error.message : t('cropFailed'));
  } finally {
    cropping.value = false;
  }
};

/** 取消只关闭本次编辑，不覆盖上一次已经确认的图片。 */
const handleCancel = () => {
  showImageCropperDialog.value = false;
};

/** 组件被卸载时执行兜底清理，防止弹窗尚未关闭时遗留实例和 object URL。 */
onBeforeUnmount(() => {
  destroyCropper();
  releaseSourceUrl();
});
</script>

<style lang="scss" scoped>
.plt-image-cropper {
  &__dialog {
    display: flex;
    height: 100%;
    min-height: 0;
    flex-direction: column;
    padding: var(--plt-padding-l);
    box-sizing: border-box;
  }

  &__stage {
    flex: 1;
    min-height: 360px;
    overflow: hidden;
    background-color: #c5c5c5;
    background-image:
      linear-gradient(45deg, #ababab 25%, transparent 25%),
      linear-gradient(-45deg, #ababab 25%, transparent 25%),
      linear-gradient(45deg, transparent 75%, #ababab 75%),
      linear-gradient(-45deg, transparent 75%, #ababab 75%);
    background-position:
      0 0,
      0 10px,
      10px -10px,
      -10px 0;
    background-size: 20px 20px;
  }

  &__source {
    display: block;
    max-width: 100%;
  }

  &__toolbar {
    display: flex;
    min-height: 52px;
    align-items: center;
    justify-content: space-between;
    padding: 0 var(--plt-padding-s);
    border: 1px solid var(--plt-color-border);
    border-top: 0;
    background-color: var(--plt-color-bg-container);
    box-sizing: border-box;
  }

  &__tools {
    display: flex;
    align-items: center;
    gap: var(--plt-margin-xs);
  }

  &__tool-button {
    margin: 0;
    font-size: 20px;
  }

  &__footer {
    display: flex;
    justify-content: center;
    gap: var(--plt-margin-s);
  }

  &__uploader {
    display: inline-flex;

    :deep(.el-upload) {
      position: relative;
      width: var(--plt-image-cropper-size);
      height: var(--plt-image-cropper-size);
      overflow: hidden;
      border: 1px dashed var(--plt-color-border);
      border-radius: var(--plt-radius-s);
      cursor: pointer;
      transition: border-color 0.2s;
    }

    :deep(.el-upload:hover) {
      border-color: var(--plt-color-primary);
    }
  }

  &__preview {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  &__placeholder {
    display: flex;
    width: 100%;
    height: 100%;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--plt-margin-s);
    color: var(--plt-color-text-secondary);
    background-color: var(--plt-color-bg-container);
    transition:
      color 0.2s,
      background-color 0.2s;
  }

  &__uploader:hover &__placeholder {
    color: var(--plt-color-primary);
    background-color: var(--plt-color-hover);
  }

  &__upload-icon {
    font-size: 30px;
  }

  /**
   * Cropper.js 的 DOM 是运行时生成的，scoped 属性不会自动加到内部节点上，
   * 因此需要使用 :deep 覆盖默认样式，使裁剪框更接近参考图的青绿色视觉。
   */
  :deep(.cropper-container) {
    width: 100% !important;
    height: 100% !important;
  }

  :deep(.cropper-view-box) {
    outline-color: var(--plt-color-primary);
    outline-width: 2px;
  }

  :deep(.cropper-line),
  :deep(.cropper-point) {
    background-color: var(--plt-color-primary);
  }

  :deep(.cropper-point) {
    width: 8px;
    height: 8px;
    opacity: 1;
  }

  :deep(.cropper-dashed) {
    border-color: rgba(255, 255, 255, 0.5);
  }

  :deep(.cropper-modal) {
    background-color: #000;
    opacity: 0.42;
  }
}
</style>
