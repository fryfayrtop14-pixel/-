let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.08, delay = 0) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playSfx(
  kind: 'tap' | 'next' | 'dare' | 'success' | 'tick' | 'alert' | 'warning',
  muted = false,
  vibrationEnabled = true,
) {
  if (!muted) {
    switch (kind) {
      case 'tap':
        playTone(520, 0.06, 'sine', 0.05);
        break;
      case 'next':
        playTone(440, 0.09, 'triangle', 0.06);
        playTone(620, 0.14, 'triangle', 0.06, 0.06);
        break;
      case 'dare':
        playTone(260, 0.14, 'sawtooth', 0.045);
        playTone(195, 0.24, 'sawtooth', 0.05, 0.1);
        break;
      case 'success':
        playTone(523.25, 0.1, 'triangle', 0.06);
        playTone(659.25, 0.1, 'triangle', 0.06, 0.08);
        playTone(783.99, 0.22, 'triangle', 0.07, 0.16);
        break;
      case 'tick':
        playTone(880, 0.035, 'sine', 0.03);
        break;
      case 'alert':
      case 'warning':
        playTone(300, 0.15, 'square', 0.04);
        playTone(220, 0.22, 'square', 0.04, 0.12);
        break;
    }
  }

  if (vibrationEnabled && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    if (kind === 'tap') navigator.vibrate(10);
    if (kind === 'next') navigator.vibrate(25);
    if (kind === 'dare') navigator.vibrate([40, 30, 60]);
    if (kind === 'success') navigator.vibrate([20, 20, 40]);
    if (kind === 'warning' || kind === 'alert') navigator.vibrate([80, 50, 80]);
  }
}

export function formatTimer(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatHoursTimer(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function generatePlayerCode(name: string): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const clean = name.trim().toUpperCase().replace(/[^A-Z]/g, '');
  const prefix =
    clean.length >= 2
      ? clean.slice(0, 2)
      : letters[Math.floor(Math.random() * letters.length)] +
        letters[Math.floor(Math.random() * letters.length)];
  const digits = Math.floor(10000 + Math.random() * 89999);
  return `#${prefix}-${digits}`;
}

export function normalizePlayerCodeDocId(code: string): string {
  return code.trim().toUpperCase().replace(/^#/, '').replace(/[^A-Z0-9\-]/g, '');
}

export function generateRoomCode(): string {
  const digits = Math.floor(100000 + Math.random() * 899999);
  return String(digits);
}

export function normalizeRoomCodeDocId(code: string): string {
  return code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function getInitial(name: string): string {
  const trimmed = name.trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : '؟';
}

export function getReputationCoin(
  data?: {
    reputationCoin?: 'none' | 'gold' | 'black';
    moderationStatus?: 'active' | 'warned' | 'suspended_3d' | 'banned' | 'pending_review';
    warningCount?: number;
    severeWarningCount?: number;
    respectScore?: number;
    gamesPlayed?: number;
    reputationBadge?: boolean;
  } | null,
): 'none' | 'gold' | 'black' {
  if (!data) return 'none';
  if (data.reputationCoin === 'black') return 'black';
  if (
    data.moderationStatus === 'warned' ||
    data.moderationStatus === 'suspended_3d' ||
    data.moderationStatus === 'banned' ||
    data.moderationStatus === 'pending_review' ||
    (data.warningCount || 0) > 0 ||
    (data.severeWarningCount || 0) > 0 ||
    (typeof data.respectScore === 'number' && data.respectScore < 60)
  ) {
    return 'black';
  }
  if (typeof data.gamesPlayed === 'number') {
    return data.gamesPlayed >= 5 ? 'gold' : 'none';
  }
  if (data.reputationCoin === 'gold') return 'gold';
  if (data.reputationCoin === 'none') return 'none';
  return data.reputationBadge ? 'gold' : 'none';
}

export async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('READ_ERROR'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('IMG_ERROR'));
      img.onload = () => {
        const size = 160;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('CANVAS_ERROR'));
        const minDim = Math.min(img.width, img.height);
        const sx = (img.width - minDim) / 2;
        const sy = (img.height - minDim) / 2;
        ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
        let quality = 0.78;
        let out = canvas.toDataURL('image/jpeg', quality);
        while (out.length > 36000 && quality > 0.35) {
          quality -= 0.1;
          out = canvas.toDataURL('image/jpeg', quality);
        }
        resolve(out);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
