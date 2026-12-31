import React from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  Home,
  Users,
  User as UserIcon,
  ShieldAlert,
  Play,
  Flag,
  Sparkles,
} from 'lucide-react';
import { auth, googleProvider, testConnection } from './firebase';
import {
  ADMIN_EMAILS,
  Appeal,
  AVATAR_COLORS,
  DifficultyLevel,
  FriendEntry,
  FriendRequest,
  GameInvite,
  GameMode,
  GenderType,
  GOLD_COIN_MIN_GAMES,
  LEVEL_META,
  ModerationReport,
  OfflinePlayer,
  OnlinePlayType,
  OnlineRoom,
  PlayerCodeLookup,
  PresenceStatus,
  ReportReason,
  RoomMessage,
  RoomPlayer,
  ScreenId,
  UserPrivate,
  UserProfile,
  ViewedProfileData,
} from './types';
import {
  adminSetUserStatus,
  adminUpdateAppealStatus,
  adminUpdateReportStatus,
  blockUser,
  createOnlineRoom,
  ensureUserProfile,
  findPlayerByCode,
  findRoomByCode,
  joinOnlineRoom,
  leaveOnlineRoom,
  loadAdminQueue,
  postRoomMessage,
  removeFriend,
  respondFriendRequest,
  respondGameInvite,
  sendFriendRequest,
  sendGameInvite,
  submitAppeal,
  submitReport,
  subscribeFriends,
  subscribeGameInvites,
  subscribeIncomingFriendRequests,
  subscribeRoom,
  subscribeRoomMessages,
  subscribeRoomPlayers,
  unblockUser,
  updateMyPrivateSettings,
  updateMyProfile,
  updateRoomPlayer,
  updateRoomState,
} from './services/firestoreService';
import { evaluateStrikeOnServer, fetchGameCard, moderateChatMessage } from './services/cardGenerator';
import { getReputationCoin, playSfx } from './utils/feedback';
import {
  AntiCaptureShield,
  CameraWarningModal,
  ErrorBoundary,
  GoldenCoinBadge,
  LeaveConfirmModal,
  MonitoringConsentModal,
  ScoreboardModal,
  SettingsDrawer,
  StrikeWarningModal,
  ToastBanner,
} from './components/SharedUI';
import {
  DifficultyScreen,
  HomeScreen,
  OfflinePlayersScreen,
  OfflineQuestionScreen,
  PunishmentScreen,
} from './screens/CoreScreens';
import {
  FriendsScreen,
  InviteFriendScreen,
  ProfileScreen,
} from './screens/SocialScreens';
import {
  SignupScreen,
  ViewProfileScreen,
} from './screens/AccountScreens';
import {
  OnlineChatScreen,
  OnlineVideoScreen,
  RoomLobbyScreen,
} from './screens/OnlineGameScreens';
import {
  AdminPanelScreen,
  BannedScreen,
  ReportScreen,
  SuspendedScreen,
} from './screens/SafetyScreens';

const OFFLINE_STORAGE_KEY = 'saraha_offline_players_v1';
const ADULT_STORAGE_KEY = 'saraha_is_adult18';

const DEFAULT_OFFLINE_PLAYERS: OfflinePlayer[] = [
  { id: 'p1', name: 'أحمد', color: '#4EA8DE', score: 0, skipUsed: false, daresDone: 0 },
  { id: 'p2', name: 'محمود', color: '#5D9CEC', score: 0, skipUsed: false, daresDone: 0 },
  { id: 'p3', name: 'سارة', color: '#38BDF8', score: 0, skipUsed: false, daresDone: 0 },
];

function MainApp() {
  const [screen, setScreen] = React.useState<ScreenId>('home');
  const [mode, setMode] = React.useState<GameMode>('offline');
  const [difficulty, setDifficulty] = React.useState<DifficultyLevel>('normal');

  // Auth & Profile
  const [authUser, setAuthUser] = React.useState<User | null>(null);
  const [profile, setProfile] = React.useState<UserProfile | null>(null);
  const [privSettings, setPrivSettings] = React.useState<UserPrivate | null>(null);
  const isAdmin = Boolean(
    authUser?.email &&
      ADMIN_EMAILS.includes(authUser.email.toLowerCase()) &&
      authUser?.emailVerified,
  );

  // Local Preferences
  const [muted, setMuted] = React.useState(false);
  const [vibrationEnabled, setVibrationEnabled] = React.useState(true);

  // UI Overlays
  const [settingsOpen, setSettingsOpen] = React.useState(false);
  const [scoreboardOpen, setScoreboardOpen] = React.useState(false);
  const [consentOpen, setConsentOpen] = React.useState(false);
  const [pendingConsentAction, setPendingConsentAction] = React.useState<(() => void) | null>(null);
  const [cameraWarningOpen, setCameraWarningOpen] = React.useState(false);
  const [pendingCameraAction, setPendingCameraAction] = React.useState<(() => void) | null>(null);
  const [strikeWarning, setStrikeWarning] = React.useState<{
    action: 'warning' | 'skip_turn';
    count: number;
    messageAr: string;
  } | null>(null);
  const [leaveConfirm, setLeaveConfirm] = React.useState<{
    message: string;
    onConfirm: () => void;
  } | null>(null);
  const requestLeave = React.useCallback((message: string, onConfirm: () => void) => {
    setLeaveConfirm({ message, onConfirm });
  }, []);
  const [viewedProfile, setViewedProfile] = React.useState<ViewedProfileData | null>(null);
  const [viewProfileReturn, setViewProfileReturn] = React.useState<ScreenId>('home');
  const [friendsReturnScreen, setFriendsReturnScreen] = React.useState<ScreenId>('home');
  const openFriendsFrom = React.useCallback((source: ScreenId) => {
    setFriendsReturnScreen(source === 'friends' ? 'home' : source);
    setScreen('friends');
  }, []);
  const [guestIsAdult18, setGuestIsAdult18] = React.useState<boolean>(() => {
    try {
      return localStorage.getItem(ADULT_STORAGE_KEY) !== 'false';
    } catch {
      return true;
    }
  });
  const [localWarningCount, setLocalWarningCount] = React.useState(0);
  const [localSevereCount, setLocalSevereCount] = React.useState(0);
  const [toast, setToast] = React.useState<{
    message: string;
    kind: 'info' | 'success' | 'error' | 'warning';
  } | null>(null);

  const showToast = React.useCallback(
    (message: string, kind: 'info' | 'success' | 'error' | 'warning' = 'info') => {
      setToast({ message, kind });
      window.setTimeout(() => {
        setToast((cur) => (cur?.message === message ? null : cur));
      }, 3600);
    },
    [],
  );

  // Offline Game State
  const [offlinePlayers, setOfflinePlayers] = React.useState<OfflinePlayer[]>(() => {
    try {
      const saved = localStorage.getItem(OFFLINE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as OfflinePlayer[];
        if (Array.isArray(parsed) && parsed.length >= 1) return parsed.slice(0, 10);
      }
    } catch {
      // Ignore storage parse error
    }
    return DEFAULT_OFFLINE_PLAYERS;
  });
  const [offlineRound, setOfflineRound] = React.useState(1);
  const [offlineTurnIdx, setOfflineTurnIdx] = React.useState(0);
  const [currentCardText, setCurrentCardText] = React.useState('');
  const [currentCardSource, setCurrentCardSource] = React.useState<'ai' | 'bank'>('bank');
  const [currentDareSeconds, setCurrentDareSeconds] = React.useState(45);
  const [loadingCard, setLoadingCard] = React.useState(false);
  const usedOfflinePromptsRef = React.useRef<Set<string>>(new Set());
  const usedOnlinePromptsRef = React.useRef<Set<string>>(new Set());
  const playerUsedOfflineRef = React.useRef<Record<string, Set<string>>>({});
  const playerUsedOnlineRef = React.useRef<Record<string, Set<string>>>({});

  // Online Social & Room State
  const [friends, setFriends] = React.useState<FriendEntry[]>([]);
  const [friendRequests, setFriendRequests] = React.useState<FriendRequest[]>([]);
  const [gameInvites, setGameInvites] = React.useState<GameInvite[]>([]);
  const [activeRoomId, setActiveRoomId] = React.useState<string | null>(null);
  const [room, setRoom] = React.useState<OnlineRoom | null>(null);
  const [roomPlayers, setRoomPlayers] = React.useState<RoomPlayer[]>([]);
  const [roomMessages, setRoomMessages] = React.useState<RoomMessage[]>([]);
  const [sendingMsg, setSendingMsg] = React.useState(false);
  const [reportReturnScreen, setReportReturnScreen] = React.useState<ScreenId>('home');

  // Admin Queue
  const [adminReports, setAdminReports] = React.useState<ModerationReport[]>([]);
  const [adminAppeals, setAdminAppeals] = React.useState<Appeal[]>([]);
  const [adminUsers, setAdminUsers] = React.useState<UserProfile[]>([]);
  const lastPresenceRef = React.useRef<PresenceStatus | null>(null);

  // Persist offline players list
  React.useEffect(() => {
    try {
      localStorage.setItem(OFFLINE_STORAGE_KEY, JSON.stringify(offlinePlayers));
    } catch {
      // Ignore storage quota
    }
  }, [offlinePlayers]);

  // Firestore connectivity check on boot
  React.useEffect(() => {
    testConnection();
  }, []);

  // Auth listener
  React.useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (user) {
        try {
          const { profile: p, priv } = await ensureUserProfile(user);
          setProfile(p);
          setPrivSettings(priv);
          setMuted(Boolean(priv.mutedSounds));
          setVibrationEnabled(priv.vibrationEnabled !== false);
          setLocalWarningCount(p.warningCount || 0);
          setLocalSevereCount(p.severeWarningCount || 0);
          if (typeof p.isAdult18 === 'boolean') {
            setGuestIsAdult18(p.isAdult18);
            try {
              localStorage.setItem(ADULT_STORAGE_KEY, String(p.isAdult18));
            } catch {
              // Ignore storage error
            }
          }
          if (p.moderationStatus === 'banned') {
            setScreen('banned');
          } else if (p.moderationStatus === 'suspended_3d' || p.moderationStatus === 'pending_review') {
            setScreen('suspended');
          } else if (!p.onboardingComplete) {
            setScreen('signup');
          }
        } catch {
          showToast('تعذر تحميل بيانات البروفايل دلوقتي.', 'error');
        }
      } else {
        setProfile(null);
        setPrivSettings(null);
        setFriends([]);
        setFriendRequests([]);
        setGameInvites([]);
      }
    });
    return unsub;
  }, [showToast]);

  // Subscribe to social lists when authenticated
  const uid = authUser?.uid;
  React.useEffect(() => {
    if (!uid) return;
    const unsubReq = subscribeIncomingFriendRequests(uid, setFriendRequests);
    const unsubFriends = subscribeFriends(uid, (list) => {
      setFriends(list);
      setProfile((prev) => (prev ? { ...prev, friendsCount: list.length } : prev));
      updateMyPrivateSettings(uid, { friendsCount: list.length }).catch(() => {});
    });
    const unsubInvites = subscribeGameInvites(uid, setGameInvites);
    return () => {
      unsubReq();
      unsubFriends();
      unsubInvites();
    };
  }, [uid]);

  // Live presence tracking (online / busy / offline)
  const isBusyScreen =
    screen === 'room_lobby' ||
    screen === 'online_chat' ||
    screen === 'online_video' ||
    screen === 'offline_question' ||
    screen === 'punishment';

  React.useEffect(() => {
    if (!profile) {
      lastPresenceRef.current = null;
      return;
    }
    const nextStatus: PresenceStatus = isBusyScreen ? 'busy' : 'online';
    if (lastPresenceRef.current === nextStatus) return;
    lastPresenceRef.current = nextStatus;
    updateMyProfile(profile.uid, profile.playerCode, {
      isOnline: true,
      presenceStatus: nextStatus,
    }).catch(() => {});
  }, [profile?.uid, profile?.playerCode, isBusyScreen]);

  React.useEffect(() => {
    if (!profile) return;
    const markOffline = () => {
      lastPresenceRef.current = 'offline';
      updateMyProfile(profile.uid, profile.playerCode, {
        isOnline: false,
        presenceStatus: 'offline',
      }).catch(() => {});
    };
    window.addEventListener('pagehide', markOffline);
    window.addEventListener('beforeunload', markOffline);
    return () => {
      window.removeEventListener('pagehide', markOffline);
      window.removeEventListener('beforeunload', markOffline);
    };
  }, [profile?.uid, profile?.playerCode]);

  // Subscribe to active online room
  React.useEffect(() => {
    if (!activeRoomId || !uid) return;
    const unsubRoom = subscribeRoom(activeRoomId, setRoom);
    const unsubPlayers = subscribeRoomPlayers(activeRoomId, setRoomPlayers);
    const unsubMsgs = subscribeRoomMessages(activeRoomId, setRoomMessages);
    return () => {
      unsubRoom();
      unsubPlayers();
      unsubMsgs();
    };
  }, [activeRoomId, uid]);

  // Countdown timer for punishment screen
  React.useEffect(() => {
    if (screen !== 'punishment' || currentDareSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setCurrentDareSeconds((s) => {
        const next = Math.max(0, s - 1);
        if (next <= 5 && next > 0) {
          playSfx('tick', muted, vibrationEnabled);
        } else if (next === 0) {
          playSfx('alert', muted, vibrationEnabled);
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [screen, currentDareSeconds, muted, vibrationEnabled]);

  const handleGoogleLogin = async () => {
    try {
      playSfx('tap', muted, vibrationEnabled);
      await signInWithPopup(auth, googleProvider);
      showToast('تم تسجيل الدخول بجوجل بنجاح!', 'success');
    } catch {
      showToast('تم إلغاء تسجيل الدخول أو تعذر الفتح.', 'warning');
    }
  };

  const handleSignOut = async () => {
    if (profile) {
      lastPresenceRef.current = 'offline';
      await updateMyProfile(profile.uid, profile.playerCode, {
        isOnline: false,
        presenceStatus: 'offline',
      }).catch(() => {});
    }
    await signOut(auth);
    setActiveRoomId(null);
    setRoom(null);
    setScreen('home');
    showToast('تم تسجيل الخروج.', 'info');
  };

  const isAdult18 =
    profile && typeof profile.isAdult18 === 'boolean' ? profile.isAdult18 : guestIsAdult18;

  React.useEffect(() => {
    if (!isAdult18 && LEVEL_META[difficulty].isAdult) {
      setDifficulty('normal');
    }
  }, [isAdult18, difficulty]);

  const requestCameraWithWarning = React.useCallback((action: () => void) => {
    setPendingCameraAction(() => action);
    setCameraWarningOpen(true);
  }, []);

  const openViewProfile = React.useCallback((target: ViewedProfileData, returnTo: ScreenId) => {
    setViewedProfile(target);
    setViewProfileReturn(returnTo);
    setScreen('view_profile');
  }, []);

  const handleCompleteSignup = async (data: {
    displayName: string;
    gender: GenderType;
    bio: string;
    photoUrl?: string;
    isAdult18: boolean;
  }) => {
    setGuestIsAdult18(data.isAdult18);
    try {
      localStorage.setItem(ADULT_STORAGE_KEY, String(data.isAdult18));
    } catch {
      // Ignore storage error
    }
    if (!data.isAdult18 && LEVEL_META[difficulty].isAdult) {
      setDifficulty('normal');
    }
    if (profile) {
      try {
        await updateMyProfile(profile.uid, profile.playerCode, {
          displayName: data.displayName,
          gender: data.gender,
          bio: data.bio,
          ...(data.photoUrl ? { photoUrl: data.photoUrl } : {}),
          isAdult18: data.isAdult18,
          onboardingComplete: true,
        });
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                displayName: data.displayName,
                gender: data.gender,
                bio: data.bio,
                photoUrl: data.photoUrl || prev.photoUrl,
                isAdult18: data.isAdult18,
                onboardingComplete: true,
              }
            : prev,
        );
        if (authUser) {
          await updateMyPrivateSettings(authUser.uid, {
            isAge18Verified: data.isAdult18,
          }).catch(() => {});
          setPrivSettings((p) => (p ? { ...p, isAge18Verified: data.isAdult18 } : p));
        }
        showToast('تم حفظ حسابك! أهلاً بيك في مفيش هروب.', 'success');
      } catch {
        showToast('تم حفظ الإعدادات محلياً، جرّب تاني بعد شوية.', 'warning');
      }
    } else {
      showToast('تم تأكيد بياناتك للعب الأوفلاين!', 'success');
    }
    setScreen('home');
  };

  const requireConsentAndAuth = (action: () => void) => {
    if (!isAdult18) {
      showToast('الأونلاين للكبار 18+ فقط.', 'warning');
      return;
    }
    if (!authUser || !profile) {
      showToast('سجّل دخولك بجوجل الأول عشان تلعب أونلاين.', 'warning');
      setScreen('signup');
      return;
    }
    if (profile.moderationStatus === 'banned') {
      setScreen('banned');
      return;
    }
    if (profile.moderationStatus === 'suspended_3d' || profile.moderationStatus === 'pending_review') {
      setScreen('suspended');
      return;
    }
    if (!privSettings?.monitoringConsent) {
      setPendingConsentAction(() => action);
      setConsentOpen(true);
      return;
    }
    action();
  };

  const handleAcceptConsent = async () => {
    setConsentOpen(false);
    if (authUser) {
      try {
        await updateMyPrivateSettings(authUser.uid, {
          monitoringConsent: true,
          isAge18Verified: true,
        });
        setPrivSettings((p) => (p ? { ...p, monitoringConsent: true, isAge18Verified: true } : p));
      } catch {
        // Proceed smoothly
      }
    }
    const next = pendingConsentAction;
    setPendingConsentAction(null);
    if (next) next();
  };

  const handleSelectMode = (nextMode: GameMode) => {
    playSfx('tap', muted, vibrationEnabled);
    if (nextMode === 'online' && !isAdult18) {
      showToast('الأونلاين للكبار 18+ فقط.', 'warning');
      return;
    }
    setMode(nextMode);
    if (nextMode === 'online') {
      requireConsentAndAuth(() => setScreen('difficulty'));
    } else {
      setScreen('difficulty');
    }
  };

  // --- OFFLINE GAME HANDLERS ---
  const drawOfflineCard = async (
    type: 'truth' | 'dare',
    playerId: string,
    playerName: string,
    lvl: DifficultyLevel = difficulty,
  ) => {
    setLoadingCard(true);
    if (!playerUsedOfflineRef.current[playerId]) {
      playerUsedOfflineRef.current[playerId] = new Set<string>();
    }
    const card = await fetchGameCard({
      mode: 'offline',
      type,
      level: lvl,
      currentPlayer: playerName,
      playerNames: offlinePlayers.map((p) => p.name),
      usedPrompts: usedOfflinePromptsRef.current,
      playerHistory: playerUsedOfflineRef.current[playerId],
      round: offlineRound,
    });
    usedOfflinePromptsRef.current.add(card.text);
    playerUsedOfflineRef.current[playerId].add(card.text);
    setCurrentCardText(card.text);
    setCurrentCardSource(card.source);
    if (type === 'dare') {
      setCurrentDareSeconds(card.seconds || 45);
    }
    setLoadingCard(false);
  };

  const handleAddOfflinePlayer = (rawName: string): string | null => {
    const clean = rawName.trim();
    if (!clean) return 'اكتب اسم اللاعب الأول.';
    if (offlinePlayers.length >= 10) return 'الحد الأقصى 10 لاعبين في الأوفلاين.';
    if (offlinePlayers.some((p) => p.name === clean)) return 'الاسم ده مضاف قبل كده.';
    const newPlayer: OfflinePlayer = {
      id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: clean,
      color: AVATAR_COLORS[offlinePlayers.length % AVATAR_COLORS.length],
      score: 0,
      skipUsed: false,
      daresDone: 0,
    };
    playSfx('tap', muted, vibrationEnabled);
    setOfflinePlayers((prev) => [...prev, newPlayer]);
    return null;
  };

  const handleRemoveOfflinePlayer = (id: string) => {
    playSfx('tap', muted, vibrationEnabled);
    setOfflinePlayers((prev) => prev.filter((p) => p.id !== id));
  };

  const startOfflineGame = async () => {
    if (offlinePlayers.length < 2) return;
    playSfx('next', muted, vibrationEnabled);
    setOfflineRound(1);
    setOfflineTurnIdx(0);
    setOfflinePlayers((prev) =>
      prev.map((p) => ({ ...p, score: 0, skipUsed: false, daresDone: 0 })),
    );
    setScreen('offline_question');
    await drawOfflineCard('truth', offlinePlayers[0].id, offlinePlayers[0].name, difficulty);
  };

  const advanceOfflineTurn = async (addPoints = 0, completedDare = false) => {
    const current = offlinePlayers[offlineTurnIdx];
    if (current && (addPoints > 0 || completedDare)) {
      setOfflinePlayers((prev) =>
        prev.map((p, idx) =>
          idx === offlineTurnIdx
            ? {
                ...p,
                score: p.score + addPoints,
                daresDone: p.daresDone + (completedDare ? 1 : 0),
              }
            : p,
        ),
      );
    }
    const nextIdx = (offlineTurnIdx + 1) % offlinePlayers.length;
    if (nextIdx === 0) setOfflineRound((r) => r + 1);
    setOfflineTurnIdx(nextIdx);
    const nextPlayer = offlinePlayers[nextIdx];
    setScreen('offline_question');
    playSfx(completedDare ? 'success' : 'next', muted, vibrationEnabled);
    await drawOfflineCard('truth', nextPlayer.id, nextPlayer.name, difficulty);
  };

  const handleOfflineTakeDare = async () => {
    const current = offlinePlayers[offlineTurnIdx];
    if (!current) return;
    playSfx('dare', muted, vibrationEnabled);
    setScreen('punishment');
    await drawOfflineCard('dare', current.id, current.name, difficulty);
  };

  const handleOfflineSkip = async () => {
    const current = offlinePlayers[offlineTurnIdx];
    if (!current || current.skipUsed) return;
    setOfflinePlayers((prev) =>
      prev.map((p, idx) => (idx === offlineTurnIdx ? { ...p, skipUsed: true } : p)),
    );
    showToast(`${current.name} استخدم التخطي الوحيد في اللعبة.`, 'info');
    await advanceOfflineTurn(0, false);
  };

  // --- ONLINE ROOM & GAME HANDLERS ---
  const handleJoinRoomByCode = async (code: string) => {
    if (!isAdult18) {
      showToast('الأونلاين للكبار 18+ فقط.', 'warning');
      return;
    }
    if (!authUser || !profile) {
      showToast('سجّل دخولك بجوجل الأول عشان تدخل غرفة.', 'warning');
      setScreen('signup');
      return;
    }
    const found = await findRoomByCode(code);
    if (!found) {
      showToast('مفيش غرفة بالكود ده — اتأكد من الكود وحاول تاني.', 'warning');
      return;
    }
    if (found.status === 'finished') {
      showToast('الغرفة دي انتهت بالفعل.', 'info');
      return;
    }
    try {
      await joinOnlineRoom(found.roomId, profile);
      setActiveRoomId(found.roomId);
      setDifficulty(found.level);
      setMode('online');
      setScreen('room_lobby');
      showToast(`دخلت غرفة ${found.hostName}!`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'تعذر الدخول للغرفة.', 'error');
    }
  };

  const handleStartOnlineLobby = async (playType: OnlinePlayType = 'chat', inviteUids: string[] = []) => {
    if (!profile) return;
    const allowedInviteUids = inviteUids.filter((targetUid) => {
      const friend = friends.find((f) => f.uid === targetUid);
      return friend?.presenceStatus !== 'busy';
    });
    if (inviteUids.length > 0 && allowedInviteUids.length === 0) {
      showToast('اللاعب مشغول في لعبة دلوقتي، جرب بعد شوية.', 'warning');
      return;
    }
    try {
      const roomId = await createOnlineRoom(profile, difficulty, playType);
      setActiveRoomId(roomId);
      setMode('online');
      setScreen('room_lobby');
      for (const targetUid of allowedInviteUids.slice(0, 3)) {
        await sendGameInvite(roomId, profile, targetUid, difficulty, playType);
      }
      if (allowedInviteUids.length > 0) {
        showToast(`تم إرسال الدعوة لـ ${allowedInviteUids.length} من صحابك!`, 'success');
      }
    } catch {
      showToast('تعذر إنشاء الغرفة دلوقتي.', 'error');
    }
  };

  const drawOnlineCard = async (targetRoom: OnlineRoom, type: 'truth' | 'dare', turnUid: string) => {
    setLoadingCard(true);
    if (!playerUsedOnlineRef.current[turnUid]) {
      playerUsedOnlineRef.current[turnUid] = new Set<string>();
    }
    const turnPlayer = roomPlayers.find((p) => p.uid === turnUid)?.displayName || profile?.displayName || 'اللاعب';
    const card = await fetchGameCard({
      mode: 'online',
      playType: targetRoom.mode,
      type,
      level: targetRoom.level,
      currentPlayer: turnPlayer,
      playerNames: roomPlayers.map((p) => p.displayName),
      usedPrompts: usedOnlinePromptsRef.current,
      playerHistory: playerUsedOnlineRef.current[turnUid],
      round: targetRoom.round || 1,
    });
    usedOnlinePromptsRef.current.add(card.text);
    playerUsedOnlineRef.current[turnUid].add(card.text);
    await updateRoomState(targetRoom.roomId, {
      status: 'playing',
      currentTurnUid: turnUid,
      currentCardType: type,
      currentCardText: card.text,
      currentCardSource: card.source,
      dareSeconds: card.seconds || 45,
    });
    setCurrentCardText(card.text);
    setCurrentCardSource(card.source);
    if (type === 'dare') setCurrentDareSeconds(card.seconds || 45);
    setLoadingCard(false);
  };

  const skipCurrentOnlineTurn = async () => {
    if (!room || !profile) return;
    const currentIdx = roomPlayers.findIndex((p) => p.uid === room.currentTurnUid);
    const nextIdx = roomPlayers.length > 0 ? (currentIdx + 1) % roomPlayers.length : 0;
    const nextTurnUid = roomPlayers[nextIdx]?.uid || profile.uid;
    await drawOnlineCard(room, 'truth', nextTurnUid);
  };

  const handleModerationViolation = async (
    verdict: string,
    source: 'ai_chat' | 'ai_camera',
    targetRoomId?: string,
  ) => {
    if (!profile) return;
    const decision = await evaluateStrikeOnServer({
      verdict,
      warningCount: localWarningCount,
      severeWarningCount: localSevereCount,
    });

    // Uncertain cases go to human admin review WITHOUT penalizing the player or assigning Black Coin
    if (decision.action === 'review_only') {
      await submitReport({
        reporterUid: profile.uid,
        reportedUid: profile.uid,
        reportedName: profile.displayName,
        roomId: targetRoomId || activeRoomId || undefined,
        reason: 'other',
        details:
          source === 'ai_camera'
            ? 'حالة اشتباه غير مؤكدة من الكاميرا — محولة للمراجعة البشرية بدون عقوبة تلقائية (بدون حفظ أي صورة).'
            : 'حالة اشتباه غير مؤكدة من الشات — محولة للمراجعة البشرية بدون عقوبة تلقائية.',
        source,
      }).catch(() => {});
      showToast(decision.messageAr, 'info');
      return;
    }

    setLocalWarningCount(decision.nextWarningCount);
    setLocalSevereCount(decision.nextSevereCount);

    // Only confirmed violations assign the Black Coin persistently
    await updateMyProfile(profile.uid, profile.playerCode, {
      warningCount: decision.nextWarningCount,
      severeWarningCount: decision.nextSevereCount,
      respectScore: Math.min(profile.respectScore ?? 100, 40),
      reputationBadge: false,
      reputationCoin: 'black',
    }).catch(() => {});
    setProfile((prev) =>
      prev
        ? {
            ...prev,
            warningCount: decision.nextWarningCount,
            severeWarningCount: decision.nextSevereCount,
            respectScore: Math.min(prev.respectScore ?? 100, 40),
            reputationBadge: false,
            reputationCoin: 'black',
          }
        : prev,
    );

    await submitReport({
      reporterUid: profile.uid,
      reportedUid: profile.uid,
      reportedName: profile.displayName,
      roomId: targetRoomId || activeRoomId || undefined,
      reason:
        verdict === 'threat'
          ? 'threat'
          : verdict === 'underage' || verdict === 'underage_risk'
            ? 'underage'
            : verdict === 'nudity' || verdict === 'sexual'
              ? 'nudity'
              : 'profanity',
      details:
        source === 'ai_camera'
          ? 'اشتباه تلقائي من فحص الكاميرا (بدون حفظ أي صورة).'
          : 'تم رصد الرسالة بواسطة فلتر الذكاء الاصطناعي في السيرفر.',
      source,
    }).catch(() => {});

    playSfx('warning', muted, vibrationEnabled);

    if (decision.action === 'warning') {
      setStrikeWarning({
        action: 'warning',
        count: Math.min(3, decision.nextWarningCount),
        messageAr: decision.messageAr,
      });
      return;
    }

    if (decision.action === 'skip_turn') {
      setStrikeWarning({
        action: 'skip_turn',
        count: Math.min(3, decision.nextWarningCount),
        messageAr: decision.messageAr,
      });
      await skipCurrentOnlineTurn().catch(() => {});
      return;
    }

    if (decision.action === 'permanent_ban_review') {
      await handleLeaveOnlineRoom();
      showToast(decision.messageAr, 'warning');
      setScreen('suspended');
      return;
    }

    // suspend_3d or underage_hold
    await handleLeaveOnlineRoom();
    showToast(decision.messageAr, 'error');
    setScreen('suspended');
  };

  const handleStartRoomGame = async () => {
    if (!room || !profile) return;
    if (roomPlayers.length < 2) {
      showToast('لازم يكون فيه من 2 لـ 4 لاعبين عشان تبدأ الأونلاين.', 'warning');
      return;
    }
    if (roomPlayers.length > 4) {
      showToast('الحد الأقصى في الأونلاين 4 لاعبين فقط.', 'warning');
      return;
    }
    const startNow = async () => {
      const firstTurn = roomPlayers[0]?.uid || profile.uid;
      playSfx('next', muted, vibrationEnabled);
      await drawOnlineCard(room, 'truth', firstTurn);
      if (room.mode === 'video') {
        setScreen('online_video');
      } else {
        setScreen('online_chat');
      }
    };

    if (room.mode === 'video') {
      requestCameraWithWarning(() => {
        void startNow();
      });
      return;
    }
    await startNow();
  };

  const handleSendRoomChat = async (text: string) => {
    if (!room || !profile) return;
    setSendingMsg(true);
    const recentContext = roomMessages.slice(-6).map((m) => `${m.senderName}: ${m.text}`);
    const mod = await moderateChatMessage(text, recentContext);
    if (!mod.allowed) {
      await handleModerationViolation(mod.verdict, 'ai_chat', room.roomId);
      setSendingMsg(false);
      return;
    }
    await postRoomMessage(room.roomId, profile, text, 'chat');
    setSendingMsg(false);
  };

  const handleOnlineAnswered = async () => {
    if (!room || !profile) return;
    const currentIdx = roomPlayers.findIndex((p) => p.uid === room.currentTurnUid);
    const nextIdx = roomPlayers.length > 0 ? (currentIdx + 1) % roomPlayers.length : 0;
    const nextTurnUid = roomPlayers[nextIdx]?.uid || profile.uid;
    const currentP = roomPlayers[currentIdx];
    if (currentP) {
      await updateRoomPlayer(room.roomId, currentP.uid, { score: (currentP.score || 0) + 10 });
    }
    const nextPoints = (profile.points || 0) + 10;
    const nextGames = (profile.gamesPlayed || 0) + 1;
    const prevCoin = getReputationCoin(profile);
    const shouldAwardGold =
      prevCoin === 'none' &&
      nextGames >= GOLD_COIN_MIN_GAMES &&
      (profile.warningCount || 0) === 0 &&
      (profile.severeWarningCount || 0) === 0 &&
      (profile.moderationStatus || 'active') === 'active' &&
      (profile.respectScore ?? 100) >= 60;

    await updateMyProfile(profile.uid, profile.playerCode, {
      points: nextPoints,
      gamesPlayed: nextGames,
      ...(shouldAwardGold ? { reputationBadge: true, reputationCoin: 'gold' as const } : {}),
    }).catch(() => {});
    setProfile((p) =>
      p
        ? {
            ...p,
            points: nextPoints,
            gamesPlayed: nextGames,
            ...(shouldAwardGold ? { reputationBadge: true, reputationCoin: 'gold' as const } : {}),
          }
        : p,
    );
    if (shouldAwardGold) {
      showToast('مبروك! كسبت عملة الاحترام الذهبية بعد 5 ألعاب نظيفة!', 'success');
    }
    playSfx('success', muted, vibrationEnabled);
    await drawOnlineCard(room, 'truth', nextTurnUid);
  };

  const handleOnlineTakeDare = async () => {
    if (!room) return;
    playSfx('dare', muted, vibrationEnabled);
    await drawOnlineCard(room, 'dare', room.currentTurnUid);
    setScreen('punishment');
  };

  const handleOnlineDareDone = async () => {
    if (!room || !profile) return;
    await updateMyProfile(profile.uid, profile.playerCode, {
      daresCompleted: (profile.daresCompleted || 0) + 1,
      points: (profile.points || 0) + 15,
    }).catch(() => {});
    setProfile((p) =>
      p ? { ...p, daresCompleted: p.daresCompleted + 1, points: p.points + 15 } : p,
    );
    await handleOnlineAnswered();
    setScreen(room.mode === 'video' ? 'online_video' : 'online_chat');
  };

  const handleLeaveOnlineRoom = async () => {
    if (activeRoomId && uid) {
      await leaveOnlineRoom(activeRoomId, uid);
    }
    setActiveRoomId(null);
    setRoom(null);
    setRoomPlayers([]);
    setRoomMessages([]);
    setScreen('home');
  };

  const handleOpenReportFrom = (from: ScreenId) => {
    setReportReturnScreen(from);
    setScreen('report');
  };

  const handleSubmitReport = async (
    target: RoomPlayer,
    reason: ReportReason,
    details: string,
  ) => {
    if (!profile) {
      showToast('تم إرسال البلاغ وحظره.', 'success');
      setScreen('home');
      return;
    }
    await submitReport({
      reporterUid: profile.uid,
      reportedUid: target.uid,
      reportedName: target.displayName,
      roomId: activeRoomId || undefined,
      reason,
      details,
      source: 'user',
    });
    await blockUser(profile.uid, target.uid).catch(() => {});
    setPrivSettings((p) =>
      p
        ? { ...p, blockedUserIds: Array.from(new Set([...(p.blockedUserIds || []), target.uid])) }
        : p,
    );
    await handleLeaveOnlineRoom();
    showToast('تم إرسال البلاغ وحظر المستخدم والخروج من الغرفة.', 'success');
  };

  const handleAppeal = async (message: string) => {
    if (!profile) return;
    await submitAppeal({
      user: profile,
      moderationStatus:
        profile.moderationStatus === 'banned'
          ? 'banned'
          : profile.moderationStatus === 'pending_review'
            ? 'pending_review'
            : 'suspended_3d',
      message,
    });
    showToast('تم إرسال الاعتراض لمراجعة الإدارة.', 'success');
  };

  const handleOpenAdmin = async () => {
    setScreen('admin');
    try {
      const data = await loadAdminQueue();
      setAdminReports(data.reports);
      setAdminAppeals(data.appeals);
      setAdminUsers(data.users || []);
    } catch {
      showToast('تعذر تحميل قائمة المراجعة.', 'error');
    }
  };

  const currentOfflinePlayer = offlinePlayers[offlineTurnIdx] || offlinePlayers[0];
  const isOnlineProtectedScreen =
    screen === 'room_lobby' ||
    screen === 'online_chat' ||
    screen === 'online_video' ||
    screen === 'report' ||
    screen === 'view_profile';

  const desktopNavItems: Array<{ id: ScreenId; label: string; icon: React.ReactNode }> = [
    { id: 'home', label: 'الرئيسية', icon: <Home className="w-4 h-4" /> },
    { id: 'difficulty', label: 'بدء لعبة', icon: <Play className="w-4 h-4" /> },
    { id: 'friends', label: 'أصدقائي', icon: <Users className="w-4 h-4" /> },
    { id: 'profile', label: 'بروفايلي', icon: <UserIcon className="w-4 h-4" /> },
    { id: 'report', label: 'الإبلاغ', icon: <Flag className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen app-bg flex flex-col lg:flex-row text-white" dir="rtl">
      {/* Desktop Navigation Rail (keeps desktop 1440px viewport balanced & navigable) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-72 shrink-0 border-l border-white/10 bg-[#120724]/80 backdrop-blur-xl p-6 justify-between">
        <div>
          <div className="flex items-center gap-3 mb-8">
            <div
              className="w-11 h-11 rounded-2xl flex items-center justify-center shadow-lg shrink-0"
              style={{
                background: 'linear-gradient(135deg, #FF3D81 0%, #8B5CF6 100%)',
                transform: 'rotate(-6deg)',
              }}
            >
              <span className="text-xl font-black text-white" style={{ transform: 'rotate(6deg)' }} dir="ltr">
                ?!
              </span>
            </div>
            <div>
              <h2 className="text-xl font-black text-white leading-none">مفيش هروب</h2>
              <p className="text-[11px] text-white/55 mt-1">اللهجة المصرية</p>
            </div>
          </div>

          <nav className="space-y-1.5">
            {desktopNavItems.map((item) => {
              const active = screen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    const go = () => {
                      if (item.id === 'friends' && !authUser) {
                        showToast('سجّل دخولك بجوجل للوصول لقائمة الأصدقاء.', 'warning');
                        setScreen('profile');
                        return;
                      }
                      setScreen(item.id);
                    };
                    if (item.id === screen) return;
                    if (screen === 'room_lobby' || screen === 'online_chat' || screen === 'online_video') {
                      requestLeave('هتطلع من الغرفة الحالية، متأكد؟', () => {
                        handleLeaveOnlineRoom().then(go);
                      });
                      return;
                    }
                    if (screen === 'offline_question' || screen === 'punishment') {
                      requestLeave('هتطلع من الدور الحالي، متأكد؟', go);
                      return;
                    }
                    go();
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold transition ${
                    active
                      ? 'btn-gradient-primary text-white'
                      : 'text-white/70 hover:text-white hover:bg-white/6'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}

            {isAdmin && (
              <button
                type="button"
                onClick={handleOpenAdmin}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold transition ${
                  screen === 'admin'
                    ? 'bg-rose-600 text-white'
                    : 'text-rose-300 hover:bg-rose-500/15'
                }`}
              >
                <ShieldAlert className="w-4 h-4" />
                <span>لوحة الأدمن</span>
              </button>
            )}
          </nav>

          <div className="mt-8 p-4 rounded-2xl bg-amber-500/10 border border-amber-400/25 space-y-2">
            <div className="flex items-center gap-2">
              <GoldenCoinBadge size="xs" variant="gold" />
              <span className="text-xs font-extrabold text-amber-200">العملة الذهبية</span>
            </div>
            <p className="text-[11px] text-amber-100/80 leading-relaxed">
              تُمنح تلقائياً بعد 5 ألعاب نظيفة بدون أي تحذير أو مخالفة.
            </p>
            <div className="flex items-center gap-2 pt-1">
              <GoldenCoinBadge size="xs" variant="black" />
              <span className="text-xs font-extrabold text-rose-300">العملة السوداء</span>
            </div>
            <p className="text-[11px] text-white/70 leading-relaxed">
              تظهر للحسابات اللي عليها تحذيرات أو مخالفات سلوكية.
            </p>
          </div>
        </div>

        <div className="space-y-3 pt-6 border-t border-white/10">
          <div className="flex items-center gap-2 text-xs text-white/60">
            <Sparkles className="w-4 h-4 text-[#FF3D81]" />
            <span>330+ سؤال وعقاب محفوظ أوفلاين</span>
          </div>
          {profile ? (
            <div className="flex items-center gap-2.5 text-xs">
              <span className="font-bold text-white truncate">{profile.displayName}</span>
              {getReputationCoin(profile) !== 'none' && (
                <GoldenCoinBadge
                  size="xs"
                  variant={getReputationCoin(profile) === 'black' ? 'black' : 'gold'}
                />
              )}
              <span className="text-white/45 mr-auto tabular-nums" dir="ltr">{profile.playerCode}</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleGoogleLogin}
              className="w-full h-10 rounded-xl btn-gradient-primary text-xs font-extrabold text-white"
            >
              تسجيل الدخول بجوجل
            </button>
          )}
        </div>
      </aside>

      {/* Main App Stage */}
      <main className="flex-1 flex items-center justify-center lg:py-6 lg:px-8 min-h-screen">
        <div
          key={screen}
          className="w-full min-h-screen lg:min-h-[760px] lg:max-h-[860px] lg:h-[88vh] lg:max-w-[440px] lg:rounded-[38px] lg:border lg:border-white/12 lg:shadow-[0_30px_90px_-20px_rgba(0,0,0,0.85)] app-bg flex flex-col overflow-y-auto animate-screen-enter relative"
        >
          <AntiCaptureShield active={isOnlineProtectedScreen}>
            {screen === 'signup' && (
              <SignupScreen
                profile={profile}
                isSignedIn={Boolean(authUser)}
                onGoogleLogin={handleGoogleLogin}
                onComplete={handleCompleteSignup}
                onSkipToOffline={() => setScreen('home')}
              />
            )}

            {screen === 'home' && (
              <HomeScreen
                profile={profile}
                isSignedIn={Boolean(authUser)}
                onSelectMode={handleSelectMode}
                onOpenProfile={() => setScreen('profile')}
                onOpenFriends={() => {
                  if (!authUser) {
                    showToast('سجّل دخولك بجوجل الأول.', 'warning');
                    setScreen('signup');
                    return;
                  }
                  openFriendsFrom('home');
                }}
                onOpenSettings={() => setSettingsOpen(true)}
                onGoogleLogin={handleGoogleLogin}
                incomingInvitesCount={gameInvites.length + friendRequests.length}
              />
            )}

            {screen === 'difficulty' && (
              <DifficultyScreen
                selected={difficulty}
                mode={mode}
                isAdult18={isAdult18}
                onSelect={(lvl) => {
                  playSfx('tap', muted, vibrationEnabled);
                  setDifficulty(lvl);
                }}
                onStart={() => {
                  if (mode === 'offline') {
                    setScreen('offline_players');
                  } else {
                    requireConsentAndAuth(() => handleStartOnlineLobby('chat'));
                  }
                }}
                onJoinRoomByCode={handleJoinRoomByCode}
                onBack={() => setScreen('home')}
                onOpenSettings={() => setSettingsOpen(true)}
              />
            )}

          {screen === 'offline_players' && (
            <OfflinePlayersScreen
              players={offlinePlayers}
              onAddPlayer={handleAddOfflinePlayer}
              onRemovePlayer={handleRemoveOfflinePlayer}
              onStartGame={startOfflineGame}
              onBack={() => setScreen('difficulty')}
              onOpenSettings={() => setSettingsOpen(true)}
            />
          )}

          {screen === 'offline_question' && currentOfflinePlayer && (
            <OfflineQuestionScreen
              round={offlineRound}
              player={currentOfflinePlayer}
              level={difficulty}
              questionText={currentCardText}
              questionSource={currentCardSource}
              loading={loadingCard}
              onAnswered={() => advanceOfflineTurn(10, false)}
              onTakeDare={handleOfflineTakeDare}
              onSkip={handleOfflineSkip}
              onQuit={() => requestLeave('هتطلع من الدور الحالي وتوقف اللعبة؟', () => setScreen('home'))}
              onOpenScoreboard={() => setScoreboardOpen(true)}
              onBack={() =>
                requestLeave('هتطلع من الدور الحالي وترجع لقائمة اللاعبين؟', () =>
                  setScreen('offline_players'),
                )
              }
              onOpenSettings={() => setSettingsOpen(true)}
            />
          )}

          {screen === 'punishment' && (
            <PunishmentScreen
              playerName={
                mode === 'online'
                  ? roomPlayers.find((p) => p.uid === room?.currentTurnUid)?.displayName ||
                    profile?.displayName ||
                    'اللاعب'
                  : currentOfflinePlayer?.name || 'اللاعب'
              }
              dareText={currentCardText}
              secondsLeft={currentDareSeconds}
              isOnline={mode === 'online'}
              confirmCount={mode === 'online' ? 1 : undefined}
              neededConfirms={mode === 'online' ? Math.max(1, roomPlayers.length - 1) : undefined}
              onDone={() => {
                if (mode === 'online') {
                  handleOnlineDareDone();
                } else {
                  advanceOfflineTurn(15, true);
                }
              }}
              onQuit={() => {
                if (mode === 'online') {
                  requestLeave('هتطلع من الدور والغرفة الحالية؟', () => {
                    handleLeaveOnlineRoom();
                  });
                } else {
                  requestLeave('هتطلع من الدور الحالي وتوقف اللعبة؟', () => setScreen('home'));
                }
              }}
              onReport={mode === 'online' ? () => handleOpenReportFrom('punishment') : undefined}
              onBack={() => {
                if (mode === 'online') {
                  setScreen(room?.mode === 'video' ? 'online_video' : 'online_chat');
                } else {
                  setScreen('offline_question');
                }
              }}
              onOpenSettings={() => setSettingsOpen(true)}
            />
          )}

          {screen === 'profile' && (
            <ProfileScreen
              profile={profile}
              isSignedIn={Boolean(authUser)}
              isAdmin={isAdmin}
              friendsCount={friends.length}
              onlineFriendsCount={
                friends.filter((f) => (f.presenceStatus || (f.isOnline ? 'online' : 'offline')) !== 'offline').length
              }
              onGoogleLogin={handleGoogleLogin}
              onSignOut={handleSignOut}
              onSaveProfile={async (name, color, bio) => {
                if (!profile) return;
                await updateMyProfile(profile.uid, profile.playerCode, {
                  displayName: name,
                  avatarColor: color,
                  ...(bio !== undefined ? { bio } : {}),
                });
                setProfile((p) =>
                  p
                    ? {
                        ...p,
                        displayName: name,
                        avatarColor: color,
                        ...(bio !== undefined ? { bio } : {}),
                      }
                    : p,
                );
                showToast('تم حفظ تعديلات البروفايل!', 'success');
              }}
              onChangePhoto={async (dataUrl) => {
                if (!profile) return;
                await updateMyProfile(profile.uid, profile.playerCode, { photoUrl: dataUrl });
                setProfile((p) => (p ? { ...p, photoUrl: dataUrl } : p));
                showToast('تم تغيير صورة البروفايل!', 'success');
              }}
              onRemovePhoto={async () => {
                if (!profile) return;
                await updateMyProfile(profile.uid, profile.playerCode, { photoUrl: '' });
                setProfile((p) => (p ? { ...p, photoUrl: '' } : p));
                showToast('تم مسح صورة البروفايل.', 'info');
              }}
              onOpenFriends={() => openFriendsFrom('profile')}
              onOpenInvite={() => setScreen('invite')}
              onOpenAdmin={handleOpenAdmin}
              onBack={() => setScreen('home')}
              onOpenSettings={() => setSettingsOpen(true)}
              onCopyId={(code) => {
                navigator.clipboard?.writeText(code).catch(() => {});
                showToast(`اتنسخ الـ ID: ${code}`, 'success');
              }}
            />
          )}

          {screen === 'view_profile' && viewedProfile && (
            <ViewProfileScreen
              player={viewedProfile}
              isFriend={friends.some((f) => f.uid === viewedProfile.uid)}
              onAddFriend={async () => {
                if (!profile) {
                  showToast('سجّل دخولك بجوجل الأول.', 'warning');
                  return;
                }
                await sendFriendRequest(profile, {
                  uid: viewedProfile.uid,
                  displayName: viewedProfile.displayName,
                  playerCode: viewedProfile.playerCode || '#PL-00000',
                  avatarColor: viewedProfile.avatarColor,
                  photoUrl: viewedProfile.photoUrl,
                  gender: viewedProfile.gender,
                  bio: viewedProfile.bio,
                  reputationBadge: viewedProfile.reputationBadge,
                  reputationCoin: viewedProfile.reputationCoin,
                  isOnline: Boolean(viewedProfile.isOnline),
                });
                showToast(`تم إرسال طلب صداقة لـ ${viewedProfile.displayName}.`, 'success');
              }}
              onInviteToPlay={async () => {
                const friend = friends.find((f) => f.uid === viewedProfile.uid);
                if (friend?.presenceStatus === 'busy' || viewedProfile.presenceStatus === 'busy') {
                  showToast('اللاعب مشغول في لعبة دلوقتي، جرب بعد شوية.', 'warning');
                  return;
                }
                requireConsentAndAuth(() => handleStartOnlineLobby('chat', [viewedProfile.uid]));
              }}
              onReport={() => handleOpenReportFrom('view_profile')}
              onBlock={async () => {
                if (!profile) return;
                await blockUser(profile.uid, viewedProfile.uid);
                await removeFriend(profile.uid, viewedProfile.uid).catch(() => {});
                setPrivSettings((p) =>
                  p
                    ? {
                        ...p,
                        blockedUserIds: Array.from(new Set([...(p.blockedUserIds || []), viewedProfile.uid])),
                      }
                    : p,
                );
                showToast(`تم حظر ${viewedProfile.displayName}.`, 'warning');
                setScreen(viewProfileReturn);
              }}
              onBack={() => setScreen(viewProfileReturn)}
              onOpenSettings={() => setSettingsOpen(true)}
            />
          )}

          {screen === 'invite' && (
            <InviteFriendScreen
              incomingInvites={gameInvites}
              onSearchCode={findPlayerByCode}
              onJoinRoomByCode={handleJoinRoomByCode}
              onViewProfile={(target) => openViewProfile(target, 'invite')}
              onSendInvite={async (target: PlayerCodeLookup) => {
                if (!profile) return;
                if (target.presenceStatus === 'busy') {
                  showToast('اللاعب مشغول في لعبة دلوقتي، جرب بعد شوية.', 'warning');
                  return;
                }
                let rId = activeRoomId;
                if (!rId) {
                  rId = await createOnlineRoom(profile, difficulty, 'chat');
                  setActiveRoomId(rId);
                }
                await sendGameInvite(rId, profile, target.uid, difficulty, room?.mode || 'chat');
                showToast(`اتبعتت دعوة لـ ${target.displayName}!`, 'success');
              }}
              onRespondInvite={async (inv, accept) => {
                if (accept && !isAdult18) {
                  showToast('الأونلاين للكبار 18+ فقط.', 'warning');
                  return;
                }
                await respondGameInvite(inv.id, accept);
                if (accept && profile) {
                  await joinOnlineRoom(inv.roomId, profile);
                  setActiveRoomId(inv.roomId);
                  setMode('online');
                  setScreen('room_lobby');
                  showToast('انضممت للغرفة!', 'success');
                }
              }}
              onBack={() => setScreen('profile')}
              onOpenSettings={() => setSettingsOpen(true)}
            />
          )}

          {screen === 'friends' && (
            <FriendsScreen
              friends={friends}
              friendRequests={friendRequests}
              blockedIds={privSettings?.blockedUserIds || []}
              onViewFriendProfile={(f) => openViewProfile(f, 'friends')}
              onAddByCode={async (code) => {
                if (!profile) return;
                const found = await findPlayerByCode(code);
                if (!found) {
                  showToast('مفيش لاعب بالـ ID ده.', 'warning');
                  return;
                }
                if (found.uid === profile.uid) {
                  showToast('ده الـ ID بتاعك إنت!', 'warning');
                  return;
                }
                await sendFriendRequest(profile, found);
                showToast(`تم إرسال طلب صداقة لـ ${found.displayName}.`, 'success');
              }}
              onRespondRequest={async (req, accept) => {
                if (!profile) return;
                await respondFriendRequest(req, accept, profile.uid);
                showToast(accept ? `بقيتوا صحاب مع ${req.fromName}!` : 'تم رفض الطلب.', accept ? 'success' : 'info');
              }}
              onRemoveFriend={async (friendUid) => {
                if (!profile) return;
                await removeFriend(profile.uid, friendUid);
                showToast('تم حذف الصديق.', 'info');
              }}
              onBlockFriend={async (targetUid, name) => {
                if (!profile) return;
                await blockUser(profile.uid, targetUid);
                await removeFriend(profile.uid, targetUid).catch(() => {});
                setPrivSettings((p) =>
                  p
                    ? { ...p, blockedUserIds: Array.from(new Set([...(p.blockedUserIds || []), targetUid])) }
                    : p,
                );
                showToast(`تم حظر ${name}.`, 'warning');
              }}
              onUnblockUser={async (targetUid) => {
                if (!profile) return;
                await unblockUser(profile.uid, targetUid);
                setPrivSettings((p) =>
                  p
                    ? { ...p, blockedUserIds: (p.blockedUserIds || []).filter((id) => id !== targetUid) }
                    : p,
                );
                showToast('تم فك الحظر.', 'success');
              }}
              onPlayWithFriends={async (uids) => {
                requireConsentAndAuth(() => handleStartOnlineLobby('chat', uids));
              }}
              onJoinRoomByCode={handleJoinRoomByCode}
              activeRoomCode={room && profile && activeRoomId ? room.roomCode : undefined}
              onBackToRoom={
                room && profile && activeRoomId
                  ? () => setScreen('room_lobby')
                  : undefined
              }
              onInviteToActiveRoom={
                room && profile && activeRoomId
                  ? async (friend) => {
                      await sendGameInvite(room.roomId, profile, friend.uid, room.level, room.mode);
                      showToast(`اتبعتت دعوة لـ ${friend.displayName} للغرفة!`, 'success');
                    }
                  : undefined
              }
              onBack={() => {
                if (friendsReturnScreen === 'room_lobby' && room && activeRoomId) {
                  setScreen('room_lobby');
                } else {
                  setScreen(friendsReturnScreen === 'friends' ? 'home' : friendsReturnScreen);
                }
              }}
              onOpenSettings={() => setSettingsOpen(true)}
            />
          )}

          {screen === 'room_lobby' && room && profile && (
            <RoomLobbyScreen
              room={room}
              players={roomPlayers}
              myUid={profile.uid}
              onViewPlayerProfile={(pl) => openViewProfile(pl, 'room_lobby')}
              onInviteByCode={async (code) => {
                const found = await findPlayerByCode(code);
                if (!found) {
                  showToast('مفيش لاعب بالـ ID ده.', 'warning');
                  return;
                }
                if (found.presenceStatus === 'busy') {
                  showToast('اللاعب مشغول في لعبة دلوقتي، جرب بعد شوية.', 'warning');
                  return;
                }
                await sendGameInvite(room.roomId, profile, found.uid, room.level, room.mode);
                showToast(`اتبعتت دعوة لـ ${found.displayName}.`, 'success');
              }}
              onToggleMode={async (nextMode) => {
                await updateRoomState(room.roomId, { mode: nextMode });
              }}
              onToggleAdultConsent={async () => {
                const list = new Set(room.adultConsentUids || []);
                if (list.has(profile.uid)) list.delete(profile.uid);
                else list.add(profile.uid);
                await updateRoomState(room.roomId, { adultConsentUids: Array.from(list) });
              }}
              onStartRoomGame={handleStartRoomGame}
              onLeaveRoom={() =>
                requestLeave('هتطلع من غرفة اللعب الحالية؟', () => {
                  handleLeaveOnlineRoom();
                })
              }
              onOpenSettings={() => setSettingsOpen(true)}
              onOpenFriends={() => openFriendsFrom('room_lobby')}
            />
          )}

          {screen === 'online_chat' && room && profile && (
            <OnlineChatScreen
              room={room}
              players={roomPlayers}
              messages={roomMessages}
              myUid={profile.uid}
              loadingCard={loadingCard}
              sendingMsg={sendingMsg}
              onViewPlayerProfile={(pl) => openViewProfile(pl, 'online_chat')}
              onSendMessage={handleSendRoomChat}
              onAnswered={handleOnlineAnswered}
              onTakeDare={handleOnlineTakeDare}
              onSwitchToVideo={() => {
                requestCameraWithWarning(() => {
                  updateRoomState(room.roomId, { mode: 'video' }).catch(() => {});
                  setScreen('online_video');
                });
              }}
              onOpenReport={() => handleOpenReportFrom('online_chat')}
              onQuit={() =>
                requestLeave('هتطلع من الدور والغرفة الحالية؟', () => {
                  handleLeaveOnlineRoom();
                })
              }
              onOpenSettings={() => setSettingsOpen(true)}
            />
          )}

          {screen === 'online_video' && room && profile && (
            <OnlineVideoScreen
              room={room}
              players={roomPlayers}
              myUid={profile.uid}
              loadingCard={loadingCard}
              onViewPlayerProfile={(pl) => openViewProfile(pl, 'online_video')}
              onAnswered={handleOnlineAnswered}
              onTakeDare={handleOnlineTakeDare}
              onOpenReport={() => handleOpenReportFrom('online_video')}
              onQuit={() =>
                requestLeave('هتقطع المكالمة وتطلع من الغرفة الحالية؟', () => {
                  handleLeaveOnlineRoom();
                })
              }
              onToggleMedia={(cameraEnabled, micEnabled) => {
                updateRoomPlayer(room.roomId, profile.uid, { cameraEnabled, micEnabled }).catch(() => {});
              }}
              onSafetyIncident={async (verdict, reasonAr) => {
                showToast(reasonAr || 'تم تفعيل الحماية وتغبيش الفيديو.', 'warning');
                await handleModerationViolation(verdict, 'ai_camera', room.roomId);
              }}
            />
          )}

          {screen === 'report' && (
            <ReportScreen
              targets={(() => {
                const others = roomPlayers.filter((p) => p.uid !== profile?.uid);
                if (
                  reportReturnScreen === 'view_profile' &&
                  viewedProfile &&
                  viewedProfile.uid !== profile?.uid &&
                  !others.some((p) => p.uid === viewedProfile.uid)
                ) {
                  return [
                    {
                      uid: viewedProfile.uid,
                      displayName: viewedProfile.displayName,
                      playerCode: viewedProfile.playerCode || '#PL-00000',
                      avatarColor: viewedProfile.avatarColor,
                      photoUrl: viewedProfile.photoUrl,
                      gender: viewedProfile.gender,
                      bio: viewedProfile.bio,
                      reputationBadge: viewedProfile.reputationBadge,
                      reputationCoin: viewedProfile.reputationCoin,
                      ready: true,
                      score: 0,
                      skipUsed: false,
                      adultConsent: true,
                    },
                    ...others,
                  ];
                }
                return others;
              })()}
              onSubmitReport={handleSubmitReport}
              onQuitWithoutReport={async () => {
                requestLeave('هتطلع من الغرفة بدون إرسال بلاغ؟', () => {
                  handleLeaveOnlineRoom();
                });
              }}
              onBack={() => setScreen(reportReturnScreen)}
              onOpenSettings={() => setSettingsOpen(true)}
            />
          )}

          {screen === 'suspended' && (
            <SuspendedScreen
              onAppeal={handleAppeal}
              onPlayOffline={() => {
                setMode('offline');
                setScreen('difficulty');
              }}
            />
          )}

          {screen === 'banned' && (
            <BannedScreen
              onAppeal={handleAppeal}
              onPlayOffline={() => {
                setMode('offline');
                setScreen('difficulty');
              }}
            />
          )}

          {screen === 'admin' && (
            <AdminPanelScreen
              reports={adminReports}
              appeals={adminAppeals}
              users={adminUsers}
              onRefresh={handleOpenAdmin}
              onSetUserStatus={async (targetUid, status) => {
                await adminSetUserStatus(targetUid, status, status === 'active');
                showToast(
                  status === 'active'
                    ? 'تم فتح الحساب وإعادة تفعيله.'
                    : status === 'suspended_3d'
                      ? 'تم إيقاف الحساب 3 أيام.'
                      : 'تم قفل الحساب نهائياً.',
                  status === 'active' ? 'success' : status === 'suspended_3d' ? 'warning' : 'error',
                );
                handleOpenAdmin();
              }}
              onSetUserCoin={async (targetUid, coin) => {
                const nextStatus = coin === 'black' ? 'warned' : 'active';
                await adminSetUserStatus(targetUid, nextStatus, coin === 'gold', coin);
                showToast(
                  coin === 'gold'
                    ? 'تم منح اللاعب العملة الذهبية.'
                    : coin === 'black'
                      ? 'تم منح اللاعب العملة السوداء.'
                      : 'تم سحب العملة من الحساب.',
                  coin === 'gold' ? 'success' : 'warning',
                );
                handleOpenAdmin();
              }}
              onActionReport={async (rep, action) => {
                if (action === 'suspend_3d') {
                  await adminSetUserStatus(rep.reportedUid, 'suspended_3d', false, 'black');
                  await adminUpdateReportStatus(rep.id, 'action_taken');
                  showToast('تم إيقاف الحساب 3 أيام ومنحه العملة السوداء.', 'warning');
                } else if (action === 'ban') {
                  await adminSetUserStatus(rep.reportedUid, 'banned', false, 'black');
                  await adminUpdateReportStatus(rep.id, 'action_taken');
                  showToast('تم قفل الحساب نهائياً ومنحه العملة السوداء.', 'error');
                } else if (action === 'restore_coin') {
                  await adminSetUserStatus(rep.reportedUid, 'active', true, 'gold');
                  await adminUpdateReportStatus(rep.id, 'reviewed');
                  showToast('تم تفعيل الحساب ومنحه العملة الذهبية.', 'success');
                } else {
                  await adminUpdateReportStatus(rep.id, 'dismissed');
                  showToast('تم تجاهل البلاغ.', 'info');
                }
                handleOpenAdmin();
              }}
              onActionAppeal={async (appItem, approve) => {
                await adminUpdateAppealStatus(appItem.id, approve ? 'approved' : 'rejected');
                if (approve) {
                  await adminSetUserStatus(appItem.userUid, 'active', true);
                }
                showToast(approve ? 'تم قبول الاعتراض ورفع الإيقاف.' : 'تم رفض الاعتراض.', approve ? 'success' : 'info');
                handleOpenAdmin();
              }}
              onBack={() => setScreen('profile')}
            />
          )}
          </AntiCaptureShield>
        </div>
      </main>

      {/* Modals & Toasts */}
      <ToastBanner toast={toast} onClose={() => setToast(null)} />

      <MonitoringConsentModal
        open={consentOpen}
        onAccept={handleAcceptConsent}
        onDecline={() => {
          setConsentOpen(false);
          setPendingConsentAction(null);
        }}
      />

      <CameraWarningModal
        open={cameraWarningOpen}
        onAccept={() => {
          setCameraWarningOpen(false);
          const next = pendingCameraAction;
          setPendingCameraAction(null);
          if (next) next();
        }}
        onBack={() => {
          setCameraWarningOpen(false);
          setPendingCameraAction(null);
        }}
      />

      <StrikeWarningModal
        warning={strikeWarning}
        onClose={() => setStrikeWarning(null)}
      />

      <LeaveConfirmModal
        open={Boolean(leaveConfirm)}
        message={leaveConfirm?.message}
        onCancel={() => setLeaveConfirm(null)}
        onConfirm={() => {
          const action = leaveConfirm?.onConfirm;
          setLeaveConfirm(null);
          if (action) action();
        }}
      />

      <SettingsDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        muted={muted}
        onToggleMuted={() => {
          const next = !muted;
          setMuted(next);
          if (authUser) updateMyPrivateSettings(authUser.uid, { mutedSounds: next }).catch(() => {});
        }}
        vibrationEnabled={vibrationEnabled}
        onToggleVibration={() => {
          const next = !vibrationEnabled;
          setVibrationEnabled(next);
          if (authUser) updateMyPrivateSettings(authUser.uid, { vibrationEnabled: next }).catch(() => {});
        }}
        isAdmin={isAdmin}
        onOpenAdmin={handleOpenAdmin}
        onOpenModerationPreview={(target) => setScreen(target)}
        blockedCount={privSettings?.blockedUserIds?.length || 0}
        onOpenFriends={() => {
          if (!authUser) {
            setScreen('profile');
            return;
          }
          openFriendsFrom(screen);
        }}
      />

      <ScoreboardModal
        open={scoreboardOpen}
        onClose={() => setScoreboardOpen(false)}
        title="ترتيب اللاعبين"
        entries={
          mode === 'online'
            ? roomPlayers.map((p) => ({
                id: p.uid,
                name: p.displayName,
                color: p.avatarColor,
                score: p.score,
                photoUrl: p.photoUrl,
                coin: getReputationCoin(p),
              }))
            : offlinePlayers.map((p) => ({
                id: p.id,
                name: p.name,
                color: p.color,
                score: p.score,
              }))
        }
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
