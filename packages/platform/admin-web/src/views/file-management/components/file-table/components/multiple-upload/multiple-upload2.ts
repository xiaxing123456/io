// import type {
//   MultipleUploadEmits,
//   MultipleUploadProps,
// } from '@admin-web/views/file-management/components/file-table/components/multiple-upload/multiple-upload.type';
// import type { ChunkUploadTask } from '@admin-web/composables/use-chunk-upload/use-chunk-upload';

// import { useChunkUpload } from '@admin-web/composables/use-chunk-upload/use-chunk-upload';
// import { computed, ref } from 'vue';

// export const multipleUpload = ({
//   props,
//   emits,
// }: {
//   props: MultipleUploadProps;
//   emits: MultipleUploadEmits;
// }) => {
//   const fileInputRef = ref<HTMLInputElement>();
//   const uploadTarget = computed(() => ({ folderId: props.folder.id }));
//   const { tasks, startUpload, cancelUpload, retryUpload, clearFinishedTasks } = useChunkUpload({
//     target: uploadTarget,
//     onProgress: task => {
//       if (task.status === 'success') emits('callback');
//     },
//   });

//   const handleClose = () => {
//     emits('update:modelValue', false);
//   };

//   const openFilePicker = () => fileInputRef.value?.click();

//   const handleFileChange = (event: Event) => {
//     const input = event.target;
//     if (!(input instanceof HTMLInputElement) || !input.files) return;
//     const files = Array.from(input.files);
//     input.value = '';
//     files.forEach((file, index) => {
//       const fileItem: FileItem = {
//         name: file.name,
//         uid: Date.now() + index,
//         size: file.size,
//         raw: file,
//       };
//       void startUpload(fileItem);
//     });
//   };

//   const isActiveTask = (task: ChunkUploadTask) =>
//     ['hashing', 'uploading', 'completing', 'binding'].includes(task.status);

//   return {
//     fileInputRef,
//     tasks,
//     handleClose,
//     openFilePicker,
//     handleFileChange,
//     isActiveTask,
//     cancelUpload,
//     retryUpload,
//     clearFinishedTasks,
//   };
// };
