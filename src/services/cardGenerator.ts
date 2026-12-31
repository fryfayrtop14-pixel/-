import { OFFLINE_BANK } from '../data/offlineBank';
import { ONLINE_BANK } from '../data/onlineBank';
import { DifficultyLevel, GameMode } from '../types';

export interface GeneratedCard {
  text: string;
  seconds: number;
  source: 'ai' | 'bank';
}

const ONLINE_FORBIDDEN = [
  'اللي قاعدين',
  'في القاعدة',
  'اللي جنبك',
  'اللي قدامك',
  'حد جنبك',
  'من الموجودين',
  'حضن',
  'بوس',
  'امسك',
  'المس',
];

const USED_STORAGE_KEY = 'mafish_horoob_used_prompts_v3';

// In-memory endless prefetch queue so turns feel instant with zero repeats
const cardQueues = new Map<string, GeneratedCard[]>();
const refillingQueues = new Set<string>();

// Persistent per-session & cross-session history to guarantee ZERO repeats per player & globally
function loadPersistedUsed(): string[] {
  try {
    const raw = localStorage.getItem(USED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as string[];
    return Array.isArray(parsed) ? parsed.slice(-500) : [];
  } catch {
    return [];
  }
}

export function rememberUsedPrompt(text: string) {
  try {
    const cur = loadPersistedUsed();
    if (!cur.includes(text)) {
      cur.push(text);
      localStorage.setItem(USED_STORAGE_KEY, JSON.stringify(cur.slice(-500)));
    }
  } catch {
    // Ignore storage quota errors
  }
}

function getCombinedExcluded(usedPrompts: Set<string>, playerHistory: Set<string>): Set<string> {
  const merged = new Set<string>(loadPersistedUsed());
  usedPrompts.forEach((p) => merged.add(p));
  playerHistory.forEach((p) => merged.add(p));
  return merged;
}

function pickFromBank(
  mode: GameMode,
  type: 'truth' | 'dare',
  level: DifficultyLevel,
  excluded: Set<string>,
): GeneratedCard {
  const bank = mode === 'offline' ? OFFLINE_BANK[level] : ONLINE_BANK[level];
  const pool =
    type === 'truth'
      ? bank.truths.map((text) => ({ text, seconds: 0 }))
      : bank.dares.map((d) => ({ text: d.text, seconds: d.seconds || 45 }));

  const unused = pool.filter((item) => !excluded.has(item.text));
  const list = unused.length > 0 ? unused : pool;
  const chosen = list[Math.floor(Math.random() * list.length)];
  rememberUsedPrompt(chosen.text);
  return {
    text: chosen.text,
    seconds: chosen.seconds,
    source: 'bank',
  };
}

function triggerBatchRefill(params: {
  key: string;
  mode: GameMode;
  playType: 'chat' | 'video';
  type: 'truth' | 'dare';
  level: DifficultyLevel;
  currentPlayer: string;
  playerNames: string[];
  excluded: Set<string>;
  round: number;
}) {
  const { key, mode, playType, type, level, currentPlayer, playerNames, excluded, round } = params;
  const isOnlineBrowser = typeof navigator === 'undefined' ? true : navigator.onLine;
  if (!isOnlineBrowser || refillingQueues.has(key)) return;
  const curQ = cardQueues.get(key) || [];
  if (curQ.length >= 4) return;

  refillingQueues.add(key);
  const excludeList = [...Array.from(excluded), ...curQ.map((c) => c.text)].slice(-80);

  fetch('/api/generate-batch', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mode,
      playType,
      type,
      level,
      currentPlayer,
      playerNames,
      round,
      count: 5,
      excludeList,
    }),
  })
    .then((res) => (res.ok ? res.json() : { cards: [] }))
    .then((data: { cards?: Array<{ text?: string; seconds?: number }> }) => {
      const existing = cardQueues.get(key) || [];
      const seen = new Set<string>([...Array.from(excluded), ...existing.map((c) => c.text)]);
      const next = [...existing];
      for (const item of data.cards || []) {
        const text = (item.text || '').trim();
        const isSafeForMode = mode === 'offline' || !ONLINE_FORBIDDEN.some((p) => text.includes(p));
        if (!text || seen.has(text) || !isSafeForMode) continue;
        seen.add(text);
        next.push({
          text,
          seconds: type === 'dare' ? item.seconds || 45 : 0,
          source: 'ai',
        });
      }
      cardQueues.set(key, next.slice(0, 12));
    })
    .catch(() => {
      // Background refill is best-effort
    })
    .finally(() => {
      refillingQueues.delete(key);
    });
}

export async function fetchGameCard(params: {
  mode: GameMode;
  playType?: 'chat' | 'video';
  type: 'truth' | 'dare';
  level: DifficultyLevel;
  currentPlayer: string;
  playerNames: string[];
  usedPrompts: Set<string>;
  playerHistory?: Set<string>;
  round?: number;
}): Promise<GeneratedCard> {
  const {
    mode,
    playType = 'chat',
    type,
    level,
    currentPlayer,
    playerNames,
    usedPrompts,
    playerHistory = new Set<string>(),
    round = 1,
  } = params;

  const excluded = getCombinedExcluded(usedPrompts, playerHistory);
  const queueKey = `${mode}|${playType}|${type}|${level}`;

  // 1) Serve instantly from endless AI prefetch queue if a fresh card is ready
  const queue = cardQueues.get(queueKey) || [];
  while (queue.length > 0) {
    const nextCard = queue.shift()!;
    const isSafeForMode = mode === 'offline' || !ONLINE_FORBIDDEN.some((p) => nextCard.text.includes(p));
    if (!excluded.has(nextCard.text) && isSafeForMode) {
      cardQueues.set(queueKey, queue);
      rememberUsedPrompt(nextCard.text);
      if (queue.length < 3) {
        triggerBatchRefill({ key: queueKey, mode, playType, type, level, currentPlayer, playerNames, excluded, round });
      }
      return nextCard;
    }
  }
  cardQueues.set(queueKey, queue);

  // 2) Queue empty — fetch a fresh AI card right now and refill the queue in background
  const isOnlineBrowser = typeof navigator === 'undefined' ? true : navigator.onLine;
  if (isOnlineBrowser) {
    triggerBatchRefill({ key: queueKey, mode, playType, type, level, currentPlayer, playerNames, excluded, round });
    try {
      const res = await fetch('/api/generate-card', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          playType,
          type,
          level,
          currentPlayer,
          playerNames,
          round,
          excludeList: Array.from(excluded).slice(-80),
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { text?: string; seconds?: number; source?: string };
        const text = (data.text || '').trim();
        const isSafeForMode = mode === 'offline' || !ONLINE_FORBIDDEN.some((p) => text.includes(p));
        if (text && !excluded.has(text) && isSafeForMode) {
          rememberUsedPrompt(text);
          return {
            text,
            seconds: type === 'dare' ? data.seconds || 45 : 0,
            source: 'ai',
          };
        }
      }
    } catch {
      // Fall back to separated local bank
    }
  }

  return pickFromBank(mode, type, level, excluded);
}

export async function moderateChatMessage(
  text: string,
  recentMessages: string[] = [],
): Promise<{
  allowed: boolean;
  verdict: string;
  severity?: string;
  reasonAr: string;
}> {
  try {
    const res = await fetch('/api/moderate-chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, recentMessages }),
    });
    if (res.ok) {
      return (await res.json()) as {
        allowed: boolean;
        verdict: string;
        severity?: string;
        reasonAr: string;
      };
    }
  } catch {
    // Allow fallback when unreachable
  }
  return { allowed: true, verdict: 'safe', severity: 'low', reasonAr: '' };
}

export async function moderateVideoFrame(imageBase64: string): Promise<{
  suspicious: boolean;
  verdict: string;
  routeToAdmin: boolean;
  reasonAr: string;
}> {
  try {
    const res = await fetch('/api/moderate-frame', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageBase64, mimeType: 'image/jpeg' }),
    });
    if (res.ok) {
      return (await res.json()) as {
        suspicious: boolean;
        verdict: string;
        routeToAdmin: boolean;
        reasonAr: string;
      };
    }
  } catch {
    // Ignore transient network errors
  }
  return { suspicious: false, verdict: 'safe', routeToAdmin: false, reasonAr: '' };
}

export interface StrikeEvaluation {
  action: 'review_only' | 'warning' | 'skip_turn' | 'suspend_3d' | 'permanent_ban_review' | 'underage_hold';
  messageAr: string;
  nextWarningCount: number;
  nextSevereCount: number;
  nextStatus: 'active' | 'warned' | 'suspended_3d' | 'banned' | 'pending_review';
  disconnectCall: boolean;
  preserveImage: boolean;
}

export async function evaluateStrikeOnServer(params: {
  verdict: string;
  warningCount: number;
  severeWarningCount: number;
}): Promise<StrikeEvaluation> {
  try {
    const res = await fetch('/api/moderation/evaluate-strike', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (res.ok) {
      return (await res.json()) as StrikeEvaluation;
    }
  } catch {
    // Fallback deterministic escalation if request drops
  }
  if (params.verdict === 'review_needed' || params.verdict === 'safe') {
    return {
      action: 'review_only',
      messageAr: 'تم إرسال الحالة لمراجعة الإدارة للتأكد بعدل — حسابك وعملتك في أمان بدون أي عقوبة تلقائية.',
      nextWarningCount: params.warningCount,
      nextSevereCount: params.severeWarningCount,
      nextStatus: 'active',
      disconnectCall: false,
      preserveImage: false,
    };
  }
  const nextW = params.warningCount + 1;
  if (params.verdict === 'underage_risk' || params.verdict === 'underage') {
    return {
      action: 'underage_hold',
      messageAr: 'تم قطع المكالمة وإيقاف الحساب مؤقتاً لحين المراجعة البشرية من الإدارة (لم يتم حفظ أي صورة).',
      nextWarningCount: params.warningCount,
      nextSevereCount: params.severeWarningCount + 1,
      nextStatus: 'pending_review',
      disconnectCall: true,
      preserveImage: false,
    };
  }
  if (params.verdict === 'nudity' || params.verdict === 'threat' || params.verdict === 'sexual') {
    const nextS = params.severeWarningCount + 1;
    if (nextS >= 2) {
      return {
        action: 'permanent_ban_review',
        messageAr: 'تم قطع المكالمة وتعليق الحساب مؤقتاً بانتظار المراجعة البشرية من الإدارة.',
        nextWarningCount: nextW,
        nextSevereCount: nextS,
        nextStatus: 'pending_review',
        disconnectCall: true,
        preserveImage: false,
      };
    }
    return {
      action: 'suspend_3d',
      messageAr: 'مخالفة خطيرة: تم قطع المكالمة وإيقاف الحساب 3 أيام فوراً بدون تحذير.',
      nextWarningCount: nextW,
      nextSevereCount: nextS,
      nextStatus: 'suspended_3d',
      disconnectCall: true,
      preserveImage: false,
    };
  }
  if (nextW === 1) {
    return {
      action: 'warning',
      messageAr: 'تحذير 1 من 3: يرجى الالتزام بالاحترام في الشات والكاميرا.',
      nextWarningCount: nextW,
      nextSevereCount: params.severeWarningCount,
      nextStatus: 'warned',
      disconnectCall: false,
      preserveImage: false,
    };
  }
  if (nextW === 2) {
    return {
      action: 'skip_turn',
      messageAr: 'مخالفة تانية (2 من 3): تم إخراجك من الدور الحالي.',
      nextWarningCount: nextW,
      nextSevereCount: params.severeWarningCount,
      nextStatus: 'warned',
      disconnectCall: false,
      preserveImage: false,
    };
  }
  return {
    action: 'suspend_3d',
    messageAr: 'مخالفة تالتة (3 من 3): تم إيقاف حسابك 3 أيام.',
    nextWarningCount: nextW,
    nextSevereCount: params.severeWarningCount,
    nextStatus: 'suspended_3d',
    disconnectCall: true,
    preserveImage: false,
  };
}
