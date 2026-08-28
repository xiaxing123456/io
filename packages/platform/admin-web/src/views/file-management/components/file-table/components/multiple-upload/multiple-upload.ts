import type { ChunkUploadResult } from '@admin-web/stores/modules/upload-task/index.type';
import type {
  FileInfo,
  MultipleUploadEmits,
  MultipleUploadProps,
} from '@admin-web/views/file-management/components/file-table/components/multiple-upload/multiple-upload.type';
import type { PltGridProps } from '@io-platform/core-ui/src';
import type { UploadFile } from 'element-plus';

import { addFileEntry } from '@admin-web/apis/file-management';
import { uploadTaskStore } from '@admin-web/stores/modules/upload-task';
import { formatFileSize, generateUUID, getFileName, getFileType } from '@io-platform/core-common';
import { PltActionButtonEnum } from '@io-platform/core-ui/src';
import { ElMessage } from 'element-plus';
import { cloneDeep } from 'lodash';
import { computed, ref, watch } from 'vue';

export const multipleUpload = ({
  props,
  emits,
}: {
  props: MultipleUploadProps;
  emits: MultipleUploadEmits;
}) => {
  const uploadTask = uploadTaskStore();

  const uploadRef = ref();
  const pltGridRef = ref();
  const uploadFileMap = ref<Map<string, FileInfo>>(new Map());
  const uploadFileList = computed(() => Array.from(uploadFileMap.value.values()));
  const pltGridOption = ref<PltGridProps<FileInfo>>({
    columns: [
      {
        field: 'fileName',
        title: '文件名称',
      },
      {
        field: 'fileType',
        title: '文件类型',
      },
      {
        field: 'fileSize',
        title: '文件大小',
      },
    ],
    data: [],
  });

  const tempFileList = ref<File[]>([]);
  let fileChangeTimer: ReturnType<typeof setTimeout> | undefined;

  /** 添加文件 */
  const addFiles = (files: File[]) => {
    const validMetas: Map<string, FileInfo> = new Map();
    let hasDuplicateFile = false;
    files.forEach(file => {
      const meta = {
        id: generateUUID(),
        fileName: getFileName(file.name),
        fileType: getFileType(file.name),
        fileSize: formatFileSize(file.size),
        length: file.size,
        file,
      };
      if (uploadFileMap.value.has(file.name) || validMetas.has(meta.fileName)) {
        hasDuplicateFile = true;
        return;
      }
      validMetas.set(meta.fileName, meta);
    });

    // 文件已存在，请勿重复上传
    if (hasDuplicateFile) {
      ElMessage.error('上传文件名重复');
    }

    if (validMetas.size > 0) {
      validMetas.forEach(meta => {
        uploadFileMap.value.set(`${meta.fileName}.${meta.fileType}`, meta);
      });
    }
  };

  /** 文件上传成功 */
  const handleFileChange = ({ raw }: UploadFile) => {
    if (!raw) return;
    tempFileList.value.push(raw);
    if (fileChangeTimer) clearTimeout(fileChangeTimer);
    fileChangeTimer = setTimeout(() => {
      const files = [...tempFileList.value];
      tempFileList.value = [];
      addFiles(files);
      fileChangeTimer = undefined;
    }, 200);
  };

  watch(
    () => uploadFileList.value,
    () => {
      pltGridOption.value.data = cloneDeep(uploadFileList.value);
    }
  );

  /** 触发上传 */
  const triggerUpload = () => {
    uploadRef.value?.$el.querySelector('input[type="file"]')?.click();
  };

  const actionButtonList = computed(() => [
    {
      label: '上传文件',
      buttonType: PltActionButtonEnum.Button,
      type: 'default',
      icon: 'icon-plt-icon-upload',
      iconColor: '#29ce74',
      operator: triggerUpload,
    },
    {
      label: '删除',
      buttonType: PltActionButtonEnum.Button,
      type: 'default',
      icon: 'icon-plt-delete',
      iconColor: '#fc0606',
    },
  ]);

  /** 关闭弹窗 */
  const handleClose = () => {
    emits('update:modelValue', false);
  };

  const addDocFileEntry = async (res: ChunkUploadResult) => {
    try {
      const params = {
        folderId: props.folder.id,
        fileResourceId: res.resourceId,
        fileName: getFileName(res.originalName),
        fileType: getFileType(res.originalName),
      };
      logger.log(params);
      await addFileEntry(params);
    } catch (e) {
      logger.log(e);
    }
  };

  /** 确定 */
  const handleSave = () => {
    const files = uploadFileList.value.map(fileInfo => fileInfo.file);
    files.forEach(file => {
      uploadTask
        .startUpload(
          {
            name: file.name,
            uid: 0,
            size: file.size,
            raw: file,
          },
          addDocFileEntry
        )
        .catch(error => logger.error(error));
    });
    handleClose();
  };

  return {
    uploadRef,
    pltGridRef,
    pltGridOption,
    handleClose,
    handleSave,
    handleFileChange,
    actionButtonList,
  };
};
