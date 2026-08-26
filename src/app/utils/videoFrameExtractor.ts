export class VideoFrameExtractor {
  private video: HTMLVideoElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private totalFrames: number;
  private frameRate: number;

  constructor(videoSrc: string, totalFrames: number = 64, frameRate: number = 30) {
    this.video = document.createElement('video');
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d')!;
    this.totalFrames = totalFrames;
    this.frameRate = frameRate;

    this.video.src = videoSrc;
    this.video.muted = true;
    this.video.playsInline = true;
    this.video.preload = 'metadata';
  }

  async extractFrames(): Promise<string[]> {
    return new Promise((resolve, reject) => {
      this.video.addEventListener('loadedmetadata', async () => {
        try {
          const frames: string[] = [];
          const duration = this.video.duration;
          const frameInterval = duration / this.totalFrames;

          // Set canvas size to match video
          this.canvas.width = this.video.videoWidth;
          this.canvas.height = this.video.videoHeight;

          for (let i = 0; i < this.totalFrames; i++) {
            const time = i * frameInterval;
            this.video.currentTime = time;

            // Wait for seek to complete
            await new Promise<void>((seekResolve) => {
              const handleSeeked = () => {
                this.video.removeEventListener('seeked', handleSeeked);
                seekResolve();
              };
              this.video.addEventListener('seeked', handleSeeked);
            });

            // Draw frame to canvas
            this.ctx.drawImage(this.video, 0, 0, this.canvas.width, this.canvas.height);
            
            // Convert to data URL
            const dataURL = this.canvas.toDataURL('image/png');
            frames.push(dataURL);
          }

          resolve(frames);
        } catch (error) {
          reject(error);
        }
      });

      this.video.addEventListener('error', reject);
    });
  }

  async extractFrameAtTime(time: number): Promise<string> {
    return new Promise((resolve, reject) => {
      this.video.addEventListener('loadedmetadata', async () => {
        try {
          this.video.currentTime = time;
          
          await new Promise<void>((seekResolve) => {
            const handleSeeked = () => {
              this.video.removeEventListener('seeked', handleSeeked);
              seekResolve();
            };
            this.video.addEventListener('seeked', handleSeeked);
          });

          this.canvas.width = this.video.videoWidth;
          this.canvas.height = this.video.videoHeight;
          this.ctx.drawImage(this.video, 0, 0, this.canvas.width, this.canvas.height);
          
          const dataURL = this.canvas.toDataURL('image/png');
          resolve(dataURL);
        } catch (error) {
          reject(error);
        }
      });

      this.video.addEventListener('error', reject);
    });
  }
}
