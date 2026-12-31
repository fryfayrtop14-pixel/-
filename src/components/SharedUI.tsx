import React from 'react';
import { ArrowRight, Settings, ShieldCheck, Volume2, VolumeX, Smartphone, X, Ban, ShieldAlert, Trophy, Star, LogOut, ChevronLeft, Users } from 'lucide-react';
import { getInitial } from '../utils/feedback';

export function GoldenCoinBadge({
  size = 'sm',
  variant = 'gold',
  showTooltip = false,
  className = '',
}: {
  size?: 'xs' | 'sm' | 'md';
  variant?: 'gold' | 'black';
  showTooltip?: boolean;
  className?: string;
}) {
  const dim =
    size === 'xs'
      ? 'w-4 h-4 text-[9px]'
      : size === 'sm'
        ? 'w-5 h-5 text-[10px]'
        : 'w-6 h-6 text-[12px]';

  const iconDim =
    size === 'xs' ? 'w-2.5 h-2.5' : size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5';

  if (variant === 'black') {
    return (
      <span
        title="عملة سوداء — رُصدت مخالفات على الحساب"
        aria-label="عملة سوداء"
        className={`black-coin inline-flex items-center justify-center rounded-full border border-rose-400/60 text-rose-300 font-black shrink-0 ${dim} ${className}`}
      >
        <Ban className={`${iconDim} stroke-[2.5]`} />
        {showTooltip && <span className="sr-only">عملة سوداء</span>}
      </span>
    );
  }

  return (
    <span
      title="عملة ذهبية مميزة — لاعب محترم بعد 5 ألعاب نظيفة"
      aria-label="لاعب محترم"
      className={`golden-coin golden-coin-animated inline-flex items-center justify-center rounded-full border border-amber-100/90 text-amber-950 font-black shrink-0 ${dim} ${className}`}
    >
      <Star className={`${iconDim} fill-amber-900 stroke-amber-900`} />
      {showTooltip && <span className="sr-only">لاعب محترم</span>}
    </span>
  );
}

export function ReputationCoinBadge({
  coin,
  size = 'sm',
  showTooltip = false,
  className = '',
}: {
  coin?: 'none' | 'gold' | 'black';
  size?: 'xs' | 'sm' | 'md';
  showTooltip?: boolean;
  className?: string;
}) {
  if (!coin || coin === 'none') return null;
  return (
    <GoldenCoinBadge
      size={size}
      variant={coin}
      showTooltip={showTooltip}
      className={className}
    />
  );
}

export function PlayerAvatar({
  name,
  color = '#4EA8DE',
  photoUrl,
  size = 'md',
  showCoin = false,
  coin,
  isOnline = false,
  activeTurn = false,
  onClick,
  className = '',
}: {
  name: string;
  color?: string;
  photoUrl?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showCoin?: boolean;
  coin?: 'none' | 'gold' | 'black';
  isOnline?: boolean;
  activeTurn?: boolean;
  onClick?: () => void;
  className?: string;
}) {
  const [imgFailed, setImgFailed] = React.useState(false);

  React.useEffect(() => {
    setImgFailed(false);
  }, [photoUrl]);

  const sizeClass =
    size === 'xs'
      ? 'w-8 h-8 text-sm'
      : size === 'sm'
        ? 'w-10 h-10 text-base'
        : size === 'md'
          ? 'w-12 h-12 text-xl'
          : size === 'lg'
            ? 'w-20 h-20 text-3xl'
            : 'w-24 h-24 text-4xl';

  const coinPos =
    size === 'lg' || size === 'xl'
      ? '-bottom-1 -left-1'
      : '-bottom-1 -left-1';

  const Wrapper = onClick ? 'button' : 'div';

  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      <Wrapper
        type={onClick ? 'button' : undefined}
        onClick={onClick}
        className={`${sizeClass} rounded-full flex items-center justify-center font-extrabold text-white overflow-hidden select-none transition-transform duration-150 ${
          onClick ? 'cursor-pointer active:scale-95' : ''
        } ${
          activeTurn
            ? 'ring-2 ring-[#FF3D81] ring-offset-2 ring-offset-[#15092A] shadow-[0_0_20px_rgba(255,61,129,0.65)]'
            : 'ring-1 ring-white/15'
        }`}
        style={{
          background: photoUrl && !imgFailed ? undefined : `linear-gradient(135deg, ${color} 0%, #6D28D9 135%)`,
        }}
      >
        {photoUrl && !imgFailed ? (
          <img
            src={photoUrl}
            alt={name}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <span>{getInitial(name)}</span>
        )}
      </Wrapper>

      {isOnline && (
        <span
          aria-hidden="true"
          className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-400 border-2 border-[#160A2B]"
        />
      )}

      {(coin ? coin !== 'none' : showCoin) && (
        <GoldenCoinBadge
          size={size === 'lg' || size === 'xl' ? 'md' : 'xs'}
          variant={coin === 'black' ? 'black' : 'gold'}
          className={`absolute ${coinPos}`}
        />
      )}
    </div>
  );
}

export function AppHeader({
  title,
  onBack,
  onOpenSettings,
  rightSlot,
  subtitle,
}: {
  title: string;
  onBack?: () => void;
  onOpenSettings?: () => void;
  rightSlot?: React.ReactNode;
  subtitle?: string;
}) {
  return (
    <header className="flex items-center justify-between gap-3 px-4 pt-4 pb-2 shrink-0">
      {onBack ? (
        <button
          type="button"
          onClick={onBack}
          aria-label="رجوع"
          className="w-11 h-11 rounded-full card-glass flex items-center justify-center text-white/90 hover:text-white hover:bg-white/10 transition active:scale-95 shrink-0"
        >
          <ArrowRight className="w-5 h-5" />
        </button>
      ) : (
        <div className="w-11 h-11 shrink-0" />
      )}

      <div className="min-w-0 flex-1 text-center">
        <h1 className="text-xl font-extrabold tracking-tight text-white truncate">{title}</h1>
        {subtitle && <p className="text-xs text-white/60 truncate mt-0.5">{subtitle}</p>}
      </div>

      {rightSlot ? (
        <div className="shrink-0">{rightSlot}</div>
      ) : onOpenSettings ? (
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="الإعدادات"
          className="w-11 h-11 rounded-full card-glass flex items-center justify-center text-white/85 hover:text-white hover:bg-white/10 transition active:scale-95 shrink-0"
        >
          <Settings className="w-5 h-5" />
        </button>
      ) : (
        <div className="w-11 h-11 shrink-0" />
      )}
    </header>
  );
}

export function ToastBanner({
  toast,
  onClose,
}: {
  toast: { message: string; kind: 'info' | 'success' | 'error' | 'warning' } | null;
  onClose: () => void;
}) {
  if (!toast) return null;
  const styles =
    toast.kind === 'success'
      ? 'bg-emerald-950/95 border-emerald-400/50 text-emerald-100'
      : toast.kind === 'error'
        ? 'bg-rose-950/95 border-rose-400/50 text-rose-100'
        : toast.kind === 'warning'
          ? 'bg-amber-950/95 border-amber-400/50 text-amber-100'
          : 'bg-[#261647]/95 border-[#8B5CF6]/55 text-white';

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[90] w-[calc(100%-2rem)] max-w-md pointer-events-auto animate-screen-enter">
      <div className={`flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border shadow-2xl backdrop-blur-md text-sm font-semibold ${styles}`}>
        <span className="leading-relaxed">{toast.message}</span>
        <button
          type="button"
          onClick={onClose}
          className="p-1 text-white/70 hover:text-white shrink-0"
          aria-label="إغلاق"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export function MonitoringConsentModal({
  open,
  onAccept,
  onDecline,
}: {
  open: boolean;
  onAccept: () => void;
  onDecline: () => void;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl card-glass border border-[#FF3D81]/35 p-6 text-right animate-screen-enter">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-2xl btn-gradient-primary flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-white">موافقة الأمان والمراقبة الذكية</h2>
            <p className="text-xs text-white/65">قبل أول مكالمة فيديو أو شات أونلاين</p>
          </div>
        </div>

        <div className="space-y-2.5 text-sm text-white/85 leading-relaxed mb-5">
          <p>• الكاميرا والشات في الأونلاين متراقبين تلقائياً بالذكاء الاصطناعي لحماية اللاعبين.</p>
          <p>• إحنا <span className="text-white font-bold">مبنسجلش</span> أي مكالمات، والفيديو بتاع التانيين بيكون مغبّش لحد ما تضغط «إظهار».</p>
          <p>• الأونلاين للكبار <span className="text-[#FF3D81] font-bold">18+ فقط</span>، وأي محاولة تعرّي أو إساءة أو اشتباه بوجود طفل بيتقطع فيها الاتصال فوراً.</p>
          <p>• في حال الاشتباه، بيتم فحص لقطة واحدة فقط ومراجعتها مع الإدارة. اللاعب المحترم بياخد <span className="text-amber-300 font-bold">العملة الذهبية</span> بعد 5 ألعاب نظيفة، ولو خالف القواعد بياخد <span className="text-rose-300 font-bold">العملة السوداء</span>.</p>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onAccept}
            className="w-full h-12 rounded-full btn-gradient-primary font-bold text-white transition active:scale-[0.98]"
          >
            أوافق وأؤكد إني 18+
          </button>
          <button
            type="button"
            onClick={onDecline}
            className="w-full h-12 rounded-full card-glass text-white/80 hover:text-white font-semibold transition active:scale-[0.98]"
          >
            رجوع
          </button>
        </div>
      </div>
    </div>
  );
}

export function CameraWarningModal({
  open,
  onAccept,
  onBack,
}: {
  open: boolean;
  onAccept: () => void;
  onBack: () => void;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[85] bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-3xl card-glass border border-amber-400/50 p-6 text-center animate-screen-enter shadow-[0_0_45px_-10px_rgba(245,158,11,0.45)]">
        <div className="w-16 h-16 rounded-full bg-amber-500/20 border border-amber-400/50 flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-9 h-9 text-amber-300" />
        </div>
        <h2 className="text-lg font-black text-white mb-2">تنبيه قبل فتح الكاميرا</h2>
        <p className="text-sm text-white/90 font-bold leading-relaxed mb-6">
          خد بالك، ممكن حد يصورك بموبايل تاني. ما تقولش ولا تعمل حاجة ما تحبش تتسجل
        </p>
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onAccept}
            className="w-full h-12 rounded-full btn-gradient-primary font-extrabold text-sm text-white transition active:scale-[0.98]"
          >
            موافق
          </button>
          <button
            type="button"
            onClick={onBack}
            className="w-full h-12 rounded-full card-glass border border-white/15 font-bold text-sm text-white/85 hover:text-white transition active:scale-[0.98]"
          >
            رجوع
          </button>
        </div>
      </div>
    </div>
  );
}

export function LeaveConfirmModal({
  open,
  title = 'هل تريد المغادرة؟',
  message = 'لو خرجت دلوقتي هتطلع من الغرفة أو الدور الحالي.',
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title?: string;
  message?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[94] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-sm rounded-3xl card-glass border border-[#FF3D81]/40 p-6 text-center animate-screen-enter shadow-[0_0_50px_-12px_rgba(255,61,129,0.45)]"
        onClick={(e) => e.stopPropagation()}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="leave-confirm-title"
      >
        <div className="w-16 h-16 rounded-full bg-rose-500/20 border border-rose-400/45 flex items-center justify-center mx-auto mb-4">
          <LogOut className="w-8 h-8 text-rose-300" />
        </div>
        <h2 id="leave-confirm-title" className="text-xl font-black text-white mb-2">
          {title}
        </h2>
        <p className="text-sm text-white/80 leading-relaxed mb-6">{message}</p>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="h-12 rounded-full card-glass border border-white/15 font-extrabold text-sm text-white/90 hover:text-white hover:bg-white/10 transition active:scale-[0.98]"
          >
            إلغاء
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="h-12 rounded-full bg-rose-600 hover:bg-rose-500 font-extrabold text-sm text-white shadow-[0_8px_24px_-6px_rgba(225,29,72,0.65)] transition active:scale-[0.98]"
          >
            تأكيد
          </button>
        </div>
      </div>
    </div>
  );
}

export function StrikeWarningModal({
  warning,
  onClose,
}: {
  warning: {
    action: 'warning' | 'skip_turn';
    count: number;
    messageAr: string;
  } | null;
  onClose: () => void;
}) {
  if (!warning) return null;
  const isTurnSkip = warning.action === 'skip_turn';

  return (
    <div className="fixed inset-0 z-[92] bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div
        className={`w-full max-w-sm rounded-3xl card-glass p-6 text-center animate-screen-enter border ${
          isTurnSkip ? 'border-rose-500/70 shadow-[0_0_50px_-10px_rgba(244,63,94,0.55)]' : 'border-amber-400/70 shadow-[0_0_50px_-10px_rgba(245,158,11,0.55)]'
        }`}
      >
        <div
          className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 ${
            isTurnSkip ? 'bg-rose-500/25 text-rose-300' : 'bg-amber-500/25 text-amber-300'
          }`}
        >
          <ShieldAlert className="w-11 h-11" />
        </div>
        <span
          className={`inline-block text-xs font-black px-3 py-1 rounded-full mb-2 tabular-nums ${
            isTurnSkip ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-500/20 text-amber-200'
          }`}
        >
          مخالفة {warning.count} من 3
        </span>
        <h2 className="text-xl font-black text-white mb-2">
          {isTurnSkip ? 'تم استبعادك من الدور' : 'تحذير من نظام المراقبة'}
        </h2>
        <p className="text-sm text-white/85 leading-relaxed mb-6">{warning.messageAr}</p>
        <button
          type="button"
          onClick={onClose}
          className="w-full h-12 rounded-full btn-gradient-primary font-extrabold text-sm text-white active:scale-[0.98]"
        >
          فهمت وملتزم
        </button>
      </div>
    </div>
  );
}

export function AntiCaptureShield({
  active,
  children,
}: {
  active: boolean;
  children: React.ReactNode;
}) {
  const [shielded, setShielded] = React.useState(false);

  React.useEffect(() => {
    if (!active) {
      setShielded(false);
      return;
    }

    const triggerBriefly = () => {
      setShielded(true);
      window.setTimeout(() => setShielded(false), 2600);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === 'PrintScreen' ||
        ((e.metaKey || e.ctrlKey) && e.shiftKey && ['3', '4', '5', 's', 'S'].includes(e.key)) ||
        ((e.metaKey || e.ctrlKey) && ['p', 'P'].includes(e.key))
      ) {
        e.preventDefault();
        triggerBriefly();
      }
    };

    const onVisibility = () => {
      if (document.hidden) setShielded(true);
      else setShielded(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyDown);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyDown);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [active]);

  if (!active) return <>{children}</>;

  return (
    <div
      className="relative flex flex-col flex-1 min-h-full select-none"
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className={`flex flex-col flex-1 min-h-full transition duration-150 ${shielded ? 'blur-2xl opacity-20' : ''}`}>
        {children}
      </div>

      {shielded && (
        <div className="fixed inset-0 z-[95] bg-[#0B0416]/95 flex flex-col items-center justify-center p-6 text-center">
          <ShieldAlert className="w-14 h-14 text-[#FF3D81] mb-4" />
          <h3 className="text-xl font-black text-white mb-2">تم حماية الشاشة</h3>
          <p className="text-sm text-white/75 max-w-xs leading-relaxed">
            التصوير أو تسجيل الشاشة ممنوع في الأونلاين للحفاظ على خصوصية اللاعبين.
          </p>
        </div>
      )}
    </div>
  );
}

export function SettingsDrawer({
  open,
  onClose,
  muted,
  onToggleMuted,
  vibrationEnabled,
  onToggleVibration,
  isAdmin,
  onOpenAdmin,
  onOpenModerationPreview,
  blockedCount,
  onOpenFriends,
}: {
  open: boolean;
  onClose: () => void;
  muted: boolean;
  onToggleMuted: () => void;
  vibrationEnabled: boolean;
  onToggleVibration: () => void;
  isAdmin: boolean;
  onOpenAdmin: () => void;
  onOpenModerationPreview: (target: 'suspended' | 'banned') => void;
  blockedCount: number;
  onOpenFriends: () => void;
}) {
  if (!open) return null;

  const SwitchToggle = ({ checked }: { checked: boolean }) => (
    <span
      aria-hidden="true"
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors duration-200 ${
        checked
          ? 'bg-gradient-to-l from-[#FF3D81] to-[#8B5CF6] border-white/20 shadow-[0_0_16px_rgba(255,61,129,0.45)]'
          : 'bg-white/10 border-white/15'
      }`}
    >
      <span
        className={`inline-block h-5 w-5 rounded-full bg-white shadow-md transition-transform duration-200 ${
          checked ? '-translate-x-1' : '-translate-x-6'
        }`}
      />
    </span>
  );

  return (
    <div
      className="fixed inset-0 z-[75] bg-black/75 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[88vh] overflow-y-auto rounded-t-[32px] sm:rounded-[32px] bg-[#160A2B]/96 border border-white/15 shadow-[0_-20px_70px_-15px_rgba(139,92,246,0.35)] p-5 pb-7 animate-screen-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-12 h-1.5 bg-white/20 rounded-full mx-auto mb-4 sm:hidden" />

        {/* Header */}
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl btn-gradient-primary flex items-center justify-center shadow-lg shrink-0">
              <Settings className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white leading-tight">الإعدادات والأمان</h2>
              <p className="text-[11px] text-white/55 font-semibold">تحكم كامل في تجربتك وحمايتك</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-10 h-10 rounded-full bg-white/8 border border-white/12 flex items-center justify-center text-white/80 hover:text-white hover:bg-white/15 transition active:scale-95"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4">
          {/* Group 1: Audio & Haptics */}
          <div className="space-y-2">
            <p className="text-[11px] font-extrabold text-white/45 px-1">التجربة والتحكم</p>
            <div className="rounded-3xl bg-white/[0.045] border border-white/10 overflow-hidden divide-y divide-white/8">
              <button
                type="button"
                onClick={onToggleMuted}
                role="switch"
                aria-checked={!muted}
                className="w-full flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-white/5 transition"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-2xl flex items-center justify-center border transition ${
                      !muted
                        ? 'bg-[#FF3D81]/18 border-[#FF3D81]/35 text-[#FF7AB0]'
                        : 'bg-white/6 border-white/10 text-white/45'
                    }`}
                  >
                    {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                  </div>
                  <div className="text-right">
                    <p className="font-extrabold text-sm text-white">المؤثرات الصوتية</p>
                    <p className="text-[11px] text-white/50">{muted ? 'الصوت مكتوم حالياً' : 'أصوات التفاعل شغالة'}</p>
                  </div>
                </div>
                <SwitchToggle checked={!muted} />
              </button>

              <button
                type="button"
                onClick={onToggleVibration}
                role="switch"
                aria-checked={vibrationEnabled}
                className="w-full flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-white/5 transition"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-2xl flex items-center justify-center border transition ${
                      vibrationEnabled
                        ? 'bg-[#8B5CF6]/20 border-[#8B5CF6]/40 text-purple-200'
                        : 'bg-white/6 border-white/10 text-white/45'
                    }`}
                  >
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <div className="text-right">
                    <p className="font-extrabold text-sm text-white">الاهتزاز (Haptics)</p>
                    <p className="text-[11px] text-white/50">{vibrationEnabled ? 'نبضة خفيفة مع الأزرار' : 'مقفول حالياً'}</p>
                  </div>
                </div>
                <SwitchToggle checked={vibrationEnabled} />
              </button>
            </div>
          </div>

          {/* Group 2: Friends & Privacy */}
          <div className="space-y-2">
            <p className="text-[11px] font-extrabold text-white/45 px-1">الخصوصية والأصدقاء</p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenFriends();
              }}
              className="w-full rounded-3xl bg-white/[0.045] border border-white/10 hover:bg-white/8 flex items-center justify-between gap-3 px-4 py-3.5 transition active:scale-[0.99]"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-sky-500/18 border border-sky-400/30 flex items-center justify-center text-sky-300">
                  <Users className="w-5 h-5" />
                </div>
                <div className="text-right">
                  <p className="font-extrabold text-sm text-white">الأصدقاء والمحظورين</p>
                  <p className="text-[11px] text-white/50 tabular-nums">
                    {blockedCount > 0 ? `${blockedCount} حساب محظور حالياً` : 'مفيش حسابات محظورة'}
                  </p>
                </div>
              </div>
              <ChevronLeft className="w-5 h-5 text-white/45" />
            </button>
          </div>

          {/* Group 3: Fair AI & Reputation Coins */}
          <div className="space-y-2">
            <p className="text-[11px] font-extrabold text-white/45 px-1">العملات والمراقبة العادلة</p>
            <div className="rounded-3xl bg-gradient-to-br from-amber-500/10 via-white/[0.04] to-rose-500/8 border border-white/12 p-4 space-y-3">
              <div className="flex items-start gap-3">
                <GoldenCoinBadge size="sm" variant="gold" className="mt-0.5" />
                <p className="text-xs text-white/85 leading-relaxed">
                  <span className="font-extrabold text-amber-200">العملة الذهبية:</span> بتاخدها تلقائياً بعد 5 ألعاب نظيفة بدون مخالفات.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <GoldenCoinBadge size="sm" variant="black" className="mt-0.5" />
                <p className="text-xs text-white/80 leading-relaxed">
                  <span className="font-extrabold text-rose-300">العملة السوداء:</span> تظهر فقط عند ثبوت مخالفة حقيقية، ومفيش قفل دائم بدون مراجعة بشرية.
                </p>
              </div>
              <div className="pt-2 border-t border-white/10 flex items-center gap-2 text-[11px] text-emerald-200/85 font-semibold">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>الذكاء الاصطناعي بيفهم الهزار المصري ومبيقفلش حد ظلم.</span>
              </div>
            </div>
          </div>

          {/* Offline Bank Pill */}
          <div className="px-4 py-3 rounded-2xl bg-white/[0.035] border border-white/8 flex items-center justify-between text-xs text-white/60">
            <span>أسئلة أوفلاين محفوظة بدون نت</span>
            <span className="font-black text-white tabular-nums">330+ بطاقة</span>
          </div>

          {/* Admin Section (Admin Only) */}
          {isAdmin && (
            <div className="space-y-2 pt-2 border-t border-white/10">
              <p className="text-[11px] font-extrabold text-[#FF85B3] px-1">أدوات الإدارة</p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAdmin();
                }}
                className="w-full flex items-center justify-between px-4 py-3.5 rounded-3xl bg-[#FF3D81]/16 border border-[#FF3D81]/45 hover:bg-[#FF3D81]/24 transition"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#FF3D81]/25 flex items-center justify-center">
                    <ShieldAlert className="w-5 h-5 text-[#FF85B3]" />
                  </div>
                  <div className="text-right">
                    <span className="font-extrabold text-sm text-white block">لوحة الأدمن والمراجعة</span>
                    <span className="text-[11px] text-pink-200/75">مراجعة البلاغات والحسابات والاعتراضات</span>
                  </div>
                </div>
                <ChevronLeft className="w-5 h-5 text-pink-200" />
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenModerationPreview('suspended');
                  }}
                  className="py-2.5 rounded-2xl bg-amber-500/12 border border-amber-400/25 text-amber-200 text-xs font-bold hover:bg-amber-500/20 transition"
                >
                  معاينة إيقاف 3 أيام
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenModerationPreview('banned');
                  }}
                  className="py-2.5 rounded-2xl bg-rose-500/12 border border-rose-400/25 text-rose-200 text-xs font-bold hover:bg-rose-500/20 transition"
                >
                  معاينة حساب مقفول
                </button>
              </div>
            </div>
          )}

          <p className="text-center text-[11px] text-white/35 pt-1 font-semibold">
            مفيش هروب • حماية ذكية وعادلة للجميع
          </p>
        </div>
      </div>
    </div>
  );
}

export function ScoreboardModal({
  open,
  onClose,
  title,
  entries,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  entries: Array<{ id: string; name: string; color: string; score: number; photoUrl?: string; showCoin?: boolean; coin?: 'none' | 'gold' | 'black' }>;
}) {
  if (!open) return null;
  const sorted = [...entries].sort((a, b) => b.score - a.score);

  return (
    <div className="fixed inset-0 z-[75] bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-t-3xl sm:rounded-3xl card-glass border border-white/15 p-5 animate-screen-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg font-extrabold text-white">{title}</h2>
          </div>
          <button type="button" onClick={onClose} className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-white/80 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5 max-h-80 overflow-y-auto">
          {sorted.map((p, idx) => (
            <div key={p.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl bg-white/5">
              <div className="flex items-center gap-3 min-w-0">
                <span className={`w-6 text-center text-sm font-black tabular-nums ${idx === 0 ? 'text-amber-300' : 'text-white/55'}`}>
                  {idx + 1}
                </span>
                <PlayerAvatar name={p.name} color={p.color} photoUrl={p.photoUrl} size="xs" showCoin={p.showCoin} coin={p.coin} />
                <span className="font-bold text-sm truncate">{p.name}</span>
              </div>
              <span className="text-sm font-extrabold text-[#FF3D81] tabular-nums shrink-0">{p.score} نقطة</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message || 'حصل خطأ غير متوقع.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen app-bg flex items-center justify-center p-6 text-center" dir="rtl">
          <div className="max-w-sm w-full card-glass rounded-3xl p-6">
            <h2 className="text-xl font-extrabold text-white mb-2">حصل خطأ بسيط</h2>
            <p className="text-sm text-white/70 mb-5 leading-relaxed">
              جرّب إعادة تحميل الصفحة أو كمل اللعب أوفلاين.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full h-12 rounded-full btn-gradient-primary font-bold text-white"
            >
              إعادة التحميل
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
