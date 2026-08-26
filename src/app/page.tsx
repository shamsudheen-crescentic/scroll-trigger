'use client';

import { useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import { VideoFrameExtractor } from './utils/videoFrameExtractor';

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState(0);

  useEffect(() => {
    class Application {
      canvas: HTMLCanvasElement;
      ctx: CanvasRenderingContext2D;
      images: HTMLImageElement[] = [];
      loadedImages = 0;
      totalImages = 64; // Using all 64 pre-generated frames
      currentFrameIndex = 0;
      lenis: Lenis | null = null;

      constructor(canvas: HTMLCanvasElement) {
        this.canvas = canvas;
        this.ctx = this.canvas.getContext('2d')!;
        this.setupCanvas();
        this.setupLenis();
        this.loadVideoFrames();
      }

      setupCanvas() {
        // Set canvas size to match viewport
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        this.canvas.style.backgroundColor = 'transparent';
        this.canvas.style.position = 'fixed';
        this.canvas.style.top = '0';
        this.canvas.style.left = '0';
        this.canvas.style.width = '100vw';
        this.canvas.style.height = '100vh';
        
        // Handle window resize
        const handleResize = () => {
          this.canvas.width = window.innerWidth;
          this.canvas.height = window.innerHeight;
          if (this.images.length > 0) {
            this.render();
          }
        };
        
        window.addEventListener('resize', handleResize);
      }

      setupLenis() {
        this.lenis = new Lenis({
          duration: 1.2,
          easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          touchMultiplier: 2,
          infinite: false,
        });

        // Handle scroll events with Lenis
        this.lenis.on('scroll', ({ scroll, limit }: { scroll: number; limit: number }) => {
          // Calculate frame index based on scroll progress
          const scrollFraction = scroll / limit;
          const frameCount = this.totalImages;
          const frameIndex = Math.min(
            frameCount - 1,
            Math.floor(scrollFraction * frameCount)
          );
          
          this.currentFrameIndex = frameIndex;
          this.render();

          // Handle heading animation
          this.handleDifferentUIComponents.handleHeadingAnimationBasedonScroll();
        });

        // Start the animation loop
        const raf = (time: number) => {
          this.lenis?.raf(time);
          requestAnimationFrame(raf);
        };
        requestAnimationFrame(raf);
      }

      async loadVideoFrames() {
        try {
          // Load pre-generated frames from public/frames directory
          for (let i = 1; i <= this.totalImages; i++) {
            const frameNumber = i.toString().padStart(3, '0');
            const img = new Image();
            img.onload = () => {
              this.loadedImages++;
              setLoadingProgress(Math.round((this.loadedImages / this.totalImages) * 100));
              
              if (this.loadedImages === this.totalImages) {
                setIsLoading(false);
                this.render();
              }
            };
            img.onerror = () => {
              console.warn(`Failed to load frame ${frameNumber}, using fallback`);
              // Fallback to video extraction if frames not found
              this.fallbackToVideoExtraction();
            };
            img.src = `/frames/frame_${frameNumber}.jpg`;
            this.images.push(img);
          }
        } catch (error) {
          console.error('Error loading video frames:', error);
          this.fallbackToVideoExtraction();
        }
      }

      async fallbackToVideoExtraction() {
        console.log('Falling back to real-time video extraction...');
        try {
          const extractor = new VideoFrameExtractor('/VID_20250910_211031_724_bsl.webm', this.totalImages);
          const frames = await extractor.extractFrames();
          
          // Clear existing images and reload
          this.images = [];
          this.loadedImages = 0;
          
          for (let i = 0; i < frames.length; i++) {
            const img = new Image();
            img.onload = () => {
              this.loadedImages++;
              setLoadingProgress(Math.round((this.loadedImages / this.totalImages) * 100));
              
              if (this.loadedImages === this.totalImages) {
                setIsLoading(false);
                this.render();
              }
            };
            img.src = frames[i];
            this.images.push(img);
          }
        } catch (error) {
          console.error('Error in fallback video extraction:', error);
          setIsLoading(false);
        }
      }

      handleDifferentUIComponents = {
        handleHeadingAnimationBasedonScroll: () => {
          const heading = headingRef.current;
          if (!heading) return;
          
          const scrollTop = window.scrollY;
          const viewportHeight = window.innerHeight;
          
          // Calculate opacity based on scroll position
          const opacity = Math.max(0, 1 - (scrollTop / (2 * viewportHeight)));
          
          // Apply the calculated opacity
          heading.style.opacity = opacity.toString();
        }
      }


      render() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        const img = this.images[this.currentFrameIndex];
        if (!img) return;

        const canvasRatio = this.canvas.width / this.canvas.height;
        const imgRatio = img.width / img.height;

        let drawWidth, drawHeight, offsetX = 0, offsetY = 0;

        // Use object-fit: cover behavior - fill the canvas completely
        if (canvasRatio > imgRatio) {
          // Canvas is wider than the image - fit to height and crop width
          drawHeight = this.canvas.height;
          drawWidth = drawHeight * imgRatio;
          offsetX = (this.canvas.width - drawWidth) / 2;
        } else {
          // Canvas is taller than the image - fit to width and crop height
          drawWidth = this.canvas.width;
          drawHeight = drawWidth / imgRatio;
          offsetY = (this.canvas.height - drawHeight) / 2;
        }

        // Ensure the image covers the entire canvas (object-fit: cover)
        if (drawWidth < this.canvas.width) {
          const scale = this.canvas.width / drawWidth;
          drawWidth = this.canvas.width;
          drawHeight *= scale;
          offsetY = (this.canvas.height - drawHeight) / 2;
          offsetX = 0;
        }
        if (drawHeight < this.canvas.height) {
          const scale = this.canvas.height / drawHeight;
          drawHeight = this.canvas.height;
          drawWidth *= scale;
          offsetX = (this.canvas.width - drawWidth) / 2;
          offsetY = 0;
        }

        this.ctx.save();
        this.ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
        this.ctx.restore();
      }
    }

    if (canvasRef.current) {
      (window as Window & { app?: Application }).app = new Application(canvasRef.current);
    }

    return () => {
      // Cleanup
      if ((window as Window & { app?: Application }).app) {
        const app = (window as Window & { app?: Application }).app;
        if (app && app.lenis) {
          app.lenis.destroy();
        }
      }
    };
  }, []);

  return (
    <div className="min-h-screen bg-black text-white font-sans">
      <h1 
        ref={headingRef}
        className="fixed top-1/2  font-bold text-black left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-6xl md:text-8xl  tracking-tight z-10"
      >
        
      </h1>
      
      <canvas 
        ref={canvasRef}
        className="fixed inset-0 w-full h-full"
        style={{ 
          height: '100vh', 
          width: '100vw',
          top: 0,
          left: 0,
          zIndex: 1
        }}
      />

      {/* Loading Screen */}
      {isLoading && (
        <div className="fixed inset-0 bg-black flex items-center justify-center z-50">
          <div className="text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-white mx-auto mb-4"></div>
            <p className="text-xl mb-2">Extracting Video Frames</p>
            <p className="text-sm text-gray-400">{loadingProgress}% Complete</p>
          </div>
        </div>
      )}
      
      <div className="h-[400vh]">
        {/* This creates the scrollable height for the effect */}
      </div>
    </div>
  );
}