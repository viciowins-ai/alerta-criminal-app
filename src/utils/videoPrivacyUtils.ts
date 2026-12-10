export type PrivacyModeTab = 'ai' | 'mask' | 'noblur' | 'photo';
export type BlurIntensity = 'heavy' | 'medium' | 'black';
export type MaskShape = 'circle' | 'rect';

export interface MaskPosition {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function applyBlurToVideoRegion(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  x: number,
  y: number,
  w: number,
  h: number,
  shape: MaskShape,
  intensity: BlurIntensity
): void {
  const vw = ctx.canvas.width;
  const vh = ctx.canvas.height;
  if (w <= 0 || h <= 0) return;

  ctx.save();
  ctx.beginPath();
  if (shape === 'circle') {
    const rx = Math.max(10, w / 2);
    const ry = Math.max(10, h / 2);
    ctx.ellipse(x + rx, y + ry, rx, ry, 0, 0, Math.PI * 2);
  } else {
    ctx.rect(x, y, w, h);
  }
  ctx.clip();

  if (intensity === 'black') {
    // Blackout censor bar
    ctx.fillStyle = '#090d16';
    ctx.fill();
  } else {
    // Real Gaussian Blur using native canvas filter
    const blurRadius = intensity === 'heavy' ? '24px' : '14px';
    ctx.filter = `blur(${blurRadius})`;
    ctx.drawImage(video, 0, 0, vw, vh);

    // Security tint to prevent any edge recovery
    ctx.filter = 'none';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.fill();
  }

  ctx.filter = 'none';
  ctx.strokeStyle = shape === 'circle' ? 'rgba(59, 130, 246, 0.7)' : 'rgba(234, 179, 8, 0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

export function getSupportedVideoMimeType(): string {
  const types = [
    'video/mp4;codecs=avc1,mp4a.40.2',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm'
  ];
  for (const mime of types) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return 'video/webm';
}

export function formatVideoTime(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}
