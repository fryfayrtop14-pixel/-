import React from 'react';
import {
  Copy,
  Check,
  Search,
  Users,
  ShieldAlert,
  LogOut,
  ArrowRight,
  ArrowLeft,
  Settings,
  Camera,
} from 'lucide-react';
import {
  AVATAR_COLORS,
  FriendEntry,
  FriendRequest,
  GameInvite,
  GOLD_COIN_MIN_GAMES,
  PlayerCodeLookup,
  UserProfile,
} from '../types';
import { AppHeader, GoldenCoinBadge, PlayerAvatar, ReputationCoinBadge } from '../components/SharedUI';
import { compressImageToDataUrl, getReputationCoin } from '../utils/feedback';

export function ProfileScreen({
  profile,
  isSignedIn,
  isAdmin,
  friendsCount,
  onlineFriendsCount = 0,
  onGoogleLogin,
  onSignOut,
  onSaveProfile,
  onChangePhoto,
  onRemovePhoto,
  onOpenFriends,
  onOpenInvite,
  onOpenAdmin,
  onBack,
  onOpenSettings,
  onCopyId,
}: {
  profile: UserProfile | null;
  isSignedIn: boolean;
  isAdmin: boolean;
  friendsCount?: number;
  onlineFriendsCount?: number;
  onGoogleLogin: () => void;
  onSignOut: () => void;
  onSaveProfile: (name: string, color: string, bio?: string) => void;
  onChangePhoto?: (photoDataUrl: string) => Promise<void> | void;
  onRemovePhoto?: () => void;
  onOpenFriends: () => void;
  onOpenInvite: () => void;
  onOpenAdmin: () => void;
  onBack: () => void;
  onOpenSettings: () => void;
  onCopyId: (code: string) => void;
}) {
  const [editing, setEditing] = React.useState(false);
  const [draftName, setDraftName] = React.useState(profile?.displayName || '');
  const [draftColor, setDraftColor] = React.useState(profile?.avatarColor || AVATAR_COLORS[0]);
  const [draftBio, setDraftBio] = React.useState(profile?.bio || '');
  const [copied, setCopied] = React.useState(false);
  const [uploadingPhoto, setUploadingPhoto] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const handlePhotoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onChangePhoto) return;
    setUploadingPhoto(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      await onChangePhoto(dataUrl);
    } finally {
      setUploadingPhoto(false);
    }
  };

  React.useEffect(() => {
    if (profile) {
      setDraftName(profile.displayName);
      setDraftColor(profile.avatarColor);
      setDraftBio(profile.bio || '');
    }
  }, [profile]);

  if (!isSignedIn || !profile) {
    return (
      <div className="flex flex-col min-h-full">
        <AppHeader title="بروفايلي" onBack={onBack} onOpenSettings={onOpenSettings} />
        <div className="flex-1 flex flex-col items-center justify-center px-6 text-center max-w-md mx-auto">
          <div className="w-24 h-24 rounded-full card-glass flex items-center justify-center mb-5 border border-[#FF3D81]/40">
            <Users className="w-10 h-10 text-[#FF3D81]" />
          </div>
          <h2 className="text-2xl font-black text-white mb-2">سجّل دخولك بجوجل</h2>
          <p className="text-sm text-white/70 leading-relaxed mb-6">
            اعمل بروفايلك الخاص بـ ID لا يتكرر، ضيف صحابك، العب أونلاين بالشات والكاميرا، وخد العملة الذهبية جنب صورتك كل ما تكون لاعب محترم.
          </p>
          <button
            type="button"
            onClick={onGoogleLogin}
            className="w-full h-14 rounded-full btn-gradient-primary font-extrabold text-base text-white flex items-center justify-center gap-3 transition active:scale-[0.98]"
          >
            <span>تسجيل الدخول بجوجل</span>
          </button>
        </div>
      </div>
    );
  }

  const displayFriendsCount =
    typeof friendsCount === 'number' ? friendsCount : profile.friendsCount || 0;

  const handleCopy = () => {
    onCopyId(profile.playerCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="flex flex-col min-h-full">
      {/* Gradient Cover Banner matching attached screenshot */}
      <div
        className="relative h-44 rounded-b-[32px] px-4 pt-4 shrink-0"
        style={{
          background: 'linear-gradient(135deg, #FF3D81 0%, #B84CF2 52%, #5D7DF8 100%)',
        }}
      >
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            aria-label="رجوع"
            className="w-11 h-11 rounded-full bg-white/18 backdrop-blur-md flex items-center justify-center text-white hover:bg-white/25 transition active:scale-95"
          >
            <ArrowRight className="w-5 h-5" />
          </button>

          <h1 className="text-xl font-black text-white tracking-tight">بروفايلي</h1>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="الإعدادات"
            className="w-11 h-11 rounded-full bg-white/18 backdrop-blur-md flex items-center justify-center text-white hover:bg-white/25 transition active:scale-95"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col px-5 pb-6 max-w-md w-full mx-auto">
        {/* Overlapping Circular Avatar (tap to change photo, optional photo or initial) */}
        <div className="flex flex-col items-center text-center -mt-14 mb-5 relative z-10">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoPick}
            className="hidden"
          />
          <div className="relative p-1 rounded-full bg-[#130724] shadow-2xl mb-3">
            <PlayerAvatar
              name={editing ? draftName || profile.displayName : profile.displayName}
              color={editing ? draftColor : profile.avatarColor}
              photoUrl={profile.photoUrl}
              size="xl"
              coin={getReputationCoin(profile)}
              onClick={onChangePhoto ? () => fileInputRef.current?.click() : undefined}
            />
            {onChangePhoto && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingPhoto}
                aria-label="تغيير صورة البروفايل"
                className="absolute bottom-1 right-1 w-8 h-8 rounded-full btn-gradient-primary border-2 border-[#130724] flex items-center justify-center text-white shadow-lg active:scale-95 transition disabled:opacity-60"
              >
                <Camera className="w-4 h-4" />
              </button>
            )}
          </div>

          {editing ? (
            <div className="w-full space-y-3 mt-1">
              <div className="flex items-center justify-center gap-3">
                {onChangePhoto && (
                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-1.5 rounded-full bg-[#FF3D81]/20 border border-[#FF3D81]/50 text-[#FF85B3] text-xs font-extrabold hover:bg-[#FF3D81]/30 transition disabled:opacity-50"
                  >
                    {uploadingPhoto ? 'جاري الرفع...' : profile.photoUrl ? 'تغيير الصورة' : 'إضافة صورة'}
                  </button>
                )}
                {profile.photoUrl && onRemovePhoto && (
                  <button
                    type="button"
                    onClick={onRemovePhoto}
                    className="text-xs font-bold text-rose-300 hover:text-rose-200 underline"
                  >
                    مسح الصورة
                  </button>
                )}
              </div>
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                maxLength={32}
                placeholder="اسمك"
                className="w-full h-11 px-4 rounded-2xl bg-[#1C1132] border border-[#FF3D81]/60 text-white text-center font-bold focus:outline-none"
              />
              <textarea
                value={draftBio}
                onChange={(e) => setDraftBio(e.target.value)}
                maxLength={180}
                rows={2}
                placeholder="اكتب تعبير عن نفسك"
                className="w-full rounded-2xl bg-[#1C1132] border border-white/15 px-4 py-2.5 text-sm text-white text-center focus:outline-none focus:border-[#FF3D81] resize-none"
              />
              <div className="flex items-center justify-center gap-2 flex-wrap">
                {AVATAR_COLORS.slice(0, 7).map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => setDraftColor(col)}
                    className={`w-8 h-8 rounded-full transition ${draftColor === col ? 'ring-2 ring-white scale-110' : 'opacity-70'}`}
                    style={{ backgroundColor: col }}
                    aria-label="اختيار لون الصورة"
                  />
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              {(() => {
                const coin = getReputationCoin(profile);
                const remaining = Math.max(0, GOLD_COIN_MIN_GAMES - (profile.gamesPlayed || 0));
                return (
                  <>
                    <div className="flex items-center justify-center gap-2">
                      <h2 className="text-3xl font-black text-white">{profile.displayName}</h2>
                      <ReputationCoinBadge coin={coin} size="sm" />
                    </div>
                    {coin === 'gold' && (
                      <span className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-500/18 border border-amber-400/40 text-amber-200 text-xs font-extrabold">
                        <GoldenCoinBadge size="xs" variant="gold" />
                        <span>عملة الاحترام الذهبية</span>
                      </span>
                    )}
                    {coin === 'black' && (
                      <span className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-zinc-900/90 border border-rose-500/50 text-rose-300 text-xs font-extrabold">
                        <GoldenCoinBadge size="xs" variant="black" />
                        <span>العملة السوداء — عليه مخالفات</span>
                      </span>
                    )}
                    {coin === 'none' && (
                      <span className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/8 border border-white/15 text-white/75 text-xs font-bold tabular-nums">
                        <span>باقي {remaining} {remaining === 1 ? 'لعبة' : 'ألعاب'} نظيفة على العملة الذهبية</span>
                      </span>
                    )}
                  </>
                );
              })()}
              {profile.gender && (
                <span className="mt-2 inline-block px-4 py-1 rounded-full bg-[#FF3D81]/18 text-[#FF85B3] text-xs font-extrabold">
                  {profile.gender === 'male' ? 'ذكر' : 'أنثى'}
                </span>
              )}
              {profile.bio && (
                <p className="text-sm text-white/70 font-semibold mt-2.5 max-w-xs leading-relaxed">
                  &ldquo;{profile.bio}&rdquo;
                </p>
              )}
            </div>
          )}
        </div>

        {/* Combined 3-column Stats Card matching attached screenshot */}
        <div className="card-glass rounded-3xl py-4 px-2 grid grid-cols-3 text-center mb-3.5 border border-white/10">
          <div>
            <p className="text-2xl font-black text-white tabular-nums">{profile.gamesPlayed}</p>
            <p className="text-xs text-white/60 font-semibold mt-0.5">لعبة</p>
          </div>
          <button
            type="button"
            onClick={onOpenFriends}
            className="border-x border-white/10 hover:bg-white/5 transition"
          >
            <p className="text-2xl font-black text-white tabular-nums">{displayFriendsCount}</p>
            <p className="text-xs text-white/60 font-semibold mt-0.5">صاحب</p>
          </button>
          <div>
            <p className="text-2xl font-black text-white tabular-nums">{profile.daresCompleted}</p>
            <p className="text-xs text-white/60 font-semibold mt-0.5">عقاب</p>
          </div>
        </div>

        {/* Unique Player ID Card matching attached screenshot */}
        <div className="card-glass rounded-3xl p-4 mb-3.5 flex items-center justify-between gap-3 border border-white/10">
          <div className="text-right">
            <p className="text-[11px] text-white/55 font-semibold mb-0.5">الـ ID بتاعي</p>
            <p className="text-2xl font-black text-white tracking-wide tabular-nums" dir="ltr">
              {profile.playerCode}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="h-9 px-4 rounded-full bg-[#FF3D81]/20 hover:bg-[#FF3D81]/30 text-[#FF85B3] text-xs font-extrabold flex items-center gap-1.5 transition active:scale-95"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'اتنسخ' : 'نسخ'}</span>
          </button>
        </div>

        {/* Friends Row Card matching attached screenshot */}
        <button
          type="button"
          onClick={onOpenFriends}
          className="card-glass rounded-3xl p-4 mb-5 flex items-center justify-between gap-3 border border-white/10 hover:bg-white/10 transition active:scale-[0.99] text-right"
        >
          <div>
            <p className="text-base font-black text-white">أصدقائي</p>
            <p className="text-xs text-white/55 font-semibold mt-0.5 tabular-nums">
              {onlineFriendsCount} متصلين دلوقتي
            </p>
          </div>
          <ArrowLeft className="w-5 h-5 text-white/65" />
        </button>

        {/* Bottom Actions */}
        <div className="mt-auto space-y-2.5">
          {editing ? (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const clean = draftName.trim();
                  if (clean) {
                    onSaveProfile(clean, draftColor, draftBio.trim().slice(0, 180));
                    setEditing(false);
                  }
                }}
                className="h-14 rounded-full btn-gradient-primary font-extrabold text-sm text-white"
              >
                حفظ التعديل
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraftName(profile.displayName);
                  setDraftColor(profile.avatarColor);
                  setDraftBio(profile.bio || '');
                  setEditing(false);
                }}
                className="h-14 rounded-full card-glass font-bold text-sm text-white/80"
              >
                إلغاء
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="w-full h-14 rounded-full btn-gradient-primary font-extrabold text-base text-white transition active:scale-[0.98]"
            >
              تعديل البروفايل
            </button>
          )}

          <div className="flex items-center justify-center gap-4 pt-1">
            <button
              type="button"
              onClick={onOpenInvite}
              className="text-xs font-bold text-white/55 hover:text-white transition"
            >
              دعوة صاحب
            </button>
            {isAdmin && (
              <>
                <span className="text-white/25">|</span>
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="text-xs font-extrabold text-[#FF85B3] hover:text-[#FF3D81] flex items-center gap-1 transition"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>لوحة الأدمن</span>
                </button>
              </>
            )}
            <span className="text-white/25">|</span>
            <button
              type="button"
              onClick={onSignOut}
              className="text-xs font-bold text-white/45 hover:text-rose-300 flex items-center gap-1 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>خروج</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function InviteFriendScreen({
  incomingInvites,
  onSearchCode,
  onSendInvite,
  onRespondInvite,
  onJoinRoomByCode,
  onViewProfile,
  onBack,
  onOpenSettings,
}: {
  incomingInvites: GameInvite[];
  onSearchCode: (code: string) => Promise<PlayerCodeLookup | null>;
  onSendInvite: (target: PlayerCodeLookup) => Promise<void>;
  onRespondInvite: (invite: GameInvite, accept: boolean) => Promise<void>;
  onJoinRoomByCode?: (code: string) => Promise<void>;
  onViewProfile?: (target: PlayerCodeLookup) => void;
  onBack: () => void;
  onOpenSettings: () => void;
}) {
  const [codeInput, setCodeInput] = React.useState('');
  const [roomCodeInput, setRoomCodeInput] = React.useState('');
  const [joiningRoom, setJoiningRoom] = React.useState(false);
  const [searching, setSearching] = React.useState(false);
  const [found, setFound] = React.useState<PlayerCodeLookup | null>(null);
  const [notFound, setNotFound] = React.useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!codeInput.trim()) return;
    setSearching(true);
    setNotFound(false);
    const res = await onSearchCode(codeInput);
    setSearching(false);
    setFound(res);
    setNotFound(!res);
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomCodeInput.trim() || !onJoinRoomByCode) return;
    setJoiningRoom(true);
    try {
      await onJoinRoomByCode(roomCodeInput.trim());
    } finally {
      setJoiningRoom(false);
    }
  };

  return (
    <div className="flex flex-col min-h-full">
      <AppHeader title="بحث ودعوة" onBack={onBack} onOpenSettings={onOpenSettings} />

      <div className="flex-1 flex flex-col px-5 pt-3 pb-6 max-w-md w-full mx-auto">
        <p className="text-xs font-extrabold text-white/80 mb-2">بحث عن صديق بالـ ID</p>
        <form onSubmit={handleSearch} className="flex items-center gap-2.5 mb-4">
          <input
            type="text"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
            placeholder="#MO-77105"
            dir="ltr"
            className="flex-1 h-12 px-4 rounded-2xl bg-[#1C1132] border border-white/12 text-white text-center placeholder:text-white/40 text-sm font-bold focus:outline-none focus:border-[#FF3D81] tabular-nums"
          />
          <button
            type="submit"
            disabled={searching}
            className="h-12 px-5 rounded-2xl btn-gradient-primary text-sm font-extrabold text-white flex items-center gap-1.5 shrink-0 transition active:scale-95"
          >
            <Search className="w-4 h-4" />
            <span>بحث</span>
          </button>
        </form>

        {onJoinRoomByCode && (
          <div className="mb-5">
            <p className="text-xs font-extrabold text-white/80 mb-2">بحث عن غرفة بالكود</p>
            <form onSubmit={handleJoinRoom} className="flex items-center gap-2.5">
              <input
                type="text"
                value={roomCodeInput}
                onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                placeholder="مثال: 482915"
                dir="ltr"
                maxLength={10}
                className="flex-1 h-12 px-4 rounded-2xl bg-[#1C1132] border border-[#8B5CF6]/40 text-white text-center placeholder:text-white/40 text-sm font-bold focus:outline-none focus:border-[#8B5CF6] tabular-nums tracking-widest"
              />
              <button
                type="submit"
                disabled={joiningRoom || !roomCodeInput.trim()}
                className="h-12 px-5 rounded-2xl card-glass border border-[#8B5CF6]/60 text-sm font-extrabold text-white hover:bg-[#8B5CF6]/25 shrink-0 transition active:scale-95 disabled:opacity-45"
              >
                {joiningRoom ? '...' : 'دخول'}
              </button>
            </form>
          </div>
        )}

        {found && (
          <div className="card-glass rounded-3xl p-5 flex flex-col items-center text-center mb-6 border border-[#8B5CF6]/40">
            <PlayerAvatar
              name={found.displayName}
              color={found.avatarColor}
              photoUrl={found.photoUrl}
              size="lg"
              coin={getReputationCoin(found)}
              isOnline={found.isOnline}
              onClick={onViewProfile ? () => onViewProfile(found) : undefined}
              className="mb-3"
            />
            <button
              type="button"
              onClick={onViewProfile ? () => onViewProfile(found) : undefined}
              className="text-lg font-black text-white hover:text-[#FF85B3] transition"
            >
              {found.displayName}
            </button>
            <p className="text-xs text-white/55 font-bold mb-4 tabular-nums" dir="ltr">
              {found.playerCode}
            </p>
            <div className="w-full grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onSendInvite(found)}
                className="h-11 rounded-full btn-gradient-primary text-xs font-extrabold text-white transition active:scale-[0.98]"
              >
                ابعت دعوة
              </button>
              {onViewProfile && (
                <button
                  type="button"
                  onClick={() => onViewProfile(found)}
                  className="h-11 rounded-full card-glass text-xs font-bold text-white/90 hover:bg-white/10"
                >
                  عرض البروفايل
                </button>
              )}
            </div>
          </div>
        )}

        {notFound && (
          <div className="card-glass rounded-2xl p-4 text-center text-sm text-white/60 mb-6">
            مفيش لاعب بالـ ID ده — اتأكد من الكتابة (مثال: #AH-48213)
          </div>
        )}

        <h3 className="text-sm font-extrabold text-white mb-3">دعوات وصلتلك</h3>
        <div className="space-y-2.5 flex-1">
          {incomingInvites.map((inv) => (
            <div key={inv.id} className="card-glass rounded-2xl p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <PlayerAvatar
                  name={inv.fromName}
                  color={inv.fromColor || '#4EA8DE'}
                  size="sm"
                  coin={inv.fromCoin || (inv.fromBadge ? 'gold' : 'none')}
                />
                <div className="min-w-0">
                  <p className="font-bold text-sm text-white truncate">{inv.fromName}</p>
                  <p className="text-[11px] text-white/60">عايز يلعب معاك</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onRespondInvite(inv, true)}
                  className="px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 text-xs font-extrabold hover:bg-emerald-500/30"
                >
                  قبول
                </button>
                <button
                  type="button"
                  onClick={() => onRespondInvite(inv, false)}
                  className="px-3 py-1.5 rounded-xl bg-white/10 text-white/75 text-xs font-bold hover:bg-white/15"
                >
                  رفض
                </button>
              </div>
            </div>
          ))}
          {incomingInvites.length === 0 && (
            <p className="text-xs text-white/45 text-center py-6">مفيش دعوات جديدة دلوقتي</p>
          )}
        </div>

        <p className="text-[11px] text-white/45 text-center pt-4">
          مفيش محادثة ولا كاميرا غير بعد قبول الدعوة
        </p>
      </div>
    </div>
  );
}

export function FriendsScreen({
  friends,
  friendRequests,
  blockedIds,
  onAddByCode,
  onRespondRequest,
  onRemoveFriend,
  onBlockFriend,
  onUnblockUser,
  onPlayWithFriends,
  onJoinRoomByCode,
  onViewFriendProfile,
  onBack,
  onOpenSettings,
  activeRoomCode,
  onBackToRoom,
  onInviteToActiveRoom,
}: {
  friends: FriendEntry[];
  friendRequests: FriendRequest[];
  blockedIds: string[];
  onAddByCode: (code: string) => Promise<void>;
  onRespondRequest: (req: FriendRequest, accept: boolean) => Promise<void>;
  onRemoveFriend: (uid: string) => Promise<void>;
  onBlockFriend: (uid: string, name: string) => Promise<void>;
  onUnblockUser: (uid: string) => Promise<void>;
  onPlayWithFriends: (uids: string[]) => Promise<void>;
  onJoinRoomByCode?: (code: string) => Promise<void>;
  onViewFriendProfile?: (friend: FriendEntry) => void;
  onBack: () => void;
  onOpenSettings: () => void;
  activeRoomCode?: string;
  onBackToRoom?: () => void;
  onInviteToActiveRoom?: (friend: FriendEntry) => Promise<void>;
}) {
  const [codeInput, setCodeInput] = React.useState('');
  const [roomCodeInput, setRoomCodeInput] = React.useState('');
  const [joiningRoom, setJoiningRoom] = React.useState(false);
  const [modeTab, setModeTab] = React.useState<'friends' | 'room'>('friends');
  const [showBlocked, setShowBlocked] = React.useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!codeInput.trim()) return;
    await onAddByCode(codeInput);
    setCodeInput('');
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomCodeInput.trim() || !onJoinRoomByCode) return;
    setJoiningRoom(true);
    try {
      await onJoinRoomByCode(roomCodeInput.trim());
    } finally {
      setJoiningRoom(false);
    }
  };

  // Sort: online first, then busy, then offline
  const sortedFriends = [...friends].sort((a, b) => {
    const rank = (f: FriendEntry) => {
      const st = f.presenceStatus || (f.isOnline ? 'online' : 'offline');
      return st === 'online' ? 0 : st === 'busy' ? 1 : 2;
    };
    return rank(a) - rank(b);
  });

  // Preserve unused prop callbacks safely for TypeScript while keeping layout ultra-clean
  void onRemoveFriend;
  void onBlockFriend;

  return (
    <div className="flex flex-col min-h-full">
      <AppHeader title="أصدقائي" onBack={onBack} onOpenSettings={onOpenSettings} />

      <div className="flex-1 flex flex-col px-5 pt-2 pb-6 max-w-md w-full mx-auto">
        {activeRoomCode && onBackToRoom && (
          <button
            type="button"
            onClick={onBackToRoom}
            className="mb-3.5 w-full rounded-2xl bg-[#8B5CF6]/18 border border-[#8B5CF6]/50 px-4 py-2.5 flex items-center justify-between gap-2 text-right hover:bg-[#8B5CF6]/28 transition active:scale-[0.99]"
          >
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-white">غرفتك مفتوحة دلوقتي</p>
              <p className="text-[11px] text-purple-200/85 tabular-nums">
                اضغط للرجوع للغرفة • الكود: <span className="font-black text-white" dir="ltr">{activeRoomCode}</span>
              </p>
            </div>
            <span className="px-3 py-1.5 rounded-full btn-gradient-primary text-[11px] font-extrabold text-white shrink-0">
              رجوع للغرفة
            </span>
          </button>
        )}

        {!showBlocked ? (
          <>
            {onJoinRoomByCode && (
              <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-white/6 mb-4">
                <button
                  type="button"
                  onClick={() => setModeTab('friends')}
                  className={`py-2 rounded-full text-xs font-extrabold transition ${
                    modeTab === 'friends' ? 'btn-gradient-primary text-white' : 'text-white/65'
                  }`}
                >
                  بحث عن أصدقاء
                </button>
                <button
                  type="button"
                  onClick={() => setModeTab('room')}
                  className={`py-2 rounded-full text-xs font-extrabold transition ${
                    modeTab === 'room' ? 'btn-gradient-primary text-white' : 'text-white/65'
                  }`}
                >
                  بحث عن غرفة
                </button>
              </div>
            )}

            {modeTab === 'room' && onJoinRoomByCode ? (
              <div className="card-glass rounded-3xl p-5 border border-[#8B5CF6]/40 text-center">
                <h3 className="text-base font-black text-white mb-1">بحث عن غرفة بالكود</h3>
                <p className="text-xs text-white/60 mb-4">
                  اكتب كود الغرفة اللي بعتهولك صاحبك (من 2 لـ 4 لاعبين)
                </p>
                <form onSubmit={handleJoinRoom} className="space-y-3">
                  <input
                    type="text"
                    value={roomCodeInput}
                    onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                    placeholder="مثال: 482915"
                    dir="ltr"
                    maxLength={10}
                    className="w-full h-14 px-4 rounded-2xl bg-[#1C1132] border border-[#8B5CF6]/50 text-white text-center placeholder:text-white/35 text-xl font-black tracking-widest focus:outline-none focus:border-[#FF3D81] tabular-nums"
                  />
                  <button
                    type="submit"
                    disabled={joiningRoom || !roomCodeInput.trim()}
                    className="w-full h-12 rounded-full btn-gradient-primary text-sm font-extrabold text-white transition active:scale-95 disabled:opacity-45"
                  >
                    {joiningRoom ? 'جاري البحث...' : 'بحث ودخول الغرفة'}
                  </button>
                </form>
              </div>
            ) : (
              <>
                {/* Add Friend Bar matching attached screenshot */}
                <form onSubmit={handleAdd} className="flex items-center gap-2.5 mb-5">
                  <input
                    type="text"
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                    placeholder="ضيف صاحب بالـ ID"
                    className="flex-1 h-12 px-4 rounded-full bg-[#1C1132] border border-white/12 text-white text-center placeholder:text-white/40 text-xs font-bold focus:outline-none focus:border-[#FF3D81]"
                  />
                  <button
                    type="submit"
                    className="h-12 px-6 rounded-full btn-gradient-primary text-sm font-extrabold text-white shrink-0 active:scale-95 transition"
                  >
                    إضافة
                  </button>
                </form>

            {/* Incoming Friend Requests Section matching attached screenshot */}
            {friendRequests.length > 0 && (
              <div className="mb-5">
                <h3 className="text-sm font-extrabold text-white mb-2.5">طلبات الصداقة</h3>
                <div className="space-y-2.5">
                  {friendRequests.map((req) => (
                    <div
                      key={req.id}
                      className="card-glass rounded-3xl p-3.5 flex items-center justify-between gap-2 border border-white/10"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <PlayerAvatar
                          name={req.fromName}
                          color={req.fromColor || '#4EA8DE'}
                          size="sm"
                          coin={req.fromCoin || (req.fromBadge ? 'gold' : 'none')}
                        />
                        <p className="text-base font-extrabold text-white truncate">{req.fromName}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onRespondRequest(req, true)}
                          className="px-4 py-1.5 rounded-full bg-emerald-500/22 text-emerald-300 text-xs font-extrabold hover:bg-emerald-500/32 transition"
                        >
                          قبول
                        </button>
                        <button
                          type="button"
                          onClick={() => onRespondRequest(req, false)}
                          className="px-4 py-1.5 rounded-full bg-rose-500/20 text-rose-300 text-xs font-extrabold hover:bg-rose-500/30 transition"
                        >
                          رفض
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Friends List matching attached screenshot */}
            <div className="flex-1 overflow-y-auto">
              <h3 className="text-sm font-extrabold text-white mb-2.5">أصحابك</h3>
              <div className="space-y-3">
                {sortedFriends.map((f) => {
                  const status = f.presenceStatus || (f.isOnline ? 'online' : 'offline');
                  const isFemale = f.gender === 'female';
                  const dotColor =
                    status === 'online'
                      ? 'bg-emerald-400'
                      : status === 'busy'
                        ? 'bg-amber-400'
                        : 'bg-white/35';
                  const statusText =
                    f.lastSeenLabel ||
                    (status === 'online'
                      ? 'متصل'
                      : status === 'busy'
                        ? isFemale
                          ? 'مشغولة (بتلعب)'
                          : 'مشغول (بيلعب)'
                        : isFemale
                          ? 'غير متصلة'
                          : 'غير متصل');
                  const statusTextColor =
                    status === 'online'
                      ? 'text-emerald-400'
                      : status === 'busy'
                        ? 'text-amber-300'
                        : 'text-white/45';

                  return (
                    <div
                      key={f.uid}
                      className="card-glass rounded-3xl p-3.5 flex items-center justify-between gap-3 border border-white/10"
                    >
                      <button
                        type="button"
                        onClick={() => onViewFriendProfile?.(f)}
                        className="flex items-center gap-3 min-w-0 flex-1 text-right"
                      >
                        <div className="relative shrink-0">
                          <PlayerAvatar
                            name={f.displayName}
                            color={f.avatarColor}
                            photoUrl={f.photoUrl}
                            size="md"
                            coin={getReputationCoin(f)}
                          />
                          <span
                            aria-hidden="true"
                            className={`absolute bottom-0 left-0 w-3.5 h-3.5 rounded-full border-2 border-[#1C1132] ${dotColor}`}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-base font-extrabold text-white truncate">{f.displayName}</p>
                          <p className={`text-xs font-bold mt-0.5 ${statusTextColor}`}>{statusText}</p>
                        </div>
                      </button>

                      {/* Only online (not busy, not offline) friends can be invited */}
                      {status === 'online' && (
                        <button
                          type="button"
                          onClick={() =>
                            onInviteToActiveRoom
                              ? onInviteToActiveRoom(f)
                              : onPlayWithFriends([f.uid])
                          }
                          className="h-9 px-4 rounded-full btn-gradient-primary text-xs font-extrabold text-white shrink-0 active:scale-95 transition"
                        >
                          {onInviteToActiveRoom ? 'ادعُه للغرفة' : 'ادعُه'}
                        </button>
                      )}
                    </div>
                  );
                })}

                {sortedFriends.length === 0 && (
                  <div className="card-glass rounded-3xl p-6 text-center text-sm text-white/50">
                    لسه مفيش أصحاب — ضيف صحابك بالـ ID بتاعهم من فوق
                  </div>
                )}
              </div>
            </div>

            {blockedIds.length > 0 && (
              <button
                type="button"
                onClick={() => setShowBlocked(true)}
                className="mt-4 py-2 text-xs font-bold text-white/50 hover:text-rose-300 transition text-center"
              >
                عرض المحظورين ({blockedIds.length})
              </button>
            )}
              </>
            )}
          </>
        ) : (
          <div className="flex-1 flex flex-col">
            <button
              type="button"
              onClick={() => setShowBlocked(false)}
              className="mb-4 py-2 px-4 rounded-full card-glass text-xs font-bold text-white self-start"
            >
              رجوع للأصدقاء
            </button>
            <div className="space-y-2.5 flex-1">
              {blockedIds.map((id) => (
                <div key={id} className="card-glass rounded-2xl p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">حساب محظور</p>
                    <p className="text-[11px] text-white/45 truncate" dir="ltr">{id.slice(0, 14)}...</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUnblockUser(id)}
                    className="px-3.5 py-1.5 rounded-xl bg-white/10 text-xs font-bold text-white hover:bg-white/15"
                  >
                    فك الحظر
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
