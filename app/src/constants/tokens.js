import { Clock, Flame, Heart, Activity } from 'lucide-react';

// ============================================================================
// 상수 & 디자인 토큰
// ============================================================================

export const STORAGE_KEYS = {
  bodyParts: 'wt_memo_body_parts_v1',
  partColors: 'wt_memo_part_colors_v1',
  equipmentColors: 'wt_memo_equipment_colors_v1',
  exercises: 'wt_memo_exercises_v1',
  sets: 'wt_memo_sets_v1',
  pinnedMemos: 'wt_memo_pinned_memos_v1',
  theme: 'wt_memo_theme_v1',
  weekStartDay: 'wt_memo_week_start_day_v2', // 기본값 월요일(1) 전환
  cardioColor: 'wt_memo_cardio_color_v1',
  cardioExercises: 'wt_memo_cardio_exercises_v1',
  cardioLogs: 'wt_memo_cardio_logs_v1',
  cardioPinnedMemos: 'wt_memo_cardio_pinned_memos_v1',
  cardioFieldPrefs: 'wt_memo_cardio_field_prefs_v1',
  weeklyRoutines: 'wt_memo_weekly_routines_v1',
  savedRoutines: 'wt_memo_saved_routines_v1',
  bodyLogs: 'wt_memo_body_logs_v1',
  bodyPinnedMemo: 'wt_memo_body_pinned_memo_v1',
  bodySettings: 'wt_memo_body_settings_v1',
};

// 기기 전용 GitHub 동기화 설정 키 (JSON 백업, GitHub 업로드, 전체 초기화 대상에서 항상 제외)
export const GITHUB_SYNC_STORAGE_KEY = 'wt_memo_github_sync_config_v1';

export const DEFAULT_GITHUB_SYNC_CONFIG = {
  enabled: false,
  autoUpload: true,
  repo: '',
  filePath: 'training-memo-backup.json',
  branch: 'main',
  deviceLabel: '',
  token: '',
  lastKnownSha: null,
  lastRemoteExportedAt: null,
  lastUploadedAt: null,
  lastPulledAt: null,
  lastCheckedAt: null,
  needsInitialSyncChoice: false,
};

export const PRESET_PART_COLORS = [
  { name: '로즈', hex: '#E11D48' },
  { name: '블루', hex: '#2563EB' },
  { name: '에메랄드', hex: '#059669' },
  { name: '바이올렛', hex: '#7C3AED' },
  { name: '앰버', hex: '#D97706' },
  { name: '시안', hex: '#0891B2' },
  { name: '오렌지', hex: '#EA580C' },
  { name: '핑크', hex: '#DB2777' },
  { name: '라임', hex: '#65A30D' },
  { name: '인디고', hex: '#4338CA' },
  { name: '틸', hex: '#0D9488' },
  { name: '스톤', hex: '#57534E' },
];

export const EQUIPMENT_META = {
  barbell: {
    key: 'barbell',
    label: '바벨',
    dotHex: '#4F46E5',
    badgeBg: '#EEF2FF',
    badgeText: '#3730A3',
    badgeBorder: '#C7D2FE',
    barHex: '#4F46E5',
  },
  dumbbell: {
    key: 'dumbbell',
    label: '덤벨',
    dotHex: '#0284C7',
    badgeBg: '#F0F9FF',
    badgeText: '#075985',
    badgeBorder: '#BAE6FD',
    barHex: '#0284C7',
  },
  machine: {
    key: 'machine',
    label: '머신',
    dotHex: '#0D9488',
    badgeBg: '#F0FDFA',
    badgeText: '#115E59',
    badgeBorder: '#99F6E4',
    barHex: '#0D9488',
  },
  bodyweight: {
    key: 'bodyweight',
    label: '맨몸',
    dotHex: '#D97706',
    badgeBg: '#FFFBEB',
    badgeText: '#92400E',
    badgeBorder: '#FDE68A',
    barHex: '#D97706',
  },
};

export const INITIAL_EQUIPMENT_COLORS = {
  barbell: '#4F46E5',
  dumbbell: '#0284C7',
  machine: '#0D9488',
  bodyweight: '#D97706',
};

export const INITIAL_CARDIO_COLOR = '#0891B2';
export const INITIAL_BODY_BAR_COLOR = '#0D9488';
export const DEFAULT_BODY_FIELD_ORDER = [
  'weight',
  'waist',
  'hrv',
  'activeKcal',
  'intakeKcal',
  'proteinG',
];
export const DEFAULT_BODY_SETTINGS = {
  baseBmr: null,
  barColor: INITIAL_BODY_BAR_COLOR,
  fieldOrder: DEFAULT_BODY_FIELD_ORDER,
};
export const CARDIO_BASE_META = {
  key: 'cardio',
  label: '유산소',
  dotHex: INITIAL_CARDIO_COLOR,
  badgeBg: '#ECFEFF',
  badgeText: '#155E75',
  badgeBorder: '#A5F3FC',
  barHex: INITIAL_CARDIO_COLOR,
};

export const CARDIO_FIELDS = [
  { key: 'duration', label: '시간', unit: '분', icon: Clock },
  { key: 'distance', label: '거리', unit: 'km', icon: Activity },
  { key: 'avgHr', label: '평균 심박수', unit: 'bpm', icon: Heart },
  { key: 'calories', label: '칼로리', unit: 'kcal', icon: Flame },
];

export const DEFAULT_CARDIO_FIELD_PREFS = {
  duration: true,
  distance: true,
  avgHr: true,
  calories: true,
};

export const CARDIO_ZONE_META = {
  zone1: {
    key: 'zone1',
    label: 'Zone 1',
    shortLabel: 'Z1',
    dotHex: '#64748B',
    badgeBg: '#F1F5F9',
    badgeText: '#334155',
    badgeBorder: '#CBD5E1',
    barHex: '#64748B',
  },
  zone2: {
    key: 'zone2',
    label: 'Zone 2',
    shortLabel: 'Z2',
    dotHex: '#059669',
    badgeBg: '#ECFDF5',
    badgeText: '#065F46',
    badgeBorder: '#A7F3D0',
    barHex: '#059669',
  },
  zone3: {
    key: 'zone3',
    label: 'Zone 3',
    shortLabel: 'Z3',
    dotHex: '#D97706',
    badgeBg: '#FFFBEB',
    badgeText: '#92400E',
    badgeBorder: '#FDE68A',
    barHex: '#D97706',
  },
  zone4: {
    key: 'zone4',
    label: 'Zone 4',
    shortLabel: 'Z4',
    dotHex: '#EA580C',
    badgeBg: '#FFF7ED',
    badgeText: '#9A3412',
    badgeBorder: '#FED7AA',
    barHex: '#EA580C',
  },
  zone5: {
    key: 'zone5',
    label: 'Zone 5',
    shortLabel: 'Z5',
    dotHex: '#E11D48',
    badgeBg: '#FFF1F2',
    badgeText: '#9F1239',
    badgeBorder: '#FECDD3',
    barHex: '#E11D48',
  },
};

export const CARDIO_ZONE_ORDER = ['zone1', 'zone2', 'zone3', 'zone4', 'zone5'];

export const STRENGTH_TRACKING_TYPES = [
  { key: 'weight', label: '무게 · 횟수', sub: 'kg / 회' },
  { key: 'duration', label: '시간 (분·초)', sub: '플랭크 등' },
];

export const EQUIPMENT_ORDER = ['dumbbell', 'barbell', 'machine', 'bodyweight'];
export const WEEKDAY_LABELS = ['일', '월', '화', '수', '목', '금', '토'];
export const ANALYSIS_PERIOD_OPTIONS = [
  { key: 'week', label: '일주일' },
  { key: 'month', label: '한달' },
  { key: 'all', label: '전체' },
];
