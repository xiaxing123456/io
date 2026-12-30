import { FileEntryVo, FileFolderNodeVo } from '@admin-web/apis/file-management/index.type';

export interface FileDetailsProps {
  node: FileFolderNodeVo | FileEntryVo;
}
