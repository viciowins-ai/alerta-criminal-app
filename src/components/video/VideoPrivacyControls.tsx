import React from 'react';
import {
  Check,
  Shield,
  Sparkles,
  Camera,
  RotateCcw,
  AlertTriangle,
  EyeOff,
  CheckCircle2
} from 'lucide-react';
import { formatFileSize } from '../../utils/imageCompressor';
import {
  PrivacyModeTab,
  BlurIntensity,
  MaskShape,
  formatVideoTime
} from '../../utils/videoPrivacyUtils';

interface VideoPrivacyControlsProps {
  file: File;
  processedVideoUrl: string | null;
  processedFile: File | null;
  isExporting: boolean;
  aiError: string | null;
  activeTab: PrivacyModeTab;
  blurIntensity: BlurIntensity;
  maskShape: MaskShape;
  currentTime: number;
  onSelectTab: (tab: PrivacyModeTab, previewBlur?: boolean) => void;
  onChangeBlurIntensity: (intensity: BlurIntensity) => void;
  onChangeMaskShape: (shape: MaskShape) => void;
  onChangeMaskSize: (w: number, h: number) => void;
  onExtractPhoto: () => void;
  onResetProcessed: () => void;
  onUseWithoutBlur: () => void;
  onSaveProcessed: (processed: File) => void;
  onExportBlurredVideo: () => void;
  onCancel: () => void;
}

export function VideoPrivacyControls({
  file,
  processedVideoUrl,
  processedFile,
  isExporting,
  aiError,
  activeTab,
  blurIntensity,
  maskShape,
  currentTime,
  onSelectTab,
  onChangeBlurIntensity,
  onChangeMaskShape,
  onChangeMaskSize,
  onExtractPhoto,
  onResetProcessed,
  onUseWithoutBlur,
  onSaveProcessed,
  onExportBlurredVideo,
  onCancel
}: VideoPrivacyControlsProps) {
  return (
    <>
      {/* Tabs & Controls */}
      {!processedVideoUrl && !isExporting && (
        <div className="w-full max-w-2xl px-3 flex flex-col gap-2.5">
          {aiError && (
            <div className="bg-orange-950/40 border border-orange-500/40 rounded-xl p-2.5 text-xs text-orange-200 flex items-center gap-2">
              <AlertTriangle size={16} className="text-orange-400 shrink-0" />
              <span>{aiError}</span>
            </div>
          )}

          {/* Mode Tabs */}
          <div className="grid grid-cols-4 gap-1 bg-slate-900/90 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => onSelectTab('ai', true)}
              className={`py-2 px-1 text-[11px] font-bold rounded-lg flex items-center justify-center gap-1 transition-all ${
                activeTab === 'ai'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Sparkles size={13} className={activeTab === 'ai' ? 'animate-pulse' : ''} />
              <span>IA Rostos</span>
            </button>

            <button
              onClick={() => onSelectTab('mask', true)}
              className={`py-2 px-1 text-[11px] font-bold rounded-lg flex items-center justify-center gap-1 transition-all ${
                activeTab === 'mask'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <EyeOff size={13} />
              <span>Área/Tarja</span>
            </button>

            <button
              onClick={() => onSelectTab('noblur', false)}
              className={`py-2 px-1 text-[11px] font-bold rounded-lg flex items-center justify-center gap-1 transition-all ${
                activeTab === 'noblur'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-emerald-400/90 hover:text-emerald-300'
              }`}
            >
              <CheckCircle2 size={13} />
              <span>Sem Desfoque</span>
            </button>

            <button
              onClick={() => onSelectTab('photo')}
              className={`py-2 px-1 text-[11px] font-bold rounded-lg flex items-center justify-center gap-1 transition-all ${
                activeTab === 'photo'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Camera size={13} />
              <span>Foto</span>
            </button>
          </div>

          {/* Tab Explanation & Controls */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3">
            {activeTab === 'ai' && (
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-slate-300">
                    <strong className="text-white">Rastreamento Automático:</strong> Os rostos são detectados e borrados automaticamente enquanto o vídeo roda.
                  </p>
                  <div className="flex items-center gap-1 bg-slate-800 p-1 rounded-lg shrink-0 ml-2">
                    <button
                      onClick={() => onChangeBlurIntensity('heavy')}
                      className={`px-2 py-0.5 text-[10px] rounded font-semibold transition-colors ${
                        blurIntensity === 'heavy' ? 'bg-blue-600 text-white' : 'text-slate-400'
                      }`}
                    >
                      Desfoque
                    </button>
                    <button
                      onClick={() => onChangeBlurIntensity('black')}
                      className={`px-2 py-0.5 text-[10px] rounded font-semibold transition-colors ${
                        blurIntensity === 'black' ? 'bg-blue-600 text-white' : 'text-slate-400'
                      }`}
                    >
                      Tarja Preta
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-[11px] text-slate-400 bg-slate-800/60 p-2 rounded-lg">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                  <span>
                    Dê <strong>Play</strong> no vídeo para ver os rostos sendo desfocados em movimento na tela!
                  </span>
                </div>
              </div>
            )}

            {activeTab === 'mask' && (
              <div className="flex flex-col gap-2.5">
                <p className="text-xs text-slate-300">
                  <strong className="text-white">Área de Desfoque Manual:</strong> Toque em qualquer parte do vídeo acima para mover a área de desfoque sobre placas, rostos ou detalhes.
                </p>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-slate-400">Formato:</span>
                    <button
                      onClick={() => onChangeMaskShape('circle')}
                      className={`px-2 py-1 text-[10px] font-semibold rounded ${
                        maskShape === 'circle' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      Círculo
                    </button>
                    <button
                      onClick={() => onChangeMaskShape('rect')}
                      className={`px-2 py-1 text-[10px] font-semibold rounded ${
                        maskShape === 'rect' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      Retângulo
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-slate-400">Tamanho:</span>
                    <button
                      onClick={() => onChangeMaskSize(0.25, 0.2)}
                      className="px-2 py-1 bg-slate-800 text-[10px] text-slate-300 rounded hover:bg-slate-700"
                    >
                      Pequeno
                    </button>
                    <button
                      onClick={() => onChangeMaskSize(0.38, 0.3)}
                      className="px-2 py-1 bg-slate-800 text-[10px] text-slate-300 rounded hover:bg-slate-700"
                    >
                      Médio
                    </button>
                    <button
                      onClick={() => onChangeMaskSize(0.55, 0.45)}
                      className="px-2 py-1 bg-slate-800 text-[10px] text-slate-300 rounded hover:bg-slate-700"
                    >
                      Grande
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'noblur' && (
              <div className="flex flex-col gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <p className="text-xs text-white font-semibold flex items-center gap-1.5">
                      <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                      Vídeo Original (Sem Desfoque)
                      <span className="text-[10px] font-bold bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full border border-slate-700">
                        {formatFileSize(file.size)}
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      Nenhum desfoque será aplicado. O vídeo original é mantido em qualidade total e anexado de forma instantânea.
                    </p>
                    {file.size > 15 * 1024 * 1024 && (
                      <div className="mt-1.5 p-2 bg-amber-500/10 border border-amber-500/30 rounded-lg text-[10px] text-amber-200 flex items-start gap-1.5">
                        <AlertTriangle size={13} className="text-amber-400 shrink-0 mt-0.5" />
                        <span>
                          <strong>Vídeo em alta definição ({formatFileSize(file.size)}):</strong> O envio via 4G móvel pode levar alguns minutos. Se quiser envio instantâneo, use a aba <strong>Foto</strong> para extrair uma imagem rápida.
                        </span>
                      </div>
                    )}
                  </div>
                </div>
                <button
                  onClick={onUseWithoutBlur}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 text-white py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/40 transition-colors"
                >
                  <Check size={16} />
                  Usar Este Vídeo Sem Desfoque ({formatFileSize(file.size)})
                </button>
              </div>
            )}

            {activeTab === 'photo' && (
              <div className="flex flex-col gap-2.5">
                <p className="text-xs text-slate-300">
                  <strong className="text-white">Extrair Foto para Pincel Manual:</strong> Pause o vídeo no momento exato e toque abaixo para abrir o editor com pincel de dedo.
                </p>
                <button
                  onClick={onExtractPhoto}
                  className="w-full bg-indigo-600 hover:bg-indigo-500 text-white py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-lg transition-colors"
                >
                  <Camera size={16} />
                  Extrair Foto deste Momento ({formatVideoTime(currentTime)})
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bottom Footer Actions */}
      <div className="w-full p-3.5 bg-slate-900/90 border-t border-slate-800 flex items-center justify-between gap-2.5 backdrop-blur-md">
        {processedVideoUrl && processedFile ? (
          <>
            <button
              onClick={onResetProcessed}
              className="px-3.5 py-2.5 rounded-xl bg-slate-800 text-slate-300 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shrink-0"
            >
              <RotateCcw size={14} />
              Refazer
            </button>
            <button
              onClick={onUseWithoutBlur}
              className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-400 hover:text-emerald-300 border border-emerald-500/30 text-xs font-bold flex items-center gap-1.5 transition-colors shrink-0"
            >
              <CheckCircle2 size={14} />
              Sem Desfoque
            </button>
            <button
              onClick={() => onSaveProcessed(processedFile)}
              className="flex-1 px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-950/50 transition-colors"
            >
              <Check size={16} />
              Usar Vídeo Desfocado
            </button>
          </>
        ) : (
          <>
            <button
              onClick={onCancel}
              className="px-3 py-2.5 rounded-xl bg-slate-800 text-slate-400 hover:text-white text-xs font-semibold transition-colors shrink-0"
            >
              Cancelar
            </button>

            <button
              onClick={onUseWithoutBlur}
              className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-400 hover:text-emerald-300 border border-emerald-500/30 text-xs font-bold flex items-center gap-1.5 transition-colors shrink-0"
              title="Usar vídeo original sem desfoque"
            >
              <CheckCircle2 size={14} />
              Sem Desfoque
            </button>

            <button
              onClick={onExportBlurredVideo}
              disabled={isExporting}
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-lg shadow-blue-950/50 transition-colors disabled:opacity-50"
            >
              <Shield size={15} />
              {isExporting ? 'Processando Vídeo...' : 'Salvar com Desfoque'}
            </button>
          </>
        )}
      </div>
    </>
  );
}
