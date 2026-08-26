'use client';

import { useRef, useEffect, useState } from 'react';
import { useScroll, useTransform, motion } from 'framer-motion';

interface VideoScrollEffectProps {
  videoSrc: string;
  className?: string;
  height?: string;
}

export default function VideoScrollEffect({ 
  videoSrc, 
  className = '', 
  height = '100vh' 
}: VideoScrollEffectProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [videoDuration, setVideoDuration] = useState(0);
  const [isVideoLoaded, setIsVideoLoaded] = useState(false);

  // Get scroll progress
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start']
  });

  // Transform scroll progress to video time
  const videoTime = useTransform(scrollYProgress, [0, 1], [0, videoDuration]);

  // Handle video load
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleLoadedMetadata = () => {
      setVideoDuration(video.duration);
      setIsVideoLoaded(true);
    };

    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    return () => video.removeEventListener('loadedmetadata', handleLoadedMetadata);
  }, []);

  // Update video time based on scroll
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !isVideoLoaded) return;

    const unsubscribe = videoTime.on('change', (latest) => {
      video.currentTime = latest;
    });

    return unsubscribe;
  }, [videoTime, isVideoLoaded]);

  return (
    <div 
      ref={containerRef} 
      className={`relative ${className}`}
      style={{ height }}
    >
      {/* Video Element */}
      <video
        ref={videoRef}
        className="w-full h-full object-cover sticky top-0"
        muted
        playsInline
        preload="metadata"
      >
        <source src={videoSrc} type="video/mp4" />
        Your browser does not support the video tag.
      </video>

      {/* Overlay for better text readability */}
      <div className="absolute inset-0 bg-black/20" />

      {/* Content Overlay */}
      <div className="absolute inset-0 flex items-center justify-center">
        <motion.div
          className="text-center text-white px-4"
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          viewport={{ once: true }}
        >
          <h2 className="text-4xl md:text-6xl font-bold mb-4">
            Apple-Style Scroll Effect
          </h2>
          <p className="text-xl md:text-2xl max-w-2xl mx-auto">
            Scroll to see the video play frame by frame, creating a smooth cinematic experience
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
    </div>
  );
}
