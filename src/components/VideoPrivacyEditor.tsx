import React, { useState, useRef, useEffect, useCallback } from 'react';
import { X, Shield } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { FilesetResolver, FaceDetector } from '@mediapipe/tasks-vision';
import {
  PrivacyModeTab,
  BlurIntensity,
  MaskShape,
  MaskPosition,
  applyBlurToVideoRegion,
  getSupportedVideoMimeType
} from '../utils/videoPrivacyUtils';
import { VideoPrivacyViewport } from './video/VideoPrivacyViewport';
import { VideoPrivacyControls } from './video/VideoPrivacyControls';

interface VideoPrivacyEditorProps {
  file: File;
  onSave: (processedFile: File) => void;
  onExtractPhoto: (photoFile: File) => void;
  onCancel: () => void;
}

export function VideoPrivacyEditor({ file, onSave, onExtractPhoto, onCancel }: VideoPrivacyEditorProps) {
  const { t } = useTranslation();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameRef = useRef<number | null>(null);

  const [videoUrl, setVideoUrl] = useState<string>('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);

  // Active Privacy Mode ('ai' | 'mask' | 'noblur' | 'photo')
  const [activeTab, setActiveTab] = useState<PrivacyModeTab>('ai');
  const [showBlurPreview, setShowBlurPreview] = useState(true);

  // AI Face Detection State
  const [detector, setDetector] = useState<FaceDetector | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(true);
  const [aiDetectedCount, setAiDetectedCount] = useState(0);
  const [aiError, setAiError] = useState<string | null>(null);

  // Cached face boxes for smooth 60fps rendering
  const activeFacesRef = useRef<{ x: number; y: number; w: number; h: number }[]>([]);
  const lastDetectTimeRef = useRef<number>(0);
  const isDetectingRef = useRef<boolean>(false);

  // Manual Mask State (percentages 0-1)
  const [maskPos, setMaskPos] = useState<MaskPosition>({ x: 0.35, y: 0.2, w: 0.3, h: 0.3 });
  const [maskShape, setMaskShape] = useState<MaskShape>('circle');
  const [blurIntensity, setBlurIntensity] = useState<BlurIntensity>('heavy');

  // Video Export / Processing State
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportStatusText, setExportStatusText] = useState('');
  const [processedVideoUrl, setProcessedVideoUrl] = useState<string | null>(null);
  const [processedFile, setProcessedFile] = useState<File | null>(null);

  // Audio Context Ref to avoid duplicate createMediaElementSource
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const audioDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const exportCancelledRef = useRef<boolean>(false);
  const activeRecorderRef = useRef<MediaRecorder | null>(null);

  // Load Video File URL
  useEffect(() => {
    const url = URL.createObjectURL(file);
    setVideoUrl(url);
    return () => {
      URL.revokeObjectURL(url);
      if (processedVideoUrl) URL.revokeObjectURL(processedVideoUrl);
    };
  }, [file]);

  // Initialize MediaPipe FaceDetector in IMAGE mode (reliable on all devices, no monotonic timestamp constraints)
  useEffect(() => {
    let isMounted = true;
    async function initDetector() {
      setIsAiLoading(true);
      try {
        const vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
        );
        if (!isMounted) return;

        let faceDetector: FaceDetector;
        try {
          faceDetector = await FaceDetector.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath:
                'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite',
              delegate: 'GPU'
            },
            runningMode: 'IMAGE'
          });
        } catch {
          // Fallback to CPU delegate if GPU is not available
          faceDetector = await FaceDetector.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath:
                'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite',
              delegate: 'CPU'
            },
            runningMode: 'IMAGE'
          });
        }

        if (isMounted) {
          setDetector(faceDetector);
          setIsAiLoading(false);
        }
      } catch (err: any) {
        console.warn('MediaPipe FaceDetector falhou ao inicializar:', err);
        if (isMounted) {
          setAiError('Modo automático offline. Use a Área de Desfoque tocando na tela.');
          setIsAiLoading(false);
          setActiveTab('mask');
        }
      }
    }

    initDetector();
    return () => {
      isMounted = false;
    };
  }, []);

  // Live Canvas Render Loop
  const renderFrame = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState < 2) {
      animFrameRef.current = requestAnimationFrame(renderFrame);
      return;
    }

    const vw = video.videoWidth || 640;
    const vh = video.videoHeight || 480;
    if (canvas.width !== vw || canvas.height !== vh) {
      canvas.width = vw;
      canvas.height = vh;
    }

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
      animFrameRef.current = requestAnimationFrame(renderFrame);
      return;
    }

    // 1. Draw base video frame
    ctx.drawImage(video, 0, 0, vw, vh);

    // 2. Perform AI Face Detection every ~80ms without stalling 60fps render
    const now = performance.now();
    if (
      showBlurPreview &&
      activeTab === 'ai' &&
      detector &&
      !isDetectingRef.current &&
      now - lastDetectTimeRef.current > 80
    ) {
      isDetectingRef.current = true;
      lastDetectTimeRef.current = now;
      try {
        const result = detector.detect(canvas);
        if (result && result.detections && result.detections.length > 0) {
          const newBoxes = result.detections.map((d) => {
            const b = d.boundingBox;
            if (!b) return { x: 0, y: 0, w: 0, h: 0 };
            // Expand box by 40% to cover full hair and chin
            const padX = b.width * 0.4;
            const padY = b.height * 0.4;
            return {
              x: Math.max(0, b.originX - padX),
              y: Math.max(0, b.originY - padY),
              w: Math.min(vw, b.width + padX * 2),
              h: Math.min(vh, b.height + padY * 2)
            };
          });
          activeFacesRef.current = newBoxes;
          setAiDetectedCount(newBoxes.length);
        } else {
          if (now - lastDetectTimeRef.current > 600) {
            activeFacesRef.current = [];
            setAiDetectedCount(0);
          }
        }
      } catch (err) {
        console.warn('Face detection error:', err);
      } finally {
        isDetectingRef.current = false;
      }
    }

    // 3. Render Blur Overlays
    if (showBlurPreview && activeTab !== 'noblur') {
      if (activeTab === 'ai') {
        if (activeFacesRef.current.length > 0) {
          for (const box of activeFacesRef.current) {
            applyBlurToVideoRegion(ctx, video, box.x, box.y, box.w, box.h, 'circle', blurIntensity);
          }
        } else {
          const defX = vw * 0.3;
          const defY = vh * 0.15;
          const defW = vw * 0.4;
          const defH = vh * 0.45;
          applyBlurToVideoRegion(ctx, video, defX, defY, defW, defH, 'circle', blurIntensity);
        }
      } else if (activeTab === 'mask') {
        const mx = maskPos.x * vw;
        const my = maskPos.y * vh;
        const mw = maskPos.w * vw;
        const mh = maskPos.h * vh;
        applyBlurToVideoRegion(ctx, video, mx, my, mw, mh, maskShape, blurIntensity);
      }
    }

    animFrameRef.current = requestAnimationFrame(renderFrame);
  }, [detector, activeTab, showBlurPreview, maskPos, maskShape, blurIntensity]);

  // Start live canvas rendering
  useEffect(() => {
    animFrameRef.current = requestAnimationFrame(renderFrame);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [renderFrame]);

  // Toggle Video Play / Pause
  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (isPlaying) {
      video.pause();
      setIsPlaying(false);
    } else {
      video.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  };

  const handleToggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    setCurrentTime(videoRef.current.currentTime);
  };

  const handleLoadedMetadata = () => {
    if (!videoRef.current) return;
    setDuration(videoRef.current.duration || 0);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    if (!videoRef.current) return;
    videoRef.current.currentTime = time;
    setCurrentTime(time);
  };

  // Extract current frame as photo for ImageBlurEditor
  const handleExtractPhoto = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.toBlob(
      (blob) => {
        if (blob) {
          const photoFile = new File([blob], `frame_extraido_${Date.now()}.jpg`, {
            type: 'image/jpeg'
          });
          onExtractPhoto(photoFile);
        }
      },
      'image/jpeg',
      0.95
    );
  };

  // Record canvas to new video file with audio
  const handleExportBlurredVideo = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    exportCancelledRef.current = false;
    setIsExporting(true);
    setExportProgress(0);
    setExportStatusText('Processando desfoque do vídeo...');

    video.pause();
    setIsPlaying(false);
    video.currentTime = 0;
    await new Promise((res) => setTimeout(res, 250));

    if (exportCancelledRef.current) return;

    const mimeType = getSupportedVideoMimeType();
    const stream = canvas.captureStream(30);

    // Audio capture via WebAudio (safe single initialization)
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
        audioSourceRef.current = audioContextRef.current.createMediaElementSource(video);
        audioDestRef.current = audioContextRef.current.createMediaStreamDestination();
        audioSourceRef.current.connect(audioDestRef.current);
        audioSourceRef.current.connect(audioContextRef.current.destination);
      }
      if (audioDestRef.current) {
        const audioTrack = audioDestRef.current.stream.getAudioTracks()[0];
        if (audioTrack) stream.addTrack(audioTrack);
      }
    } catch (e) {
      console.warn('Áudio capturado em modo padrão:', e);
    }

    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 2500000
      });
    } catch {
      recorder = new MediaRecorder(stream);
    }
    activeRecorderRef.current = recorder;

    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    const finishedPromise = new Promise<Blob>((resolve) => {
      recorder.onstop = () => {
        resolve(new Blob(chunks, { type: mimeType.split(';')[0] || 'video/mp4' }));
      };
    });

    recorder.start(100);

    try {
      await video.play();
      setIsPlaying(true);
    } catch {
      video.muted = true;
      await video.play();
      setIsPlaying(true);
    }

    const totalDur = video.duration || 1;
    const checkInterval = setInterval(() => {
      if (!video) return;
      if (exportCancelledRef.current) {
        clearInterval(checkInterval);
        try {
          if (recorder.state !== 'inactive') recorder.stop();
        } catch {}
        return;
      }
      const pct = Math.min(99, Math.round((video.currentTime / totalDur) * 100));
      setExportProgress(pct);
      setExportStatusText(`Gravando vídeo com desfoque: ${pct}%`);

      if (video.ended || video.currentTime >= totalDur - 0.15) {
        clearInterval(checkInterval);
        try {
          if (recorder.state !== 'inactive') recorder.stop();
        } catch {}
        video.pause();
        setIsPlaying(false);
      }
    }, 150);

    const resultBlob = await finishedPromise;
    clearInterval(checkInterval);
    if (exportCancelledRef.current) return;

    const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
    const outputName = file.name.replace(/\.[^/.]+$/, '') + `_desfocado.${ext}`;
    const newFile = new File([resultBlob], outputName, { type: resultBlob.type });

    setProcessedFile(newFile);
    const newUrl = URL.createObjectURL(resultBlob);
    setProcessedVideoUrl(newUrl);
    setIsExporting(false);
    setExportProgress(100);
    setExportStatusText('Vídeo com desfoque pronto!');
  };

  const stopActiveExport = () => {
    exportCancelledRef.current = true;
    if (activeRecorderRef.current && activeRecorderRef.current.state !== 'inactive') {
      try {
        activeRecorderRef.current.stop();
      } catch {}
    }
    if (videoRef.current) {
      videoRef.current.pause();
    }
    setIsExporting(false);
  };

  const handleUseWithoutBlur = () => {
    stopActiveExport();
    onSave(file);
  };

  const handleCancel = () => {
    stopActiveExport();
    onCancel();
  };

  const handleSelectTab = (tab: PrivacyModeTab, previewBlur?: boolean) => {
    setActiveTab(tab);
    if (previewBlur !== undefined) {
      setShowBlurPreview(previewBlur);
    }
  };

  const handleUpdateMaskCenter = (normX: number, normY: number) => {
    setMaskPos((prev) => ({
      ...prev,
      x: Math.max(0, Math.min(1 - prev.w, normX - prev.w / 2)),
      y: Math.max(0, Math.min(1 - prev.h, normY - prev.h / 2))
    }));
  };

  return (
    <div className="fixed inset-0 z-[100] bg-slate-950 flex flex-col items-center justify-between animate-in fade-in zoom-in-95 duration-200">
      {/* Top Header */}
      <div className="w-full flex items-center justify-between p-3.5 bg-slate-900/90 border-b border-slate-800 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-blue-500/20 text-blue-400 rounded-lg">
            <Shield size={18} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
              Desfoque & Privacidade do Vídeo
              <span className="text-[10px] bg-blue-600/30 text-blue-300 border border-blue-500/40 px-1.5 py-0.5 rounded-full font-semibold">
                LGPD
              </span>
            </h2>
            <p className="text-[11px] text-slate-400">
              Desfoque ativo em tempo real na tela abaixo
            </p>
          </div>
        </div>
        <button
          onClick={handleCancel}
          className="p-2 text-slate-400 hover:text-white rounded-full hover:bg-slate-800 transition-colors"
          title={t('common.cancel', 'Cancelar')}
        >
          <X size={18} />
        </button>
      </div>

      <VideoPrivacyViewport
        videoRef={videoRef}
        canvasRef={canvasRef}
        videoUrl={videoUrl}
        processedVideoUrl={processedVideoUrl}
        activeTab={activeTab}
        showBlurPreview={showBlurPreview}
        onToggleShowBlurPreview={() => setShowBlurPreview((prev) => !prev)}
        isAiLoading={isAiLoading}
        aiDetectedCount={aiDetectedCount}
        maskPos={maskPos}
        maskShape={maskShape}
        onUpdateMaskCenter={handleUpdateMaskCenter}
        isPlaying={isPlaying}
        isMuted={isMuted}
        currentTime={currentTime}
        duration={duration}
        isExporting={isExporting}
        exportProgress={exportProgress}
        exportStatusText={exportStatusText}
        onTogglePlay={togglePlay}
        onToggleMute={handleToggleMute}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={() => setIsPlaying(false)}
        onSeek={handleSeek}
        onUseWithoutBlur={handleUseWithoutBlur}
      />

      <VideoPrivacyControls
        file={file}
        processedVideoUrl={processedVideoUrl}
        processedFile={processedFile}
        isExporting={isExporting}
        aiError={aiError}
        activeTab={activeTab}
        blurIntensity={blurIntensity}
        maskShape={maskShape}
        currentTime={currentTime}
        onSelectTab={handleSelectTab}
        onChangeBlurIntensity={setBlurIntensity}
        onChangeMaskShape={setMaskShape}
        onChangeMaskSize={(w, h) => setMaskPos((p) => ({ ...p, w, h }))}
        onExtractPhoto={handleExtractPhoto}
        onResetProcessed={() => {
          setProcessedVideoUrl(null);
          setProcessedFile(null);
        }}
        onUseWithoutBlur={handleUseWithoutBlur}
        onSaveProcessed={onSave}
        onExportBlurredVideo={handleExportBlurredVideo}
        onCancel={handleCancel}
      />
    </div>
  );
}
