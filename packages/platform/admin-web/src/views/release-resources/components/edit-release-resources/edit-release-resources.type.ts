import type { UpdateResourceDraftDto } from '@admin-web/apis/release-resources/index.type';
import { DialogTypeEnum } from '@admin-web/enums/global.enum';

export interface EditReleaseResourcesProps {
  resourceId: number;
  versionId: number;
  type: DialogTypeEnum;
  data: UpdateResourceDraftDto;
}
