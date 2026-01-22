
export interface UploadedImage {
  id: string;
  dataUrl: string;
  file: File;
  name: string;
}

export enum GenerationStatus {
  IDLE = 'IDLE',
  PROCESSING = 'PROCESSING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR'
}
