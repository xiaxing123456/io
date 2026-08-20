import { FileEntryVo } from '@admin-web/apis/file-management/index.type';
import type {
  FileInfo,
  MultipleUploadEmits,
  MultipleUploadProps,
} from '@admin-web/views/file-management/components/file-table/components/multiple-upload/multiple-upload.type';
import { formatFileSize, getFileName, getFileType } from '@io-platform/core-common';
import type { PltGridProps } from '@io-platform/core-ui/src';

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
  const pltGridRef = ref();
  const uploadFileMap = ref<Map<string, FileInfo>>(new Map());
  const uploadFileList = computed(() => Array.from(uploadFileMap.value.values()));
  const selectedList = ref<FileEntryVo[]>([]);
  const pltGridOption = ref<PltGridProps>({
    border: true,
    stripe: true,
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
      {
        field: 'uploadProgress',
        title: '文件上传进度',
      },
    ],
    data: [],
  });

  const tempFileList = ref<File[]>([]);
  let fileChangeTimer: any = null;

  /** 添加文件 */
  const addFiles = async (files: File[]) => {
    const validMetas: Map<string, FileInfo> = new Map();
    let hasDuplicateFile = false;
    files.forEach(file => {
      console.log('file', file, getFileName(file.name));
      console.log('file222', getFileName(file.name));
      const meta = {
        fileName: getFileName(file.name),
        fileType: getFileType(file.name),
        fileSize: formatFileSize(file.size),
        length: file.size,
      };
      if (uploadFileMap.value.has(file.name) || validMetas.has(meta.fileName)) {
        hasDuplicateFile = true;
        return;
      }
      validMetas.set(meta.fileName, meta);
    });

    // 文件已存在，请勿重复上传
    if (hasDuplicateFile) {
      ElMessage.warning('上传文件名重复');
    }

    if (validMetas.size > 0) {
      validMetas.forEach(meta => {
        uploadFileMap.value.set(`${meta.fileName}.${meta.fileType}`, meta);
      });
    }
  };

  /** 文件上传成功 */
  const handleFileChange = ({ raw }: { raw: File }) => {
    tempFileList.value.push(raw);
    if (fileChangeTimer) {
      clearTimeout(fileChangeTimer);
    }
    fileChangeTimer = setTimeout(() => {
      const files = [...tempFileList.value];
      tempFileList.value = [];
      addFiles(files);
    }, 200);
  };

  watch(
    () => uploadFileList.value,
    () => {
      console.log('uploadFileList.value', uploadFileList.value);
      pltGridOption.value.data = cloneDeep(uploadFileList.value);
    }
  );

  /** 关闭弹窗 */
  const handleClose = () => {
    emits('update:modelValue', false);
  };

  const actionButtonList = computed(() => [
    {
      label: '上传文件',
      buttonType: PltActionButtonEnum.Button,
      type: 'default',
      icon: 'icon-plt-icon-upload',
      iconColor: '#29ce74',
    },
    {
      label: '删除',
      buttonType: PltActionButtonEnum.Button,
      type: 'default',
      icon: 'icon-plt-delete',
      iconColor: '#fc0606',
    },
  ]);

  return { pltGridRef, pltGridOption, handleClose, handleFileChange, actionButtonList };
};
