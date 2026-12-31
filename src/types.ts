export type ScreenId =
  | 'signup'
  | 'home'
  | 'difficulty'
  | 'offline_players'
  | 'offline_question'
  | 'punishment'
  | 'profile'
  | 'view_profile'
  | 'invite'
  | 'room_lobby'
  | 'online_chat'
  | 'online_video'
  | 'friends'
  | 'report'
  | 'suspended'
  | 'banned'
  | 'admin';

export type GameMode = 'offline' | 'online';

export type DifficultyLevel = 'normal' | 'embarrassing' | 'very_embarrassing_18' | 'married_18';

export type GenderType = 'male' | 'female';

export type PresenceStatus = 'online' | 'busy' | 'offline';

export type OnlinePlayType = 'chat' | 'video';

export type ModerationStatus = 'active' | 'warned' | 'suspended_3d' | 'banned' | 'pending_review';

export type ReportReason = 'nudity' | 'profanity' | 'threat' | 'underage' | 'other';

export type ReputationCoin = 'none' | 'gold' | 'black';

export const GOLD_COIN_MIN_GAMES = 5;

export interface OfflinePlayer {
  id: string;
  name: string;
  color: string;
  score: number;
  skipUsed: boolean;
  daresDone: number;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  playerCode: string; // #XX-00000
  photoUrl?: string;
  avatarColor: string;
  gender?: GenderType;
  bio?: string;
  isAdult18?: boolean;
  onboardingComplete?: boolean;
  gallery?: string[];
  gamesPlayed: number;
  friendsCount: number;
  daresCompleted: number;
  points: number;
  reputationBadge: boolean; // Golden coin for respectful players after enough clean games
  reputationCoin?: ReputationCoin;
  respectScore: number; // 0-100
  isOnline: boolean;
  presenceStatus?: PresenceStatus;
  lastSeen?: unknown;
  moderationStatus: ModerationStatus;
  suspendedUntil?: unknown;
  warningCount: number;
  severeWarningCount?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ViewedProfileData {
  uid: string;
  displayName: string;
  playerCode?: string;
  avatarColor: string;
  photoUrl?: string;
  gender?: GenderType;
  bio?: string;
  reputationBadge: boolean;
  reputationCoin?: ReputationCoin;
  isOnline?: boolean;
  presenceStatus?: PresenceStatus;
}

export interface UserPrivate {
  uid: string;
  email?: string;
  isAge18Verified: boolean;
  monitoringConsent: boolean;
  monitoringConsentAt?: unknown;
  blockedUserIds: string[];
  friendsCount?: number;
  mutedSounds: boolean;
  vibrationEnabled: boolean;
  updatedAt?: unknown;
}

export interface PlayerCodeLookup {
  uid: string;
  displayName: string;
  playerCode: string;
  avatarColor: string;
  photoUrl?: string;
  gender?: GenderType;
  bio?: string;
  reputationBadge: boolean;
  reputationCoin?: ReputationCoin;
  isOnline: boolean;
  presenceStatus?: PresenceStatus;
}

export interface FriendRequest {
  id: string;
  fromUid: string;
  fromName: string;
  fromCode: string;
  fromColor?: string;
  fromPhoto?: string;
  fromBadge?: boolean;
  fromCoin?: ReputationCoin;
  toUid: string;
  toName?: string;
  toCode?: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FriendEntry {
  uid: string;
  displayName: string;
  playerCode: string;
  avatarColor: string;
  photoUrl?: string;
  gender?: GenderType;
  bio?: string;
  reputationBadge: boolean;
  reputationCoin?: ReputationCoin;
  isOnline: boolean;
  presenceStatus?: PresenceStatus;
  lastSeenLabel?: string;
}

export interface GameInvite {
  id: string;
  roomId: string;
  fromUid: string;
  fromName: string;
  fromCode?: string;
  fromColor?: string;
  fromBadge?: boolean;
  fromCoin?: ReputationCoin;
  toUid: string;
  level: DifficultyLevel;
  mode: OnlinePlayType;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OnlineRoom {
  roomId: string;
  roomCode?: string;
  hostUid: string;
  level: DifficultyLevel;
  mode: OnlinePlayType;
  status: 'lobby' | 'playing' | 'finished';
  round: number;
  currentTurnUid: string;
  currentCardType: 'truth' | 'dare' | 'none';
  currentCardText: string;
  currentCardSource: 'ai' | 'bank';
  dareSeconds?: number;
  dareStartedAt?: unknown;
  playerUids: string[];
  adultConsentUids?: string[];
  usedPromptsCount?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RoomCodeLookup {
  roomId: string;
  roomCode: string;
  hostUid: string;
  hostName: string;
  level: DifficultyLevel;
  mode: OnlinePlayType;
  status: 'lobby' | 'playing' | 'finished';
}

export interface RoomPlayer {
  uid: string;
  displayName: string;
  playerCode: string;
  avatarColor: string;
  photoUrl?: string;
  gender?: GenderType;
  bio?: string;
  reputationBadge: boolean;
  reputationCoin?: ReputationCoin;
  ready: boolean;
  score: number;
  skipUsed: boolean;
  adultConsent: boolean;
  dareConfirmedBy?: string[];
  cameraEnabled?: boolean;
  micEnabled?: boolean;
}

export interface RoomMessage {
  id: string;
  senderUid: string;
  senderName: string;
  senderColor?: string;
  senderBadge?: boolean;
  senderCoin?: ReputationCoin;
  text: string;
  kind: 'chat' | 'system' | 'answer' | 'dare';
  moderationVerdict: 'safe' | 'flagged';
  createdAt?: unknown;
}

export interface ModerationReport {
  id: string;
  reporterUid: string;
  reportedUid: string;
  reportedName: string;
  roomId?: string;
  reason: ReportReason;
  details?: string;
  urgent: boolean;
  source: 'user' | 'ai_camera' | 'ai_chat';
  status: 'open' | 'reviewed' | 'action_taken' | 'dismissed';
  createdAt?: unknown;
}

export interface Appeal {
  id: string;
  userUid: string;
  userName: string;
  userCode?: string;
  moderationStatus: 'suspended_3d' | 'banned' | 'pending_review';
  message: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt?: unknown;
}

export const AVATAR_COLORS = [
  '#4EA8DE',
  '#5D9CEC',
  '#38BDF8',
  '#60A5FA',
  '#A78BFA',
  '#EC4899',
  '#F472B6',
  '#2DD4BF',
  '#FB923C',
  '#818CF8',
];

export const LEVEL_META: Record<
  DifficultyLevel,
  {
    label: string;
    subtitle: string;
    color: string;
    borderColor: string;
    badgeBg: string;
    isAdult: boolean;
  }
> = {
  normal: {
    label: 'عادية',
    subtitle: 'أسئلة خفيفة للتعارف والضحك',
    color: '#34D399',
    borderColor: 'rgba(52, 211, 153, 0.55)',
    badgeBg: 'rgba(52, 211, 153, 0.16)',
    isAdult: false,
  },
  embarrassing: {
    label: 'محرجة',
    subtitle: 'مواقف وأسرار تكشف شوية',
    color: '#FBBF24',
    borderColor: 'rgba(251, 191, 36, 0.6)',
    badgeBg: 'rgba(251, 191, 36, 0.16)',
    isAdult: false,
  },
  very_embarrassing_18: {
    label: 'محرجة جداً',
    subtitle: 'صراحة تقيلة للكبار بس',
    color: '#FF3D81',
    borderColor: 'rgba(255, 61, 129, 0.68)',
    badgeBg: 'rgba(255, 61, 129, 0.18)',
    isAdult: true,
  },
  married_18: {
    label: 'كبار ومتزوجين',
    subtitle: 'أسئلة عن الجواز والعلاقة والبيت',
    color: '#A78BFA',
    borderColor: 'rgba(167, 139, 250, 0.65)',
    badgeBg: 'rgba(167, 139, 250, 0.18)',
    isAdult: true,
  },
};

export const GENDER_LABEL: Record<GenderType, string> = {
  male: 'ذكر',
  female: 'أنثى',
};

export const REPORT_REASONS: Array<{ id: ReportReason; label: string; urgent: boolean }> = [
  { id: 'nudity', label: 'تعرّي أو محتوى جنسي', urgent: true },
  { id: 'profanity', label: 'شتيمة أو كلام وحش', urgent: false },
  { id: 'threat', label: 'تهديد أو ابتزاز', urgent: true },
  { id: 'underage', label: 'شكله طفل (أقل من 18)', urgent: true },
  { id: 'other', label: 'سبب تاني', urgent: false },
];

export const ADMIN_EMAIL = 'fryfayrtop14@gmail.com';
export const ADMIN_EMAILS = ['fryfayrtop14@gmail.com', 'aaaassss2017z@gmail.com'];
