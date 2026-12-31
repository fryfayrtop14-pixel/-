import React from 'react';
import { AlertCircle, ShieldAlert, Check, X, Ban, Star } from 'lucide-react';
import {
  Appeal,
  ModerationReport,
  REPORT_REASONS,
  ReportReason,
  RoomPlayer,
} from '../types';
import { AppHeader, ReputationCoinBadge } from '../components/SharedUI';
import { formatHoursTimer, getReputationCoin } from '../utils/feedback';

export function ReportScreen({
  targets,
  initialTargetUid,
  onSubmitReport,
  onQuitWithoutReport,
  onBack,
  onOpenSettings,
}: {
  targets: RoomPlayer[];
  initialTargetUid?: string;
  onSubmitReport: (target: RoomPlayer, reason: ReportReason, details: string) => Promise<void>;
  onQuitWithoutReport: () => Promise<void>;
  onBack: () => void;
  onOpenSettings: () => void;
}) {
  const [selectedUid, setSelectedUid] = React.useState(
    initialTargetUid || targets[0]?.uid || '',
  );
  const [reason, setReason] = React.useState<ReportReason>('nudity');
  const [details, setDetails] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);

  const selectedTarget =
    targets.find((t) => t.uid === selectedUid) ||
    targets[0] || {
      uid: 'reported-player',
      displayName: 'اللاعب',
      playerCode: '#00-00000',
      avatarColor: '#4EA8DE',
      reputationBadge: false,
      ready: true,
      score: 0,
      skipUsed: false,
      adultConsent: false,
    };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      await onSubmitReport(selectedTarget, reason, details.trim());
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col min-h-full">
      <AppHeader
        title={`إبلاغ عن ${selectedTarget.displayName}`}
        onBack={onBack}
        onOpenSettings={onOpenSettings}
      />

      <div className="flex-1 flex flex-col px-5 pt-2 pb-6 max-w-md w-full mx-auto">
        <p className="text-center text-sm text-white/65 font-medium mb-4">
          اختار السبب — {selectedTarget.displayName} مش هيعرف إنك بلّغت
        </p>

        {/* Choose which player to report when > 1 */}
        {targets.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-3">
            {targets.map((t) => (
              <button
                key={t.uid}
                type="button"
                onClick={() => setSelectedUid(t.uid)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold whitespace-nowrap shrink-0 transition ${
                  selectedTarget.uid === t.uid
                    ? 'btn-gradient-primary text-white'
                    : 'card-glass text-white/70'
                }`}
              >
                {t.displayName}
              </button>
            ))}
          </div>
        )}

        {/* 5 Radio Reason Cards matching attached 10-report_6453c9ba.png */}
        <div className="space-y-3 mb-4">
          {REPORT_REASONS.map((item) => {
            const active = reason === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setReason(item.id)}
                className={`w-full h-14 px-5 rounded-full flex items-center justify-between gap-3 transition active:scale-[0.99] ${
                  active
                    ? 'bg-[#2C1A45]/95 border-[1.5px] border-[#FF3D81] shadow-[0_0_24px_-8px_rgba(255,61,129,0.5)]'
                    : 'bg-[#201538]/85 border border-white/10 hover:border-white/20'
                }`}
              >
                <span className="text-base font-extrabold text-white">{item.label}</span>
                <span
                  className={`w-5 h-5 rounded-full shrink-0 transition flex items-center justify-center ${
                    active ? 'bg-[#FF3D81]' : 'border-2 border-[#FF3D81]/80 bg-transparent'
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* Optional Details */}
        <textarea
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          placeholder="اكتب التفاصيل (اختياري)"
          rows={3}
          maxLength={400}
          className="w-full rounded-3xl bg-[#160D2A] border border-white/10 px-5 py-4 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#FF3D81]/65 resize-none mb-5"
        />

        {/* Bottom CTAs matching 10-report_6453c9ba.png */}
        <div className="mt-auto space-y-3">
          <button
            type="button"
            disabled={submitting}
            onClick={handleSubmit}
            className="w-full h-14 rounded-full btn-gradient-primary font-extrabold text-base text-white transition active:scale-[0.98] disabled:opacity-50"
          >
            {submitting ? 'جاري الإبلاغ...' : 'إبلاغ وحظر وخروج'}
          </button>

          <button
            type="button"
            onClick={onQuitWithoutReport}
            className="w-full h-14 rounded-full card-glass border border-white/12 font-extrabold text-base text-white hover:bg-white/10 transition active:scale-[0.98]"
          >
            انسحاب من غير إبلاغ
          </button>
        </div>
      </div>
    </div>
  );
}

export function SuspendedScreen({
  onAppeal,
  onPlayOffline,
}: {
  onAppeal: (message: string) => Promise<void>;
  onPlayOffline: () => void;
}) {
  const [secondsLeft, setSecondsLeft] = React.useState(71 * 3600 + 59 * 60 + 12);
  const [showAppeal, setShowAppeal] = React.useState(false);
  const [appealMsg, setAppealMsg] = React.useState('');
  const [sent, setSent] = React.useState(false);

  React.useEffect(() => {
    const id = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, []);

  const handleSend = async () => {
    if (appealMsg.trim().length < 5) return;
    await onAppeal(appealMsg.trim());
    setSent(true);
    setShowAppeal(false);
  };

  return (
    <div className="flex flex-col min-h-full px-6 py-10 max-w-md w-full mx-auto text-center justify-between">
      <div className="flex-1 flex flex-col items-center justify-center">
        <div className="w-24 h-24 rounded-full bg-amber-500 flex items-center justify-center shadow-[0_0_50px_-8px_rgba(245,158,11,0.7)] mb-6">
          <AlertCircle className="w-14 h-14 text-white stroke-[2.5]" />
        </div>

        <h1 className="text-3xl font-black text-white mb-2">إيقاف 3 أيام</h1>
        <p className="text-sm text-white/70 leading-relaxed max-w-xs mb-6">
          نظام المراقبة رصد مخالفة لقواعد اللعبة أثناء مكالمة أونلاين.
        </p>

        <div className="w-full card-glass rounded-3xl p-5 mb-4 border border-white/10">
          <p className="text-xs text-white/55 font-semibold mb-1">فاضل على فتح الحساب</p>
          <p className="text-4xl font-black text-white tabular-nums tracking-wider" dir="ltr">
            {formatHoursTimer(secondsLeft)}
          </p>
        </div>

        <p className="text-xs text-white/50">
          لو المخالفة اتكررت الحساب ممكن يتقفل نهائي.
        </p>

        {sent && (
          <div className="mt-4 px-4 py-2 rounded-2xl bg-emerald-500/20 text-emerald-200 text-xs font-bold">
            تم إرسال اعتراضك لمراجعة الإدارة البشرية.
          </div>
        )}

        {showAppeal && (
          <div className="w-full mt-5 space-y-2.5 text-right">
            <textarea
              value={appealMsg}
              onChange={(e) => setAppealMsg(e.target.value)}
              placeholder="اشرح وجهة نظرك وهيتراجع القرار..."
              rows={3}
              className="w-full rounded-2xl bg-[#1C1132] border border-white/15 px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FF3D81]"
            />
            <button
              type="button"
              onClick={handleSend}
              className="w-full h-11 rounded-full btn-gradient-primary text-xs font-extrabold text-white"
            >
              إرسال الاعتراض
            </button>
          </div>
        )}
      </div>

      <div className="space-y-3 pt-6">
        <button
          type="button"
          onClick={() => setShowAppeal((v) => !v)}
          className="w-full h-14 rounded-full btn-gradient-primary font-extrabold text-base text-white active:scale-[0.98]"
        >
          اعتراض على القرار
        </button>
        <button
          type="button"
          onClick={onPlayOffline}
          className="w-full h-14 rounded-full card-glass border border-white/12 font-extrabold text-base text-white hover:bg-white/10 active:scale-[0.98]"
        >
          العب أوفلاين
        </button>
      </div>
    </div>
  );
}

export function BannedScreen({
  onAppeal,
  onPlayOffline,
}: {
  onAppeal: (message: string) => Promise<void>;
  onPlayOffline: () => void;
}) {
  const [showAppeal, setShowAppeal] = React.useState(false);
  const [appealMsg, setAppealMsg] = React.useState('');
  const [sent, setSent] = React.useState(false);

  const handleSend = async () => {
    if (appealMsg.trim().length < 5) return;
    await onAppeal(appealMsg.trim());
    setSent(true);
    setShowAppeal(false);
  };

  return (
    <div className="flex flex-col min-h-full px-6 py-10 max-w-md w-full mx-auto text-center justify-between">
      <div className="flex-1 flex flex-col items-center justify-center">
        <div className="w-24 h-24 rounded-full bg-rose-500 flex items-center justify-center shadow-[0_0_50px_-8px_rgba(244,63,94,0.7)] mb-6">
          <AlertCircle className="w-14 h-14 text-white stroke-[2.5]" />
        </div>

        <h1 className="text-3xl font-black text-white mb-2">حسابك اتقفل</h1>
        <p className="text-sm text-white/70 leading-relaxed max-w-xs">
          وصلنا بلاغات عليك من 10 أشخاص مختلفين. مش هتقدر تلعب أونلاين، وتقدر تقدم اعتراض للمراجعة البشرية.
        </p>

        {sent && (
          <div className="mt-5 px-4 py-2 rounded-2xl bg-emerald-500/20 text-emerald-200 text-xs font-bold">
            تم إرسال اعتراضك لمراجعة الأدمن.
          </div>
        )}

        {showAppeal && (
          <div className="w-full mt-5 space-y-2.5 text-right">
            <textarea
              value={appealMsg}
              onChange={(e) => setAppealMsg(e.target.value)}
              placeholder="اكتب سبب الاعتراض للمراجعة..."
              rows={3}
              className="w-full rounded-2xl bg-[#1C1132] border border-white/15 px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FF3D81]"
            />
            <button
              type="button"
              onClick={handleSend}
              className="w-full h-11 rounded-full btn-gradient-primary text-xs font-extrabold text-white"
            >
              إرسال الاعتراض
            </button>
          </div>
        )}
      </div>

      <div className="space-y-3 pt-6">
        <button
          type="button"
          onClick={() => setShowAppeal((v) => !v)}
          className="w-full h-14 rounded-full btn-gradient-primary font-extrabold text-base text-white active:scale-[0.98]"
        >
          اعتراض على القرار
        </button>
        <button
          type="button"
          onClick={onPlayOffline}
          className="w-full h-14 rounded-full card-glass border border-white/12 font-extrabold text-base text-white hover:bg-white/10 active:scale-[0.98]"
        >
          العب أوفلاين
        </button>
      </div>
    </div>
  );
}

export function AdminPanelScreen({
  reports,
  appeals,
  users = [],
  onActionReport,
  onActionAppeal,
  onSetUserStatus,
  onSetUserCoin,
  onRefresh,
  onBack,
}: {
  reports: ModerationReport[];
  appeals: Appeal[];
  users?: import('../types').UserProfile[];
  onActionReport: (report: ModerationReport, action: 'suspend_3d' | 'ban' | 'dismiss' | 'restore_coin') => Promise<void>;
  onActionAppeal: (appeal: Appeal, approve: boolean) => Promise<void>;
  onSetUserStatus?: (uid: string, status: 'active' | 'suspended_3d' | 'banned') => Promise<void>;
  onSetUserCoin?: (uid: string, coin: 'none' | 'gold' | 'black') => Promise<void>;
  onRefresh: () => void;
  onBack: () => void;
}) {
  const [tab, setTab] = React.useState<'users' | 'reports' | 'appeals'>('users');
  const [search, setSearch] = React.useState('');

  const sortedReports = [...reports].sort((a, b) => Number(b.urgent) - Number(a.urgent));
  const q = search.trim().toLowerCase();
  const filteredUsers = q
    ? users.filter(
        (u) =>
          u.displayName.toLowerCase().includes(q) ||
          u.playerCode.toLowerCase().includes(q) ||
          u.uid.toLowerCase().includes(q),
      )
    : users;
  const activeCount = users.filter((u) => u.moderationStatus === 'active').length;
  const lockedCount = users.filter(
    (u) => u.moderationStatus === 'banned' || u.moderationStatus === 'suspended_3d' || u.moderationStatus === 'pending_review',
  ).length;

  return (
    <div className="flex flex-col min-h-full">
      <AppHeader
        title="لوحة الأدمن والمراجعة"
        onBack={onBack}
        rightSlot={
          <button
            type="button"
            onClick={onRefresh}
            className="px-3 py-2 rounded-full card-glass text-xs font-bold text-white"
          >
            تحديث
          </button>
        }
      />

      <div className="flex-1 flex flex-col px-5 pt-2 pb-6 max-w-md w-full mx-auto">
        <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-white/6 mb-4">
          <button
            type="button"
            onClick={() => setTab('users')}
            className={`py-2 rounded-xl text-[11px] font-extrabold ${
              tab === 'users' ? 'btn-gradient-primary text-white' : 'text-white/65'
            }`}
          >
            الأعضاء ({users.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('reports')}
            className={`py-2 rounded-xl text-[11px] font-extrabold ${
              tab === 'reports' ? 'btn-gradient-primary text-white' : 'text-white/65'
            }`}
          >
            البلاغات ({reports.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('appeals')}
            className={`py-2 rounded-xl text-[11px] font-extrabold ${
              tab === 'appeals' ? 'btn-gradient-primary text-white' : 'text-white/65'
            }`}
          >
            الاعتراضات ({appeals.length})
          </button>
        </div>

        <div className="space-y-3 flex-1 overflow-y-auto">
          {tab === 'users' ? (
            <>
              <div className="grid grid-cols-3 gap-2 mb-2 text-center">
                <div className="card-glass rounded-2xl py-2 px-1">
                  <p className="text-lg font-black text-white tabular-nums">{users.length}</p>
                  <p className="text-[10px] text-white/60 font-bold">إجمالي المسجلين</p>
                </div>
                <div className="card-glass rounded-2xl py-2 px-1">
                  <p className="text-lg font-black text-emerald-300 tabular-nums">{activeCount}</p>
                  <p className="text-[10px] text-white/60 font-bold">نشط</p>
                </div>
                <div className="card-glass rounded-2xl py-2 px-1">
                  <p className="text-lg font-black text-rose-300 tabular-nums">{lockedCount}</p>
                  <p className="text-[10px] text-white/60 font-bold">موقوف / مقفول</p>
                </div>
              </div>

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ابحث بالاسم أو الـ ID"
                className="w-full h-11 px-4 rounded-2xl bg-[#1C1132] border border-white/12 text-white placeholder:text-white/40 text-xs font-bold focus:outline-none focus:border-[#FF3D81] mb-2"
              />

              {filteredUsers.length > 0 ? (
                filteredUsers.map((u) => {
                  const isLocked =
                    u.moderationStatus === 'banned' ||
                    u.moderationStatus === 'suspended_3d' ||
                    u.moderationStatus === 'pending_review';
                  const statusLabel =
                    u.moderationStatus === 'banned'
                      ? 'مقفول'
                      : u.moderationStatus === 'suspended_3d'
                        ? 'موقوف 3 أيام'
                        : u.moderationStatus === 'pending_review'
                          ? 'مراجعة'
                          : u.moderationStatus === 'warned'
                            ? 'تحذير'
                            : 'نشط';
                  const statusClass =
                    u.moderationStatus === 'banned'
                      ? 'bg-rose-500/25 text-rose-300'
                      : isLocked
                        ? 'bg-amber-500/25 text-amber-200'
                        : 'bg-emerald-500/20 text-emerald-300';

                  return (
                    <div key={u.uid} className="card-glass rounded-2xl p-3.5 border border-white/10">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="font-extrabold text-sm text-white truncate">{u.displayName}</p>
                            <ReputationCoinBadge coin={getReputationCoin(u)} size="xs" />
                          </div>
                          <p className="text-[11px] text-white/55 tabular-nums" dir="ltr">
                            {u.playerCode}
                            {u.gender ? ` · ${u.gender === 'male' ? 'ذكر' : 'أنثى'}` : ''}
                            {u.isAdult18 === false ? ' · أقل من 18' : ''}
                          </p>
                        </div>
                        <span className={`text-[10px] font-black px-2.5 py-1 rounded-full shrink-0 ${statusClass}`}>
                          {statusLabel}
                        </span>
                      </div>
                      <p className="text-[11px] text-white/55 mb-2.5 tabular-nums">
                        تحذيرات: {u.warningCount || 0} · ألعاب: {u.gamesPlayed || 0} · عقوبات: {u.daresCompleted || 0}
                      </p>
                      {onSetUserCoin && (
                        <div className="grid grid-cols-2 gap-2 mb-2">
                          <button
                            type="button"
                            onClick={() => onSetUserCoin(u.uid, 'gold')}
                            className="py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 text-[11px] font-extrabold transition"
                          >
                            منح عملة ذهبية
                          </button>
                          <button
                            type="button"
                            onClick={() => onSetUserCoin(u.uid, 'black')}
                            className="py-1.5 rounded-xl bg-zinc-900/80 border border-rose-500/40 hover:bg-zinc-800 text-rose-300 text-[11px] font-extrabold transition"
                          >
                            منح عملة سوداء
                          </button>
                        </div>
                      )}
                      {onSetUserStatus && (
                        <div className="grid grid-cols-2 gap-2">
                          {isLocked ? (
                            <button
                              type="button"
                              onClick={() => onSetUserStatus(u.uid, 'active')}
                              className="col-span-2 py-2 rounded-xl bg-emerald-500/25 hover:bg-emerald-500/35 text-emerald-200 text-xs font-extrabold transition"
                            >
                              فتح الحساب
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => onSetUserStatus(u.uid, 'suspended_3d')}
                                className="py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 text-xs font-extrabold transition"
                              >
                                إيقاف 3 أيام
                              </button>
                              <button
                                type="button"
                                onClick={() => onSetUserStatus(u.uid, 'banned')}
                                className="py-2 rounded-xl bg-rose-500/25 hover:bg-rose-500/35 text-rose-200 text-xs font-extrabold flex items-center justify-center gap-1 transition"
                              >
                                <Ban className="w-3 h-3" />
                                <span>قفل الحساب</span>
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              ) : (
                <p className="text-sm text-white/45 text-center py-12">مفيش مستخدمين مطابقين للبحث</p>
              )}
            </>
          ) : tab === 'reports' ? (
            sortedReports.length > 0 ? (
              sortedReports.map((r) => (
                <div
                  key={r.id}
                  className={`card-glass rounded-2xl p-4 border ${
                    r.urgent ? 'border-rose-500/60 bg-rose-950/25' : 'border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <ShieldAlert className={`w-4 h-4 ${r.urgent ? 'text-rose-400' : 'text-amber-300'}`} />
                      <span className="font-extrabold text-sm text-white">{r.reportedName}</span>
                    </div>
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${r.urgent ? 'bg-rose-500/25 text-rose-300' : 'bg-white/10 text-white/70'}`}>
                      {r.urgent ? 'عاجل' : r.reason}
                    </span>
                  </div>
                  <p className="text-xs text-white/75 mb-2">
                    السبب: <span className="font-bold text-white">{r.reason}</span> · المصدر: {r.source}
                  </p>
                  {r.details && <p className="text-xs text-white/60 mb-3 bg-black/25 p-2 rounded-xl">{r.details}</p>}
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => onActionReport(r, 'suspend_3d')}
                      className="py-2 rounded-xl bg-amber-500/20 text-amber-200 text-xs font-extrabold"
                    >
                      إيقاف 3 أيام
                    </button>
                    <button
                      type="button"
                      onClick={() => onActionReport(r, 'ban')}
                      className="py-2 rounded-xl bg-rose-500/25 text-rose-200 text-xs font-extrabold flex items-center justify-center gap-1"
                    >
                      <Ban className="w-3 h-3" />
                      قفل دائم
                    </button>
                    <button
                      type="button"
                      onClick={() => onActionReport(r, 'dismiss')}
                      className="py-2 rounded-xl bg-white/10 text-white/75 text-xs font-bold"
                    >
                      تجاهل البلاغ
                    </button>
                    <button
                      type="button"
                      onClick={() => onActionReport(r, 'restore_coin')}
                      className="py-2 rounded-xl bg-emerald-500/15 text-emerald-200 text-xs font-bold flex items-center justify-center gap-1"
                    >
                      <Star className="w-3 h-3" />
                      إعادة العملة
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-white/45 text-center py-12">مفيش بلاغات مفتوحة حالياً</p>
            )
          ) : appeals.length > 0 ? (
            appeals.map((a) => (
              <div key={a.id} className="card-glass rounded-2xl p-4 border border-white/10">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-extrabold text-sm text-white">{a.userName}</span>
                  <span className="text-[11px] text-amber-300 font-bold">{a.moderationStatus}</span>
                </div>
                <p className="text-xs text-white/75 mb-3 leading-relaxed">{a.message}</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onActionAppeal(a, true)}
                    className="py-2 rounded-xl bg-emerald-500/20 text-emerald-200 text-xs font-extrabold flex items-center justify-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" />
                    قبول ورفع الإيقاف
                  </button>
                  <button
                    type="button"
                    onClick={() => onActionAppeal(a, false)}
                    className="py-2 rounded-xl bg-rose-500/20 text-rose-200 text-xs font-extrabold flex items-center justify-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" />
                    رفض الاعتراض
                  </button>
                </div>
              </div>
            ))
          ) : (
            <p className="text-sm text-white/45 text-center py-12">مفيش اعتراضات مفتوحة</p>
          )}
        </div>
      </div>
    </div>
  );
}
