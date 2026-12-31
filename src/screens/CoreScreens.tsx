import React from 'react';
import {
  Globe,
  Users,
  Settings,
  Plus,
  X,
  Check,
  ArrowLeft,
  FastForward,
  Trophy,
  Loader2,
  LogOut,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import {
  DifficultyLevel,
  LEVEL_META,
  OfflinePlayer,
  UserProfile,
} from '../types';
import { AppHeader, GoldenCoinBadge, PlayerAvatar } from '../components/SharedUI';
import { formatTimer, getReputationCoin } from '../utils/feedback';

export function HomeScreen({
  profile,
  isSignedIn,
  onSelectMode,
  onOpenProfile,
  onOpenFriends,
  onOpenSettings,
  onGoogleLogin,
  incomingInvitesCount,
}: {
  profile: UserProfile | null;
  isSignedIn: boolean;
  onSelectMode: (mode: 'online' | 'offline') => void;
  onOpenProfile: () => void;
  onOpenFriends: () => void;
  onOpenSettings: () => void;
  onGoogleLogin: () => void;
  incomingInvitesCount: number;
}) {
  return (
    <div className="flex flex-col min-h-full px-5 pt-4 pb-6 safe-pb">
      {/* Top Bar matching attached screenshot: Avatar + Name + بروفايلي ← on right, Settings on left */}
      <div className="flex items-center justify-between mb-6">
        {profile ? (
          <button
            type="button"
            onClick={onOpenProfile}
            className="flex items-center gap-3 text-right group active:scale-[0.98] transition"
          >
            <div className="p-[2px] rounded-full bg-gradient-to-tr from-[#FF3D81] to-[#8B5CF6] shadow-[0_0_20px_-4px_rgba(255,61,129,0.55)]">
              <PlayerAvatar
                name={profile.displayName}
                color={profile.avatarColor}
                photoUrl={profile.photoUrl}
                size="sm"
                coin={getReputationCoin(profile)}
              />
            </div>
            <div className="min-w-0">
              <p className="text-base font-black text-white leading-tight truncate max-w-[160px]">
                {profile.displayName}
              </p>
              <p className="text-xs font-semibold text-white/65 group-hover:text-white/90 flex items-center gap-1 mt-0.5 transition">
                <span>بروفايلي</span>
                <ArrowLeft className="w-3 h-3" />
              </p>
            </div>
          </button>
        ) : (
          <button
            type="button"
            onClick={onGoogleLogin}
            className="h-11 px-4 rounded-full card-glass text-xs font-extrabold text-white flex items-center gap-2 hover:bg-white/15 transition active:scale-95"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-[#FF3D81]" />
            <span>دخول بجوجل</span>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="الإعدادات"
          className="w-11 h-11 rounded-full card-glass flex items-center justify-center text-white/85 hover:text-white hover:bg-white/10 transition active:scale-95"
        >
          <Settings className="w-5 h-5" />
        </button>
      </div>

      {/* Hero Logo Emblem */}
      <div className="flex flex-col items-center text-center mt-2 mb-8">
        <div
          className="w-24 h-24 rounded-3xl flex items-center justify-center mb-5 shadow-[0_18px_45px_-8px_rgba(255,61,129,0.55)] border border-white/20"
          style={{
            background: 'linear-gradient(135deg, #FF3D81 0%, #D946EF 55%, #8B5CF6 100%)',
            transform: 'rotate(-8deg)',
          }}
        >
          <span
            className="text-5xl font-black text-white tracking-tighter select-none"
            style={{ transform: 'rotate(8deg)' }}
            dir="ltr"
          >
            ?!
          </span>
        </div>

        <h1 className="text-4xl font-black text-white tracking-tight mb-2">
          مفيش هروب
        </h1>
        <p className="text-sm text-white/70 font-medium">
          جاوب بصراحة.. أو استحمل العقاب
        </p>
      </div>

      {/* Two Primary Mode Cards */}
      <div className="flex flex-col gap-4 flex-1 justify-center max-w-md w-full mx-auto">
        <button
          type="button"
          onClick={() => onSelectMode('online')}
          className="group relative w-full rounded-3xl p-5 btn-gradient-online text-right transition duration-200 active:scale-[0.98] overflow-hidden"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h2 className="text-2xl font-black text-white">أونلاين</h2>
                <span className="text-[11px] font-bold text-white/90 bg-white/18 px-2 py-0.5 rounded-full">
                  18+
                </span>
              </div>
              <p className="text-xs text-white/90 font-medium leading-relaxed mb-3">
                العب مع صحابك من أي مكان — شات أو كاميرا
              </p>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-white">
                  ابدأ
                  <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
                </span>
                <span className="text-[11px] font-bold bg-black/25 px-2.5 py-1 rounded-full text-white/95 tabular-nums">
                  من 2 لـ 4 لاعبين
                </span>
              </div>
            </div>
            <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
              <Globe className="w-9 h-9 text-white" />
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onSelectMode('offline')}
          className="group relative w-full rounded-3xl p-5 btn-gradient-offline text-right transition duration-200 active:scale-[0.98] overflow-hidden"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex-1 min-w-0">
              <h2 className="text-2xl font-black text-white mb-1">أوفلاين</h2>
              <p className="text-xs text-white/90 font-medium leading-relaxed mb-3">
                قعدة صحاب على موبايل واحد — من غير نت
              </p>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-white">
                  ابدأ
                  <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
                </span>
                <span className="text-[11px] font-bold bg-black/25 px-2.5 py-1 rounded-full text-white/95 tabular-nums">
                  من 2 لـ 10 لاعبين
                </span>
              </div>
            </div>
            <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
              <Users className="w-9 h-9 text-white" />
            </div>
          </div>
        </button>
      </div>

      {/* Bottom Friends Button matching attached screenshot */}
      <div className="mt-6 max-w-md w-full mx-auto">
        <button
          type="button"
          onClick={onOpenFriends}
          className="relative w-full h-14 rounded-2xl card-glass border border-white/10 hover:bg-white/10 text-white font-extrabold text-base flex items-center justify-center gap-2 transition active:scale-[0.98]"
        >
          <span>الأصدقاء</span>
          {incomingInvitesCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-[#FF3D81] text-white text-[11px] font-black tabular-nums">
              {incomingInvitesCount}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}

export function DifficultyScreen({
  selected,
  mode,
  isAdult18 = true,
  onSelect,
  onStart,
  onJoinRoomByCode,
  onBack,
  onOpenSettings,
}: {
  selected: DifficultyLevel;
  mode: 'online' | 'offline';
  isAdult18?: boolean;
  onSelect: (level: DifficultyLevel) => void;
  onStart: () => void;
  onJoinRoomByCode?: (code: string) => Promise<void>;
  onBack: () => void;
  onOpenSettings: () => void;
}) {
  const [roomCode, setRoomCode] = React.useState('');
  const [joining, setJoining] = React.useState(false);
  const allLevels: DifficultyLevel[] = [
    'normal',
    'embarrassing',
    'very_embarrassing_18',
    'married_18',
  ];
  // Strictly hide 18+ categories for users under 18
  const levels = isAdult18
    ? allLevels
    : allLevels.filter((lvl) => !LEVEL_META[lvl].isAdult);

  return (
    <div className="flex flex-col min-h-full">
      <AppHeader
        title="نوع الأسئلة"
        subtitle="اختار مستوى الإحراج"
        onBack={onBack}
        onOpenSettings={onOpenSettings}
      />

      <div className="flex-1 flex flex-col px-5 pt-3 pb-6 max-w-md w-full mx-auto">
        <div className="space-y-3.5">
          {levels.map((lvl) => {
            const meta = LEVEL_META[lvl];
            const isActive = selected === lvl;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => onSelect(lvl)}
                className="w-full text-right rounded-3xl p-4 sm:p-5 transition duration-150 active:scale-[0.98] relative overflow-hidden"
                style={{
                  background: isActive
                    ? 'rgba(42, 24, 72, 0.94)'
                    : 'rgba(28, 18, 52, 0.78)',
                  border: `1.5px solid ${isActive ? meta.borderColor : 'rgba(255,255,255,0.09)'}`,
                  boxShadow: isActive ? `0 0 26px -10px ${meta.color}` : 'none',
                }}
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className="w-2 h-12 rounded-full shrink-0"
                    style={{ backgroundColor: meta.color }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-lg sm:text-xl font-black text-white">{meta.label}</span>
                      {meta.isAdult && (
                        <span
                          className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full"
                          style={{
                            backgroundColor: meta.badgeBg,
                            color: meta.color,
                          }}
                        >
                          18+
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-white/65 font-medium truncate">
                      {meta.subtitle}
                    </p>
                  </div>
                  <div
                    className="w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0"
                    style={{
                      borderColor: isActive ? meta.color : 'rgba(255,255,255,0.25)',
                      backgroundColor: isActive ? meta.color : 'transparent',
                    }}
                  >
                    {isActive && <Check className="w-3.5 h-3.5 text-[#140926] stroke-[3]" />}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-auto pt-5 space-y-3.5">
          <div className="rounded-2xl card-glass px-4 py-3 text-center text-xs text-white/70 leading-relaxed flex items-center justify-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#8B5CF6] shrink-0" />
            <span>
              {!isAdult18
                ? 'أقسام 18+ مخفية لحماية سنك — متاحة لك الأقسام العادية والمحرجة فقط.'
                : mode === 'online'
                  ? 'مستوى 18+ بيتفتح بعد تأكيد السن وموافقة كل اللاعبين.'
                  : 'ممنوع أي محتوى جنسي صريح أو أذى أو فلوس — الأسئلة بتتجدد باستمرار بالذكاء الاصطناعي.'}
            </span>
          </div>

          <button
            type="button"
            onClick={onStart}
            className="w-full h-14 rounded-full btn-gradient-primary font-extrabold text-base text-white transition active:scale-[0.98]"
          >
            {mode === 'online' ? 'إنشاء غرفة جديدة' : 'يلا نبدأ'}
          </button>

          {mode === 'online' && onJoinRoomByCode && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!roomCode.trim()) return;
                setJoining(true);
                try {
                  await onJoinRoomByCode(roomCode.trim());
                } finally {
                  setJoining(false);
                }
              }}
              className="flex items-center gap-2 pt-1"
            >
              <input
                type="text"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                placeholder="عندك كود غرفة؟ اكتبه هنا"
                dir="ltr"
                maxLength={10}
                className="flex-1 h-11 px-4 rounded-2xl bg-[#1C1132] border border-white/15 text-white text-center placeholder:text-white/40 text-xs font-bold focus:outline-none focus:border-[#8B5CF6] tabular-nums"
              />
              <button
                type="submit"
                disabled={joining || !roomCode.trim()}
                className="h-11 px-4 rounded-2xl card-glass border border-[#8B5CF6]/55 text-xs font-extrabold text-white hover:bg-[#8B5CF6]/25 shrink-0 disabled:opacity-45"
              >
                {joining ? '...' : 'دخول'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export function OfflinePlayersScreen({
  players,
  onAddPlayer,
  onRemovePlayer,
  onStartGame,
  onBack,
  onOpenSettings,
}: {
  players: OfflinePlayer[];
  onAddPlayer: (name: string) => string | null;
  onRemovePlayer: (id: string) => void;
  onStartGame: () => void;
  onBack: () => void;
  onOpenSettings: () => void;
}) {
  const [nameInput, setNameInput] = React.useState('');
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const maxPlayers = 10;
  const pct = Math.min(100, (players.length / maxPlayers) * 100);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const err = onAddPlayer(nameInput);
    if (err) {
      setErrorMsg(err);
    } else {
      setErrorMsg(null);
      setNameInput('');
    }
  };

  return (
    <div className="flex flex-col min-h-full">
      <AppHeader
        title="اللاعبين"
        onBack={onBack}
        onOpenSettings={onOpenSettings}
      />

      <div className="flex-1 flex flex-col px-5 pt-3 pb-6 max-w-md w-full mx-auto">
        <form onSubmit={handleAdd} className="flex items-center gap-2.5 mb-3">
          <input
            type="text"
            value={nameInput}
            onChange={(e) => {
              setNameInput(e.target.value);
              if (errorMsg) setErrorMsg(null);
            }}
            placeholder={players.length >= maxPlayers ? 'وصلت للحد الأقصى (10)' : 'اكتب اسم اللاعب'}
            disabled={players.length >= maxPlayers}
            maxLength={24}
            className="flex-1 h-12 px-4 rounded-2xl bg-[#1C1132] border border-white/12 text-white placeholder:text-white/40 text-sm font-semibold focus:outline-none focus:border-[#FF3D81] disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={players.length >= maxPlayers}
            aria-label="إضافة لاعب"
            className="w-12 h-12 rounded-2xl btn-gradient-primary flex items-center justify-center text-white shrink-0 transition active:scale-95 disabled:opacity-40"
          >
            <Plus className="w-6 h-6" />
          </button>
        </form>

        {errorMsg && (
          <p className="text-xs font-semibold text-rose-300 mb-2 flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            {errorMsg}
          </p>
        )}

        <div className="flex items-center justify-between text-xs font-bold mb-2">
          <span className="text-white/80">اللاعبين</span>
          <span className="text-[#FF7AB0] tabular-nums">{players.length} من {maxPlayers}</span>
        </div>

        <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden mb-4">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${pct}%`,
              background: 'linear-gradient(90deg, #FF3D81 0%, #8B5CF6 100%)',
            }}
          />
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto max-h-[50vh] pr-0.5">
          {players.map((player) => (
            <div
              key={player.id}
              className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl card-glass"
            >
              <div className="flex items-center gap-3 min-w-0">
                <PlayerAvatar name={player.name} color={player.color} size="sm" />
                <span className="font-bold text-sm text-white truncate">{player.name}</span>
              </div>
              <button
                type="button"
                onClick={() => onRemovePlayer(player.id)}
                aria-label={`حذف ${player.name}`}
                className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center text-white/55 hover:text-rose-400 transition shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}

          {players.length === 0 && (
            <div className="text-center py-10 text-sm text-white/45">
              ضيف لاعبين من 2 لحد 10 عشان تبدأوا القعدة
            </div>
          )}
        </div>

        <div className="pt-5 space-y-2">
          {players.length < 2 && (
            <p className="text-center text-xs text-amber-300/90 font-semibold">
              لازم لاعبين على الأقل عشان تبدأ اللعبة
            </p>
          )}
          <button
            type="button"
            disabled={players.length < 2}
            onClick={onStartGame}
            className="w-full h-14 rounded-full btn-gradient-primary font-extrabold text-base text-white transition active:scale-[0.98] disabled:opacity-40"
          >
            ابدأ اللعب
          </button>
        </div>
      </div>
    </div>
  );
}

export function OfflineQuestionScreen({
  round,
  player,
  level,
  questionText,
  questionSource,
  loading,
  onAnswered,
  onTakeDare,
  onSkip,
  onQuit,
  onOpenScoreboard,
  onBack,
  onOpenSettings,
}: {
  round: number;
  player: OfflinePlayer;
  level: DifficultyLevel;
  questionText: string;
  questionSource: 'ai' | 'bank';
  loading: boolean;
  onAnswered: () => void;
  onTakeDare: () => void;
  onSkip: () => void;
  onQuit: () => void;
  onOpenScoreboard: () => void;
  onBack: () => void;
  onOpenSettings: () => void;
}) {
  const meta = LEVEL_META[level];

  return (
    <div className="flex flex-col min-h-full">
      <AppHeader
        title={`الجولة ${round}`}
        onBack={onBack}
        rightSlot={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenScoreboard}
              aria-label="الترتيب والنقاط"
              className="w-10 h-10 rounded-full card-glass flex items-center justify-center text-amber-300 hover:bg-white/10 transition active:scale-95"
            >
              <Trophy className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="الإعدادات"
              className="w-10 h-10 rounded-full card-glass flex items-center justify-center text-white/85 hover:bg-white/10 transition active:scale-95"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        }
      />

      <div className="flex-1 flex flex-col px-5 pt-4 pb-6 max-w-md w-full mx-auto">
        {/* Player Turn Header matching screenshot 4 */}
        <div className="flex flex-col items-center text-center mb-6">
          <PlayerAvatar
            name={player.name}
            color={player.color}
            size="lg"
            activeTurn={true}
            className="mb-3"
          />
          <h2 className="text-2xl font-black text-white">الدور على {player.name}</h2>
          <div className="flex items-center gap-2 mt-1.5 text-xs font-bold">
            <span style={{ color: meta.color }}>{meta.label}</span>
            <span className="text-white/30">·</span>
            <span className="text-white/70 tabular-nums">{player.score} نقطة</span>
          </div>
        </div>

        {/* Question Card */}
        <div className="card-glass rounded-3xl p-6 min-h-[200px] flex flex-col items-center justify-center text-center mb-3 shadow-xl border border-white/12">
          {loading ? (
            <div className="flex flex-col items-center gap-3 text-white/70">
              <Loader2 className="w-7 h-7 animate-spin text-[#FF3D81]" />
              <span className="text-sm font-semibold">بنجهزلك سؤال جديد...</span>
            </div>
          ) : (
            <p className="text-xl sm:text-2xl font-extrabold text-white leading-relaxed text-balance">
              {questionText}
            </p>
          )}
        </div>

        <p className="text-center text-xs text-white/50 mb-5">
          {questionSource === 'ai'
            ? 'سؤال جديد من الذكاء الاصطناعي'
            : 'من البنك المحفوظ أوفلاين (بدون تكرار)'}
        </p>

        {/* Actions */}
        <div className="mt-auto space-y-3">
          <button
            type="button"
            disabled={loading}
            onClick={onAnswered}
            className="w-full h-14 rounded-full btn-gradient-primary font-extrabold text-base text-white flex items-center justify-center gap-2 transition active:scale-[0.98] disabled:opacity-50"
          >
            <span>جاوبت</span>
            <Check className="w-5 h-5 stroke-[3]" />
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={onTakeDare}
            className="w-full h-14 rounded-full card-glass border border-[#FF3D81]/35 hover:bg-[#FF3D81]/12 text-white font-bold text-sm transition active:scale-[0.98] disabled:opacity-50"
          >
            مش هجاوب.. هات عقاب
          </button>

          <div className="flex items-center justify-between gap-3 pt-1">
            <button
              type="button"
              disabled={player.skipUsed || loading}
              onClick={onSkip}
              className="flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-bold text-white/75 hover:text-white disabled:opacity-35 transition"
            >
              <FastForward className="w-3.5 h-3.5" />
              <span>{player.skipUsed ? 'تم استخدام التخطي' : 'تخطي (مرة واحدة)'}</span>
            </button>
            <button
              type="button"
              onClick={onQuit}
              className="flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-bold text-rose-300/85 hover:text-rose-300 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>انسحاب</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PunishmentScreen({
  playerName,
  dareText,
  secondsLeft,
  isOnline,
  confirmCount,
  neededConfirms,
  onDone,
  onQuit,
  onReport,
  onBack,
  onOpenSettings,
}: {
  playerName: string;
  dareText: string;
  secondsLeft: number;
  isOnline: boolean;
  confirmCount?: number;
  neededConfirms?: number;
  onDone: () => void;
  onQuit: () => void;
  onReport?: () => void;
  onBack: () => void;
  onOpenSettings: () => void;
}) {
  const isUrgent = secondsLeft <= 10 && secondsLeft > 0;
  const isOver = secondsLeft === 0;

  return (
    <div className="flex flex-col min-h-full">
      <AppHeader
        title="العقاب"
        onBack={onBack}
        onOpenSettings={onOpenSettings}
      />

      <div className="flex-1 flex flex-col px-5 pt-2 pb-6 max-w-md w-full mx-auto text-center">
        <div className="mb-5">
          <span className="inline-block text-xs font-bold text-[#FF7AB0] bg-[#FF3D81]/15 px-3 py-1 rounded-full mb-2">
            مفيش تغيير
          </span>
          <h2 className="text-4xl font-black text-[#FF3D81] tracking-tight mb-1">العقاب</h2>
          <p className="text-sm text-white/75 font-medium">
            يا {playerName}، لازم تنفذه دلوقتي
          </p>
        </div>

        {/* Pink-bordered Dare Card matching screenshot 5 */}
        <div className="card-glass-pink rounded-3xl p-6 min-h-[175px] flex items-center justify-center mb-5">
          <p className="text-xl sm:text-2xl font-extrabold text-white leading-relaxed text-balance">
            {dareText}
          </p>
        </div>

        {/* Countdown Timer Box */}
        <div className={`rounded-3xl card-glass p-5 mb-4 border ${isUrgent ? 'border-rose-500/70 shadow-[0_0_24px_rgba(244,63,94,0.35)]' : 'border-white/10'}`}>
          <p className="text-xs text-white/60 font-semibold mb-1">
            {isOver ? 'الوقت خلص!' : 'الوقت المتبقي'}
          </p>
          <p
            className={`text-5xl font-black tabular-nums tracking-wider ${
              isUrgent || isOver ? 'text-rose-400' : 'text-white'
            }`}
            dir="ltr"
          >
            {formatTimer(secondsLeft)}
          </p>
        </div>

        {isOnline && typeof confirmCount === 'number' && typeof neededConfirms === 'number' && (
          <p className="text-xs text-amber-300 font-semibold mb-3">
            تأكيد لاعبي الغرفة: <span className="tabular-nums">{confirmCount} / {neededConfirms}</span>
          </p>
        )}

        <div className="mt-auto space-y-3">
          <button
            type="button"
            onClick={onDone}
            className="w-full h-14 rounded-full btn-gradient-primary font-extrabold text-base text-white flex items-center justify-center gap-2 transition active:scale-[0.98]"
          >
            <span>نفذت العقاب</span>
            <Check className="w-5 h-5 stroke-[3]" />
          </button>

          <div className="flex items-center justify-center gap-6">
            <button
              type="button"
              onClick={onQuit}
              className="py-2 text-xs font-bold text-white/65 hover:text-rose-300 transition"
            >
              انسحاب من اللعبة
            </button>
            {isOnline && onReport && (
              <button
                type="button"
                onClick={onReport}
                className="py-2 text-xs font-bold text-rose-400 hover:text-rose-300 transition"
              >
                إبلاغ
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
