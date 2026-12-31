import React from 'react';
import {
  Plus,
  Send,
  Video,
  VideoOff,
  Mic,
  MicOff,
  Flag,
  LogOut,
  Check,
  Eye,
  EyeOff,
  ShieldAlert,
  Loader2,
  MessageSquare,
  Copy,
} from 'lucide-react';
import {
  LEVEL_META,
  OnlinePlayType,
  OnlineRoom,
  RoomMessage,
  RoomPlayer,
} from '../types';
import { AppHeader, PlayerAvatar, ReputationCoinBadge } from '../components/SharedUI';
import { getReputationCoin } from '../utils/feedback';
import { formatTimer } from '../utils/feedback';
import { moderateVideoFrame } from '../services/cardGenerator';

export function RoomLobbyScreen({
  room,
  players,
  myUid,
  onInviteByCode,
  onToggleMode,
  onToggleAdultConsent,
  onStartRoomGame,
  onLeaveRoom,
  onOpenSettings,
  onOpenFriends,
  onViewPlayerProfile,
}: {
  room: OnlineRoom;
  players: RoomPlayer[];
  myUid: string;
  onInviteByCode: (code: string) => Promise<void>;
  onToggleMode: (mode: OnlinePlayType) => Promise<void>;
  onToggleAdultConsent: () => Promise<void>;
  onStartRoomGame: () => Promise<void>;
  onLeaveRoom: () => void | Promise<void>;
  onOpenSettings: () => void;
  onOpenFriends: () => void;
  onViewPlayerProfile?: (player: RoomPlayer) => void;
}) {
  const [inviteCode, setInviteCode] = React.useState('');
  const [copiedCode, setCopiedCode] = React.useState(false);
  const meta = LEVEL_META[room.level];
  const emptySlots = Math.max(0, 4 - players.length);
  const needsAdultConsent = room.level === 'very_embarrassing_18' || room.level === 'married_18';
  const myConsent = (room.adultConsentUids || []).includes(myUid);
  const allConsented = !needsAdultConsent || players.every((p) => (room.adultConsentUids || []).includes(p.uid));
  const isHost = room.hostUid === myUid;

  const handleCopyRoomCode = () => {
    if (!room.roomCode) return;
    navigator.clipboard?.writeText(room.roomCode).catch(() => {});
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCode.trim()) return;
    await onInviteByCode(inviteCode);
    setInviteCode('');
  };

  return (
    <div className="flex flex-col min-h-full">
      <AppHeader
        title="غرفة اللعب"
        onBack={onLeaveRoom}
        onOpenSettings={onOpenSettings}
      />

      <div className="flex-1 flex flex-col px-5 pt-2 pb-6 max-w-md w-full mx-auto">
        <div className="flex items-center justify-between mb-3 text-xs font-extrabold">
          <span className="text-white/85 tabular-nums">{players.length} من 4 لاعبين</span>
          <span className="px-2.5 py-1 rounded-full" style={{ backgroundColor: meta.badgeBg, color: meta.color }}>
            {meta.label}
          </span>
        </div>

        {/* Shareable Room Code */}
        {room.roomCode && (
          <div className="card-glass rounded-2xl px-4 py-2.5 mb-3.5 flex items-center justify-between gap-3 border border-[#8B5CF6]/40">
            <div className="text-right">
              <p className="text-[10px] text-white/55 font-bold">كود الغرفة (شاركه مع صحابك)</p>
              <p className="text-xl font-black text-white tracking-widest tabular-nums" dir="ltr">
                {room.roomCode}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyRoomCode}
              className="h-9 px-3.5 rounded-full bg-[#FF3D81]/20 hover:bg-[#FF3D81]/30 text-[#FF85B3] text-xs font-extrabold flex items-center gap-1.5 transition active:scale-95 shrink-0"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedCode ? 'اتنسخ' : 'نسخ'}</span>
            </button>
          </div>
        )}

        {/* Mode Switch */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-white/6 mb-4">
          <button
            type="button"
            onClick={() => onToggleMode('chat')}
            className={`py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${
              room.mode === 'chat' ? 'btn-gradient-primary text-white' : 'text-white/65'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>شات</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleMode('video')}
            className={`py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${
              room.mode === 'video' ? 'btn-gradient-primary text-white' : 'text-white/65'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            <span>كاميرا 2×2</span>
          </button>
        </div>

        {/* 2x2 Lobby Grid matching screenshot 12 */}
        <div className="grid grid-cols-2 gap-3 mb-5">
          {players.map((p) => {
            const isMe = p.uid === myUid;
            const canView = !isMe && Boolean(onViewPlayerProfile);
            return (
              <div
                key={p.uid}
                className="card-glass rounded-3xl p-4 flex flex-col items-center justify-center text-center aspect-square relative border border-white/10"
              >
                <PlayerAvatar
                  name={p.displayName}
                  color={p.avatarColor}
                  photoUrl={p.photoUrl}
                  size="md"
                  coin={getReputationCoin(p)}
                  isOnline={true}
                  onClick={canView ? () => onViewPlayerProfile?.(p) : undefined}
                  className="mb-2.5"
                />
                {canView ? (
                  <button
                    type="button"
                    onClick={() => onViewPlayerProfile?.(p)}
                    className="font-extrabold text-sm text-white hover:text-[#FF85B3] truncate max-w-full transition"
                  >
                    {p.displayName}
                  </button>
                ) : (
                  <p className="font-extrabold text-sm text-white truncate max-w-full">{p.displayName}</p>
                )}
                <span className="mt-1.5 text-[11px] font-bold text-emerald-300 bg-emerald-500/15 px-2.5 py-0.5 rounded-full">
                  جاهز
                </span>
              </div>
            );
          })}

          {Array.from({ length: emptySlots }).map((_, idx) => (
            <button
              key={`empty-${idx}`}
              type="button"
              onClick={onOpenFriends}
              className="rounded-3xl border border-dashed border-white/20 bg-white/[0.03] hover:bg-white/[0.07] flex flex-col items-center justify-center gap-2 aspect-square transition active:scale-[0.98]"
            >
              <Plus className="w-7 h-7 text-white/45" />
              <span className="text-xs font-bold text-white/55">ادع صاحبك</span>
            </button>
          ))}
        </div>

        {/* Invite by ID */}
        <form onSubmit={handleInvite} className="flex items-center gap-2 mb-4">
          <input
            type="text"
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
            placeholder="#MO-77105"
            dir="ltr"
            className="flex-1 h-11 px-4 rounded-2xl bg-[#1C1132] border border-white/12 text-white text-center placeholder:text-white/40 text-xs font-bold focus:outline-none focus:border-[#FF3D81]"
          />
          <button
            type="submit"
            className="h-11 px-5 rounded-2xl btn-gradient-primary text-xs font-extrabold text-white shrink-0 active:scale-95"
          >
            دعوة
          </button>
        </form>

        {needsAdultConsent && (
          <button
            type="button"
            onClick={onToggleAdultConsent}
            className={`w-full rounded-2xl p-3 mb-4 border text-xs font-bold flex items-center justify-between transition ${
              myConsent
                ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                : 'bg-[#FF3D81]/12 border-[#FF3D81]/45 text-pink-200'
            }`}
          >
            <span>أؤكد إني 18+ وموافق على مستوى الأسئلة الجريئة</span>
            <span className="font-black">{myConsent ? '✓' : 'موافقة'}</span>
          </button>
        )}

        <div className="mt-auto space-y-2.5">
          {players.length < 2 && (
            <p className="text-center text-xs text-amber-300 font-semibold">
              لازم من 2 لحد 4 لاعبين عشان تبدأ اللعبة الأونلاين
            </p>
          )}
          <button
            type="button"
            disabled={!allConsented || players.length < 2 || players.length > 4 || !isHost}
            onClick={onStartRoomGame}
            className="w-full h-14 rounded-full btn-gradient-primary font-extrabold text-base text-white transition active:scale-[0.98] disabled:opacity-45"
          >
            {players.length < 2
              ? `في انتظار اللاعب التاني (${players.length}/4)`
              : !isHost
                ? 'في انتظار المضيف يبدأ'
                : 'ابدأ اللعبة'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function OnlineChatScreen({
  room,
  players,
  messages,
  myUid,
  loadingCard,
  sendingMsg,
  onSendMessage,
  onAnswered,
  onTakeDare,
  onSwitchToVideo,
  onOpenReport,
  onQuit,
  onOpenSettings,
  onViewPlayerProfile,
}: {
  room: OnlineRoom;
  players: RoomPlayer[];
  messages: RoomMessage[];
  myUid: string;
  loadingCard: boolean;
  sendingMsg: boolean;
  onSendMessage: (text: string) => Promise<void>;
  onAnswered: () => Promise<void>;
  onTakeDare: () => Promise<void>;
  onSwitchToVideo: () => void;
  onOpenReport: () => void;
  onQuit: () => void | Promise<void>;
  onOpenSettings: () => void;
  onViewPlayerProfile?: (player: RoomPlayer) => void;
}) {
  const [input, setInput] = React.useState('');
  const bottomRef = React.useRef<HTMLDivElement>(null);
  const currentPlayer = players.find((p) => p.uid === room.currentTurnUid);

  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = input.trim();
    if (!clean || sendingMsg) return;
    setInput('');
    await onSendMessage(clean);
  };

  return (
    <div className="flex flex-col h-full">
      <AppHeader
        title={`شات الغرفة (${players.length})`}
        onBack={onQuit}
        onOpenSettings={onOpenSettings}
      />

      <div className="flex-1 flex flex-col px-4 pb-4 max-w-md w-full mx-auto min-h-0">
        {/* Pinned Question Card matching screenshot 8 */}
        <div className="card-glass rounded-3xl p-4 mb-3 border border-[#8B5CF6]/40 text-center shrink-0">
          <div className="flex items-center justify-center gap-2 mb-1.5">
            <span className="text-[11px] font-bold text-[#FF7AB0] bg-[#FF3D81]/15 px-2.5 py-0.5 rounded-full">
              {room.currentCardType === 'dare'
                ? `عقاب لـ ${currentPlayer?.displayName || 'اللاعب'}`
                : `سؤال لـ ${currentPlayer?.displayName || 'اللاعب'}`}
            </span>
          </div>
          {loadingCard ? (
            <Loader2 className="w-5 h-5 animate-spin text-[#FF3D81] mx-auto my-2" />
          ) : (
            <p className="text-base font-extrabold text-white leading-relaxed">
              {room.currentCardText || 'جاري تجهيز السؤال...'}
            </p>
          )}
        </div>

        {/* Messages Stream */}
        <div className="flex-1 overflow-y-auto space-y-2.5 py-2 pr-0.5 min-h-0">
          {messages.map((msg) => {
            const isMe = msg.senderUid === myUid;
            if (msg.kind === 'system') {
              return (
                <div key={msg.id} className="text-center text-[11px] text-white/55 font-semibold py-1">
                  {msg.text}
                </div>
              );
            }
            return (
              <div key={msg.id} className={`flex flex-col ${isMe ? 'items-start' : 'items-end'}`}>
                <div className="flex items-center gap-1.5 mb-0.5 px-1">
                  {!isMe && onViewPlayerProfile ? (
                    <button
                      type="button"
                      onClick={() => {
                        const target = players.find((pl) => pl.uid === msg.senderUid);
                        if (target) onViewPlayerProfile(target);
                      }}
                      className="text-[10px] text-white/65 hover:text-[#FF85B3] font-bold transition"
                    >
                      {msg.senderName}
                    </button>
                  ) : (
                    <span className="text-[10px] text-white/50 font-bold">{msg.senderName}</span>
                  )}
                  <ReputationCoinBadge coin={msg.senderCoin || (msg.senderBadge ? 'gold' : 'none')} size="xs" />
                </div>
                <div
                  className={`max-w-[82%] px-4 py-2.5 rounded-2xl text-sm font-semibold leading-relaxed ${
                    isMe
                      ? 'btn-gradient-primary text-white rounded-tr-md'
                      : 'card-glass text-white/95 rounded-tl-md'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            );
          })}
          {messages.length === 0 && (
            <div className="text-center text-xs text-white/40 py-8">
              كل الرسائل تتفحص تلقائياً بالذكاء الاصطناعي قبل ما توصل. ابدأ الكلام!
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Composer */}
        <form onSubmit={handleSend} className="flex items-center gap-2 pt-2 shrink-0">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="اكتب إجابتك هنا"
            maxLength={400}
            className="flex-1 h-11 px-4 rounded-2xl bg-[#1C1132] border border-white/12 text-white placeholder:text-white/40 text-sm focus:outline-none focus:border-[#FF3D81]"
          />
          <button
            type="submit"
            disabled={sendingMsg || !input.trim()}
            className="h-11 px-4 rounded-2xl btn-gradient-primary text-white text-xs font-extrabold flex items-center gap-1 shrink-0 disabled:opacity-45"
          >
            {sendingMsg ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            <span>إرسال</span>
          </button>
        </form>

        {/* Bottom Dock */}
        <div className="grid grid-cols-4 gap-2 pt-2.5 shrink-0">
          <button
            type="button"
            onClick={onSwitchToVideo}
            className="h-10 rounded-xl card-glass text-xs font-bold text-white/90 hover:bg-white/10 flex items-center justify-center gap-1"
          >
            <Video className="w-3.5 h-3.5 text-[#8B5CF6]" />
            <span>الكاميرا</span>
          </button>
          <button
            type="button"
            onClick={onAnswered}
            className="h-10 rounded-xl bg-emerald-500/20 text-emerald-300 text-xs font-extrabold hover:bg-emerald-500/30 flex items-center justify-center gap-1"
          >
            <Check className="w-3.5 h-3.5" />
            <span>جاوبت</span>
          </button>
          <button
            type="button"
            onClick={onTakeDare}
            className="h-10 rounded-xl card-glass border border-[#FF3D81]/35 text-xs font-bold text-[#FF85B3] hover:bg-[#FF3D81]/15"
          >
            هات عقاب
          </button>
          <button
            type="button"
            onClick={onOpenReport}
            className="h-10 rounded-xl bg-rose-500/20 text-rose-300 text-xs font-extrabold hover:bg-rose-500/30 flex items-center justify-center gap-1"
          >
            <Flag className="w-3.5 h-3.5" />
            <span>إبلاغ</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function OnlineVideoScreen({
  room,
  players,
  myUid,
  loadingCard,
  onAnswered,
  onTakeDare,
  onOpenReport,
  onQuit,
  onSafetyIncident,
  onViewPlayerProfile,
  onToggleMedia,
}: {
  room: OnlineRoom;
  players: RoomPlayer[];
  myUid: string;
  loadingCard: boolean;
  onAnswered: () => Promise<void>;
  onTakeDare: () => Promise<void>;
  onOpenReport: () => void;
  onQuit: () => void | Promise<void>;
  onSafetyIncident: (verdict: string, reasonAr: string) => void;
  onViewPlayerProfile?: (player: RoomPlayer) => void;
  onToggleMedia?: (cameraEnabled: boolean, micEnabled: boolean) => void;
}) {
  const [micOn, setMicOn] = React.useState(true);
  const [camOn, setCamOn] = React.useState(true);
  const [mediaHint, setMediaHint] = React.useState<string | null>(null);
  const [elapsedSec, setElapsedSec] = React.useState(0);
  const [revealedUids, setRevealedUids] = React.useState<Set<string>>(() => new Set([myUid]));
  const [safetyAlert, setSafetyAlert] = React.useState<string | null>(null);
  const localVideoRef = React.useRef<HTMLVideoElement>(null);
  const localStreamRef = React.useRef<MediaStream | null>(null);
  const scanCanvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const lastIncidentAtRef = React.useRef<number>(0);
  const mountedRef = React.useRef(true);
  const togglingCamRef = React.useRef(false);
  const togglingMicRef = React.useRef(false);
  const onToggleMediaRef = React.useRef(onToggleMedia);
  onToggleMediaRef.current = onToggleMedia;

  const currentPlayer = players.find((p) => p.uid === room.currentTurnUid);

  const attachLocalStream = React.useCallback(() => {
    const videoEl = localVideoRef.current;
    const stream = localStreamRef.current;
    if (!videoEl || !stream) return;
    const hasLiveVideo = stream.getVideoTracks().some((t) => t.readyState === 'live' && t.enabled);
    if (!hasLiveVideo) return;
    if (videoEl.srcObject !== stream) {
      videoEl.srcObject = stream;
    }
    videoEl.play().catch(() => {});
  }, []);

  // Elapsed call timer
  React.useEffect(() => {
    const id = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);

  // Local camera & mic initialization via WebRTC getUserMedia (consent already granted!)
  React.useEffect(() => {
    mountedRef.current = true;
    async function startMedia() {
      if (!navigator.mediaDevices?.getUserMedia) {
        if (mountedRef.current) {
          setCamOn(false);
          setMicOn(false);
          setMediaHint('المتصفح مش بيدعم الكاميرا أو المايك هنا.');
          onToggleMediaRef.current?.(false, false);
        }
        return;
      }

      const constraintsVideo: MediaTrackConstraints = {
        width: { ideal: 480 },
        height: { ideal: 640 },
        facingMode: 'user',
      };

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: constraintsVideo,
          audio: true,
        });
        if (!mountedRef.current) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        localStreamRef.current = stream;
        setCamOn(stream.getVideoTracks().length > 0);
        setMicOn(stream.getAudioTracks().length > 0);
        setMediaHint(null);
        onToggleMediaRef.current?.(
          stream.getVideoTracks().length > 0,
          stream.getAudioTracks().length > 0,
        );
        attachLocalStream();
      } catch {
        // Try acquiring video and audio independently so one denied device doesn't disable the other
        const combined = new MediaStream();
        let gotVideo = false;
        let gotAudio = false;

        try {
          const vs = await navigator.mediaDevices.getUserMedia({ video: constraintsVideo });
          if (!mountedRef.current) {
            vs.getTracks().forEach((t) => t.stop());
            return;
          }
          vs.getVideoTracks().forEach((t) => combined.addTrack(t));
          gotVideo = combined.getVideoTracks().length > 0;
        } catch {
          gotVideo = false;
        }

        try {
          const as = await navigator.mediaDevices.getUserMedia({ audio: true });
          if (!mountedRef.current) {
            as.getTracks().forEach((t) => t.stop());
            combined.getTracks().forEach((t) => t.stop());
            return;
          }
          as.getAudioTracks().forEach((t) => combined.addTrack(t));
          gotAudio = combined.getAudioTracks().length > 0;
        } catch {
          gotAudio = false;
        }

        if (!mountedRef.current) {
          combined.getTracks().forEach((t) => t.stop());
          return;
        }

        localStreamRef.current = combined.getTracks().length > 0 ? combined : null;
        setCamOn(gotVideo);
        setMicOn(gotAudio);
        onToggleMediaRef.current?.(gotVideo, gotAudio);

        if (!gotVideo && !gotAudio) {
          setMediaHint('اسمح للمتصفح بالوصول للكاميرا والمايك عشان تفتحهم.');
        } else if (!gotVideo) {
          setMediaHint('الكاميرا مقفولة — المايك شغال.');
        } else if (!gotAudio) {
          setMediaHint('المايك مقفول — الكاميرا شغالة.');
        } else {
          setMediaHint(null);
        }

        if (gotVideo) attachLocalStream();
      }
    }
    startMedia();
    return () => {
      mountedRef.current = false;
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    };
  }, [attachLocalStream]);

  // Always re-bind srcObject whenever <video> mounts back after reopening the camera
  React.useEffect(() => {
    if (camOn) {
      attachLocalStream();
    } else if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }
  }, [camOn, attachLocalStream]);

  const handleToggleMic = async () => {
    if (togglingMicRef.current) return;
    togglingMicRef.current = true;
    try {
      if (micOn) {
        const audioTracks = localStreamRef.current?.getAudioTracks() || [];
        audioTracks.forEach((t) => {
          t.enabled = false;
        });
        setMicOn(false);
        setMediaHint(null);
        onToggleMediaRef.current?.(camOn, false);
      } else {
        const existingLive = localStreamRef.current
          ?.getAudioTracks()
          .filter((t) => t.readyState === 'live');
        if (existingLive && existingLive.length > 0) {
          existingLive.forEach((t) => {
            t.enabled = true;
          });
          setMicOn(true);
          setMediaHint(null);
          onToggleMediaRef.current?.(camOn, true);
        } else {
          if (!navigator.mediaDevices?.getUserMedia) {
            setMediaHint('المتصفح مش بيدعم المايك هنا.');
            return;
          }
          const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          if (!mountedRef.current) {
            audioStream.getTracks().forEach((t) => t.stop());
            return;
          }
          if (!localStreamRef.current) {
            localStreamRef.current = new MediaStream();
          }
          localStreamRef.current
            .getAudioTracks()
            .filter((t) => t.readyState !== 'live')
            .forEach((t) => localStreamRef.current?.removeTrack(t));
          audioStream.getAudioTracks().forEach((t) => localStreamRef.current?.addTrack(t));
          setMicOn(true);
          setMediaHint(null);
          onToggleMediaRef.current?.(camOn, true);
        }
      }
    } catch {
      setMicOn(false);
      setMediaHint('تعذر فتح المايك — تأكد من سماح المتصفح للميكروفون.');
      onToggleMediaRef.current?.(camOn, false);
    } finally {
      togglingMicRef.current = false;
    }
  };

  const handleToggleCam = async () => {
    if (togglingCamRef.current) return;
    togglingCamRef.current = true;
    try {
      if (camOn) {
        // Stop video tracks completely so the hardware camera LED turns off
        const stream = localStreamRef.current;
        if (stream) {
          stream.getVideoTracks().forEach((t) => {
            t.stop();
            stream.removeTrack(t);
          });
        }
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = null;
        }
        setCamOn(false);
        setMediaHint(null);
        onToggleMediaRef.current?.(false, micOn);
      } else {
        if (!navigator.mediaDevices?.getUserMedia) {
          setMediaHint('المتصفح مش بيدعم الكاميرا هنا.');
          return;
        }
        const videoStream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 480 }, height: { ideal: 640 }, facingMode: 'user' },
        });
        if (!mountedRef.current) {
          videoStream.getTracks().forEach((t) => t.stop());
          return;
        }
        if (!localStreamRef.current) {
          localStreamRef.current = new MediaStream();
        }
        localStreamRef.current.getVideoTracks().forEach((t) => {
          t.stop();
          localStreamRef.current?.removeTrack(t);
        });
        videoStream.getVideoTracks().forEach((t) => localStreamRef.current?.addTrack(t));
        setCamOn(true);
        setMediaHint(null);
        onToggleMediaRef.current?.(true, micOn);
        window.requestAnimationFrame(() => attachLocalStream());
      }
    } catch {
      setCamOn(false);
      setMediaHint('تعذر فتح الكاميرا — تأكد من سماح المتصفح للكاميرا.');
      onToggleMediaRef.current?.(false, micOn);
    } finally {
      togglingCamRef.current = false;
    }
  };

  // On-device frame sampling monitor every 2 seconds (requires 2 consecutive high-ratio frames to avoid false triggers from walls/warm lighting)
  React.useEffect(() => {
    if (!camOn) return;
    let consecutiveHigh = 0;
    const interval = setInterval(async () => {
      const video = localVideoRef.current;
      if (!video || video.readyState < 2 || video.videoWidth === 0) return;
      if (!scanCanvasRef.current) {
        scanCanvasRef.current = document.createElement('canvas');
      }
      const canvas = scanCanvasRef.current;
      canvas.width = 96;
      canvas.height = 96;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, 96, 96);
      const pixels = ctx.getImageData(0, 0, 96, 96).data;
      let skinPixels = 0;
      const total = pixels.length / 4;
      for (let i = 0; i < pixels.length; i += 4) {
        const r = pixels[i];
        const g = pixels[i + 1];
        const b = pixels[i + 2];
        if (r > 95 && g > 40 && b > 20 && r > g && r > b && Math.abs(r - g) > 18) {
          skinPixels++;
        }
      }
      const ratio = skinPixels / total;
      if (ratio > 0.85) {
        consecutiveHigh += 1;
      } else {
        consecutiveHigh = 0;
      }
      // Trigger single-frame server Gemini check only after 2 consecutive high-exposure frames (debounced 15s)
      if (consecutiveHigh >= 2 && Date.now() - lastIncidentAtRef.current > 15000) {
        consecutiveHigh = 0;
        const dataUrl = canvas.toDataURL('image/jpeg', 0.5);
        const result = await moderateVideoFrame(dataUrl);
        if (result.suspicious) {
          lastIncidentAtRef.current = Date.now();
          setSafetyAlert(result.reasonAr || 'تم تغبيش الفيديو لحماية اللاعبين.');
          setRevealedUids(new Set());
          onSafetyIncident(result.verdict, result.reasonAr);
        }
      }
    }, 2000);
    return () => clearInterval(interval);
  }, [camOn, onSafetyIncident]);

  const toggleReveal = (uid: string) => {
    setRevealedUids((prev) => {
      const next = new Set(prev);
      if (next.has(uid)) next.delete(uid);
      else next.add(uid);
      return next;
    });
  };

  // Pad grid to 4 slots for the exact 2x2 look in screenshot 10/12
  const gridSlots: Array<RoomPlayer | null> = [
    players[0] || null,
    players[1] || null,
    players[2] || null,
    players[3] || null,
  ];

  const tileColors = [
    'linear-gradient(135deg,#0D4C5A 0%,#133A5E 100%)',
    'linear-gradient(135deg,#3A1C54 0%,#1F2866 100%)',
    'linear-gradient(135deg,#4B2264 0%,#263C85 100%)',
    'linear-gradient(135deg,#663D14 0%,#462338 100%)',
  ];

  return (
    <div className="flex flex-col h-full bg-[#0D0518]">
      {/* Top 2x2 Video Grid */}
      <div className="relative grid grid-cols-2 grid-rows-2 gap-1.5 p-1.5 h-[52%] min-h-[280px] shrink-0">
        {/* Call Timer Pill */}
        <div
          className="absolute top-3 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-full bg-black/65 backdrop-blur-md text-[11px] font-extrabold text-white tabular-nums border border-white/10"
          dir="ltr"
        >
          {formatTimer(elapsedSec)}
        </div>

        {gridSlots.map((p, idx) => {
          if (!p) {
            return (
              <div
                key={`slot-${idx}`}
                className="rounded-2xl bg-white/[0.04] border border-white/8 flex flex-col items-center justify-center text-white/35 text-xs font-bold"
              >
                في انتظار لاعب
              </div>
            );
          }
          const isMe = p.uid === myUid;
          const isTurn = p.uid === room.currentTurnUid;
          const isRevealed = isMe || revealedUids.has(p.uid);

          return (
            <div
              key={p.uid}
              className={`relative rounded-2xl overflow-hidden flex flex-col items-center justify-center transition ${
                isTurn ? 'active-turn-ring' : 'border border-white/10'
              }`}
              style={{ background: tileColors[idx % tileColors.length] }}
            >
              {/* Top-left live media status indicators */}
              {(isMe ? !micOn || !camOn : p.micEnabled === false || p.cameraEnabled === false) && (
                <div className="absolute top-2 left-2 z-20 flex items-center gap-1">
                  {(isMe ? !camOn : p.cameraEnabled === false) && (
                    <span
                      title="الكاميرا مقفولة"
                      className="w-6 h-6 rounded-full bg-rose-600/85 border border-rose-300/40 flex items-center justify-center text-white"
                    >
                      <VideoOff className="w-3 h-3" />
                    </span>
                  )}
                  {(isMe ? !micOn : p.micEnabled === false) && (
                    <span
                      title="المايك مقفول"
                      className="w-6 h-6 rounded-full bg-rose-600/85 border border-rose-300/40 flex items-center justify-center text-white"
                    >
                      <MicOff className="w-3 h-3" />
                    </span>
                  )}
                </div>
              )}

              {isMe && camOn ? (
                <video
                  ref={localVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className="absolute inset-0 w-full h-full object-cover scale-x-[-1]"
                />
              ) : (
                <div className={`flex flex-col items-center justify-center gap-1.5 transition ${!isRevealed ? 'blur-md opacity-70 scale-105' : ''}`}>
                  <PlayerAvatar
                    name={p.displayName}
                    color={p.avatarColor}
                    photoUrl={p.photoUrl}
                    size="md"
                    coin={getReputationCoin(p)}
                  />
                  {isMe && !camOn && (
                    <span className="text-[10px] font-bold text-rose-200 bg-black/45 px-2 py-0.5 rounded-full">
                      الكاميرا مقفولة
                    </span>
                  )}
                </div>
              )}

              {/* Scrim & Player Label */}
              <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex items-center justify-between">
                <div className="flex items-center gap-1 min-w-0">
                  {!isMe && onViewPlayerProfile ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onViewPlayerProfile(p);
                      }}
                      className="text-[11px] font-extrabold text-white hover:text-[#FF85B3] truncate transition"
                    >
                      {p.displayName}
                    </button>
                  ) : (
                    <span className="text-[11px] font-extrabold text-white truncate">
                      {isMe ? 'أنت' : p.displayName}
                    </span>
                  )}
                  <ReputationCoinBadge coin={getReputationCoin(p)} size="xs" />
                </div>
                {!isMe && (
                  <button
                    type="button"
                    onClick={() => toggleReveal(p.uid)}
                    className="px-2 py-0.5 rounded-full bg-black/60 hover:bg-black/80 text-[10px] font-bold text-white flex items-center gap-1"
                  >
                    {isRevealed ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    <span>{isRevealed ? 'تغبيش' : 'إظهار'}</span>
                  </button>
                )}
              </div>

              {/* Default blur overlay for other players' cameras until user taps "إظهار" */}
              {!isMe && !isRevealed && (
                <button
                  type="button"
                  onClick={() => toggleReveal(p.uid)}
                  className="absolute inset-0 flex flex-col items-center justify-center bg-black/35 backdrop-blur-md text-white gap-1.5"
                >
                  <Eye className="w-5 h-5 text-[#FF7AB0]" />
                  <span className="text-[11px] font-extrabold">مغبّشة للأمان — اضغط إظهار</span>
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Media Permission Hint */}
      {mediaHint && (
        <div className="mx-3 mt-1 px-3 py-1.5 rounded-xl bg-amber-950/90 border border-amber-400/45 text-amber-100 text-[11px] font-bold flex items-center justify-between gap-2 shrink-0">
          <span>{mediaHint}</span>
          <button
            type="button"
            onClick={() => setMediaHint(null)}
            className="text-amber-200/80 hover:text-white text-xs px-1"
            aria-label="إغلاق"
          >
            ✕
          </button>
        </div>
      )}

      {/* Safety Alert Banner */}
      {safetyAlert && (
        <div className="mx-3 mt-1 px-3 py-2 rounded-xl bg-rose-950/90 border border-rose-500/50 text-rose-100 text-[11px] font-bold flex items-center gap-2 shrink-0">
          <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{safetyAlert}</span>
        </div>
      )}

      {/* Bottom Question + Controls matching screenshot 12 */}
      <div className="flex-1 flex flex-col px-4 pt-3 pb-3 max-w-md w-full mx-auto min-h-0">
        <div className="card-glass rounded-3xl p-4 text-center mb-3 flex-1 flex flex-col items-center justify-center border border-white/10">
          <span className="text-[11px] font-extrabold text-[#FF7AB0] mb-1">
            الدور على {currentPlayer?.displayName || 'اللاعب'}
          </span>
          {loadingCard ? (
            <Loader2 className="w-6 h-6 animate-spin text-[#FF3D81] my-2" />
          ) : (
            <p className="text-base sm:text-lg font-extrabold text-white leading-relaxed text-balance">
              {room.currentCardText || 'جاري تجهيز السؤال...'}
            </p>
          )}
        </div>

        <div className="space-y-2 shrink-0">
          <button
            type="button"
            disabled={loadingCard}
            onClick={onAnswered}
            className="w-full h-12 rounded-full btn-gradient-primary font-extrabold text-sm text-white flex items-center justify-center gap-2 active:scale-[0.98]"
          >
            <span>جاوبت</span>
            <Check className="w-4 h-4 stroke-[3]" />
          </button>

          <button
            type="button"
            disabled={loadingCard}
            onClick={onTakeDare}
            className="w-full h-11 rounded-full card-glass border border-[#FF3D81]/35 text-xs font-extrabold text-white active:scale-[0.98]"
          >
            هات عقاب
          </button>

          {/* Bottom 4-action Dock matching screenshot 12 */}
          <div className="grid grid-cols-4 gap-2 pt-1">
            <button
              type="button"
              onClick={handleToggleMic}
              aria-pressed={!micOn}
              aria-label={micOn ? 'قفل المايك' : 'فتح المايك'}
              className={`h-14 rounded-2xl text-[10px] font-extrabold flex flex-col items-center justify-center gap-1 transition active:scale-95 ${
                micOn
                  ? 'card-glass text-emerald-200 border border-emerald-400/35'
                  : 'bg-rose-500/25 text-rose-200 border border-rose-400/50'
              }`}
            >
              {micOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
              <span>{micOn ? 'قفل المايك' : 'فتح المايك'}</span>
            </button>
            <button
              type="button"
              onClick={handleToggleCam}
              aria-pressed={!camOn}
              aria-label={camOn ? 'إغلاق الكاميرا' : 'فتح الكاميرا'}
              className={`h-14 rounded-2xl text-[10px] font-extrabold flex flex-col items-center justify-center gap-1 transition active:scale-95 ${
                camOn
                  ? 'card-glass text-emerald-200 border border-emerald-400/35'
                  : 'bg-rose-500/25 text-rose-200 border border-rose-400/50'
              }`}
            >
              {camOn ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
              <span>{camOn ? 'إغلاق الكاميرا' : 'فتح الكاميرا'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenReport}
              className="h-14 rounded-2xl card-glass text-rose-300 text-[10px] font-extrabold flex flex-col items-center justify-center gap-1 hover:bg-rose-500/20 active:scale-95"
            >
              <Flag className="w-4 h-4" />
              <span>إبلاغ</span>
            </button>
            <button
              type="button"
              onClick={onQuit}
              className="h-14 rounded-2xl bg-rose-600/90 hover:bg-rose-600 text-white text-[10px] font-extrabold flex flex-col items-center justify-center gap-1 active:scale-95"
            >
              <LogOut className="w-4 h-4" />
              <span>مغادرة</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
