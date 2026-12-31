import React from 'react';
import { Plus, Check, ShieldAlert, Ban } from 'lucide-react';
import {
  GENDER_LABEL,
  GenderType,
  UserProfile,
  ViewedProfileData,
} from '../types';
import { AppHeader, GoldenCoinBadge, PlayerAvatar, ReputationCoinBadge } from '../components/SharedUI';
import { getReputationCoin } from '../utils/feedback';

async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('READ_ERROR'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('IMG_ERROR'));
      img.onload = () => {
        const size = 128;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('CANVAS_ERROR'));
        const minDim = Math.min(img.width, img.height);
        const sx = (img.width - minDim) / 2;
        const sy = (img.height - minDim) / 2;
        ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function SignupScreen({
  profile,
  isSignedIn,
  onGoogleLogin,
  onComplete,
  onSkipToOffline,
}: {
  profile: UserProfile | null;
  isSignedIn: boolean;
  onGoogleLogin: () => void;
  onComplete: (data: {
    displayName: string;
    gender: GenderType;
    bio: string;
    photoUrl?: string;
    isAdult18: boolean;
  }) => Promise<void>;
  onSkipToOffline: () => void;
}) {
  const [name, setName] = React.useState(profile?.displayName || '');
  const [gender, setGender] = React.useState<GenderType>(profile?.gender || 'male');
  const [bio, setBio] = React.useState(profile?.bio || '');
  const [photoUrl, setPhotoUrl] = React.useState<string | undefined>(profile?.photoUrl);
  const [isAdult18, setIsAdult18] = React.useState<boolean | null>(
    typeof profile?.isAdult18 === 'boolean' ? profile.isAdult18 : null,
  );
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const fileRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (profile) {
      if (!name) setName(profile.displayName || '');
      if (!photoUrl && profile.photoUrl) setPhotoUrl(profile.photoUrl);
      if (profile.gender) setGender(profile.gender);
      if (profile.bio) setBio(profile.bio);
      if (typeof profile.isAdult18 === 'boolean') setIsAdult18(profile.isAdult18);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.uid]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setPhotoUrl(dataUrl);
      setError(null);
    } catch {
      setError('تعذر قراءة الصورة، جرب صورة تانية.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setError('اكتب اسمك الأول.');
      return;
    }
    if (isAdult18 === null) {
      setError('أكد سنك الأول عشان نظبطلك الأقسام المناسبة.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onComplete({
        displayName: cleanName.slice(0, 50),
        gender,
        bio: bio.trim().slice(0, 200),
        photoUrl,
        isAdult18,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col min-h-full px-5 pt-6 pb-6 safe-pb max-w-md w-full mx-auto">
      {/* Header matching 15-signup_7629ee40.png */}
      <div className="text-center mb-4">
        <h1 className="text-3xl font-black text-white tracking-tight">أهلاً بيك</h1>
        <p className="text-sm text-white/65 font-medium mt-1">اعمل حسابك وابدأ اللعب</p>
      </div>

      {/* White Google Sign-In Pill Button */}
      <button
        type="button"
        onClick={onGoogleLogin}
        className="w-full h-13 rounded-full bg-white text-[#140926] font-extrabold text-sm flex items-center justify-center gap-3 shadow-lg mb-5 transition active:scale-[0.98]"
      >
        <span className="w-6 h-6 rounded-full bg-[#140926]/8 flex items-center justify-center font-black text-base text-[#140926]">
          G
        </span>
        <span>{isSignedIn ? 'متصل بحساب جوجل ✓' : 'تسجيل الدخول بجوجل'}</span>
      </button>

      <form onSubmit={handleSubmit} className="flex-1 flex flex-col">
        {/* Avatar Picker */}
        <div className="flex flex-col items-center mb-5">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="w-24 h-24 rounded-full flex items-center justify-center overflow-hidden shadow-[0_14px_34px_-10px_rgba(99,102,241,0.65)] transition active:scale-95 mb-2 border border-white/20"
            style={{
              background: photoUrl
                ? undefined
                : 'linear-gradient(135deg, #2BC8D9 0%, #6366F1 60%, #8B5CF6 100%)',
            }}
          >
            {photoUrl ? (
              <img src={photoUrl} alt="صورتك" className="w-full h-full object-cover" />
            ) : (
              <Plus className="w-10 h-10 text-white stroke-[2.5]" />
            )}
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="text-xs font-extrabold text-[#FF7AB0] bg-[#FF3D81]/15 px-3.5 py-1 rounded-full hover:bg-[#FF3D81]/25 transition"
            >
              {photoUrl ? 'غيّر الصورة' : 'ضيف صورة البروفايل (اختياري)'}
            </button>
            {photoUrl && (
              <button
                type="button"
                onClick={() => setPhotoUrl(undefined)}
                className="text-xs font-bold text-white/60 hover:text-rose-300 px-2.5 py-1 rounded-full bg-white/5 transition"
              >
                إزالة
              </button>
            )}
          </div>
        </div>

        {/* Name */}
        <label className="text-xs font-extrabold text-white/90 mb-1.5">اسمك</label>
        <input
          type="text"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (error) setError(null);
          }}
          placeholder="اكتب اسمك"
          maxLength={40}
          className="w-full h-12 px-4 rounded-full bg-[#1C1132] border border-white/12 text-white placeholder:text-white/40 text-sm font-semibold focus:outline-none focus:border-[#FF3D81] mb-4"
        />

        {/* Gender */}
        <label className="text-xs font-extrabold text-white/90 mb-1.5">النوع</label>
        <div className="grid grid-cols-2 gap-3 mb-4">
          <button
            type="button"
            onClick={() => setGender('male')}
            className={`h-12 rounded-full font-extrabold text-sm transition active:scale-[0.98] ${
              gender === 'male'
                ? 'btn-gradient-primary text-white'
                : 'card-glass text-white/80 hover:text-white'
            }`}
          >
            ذكر
          </button>
          <button
            type="button"
            onClick={() => setGender('female')}
            className={`h-12 rounded-full font-extrabold text-sm transition active:scale-[0.98] ${
              gender === 'female'
                ? 'btn-gradient-primary text-white'
                : 'card-glass text-white/80 hover:text-white'
            }`}
          >
            أنثى
          </button>
        </div>

        {/* Bio / Expression */}
        <label className="text-xs font-extrabold text-white/90 mb-1.5">تعبير</label>
        <textarea
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="اكتب حاجة تعبّر عنك"
          maxLength={180}
          rows={2}
          className="w-full rounded-3xl bg-[#1C1132] border border-white/12 px-4 py-3 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#FF3D81] resize-none mb-4"
        />

        {/* Age Confirmation */}
        <label className="text-xs font-extrabold text-white/90 mb-1.5">تأكيد السن</label>
        <div className="grid grid-cols-2 gap-2.5 mb-3">
          <button
            type="button"
            onClick={() => {
              setIsAdult18(true);
              setError(null);
            }}
            className={`h-11 rounded-2xl text-xs font-extrabold flex items-center justify-center gap-1.5 border transition ${
              isAdult18 === true
                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                : 'card-glass border-white/10 text-white/75'
            }`}
          >
            {isAdult18 === true && <Check className="w-3.5 h-3.5" />}
            <span>18 سنة أو أكتر</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setIsAdult18(false);
              setError(null);
            }}
            className={`h-11 rounded-2xl text-xs font-extrabold flex items-center justify-center gap-1.5 border transition ${
              isAdult18 === false
                ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                : 'card-glass border-white/10 text-white/75'
            }`}
          >
            {isAdult18 === false && <Check className="w-3.5 h-3.5" />}
            <span>أقل من 18</span>
          </button>
        </div>

        <p className="text-[11px] text-white/50 text-center mb-3 leading-relaxed">
          أقسام 18+ والأونلاين للكبار فقط — الأوفلاين مفتوح للجميع بالأقسام العادية والمحرجة.
        </p>

        {error && (
          <p className="text-xs font-bold text-rose-300 text-center mb-2">{error}</p>
        )}

        <div className="mt-auto space-y-2 pt-1">
          <button
            type="submit"
            disabled={saving}
            className="w-full h-14 rounded-full btn-gradient-primary font-extrabold text-base text-white transition active:scale-[0.98] disabled:opacity-50"
          >
            {saving ? 'جاري الحفظ...' : 'يلا بينا'}
          </button>
          <button
            type="button"
            onClick={onSkipToOffline}
            className="w-full py-2 text-xs font-bold text-white/55 hover:text-white transition"
          >
            دخول سريع للأوفلاين
          </button>
        </div>
      </form>
    </div>
  );
}

export function ViewProfileScreen({
  player,
  isFriend,
  onAddFriend,
  onInviteToPlay,
  onReport,
  onBlock,
  onBack,
  onOpenSettings,
}: {
  player: ViewedProfileData;
  isFriend: boolean;
  onAddFriend: () => Promise<void>;
  onInviteToPlay: () => Promise<void>;
  onReport: () => void;
  onBlock: () => Promise<void>;
  onBack: () => void;
  onOpenSettings: () => void;
}) {
  const [busy, setBusy] = React.useState(false);

  return (
    <div className="flex flex-col min-h-full">
      <AppHeader
        title="البروفايل"
        onBack={onBack}
        onOpenSettings={onOpenSettings}
      />

      {/* Layout matching 16-view_dae408bd.png */}
      <div className="flex-1 flex flex-col px-5 pt-6 pb-8 max-w-md w-full mx-auto text-center">
        <div className="flex flex-col items-center mb-5">
          <PlayerAvatar
            name={player.displayName}
            color={player.avatarColor}
            photoUrl={player.photoUrl}
            size="xl"
            coin={getReputationCoin(player)}
            isOnline={player.isOnline}
            className="mb-4"
          />

          <div className="flex items-center justify-center gap-2 mb-2">
            <h2 className="text-3xl font-black text-white">{player.displayName}</h2>
            <ReputationCoinBadge coin={getReputationCoin(player)} size="sm" />
          </div>

          {getReputationCoin(player) === 'black' && (
            <span className="mb-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-900/90 border border-rose-500/50 text-rose-300 text-[11px] font-extrabold">
              <GoldenCoinBadge size="xs" variant="black" />
              <span>العملة السوداء — سجل مخالفات</span>
            </span>
          )}
          {getReputationCoin(player) === 'gold' && (
            <span className="mb-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/18 border border-amber-400/40 text-amber-200 text-[11px] font-extrabold">
              <GoldenCoinBadge size="xs" variant="gold" />
              <span>عملة الاحترام الذهبية</span>
            </span>
          )}

          {player.gender && (
            <span className="inline-block px-4 py-1 rounded-full bg-[#FF3D81]/18 text-[#FF85B3] text-xs font-extrabold">
              {GENDER_LABEL[player.gender]}
            </span>
          )}
        </div>

        {/* Expression / Bio Card */}
        <div className="card-glass rounded-3xl p-6 border border-white/10 mb-8">
          <p className="text-xs text-white/55 font-bold mb-2">تعبير</p>
          <p className="text-base sm:text-lg font-bold text-white leading-relaxed">
            {player.bio?.trim() || 'بحب الضحك والصراحة.. وبحب اللعب المحترم!'}
          </p>
        </div>

        <div className="mt-auto space-y-3">
          <button
            type="button"
            disabled={isFriend || busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onAddFriend();
              } finally {
                setBusy(false);
              }
            }}
            className="w-full h-14 rounded-full btn-gradient-primary font-extrabold text-base text-white transition active:scale-[0.98] disabled:opacity-55"
          >
            {isFriend ? 'أصحاب بالفعل ✓' : 'إضافة صديق'}
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onInviteToPlay();
              } finally {
                setBusy(false);
              }
            }}
            className="w-full h-14 rounded-full card-glass border border-white/15 font-extrabold text-base text-white hover:bg-white/10 transition active:scale-[0.98]"
          >
            دعوة للعب
          </button>

          <div className="flex items-center justify-center gap-4 pt-2 text-sm font-bold">
            <button
              type="button"
              onClick={onReport}
              className="text-white/65 hover:text-rose-300 flex items-center gap-1 transition"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>إبلاغ</span>
            </button>
            <span className="text-white/25">|</span>
            <button
              type="button"
              onClick={onBlock}
              className="text-white/65 hover:text-rose-400 flex items-center gap-1 transition"
            >
              <Ban className="w-3.5 h-3.5" />
              <span>حظر</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
