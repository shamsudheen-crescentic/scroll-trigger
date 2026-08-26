'use client';

import { useRef, useEffect, useState, useCallback } from 'react';
import { useScroll, useTransform, motion, useMotionValue } from 'framer-motion';

interface AdvancedVideoScrollEffectProps {
  videoSrc: string;
  className?: string;
  height?: string;
  frameRate?: number;
}

export default function AdvancedVideoScrollEffect({ 
  videoSrc, 
  className = '', 
  height = '100vh',
  frameRate = 30
}: AdvancedVideoScrollEffectProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [videoDuration, setVideoDuration] = useState(0);
  const [isVideoLoaded, setIsVideoLoaded] = useState(false);
  const [frames, setFrames] = useState<ImageData[]>([]);
  const [isExtractingFrames, setIsExtractingFrames] = useState(false);

  // Get scroll progress
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start']
  });

  // Transform scroll progress to frame index
  const frameIndex = useTransform(scrollYProgress, [0, 1], [0, frames.length - 1]);

  // Handle video load and frame extraction
  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const handleLoadedMetadata = async () => {
      setVideoDuration(video.duration);
      setIsVideoLoaded(true);
      
      // Extract frames
      await extractFrames(video, canvas);
    };

    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    return () => video.removeEventListener('loadedmetadata', handleLoadedMetadata);
  }, []);

  // Extract frames from video
  const extractFrames = useCallback(async (video: HTMLVideoElement, canvas: HTMLCanvasElement) => {
    setIsExtractingFrames(true);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const totalFrames = Math.floor(video.duration * frameRate);
    const extractedFrames: ImageData[] = [];

    // Set canvas size to match video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    for (let i = 0; i < totalFrames; i++) {
      const time = (i / totalFrames) * video.duration;
      video.currentTime = time;
      
      // Wait for seek to complete
      await new Promise(resolve => {
        const handleSeeked = () => {
          video.removeEventListener('seeked', handleSeeked);
          resolve(void 0);
        };
        video.addEventListener('seeked', handleSeeked);
      });

      // Draw frame to canvas
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      // Extract image data
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      extractedFrames.push(imageData);
    }

    setFrames(extractedFrames);
    setIsExtractingFrames(false);
  }, [frameRate]);

  // Update displayed frame based on scroll
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || frames.length === 0) return;

    const unsubscribe = frameIndex.on('change', (latest) => {
      const index = Math.floor(latest);
      if (index >= 0 && index < frames.length) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.putImageData(frames[index], 0, 0);
        }
      }
    });

    return unsubscribe;
  }, [frameIndex, frames]);

  return (
    <div 
      ref={containerRef} 
      className={`relative ${className}`}
      style={{ height }}
    >
      {/* Hidden video for frame extraction */}
      <video
        ref={videoRef}
        className="hidden"
        muted
        playsInline
        preload="metadata"
      >
        <source src={videoSrc} type="video/webm" />
      </video>

      {/* Canvas for frame display */}
      <canvas
        ref={canvasRef}
        className="w-full h-full object-cover sticky top-0"
        style={{ display: frames.length > 0 ? 'block' : 'none' }}
      />

      {/* Fallback video if frames not ready */}
      {frames.length === 0 && (
        <video
          className="w-full h-full object-cover sticky top-0"
          muted
          playsInline
          preload="metadata"
          autoPlay
          loop
        >
          <source src={videoSrc} type="video/webm" />
        </video>
      )}

      {/* Overlay for better text readability - removed for clearer video */}

      {/* Loading indicator */}
      {isExtractingFrames && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50">
          <div className="text-white text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
            <p>Extracting frames for smooth scroll effect...</p>
          </div>
        </div>
      )}

      {/* Content Overlay */}
      <div className="absolute inset-0 flex items-center justify-center">
        <motion.div
          className="text-center text-white px-4"
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          viewport={{ once: true }}
        >
          <h1 className="text-5xl md:text-7xl font-thin mb-6 tracking-tight">
            {isExtractingFrames ? 'Preparing...' : 'Scroll to Explore'}
          </h1>
          <p className="text-xl md:text-2xl max-w-2xl mx-auto font-light opacity-90">
            {isExtractingFrames 
              ? 'Creating seamless scroll experience...' 
              : 'Discover the future through motion'
            }
          </p>
        </motion.div>
      </div>

      {/* Progress Indicator */}
      <motion.div
        className="absolute bottom-4 left-1/2 transform -translate-x-1/2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1 }}
      >
        <div className="w-32 h-1 bg-white/30 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-white rounded-full"
            style={{ 
              scaleX: scrollYProgress,
              transformOrigin: "left"
            }}
          />
        </div>
      </motion.div>

      {/* Frame counter */}
      {frames.length > 0 && (
        <motion.div
          className="absolute top-4 right-4 text-white/70 text-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <motion.span>
            {Math.floor(frameIndex.get())} / {frames.length - 1}
          </motion.span>
        </motion.div>
      )}
    </div>
  );
}
