import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX } from 'lucide-react';
import { motion } from 'framer-motion';

export default function ModernAudioPlayer({ src, title, autoPlay = false }) {
  const [isPlaying, setIsPlaying] = useState(autoPlay);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef(null);

  useEffect(() => {
    if (audioRef.current && autoPlay) {
      audioRef.current.play().catch(e => console.log('Autoplay prevented:', e));
    }
  }, [src, autoPlay]);

  const togglePlay = () => {
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleTimeUpdate = () => {
    const current = audioRef.current.currentTime;
    const total = audioRef.current.duration;
    if (!isNaN(total)) {
      setProgress((current / total) * 100);
      setDuration(total);
    }
  };

  const handleProgessClick = (e) => {
    const bg = e.currentTarget;
    const rect = bg.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const width = rect.width;
    const percentage = clickX / width;
    audioRef.current.currentTime = percentage * duration;
    setProgress(percentage * 100);
  };

  const formatTime = (time) => {
    if (isNaN(time)) return '0:00';
    const min = Math.floor(time / 60);
    const sec = Math.floor(time % 60);
    return `${min}:${sec < 10 ? '0' : ''}${sec}`;
  };

  return (
    <div className="w-full bg-black/40 border border-white/10 rounded-2xl p-4 flex items-center gap-4 shadow-xl backdrop-blur-md">
      <audio 
        ref={audioRef} 
        src={src} 
        autoPlay={autoPlay} 
        onTimeUpdate={handleTimeUpdate}
        onEnded={() => setIsPlaying(false)}
        onLoadedMetadata={handleTimeUpdate}
        muted={isMuted}
      />
      
      {/* Play/Pause Button */}
      <button 
        onClick={togglePlay}
        className="w-12 h-12 flex items-center justify-center bg-gradient-to-br from-primary to-accent rounded-full text-white shadow-lg shadow-primary/30 transform hover:scale-105 transition-all"
      >
        {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current translate-x-0.5" />}
      </button>

      {/* Progress Bar & Details */}
      <div className="flex-1 flex flex-col gap-1.5">
        <div className="flex justify-between items-center text-xs font-bold text-white/50 tracking-wider">
          <span className="truncate max-w-[150px]">{title || 'Playing Audio'}</span>
          <span>{formatTime(audioRef.current?.currentTime || 0)} / {formatTime(duration)}</span>
        </div>
        
        <div 
          className="w-full h-2.5 bg-white/5 rounded-full overflow-hidden cursor-pointer relative"
          onClick={handleProgessClick}
        >
          <motion.div 
            className="absolute top-0 left-0 h-full bg-gradient-to-r from-primary to-accent rounded-full"
            style={{ width: `${progress}%` }}
            transition={{ type: 'tween', duration: 0.1 }}
          />
        </div>
      </div>

      {/* Mute Button */}
      <button 
        onClick={() => setIsMuted(!isMuted)}
        className="text-white/40 hover:text-white/80 transition-colors p-2"
      >
        {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
      </button>
    </div>
  );
}
