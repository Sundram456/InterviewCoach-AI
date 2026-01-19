declare module "@mediapipe/camera_utils" {
  export type CameraOptions = {
    onFrame: () => void | Promise<void>;
    width?: number;
    height?: number;
  };

  export class Camera {
    constructor(video: HTMLVideoElement, options: CameraOptions);
    start(): Promise<void>;
    stop(): void;
  }
}
