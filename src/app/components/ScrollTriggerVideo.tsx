'use client';

import { useRef, useEffect, useState } from 'react';
import { useScroll, useTransform, motion, useInView } from 'framer-motion';

interface ScrollTriggerVideoProps {
  videoSrc: string;
  className?: string;
  height?: string;
  triggerPoints?: number[];
  videoSegments?: { start: number; end: number }[];
}

export default function ScrollTriggerVideo({ 
  videoSrc, 
  className = '', 
  height = '100vh',
  triggerPoints = [0, 0.25, 0.5, 0.75, 1],
  videoSegments = [
    { start: 0, end: 2 },
    { start: 2, end: 4 },
    { start: 4, end: 6 },
    { start: 6, end: 8 },
    { start: 8, end: 10 }
  ]
}: ScrollTriggerVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [currentSegment, setCurrentSegment] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  // Get scroll progress
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start']
  });

  // Transform scroll progress to segment index
  const segmentIndex = useTransform(scrollYProgress, [0, 1], [0, triggerPoints.length - 1]);

  // Handle video segment changes
  useEffect(() => {
    const unsubscribe = segmentIndex.on('change', (latest) => {
      const newSegment = Math.round(latest);
      if (newSegment !== currentSegment && newSegment >= 0 && newSegment < videoSegments.length) {
        setCurrentSegment(newSegment);
        playVideoSegment(newSegment);
      }
    });

    return unsubscribe;
  }, [currentSegment, videoSegments]);

  const playVideoSegment = (segmentIndex: number) => {
    const video = videoRef.current;
    if (!video || !videoSegments[segmentIndex]) return;

    const segment = videoSegments[segmentIndex];
    video.currentTime = segment.start;
    video.play().then(() => {
      setIsPlaying(true);
    }).catch(() => {
      setIsPlaying(false);
    });

    // Pause at the end of the segment
    const handleTimeUpdate = () => {
      if (video.currentTime >= segment.end) {
        video.pause();
        setIsPlaying(false);
        video.removeEventListener('timeupdate', handleTimeUpdate);
      }
    };

    video.addEventListener('timeupdate', handleTimeUpdate);
  };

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
        loop={false}
      >
        <source src={videoSrc} type="video/webm" />
      </video>

      {/* Overlay for better text readability */}
      <div className="absolute inset-0 bg-black/30" />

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
            Scroll to Trigger
          </h1>
          <p className="text-xl md:text-2xl max-w-2xl mx-auto font-light opacity-90">
            Each scroll section triggers a different video segment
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

      {/* Segment Indicator */}
      <motion.div
        className="absolute top-4 right-4 text-white/70 text-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <span>Segment {currentSegment + 1} / {videoSegments.length}</span>
      </motion.div>

      {/* Play Status */}
      <motion.div
        className="absolute top-4 left-4 text-white/70 text-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <span>{isPlaying ? '▶️ Playing' : '⏸️ Paused'}</span>
      </motion.div>
    </div>
  );
}
