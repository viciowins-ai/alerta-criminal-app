import React from 'react';
import {
  Check,
  Shield,
  Sparkles,
  Play,
  Pause,
  Loader2,
  Eye,
  Volume2,
  VolumeX,
  CheckCircle2
} from 'lucide-react';
import {
  PrivacyModeTab,
  MaskShape,
  MaskPosition,
  formatVideoTime
} from '../../utils/videoPrivacyUtils';

interface VideoPrivacyViewportProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  videoUrl: string;
  processedVideoUrl: string | null;
  activeTab: PrivacyModeTab;
  showBlurPreview: boolean;
  onToggleShowBlurPreview: () => void;
  isAiLoading: boolean;
  aiDetectedCount: number;
  maskPos: MaskPosition;
  maskShape: MaskShape;
  onUpdateMaskCenter: (normX: number, normY: number) => void;
  isPlaying: boolean;
  isMuted: boolean;
  currentTime: number;
  duration: number;
  isExporting: boolean;
  exportProgress: number;
  exportStatusText: string;
  onTogglePlay: () => void;
  onToggleMute: () => void;
  onTimeUpdate: () => void;
  onLoadedMetadata: () => void;
  onEnded: () => void;
  onSeek: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onUseWithoutBlur: () => void;
}

export function VideoPrivacyViewport({
  videoRef,
  canvasRef,
  videoUrl,
  processedVideoUrl,
  activeTab,
  showBlurPreview,
  onToggleShowBlurPreview,
  isAiLoading,
  aiDetectedCount,
  maskPos,
  maskShape,
  onUpdateMaskCenter,
  isPlaying,
  isMuted,
  currentTime,
  duration,
  isExporting,
  exportProgress,
  exportStatusText,
  onTogglePlay,
  onToggleMute,
  onTimeUpdate,
  onLoadedMetadata,
  onEnded,
  onSeek,
  onUseWithoutBlur
}: VideoPrivacyViewportProps) {
  return (
    <div className="flex-1 w-full max-w-2xl flex flex-col items-center justify-center p-3 relative overflow-hidden">
      {processedVideoUrl ? (
        /* Processed Video Result */
        <div className="relative w-full max-h-[50vh] flex flex-col items-center justify-center rounded-2xl overflow-hidden bg-black border border-emerald-500/60 shadow-2xl">
          <video
            src={processedVideoUrl}
            controls
            autoPlay
            playsInline
            className="max-h-[48vh] max-w-full rounded-2xl"
          />
          <div className="absolute top-2 left-2 bg-emerald-950/90 border border-emerald-500 text-emerald-300 text-[10px] font-bold px-2 py-1 rounded-md shadow-lg flex items-center gap-1">
            <Check size={12} />
            Vídeo com Desfoque Pronto
          </div>
        </div>
      ) : (
        /* Live Canvas Preview with Real-time Blur */
        <div className="relative w-full max-h-[50vh] flex items-center justify-center rounded-2xl overflow-hidden bg-black border border-slate-800 shadow-2xl">
          {/* Hidden Source Video */}
          <video
            ref={videoRef}
            src={videoUrl}
            onTimeUpdate={onTimeUpdate}
            onLoadedMetadata={onLoadedMetadata}
            onEnded={onEnded}
            playsInline
            muted={isMuted}
            className="hidden"
          />

          {/* Live Canvas */}
          <canvas
            ref={canvasRef}
            onClick={onTogglePlay}
            className="max-h-[48vh] max-w-full rounded-2xl cursor-pointer"
          />

          {/* Status indicator on top of video */}
          <div className="absolute top-3 left-3 flex items-center gap-2 pointer-events-none">
            {activeTab === 'noblur' ? (
              <span className="bg-emerald-600/90 backdrop-blur-md text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-md">
                <CheckCircle2 size={11} />
                Sem Desfoque (Original)
              </span>
            ) : showBlurPreview ? (
              <span className="bg-blue-600/90 backdrop-blur-md text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-md">
                <Shield size={11} />
                Desfoque Ativo
              </span>
            ) : (
              <span className="bg-slate-800/90 backdrop-blur-md text-slate-300 text-[10px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-md">
                Original
              </span>
            )}

            {activeTab === 'ai' && (
              <span className="bg-emerald-600/90 backdrop-blur-md text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 shadow-md">
                <Sparkles size={11} />
                {isAiLoading
                  ? 'Iniciando IA...'
                  : aiDetectedCount > 0
                  ? `${aiDetectedCount} Rosto(s) Protegido(s)`
                  : 'Rastreando Rosto'}
              </span>
            )}
          </div>

          {/* Toggle Compare Button */}
          {activeTab !== 'noblur' && (
            <button
              onClick={onToggleShowBlurPreview}
              className="absolute top-3 right-3 bg-slate-900/80 hover:bg-slate-800 backdrop-blur-md border border-slate-700 text-slate-200 text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 shadow-lg transition-colors"
              title="Comparar antes e depois"
            >
              <Eye size={12} className={showBlurPreview ? 'text-blue-400' : 'text-slate-400'} />
              <span>{showBlurPreview ? 'Ver Original' : 'Ver com Desfoque'}</span>
            </button>
          )}

          {/* Manual Drag Overlay when in 'mask' tab */}
          {activeTab === 'mask' && (
            <div
              className="absolute inset-0 cursor-crosshair select-none"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const x = (e.clientX - rect.left) / rect.width;
                const y = (e.clientY - rect.top) / rect.height;
                onUpdateMaskCenter(x, y);
              }}
            >
              <div
                style={{
                  left: `${maskPos.x * 100}%`,
                  top: `${maskPos.y * 100}%`,
                  width: `${maskPos.w * 100}%`,
                  height: `${maskPos.h * 100}%`
                }}
                className={`absolute border-2 border-dashed border-yellow-400 bg-yellow-500/20 backdrop-blur-sm flex items-center justify-center shadow-2xl pointer-events-none ${
                  maskShape === 'circle' ? 'rounded-full' : 'rounded-lg'
                }`}
              >
                <span className="text-[9px] bg-slate-950/90 text-yellow-300 font-bold px-1.5 py-0.5 rounded border border-yellow-500/60 pointer-events-none">
                  Toque para mover
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Playback Controls & Timeline */}
      {!processedVideoUrl && (
        <div className="w-full mt-3 bg-slate-900/90 border border-slate-800 rounded-xl p-3 flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <button
              onClick={onTogglePlay}
              disabled={isExporting}
              className="p-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors shrink-0 disabled:opacity-50"
              title={isPlaying ? 'Pausar' : 'Reproduzir'}
            >
              {isPlaying ? <Pause size={16} /> : <Play size={16} />}
            </button>

            <button
              onClick={onToggleMute}
              className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors shrink-0"
              title={isMuted ? 'Ativar som' : 'Silenciar'}
            >
              {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>

            <input
              type="range"
              min={0}
              max={duration || 1}
              step={0.1}
              value={currentTime}
              onChange={onSeek}
              disabled={isExporting}
              className="flex-1 accent-blue-500 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
            />

            <span className="text-xs font-mono text-slate-400 shrink-0">
              {formatVideoTime(currentTime)} / {formatVideoTime(duration)}
            </span>
          </div>
        </div>
      )}

      {/* Export Progress Bar */}
      {isExporting && (
        <div className="w-full mt-3 bg-slate-900/95 border border-blue-500/60 rounded-xl p-4 shadow-2xl flex flex-col gap-2.5 animate-in fade-in">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-blue-300 flex items-center gap-1.5">
              <Loader2 size={14} className="animate-spin text-blue-400" />
              {exportStatusText}
            </span>
            <span className="font-bold text-blue-400">{exportProgress}%</span>
          </div>
          <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 transition-all duration-150"
              style={{ width: `${exportProgress}%` }}
            />
          </div>
          <div className="pt-1 flex items-center justify-between border-t border-slate-800/80">
            <span className="text-[11px] text-slate-400">Prefere anexar sem esperar?</span>
            <button
              onClick={onUseWithoutBlur}
              className="text-[11px] font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 bg-emerald-950/60 hover:bg-emerald-900/60 px-2.5 py-1 rounded-lg border border-emerald-500/40 transition-colors"
            >
              <CheckCircle2 size={13} />
              Enviar Sem Desfoque
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
