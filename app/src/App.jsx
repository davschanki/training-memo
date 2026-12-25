import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Plus,
  Trophy,
  Trash2,
  X,
  Calendar,
  BarChart2,
  Palette,
  Check,
  MessageSquare,
  ArrowLeft,
  Pin,
  RotateCcw,
  Settings,
  Pencil,
  Sun,
  Moon,
  GripVertical,
  Repeat,
  Clock,
  Flame,
  Heart,
  Activity,
} from 'lucide-react';

// ============================================================================
// 상수 & 디자인 토큰
// ============================================================================

const STORAGE_KEYS = {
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
};

const PRESET_PART_COLORS = [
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

const EQUIPMENT_META = {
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

const INITIAL_EQUIPMENT_COLORS = {
  barbell: '#4F46E5',
  dumbbell: '#0284C7',
  machine: '#0D9488',
  bodyweight: '#D97706',
};

const INITIAL_CARDIO_COLOR = '#0891B2';
const CARDIO_BASE_META = {
  key: 'cardio',
  label: '유산소',
  dotHex: INITIAL_CARDIO_COLOR,
  badgeBg: '#ECFEFF',
  badgeText: '#155E75',
  badgeBorder: '#A5F3FC',
  barHex: INITIAL_CARDIO_COLOR,
};

const CARDIO_FIELDS = [
  { key: 'duration', label: '시간', unit: '분', icon: Clock },
  { key: 'distance', label: '거리', unit: 'km', icon: Activity },
  { key: 'avgHr', label: '평균 심박수', unit: 'bpm', icon: Heart },
  { key: 'calories', label: '칼로리', unit: 'kcal', icon: Flame },
];

const DEFAULT_CARDIO_FIELD_PREFS = {
  duration: true,
  distance: true,
  avgHr: true,
  calories: true,
};

const EQUIPMENT_ORDER = ['dumbbell', 'barbell', 'machine', 'bodyweight'];
const WEEKDAY_LABELS = ['일', '월', '화', '수', '목', '금', '토'];
const ANALYSIS_PERIOD_OPTIONS = [
  { key: 'week', label: '일주일' },
  { key: 'month', label: '한달' },
  { key: 'all', label: '전체' },
];

// ============================================================================
// 초기 샘플 데이터
// ============================================================================

const INITIAL_BODY_PARTS = ['가슴', '등', '하체', '어깨', '팔'];

const INITIAL_PART_COLORS = {
  가슴: '#E11D48',
  등: '#2563EB',
  하체: '#059669',
  어깨: '#7C3AED',
  팔: '#D97706',
};

const INITIAL_EXERCISES = [
  { id: 'ex_bench_bar', bodyPart: '가슴', name: '벤치프레스', equipment: 'barbell', machineBrand: '' },
  { id: 'ex_bench_db', bodyPart: '가슴', name: '벤치프레스', equipment: 'dumbbell', machineBrand: '' },
  { id: 'ex_incline_mc', bodyPart: '가슴', name: '인클라인 프레스', equipment: 'machine', machineBrand: '해머스트렝스' },
  { id: 'ex_dips_bw', bodyPart: '가슴', name: '딥스', equipment: 'bodyweight', machineBrand: '' },
  { id: 'ex_lat_mc', bodyPart: '등', name: '랫풀다운', equipment: 'machine', machineBrand: '라이프피트니스' },
  { id: 'ex_row_bar', bodyPart: '등', name: '바벨 로우', equipment: 'barbell', machineBrand: '' },
  { id: 'ex_pullup_bw', bodyPart: '등', name: '풀업', equipment: 'bodyweight', machineBrand: '' },
  { id: 'ex_squat_bar', bodyPart: '하체', name: '스쿼트', equipment: 'barbell', machineBrand: '' },
  { id: 'ex_legpress_mc', bodyPart: '하체', name: '레그프레스', equipment: 'machine', machineBrand: '사이벡스' },
  { id: 'ex_ohp_bar', bodyPart: '어깨', name: '오버헤드프레스', equipment: 'barbell', machineBrand: '' },
  { id: 'ex_lateral_db', bodyPart: '어깨', name: '사이드 레터럴 레이즈', equipment: 'dumbbell', machineBrand: '' },
  { id: 'ex_curl_db', bodyPart: '팔', name: '덤벨 컬', equipment: 'dumbbell', machineBrand: '' },
];

const INITIAL_SETS = [
  { id: 's0_1', date: '2026-11-15', exerciseId: 'ex_bench_bar', setOrder: 1, weight: 60, reps: 10, memo: '손목 중립 유지하면서 궤적 점검' },
  { id: 's0_2', date: '2026-11-15', exerciseId: 'ex_bench_bar', setOrder: 2, weight: 72.5, reps: 8, memo: '하단 바운스 없이 컨트롤' },
  { id: 's0_3', date: '2026-11-15', exerciseId: 'ex_dips_bw', setOrder: 1, weight: 0, reps: 11, memo: '어깨 전면 자극 안 오게 각도 유지' },
  { id: 's0_4', date: '2026-11-18', exerciseId: 'ex_lat_mc', setOrder: 1, weight: 45, reps: 12, memo: '견갑 먼저 아래로 누르고 당기기' },
  { id: 's0_5', date: '2026-11-18', exerciseId: 'ex_lat_mc', setOrder: 2, weight: 50, reps: 10, memo: '' },
  { id: 's0_6', date: '2026-11-20', exerciseId: 'ex_squat_bar', setOrder: 1, weight: 75, reps: 8, memo: '호흡 크게 마시고 복압 단단히' },
  { id: 's0_7', date: '2026-11-20', exerciseId: 'ex_squat_bar', setOrder: 2, weight: 85, reps: 6, memo: '' },
  { id: 's1', date: '2026-12-08', exerciseId: 'ex_bench_bar', setOrder: 1, weight: 60, reps: 10, memo: '웜업 겸 견갑 패킹 확인' },
  { id: 's2', date: '2026-12-08', exerciseId: 'ex_bench_bar', setOrder: 2, weight: 75, reps: 8, memo: '' },
  { id: 's3', date: '2026-12-08', exerciseId: 'ex_bench_bar', setOrder: 3, weight: 75, reps: 7, memo: '하단에서 반동 조금 줄이기' },
  { id: 's4', date: '2026-12-08', exerciseId: 'ex_dips_bw', setOrder: 1, weight: 0, reps: 12, memo: '상체 살짝 숙이기' },
  { id: 's5', date: '2026-12-08', exerciseId: 'ex_dips_bw', setOrder: 2, weight: 0, reps: 10, memo: '' },
  { id: 's6', date: '2026-12-10', exerciseId: 'ex_lat_mc', setOrder: 1, weight: 50, reps: 12, memo: '승모근 힘 빼기 집중' },
  { id: 's7', date: '2026-12-10', exerciseId: 'ex_lat_mc', setOrder: 2, weight: 55, reps: 10, memo: '' },
  { id: 's8', date: '2026-12-10', exerciseId: 'ex_lat_mc', setOrder: 3, weight: 55, reps: 9, memo: '마지막 2개 팔로 당긴 느낌' },
  { id: 's9', date: '2026-12-10', exerciseId: 'ex_pullup_bw', setOrder: 1, weight: 0, reps: 8, memo: '' },
  { id: 's10', date: '2026-12-10', exerciseId: 'ex_pullup_bw', setOrder: 2, weight: 0, reps: 7, memo: '이완 끝까지 천천히' },
  { id: 's11', date: '2026-12-12', exerciseId: 'ex_squat_bar', setOrder: 1, weight: 80, reps: 8, memo: '발바닥 삼각대 접지 유지' },
  { id: 's12', date: '2026-12-12', exerciseId: 'ex_squat_bar', setOrder: 2, weight: 90, reps: 6, memo: '' },
  { id: 's13', date: '2026-12-12', exerciseId: 'ex_squat_bar', setOrder: 3, weight: 90, reps: 6, memo: '올라올 때 무릎 안으로 안 모이게' },
  { id: 's14', date: '2026-12-12', exerciseId: 'ex_legpress_mc', setOrder: 1, weight: 140, reps: 12, memo: '' },
  { id: 's15', date: '2026-12-12', exerciseId: 'ex_legpress_mc', setOrder: 2, weight: 160, reps: 10, memo: '발 위치 한 칸 높임' },
  { id: 's16', date: '2026-12-14', exerciseId: 'ex_bench_bar', setOrder: 1, weight: 65, reps: 10, memo: '' },
  { id: 's17', date: '2026-12-14', exerciseId: 'ex_bench_bar', setOrder: 2, weight: 80, reps: 6, memo: '팔꿈치 너무 벌리지 않기' },
  { id: 's18', date: '2026-12-14', exerciseId: 'ex_bench_bar', setOrder: 3, weight: 80, reps: 5, memo: '바 경로 수직보다 살짝 사선' },
  { id: 's19', date: '2026-12-14', exerciseId: 'ex_bench_db', setOrder: 1, weight: 26, reps: 10, memo: '하단 이완 1초 정지' },
  { id: 's20', date: '2026-12-14', exerciseId: 'ex_bench_db', setOrder: 2, weight: 28, reps: 8, memo: '' },
  { id: 's21', date: '2026-12-14', exerciseId: 'ex_ohp_bar', setOrder: 1, weight: 40, reps: 8, memo: '복압 유지' },
  { id: 's22', date: '2026-12-14', exerciseId: 'ex_ohp_bar', setOrder: 2, weight: 40, reps: 7, memo: '' },
  { id: 's23', date: '2026-12-16', exerciseId: 'ex_lat_mc', setOrder: 1, weight: 55, reps: 12, memo: '가슴 먼저 열면서 내리기' },
  { id: 's24', date: '2026-12-16', exerciseId: 'ex_lat_mc', setOrder: 2, weight: 60, reps: 10, memo: '마지막 세트 오른쪽 광배 자극 좋음' },
  { id: 's25', date: '2026-12-16', exerciseId: 'ex_lat_mc', setOrder: 3, weight: 60, reps: 8, memo: '' },
  { id: 's26', date: '2026-12-16', exerciseId: 'ex_row_bar', setOrder: 1, weight: 60, reps: 10, memo: '' },
  { id: 's27', date: '2026-12-16', exerciseId: 'ex_row_bar', setOrder: 2, weight: 65, reps: 8, memo: '허리 각도 들리지 않게 고정' },
  { id: 's28', date: '2026-12-16', exerciseId: 'ex_curl_db', setOrder: 1, weight: 10, reps: 12, memo: '손목 안 꺾이게 주의' },
  { id: 's29', date: '2026-12-16', exerciseId: 'ex_curl_db', setOrder: 2, weight: 12, reps: 10, memo: '' },
  { id: 's30', date: '2026-12-18', exerciseId: 'ex_squat_bar', setOrder: 1, weight: 85, reps: 8, memo: '' },
  { id: 's31', date: '2026-12-18', exerciseId: 'ex_squat_bar', setOrder: 2, weight: 95, reps: 5, memo: '코어 더 단단히 잡고 내려가기' },
  { id: 's32', date: '2026-12-18', exerciseId: 'ex_squat_bar', setOrder: 3, weight: 95, reps: 5, memo: '' },
  { id: 's33', date: '2026-12-18', exerciseId: 'ex_legpress_mc', setOrder: 1, weight: 160, reps: 12, memo: '' },
  { id: 's34', date: '2026-12-18', exerciseId: 'ex_legpress_mc', setOrder: 2, weight: 180, reps: 10, memo: '엉덩이 안 뜨는 깊이까지만' },
  { id: 's35', date: '2026-12-19', exerciseId: 'ex_bench_bar', setOrder: 1, weight: 60, reps: 10, memo: '가볍게 신경계 활성화' },
  { id: 's36', date: '2026-12-19', exerciseId: 'ex_bench_bar', setOrder: 2, weight: 80, reps: 6, memo: '' },
  { id: 's37', date: '2026-12-19', exerciseId: 'ex_bench_bar', setOrder: 3, weight: 82.5, reps: 5, memo: '마지막 렙에서 오른쪽 어깨 살짝 뜸 → 힘 빼고 다시' },
  { id: 's38', date: '2026-12-19', exerciseId: 'ex_bench_bar', setOrder: 4, weight: 70, reps: 9, memo: '하단 1초 멈춤 후 수축 집중' },
  { id: 's39', date: '2026-12-19', exerciseId: 'ex_incline_mc', setOrder: 1, weight: 50, reps: 12, memo: '의자 높이 3번 세팅이 윗가슴 잘 먹음' },
  { id: 's40', date: '2026-12-19', exerciseId: 'ex_incline_mc', setOrder: 2, weight: 55, reps: 10, memo: '' },
  { id: 's41', date: '2026-12-19', exerciseId: 'ex_dips_bw', setOrder: 1, weight: 0, reps: 14, memo: '어깨 으쓱 주의' },
  { id: 's42', date: '2026-12-19', exerciseId: 'ex_dips_bw', setOrder: 2, weight: 0, reps: 12, memo: '' },
  { id: 's43', date: '2026-12-19', exerciseId: 'ex_ohp_bar', setOrder: 1, weight: 42.5, reps: 8, memo: '엉덩이 힘 주고 흔들림 잡기' },
  { id: 's44', date: '2026-12-19', exerciseId: 'ex_ohp_bar', setOrder: 2, weight: 42.5, reps: 6, memo: '' },
];

const INITIAL_PINNED_MEMOS = {
  ex_bench_bar:
    '그립 너비: 바벨 널링 안쪽 검지 마디 기준\n어깨 뜨지 않도록 견갑 하강/후인 먼저 고정하기',
  ex_lat_mc:
    '의자 핀: 4번\n손가락 고리만 걸고 팔꿈치를 아래로 누르는 느낌으로 당기기',
};

const INITIAL_CARDIO_EXERCISES = [
  { id: 'cardio_treadmill', name: '트레드밀' },
  { id: 'cardio_stairmaster', name: '천국의 계단' },
  { id: 'cardio_cycle', name: '실내 사이클' },
  { id: 'cardio_run', name: '야외 러닝' },
];

const INITIAL_CARDIO_LOGS = [
  { id: 'c0_1', date: '2026-11-18', exerciseId: 'cardio_treadmill', durationMinutes: 35, distanceKm: 3.2, avgHr: 138, calories: 290, memo: '경사 5 / 속도 5.5 빠르게 걷기' },
  { id: 'c1', date: '2026-12-10', exerciseId: 'cardio_cycle', durationMinutes: 40, distanceKm: 14.5, avgHr: 132, calories: 320, memo: '기어 7 유지, 무릎 안쪽 안 쏠리게' },
  { id: 'c2', date: '2026-12-14', exerciseId: 'cardio_stairmaster', durationMinutes: 25, distanceKm: null, avgHr: 152, calories: 265, memo: '레벨 6~7, 손잡이 잡지 않기' },
  { id: 'c3', date: '2026-12-18', exerciseId: 'cardio_treadmill', durationMinutes: 65, distanceKm: 6.2, avgHr: 146, calories: 540, memo: '초반 10분 워밍업 후 속도 7.5' },
  { id: 'c4', date: '2026-12-19', exerciseId: 'cardio_stairmaster', durationMinutes: 30, distanceKm: null, avgHr: 154, calories: 310, memo: '마지막 5분 레벨 8' },
  { id: 'c5', date: '2026-12-19', exerciseId: 'cardio_run', durationMinutes: 45, distanceKm: 7.1, avgHr: 158, calories: 490, memo: '찬 바람 때문에 초반 1km 천천히' },
];

const INITIAL_CARDIO_PINNED_MEMOS = {
  cardio_stairmaster: '손잡이 잡지 않고 허리 중립 유지\n거리 측정 불가 종목이라 거리 X 처리',
  cardio_treadmill: '기본 세팅: 경사 3~6, 속도 5.5~6.0',
};

const INITIAL_CARDIO_FIELD_PREFS = {
  cardio_stairmaster: { duration: true, distance: false, avgHr: true, calories: true },
};

const INITIAL_WEEKLY_ROUTINES = {
  0: [],
  1: [
    { id: 'ri_m1', type: 'strength', exerciseId: 'ex_bench_bar', targetSets: 4, targetReps: 8 },
    { id: 'ri_m2', type: 'strength', exerciseId: 'ex_incline_mc', targetSets: 3, targetReps: 10 },
    { id: 'ri_m3', type: 'strength', exerciseId: 'ex_dips_bw', targetSets: 3, targetReps: 12 },
    { id: 'ri_m4', type: 'cardio', exerciseId: 'cardio_treadmill', targetDurationMinutes: 30 },
  ],
  2: [
    { id: 'ri_t1', type: 'strength', exerciseId: 'ex_lat_mc', targetSets: 4, targetReps: 10 },
    { id: 'ri_t2', type: 'strength', exerciseId: 'ex_row_bar', targetSets: 3, targetReps: 8 },
    { id: 'ri_t3', type: 'strength', exerciseId: 'ex_curl_db', targetSets: 3, targetReps: 12 },
  ],
  3: [
    { id: 'ri_w1', type: 'cardio', exerciseId: 'cardio_stairmaster', targetDurationMinutes: 30 },
  ],
  4: [
    { id: 'ri_th1', type: 'strength', exerciseId: 'ex_squat_bar', targetSets: 4, targetReps: 6 },
    { id: 'ri_th2', type: 'strength', exerciseId: 'ex_legpress_mc', targetSets: 3, targetReps: 12 },
  ],
  5: [
    { id: 'ri_f1', type: 'strength', exerciseId: 'ex_ohp_bar', targetSets: 4, targetReps: 8 },
    { id: 'ri_f2', type: 'strength', exerciseId: 'ex_lateral_db', targetSets: 4, targetReps: 15 },
    { id: 'ri_f3', type: 'cardio', exerciseId: 'cardio_run', targetDurationMinutes: 40 },
  ],
  6: [],
};

const INITIAL_SAVED_ROUTINES = [
  {
    id: 'sr_push',
    name: '가슴 집중 A',
    items: [
      { id: 'sri_1', type: 'strength', exerciseId: 'ex_bench_bar', targetSets: 4, targetReps: 8 },
      { id: 'sri_2', type: 'strength', exerciseId: 'ex_incline_mc', targetSets: 3, targetReps: 10 },
      { id: 'sri_3', type: 'strength', exerciseId: 'ex_dips_bw', targetSets: 3, targetReps: 12 },
    ],
  },
  {
    id: 'sr_pull',
    name: '등·이두 기본',
    items: [
      { id: 'sri_4', type: 'strength', exerciseId: 'ex_lat_mc', targetSets: 4, targetReps: 10 },
      { id: 'sri_5', type: 'strength', exerciseId: 'ex_row_bar', targetSets: 3, targetReps: 8 },
      { id: 'sri_6', type: 'strength', exerciseId: 'ex_curl_db', targetSets: 3, targetReps: 12 },
    ],
  },
];

// ============================================================================
// 유틸리티 함수
// ============================================================================

function loadFromStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 저장 공간 부족·사생활 보호 모드 예외 무시
  }
}

function getDateKey(dateObj = new Date()) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseDateKey(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function shiftDateKey(dateKey, deltaDays) {
  const d = parseDateKey(dateKey);
  d.setDate(d.getDate() + deltaDays);
  return getDateKey(d);
}

function formatKoreanDate(dateKey) {
  if (!dateKey) return '';
  const [y, m, d] = dateKey.split('-');
  return `${y}년 ${m}월 ${d}일`;
}

function formatKoreanDateWithDay(dateKey) {
  if (!dateKey) return '';
  const d = parseDateKey(dateKey);
  return `${formatKoreanDate(dateKey)} (${WEEKDAY_LABELS[d.getDay()]})`;
}

function formatShortDate(dateKey) {
  if (!dateKey) return '';
  const [, m, d] = dateKey.split('-');
  return `${Number(m)}/${Number(d)}`;
}

function formatDuration(totalMinutes) {
  const mins = Number(totalMinutes);
  if (!Number.isFinite(mins) || mins <= 0) return '';
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  if (h > 0 && m > 0) return `${h}시간 ${m}분`;
  if (h > 0) return `${h}시간`;
  return `${m}분`;
}

function splitDuration(totalMinutes) {
  const mins = Number(totalMinutes);
  if (!Number.isFinite(mins) || mins <= 0) return { hours: '', minutes: '' };
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  return {
    hours: h > 0 ? String(h) : '',
    minutes: m > 0 ? String(m) : h > 0 ? '0' : '',
  };
}

function combineDuration(hoursStr, minutesStr) {
  const h = hoursStr === '' ? 0 : Math.max(0, Math.floor(Number(hoursStr) || 0));
  const m = minutesStr === '' ? 0 : Math.max(0, Math.floor(Number(minutesStr) || 0));
  if (hoursStr === '' && minutesStr === '') return null;
  const total = h * 60 + m;
  return total > 0 ? total : null;
}

// 오코너(O'Conner) 공식: 1RM = 무게 × (1 + 횟수 / 40), 1회는 입력 무게 그대로
function calculate1RM(weight, reps) {
  if (weight === null || weight === undefined || weight === '') return null;
  if (reps === null || reps === undefined || reps === '') return null;
  const w = Number(weight);
  const r = Number(reps);
  if (!Number.isFinite(w) || !Number.isFinite(r) || w <= 0 || r <= 0) return null;
  if (r === 1) return w;
  return w * (1 + r / 40);
}

// 루틴에서 불러온 공란 세트와 실제 수행된 세트를 구분
function isSetRecorded(s) {
  if (!s) return false;
  const hasWeight =
    s.weight !== null && s.weight !== undefined && s.weight !== '' && Number(s.weight) > 0;
  const hasReps =
    s.reps !== null && s.reps !== undefined && s.reps !== '' && Number(s.reps) > 0;
  const hasMemo = Boolean(s.memo && s.memo.trim());
  return hasWeight || hasReps || hasMemo;
}

function isCardioLogRecorded(log) {
  if (!log) return false;
  return (
    (log.durationMinutes !== null && Number(log.durationMinutes) > 0) ||
    (log.distanceKm !== null && Number(log.distanceKm) > 0) ||
    (log.avgHr !== null && Number(log.avgHr) > 0) ||
    (log.calories !== null && Number(log.calories) > 0) ||
    Boolean(log.memo && log.memo.trim())
  );
}

function formatNumber(num, decimals = 0) {
  if (!Number.isFinite(num)) return '-';
  return num.toLocaleString('ko-KR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function getBodyPartHexColor(bodyPart, partColors) {
  if (partColors && partColors[bodyPart]) {
    return partColors[bodyPart];
  }
  const str = String(bodyPart || '');
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) % PRESET_PART_COLORS.length;
  }
  return PRESET_PART_COLORS[Math.abs(hash)].hex;
}

function hexToRgb(hex) {
  const cleaned = String(hex || '').replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return { r: 79, g: 70, b: 229 };
  }
  return {
    r: parseInt(cleaned.slice(0, 2), 16),
    g: parseInt(cleaned.slice(2, 4), 16),
    b: parseInt(cleaned.slice(4, 6), 16),
  };
}

function mixHex(hex, targetRgb, ratio) {
  const { r, g, b } = hexToRgb(hex);
  const nr = Math.round(r * (1 - ratio) + targetRgb.r * ratio);
  const ng = Math.round(g * (1 - ratio) + targetRgb.g * ratio);
  const nb = Math.round(b * (1 - ratio) + targetRgb.b * ratio);
  return `#${[nr, ng, nb]
    .map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0'))
    .join('')}`;
}

function buildColorStyleFromHex(hex, baseMeta, isDark = false) {
  const effectiveHex = hex || baseMeta.dotHex;
  if (isDark) {
    return {
      ...baseMeta,
      dotHex: effectiveHex,
      barHex: effectiveHex,
      badgeBg: mixHex(effectiveHex, { r: 28, g: 25, b: 23 }, 0.8),
      badgeBorder: mixHex(effectiveHex, { r: 28, g: 25, b: 23 }, 0.52),
      badgeText: mixHex(effectiveHex, { r: 255, g: 255, b: 255 }, 0.65),
    };
  }
  if (!hex || hex.toLowerCase() === baseMeta.dotHex.toLowerCase()) {
    return baseMeta;
  }
  return {
    ...baseMeta,
    dotHex: hex,
    barHex: hex,
    badgeBg: mixHex(hex, { r: 255, g: 255, b: 255 }, 0.9),
    badgeBorder: mixHex(hex, { r: 255, g: 255, b: 255 }, 0.72),
    badgeText: mixHex(hex, { r: 28, g: 25, b: 23 }, 0.3),
  };
}

function getEquipmentStyle(equipment, equipmentColors, isDark = false) {
  const baseMeta = EQUIPMENT_META[equipment] || EQUIPMENT_META.barbell;
  const customHex = equipmentColors && equipmentColors[baseMeta.key];
  return buildColorStyleFromHex(customHex, baseMeta, isDark);
}

function getCardioStyle(cardioColor, isDark = false) {
  return buildColorStyleFromHex(cardioColor || INITIAL_CARDIO_COLOR, CARDIO_BASE_META, isDark);
}

function getOrderedWeekdays(weekStartDay = 1) {
  return Array.from({ length: 7 }, (_, i) => (weekStartDay + i) % 7);
}

function generateId(prefix = 'id') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function formatWeightDisplay(weight, equipment) {
  if (weight === null || weight === undefined || weight === '') return '-';
  const w = Number(weight) || 0;
  if (w === 0 && equipment === 'bodyweight') return '맨몸';
  return `${formatNumber(w, w % 1 ? 1 : 0)}kg`;
}

function formatCardioMetricsList(log) {
  const parts = [];
  if (log.durationMinutes !== null && Number(log.durationMinutes) > 0) {
    parts.push(formatDuration(log.durationMinutes));
  }
  if (log.distanceKm !== null && Number(log.distanceKm) > 0) {
    parts.push(`${formatNumber(Number(log.distanceKm), Number(log.distanceKm) % 1 ? 2 : 0)}km`);
  }
  if (log.avgHr !== null && Number(log.avgHr) > 0) {
    parts.push(`${Math.round(Number(log.avgHr))}bpm`);
  }
  if (log.calories !== null && Number(log.calories) > 0) {
    parts.push(`${formatNumber(Math.round(Number(log.calories)))}kcal`);
  }
  return parts;
}

function getFieldPrefsForExercise(exerciseId, cardioFieldPrefs) {
  const stored = cardioFieldPrefs && cardioFieldPrefs[exerciseId];
  return {
    duration: stored?.duration !== false,
    distance: stored?.distance !== false,
    avgHr: stored?.avgHr !== false,
    calories: stored?.calories !== false,
  };
}

// ============================================================================
// 공용 에러 바운더리 & UX 컴포넌트
// ============================================================================

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    // 런타임 예외 시 안전 복구 화면 표시
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-6">
          <div className="max-w-sm w-full bg-white rounded-2xl border border-stone-200 p-6 text-center space-y-3 shadow-sm">
            <h2 className="text-base font-bold text-stone-900">화면을 불러오지 못했습니다</h2>
            <p className="text-xs text-stone-500 leading-relaxed">
              일시적인 오류가 발생했습니다. 아래 버튼으로 다시 시도해 주세요.
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false })}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-stone-900 text-white text-sm font-semibold"
            >
              <RotateCcw className="w-4 h-4" />
              다시 불러오기
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function HorizontalSwipeRow({ children, className = '', innerClassName = '' }) {
  const containerRef = useRef(null);
  const dragStateRef = useRef({ isDown: false, startX: 0, scrollLeft: 0, moved: false });

  const handleMouseDown = (e) => {
    const el = containerRef.current;
    if (!el || e.button !== 0) return;
    dragStateRef.current = {
      isDown: true,
      startX: e.pageX,
      scrollLeft: el.scrollLeft,
      moved: false,
    };
  };

  const handleMouseMove = (e) => {
    const el = containerRef.current;
    const state = dragStateRef.current;
    if (!el || !state.isDown) return;
    const delta = e.pageX - state.startX;
    if (Math.abs(delta) > 5) state.moved = true;
    if (state.moved) {
      e.preventDefault();
      el.scrollLeft = state.scrollLeft - delta;
    }
  };

  const endDrag = () => {
    dragStateRef.current.isDown = false;
    setTimeout(() => {
      dragStateRef.current.moved = false;
    }, 0);
  };

  const handleClickCapture = (e) => {
    if (dragStateRef.current.moved) {
      e.preventDefault();
      e.stopPropagation();
      dragStateRef.current.moved = false;
    }
  };

  return (
    <div
      ref={containerRef}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={endDrag}
      onMouseLeave={endDrag}
      onClickCapture={handleClickCapture}
      className={`overflow-x-auto no-scrollbar select-none cursor-grab active:cursor-grabbing ${className}`}
    >
      <div className={`flex flex-nowrap items-center ${innerClassName}`}>{children}</div>
    </div>
  );
}

function WorkoutModeToggle({ mode, onChange, className = '' }) {
  return (
    <div
      className={`grid grid-cols-2 p-1 rounded-xl bg-[#F0EFEA] border border-stone-200/80 ${className}`}
      role="tablist"
      aria-label="운동 유형 전환"
    >
      {[
        { key: 'strength', label: '근력' },
        { key: 'cardio', label: '유산소' },
      ].map((opt) => {
        const isSelected = mode === opt.key;
        return (
          <button
            key={opt.key}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => onChange(opt.key)}
            className={`py-2 rounded-lg text-xs transition-colors ${
              isSelected
                ? 'bg-white text-stone-900 font-bold shadow-sm'
                : 'text-stone-500 font-medium'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function EquipmentBadge({ equipment, machineBrand, colorStyle, compact = false }) {
  const meta = colorStyle || EQUIPMENT_META[equipment] || EQUIPMENT_META.barbell;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border font-semibold shrink-0 ${
        compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]'
      }`}
      style={{
        backgroundColor: meta.badgeBg,
        color: meta.badgeText,
        borderColor: meta.badgeBorder,
      }}
    >
      <span>{meta.label}</span>
      {equipment === 'machine' && machineBrand && (
        <span className="opacity-75 font-medium">· {machineBrand}</span>
      )}
    </span>
  );
}

function ConfirmModal({
  title,
  description,
  confirmLabel = '삭제',
  cancelLabel = '취소',
  danger = true,
  onConfirm,
  onCancel,
}) {
  return (
    <div
      className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-xs bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 space-y-2 text-center">
          <h3 className="text-sm font-bold text-stone-900">{title}</h3>
          {description && (
            <p className="text-xs text-stone-500 leading-relaxed whitespace-pre-line">
              {description}
            </p>
          )}
        </div>
        <div className="px-4 pb-4 flex gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold text-stone-600 active:bg-stone-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`flex-1 py-2.5 rounded-xl text-sm font-bold ${
              danger
                ? 'bg-rose-600 text-white active:bg-rose-700'
                : 'bg-stone-900 text-white active:bg-stone-800'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function ColorPickerModal({
  title,
  currentColor,
  onClose,
  onSave,
  onReset,
  resetLabel = '기본 색상으로 복원',
}) {
  const [selectedHex, setSelectedHex] = useState(currentColor || PRESET_PART_COLORS[0].hex);

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xs bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3.5 border-b border-stone-100 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-3.5 h-3.5 rounded-full shrink-0"
              style={{ backgroundColor: selectedHex }}
            />
            <h3 className="text-sm font-bold text-stone-900 truncate">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-1.5 rounded-lg text-stone-400 active:bg-stone-100 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div className="grid grid-cols-6 gap-2.5">
            {PRESET_PART_COLORS.map((c) => {
              const isSelected = selectedHex.toLowerCase() === c.hex.toLowerCase();
              return (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => setSelectedHex(c.hex)}
                  title={c.name}
                  aria-label={c.name}
                  className={`w-9 h-9 rounded-full flex items-center justify-center transition-transform ${
                    isSelected ? 'scale-110 ring-2 ring-offset-2 ring-stone-900' : ''
                  }`}
                  style={{ backgroundColor: c.hex }}
                >
                  {isSelected && <Check className="w-4 h-4 text-white" strokeWidth={3} />}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-stone-50 border border-stone-200">
            <span className="text-xs font-medium text-stone-600">직접 색상 고르기</span>
            <label className="flex items-center gap-2 cursor-pointer">
              <span className="text-xs font-mono text-stone-500 uppercase">{selectedHex}</span>
              <input
                type="color"
                value={selectedHex}
                onChange={(e) => setSelectedHex(e.target.value)}
                className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent p-0"
              />
            </label>
          </div>

          {onReset && (
            <button
              type="button"
              onClick={() => {
                onReset();
                onClose();
              }}
              className="w-full py-2 rounded-xl bg-[#FAF9F6] border border-stone-200 text-xs font-semibold text-stone-600 active:bg-stone-100"
            >
              {resetLabel}
            </button>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold text-stone-600 active:bg-stone-50"
            >
              취소
            </button>
            <button
              type="button"
              onClick={() => {
                onSave(selectedHex);
                onClose();
              }}
              className="flex-1 py-2.5 rounded-xl bg-stone-900 text-white text-sm font-semibold active:bg-stone-800"
            >
              적용
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function BestRecordModal({ exercise, allSetsForExercise, equipmentStyle, onClose }) {
  const bestRecords = useMemo(() => {
    let maxWeight = null;
    let maxReps = null;
    let max1RM = null;

    const sorted = [...allSetsForExercise]
      .filter(isSetRecorded)
      .sort((a, b) => a.date.localeCompare(b.date));

    for (const s of sorted) {
      const w = Number(s.weight) || 0;
      const r = Number(s.reps) || 0;
      if (w > 0) {
        if (!maxWeight || w > maxWeight.value || (w === maxWeight.value && r > maxWeight.reps)) {
          maxWeight = { value: w, reps: r, date: s.date };
        }
      }
      if (r > 0) {
        if (!maxReps || r > maxReps.value || (r === maxReps.value && w > maxReps.weight)) {
          maxReps = { value: r, weight: w, date: s.date };
        }
      }
      const rm = calculate1RM(w, r);
      if (rm !== null && (!max1RM || rm > max1RM.value)) {
        max1RM = { value: rm, weight: w, reps: r, date: s.date };
      }
    }

    return { maxWeight, maxReps, max1RM };
  }, [allSetsForExercise]);

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xs bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-4 border-b border-stone-100 flex items-center gap-2.5 bg-amber-50/60">
          <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-amber-700">최고 기록</p>
            <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
              <h3 className="text-sm font-bold text-stone-900 truncate">{exercise.name}</h3>
              <EquipmentBadge
                equipment={exercise.equipment}
                machineBrand={exercise.machineBrand}
                colorStyle={equipmentStyle}
                compact
              />
            </div>
          </div>
        </div>

        <div className="p-4 space-y-2.5">
          <div className="flex items-center justify-between p-3 rounded-xl bg-[#FAF9F6] border border-stone-200/70">
            <div>
              <p className="text-[11px] font-medium text-stone-500">최대 중량</p>
              <p className="text-xs text-stone-400 tabular-nums mt-0.5">
                {bestRecords.maxWeight ? formatKoreanDate(bestRecords.maxWeight.date) : '기록 없음'}
              </p>
            </div>
            <div className="text-right tabular-nums">
              <p className="text-lg font-bold text-stone-900">
                {bestRecords.maxWeight
                  ? `${formatNumber(bestRecords.maxWeight.value, bestRecords.maxWeight.value % 1 ? 1 : 0)}kg`
                  : '-'}
              </p>
              {bestRecords.maxWeight && (
                <p className="text-[11px] text-stone-500">{bestRecords.maxWeight.reps}회</p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-[#FAF9F6] border border-stone-200/70">
            <div>
              <p className="text-[11px] font-medium text-stone-500">최대 횟수</p>
              <p className="text-xs text-stone-400 tabular-nums mt-0.5">
                {bestRecords.maxReps ? formatKoreanDate(bestRecords.maxReps.date) : '기록 없음'}
              </p>
            </div>
            <div className="text-right tabular-nums">
              <p className="text-lg font-bold text-stone-900">
                {bestRecords.maxReps ? `${bestRecords.maxReps.value}회` : '-'}
              </p>
              {bestRecords.maxReps && (
                <p className="text-[11px] text-stone-500">
                  {formatWeightDisplay(bestRecords.maxReps.weight, exercise.equipment)}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-[#FAF9F6] border border-stone-200/70">
            <div>
              <p className="text-[11px] font-medium text-stone-500">추정 1RM</p>
              <p className="text-xs text-stone-400 tabular-nums mt-0.5">
                {bestRecords.max1RM ? formatKoreanDate(bestRecords.max1RM.date) : '기록 없음'}
              </p>
            </div>
            <div className="text-right tabular-nums">
              <p className="text-lg font-bold text-stone-900">
                {bestRecords.max1RM ? `${formatNumber(bestRecords.max1RM.value, 1)}kg` : '-'}
              </p>
              {bestRecords.max1RM && (
                <p className="text-[11px] text-stone-500">
                  {formatNumber(bestRecords.max1RM.weight, bestRecords.max1RM.weight % 1 ? 1 : 0)}kg × {bestRecords.max1RM.reps}회
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full mt-2 py-2.5 rounded-xl bg-stone-900 text-white text-sm font-semibold active:bg-stone-800 transition-colors"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}

function CardioBestRecordModal({ exercise, allLogsForExercise, cardioStyle, onClose }) {
  const best = useMemo(() => {
    let maxDuration = null;
    let maxDistance = null;
    let maxCalories = null;
    let maxAvgHr = null;

    const sorted = [...allLogsForExercise].sort((a, b) => a.date.localeCompare(b.date));
    for (const l of sorted) {
      if (l.durationMinutes !== null && Number(l.durationMinutes) > 0) {
        const v = Number(l.durationMinutes);
        if (!maxDuration || v > maxDuration.value) maxDuration = { value: v, date: l.date };
      }
      if (l.distanceKm !== null && Number(l.distanceKm) > 0) {
        const v = Number(l.distanceKm);
        if (!maxDistance || v > maxDistance.value) maxDistance = { value: v, date: l.date };
      }
      if (l.calories !== null && Number(l.calories) > 0) {
        const v = Number(l.calories);
        if (!maxCalories || v > maxCalories.value) maxCalories = { value: v, date: l.date };
      }
      if (l.avgHr !== null && Number(l.avgHr) > 0) {
        const v = Number(l.avgHr);
        if (!maxAvgHr || v > maxAvgHr.value) maxAvgHr = { value: v, date: l.date };
      }
    }
    return { maxDuration, maxDistance, maxCalories, maxAvgHr };
  }, [allLogsForExercise]);

  const rows = [
    {
      label: '최장 시간',
      data: best.maxDuration,
      fmt: (v) => formatDuration(v),
    },
    {
      label: '최장 거리',
      data: best.maxDistance,
      fmt: (v) => `${formatNumber(v, v % 1 ? 2 : 0)}km`,
    },
    {
      label: '최대 칼로리',
      data: best.maxCalories,
      fmt: (v) => `${formatNumber(Math.round(v))}kcal`,
    },
    {
      label: '최고 평균 심박수',
      data: best.maxAvgHr,
      fmt: (v) => `${Math.round(v)}bpm`,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xs bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-4 border-b border-stone-100 flex items-center gap-2.5 bg-amber-50/60">
          <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-amber-700">최고 기록</p>
            <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
              <h3 className="text-sm font-bold text-stone-900 truncate">{exercise.name}</h3>
              <span
                className="inline-flex items-center px-1.5 py-0.5 text-[10px] rounded-md border font-semibold shrink-0"
                style={{
                  backgroundColor: cardioStyle.badgeBg,
                  color: cardioStyle.badgeText,
                  borderColor: cardioStyle.badgeBorder,
                }}
              >
                유산소
              </span>
            </div>
          </div>
        </div>

        <div className="p-4 space-y-2">
          {rows.map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between p-3 rounded-xl bg-[#FAF9F6] border border-stone-200/70"
            >
              <div>
                <p className="text-[11px] font-medium text-stone-500">{row.label}</p>
                <p className="text-xs text-stone-400 tabular-nums mt-0.5">
                  {row.data ? formatKoreanDate(row.data.date) : '기록 없음'}
                </p>
              </div>
              <p className="text-base font-bold text-stone-900 tabular-nums">
                {row.data ? row.fmt(row.data.value) : '-'}
              </p>
            </div>
          ))}

          <button
            type="button"
            onClick={onClose}
            className="w-full mt-2 py-2.5 rounded-xl bg-stone-900 text-white text-sm font-semibold active:bg-stone-800 transition-colors"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 분석용 경량 반응형 SVG 차트 (기존 12231437_2.tsx 로직 유지)
// ============================================================================

function clampNumber(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function shouldUseYearMonthTicks(data) {
  if (!data || data.length < 2) return false;
  const first = data[0].date;
  const last = data[data.length - 1].date;
  if (!first || !last) return false;
  if (first.slice(0, 4) === last.slice(0, 4)) return false;
  const diffMs = parseDateKey(last).getTime() - parseDateKey(first).getTime();
  return diffMs / (1000 * 60 * 60 * 24) > 90;
}

function formatChartTickDate(dateKey, useYearMonth) {
  if (!dateKey) return '';
  if (useYearMonth) {
    const [y, m] = dateKey.split('-');
    return `${y.slice(2)}.${Number(m)}`;
  }
  return formatShortDate(dateKey);
}

function getChartTickIndices(length, maxTicks = 5) {
  if (length <= 0) return [];
  if (length <= 7) return Array.from({ length }, (_, idx) => idx);
  const indices = new Set([0, length - 1]);
  const step = (length - 1) / (maxTicks - 1);
  for (let i = 1; i < maxTicks - 1; i += 1) {
    indices.add(Math.round(step * i));
  }
  return Array.from(indices).sort((a, b) => a - b);
}

function MiniBarChart({
  data,
  color,
  unit = '',
  emptyText = '표시할 데이터가 없습니다.',
  isDark = false,
}) {
  const [activeIndex, setActiveIndex] = useState(null);
  const svgRef = useRef(null);

  useEffect(() => {
    setActiveIndex(null);
  }, [data]);

  if (!data || data.length === 0) {
    return (
      <div className="h-44 flex items-center justify-center text-xs text-stone-400">
        {emptyText}
      </div>
    );
  }

  const count = data.length;
  const isDense = count > 7;
  const maxVal = Math.max(...data.map((d) => d.value), 1);
  const midVal = maxVal / 2;
  const gridStroke = isDark ? '#2E2A27' : '#E7E5E4';
  const yTickFill = isDark ? '#78716C' : '#A8A29E';
  const selectedTextFill = isDark ? '#F5F5F4' : '#1C1917';
  const mutedTextFill = isDark ? '#A8A29E' : '#78716C';

  const svgW = 320;
  const svgH = 158;
  const padL = 8;
  const padR = 8;
  const padT = 24;
  const padB = 26;
  const chartW = svgW - padL - padR;
  const chartH = svgH - padT - padB;
  const slotW = chartW / count;

  let barW;
  if (count <= 7) {
    barW = Math.min(34, slotW * 0.52);
  } else if (count <= 16) {
    barW = Math.max(4.5, slotW * 0.62);
  } else if (count <= 45) {
    barW = Math.max(2, slotW * 0.72);
  } else {
    barW = Math.max(1.2, slotW * 0.82);
  }

  const barRx = barW >= 5 ? Math.min(5, barW / 2) : barW >= 2.5 ? 1 : 0;
  const safeActiveIndex = activeIndex !== null && activeIndex < count ? activeIndex : count - 1;
  const activeItem = data[safeActiveIndex];
  const useYearMonth = shouldUseYearMonthTicks(data);
  const tickIndices = getChartTickIndices(count, 5);
  const yDecimals = activeItem?.decimals ?? 0;

  const handleSvgTap = (e) => {
    const svgEl = svgRef.current;
    if (!svgEl) return;
    const rect = svgEl.getBoundingClientRect();
    if (!rect.width) return;
    const relX = ((e.clientX - rect.left) / rect.width) * svgW;
    const rawIdx = Math.floor((relX - padL) / slotW);
    setActiveIndex(clampNumber(rawIdx, 0, count - 1));
  };

  const selectedCenterX = padL + slotW * safeActiveIndex + slotW / 2;
  const selectedRatio = Math.max(0, activeItem.value / maxVal);
  const selectedH = activeItem.value > 0 ? Math.max(3, chartH * selectedRatio) : 0;
  const selectedY = padT + chartH - selectedH;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between px-1 text-[11px] tabular-nums">
        <span className="text-stone-500">
          선택 날짜: <strong className="text-stone-800">{formatKoreanDate(activeItem.date)}</strong>
        </span>
        <span className="font-bold" style={{ color }}>
          {formatNumber(activeItem.value, activeItem.decimals ?? 0)}
          {unit}
        </span>
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${svgW} ${svgH}`}
        onClick={handleSvgTap}
        className="w-full h-40 overflow-visible cursor-pointer select-none"
        role="img"
        aria-label="막대 그래프"
      >
        {[0, 0.5, 1].map((ratio) => {
          const y = padT + chartH * (1 - ratio);
          return (
            <line
              key={ratio}
              x1={padL}
              y1={y}
              x2={svgW - padR}
              y2={y}
              stroke={gridStroke}
              strokeWidth="1"
              strokeDasharray={ratio === 0 ? undefined : '3 3'}
            />
          );
        })}

        <text x={padL} y={padT - 4} textAnchor="start" fontSize="8.5" fill={yTickFill}>
          {formatNumber(maxVal, yDecimals)}
        </text>
        <text
          x={padL}
          y={padT + chartH * 0.5 - 3}
          textAnchor="start"
          fontSize="8.5"
          fill={yTickFill}
        >
          {formatNumber(midVal, yDecimals)}
        </text>

        {isDense && (
          <line
            x1={selectedCenterX}
            y1={padT}
            x2={selectedCenterX}
            y2={padT + chartH}
            stroke={color}
            strokeOpacity="0.35"
            strokeWidth="1"
            strokeDasharray="2 2"
          />
        )}

        {data.map((item, idx) => {
          const ratio = Math.max(0, item.value / maxVal);
          const h = item.value > 0 ? Math.max(3, chartH * ratio) : 0;
          const cx = padL + slotW * idx + slotW / 2;
          const x = cx - barW / 2;
          const y = padT + chartH - h;
          const isSelected = safeActiveIndex === idx;

          return (
            <g key={item.date}>
              <rect
                x={x}
                y={y}
                width={barW}
                height={h}
                rx={barRx}
                fill={color}
                fillOpacity={isSelected ? 1 : count > 20 ? 0.52 : 0.42}
                className="transition-all duration-150"
              />
              {!isDense && item.value > 0 && (
                <text
                  x={cx}
                  y={Math.max(12, y - 5)}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight={isSelected ? '700' : '500'}
                  fill={isSelected ? selectedTextFill : mutedTextFill}
                >
                  {formatNumber(item.value, item.decimals ?? 0)}
                </text>
              )}
            </g>
          );
        })}

        {isDense && activeItem.value > 0 && (
          <text
            x={clampNumber(selectedCenterX, padL + 18, svgW - padR - 18)}
            y={Math.max(12, selectedY - 5)}
            textAnchor="middle"
            fontSize="9.5"
            fontWeight="700"
            fill={selectedTextFill}
          >
            {formatNumber(activeItem.value, activeItem.decimals ?? 0)}
          </text>
        )}

        {tickIndices.map((idx) => {
          const item = data[idx];
          const cx = padL + slotW * idx + slotW / 2;
          const isSelected = safeActiveIndex === idx;
          let anchor = 'middle';
          let tx = cx;
          if (isDense) {
            if (idx === 0) {
              anchor = 'start';
              tx = padL;
            } else if (idx === count - 1) {
              anchor = 'end';
              tx = svgW - padR;
            }
          }
          return (
            <text
              key={`tick_${item.date}_${idx}`}
              x={tx}
              y={svgH - 8}
              textAnchor={anchor}
              fontSize="9.5"
              fontWeight={isSelected ? '700' : '500'}
              fill={isSelected ? selectedTextFill : mutedTextFill}
            >
              {formatChartTickDate(item.date, useYearMonth)}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

function MiniLineChart({
  data,
  color,
  unit = '',
  emptyText = '표시할 데이터가 없습니다.',
  isDark = false,
}) {
  const [activeIndex, setActiveIndex] = useState(null);
  const svgRef = useRef(null);
  const gradientId = useMemo(() => generateId('line_area'), []);

  useEffect(() => {
    setActiveIndex(null);
  }, [data]);

  if (!data || data.length === 0) {
    return (
      <div className="h-44 flex items-center justify-center text-xs text-stone-400">
        {emptyText}
      </div>
    );
  }

  const count = data.length;
  const isDense = count > 7;
  const vals = data.map((d) => d.value);
  const minRaw = Math.min(...vals);
  const maxRaw = Math.max(...vals);
  const padVal = minRaw === maxRaw ? Math.max(1, maxRaw * 0.1) : (maxRaw - minRaw) * 0.2;
  const minY = Math.max(0, minRaw - padVal);
  const maxY = maxRaw + padVal;
  const spanY = Math.max(1, maxY - minY);
  const gridStroke = isDark ? '#2E2A27' : '#E7E5E4';
  const yTickFill = isDark ? '#78716C' : '#A8A29E';
  const selectedTextFill = isDark ? '#F5F5F4' : '#1C1917';
  const mutedTextFill = isDark ? '#A8A29E' : '#78716C';
  const dotBgFill = isDark ? '#1C1917' : '#FFFFFF';

  const svgW = 320;
  const svgH = 158;
  const padL = 14;
  const padR = 14;
  const padT = 24;
  const padB = 26;
  const chartW = svgW - padL - padR;
  const chartH = svgH - padT - padB;
  const slotW = chartW / count;

  const points = data.map((item, idx) => {
    const x = isDense
      ? padL + (chartW / (count - 1)) * idx
      : padL + slotW * idx + slotW / 2;
    const y = padT + chartH - ((item.value - minY) / spanY) * chartH;
    return { ...item, x, y, idx };
  });

  const polyline = points.map((p) => `${p.x},${p.y}`).join(' ');
  const baselineY = padT + chartH;
  const areaPath =
    points.length > 1
      ? `M ${points[0].x} ${baselineY} ${points.map((p) => `L ${p.x} ${p.y}`).join(' ')} L ${points[points.length - 1].x} ${baselineY} Z`
      : '';

  const safeActiveIndex =
    activeIndex !== null && activeIndex < points.length ? activeIndex : points.length - 1;
  const activeItem = points[safeActiveIndex];
  const useYearMonth = shouldUseYearMonthTicks(data);
  const tickIndices = getChartTickIndices(count, 5);
  const yDecimals = activeItem?.decimals ?? 1;

  const handleSvgTap = (e) => {
    const svgEl = svgRef.current;
    if (!svgEl) return;
    const rect = svgEl.getBoundingClientRect();
    if (!rect.width) return;
    const relX = ((e.clientX - rect.left) / rect.width) * svgW;

    let nearestIdx = 0;
    let minDist = Infinity;
    for (let i = 0; i < points.length; i += 1) {
      const dist = Math.abs(points[i].x - relX);
      if (dist < minDist) {
        minDist = dist;
        nearestIdx = i;
      }
    }
    setActiveIndex(nearestIdx);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between px-1 text-[11px] tabular-nums">
        <span className="text-stone-500">
          선택 날짜: <strong className="text-stone-800">{formatKoreanDate(activeItem.date)}</strong>
        </span>
        <span className="font-bold" style={{ color }}>
          {formatNumber(activeItem.value, activeItem.decimals ?? 1)}
          {unit}
        </span>
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${svgW} ${svgH}`}
        onClick={handleSvgTap}
        className="w-full h-40 overflow-visible cursor-pointer select-none"
        role="img"
        aria-label="추이 선 그래프"
      >
        {isDense && (
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.16" />
              <stop offset="100%" stopColor={color} stopOpacity="0.01" />
            </linearGradient>
          </defs>
        )}

        {[0, 0.5, 1].map((ratio) => {
          const y = padT + chartH * (1 - ratio);
          return (
            <line
              key={ratio}
              x1={padL}
              y1={y}
              x2={svgW - padR}
              y2={y}
              stroke={gridStroke}
              strokeWidth="1"
              strokeDasharray={ratio === 0 ? undefined : '3 3'}
            />
          );
        })}

        <text x={padL} y={padT - 4} textAnchor="start" fontSize="8.5" fill={yTickFill}>
          {formatNumber(maxRaw, yDecimals)}
        </text>
        <text x={padL} y={baselineY - 3} textAnchor="start" fontSize="8.5" fill={yTickFill}>
          {formatNumber(minRaw, yDecimals)}
        </text>

        {isDense && areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}

        {isDense && (
          <line
            x1={activeItem.x}
            y1={padT}
            x2={activeItem.x}
            y2={baselineY}
            stroke={color}
            strokeOpacity="0.35"
            strokeWidth="1"
            strokeDasharray="2 2"
          />
        )}

        {points.length > 1 && (
          <polyline
            points={polyline}
            fill="none"
            stroke={color}
            strokeWidth={count > 40 ? 1.8 : isDense ? 2.2 : 2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {points.map((p) => {
          const isSelected = safeActiveIndex === p.idx;
          const showDot = isSelected || !isDense || count <= 16;
          const dotRadius = isSelected ? (isDense ? 4.5 : 5) : isDense ? 2.2 : 3.5;

          return (
            <g key={p.date}>
              {showDot && (
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={dotRadius}
                  fill={isSelected ? color : dotBgFill}
                  stroke={color}
                  strokeWidth={isDense && !isSelected ? 1.6 : 2.2}
                />
              )}
              {!isDense && (
                <text
                  x={p.x}
                  y={Math.max(12, p.y - 10)}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight={isSelected ? '700' : '500'}
                  fill={isSelected ? selectedTextFill : mutedTextFill}
                >
                  {formatNumber(p.value, p.decimals ?? 1)}
                </text>
              )}
            </g>
          );
        })}

        {isDense && (
          <text
            x={clampNumber(activeItem.x, padL + 18, svgW - padR - 18)}
            y={Math.max(12, activeItem.y - 10)}
            textAnchor="middle"
            fontSize="9.5"
            fontWeight="700"
            fill={selectedTextFill}
          >
            {formatNumber(activeItem.value, activeItem.decimals ?? 1)}
          </text>
        )}

        {tickIndices.map((idx) => {
          const p = points[idx];
          const isSelected = safeActiveIndex === idx;
          let anchor = 'middle';
          let tx = p.x;
          if (isDense) {
            if (idx === 0) {
              anchor = 'start';
              tx = padL;
            } else if (idx === count - 1) {
              anchor = 'end';
              tx = svgW - padR;
            }
          }
          return (
            <text
              key={`tick_${p.date}_${idx}`}
              x={tx}
              y={svgH - 8}
              textAnchor={anchor}
              fontSize="9.5"
              fontWeight={isSelected ? '700' : '500'}
              fill={isSelected ? selectedTextFill : mutedTextFill}
            >
              {formatChartTickDate(p.date, useYearMonth)}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

// ============================================================================
// 1. 홈 캘린더 화면 (HomeCalendarView)
// ============================================================================

function HomeCalendarView({
  todayKey,
  currentMonth,
  onChangeMonth,
  weekStartDay = 1,
  isDark = false,
  bodyParts,
  bodyPartColors,
  equipmentColors,
  cardioColor,
  exercises,
  cardioExercises,
  workoutSets,
  cardioLogs,
  onSelectDate,
  onAddToday,
  onOpenExerciseFromToday,
  onOpenCardioFromToday,
}) {
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const cardioStyle = getCardioStyle(cardioColor, isDark);

  const weekdayHeaders = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const dow = (weekStartDay + i) % 7;
        return { label: WEEKDAY_LABELS[dow], dow };
      }),
    [weekStartDay]
  );

  const exerciseMap = useMemo(() => {
    const map = {};
    exercises.forEach((ex) => {
      map[ex.id] = ex;
    });
    return map;
  }, [exercises]);

  const cardioExMap = useMemo(() => {
    const map = {};
    cardioExercises.forEach((ex) => {
      map[ex.id] = ex;
    });
    return map;
  }, [cardioExercises]);

  // 달력 날짜별 근력 부위 도트 + 유산소 도트 통합
  const dateDotsMap = useMemo(() => {
    const rawMap = {};
    for (const s of workoutSets) {
      const ex = exerciseMap[s.exerciseId];
      if (!ex) continue;
      if (!rawMap[s.date]) rawMap[s.date] = { parts: new Set(), hasCardio: false };
      rawMap[s.date].parts.add(ex.bodyPart);
    }
    for (const l of cardioLogs) {
      if (!cardioExMap[l.exerciseId]) continue;
      if (!rawMap[l.date]) rawMap[l.date] = { parts: new Set(), hasCardio: false };
      rawMap[l.date].hasCardio = true;
    }

    const dotColorsMap = {};
    Object.keys(rawMap).forEach((dateKey) => {
      const entry = rawMap[dateKey];
      const ordered = bodyParts.filter((p) => entry.parts.has(p));
      entry.parts.forEach((p) => {
        if (!ordered.includes(p)) ordered.push(p);
      });
      const colors = ordered.map((p) => ({
        key: `p_${p}`,
        hex: getBodyPartHexColor(p, bodyPartColors),
      }));
      if (entry.hasCardio) {
        colors.push({ key: 'cardio', hex: cardioStyle.dotHex });
      }
      dotColorsMap[dateKey] = colors;
    });
    return dotColorsMap;
  }, [workoutSets, cardioLogs, exerciseMap, cardioExMap, bodyParts, bodyPartColors, cardioStyle.dotHex]);

  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const leadingEmpty = (firstDayOfWeek - weekStartDay + 7) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < leadingEmpty; i += 1) cells.push(null);
    for (let day = 1; day <= daysInMonth; day += 1) {
      const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      cells.push({ day, dateKey: key, dayOfWeek: (firstDayOfWeek + day - 1) % 7 });
    }
    return cells;
  }, [year, month, weekStartDay]);

  // 오늘의 기록 (근력/유산소 분리 집계)
  const todaySummary = useMemo(() => {
    const todaySets = workoutSets.filter((s) => s.date === todayKey);
    const groupOrder = [];
    const groups = {};

    for (const s of todaySets) {
      const ex = exerciseMap[s.exerciseId];
      if (!ex) continue;
      if (!groups[ex.id]) {
        groups[ex.id] = { exercise: ex, sets: [], bestSet: null };
        groupOrder.push(ex.id);
      }
      groups[ex.id].sets.push(s);

      if (isSetRecorded(s)) {
        const w = Number(s.weight) || 0;
        const r = Number(s.reps) || 0;
        const prevBest = groups[ex.id].bestSet;
        if (!prevBest || w > prevBest.weight || (w === prevBest.weight && r > prevBest.reps)) {
          groups[ex.id].bestSet = { weight: w, reps: r };
        }
      }
    }

    const strengthItems = groupOrder.map((id) => {
      const g = groups[id];
      g.sets.sort((a, b) => a.setOrder - b.setOrder);
      return g;
    });

    const todayCardio = cardioLogs
      .filter((l) => l.date === todayKey && cardioExMap[l.exerciseId])
      .map((l) => ({ log: l, exercise: cardioExMap[l.exerciseId] }));

    const cardioTotalMins = todayCardio.reduce(
      (sum, item) => sum + (Number(item.log.durationMinutes) || 0),
      0
    );

    const summaryParts = [];
    if (strengthItems.length > 0) {
      summaryParts.push(`근력 ${strengthItems.length}종목 ${todaySets.length}세트`);
    }
    if (todayCardio.length > 0) {
      const durText = formatDuration(cardioTotalMins);
      summaryParts.push(
        `유산소 ${todayCardio.length}종목${durText ? ` ${durText}` : ''}`
      );
    }

    return {
      strengthItems,
      cardioItems: todayCardio,
      hasAny: strengthItems.length > 0 || todayCardio.length > 0,
      summaryLine: summaryParts.join(' · '),
    };
  }, [workoutSets, cardioLogs, exerciseMap, cardioExMap, todayKey]);

  return (
    <div className="min-h-screen flex flex-col pb-28">
      <header className="px-4 pt-5 pb-3">
        <p className="text-[11px] font-medium text-stone-400 tracking-wide">WORKOUT NOTE</p>
        <h1 className="text-xl font-bold text-stone-900 tracking-tight">트레이닝 메모</h1>
      </header>

      <section className="mx-4 bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
        <div className="px-3 py-3 border-b border-stone-100 flex items-center justify-between">
          <button
            type="button"
            onClick={() => onChangeMonth(new Date(year, month - 1, 1))}
            aria-label="이전 달"
            className="p-2 rounded-xl text-stone-500 active:bg-stone-100 active:text-stone-900"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <h2 className="text-sm font-bold text-stone-900 tabular-nums">
            {year}년 {month + 1}월
          </h2>

          <button
            type="button"
            onClick={() => onChangeMonth(new Date(year, month + 1, 1))}
            aria-label="다음 달"
            className="p-2 rounded-xl text-stone-500 active:bg-stone-100 active:text-stone-900"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-7 px-2 pt-2.5 pb-1 text-center">
          {weekdayHeaders.map(({ label, dow }) => (
            <div
              key={label}
              className={`text-[11px] font-semibold ${
                dow === 0 ? 'text-rose-400' : dow === 6 ? 'text-blue-400' : 'text-stone-400'
              }`}
            >
              {label}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1 px-2 pb-3">
          {calendarCells.map((cell, idx) => {
            if (!cell) return <div key={`empty_${idx}`} className="h-12" />;
            const isToday = cell.dateKey === todayKey;
            const dots = dateDotsMap[cell.dateKey] || [];
            const dayOfWeek = cell.dayOfWeek;

            return (
              <button
                key={cell.dateKey}
                type="button"
                onClick={() => onSelectDate(cell.dateKey)}
                className={`h-12 rounded-xl flex flex-col items-center justify-start pt-1.5 gap-1 transition-colors active:bg-stone-100 ${
                  isToday
                    ? 'border border-stone-800 bg-stone-50/80'
                    : 'border border-transparent'
                }`}
              >
                <span
                  className={`text-xs tabular-nums leading-none ${
                    isToday
                      ? 'font-bold text-stone-900'
                      : dayOfWeek === 0
                      ? 'font-medium text-rose-500'
                      : dayOfWeek === 6
                      ? 'font-medium text-blue-500'
                      : 'font-medium text-stone-700'
                  }`}
                >
                  {cell.day}
                </span>

                <div className="flex items-center justify-center gap-0.5 flex-wrap max-w-[34px]">
                  {dots.slice(0, 4).map((d) => (
                    <span
                      key={d.key}
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: d.hex }}
                    />
                  ))}
                  {dots.length > 4 && (
                    <span className="text-[8px] leading-none text-stone-400 font-bold">+</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <div className="px-3 py-2.5 border-t border-stone-100 bg-[#FAF9F6]/70">
          <HorizontalSwipeRow innerClassName="gap-2">
            {bodyParts.map((part) => (
              <div
                key={part}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-stone-200/80 text-[11px] font-medium text-stone-600 shrink-0"
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: getBodyPartHexColor(part, bodyPartColors) }}
                />
                <span>{part}</span>
              </div>
            ))}
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-stone-200/80 text-[11px] font-medium text-stone-600 shrink-0">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: cardioStyle.dotHex }}
              />
              <span>유산소</span>
            </div>
          </HorizontalSwipeRow>
        </div>
      </section>

      <div className="px-4 mt-4">
        <button
          type="button"
          onClick={onAddToday}
          className="w-full py-3.5 px-4 rounded-2xl bg-stone-900 text-white text-sm font-bold shadow-sm flex items-center justify-center gap-2 active:bg-stone-800 transition-colors"
        >
          <Plus className="w-4 h-4" strokeWidth={2.6} />
          <span>오늘의 트레이닝 추가</span>
        </button>
      </div>

      {/* 컴팩트 오늘의 기록 (날짜 제거, 한 줄 요약, 근력/유산소 분리) */}
      <section className="px-4 mt-3.5">
        <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
          <div className="px-3.5 py-2.5 border-b border-stone-100 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <h3 className="text-xs font-bold text-stone-900 shrink-0">오늘의 기록</h3>
              {todaySummary.hasAny && (
                <p className="text-[11px] text-stone-400 tabular-nums truncate">
                  {todaySummary.summaryLine}
                </p>
              )}
            </div>
            {todaySummary.hasAny && (
              <button
                type="button"
                onClick={() => onSelectDate(todayKey)}
                className="text-xs font-semibold text-stone-500 px-2 py-0.5 rounded-lg active:bg-stone-100 shrink-0"
              >
                보기
              </button>
            )}
          </div>

          {!todaySummary.hasAny ? (
            <div className="px-4 py-5 text-center">
              <p className="text-xs text-stone-400">아직 오늘 기록된 트레이닝이 없습니다.</p>
            </div>
          ) : (
            <div>
              {todaySummary.strengthItems.length > 0 && (
                <div>
                  <div className="px-3.5 py-1.5 bg-[#FAF9F6] border-b border-stone-100 text-[10px] font-bold text-stone-400">
                    근력
                  </div>
                  <div className="divide-y divide-stone-100">
                    {todaySummary.strengthItems.map(({ exercise, sets, bestSet }) => {
                      const partHex = getBodyPartHexColor(exercise.bodyPart, bodyPartColors);
                      const eqStyle = getEquipmentStyle(exercise.equipment, equipmentColors, isDark);
                      const memoSets = sets.filter((s) => s.memo && s.memo.trim());

                      return (
                        <button
                          key={exercise.id}
                          type="button"
                          onClick={() => onOpenExerciseFromToday(todayKey, exercise.id)}
                          className="w-full text-left px-3.5 py-2.5 flex items-center gap-2.5 active:bg-stone-50 transition-colors"
                        >
                          <span
                            className="w-1 self-stretch rounded-full shrink-0"
                            style={{ backgroundColor: eqStyle.barHex }}
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                              <span
                                className="w-1.5 h-1.5 rounded-full shrink-0"
                                style={{ backgroundColor: partHex }}
                              />
                              <span className="text-xs font-bold text-stone-900 truncate">
                                {exercise.name}
                              </span>
                              <EquipmentBadge
                                equipment={exercise.equipment}
                                machineBrand={exercise.machineBrand}
                                colorStyle={eqStyle}
                                compact
                              />
                            </div>
                            <div className="flex items-center gap-1.5 text-[11px] text-stone-500 tabular-nums mt-0.5">
                              <span className="font-semibold text-stone-700">{sets.length}세트</span>
                              {bestSet && (
                                <>
                                  <span className="text-stone-300">·</span>
                                  <span>
                                    {formatWeightDisplay(bestSet.weight, exercise.equipment)} × {bestSet.reps}회
                                  </span>
                                </>
                              )}
                              {memoSets.length > 0 && (
                                <>
                                  <span className="text-stone-300">·</span>
                                  <span className="text-amber-700 truncate">
                                    {memoSets[memoSets.length - 1].memo}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-stone-300 shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {todaySummary.cardioItems.length > 0 && (
                <div className={todaySummary.strengthItems.length > 0 ? 'border-t border-stone-100' : ''}>
                  <div className="px-3.5 py-1.5 bg-[#FAF9F6] border-b border-stone-100 text-[10px] font-bold text-stone-400">
                    유산소
                  </div>
                  <div className="divide-y divide-stone-100">
                    {todaySummary.cardioItems.map(({ log, exercise }) => {
                      const metrics = formatCardioMetricsList(log);
                      const hasMemo = Boolean(log.memo && log.memo.trim());
                      return (
                        <button
                          key={log.id}
                          type="button"
                          onClick={() => onOpenCardioFromToday(todayKey, exercise.id, log.id)}
                          className="w-full text-left px-3.5 py-2.5 flex items-center gap-2.5 active:bg-stone-50 transition-colors"
                        >
                          <span
                            className="w-1 self-stretch rounded-full shrink-0"
                            style={{ backgroundColor: cardioStyle.barHex }}
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span
                                className="w-1.5 h-1.5 rounded-full shrink-0"
                                style={{ backgroundColor: cardioStyle.dotHex }}
                              />
                              <span className="text-xs font-bold text-stone-900 truncate">
                                {exercise.name}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 text-[11px] text-stone-500 tabular-nums mt-0.5 truncate">
                              <span>{metrics.length > 0 ? metrics.join(' · ') : '기록 미입력'}</span>
                              {hasMemo && (
                                <>
                                  <span className="text-stone-300">·</span>
                                  <span className="text-amber-700 truncate">{log.memo}</span>
                                </>
                              )}
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-stone-300 shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

// ============================================================================
// 2. 날짜별 상세 기록 화면 (DateDetailView)
// ============================================================================

function DateDetailView({
  dateKey,
  exercises,
  cardioExercises,
  bodyPartColors,
  equipmentColors,
  cardioColor,
  isDark = false,
  workoutSets,
  cardioLogs,
  onBack,
  onOpenExercisePicker,
  onOpenWorkoutLog,
  onOpenCardioLog,
  onDeleteSet,
  onDeleteCardioLog,
  onDeleteAllForDate,
}) {
  const [showDeleteAllConfirm, setShowDeleteAllConfirm] = useState(false);
  const cardioStyle = getCardioStyle(cardioColor, isDark);

  const dayData = useMemo(() => {
    const exerciseMap = {};
    exercises.forEach((ex) => {
      exerciseMap[ex.id] = ex;
    });
    const cardioMap = {};
    cardioExercises.forEach((ex) => {
      cardioMap[ex.id] = ex;
    });

    const daySets = workoutSets.filter((s) => s.date === dateKey);
    const groupOrder = [];
    const groups = {};
    let totalVolume = 0;

    for (const s of daySets) {
      const ex = exerciseMap[s.exerciseId];
      if (!ex) continue;
      if (!groups[ex.id]) {
        groups[ex.id] = { exercise: ex, sets: [], volume: 0 };
        groupOrder.push(ex.id);
      }
      if (isSetRecorded(s)) {
        const vol = (Number(s.weight) || 0) * (Number(s.reps) || 0);
        totalVolume += vol;
        groups[ex.id].volume += vol;
      }
      groups[ex.id].sets.push(s);
    }

    const strengthList = groupOrder.map((id) => {
      const g = groups[id];
      g.sets.sort((a, b) => a.setOrder - b.setOrder);
      return g;
    });

    const cardioList = cardioLogs
      .filter((l) => l.date === dateKey && cardioMap[l.exerciseId])
      .map((l) => ({ log: l, exercise: cardioMap[l.exerciseId] }));

    const cardioTotalMins = cardioList.reduce(
      (sum, item) => sum + (Number(item.log.durationMinutes) || 0),
      0
    );

    const summaryParts = [];
    if (strengthList.length > 0) {
      summaryParts.push(`근력 ${strengthList.length}종목 ${daySets.length}세트`);
    }
    if (cardioList.length > 0) {
      const dStr = formatDuration(cardioTotalMins);
      summaryParts.push(`유산소 ${cardioList.length}종목${dStr ? ` ${dStr}` : ''}`);
    }

    return {
      strengthList,
      cardioList,
      hasAny: strengthList.length > 0 || cardioList.length > 0,
      totalVolume,
      summaryLine: summaryParts.join(' · '),
    };
  }, [dateKey, exercises, cardioExercises, workoutSets, cardioLogs]);

  return (
    <div className="min-h-screen flex flex-col pb-32">
      <header className="sticky top-0 z-20 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200/80 px-4 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="달력으로 돌아가기"
            className="p-2 -ml-2 rounded-xl text-stone-600 active:bg-stone-200/60 shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-base font-bold text-stone-900 tabular-nums truncate">
              {formatKoreanDateWithDay(dateKey)}
            </h1>
            {dayData.hasAny && (
              <p className="text-[11px] text-stone-400 tabular-nums truncate">
                {dayData.summaryLine}
              </p>
            )}
          </div>
        </div>

        {dayData.hasAny && (
          <button
            type="button"
            onClick={() => setShowDeleteAllConfirm(true)}
            className="px-2.5 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold active:bg-rose-100 shrink-0"
          >
            전체 삭제
          </button>
        )}
      </header>

      <main className="px-4 pt-4 space-y-5 flex-1">
        {!dayData.hasAny ? (
          <div className="mt-16 text-center space-y-2">
            <p className="text-sm font-semibold text-stone-500">저장된 운동이 없습니다.</p>
            <p className="text-xs text-stone-400">
              우측 하단 + 버튼을 눌러 트레이닝을 기록해 보세요.
            </p>
          </div>
        ) : (
          <>
            {dayData.strengthList.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-xs font-bold text-stone-500 px-1">근력</h2>
                {dayData.strengthList.map(({ exercise, sets, volume }) => {
                  const partHex = getBodyPartHexColor(exercise.bodyPart, bodyPartColors);
                  const eqStyle = getEquipmentStyle(exercise.equipment, equipmentColors, isDark);

                  return (
                    <article
                      key={exercise.id}
                      className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenWorkoutLog(exercise.id)}
                        className="w-full text-left px-3.5 py-3 border-b border-stone-100 flex items-center justify-between gap-2 active:bg-stone-50 transition-colors"
                        style={{ borderLeft: `4px solid ${eqStyle.barHex}` }}
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: partHex }}
                            />
                            <span className="text-[11px] font-semibold text-stone-400">
                              {exercise.bodyPart}
                            </span>
                            <EquipmentBadge
                              equipment={exercise.equipment}
                              machineBrand={exercise.machineBrand}
                              colorStyle={eqStyle}
                              compact
                            />
                          </div>
                          <h3 className="text-sm font-bold text-stone-900 truncate">
                            {exercise.name}
                          </h3>
                        </div>

                        <div className="flex items-center gap-1.5 text-[11px] text-stone-400 tabular-nums shrink-0">
                          <span>{formatNumber(volume)}kg</span>
                          <ChevronRight className="w-4 h-4 text-stone-300" />
                        </div>
                      </button>

                      <div className="px-3 py-2">
                        <div className="grid grid-cols-[30px_1fr_42px_52px_1fr_28px] gap-1 pb-1.5 border-b border-stone-100 text-[10px] font-semibold text-stone-400 text-center">
                          <span>세트</span>
                          <span>무게(kg)</span>
                          <span>횟수</span>
                          <span>RM</span>
                          <span className="text-left pl-1">메모</span>
                          <span />
                        </div>

                        <div className="divide-y divide-stone-100">
                          {sets.map((s) => {
                            const hasW = s.weight !== null && s.weight !== undefined && s.weight !== '';
                            const hasR = s.reps !== null && s.reps !== undefined && s.reps !== '';
                            const rm = calculate1RM(s.weight, s.reps);
                            const hasMemo = Boolean(s.memo && s.memo.trim());

                            return (
                              <div key={s.id} className="py-2">
                                <div className="grid grid-cols-[30px_1fr_42px_52px_1fr_28px] gap-1 items-center text-xs tabular-nums text-center">
                                  <span className="font-bold text-stone-500">{s.setOrder}</span>
                                  <span className="font-semibold text-stone-900">
                                    {!hasW
                                      ? '-'
                                      : Number(s.weight) === 0 && exercise.equipment === 'bodyweight'
                                      ? '맨몸'
                                      : formatNumber(
                                          Number(s.weight) || 0,
                                          Number(s.weight) % 1 ? 1 : 0
                                        )}
                                  </span>
                                  <span className="font-semibold text-stone-800">
                                    {hasR ? s.reps : '-'}
                                  </span>
                                  <span className="text-stone-400">
                                    {rm !== null ? formatNumber(rm, 1) : '-'}
                                  </span>
                                  <span className="text-left pl-1 text-[11px] text-stone-500 truncate">
                                    {hasMemo ? s.memo : '-'}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => onDeleteSet(s.id)}
                                    aria-label={`${s.setOrder}세트 삭제`}
                                    className="p-1 rounded-lg text-stone-300 active:text-rose-500 active:bg-rose-50 flex items-center justify-center"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>

                                {hasMemo && s.memo.trim().length > 8 && (
                                  <div className="mt-1.5 ml-7 mr-7 px-2.5 py-1 rounded-lg bg-[#FAF9F6] border border-stone-200/70 text-[11px] text-stone-600 leading-relaxed">
                                    {s.memo}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </section>
            )}

            {dayData.cardioList.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-xs font-bold text-stone-500 px-1">유산소</h2>
                {dayData.cardioList.map(({ log, exercise }) => {
                  const hasMemo = Boolean(log.memo && log.memo.trim());
                  const metricChips = [];
                  if (log.durationMinutes !== null && Number(log.durationMinutes) > 0) {
                    metricChips.push({ label: '시간', val: formatDuration(log.durationMinutes) });
                  }
                  if (log.distanceKm !== null && Number(log.distanceKm) > 0) {
                    metricChips.push({
                      label: '거리',
                      val: `${formatNumber(Number(log.distanceKm), Number(log.distanceKm) % 1 ? 2 : 0)}km`,
                    });
                  }
                  if (log.avgHr !== null && Number(log.avgHr) > 0) {
                    metricChips.push({ label: '평균 심박수', val: `${Math.round(Number(log.avgHr))}bpm` });
                  }
                  if (log.calories !== null && Number(log.calories) > 0) {
                    metricChips.push({
                      label: '칼로리',
                      val: `${formatNumber(Math.round(Number(log.calories)))}kcal`,
                    });
                  }

                  return (
                    <article
                      key={log.id}
                      className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden"
                    >
                      <div
                        className="px-3.5 py-3 border-b border-stone-100 flex items-center justify-between gap-2"
                        style={{ borderLeft: `4px solid ${cardioStyle.barHex}` }}
                      >
                        <button
                          type="button"
                          onClick={() => onOpenCardioLog(exercise.id, log.id)}
                          className="flex-1 min-w-0 text-left flex items-center justify-between gap-2 active:opacity-75"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-1.5">
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: cardioStyle.dotHex }}
                              />
                              <span
                                className="inline-flex items-center px-1.5 py-0.5 text-[10px] rounded-md border font-semibold"
                                style={{
                                  backgroundColor: cardioStyle.badgeBg,
                                  color: cardioStyle.badgeText,
                                  borderColor: cardioStyle.badgeBorder,
                                }}
                              >
                                유산소
                              </span>
                            </div>
                            <h3 className="text-sm font-bold text-stone-900 truncate">
                              {exercise.name}
                            </h3>
                          </div>
                          <ChevronRight className="w-4 h-4 text-stone-300 shrink-0" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteCardioLog(log.id)}
                          aria-label="유산소 기록 삭제"
                          className="p-1.5 rounded-lg text-stone-300 active:text-rose-500 active:bg-rose-50 shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="p-3 space-y-2">
                        {metricChips.length === 0 ? (
                          <p className="text-xs text-stone-400">입력된 수치가 없습니다.</p>
                        ) : (
                          <div className="grid grid-cols-2 gap-2 tabular-nums">
                            {metricChips.map((m) => (
                              <div
                                key={m.label}
                                className="px-3 py-2 rounded-xl bg-[#FAF9F6] border border-stone-200/70 flex items-center justify-between gap-2"
                              >
                                <span className="text-[11px] text-stone-400">{m.label}</span>
                                <span className="text-xs font-bold text-stone-900">{m.val}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        {hasMemo && (
                          <div className="px-2.5 py-1.5 rounded-lg bg-amber-50/70 border border-amber-200/60 text-xs text-stone-700 leading-relaxed flex items-start gap-1.5">
                            <MessageSquare className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                            <span>{log.memo}</span>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </section>
            )}
          </>
        )}
      </main>

      <div className="fixed bottom-20 left-1/2 -translate-x-1/2 w-full max-w-md pointer-events-none z-20 px-4 flex justify-end">
        <button
          type="button"
          onClick={onOpenExercisePicker}
          aria-label="운동 추가"
          className="pointer-events-auto w-14 h-14 rounded-full bg-stone-900 text-white shadow-lg flex items-center justify-center active:scale-95 active:bg-stone-800 transition-transform"
        >
          <Plus className="w-6 h-6" strokeWidth={2.5} />
        </button>
      </div>

      {showDeleteAllConfirm && (
        <ConfirmModal
          title="기록 전체 삭제"
          description={`${formatKoreanDateWithDay(dateKey)}의\n근력·유산소 기록을 모두 삭제할까요?`}
          confirmLabel="전체 삭제"
          onCancel={() => setShowDeleteAllConfirm(false)}
          onConfirm={() => {
            setShowDeleteAllConfirm(false);
            onDeleteAllForDate(dateKey);
          }}
        />
      )}
    </div>
  );
}

// ============================================================================
// 3. 종목 선택 화면 (ExercisePickerView)
//    1) 요일별 루틴 불러오기 (미니멀) -> 간격 -> 2) 근력/유산소 선택 -> 3) 부위 및 종목
// ============================================================================

function ExercisePickerView({
  selectedDate,
  mode,
  onChangeMode,
  weekStartDay = 1,
  weeklyRoutines,
  bodyParts,
  bodyPartColors,
  equipmentColors,
  cardioColor,
  exercises,
  cardioExercises,
  isDark = false,
  hasExistingOnDate = false,
  onBack,
  onOpenAddExercise,
  onSelectExercise,
  onSelectCardioExercise,
  onReorderExercisesInPart,
  onReorderCardioExercises,
  onLoadRoutineToDate,
}) {
  const orderedDows = useMemo(() => getOrderedWeekdays(weekStartDay), [weekStartDay]);
  const cardioStyle = getCardioStyle(cardioColor, isDark);

  const [selectedRoutineDow, setSelectedRoutineDow] = useState(orderedDows[0]);
  const [isRoutinePreviewOpen, setIsRoutinePreviewOpen] = useState(false);
  const [loadConflictMode, setLoadConflictMode] = useState(false);

  // 부위 묶음 기본 접힘
  const [expandedParts, setExpandedParts] = useState({});

  // 드래그 정렬 상태 (Pointer Events 기반)
  const [dragState, setDragState] = useState(null); // { scope: 'part'|'cardio', key: string, activeId: string, list: string[] }
  const itemRefs = useRef({});
  const dragActiveRef = useRef(null);

  const exerciseMap = useMemo(() => {
    const map = {};
    exercises.forEach((ex) => {
      map[ex.id] = ex;
    });
    return map;
  }, [exercises]);

  const cardioMap = useMemo(() => {
    const map = {};
    cardioExercises.forEach((ex) => {
      map[ex.id] = ex;
    });
    return map;
  }, [cardioExercises]);

  const selectedRoutineItems = useMemo(() => {
    const list = weeklyRoutines[selectedRoutineDow] || [];
    return list.filter((it) =>
      it.type === 'strength' ? Boolean(exerciseMap[it.exerciseId]) : Boolean(cardioMap[it.exerciseId])
    );
  }, [weeklyRoutines, selectedRoutineDow, exerciseMap, cardioMap]);

  const handleTogglePart = (part) => {
    setExpandedParts((prev) => ({ ...prev, [part]: !prev[part] }));
  };

  const handleAttemptLoadRoutine = () => {
    if (selectedRoutineItems.length === 0) return;
    if (hasExistingOnDate) {
      setLoadConflictMode(true);
    } else {
      onLoadRoutineToDate(selectedRoutineDow, 'append');
    }
  };

  const startDrag = (e, scope, key, activeId, currentIds) => {
    if (currentIds.length < 2) return;
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // 일부 브라우저 예외 무시
    }
    const initial = { scope, key, activeId, list: [...currentIds] };
    dragActiveRef.current = initial;
    setDragState(initial);
  };

  const handleDragMove = (e) => {
    const state = dragActiveRef.current;
    if (!state) return;
    e.preventDefault();

    const { scope, key, activeId, list } = state;
    const pointerY = e.clientY;
    let targetIndex = list.indexOf(activeId);
    if (targetIndex < 0) return;

    let closestIdx = targetIndex;
    let minDist = Infinity;

    for (let i = 0; i < list.length; i += 1) {
      const el = itemRefs.current[`${scope}_${key}_${list[i]}`];
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      const center = rect.top + rect.height / 2;
      const dist = Math.abs(pointerY - center);
      if (dist < minDist) {
        minDist = dist;
        closestIdx = i;
      }
    }

    if (closestIdx !== targetIndex) {
      const next = [...list];
      const [moved] = next.splice(targetIndex, 1);
      next.splice(closestIdx, 0, moved);
      const updated = { ...state, list: next };
      dragActiveRef.current = updated;
      setDragState(updated);
    }
  };

  const finishDrag = (e) => {
    const state = dragActiveRef.current;
    if (!state) return;
    try {
      if (e?.currentTarget?.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // 무시
    }
    const { scope, key, list } = state;
    dragActiveRef.current = null;
    setDragState(null);
    if (scope === 'part') {
      onReorderExercisesInPart(key, list);
    } else if (scope === 'cardio') {
      onReorderCardioExercises(list);
    }
  };

  return (
    <div className="min-h-screen flex flex-col pb-28">
      <header className="sticky top-0 z-20 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200/80 px-4 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="뒤로 가기"
            className="p-2 -ml-2 rounded-xl text-stone-600 active:bg-stone-200/60 shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-base font-bold text-stone-900 leading-tight">종목 선택</h1>
            <p className="text-[11px] text-stone-400 tabular-nums mt-0.5 truncate">
              {formatKoreanDateWithDay(selectedDate)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenAddExercise}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-stone-900 text-white text-xs font-bold active:bg-stone-800 shrink-0"
        >
          <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
          <span>{mode === 'strength' ? '부위 및 종목 추가' : '유산소 종목 추가'}</span>
        </button>
      </header>

      {/* 1) 요일별 루틴 불러오기 (타이틀·안내 문구 줄 제거 미니멀 구성) */}
      <div className="px-4 pt-4">
        <section className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
          <div className="px-3 pt-3 pb-2.5">
            <div className="grid grid-cols-7 gap-1.5">
              {orderedDows.map((dow) => {
                const isSelected = selectedRoutineDow === dow;
                return (
                  <button
                    key={dow}
                    type="button"
                    onClick={() => setSelectedRoutineDow(dow)}
                    className={`h-9 rounded-xl text-xs border transition-colors flex items-center justify-center ${
                      isSelected
                        ? 'bg-stone-900 text-white border-stone-900 font-bold'
                        : 'bg-[#FAF9F6] text-stone-600 border-stone-200/80 font-medium'
                    }`}
                  >
                    {WEEKDAY_LABELS[dow]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="px-3 pb-3 pt-1 flex flex-col gap-2">
            {selectedRoutineItems.length === 0 ? (
              <div className="py-2 text-center text-[11px] text-stone-400">
                {WEEKDAY_LABELS[selectedRoutineDow]}요일에 등록된 루틴이 없습니다.
              </div>
            ) : (
              <>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleAttemptLoadRoutine}
                    className="flex-1 py-2 px-3 rounded-xl bg-stone-900 text-white text-xs font-bold active:bg-stone-800"
                  >
                    {WEEKDAY_LABELS[selectedRoutineDow]}요일 루틴 불러오기
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsRoutinePreviewOpen((prev) => !prev)}
                    aria-label="루틴 운동 목록 펼치기/접기"
                    className="w-9 h-8 rounded-xl bg-[#FAF9F6] border border-stone-200 text-stone-600 flex items-center justify-center active:bg-stone-100 shrink-0"
                  >
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-150 ${
                        isRoutinePreviewOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                </div>

                {isRoutinePreviewOpen && (
                  <div className="pt-1 border-t border-stone-100 flex flex-wrap gap-1.5">
                    {selectedRoutineItems.map((it) => {
                      if (it.type === 'strength') {
                        const ex = exerciseMap[it.exerciseId];
                        if (!ex) return null;
                        const partHex = getBodyPartHexColor(ex.bodyPart, bodyPartColors);
                        return (
                          <span
                            key={it.id}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#FAF9F6] border border-stone-200/80 text-[11px] text-stone-700"
                          >
                            <span
                              className="w-1.5 h-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: partHex }}
                            />
                            <span className="font-semibold">{ex.name}</span>
                            <span className="text-stone-400 tabular-nums">{it.targetSets}세트</span>
                          </span>
                        );
                      }
                      const cEx = cardioMap[it.exerciseId];
                      if (!cEx) return null;
                      return (
                        <span
                          key={it.id}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#FAF9F6] border border-stone-200/80 text-[11px] text-stone-700"
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: cardioStyle.dotHex }}
                          />
                          <span className="font-semibold">{cEx.name}</span>
                          {it.targetDurationMinutes > 0 && (
                            <span className="text-stone-400 tabular-nums">
                              {formatDuration(it.targetDurationMinutes)}
                            </span>
                          )}
                        </span>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </div>

      {/* 루틴 불러오기와 수동 선택 기능 구분 간격 */}
      <div className="mx-4 mt-7 border-t border-stone-200/70" />

      {/* 2) 근력/유산소 선택 */}
      <div className="px-4 pt-6">
        <WorkoutModeToggle mode={mode} onChange={onChangeMode} />
      </div>

      {/* 3) 부위 및 종목 선택 리스트 */}
      <main className="px-4 pt-3.5 space-y-2.5 flex-1">
        {mode === 'strength' ? (
          bodyParts.map((part) => {
            const rawPartExs = exercises.filter((ex) => ex.bodyPart === part);
            const isDraggingHere = dragState?.scope === 'part' && dragState?.key === part;
            const partExs = isDraggingHere
              ? dragState.list.map((id) => rawPartExs.find((e) => e.id === id)).filter(Boolean)
              : rawPartExs;
            const ids = partExs.map((e) => e.id);
            const color = getBodyPartHexColor(part, bodyPartColors);
            const isOpen = Boolean(expandedParts[part]);

            return (
              <section
                key={part}
                className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => handleTogglePart(part)}
                  className="w-full px-4 py-3.5 flex items-center justify-between gap-2 active:bg-stone-50 transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: color }}
                    />
                    <h2 className="text-sm font-bold text-stone-900 truncate">{part}</h2>
                    <span className="text-[11px] font-medium text-stone-400 tabular-nums">
                      {rawPartExs.length}
                    </span>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-stone-400 transition-transform duration-150 shrink-0 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="border-t border-stone-100 divide-y divide-stone-100">
                    {partExs.length === 0 ? (
                      <div className="px-4 py-3.5 text-xs text-stone-400">
                        등록된 종목이 없습니다.
                      </div>
                    ) : (
                      partExs.map((ex) => {
                        const eqStyle = getEquipmentStyle(ex.equipment, equipmentColors, isDark);
                        const isBeingDragged = isDraggingHere && dragState.activeId === ex.id;

                        return (
                          <div
                            key={ex.id}
                            ref={(el) => {
                              itemRefs.current[`part_${part}_${ex.id}`] = el;
                            }}
                            className={`flex items-stretch transition-shadow bg-white ${
                              isBeingDragged ? 'shadow-lg ring-1 ring-stone-300 relative z-20 scale-[1.01]' : ''
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => onSelectExercise(ex.id)}
                              className="flex-1 min-w-0 text-left flex items-stretch active:bg-stone-50 transition-colors"
                            >
                              <div
                                className="w-16 shrink-0 flex items-center justify-center text-[11px] font-bold border-r"
                                style={{
                                  backgroundColor: eqStyle.badgeBg,
                                  color: eqStyle.badgeText,
                                  borderRightColor: eqStyle.badgeBorder,
                                  borderLeft: `3px solid ${eqStyle.barHex}`,
                                }}
                              >
                                {eqStyle.label}
                              </div>

                              <div className="flex-1 min-w-0 px-3 py-3 flex items-center justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="text-sm font-bold text-stone-900 truncate">
                                    {ex.name}
                                  </p>
                                  {ex.equipment === 'machine' && ex.machineBrand && (
                                    <p className="text-[11px] text-stone-400 truncate mt-0.5">
                                      {ex.machineBrand}
                                    </p>
                                  )}
                                </div>
                                {partExs.length < 2 && (
                                  <ChevronRight className="w-4 h-4 text-stone-300 shrink-0" />
                                )}
                              </div>
                            </button>

                            {partExs.length >= 2 && (
                              <button
                                type="button"
                                aria-label={`${ex.name} 순서 이동`}
                                onPointerDown={(e) => startDrag(e, 'part', part, ex.id, ids)}
                                onPointerMove={handleDragMove}
                                onPointerUp={finishDrag}
                                onPointerCancel={finishDrag}
                                style={{ touchAction: 'none' }}
                                className="w-11 shrink-0 flex items-center justify-center text-stone-400 active:text-stone-900 active:bg-stone-100 cursor-grab active:cursor-grabbing border-l border-stone-100"
                              >
                                <GripVertical className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </section>
            );
          })
        ) : (
          <section className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden divide-y divide-stone-100">
            {cardioExercises.length === 0 ? (
              <div className="px-4 py-6 text-center text-xs text-stone-400">
                등록된 유산소 종목이 없습니다.
              </div>
            ) : (
              (() => {
                const isDraggingCardio = dragState?.scope === 'cardio';
                const list = isDraggingCardio
                  ? dragState.list.map((id) => cardioExercises.find((e) => e.id === id)).filter(Boolean)
                  : cardioExercises;
                const ids = list.map((e) => e.id);

                return list.map((ex) => {
                  const isBeingDragged = isDraggingCardio && dragState.activeId === ex.id;
                  return (
                    <div
                      key={ex.id}
                      ref={(el) => {
                        itemRefs.current[`cardio_all_${ex.id}`] = el;
                      }}
                      className={`flex items-stretch bg-white transition-shadow ${
                        isBeingDragged ? 'shadow-lg ring-1 ring-stone-300 relative z-20 scale-[1.01]' : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectCardioExercise(ex.id)}
                        className="flex-1 min-w-0 text-left px-4 py-3.5 flex items-center justify-between gap-2 active:bg-stone-50"
                        style={{ borderLeft: `3px solid ${cardioStyle.barHex}` }}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: cardioStyle.dotHex }}
                          />
                          <span className="text-sm font-bold text-stone-900 truncate">
                            {ex.name}
                          </span>
                        </div>
                        {list.length < 2 && (
                          <ChevronRight className="w-4 h-4 text-stone-300 shrink-0" />
                        )}
                      </button>

                      {list.length >= 2 && (
                        <button
                          type="button"
                          aria-label={`${ex.name} 순서 이동`}
                          onPointerDown={(e) => startDrag(e, 'cardio', 'all', ex.id, ids)}
                          onPointerMove={handleDragMove}
                          onPointerUp={finishDrag}
                          onPointerCancel={finishDrag}
                          style={{ touchAction: 'none' }}
                          className="w-11 shrink-0 flex items-center justify-center text-stone-400 active:text-stone-900 active:bg-stone-100 cursor-grab active:cursor-grabbing border-l border-stone-100"
                        >
                          <GripVertical className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  );
                });
              })()
            )}
          </section>
        )}
      </main>

      {loadConflictMode && (
        <div
          className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setLoadConflictMode(false)}
        >
          <div
            className="w-full max-w-xs bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 space-y-1.5 text-center">
              <h3 className="text-sm font-bold text-stone-900">이미 기록이 있습니다</h3>
              <p className="text-xs text-stone-500 leading-relaxed">
                {WEEKDAY_LABELS[selectedRoutineDow]}요일 루틴을 어떻게 불러올까요?
              </p>
            </div>
            <div className="px-4 pb-4 space-y-2">
              <button
                type="button"
                onClick={() => {
                  setLoadConflictMode(false);
                  onLoadRoutineToDate(selectedRoutineDow, 'append');
                }}
                className="w-full py-2.5 rounded-xl bg-stone-900 text-white text-sm font-bold active:bg-stone-800"
              >
                없는 종목만 추가
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoadConflictMode(false);
                  onLoadRoutineToDate(selectedRoutineDow, 'replace');
                }}
                className="w-full py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-bold active:bg-rose-100"
              >
                전체 덮어쓰기
              </button>
              <button
                type="button"
                onClick={() => setLoadConflictMode(false)}
                className="w-full py-2.5 rounded-xl border border-stone-200 text-sm font-semibold text-stone-600 active:bg-stone-50"
              >
                취소
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 4. 부위 및 종목 추가 화면 (AddExerciseView - 근력/유산소 토글)
// ============================================================================

function AddExerciseView({
  initialMode = 'strength',
  bodyParts,
  bodyPartColors,
  equipmentColors,
  isDark = false,
  exercises,
  cardioExercises,
  onBack,
  onAddExercise,
  onAddCardioExercise,
}) {
  const [mode, setMode] = useState(initialMode);
  const [bodyPartInput, setBodyPartInput] = useState(bodyParts[0] || '');
  const [exerciseName, setExerciseName] = useState('');
  const [equipment, setEquipment] = useState('dumbbell');
  const [machineBrand, setMachineBrand] = useState('');
  const [cardioName, setCardioName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (mode === 'cardio') {
      const trimmed = cardioName.trim();
      if (!trimmed) {
        setErrorMsg('유산소 종목 이름을 입력해 주세요.');
        return;
      }
      if (cardioExercises.some((ex) => ex.name === trimmed)) {
        setErrorMsg('이미 등록된 유산소 종목입니다.');
        return;
      }
      onAddCardioExercise(trimmed);
      return;
    }

    const part = bodyPartInput.trim();
    const name = exerciseName.trim();
    const brand = equipment === 'machine' ? machineBrand.trim() : '';

    if (!part) {
      setErrorMsg('부위를 입력해 주세요.');
      return;
    }
    if (!name) {
      setErrorMsg('종목 이름을 입력해 주세요.');
      return;
    }
    const isDuplicate = exercises.some(
      (ex) =>
        ex.bodyPart === part &&
        ex.name === name &&
        ex.equipment === equipment &&
        (ex.machineBrand || '') === brand
    );
    if (isDuplicate) {
      setErrorMsg('동일한 부위·종목·장비 조합이 이미 등록되어 있습니다.');
      return;
    }

    onAddExercise({ bodyPart: part, name, equipment, machineBrand: brand });
  };

  return (
    <div className="min-h-screen flex flex-col pb-28">
      <header className="sticky top-0 z-20 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200/80 px-4 py-3 flex items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          aria-label="뒤로 가기"
          className="p-2 -ml-2 rounded-xl text-stone-600 active:bg-stone-200/60"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-base font-bold text-stone-900">
          {mode === 'strength' ? '부위 및 종목 추가' : '유산소 종목 추가'}
        </h1>
      </header>

      <div className="px-4 pt-4">
        <WorkoutModeToggle
          mode={mode}
          onChange={(next) => {
            setMode(next);
            setErrorMsg('');
          }}
        />
      </div>

      <form onSubmit={handleSubmit} className="px-4 pt-4 space-y-5 flex-1">
        {mode === 'strength' ? (
          <>
            <div className="bg-white rounded-2xl border border-stone-200 p-4 space-y-3 shadow-sm">
              <div>
                <label htmlFor="part-input" className="block text-xs font-bold text-stone-800 mb-1.5">
                  부위
                </label>
                <input
                  id="part-input"
                  type="text"
                  value={bodyPartInput}
                  onChange={(e) => {
                    setBodyPartInput(e.target.value);
                    setErrorMsg('');
                  }}
                  placeholder="ex) 가슴"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200 text-base text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900"
                />
              </div>

              {bodyParts.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-medium text-stone-400">등록된 부위 빠른 선택</p>
                  <div className="flex flex-wrap gap-1.5">
                    {bodyParts.map((part) => {
                      const isActive = bodyPartInput.trim() === part;
                      const hex = getBodyPartHexColor(part, bodyPartColors);
                      return (
                        <button
                          key={part}
                          type="button"
                          onClick={() => {
                            setBodyPartInput(part);
                            setErrorMsg('');
                          }}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border transition-colors ${
                            isActive
                              ? 'bg-stone-900 text-white border-stone-900 font-bold'
                              : 'bg-white text-stone-600 border-stone-200 font-medium'
                          }`}
                        >
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: hex }}
                          />
                          <span>{part}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-4 space-y-4 shadow-sm">
              <div>
                <label htmlFor="name-input" className="block text-xs font-bold text-stone-800 mb-1.5">
                  종목
                </label>
                <input
                  id="name-input"
                  type="text"
                  value={exerciseName}
                  onChange={(e) => {
                    setExerciseName(e.target.value);
                    setErrorMsg('');
                  }}
                  placeholder="ex) 벤치프레스"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200 text-base text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900"
                />
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-bold text-stone-800">장비 종류</span>
                <div className="grid grid-cols-2 gap-2">
                  {EQUIPMENT_ORDER.map((eqKey, index) => {
                    const meta = getEquipmentStyle(eqKey, equipmentColors, isDark);
                    const isSelected = equipment === eqKey;
                    return (
                      <button
                        key={eqKey}
                        type="button"
                        onClick={() => {
                          setEquipment(eqKey);
                          setErrorMsg('');
                        }}
                        className={`px-3 py-2.5 rounded-xl border text-left flex items-center gap-2 transition-colors ${
                          isSelected ? 'font-bold shadow-sm' : 'bg-white border-stone-200 text-stone-600'
                        }`}
                        style={
                          isSelected
                            ? {
                                backgroundColor: meta.badgeBg,
                                borderColor: meta.barHex,
                                color: meta.badgeText,
                              }
                            : undefined
                        }
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: meta.dotHex }}
                        />
                        <span className="text-xs">
                          {index + 1}) {meta.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {equipment === 'machine' && (
                <div className="pt-1">
                  <label htmlFor="brand-input" className="block text-xs font-bold text-stone-800 mb-1.5">
                    머신 브랜드 <span className="font-normal text-stone-400">(선택)</span>
                  </label>
                  <input
                    id="brand-input"
                    type="text"
                    value={machineBrand}
                    onChange={(e) => setMachineBrand(e.target.value)}
                    placeholder="ex) 해머스트렝스, 사이벡스"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200 text-base text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900"
                  />
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="bg-white rounded-2xl border border-stone-200 p-4 space-y-3 shadow-sm">
            <label htmlFor="cardio-name-input" className="block text-xs font-bold text-stone-800">
              유산소 종목 이름
            </label>
            <input
              id="cardio-name-input"
              type="text"
              value={cardioName}
              onChange={(e) => {
                setCardioName(e.target.value);
                setErrorMsg('');
              }}
              placeholder="ex) 로잉머신, 수영, 일립티컬"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200 text-base text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900"
            />
          </div>
        )}

        {errorMsg && (
          <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
            {errorMsg}
          </div>
        )}

        <button
          type="submit"
          className="w-full py-3.5 rounded-2xl bg-stone-900 text-white text-sm font-bold shadow-sm active:bg-stone-800"
        >
          종목 추가하기
        </button>
      </form>
    </div>
  );
}

// ============================================================================
// 5. 근력 세트 기록 화면 (WorkoutLogView)
// ============================================================================

function WorkoutLogView({
  dateKey,
  exercise,
  equipmentColors,
  isDark = false,
  allSetsForExercise,
  pinnedMemo,
  backLabel = '뒤로 가기',
  onBack,
  onSaveExerciseDaySets,
  onSavePinnedMemo,
}) {
  const eqStyle = getEquipmentStyle(exercise.equipment, equipmentColors, isDark);

  const previousSession = useMemo(() => {
    const prevSets = allSetsForExercise.filter((s) => s.date < dateKey && isSetRecorded(s));
    if (prevSets.length === 0) return null;
    const latestDate = prevSets.reduce(
      (maxDate, s) => (s.date > maxDate ? s.date : maxDate),
      prevSets[0].date
    );
    const sets = prevSets
      .filter((s) => s.date === latestDate)
      .sort((a, b) => a.setOrder - b.setOrder);
    return { date: latestDate, sets };
  }, [allSetsForExercise, dateKey]);

  const [rows, setRows] = useState(() => {
    const existing = allSetsForExercise
      .filter((s) => s.date === dateKey)
      .sort((a, b) => a.setOrder - b.setOrder);

    if (existing.length > 0) {
      return existing.map((s) => ({
        id: s.id,
        weight:
          s.weight === null || s.weight === undefined
            ? ''
            : String(s.weight),
        reps: s.reps === null || s.reps === undefined ? '' : String(s.reps),
        memo: s.memo || '',
        isBlankRoutine: Boolean(s.isBlankRoutine && !isSetRecorded(s)),
      }));
    }

    return Array.from({ length: 4 }, (_, idx) => ({
      id: generateId(`row_${idx}`),
      weight: exercise.equipment === 'bodyweight' ? '0' : '',
      reps: '',
      memo: '',
      isBlankRoutine: false,
    }));
  });

  const [isPrevOpen, setIsPrevOpen] = useState(true);
  const [isPinnedOpen, setIsPinnedOpen] = useState(false);
  const [draftPinnedMemo, setDraftPinnedMemo] = useState(pinnedMemo || '');
  const [showBestModal, setShowBestModal] = useState(false);

  const buildValidSets = useCallback(() => {
    const valid = [];
    rows.forEach((row) => {
      const hasWeight = row.weight !== '' && !Number.isNaN(Number(row.weight));
      const hasReps = row.reps !== '' && Number(row.reps) > 0;
      const hasMemo = Boolean(row.memo && row.memo.trim());
      if (hasReps || (hasWeight && Number(row.weight) > 0) || hasMemo) {
        valid.push({
          id: row.id || generateId('set'),
          date: dateKey,
          exerciseId: exercise.id,
          setOrder: valid.length + 1,
          weight: hasWeight ? Number(row.weight) : 0,
          reps: hasReps ? Number(row.reps) : 0,
          memo: row.memo.trim(),
          isBlankRoutine: false,
        });
      } else if (row.isBlankRoutine) {
        valid.push({
          id: row.id || generateId('set'),
          date: dateKey,
          exerciseId: exercise.id,
          setOrder: valid.length + 1,
          weight: null,
          reps: null,
          memo: '',
          isBlankRoutine: true,
        });
      }
    });
    return valid;
  }, [rows, dateKey, exercise.id]);

  const liveAllSetsForBest = useMemo(() => {
    const others = allSetsForExercise.filter((s) => s.date !== dateKey);
    return [...others, ...buildValidSets()];
  }, [allSetsForExercise, dateKey, buildValidSets]);

  const handleRowChange = (rowId, field, value) => {
    setRows((prev) =>
      prev.map((r) => (r.id === rowId ? { ...r, [field]: value, isBlankRoutine: false } : r))
    );
  };

  const handleAddRow = () => {
    setRows((prev) => {
      const last = prev[prev.length - 1];
      return [
        ...prev,
        {
          id: generateId('row'),
          weight: last?.weight ?? (exercise.equipment === 'bodyweight' ? '0' : ''),
          reps: last?.reps ?? '',
          memo: '',
          isBlankRoutine: false,
        },
      ];
    });
  };

  const handleDeleteRow = (rowId) => {
    setRows((prev) => prev.filter((r) => r.id !== rowId));
  };

  const handleSaveAndBack = () => {
    onSaveExerciseDaySets(dateKey, exercise.id, buildValidSets());
    onSavePinnedMemo(exercise.id, draftPinnedMemo);
    onBack();
  };

  const hasPinnedContent = Boolean(draftPinnedMemo && draftPinnedMemo.trim());

  return (
    <div className="min-h-screen flex flex-col pb-32">
      <header className="sticky top-0 z-20 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200/80 px-3 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 min-w-0">
          <button
            type="button"
            onClick={handleSaveAndBack}
            aria-label={backLabel}
            className="p-2 rounded-xl text-stone-600 active:bg-stone-200/60 shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => setShowBestModal(true)}
            aria-label="최고 기록 보기"
            className="p-2 rounded-xl text-amber-600 bg-amber-50 border border-amber-200/70 active:bg-amber-100 shrink-0"
          >
            <Trophy className="w-4 h-4" />
          </button>

          <div className="min-w-0 pl-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <h1 className="text-sm font-bold text-stone-900 truncate">{exercise.name}</h1>
              <EquipmentBadge equipment={exercise.equipment} colorStyle={eqStyle} compact />
            </div>
            <p className="text-[11px] text-stone-400 tabular-nums">
              {formatKoreanDate(dateKey)}
              {exercise.equipment === 'machine' && exercise.machineBrand
                ? ` · ${exercise.machineBrand}`
                : ''}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSaveAndBack}
          className="px-3.5 py-2 rounded-xl bg-stone-900 text-white text-xs font-bold active:bg-stone-800 shrink-0"
        >
          저장
        </button>
      </header>

      <main className="px-4 pt-4 space-y-3.5 flex-1">
        <section className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
          <button
            type="button"
            onClick={() => setIsPrevOpen((prev) => !prev)}
            className="w-full px-3.5 py-2.5 bg-[#FAF9F6] flex items-center justify-between gap-2 active:bg-stone-100 transition-colors"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs font-bold text-stone-800">직전 수행 기록</span>
              <span className="text-[11px] font-medium text-stone-400 tabular-nums">
                {previousSession ? formatKoreanDate(previousSession.date) : '기록 없음'}
              </span>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-stone-400 transition-transform duration-150 shrink-0 ${
                isPrevOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {isPrevOpen && (
            <div className="border-t border-stone-100 px-3 py-2.5">
              {!previousSession ? (
                <p className="text-xs text-stone-400 text-center py-3">
                  이전 수행 기록이 없습니다. 첫 기록을 남겨보세요!
                </p>
              ) : (
                <div className="space-y-1">
                  <div className="grid grid-cols-[34px_1fr_52px_62px] gap-1 pb-1 border-b border-stone-100 text-[10px] font-semibold text-stone-400 text-center">
                    <span>세트</span>
                    <span>무게(kg)</span>
                    <span>횟수</span>
                    <span>RM</span>
                  </div>

                  <div className="divide-y divide-stone-100">
                    {previousSession.sets.map((s) => {
                      const rm = calculate1RM(s.weight, s.reps);
                      const hasMemo = Boolean(s.memo && s.memo.trim());
                      return (
                        <div key={s.id} className="py-1.5">
                          <div className="grid grid-cols-[34px_1fr_52px_62px] gap-1 items-center text-xs tabular-nums text-center">
                            <span className="font-bold text-stone-400">{s.setOrder}</span>
                            <span className="font-semibold text-stone-800">
                              {formatWeightDisplay(s.weight, exercise.equipment)}
                            </span>
                            <span className="font-semibold text-stone-700">{s.reps}회</span>
                            <span className="text-stone-400">
                              {rm !== null ? `${formatNumber(rm, 1)}kg` : '-'}
                            </span>
                          </div>
                          {hasMemo && (
                            <div className="mt-1.5 px-2.5 py-1.5 rounded-lg bg-amber-50/80 border border-amber-200/70 text-xs text-stone-700 leading-relaxed flex items-start gap-1.5">
                              <MessageSquare className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                              <span>{s.memo}</span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        <section className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
          <button
            type="button"
            onClick={() => setIsPinnedOpen((prev) => !prev)}
            className="w-full px-3.5 py-2.5 bg-[#FAF9F6] flex items-center justify-between gap-2 active:bg-stone-100 transition-colors"
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <Pin className="w-3.5 h-3.5 text-stone-500 shrink-0" />
              <span className="text-xs font-bold text-stone-800">고정 메모</span>
              {hasPinnedContent && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-100/80 text-[10px] font-bold text-amber-800">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                  작성됨
                </span>
              )}
            </div>
            <ChevronDown
              className={`w-4 h-4 text-stone-400 transition-transform duration-150 shrink-0 ${
                isPinnedOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {isPinnedOpen && (
            <div className="border-t border-stone-100 p-3">
              <textarea
                value={draftPinnedMemo}
                onChange={(e) => {
                  setDraftPinnedMemo(e.target.value);
                  onSavePinnedMemo(exercise.id, e.target.value);
                }}
                rows={3}
                placeholder="의자 높이, 그립 너비, 항상 신경 쓸 자세 포인트 등 날짜와 무관하게 기억할 내용을 적어두세요."
                className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-stone-200 text-base text-stone-800 placeholder:text-stone-400 leading-relaxed focus:outline-none focus:border-stone-900 resize-none"
              />
            </div>
          )}
        </section>

        <section
          className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden"
          style={{ borderTop: `3px solid ${eqStyle.barHex}` }}
        >
          <div className="px-3.5 py-2.5 border-b border-stone-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-stone-900">오늘 세트 기록</span>
              <EquipmentBadge
                equipment={exercise.equipment}
                machineBrand={exercise.machineBrand}
                colorStyle={eqStyle}
                compact
              />
            </div>
            <span className="text-[11px] text-stone-400 tabular-nums">{rows.length}세트</span>
          </div>

          <div className="px-3 py-2">
            <div className="grid grid-cols-[30px_1fr_1fr_58px_30px] gap-1.5 pb-2 border-b border-stone-100 text-[10px] font-semibold text-stone-400 text-center">
              <span>세트</span>
              <span>무게 (kg)</span>
              <span>횟수</span>
              <span>RM</span>
              <span />
            </div>

            {rows.length === 0 ? (
              <div className="py-8 text-center text-xs text-stone-400">
                우측 하단 + 버튼을 눌러 세트를 추가해 주세요.
              </div>
            ) : (
              <div className="divide-y divide-stone-100">
                {rows.map((row, idx) => {
                  const rm = calculate1RM(row.weight, row.reps);
                  return (
                    <div key={row.id} className="py-2.5 space-y-1.5">
                      <div className="grid grid-cols-[30px_1fr_1fr_58px_30px] gap-1.5 items-center">
                        <span className="text-xs font-bold text-stone-500 text-center tabular-nums">
                          {idx + 1}
                        </span>

                        <input
                          type="number"
                          inputMode="decimal"
                          step="0.5"
                          min="0"
                          value={row.weight}
                          onChange={(e) => handleRowChange(row.id, 'weight', e.target.value)}
                          placeholder="-"
                          aria-label={`${idx + 1}세트 무게`}
                          className="w-full px-2 py-2 rounded-xl bg-[#FAF9F6] border border-stone-200 text-center text-base font-semibold text-stone-900 tabular-nums focus:outline-none focus:border-stone-900"
                        />

                        <input
                          type="number"
                          inputMode="numeric"
                          min="0"
                          value={row.reps}
                          onChange={(e) => handleRowChange(row.id, 'reps', e.target.value)}
                          placeholder="-"
                          aria-label={`${idx + 1}세트 횟수`}
                          className="w-full px-2 py-2 rounded-xl bg-[#FAF9F6] border border-stone-200 text-center text-base font-semibold text-stone-900 tabular-nums focus:outline-none focus:border-stone-900"
                        />

                        <div className="text-center text-xs font-medium text-stone-400 tabular-nums">
                          {rm !== null ? `${formatNumber(rm, 1)}` : '-'}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteRow(row.id)}
                          aria-label={`${idx + 1}세트 삭제`}
                          className="p-1.5 rounded-lg text-stone-300 active:text-rose-500 active:bg-rose-50 flex items-center justify-center"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="pl-[36px] pr-[36px]">
                        <input
                          type="text"
                          value={row.memo}
                          onChange={(e) => handleRowChange(row.id, 'memo', e.target.value)}
                          placeholder="메모 (자세 포인트, 힘 빼기, 느낌 등)"
                          aria-label={`${idx + 1}세트 메모`}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[#FAF9F6]/80 border border-stone-200/70 text-base text-stone-700 placeholder:text-stone-400 placeholder:text-xs focus:outline-none focus:border-stone-500"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>

      <div className="fixed bottom-20 left-1/2 -translate-x-1/2 w-full max-w-md pointer-events-none z-20 px-4 flex justify-end">
        <button
          type="button"
          onClick={handleAddRow}
          aria-label="세트 추가"
          className="pointer-events-auto w-14 h-14 rounded-full bg-stone-900 text-white shadow-lg flex items-center justify-center active:scale-95 active:bg-stone-800 transition-transform"
        >
          <Plus className="w-6 h-6" strokeWidth={2.5} />
        </button>
      </div>

      {showBestModal && (
        <BestRecordModal
          exercise={exercise}
          allSetsForExercise={liveAllSetsForBest}
          equipmentStyle={eqStyle}
          onClose={() => setShowBestModal(false)}
        />
      )}
    </div>
  );
}

// ============================================================================
// 6. 유산소 기록 화면 (CardioLogView - 시간/분 분리, X 항목 제외 & 기억)
// ============================================================================

function CardioLogView({
  dateKey,
  exercise,
  cardioColor,
  isDark = false,
  allLogsForExercise,
  editingLogId = null,
  pinnedMemo,
  fieldPrefs,
  backLabel = '뒤로 가기',
  onBack,
  onSaveCardioLog,
  onSavePinnedMemo,
  onUpdateFieldPrefs,
}) {
  const cardioStyle = getCardioStyle(cardioColor, isDark);

  const existingLog = useMemo(() => {
    if (editingLogId) {
      return allLogsForExercise.find((l) => l.id === editingLogId) || null;
    }
    return null;
  }, [allLogsForExercise, editingLogId]);

  const previousLog = useMemo(() => {
    const prev = allLogsForExercise
      .filter((l) => l.date < dateKey && isCardioLogRecorded(l))
      .sort((a, b) => b.date.localeCompare(a.date));
    return prev[0] || null;
  }, [allLogsForExercise, dateKey]);

  const [enabledFields, setEnabledFields] = useState(() => ({
    ...DEFAULT_CARDIO_FIELD_PREFS,
    ...(fieldPrefs || {}),
  }));

  const initialDur = splitDuration(existingLog?.durationMinutes);
  const [hoursStr, setHoursStr] = useState(initialDur.hours);
  const [minutesStr, setMinutesStr] = useState(initialDur.minutes);
  const [distanceStr, setDistanceStr] = useState(
    existingLog?.distanceKm !== null && existingLog?.distanceKm !== undefined
      ? String(existingLog.distanceKm)
      : ''
  );
  const [avgHrStr, setAvgHrStr] = useState(
    existingLog?.avgHr !== null && existingLog?.avgHr !== undefined
      ? String(existingLog.avgHr)
      : ''
  );
  const [caloriesStr, setCaloriesStr] = useState(
    existingLog?.calories !== null && existingLog?.calories !== undefined
      ? String(existingLog.calories)
      : ''
  );
  const [memo, setMemo] = useState(existingLog?.memo || '');

  const [isPrevOpen, setIsPrevOpen] = useState(true);
  const [isPinnedOpen, setIsPinnedOpen] = useState(false);
  const [draftPinnedMemo, setDraftPinnedMemo] = useState(pinnedMemo || '');
  const [showBestModal, setShowBestModal] = useState(false);

  const toggleField = (fieldKey, nextVal) => {
    setEnabledFields((prev) => {
      const updated = { ...prev, [fieldKey]: nextVal };
      onUpdateFieldPrefs(exercise.id, updated);
      return updated;
    });
  };

  const handleSaveAndBack = () => {
    const durMins = enabledFields.duration ? combineDuration(hoursStr, minutesStr) : null;
    const dist =
      enabledFields.distance && distanceStr !== '' && Number(distanceStr) > 0
        ? Number(distanceStr)
        : null;
    const hr =
      enabledFields.avgHr && avgHrStr !== '' && Number(avgHrStr) > 0
        ? Math.round(Number(avgHrStr))
        : null;
    const cal =
      enabledFields.calories && caloriesStr !== '' && Number(caloriesStr) > 0
        ? Math.round(Number(caloriesStr))
        : null;
    const trimmedMemo = memo.trim();

    onUpdateFieldPrefs(exercise.id, enabledFields);
    onSavePinnedMemo(exercise.id, draftPinnedMemo);

    if (durMins !== null || dist !== null || hr !== null || cal !== null || trimmedMemo || existingLog) {
      onSaveCardioLog({
        id: existingLog?.id || generateId('cardio'),
        date: dateKey,
        exerciseId: exercise.id,
        durationMinutes: durMins,
        distanceKm: dist,
        avgHr: hr,
        calories: cal,
        memo: trimmedMemo,
      });
    }
    onBack();
  };

  const excludedFields = CARDIO_FIELDS.filter((f) => !enabledFields[f.key]);
  const hasPinnedContent = Boolean(draftPinnedMemo && draftPinnedMemo.trim());

  const prevMetrics = previousLog ? formatCardioMetricsList(previousLog) : [];

  return (
    <div className="min-h-screen flex flex-col pb-32">
      <header className="sticky top-0 z-20 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200/80 px-3 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 min-w-0">
          <button
            type="button"
            onClick={handleSaveAndBack}
            aria-label={backLabel}
            className="p-2 rounded-xl text-stone-600 active:bg-stone-200/60 shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => setShowBestModal(true)}
            aria-label="최고 기록 보기"
            className="p-2 rounded-xl text-amber-600 bg-amber-50 border border-amber-200/70 active:bg-amber-100 shrink-0"
          >
            <Trophy className="w-4 h-4" />
          </button>

          <div className="min-w-0 pl-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <h1 className="text-sm font-bold text-stone-900 truncate">{exercise.name}</h1>
              <span
                className="inline-flex items-center px-1.5 py-0.5 text-[10px] rounded-md border font-semibold shrink-0"
                style={{
                  backgroundColor: cardioStyle.badgeBg,
                  color: cardioStyle.badgeText,
                  borderColor: cardioStyle.badgeBorder,
                }}
              >
                유산소
              </span>
            </div>
            <p className="text-[11px] text-stone-400 tabular-nums">{formatKoreanDate(dateKey)}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSaveAndBack}
          className="px-3.5 py-2 rounded-xl bg-stone-900 text-white text-xs font-bold active:bg-stone-800 shrink-0"
        >
          저장
        </button>
      </header>

      <main className="px-4 pt-4 space-y-3.5 flex-1">
        <section className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
          <button
            type="button"
            onClick={() => setIsPrevOpen((prev) => !prev)}
            className="w-full px-3.5 py-2.5 bg-[#FAF9F6] flex items-center justify-between gap-2 active:bg-stone-100 transition-colors"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs font-bold text-stone-800">직전 수행 기록</span>
              <span className="text-[11px] font-medium text-stone-400 tabular-nums">
                {previousLog ? formatKoreanDate(previousLog.date) : '기록 없음'}
              </span>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-stone-400 transition-transform duration-150 shrink-0 ${
                isPrevOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {isPrevOpen && (
            <div className="border-t border-stone-100 px-3.5 py-3 space-y-2">
              {!previousLog ? (
                <p className="text-xs text-stone-400 text-center py-2">
                  이전 수행 기록이 없습니다. 첫 기록을 남겨보세요!
                </p>
              ) : (
                <>
                  <div className="flex flex-wrap gap-1.5 tabular-nums">
                    {prevMetrics.length > 0 ? (
                      prevMetrics.map((txt, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-1 rounded-lg bg-[#FAF9F6] border border-stone-200/70 text-xs font-bold text-stone-800"
                        >
                          {txt}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-stone-400">수치 기록 없음</span>
                    )}
                  </div>
                  {previousLog.memo && previousLog.memo.trim() && (
                    <div className="px-2.5 py-1.5 rounded-lg bg-amber-50/80 border border-amber-200/70 text-xs text-stone-700 leading-relaxed flex items-start gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                      <span>{previousLog.memo}</span>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </section>

        <section className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
          <button
            type="button"
            onClick={() => setIsPinnedOpen((prev) => !prev)}
            className="w-full px-3.5 py-2.5 bg-[#FAF9F6] flex items-center justify-between gap-2 active:bg-stone-100 transition-colors"
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <Pin className="w-3.5 h-3.5 text-stone-500 shrink-0" />
              <span className="text-xs font-bold text-stone-800">고정 메모</span>
              {hasPinnedContent && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-100/80 text-[10px] font-bold text-amber-800">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                  작성됨
                </span>
              )}
            </div>
            <ChevronDown
              className={`w-4 h-4 text-stone-400 transition-transform duration-150 shrink-0 ${
                isPinnedOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {isPinnedOpen && (
            <div className="border-t border-stone-100 p-3">
              <textarea
                value={draftPinnedMemo}
                onChange={(e) => {
                  setDraftPinnedMemo(e.target.value);
                  onSavePinnedMemo(exercise.id, e.target.value);
                }}
                rows={3}
                placeholder="경사·속도·레벨 기준이나 주의할 자세 포인트를 적어두세요."
                className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-stone-200 text-base text-stone-800 placeholder:text-stone-400 leading-relaxed focus:outline-none focus:border-stone-900 resize-none"
              />
            </div>
          )}
        </section>

        <section
          className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden"
          style={{ borderTop: `3px solid ${cardioStyle.barHex}` }}
        >
          <div className="px-3.5 py-2.5 border-b border-stone-100 flex items-center justify-between">
            <span className="text-xs font-bold text-stone-900">오늘 유산소 기록</span>
            <span className="text-[11px] text-stone-400">×로 불필요 항목 제외</span>
          </div>

          <div className="p-3.5 space-y-3">
            {enabledFields.duration && (
              <div className="flex items-center gap-2">
                <span className="w-20 text-xs font-bold text-stone-700 shrink-0">시간</span>
                <div className="flex-1 flex items-center gap-1.5">
                  <div className="flex-1 flex items-center gap-1 bg-[#FAF9F6] border border-stone-200 rounded-xl px-2.5 py-1.5">
                    <input
                      type="number"
                      inputMode="numeric"
                      min="0"
                      value={hoursStr}
                      onChange={(e) => setHoursStr(e.target.value)}
                      placeholder="0"
                      aria-label="시간"
                      className="w-full bg-transparent text-center text-base font-bold text-stone-900 tabular-nums focus:outline-none"
                    />
                    <span className="text-xs text-stone-400 shrink-0">시간</span>
                  </div>
                  <div className="flex-1 flex items-center gap-1 bg-[#FAF9F6] border border-stone-200 rounded-xl px-2.5 py-1.5">
                    <input
                      type="number"
                      inputMode="numeric"
                      min="0"
                      value={minutesStr}
                      onChange={(e) => setMinutesStr(e.target.value)}
                      placeholder="0"
                      aria-label="분"
                      className="w-full bg-transparent text-center text-base font-bold text-stone-900 tabular-nums focus:outline-none"
                    />
                    <span className="text-xs text-stone-400 shrink-0">분</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => toggleField('duration', false)}
                  aria-label="시간 항목 제외"
                  className="p-2 rounded-xl text-stone-300 active:text-rose-500 active:bg-rose-50 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {enabledFields.distance && (
              <div className="flex items-center gap-2">
                <span className="w-20 text-xs font-bold text-stone-700 shrink-0">거리</span>
                <div className="flex-1 flex items-center gap-1.5 bg-[#FAF9F6] border border-stone-200 rounded-xl px-3 py-1.5">
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0"
                    value={distanceStr}
                    onChange={(e) => setDistanceStr(e.target.value)}
                    placeholder="0.0"
                    aria-label="거리"
                    className="w-full bg-transparent text-right text-base font-bold text-stone-900 tabular-nums focus:outline-none"
                  />
                  <span className="text-xs text-stone-400 shrink-0">km</span>
                </div>
                <button
                  type="button"
                  onClick={() => toggleField('distance', false)}
                  aria-label="거리 항목 제외"
                  className="p-2 rounded-xl text-stone-300 active:text-rose-500 active:bg-rose-50 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {enabledFields.avgHr && (
              <div className="flex items-center gap-2">
                <span className="w-20 text-xs font-bold text-stone-700 shrink-0">평균 심박수</span>
                <div className="flex-1 flex items-center gap-1.5 bg-[#FAF9F6] border border-stone-200 rounded-xl px-3 py-1.5">
                  <input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    value={avgHrStr}
                    onChange={(e) => setAvgHrStr(e.target.value)}
                    placeholder="0"
                    aria-label="평균 심박수"
                    className="w-full bg-transparent text-right text-base font-bold text-stone-900 tabular-nums focus:outline-none"
                  />
                  <span className="text-xs text-stone-400 shrink-0">bpm</span>
                </div>
                <button
                  type="button"
                  onClick={() => toggleField('avgHr', false)}
                  aria-label="평균 심박수 항목 제외"
                  className="p-2 rounded-xl text-stone-300 active:text-rose-500 active:bg-rose-50 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {enabledFields.calories && (
              <div className="flex items-center gap-2">
                <span className="w-20 text-xs font-bold text-stone-700 shrink-0">칼로리</span>
                <div className="flex-1 flex items-center gap-1.5 bg-[#FAF9F6] border border-stone-200 rounded-xl px-3 py-1.5">
                  <input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    value={caloriesStr}
                    onChange={(e) => setCaloriesStr(e.target.value)}
                    placeholder="0"
                    aria-label="칼로리"
                    className="w-full bg-transparent text-right text-base font-bold text-stone-900 tabular-nums focus:outline-none"
                  />
                  <span className="text-xs text-stone-400 shrink-0">kcal</span>
                </div>
                <button
                  type="button"
                  onClick={() => toggleField('calories', false)}
                  aria-label="칼로리 항목 제외"
                  className="p-2 rounded-xl text-stone-300 active:text-rose-500 active:bg-rose-50 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {excludedFields.length > 0 && (
              <div className="pt-1 flex flex-wrap gap-1.5">
                {excludedFields.map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => toggleField(f.key, true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#FAF9F6] border border-dashed border-stone-300 text-xs font-semibold text-stone-600 active:bg-stone-100"
                  >
                    <Plus className="w-3 h-3" />
                    <span>{f.label}</span>
                  </button>
                ))}
              </div>
            )}

            <div className="pt-2 border-t border-stone-100 space-y-1.5">
              <label htmlFor="cardio-memo" className="block text-xs font-bold text-stone-700">
                메모
              </label>
              <textarea
                id="cardio-memo"
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                rows={2}
                placeholder="경사, 속도, 레벨, 컨디션 등을 자유롭게 기록하세요."
                className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-stone-200 text-base text-stone-800 placeholder:text-stone-400 leading-relaxed focus:outline-none focus:border-stone-900 resize-none"
              />
            </div>
          </div>
        </section>
      </main>

      {showBestModal && (
        <CardioBestRecordModal
          exercise={exercise}
          allLogsForExercise={allLogsForExercise}
          cardioStyle={cardioStyle}
          onClose={() => setShowBestModal(false)}
        />
      )}
    </div>
  );
}

// ============================================================================
// 7. 루틴 페이지 (연속 가로 스와이프 주간 루틴 + 저장 루틴 관리)
// ============================================================================

function RoutineItemModal({
  mode,
  initialItem,
  bodyParts,
  bodyPartColors,
  equipmentColors,
  cardioColor,
  exercises,
  cardioExercises,
  isDark = false,
  onClose,
  onSubmit,
}) {
  const [type, setType] = useState(initialItem?.type || 'strength');
  const [exerciseId, setExerciseId] = useState(
    initialItem?.exerciseId ||
      (initialItem?.type === 'cardio' ? cardioExercises[0]?.id : exercises[0]?.id) ||
      ''
  );
  const [targetSets, setTargetSets] = useState(String(initialItem?.targetSets ?? 3));
  const [targetReps, setTargetReps] = useState(String(initialItem?.targetReps ?? 10));
  const initialDur = splitDuration(initialItem?.targetDurationMinutes ?? 30);
  const [hoursStr, setHoursStr] = useState(initialDur.hours);
  const [minutesStr, setMinutesStr] = useState(initialDur.minutes);
  const [selectedPart, setSelectedPart] = useState(() => {
    if (initialItem?.type === 'strength') {
      const ex = exercises.find((e) => e.id === initialItem.exerciseId);
      if (ex) return ex.bodyPart;
    }
    return bodyParts[0] || '';
  });

  const cardioStyle = getCardioStyle(cardioColor, isDark);
  const partExs = useMemo(
    () => exercises.filter((ex) => ex.bodyPart === selectedPart),
    [exercises, selectedPart]
  );

  const handleModeChange = (nextType) => {
    setType(nextType);
    if (nextType === 'strength') {
      const fallback = partExs[0]?.id || exercises[0]?.id || '';
      setExerciseId(fallback);
    } else {
      setExerciseId(cardioExercises[0]?.id || '');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!exerciseId) return;
    if (type === 'strength') {
      onSubmit({
        id: initialItem?.id || generateId('ri'),
        type: 'strength',
        exerciseId,
        targetSets: Math.max(1, Math.floor(Number(targetSets) || 1)),
        targetReps: Math.max(1, Math.floor(Number(targetReps) || 1)),
      });
    } else {
      onSubmit({
        id: initialItem?.id || generateId('ri'),
        type: 'cardio',
        exerciseId,
        targetDurationMinutes: combineDuration(hoursStr, minutesStr) || 0,
      });
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xs bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3.5 border-b border-stone-100 flex items-center justify-between gap-2 shrink-0">
          <h3 className="text-sm font-bold text-stone-900">
            {mode === 'add' ? '루틴 운동 추가' : '루틴 운동 편집'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-1.5 rounded-lg text-stone-400 active:bg-stone-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4 overflow-y-auto">
          <WorkoutModeToggle mode={type} onChange={handleModeChange} />

          {type === 'strength' ? (
            <>
              <div className="space-y-1.5">
                <span className="block text-xs font-bold text-stone-700">부위</span>
                <div className="flex flex-wrap gap-1.5">
                  {bodyParts.map((part) => {
                    const active = selectedPart === part;
                    return (
                      <button
                        key={part}
                        type="button"
                        onClick={() => {
                          setSelectedPart(part);
                          const first = exercises.find((e) => e.bodyPart === part);
                          if (first) setExerciseId(first.id);
                        }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs border ${
                          active
                            ? 'bg-stone-900 text-white border-stone-900 font-bold'
                            : 'bg-white text-stone-600 border-stone-200 font-medium'
                        }`}
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: getBodyPartHexColor(part, bodyPartColors) }}
                        />
                        <span>{part}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-bold text-stone-700">종목</span>
                <div className="max-h-36 overflow-y-auto space-y-1.5 pr-0.5">
                  {partExs.map((ex) => {
                    const active = exerciseId === ex.id;
                    const eqStyle = getEquipmentStyle(ex.equipment, equipmentColors, isDark);
                    return (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => setExerciseId(ex.id)}
                        className={`w-full px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 ${
                          active
                            ? 'border-stone-900 bg-stone-50 font-bold'
                            : 'border-stone-200 bg-white'
                        }`}
                      >
                        <span className="text-xs text-stone-900 truncate">{ex.name}</span>
                        <EquipmentBadge
                          equipment={ex.equipment}
                          machineBrand={ex.machineBrand}
                          colorStyle={eqStyle}
                          compact
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 mb-1">
                    목표 세트 수
                  </label>
                  <div className="flex items-center gap-1 bg-[#FAF9F6] border border-stone-200 rounded-xl px-2 py-1.5">
                    <input
                      type="number"
                      inputMode="numeric"
                      min="1"
                      value={targetSets}
                      onChange={(e) => setTargetSets(e.target.value)}
                      className="w-full bg-transparent text-center text-base font-bold text-stone-900 tabular-nums focus:outline-none"
                    />
                    <span className="text-xs text-stone-400 shrink-0">세트</span>
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 mb-1">
                    목표 횟수
                  </label>
                  <div className="flex items-center gap-1 bg-[#FAF9F6] border border-stone-200 rounded-xl px-2 py-1.5">
                    <input
                      type="number"
                      inputMode="numeric"
                      min="1"
                      value={targetReps}
                      onChange={(e) => setTargetReps(e.target.value)}
                      className="w-full bg-transparent text-center text-base font-bold text-stone-900 tabular-nums focus:outline-none"
                    />
                    <span className="text-xs text-stone-400 shrink-0">회</span>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-1.5">
                <span className="block text-xs font-bold text-stone-700">유산소 종목</span>
                <div className="max-h-36 overflow-y-auto space-y-1.5">
                  {cardioExercises.map((ex) => {
                    const active = exerciseId === ex.id;
                    return (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => setExerciseId(ex.id)}
                        className={`w-full px-3 py-2.5 rounded-xl border text-left flex items-center gap-2 ${
                          active
                            ? 'border-stone-900 bg-stone-50 font-bold'
                            : 'border-stone-200 bg-white'
                        }`}
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: cardioStyle.dotHex }}
                        />
                        <span className="text-xs text-stone-900 truncate">{ex.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-[11px] font-bold text-stone-600">목표 시간</span>
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex items-center gap-1 bg-[#FAF9F6] border border-stone-200 rounded-xl px-2.5 py-1.5">
                    <input
                      type="number"
                      inputMode="numeric"
                      min="0"
                      value={hoursStr}
                      onChange={(e) => setHoursStr(e.target.value)}
                      placeholder="0"
                      className="w-full bg-transparent text-center text-base font-bold text-stone-900 tabular-nums focus:outline-none"
                    />
                    <span className="text-xs text-stone-400 shrink-0">시간</span>
                  </div>
                  <div className="flex items-center gap-1 bg-[#FAF9F6] border border-stone-200 rounded-xl px-2.5 py-1.5">
                    <input
                      type="number"
                      inputMode="numeric"
                      min="0"
                      value={minutesStr}
                      onChange={(e) => setMinutesStr(e.target.value)}
                      placeholder="0"
                      className="w-full bg-transparent text-center text-base font-bold text-stone-900 tabular-nums focus:outline-none"
                    />
                    <span className="text-xs text-stone-400 shrink-0">분</span>
                  </div>
                </div>
              </div>
            </>
          )}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold text-stone-600 active:bg-stone-50"
            >
              취소
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-stone-900 text-white text-sm font-bold active:bg-stone-800"
            >
              {mode === 'add' ? '추가' : '저장'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function RoutineView({
  weeklyRoutines,
  savedRoutines,
  weekStartDay = 1,
  bodyParts,
  bodyPartColors,
  equipmentColors,
  cardioColor,
  exercises,
  cardioExercises,
  isDark = false,
  onAddDayItem,
  onUpdateDayItem,
  onDeleteDayItem,
  onMoveDayItem,
  onSaveRoutinePreset,
  onApplyPresetToDay,
  onDeletePreset,
  onOpenSavedRoutines,
}) {
  const orderedDows = useMemo(() => getOrderedWeekdays(weekStartDay), [weekStartDay]);
  const cardioStyle = getCardioStyle(cardioColor, isDark);

  const stripScrollRef = useRef(null);
  const cardRefs = useRef({});
  const mouseDragRef = useRef({ isDown: false, startX: 0, scrollLeft: 0, moved: false });

  const [itemModal, setItemModal] = useState(null);
  const [savePresetDow, setSavePresetDow] = useState(null);
  const [presetNameInput, setPresetNameInput] = useState('');
  const [loadModalDow, setLoadModalDow] = useState(null);
  const [deletePresetConfirm, setDeletePresetConfirm] = useState(null);

  // 현재 중심에 두고 보거나 편집 중인 요일 상태
  const [focusedDow, setFocusedDow] = useState(() => getOrderedWeekdays(weekStartDay)[0]);
  const programmaticScrollRef = useRef(false);
  const scrollLockTimerRef = useRef(null);

  const exerciseMap = useMemo(() => {
    const map = {};
    exercises.forEach((ex) => {
      map[ex.id] = ex;
    });
    return map;
  }, [exercises]);

  const cardioMap = useMemo(() => {
    const map = {};
    cardioExercises.forEach((ex) => {
      map[ex.id] = ex;
    });
    return map;
  }, [cardioExercises]);

  const getDayDots = (dow) => {
    const items = weeklyRoutines[dow] || [];
    const partSet = new Set();
    let hasCardio = false;
    items.forEach((it) => {
      if (it.type === 'strength' && exerciseMap[it.exerciseId]) {
        partSet.add(exerciseMap[it.exerciseId].bodyPart);
      } else if (it.type === 'cardio' && cardioMap[it.exerciseId]) {
        hasCardio = true;
      }
    });
    const dots = bodyParts
      .filter((p) => partSet.has(p))
      .map((p) => ({ key: p, hex: getBodyPartHexColor(p, bodyPartColors) }));
    if (hasCardio) dots.push({ key: 'cardio', hex: cardioStyle.dotHex });
    return dots;
  };

  const updateFocusedFromScroll = useCallback(() => {
    if (programmaticScrollRef.current) return;
    const container = stripScrollRef.current;
    if (!container) return;

    const maxScroll = container.scrollWidth - container.clientWidth;
    if (maxScroll <= 0 || container.scrollLeft <= 4) {
      setFocusedDow(orderedDows[0]);
      return;
    }
    if (container.scrollLeft >= maxScroll - 4) {
      setFocusedDow(orderedDows[orderedDows.length - 1]);
      return;
    }

    const containerRect = container.getBoundingClientRect();
    const centerX = containerRect.left + containerRect.width / 2;
    let closestDow = orderedDows[0];
    let minDist = Infinity;

    orderedDows.forEach((dow) => {
      const cardEl = cardRefs.current[dow];
      if (!cardEl) return;
      const rect = cardEl.getBoundingClientRect();
      const dist = Math.abs(rect.left + rect.width / 2 - centerX);
      if (dist < minDist) {
        minDist = dist;
        closestDow = dow;
      }
    });

    setFocusedDow(closestDow);
  }, [orderedDows]);

  useEffect(() => {
    const container = stripScrollRef.current;
    if (!container) return undefined;

    let rafId = null;
    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        updateFocusedFromScroll();
      });
    };

    const handleManualInteract = () => {
      programmaticScrollRef.current = false;
      if (scrollLockTimerRef.current) {
        clearTimeout(scrollLockTimerRef.current);
        scrollLockTimerRef.current = null;
      }
    };

    container.addEventListener('scroll', handleScroll, { passive: true });
    container.addEventListener('touchstart', handleManualInteract, { passive: true });
    container.addEventListener('mousedown', handleManualInteract);
    window.addEventListener('resize', handleScroll);
    return () => {
      container.removeEventListener('scroll', handleScroll);
      container.removeEventListener('touchstart', handleManualInteract);
      container.removeEventListener('mousedown', handleManualInteract);
      window.removeEventListener('resize', handleScroll);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [updateFocusedFromScroll]);

  useEffect(() => {
    return () => {
      if (scrollLockTimerRef.current) clearTimeout(scrollLockTimerRef.current);
    };
  }, []);

  useEffect(() => {
    updateFocusedFromScroll();
  }, [weekStartDay, updateFocusedFromScroll]);

  const scrollToDay = (dow) => {
    setFocusedDow(dow);
    programmaticScrollRef.current = true;
    if (scrollLockTimerRef.current) clearTimeout(scrollLockTimerRef.current);
    scrollLockTimerRef.current = setTimeout(() => {
      programmaticScrollRef.current = false;
    }, 500);

    const el = cardRefs.current[dow];
    if (el && el.scrollIntoView) {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  };

  const handleStripMouseDown = (e) => {
    const el = stripScrollRef.current;
    if (!el || e.button !== 0) return;
    if (e.target.closest('button')) return;
    mouseDragRef.current = { isDown: true, startX: e.pageX, scrollLeft: el.scrollLeft, moved: false };
  };

  const handleStripMouseMove = (e) => {
    const el = stripScrollRef.current;
    const state = mouseDragRef.current;
    if (!el || !state.isDown) return;
    const delta = e.pageX - state.startX;
    if (Math.abs(delta) > 5) state.moved = true;
    if (state.moved) {
      e.preventDefault();
      el.scrollLeft = state.scrollLeft - delta;
    }
  };

  const endStripMouseDrag = () => {
    mouseDragRef.current.isDown = false;
    setTimeout(() => {
      mouseDragRef.current.moved = false;
    }, 0);
  };

  const handleConfirmSavePreset = (e) => {
    e.preventDefault();
    const trimmed = presetNameInput.trim();
    if (!trimmed || savePresetDow === null) return;
    onSaveRoutinePreset(trimmed, weeklyRoutines[savePresetDow] || []);
    setSavePresetDow(null);
    setPresetNameInput('');
  };

  return (
    <div className="min-h-screen flex flex-col pb-28">
      <header className="px-4 pt-5 pb-3 flex items-end justify-between gap-2">
        <div>
          <p className="text-[11px] font-medium text-stone-400 tracking-wide">ROUTINE</p>
          <h1 className="text-xl font-bold text-stone-900 tracking-tight">루틴</h1>
        </div>
        <button
          type="button"
          onClick={onOpenSavedRoutines}
          className="px-3 py-1.5 rounded-xl bg-white border border-stone-200 text-xs font-bold text-stone-800 shadow-sm active:bg-stone-100 shrink-0"
        >
          저장 루틴 ({savedRoutines.length})
        </button>
      </header>

      {/* 상단 미니 요일 바 (현재 보고 있거나 편집 중인 요일 테두리 표시) */}
      <div className="mx-4 mb-3 bg-white rounded-2xl border border-stone-200 shadow-sm p-1.5">
        <div className="grid grid-cols-7 gap-1">
          {orderedDows.map((dow) => {
            const dots = getDayDots(dow);
            const isFocused = focusedDow === dow;
            return (
              <button
                key={dow}
                type="button"
                onClick={() => scrollToDay(dow)}
                aria-current={isFocused ? 'true' : undefined}
                className={`py-2 rounded-xl flex flex-col items-center justify-center gap-1 transition-colors active:bg-stone-100 border ${
                  isFocused
                    ? 'border-stone-800 bg-stone-50/80'
                    : 'border-transparent'
                }`}
              >
                <span
                  className={`text-xs ${
                    dow === 0
                      ? 'text-rose-500 font-semibold'
                      : dow === 6
                      ? 'text-blue-500 font-semibold'
                      : isFocused
                      ? 'text-stone-900 font-bold'
                      : 'text-stone-600 font-medium'
                  }`}
                >
                  {WEEKDAY_LABELS[dow]}
                </span>
                <div className="flex items-center justify-center gap-0.5 h-2 flex-wrap max-w-[26px]">
                  {dots.slice(0, 3).map((d) => (
                    <span
                      key={d.key}
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: d.hex }}
                    />
                  ))}
                  {dots.length > 3 && (
                    <span className="text-[7px] leading-none text-stone-400 font-bold">+</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 연속 가로 스와이프 주간 보드 (스냅 없음) */}
      <div
        ref={stripScrollRef}
        onMouseDown={handleStripMouseDown}
        onMouseMove={handleStripMouseMove}
        onMouseUp={endStripMouseDrag}
        onMouseLeave={endStripMouseDrag}
        className="overflow-x-auto no-scrollbar px-4 pb-2 cursor-grab active:cursor-grabbing"
      >
        <div className="flex flex-nowrap items-stretch gap-3 w-max pr-4">
          {orderedDows.map((dow) => {
            const rawItems = weeklyRoutines[dow] || [];
            const items = rawItems.filter((it) =>
              it.type === 'strength'
                ? Boolean(exerciseMap[it.exerciseId])
                : Boolean(cardioMap[it.exerciseId])
            );

            return (
              <section
                key={dow}
                ref={(el) => {
                  cardRefs.current[dow] = el;
                }}
                className="w-[78vw] max-w-[300px] shrink-0 bg-white rounded-2xl border border-stone-200 shadow-sm flex flex-col overflow-hidden"
              >
                <div className="px-3.5 py-3 border-b border-stone-100 bg-[#FAF9F6]/70 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2
                      className={`text-sm font-bold ${
                        dow === 0 ? 'text-rose-500' : dow === 6 ? 'text-blue-500' : 'text-stone-900'
                      }`}
                    >
                      {WEEKDAY_LABELS[dow]}요일
                    </h2>
                    <span className="text-[11px] font-medium text-stone-400 tabular-nums">
                      {items.length}종목
                    </span>
                  </div>

                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setFocusedDow(dow);
                        setLoadModalDow(dow);
                      }}
                      className="flex-1 py-1.5 rounded-lg bg-white border border-stone-200 text-[11px] font-bold text-stone-700 active:bg-stone-100"
                    >
                      불러오기
                    </button>
                    <button
                      type="button"
                      disabled={items.length === 0}
                      onClick={() => {
                        setFocusedDow(dow);
                        setSavePresetDow(dow);
                        setPresetNameInput('');
                      }}
                      className="flex-1 py-1.5 rounded-lg bg-white border border-stone-200 text-[11px] font-bold text-stone-700 active:bg-stone-100 disabled:opacity-40"
                    >
                      루틴 저장
                    </button>
                  </div>
                </div>

                <div className="flex-1 p-2.5 space-y-2 min-h-[220px]">
                  {items.length === 0 ? (
                    <div className="h-full min-h-[180px] flex items-center justify-center text-xs text-stone-400 text-center px-3">
                      등록된 루틴이 없습니다.
                      <br />
                      아래 버튼으로 추가해 보세요.
                    </div>
                  ) : (
                    items.map((it, idx) => {
                      const isStrength = it.type === 'strength';
                      const ex = isStrength ? exerciseMap[it.exerciseId] : cardioMap[it.exerciseId];
                      if (!ex) return null;
                      const barHex = isStrength
                        ? getEquipmentStyle(ex.equipment, equipmentColors, isDark).barHex
                        : cardioStyle.barHex;
                      const dotHex = isStrength
                        ? getBodyPartHexColor(ex.bodyPart, bodyPartColors)
                        : cardioStyle.dotHex;

                      return (
                        <div
                          key={it.id}
                          className="rounded-xl border border-stone-200/80 bg-[#FAF9F6]/60 px-2.5 py-2 flex items-center gap-1.5"
                          style={{ borderLeft: `3px solid ${barHex}` }}
                        >
                          <div className="flex flex-col shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setFocusedDow(dow);
                                onMoveDayItem(dow, idx, -1);
                              }}
                              disabled={idx === 0}
                              aria-label="위로 이동"
                              className="p-0.5 text-stone-400 disabled:opacity-25"
                            >
                              <ChevronUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setFocusedDow(dow);
                                onMoveDayItem(dow, idx, 1);
                              }}
                              disabled={idx === items.length - 1}
                              aria-label="아래로 이동"
                              className="p-0.5 text-stone-400 disabled:opacity-25"
                            >
                              <ChevronDown className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setFocusedDow(dow);
                              setItemModal({ dow, mode: 'edit', index: idx, item: it });
                            }}
                            className="flex-1 min-w-0 text-left"
                          >
                            <div className="flex items-center gap-1 min-w-0">
                              <span
                                className="w-1.5 h-1.5 rounded-full shrink-0"
                                style={{ backgroundColor: dotHex }}
                              />
                              <p className="text-xs font-bold text-stone-900 truncate">
                                {ex.name}
                              </p>
                            </div>
                            <p className="text-[11px] text-stone-500 tabular-nums mt-0.5">
                              {isStrength
                                ? `${EQUIPMENT_META[ex.equipment]?.label || ''} · ${it.targetSets}세트 · ${it.targetReps}회`
                                : `유산소${it.targetDurationMinutes > 0 ? ` · ${formatDuration(it.targetDurationMinutes)}` : ''}`}
                            </p>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setFocusedDow(dow);
                              onDeleteDayItem(dow, it.id);
                            }}
                            aria-label="항목 삭제"
                            className="p-1.5 rounded-lg text-stone-300 active:text-rose-500 active:bg-rose-50 shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="p-2.5 border-t border-stone-100 bg-[#FAF9F6]/50">
                  <button
                    type="button"
                    onClick={() => {
                      setFocusedDow(dow);
                      setItemModal({ dow, mode: 'add' });
                    }}
                    className="w-full py-2.5 rounded-xl bg-stone-900 text-white text-xs font-bold flex items-center justify-center gap-1 active:bg-stone-800"
                  >
                    <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
                    <span>운동 추가</span>
                  </button>
                </div>
              </section>
            );
          })}
        </div>
      </div>

      {/* 운동 추가 / 편집 모달 */}
      {itemModal && (
        <RoutineItemModal
          mode={itemModal.mode}
          initialItem={itemModal.item}
          bodyParts={bodyParts}
          bodyPartColors={bodyPartColors}
          equipmentColors={equipmentColors}
          cardioColor={cardioColor}
          exercises={exercises}
          cardioExercises={cardioExercises}
          isDark={isDark}
          onClose={() => setItemModal(null)}
          onSubmit={(payload) => {
            if (itemModal.mode === 'add') {
              onAddDayItem(itemModal.dow, payload);
            } else {
              onUpdateDayItem(itemModal.dow, payload);
            }
          }}
        />
      )}

      {/* 요일 구성을 루틴으로 저장 모달 */}
      {savePresetDow !== null && (
        <div
          className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setSavePresetDow(null)}
        >
          <form
            onSubmit={handleConfirmSavePreset}
            className="w-full max-w-xs bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3.5 border-b border-stone-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-stone-900">
                {WEEKDAY_LABELS[savePresetDow]}요일 루틴 저장
              </h3>
              <button
                type="button"
                onClick={() => setSavePresetDow(null)}
                className="p-1 text-stone-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <input
                type="text"
                value={presetNameInput}
                onChange={(e) => setPresetNameInput(e.target.value)}
                placeholder="ex) 가슴/삼두 루틴"
                autoFocus
                className="w-full px-3 py-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200 text-base text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSavePresetDow(null)}
                  className="flex-1 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold text-stone-600"
                >
                  취소
                </button>
                <button
                  type="submit"
                  disabled={!presetNameInput.trim()}
                  className="flex-1 py-2.5 rounded-xl bg-stone-900 text-white text-sm font-bold disabled:opacity-40"
                >
                  저장
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* 저장된 루틴 불러오기 모달 (삭제 확인 팝업 포함) */}
      {loadModalDow !== null && (
        <div
          className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setLoadModalDow(null)}
        >
          <div
            className="w-full max-w-xs bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden max-h-[80vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3.5 border-b border-stone-100 flex items-center justify-between shrink-0">
              <h3 className="text-sm font-bold text-stone-900">
                {WEEKDAY_LABELS[loadModalDow]}요일 루틴 불러오기
              </h3>
              <button
                type="button"
                onClick={() => setLoadModalDow(null)}
                className="p-1 text-stone-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-2.5 overflow-y-auto">
              {savedRoutines.length === 0 ? (
                <p className="text-xs text-stone-400 text-center py-6">
                  저장된 루틴이 없습니다.
                </p>
              ) : (
                savedRoutines.map((preset) => (
                  <div
                    key={preset.id}
                    className="rounded-xl border border-stone-200 bg-[#FAF9F6]/70 p-3 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-stone-900 truncate">{preset.name}</p>
                        <p className="text-[11px] text-stone-500 mt-0.5 tabular-nums">
                          {preset.items.length}종목
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDeletePresetConfirm(preset)}
                        aria-label={`${preset.name} 삭제`}
                        className="p-1.5 rounded-lg text-stone-400 active:text-rose-600 active:bg-rose-50 shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onApplyPresetToDay(preset.id, loadModalDow, 'append');
                          setLoadModalDow(null);
                        }}
                        className="flex-1 py-1.5 rounded-lg bg-white border border-stone-200 text-[11px] font-bold text-stone-700 active:bg-stone-100"
                      >
                        기존에 추가
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onApplyPresetToDay(preset.id, loadModalDow, 'replace');
                          setLoadModalDow(null);
                        }}
                        className="flex-1 py-1.5 rounded-lg bg-stone-900 text-white text-[11px] font-bold active:bg-stone-800"
                      >
                        덮어쓰기
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* 불러오기 내 루틴 삭제 재확인 팝업 */}
      {deletePresetConfirm && (
        <ConfirmModal
          title="루틴 삭제"
          description={`"${deletePresetConfirm.name}" 루틴을 삭제할까요?\n삭제 후에는 복구할 수 없습니다.`}
          confirmLabel="삭제"
          onCancel={() => setDeletePresetConfirm(null)}
          onConfirm={() => {
            onDeletePreset(deletePresetConfirm.id);
            setDeletePresetConfirm(null);
          }}
        />
      )}
    </div>
  );
}

function SavedRoutinesView({
  savedRoutines,
  weekStartDay = 1,
  bodyParts,
  bodyPartColors,
  equipmentColors,
  cardioColor,
  exercises,
  cardioExercises,
  isDark = false,
  onBack,
  onCreatePreset,
  onUpdatePreset,
  onDeletePreset,
  onApplyPresetToDays,
}) {
  const orderedDows = useMemo(() => getOrderedWeekdays(weekStartDay), [weekStartDay]);
  const cardioStyle = getCardioStyle(cardioColor, isDark);

  const [editingPresetId, setEditingPresetId] = useState(null); // null | 'new' | presetId
  const [draftName, setDraftName] = useState('');
  const [draftItems, setDraftItems] = useState([]);
  const [itemModal, setItemModal] = useState(null);
  const [applyTarget, setApplyTarget] = useState(null);
  const [selectedApplyDows, setSelectedApplyDows] = useState([]);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const exerciseMap = useMemo(() => {
    const map = {};
    exercises.forEach((ex) => {
      map[ex.id] = ex;
    });
    return map;
  }, [exercises]);

  const cardioMap = useMemo(() => {
    const map = {};
    cardioExercises.forEach((ex) => {
      map[ex.id] = ex;
    });
    return map;
  }, [cardioExercises]);

  const startCreate = () => {
    setEditingPresetId('new');
    setDraftName('');
    setDraftItems([]);
  };

  const startEdit = (preset) => {
    setEditingPresetId(preset.id);
    setDraftName(preset.name);
    setDraftItems(preset.items.map((it) => ({ ...it })));
  };

  const handleSaveDraft = () => {
    const trimmed = draftName.trim();
    if (!trimmed) return;
    if (editingPresetId === 'new') {
      onCreatePreset(trimmed, draftItems);
    } else if (editingPresetId) {
      onUpdatePreset(editingPresetId, trimmed, draftItems);
    }
    setEditingPresetId(null);
  };

  const moveDraftItem = (idx, delta) => {
    setDraftItems((prev) => {
      const target = idx + delta;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  if (editingPresetId !== null) {
    return (
      <div className="min-h-screen flex flex-col pb-28">
        <header className="sticky top-0 z-20 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200/80 px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setEditingPresetId(null)}
              aria-label="뒤로 가기"
              className="p-2 -ml-2 rounded-xl text-stone-600 active:bg-stone-200/60"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-base font-bold text-stone-900">
              {editingPresetId === 'new' ? '새 루틴 만들기' : '루틴 편집'}
            </h1>
          </div>
          <button
            type="button"
            disabled={!draftName.trim()}
            onClick={handleSaveDraft}
            className="px-3.5 py-2 rounded-xl bg-stone-900 text-white text-xs font-bold disabled:opacity-40"
          >
            저장
          </button>
        </header>

        <main className="px-4 pt-4 space-y-4 flex-1">
          <div className="bg-white rounded-2xl border border-stone-200 p-4 space-y-2 shadow-sm">
            <label className="block text-xs font-bold text-stone-700">루틴 이름</label>
            <input
              type="text"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              placeholder="ex) 상체 A 루틴"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200 text-base text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900"
            />
          </div>

          <section className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b border-stone-100 flex items-center justify-between">
              <span className="text-xs font-bold text-stone-800">구성 종목 ({draftItems.length})</span>
              <button
                type="button"
                onClick={() => setItemModal({ mode: 'add' })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-900 text-white text-[11px] font-bold"
              >
                <Plus className="w-3 h-3" strokeWidth={2.5} />
                <span>추가</span>
              </button>
            </div>

            {draftItems.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-stone-400">
                종목을 추가해 루틴을 구성해 보세요.
              </div>
            ) : (
              <div className="divide-y divide-stone-100">
                {draftItems.map((it, idx) => {
                  const isStrength = it.type === 'strength';
                  const ex = isStrength ? exerciseMap[it.exerciseId] : cardioMap[it.exerciseId];
                  if (!ex) return null;
                  const dotHex = isStrength
                    ? getBodyPartHexColor(ex.bodyPart, bodyPartColors)
                    : cardioStyle.dotHex;

                  return (
                    <div key={it.id} className="px-3 py-2.5 flex items-center gap-2">
                      <div className="flex flex-col shrink-0">
                        <button
                          type="button"
                          onClick={() => moveDraftItem(idx, -1)}
                          disabled={idx === 0}
                          className="p-0.5 text-stone-400 disabled:opacity-25"
                        >
                          <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveDraftItem(idx, 1)}
                          disabled={idx === draftItems.length - 1}
                          className="p-0.5 text-stone-400 disabled:opacity-25"
                        >
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => setItemModal({ mode: 'edit', index: idx, item: it })}
                        className="flex-1 min-w-0 text-left"
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: dotHex }}
                          />
                          <span className="text-xs font-bold text-stone-900 truncate">
                            {ex.name}
                          </span>
                        </div>
                        <p className="text-[11px] text-stone-500 tabular-nums mt-0.5">
                          {isStrength
                            ? `${EQUIPMENT_META[ex.equipment]?.label || ''} · ${it.targetSets}세트 · ${it.targetReps}회`
                            : `유산소${it.targetDurationMinutes > 0 ? ` · ${formatDuration(it.targetDurationMinutes)}` : ''}`}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDraftItems((prev) => prev.filter((item) => item.id !== it.id))
                        }
                        className="p-1.5 text-stone-300 active:text-rose-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </main>

        {itemModal && (
          <RoutineItemModal
            mode={itemModal.mode}
            initialItem={itemModal.item}
            bodyParts={bodyParts}
            bodyPartColors={bodyPartColors}
            equipmentColors={equipmentColors}
            cardioColor={cardioColor}
            exercises={exercises}
            cardioExercises={cardioExercises}
            isDark={isDark}
            onClose={() => setItemModal(null)}
            onSubmit={(payload) => {
              if (itemModal.mode === 'add') {
                setDraftItems((prev) => [...prev, payload]);
              } else {
                setDraftItems((prev) =>
                  prev.map((it, i) => (i === itemModal.index ? payload : it))
                );
              }
            }}
          />
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col pb-28">
      <header className="sticky top-0 z-20 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200/80 px-4 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="루틴으로 돌아가기"
            className="p-2 -ml-2 rounded-xl text-stone-600 active:bg-stone-200/60"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-base font-bold text-stone-900">저장 루틴</h1>
        </div>
        <button
          type="button"
          onClick={startCreate}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-stone-900 text-white text-xs font-bold active:bg-stone-800"
        >
          <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
          <span>루틴 만들기</span>
        </button>
      </header>

      <main className="px-4 pt-4 space-y-3 flex-1">
        {savedRoutines.length === 0 ? (
          <div className="mt-16 text-center text-xs text-stone-400">
            저장된 루틴이 없습니다. 우측 상단 버튼으로 새 루틴을 만들어 보세요.
          </div>
        ) : (
          savedRoutines.map((preset) => (
            <section
              key={preset.id}
              className="bg-white rounded-2xl border border-stone-200 shadow-sm p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-sm font-bold text-stone-900 truncate">{preset.name}</h2>
                  <p className="text-[11px] text-stone-400 tabular-nums mt-0.5">
                    {preset.items.length}종목
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEdit(preset)}
                    aria-label={`${preset.name} 편집`}
                    className="p-2 rounded-xl text-stone-500 active:bg-stone-100"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteConfirm(preset)}
                    aria-label={`${preset.name} 삭제`}
                    className="p-2 rounded-xl text-stone-400 active:text-rose-600 active:bg-rose-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {preset.items.map((it) => {
                  const isStrength = it.type === 'strength';
                  const ex = isStrength ? exerciseMap[it.exerciseId] : cardioMap[it.exerciseId];
                  if (!ex) return null;
                  const dotHex = isStrength
                    ? getBodyPartHexColor(ex.bodyPart, bodyPartColors)
                    : cardioStyle.dotHex;
                  return (
                    <span
                      key={it.id}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#FAF9F6] border border-stone-200/70 text-[11px] text-stone-700"
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: dotHex }}
                      />
                      <span className="font-semibold">{ex.name}</span>
                      <span className="text-stone-400 tabular-nums">
                        {isStrength ? `${it.targetSets}×${it.targetReps}` : formatDuration(it.targetDurationMinutes)}
                      </span>
                    </span>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  setApplyTarget(preset);
                  setSelectedApplyDows([]);
                }}
                className="w-full py-2 rounded-xl bg-[#FAF9F6] border border-stone-200 text-xs font-bold text-stone-700 active:bg-stone-100"
              >
                요일에 적용하기
              </button>
            </section>
          ))
        )}
      </main>

      {applyTarget && (
        <div
          className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setApplyTarget(null)}
        >
          <div
            className="w-full max-w-xs bg-white rounded-2xl border border-stone-200 shadow-xl p-4 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-center space-y-1">
              <h3 className="text-sm font-bold text-stone-900">{applyTarget.name} 적용</h3>
              <p className="text-[11px] text-stone-500">적용할 요일을 모두 선택하세요.</p>
            </div>
            <div className="grid grid-cols-7 gap-1">
              {orderedDows.map((dow) => {
                const selected = selectedApplyDows.includes(dow);
                return (
                  <button
                    key={dow}
                    type="button"
                    onClick={() =>
                      setSelectedApplyDows((prev) =>
                        prev.includes(dow) ? prev.filter((d) => d !== dow) : [...prev, dow]
                      )
                    }
                    className={`h-10 rounded-xl text-xs border font-bold ${
                      selected
                        ? 'bg-stone-900 text-white border-stone-900'
                        : 'bg-[#FAF9F6] text-stone-600 border-stone-200'
                    }`}
                  >
                    {WEEKDAY_LABELS[dow]}
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={selectedApplyDows.length === 0}
                onClick={() => {
                  onApplyPresetToDays(applyTarget.id, selectedApplyDows, 'append');
                  setApplyTarget(null);
                }}
                className="flex-1 py-2.5 rounded-xl border border-stone-200 text-xs font-bold text-stone-700 disabled:opacity-40"
              >
                추가
              </button>
              <button
                type="button"
                disabled={selectedApplyDows.length === 0}
                onClick={() => {
                  onApplyPresetToDays(applyTarget.id, selectedApplyDows, 'replace');
                  setApplyTarget(null);
                }}
                className="flex-1 py-2.5 rounded-xl bg-stone-900 text-white text-xs font-bold disabled:opacity-40"
              >
                덮어쓰기
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteConfirm && (
        <ConfirmModal
          title="루틴 삭제"
          description={`"${deleteConfirm.name}" 루틴을 삭제할까요?\n삭제 후에는 복구할 수 없습니다.`}
          confirmLabel="삭제"
          onCancel={() => setDeleteConfirm(null)}
          onConfirm={() => {
            onDeletePreset(deleteConfirm.id);
            setDeleteConfirm(null);
          }}
        />
      )}
    </div>
  );
}

// ============================================================================
// 8. 분석 탭 (AnalysisView - 근력 / 유산소 토글)
// ============================================================================

function AnalysisView({
  todayKey,
  mode,
  onChangeMode,
  bodyParts,
  bodyPartColors,
  equipmentColors,
  cardioColor,
  isDark = false,
  exercises,
  cardioExercises,
  workoutSets,
  cardioLogs,
  selectedPart,
  selectedExerciseId,
  selectedCardioId,
  period,
  onChangePart,
  onChangeExerciseId,
  onChangeCardioId,
  onChangePeriod,
  onOpenHistoryRecord,
  onOpenCardioHistoryRecord,
  onOpenMonthlyMemos,
}) {
  const safePart = bodyParts.includes(selectedPart) ? selectedPart : bodyParts[0] || '';
  const partHex = getBodyPartHexColor(safePart, bodyPartColors);
  const cardioStyle = getCardioStyle(cardioColor, isDark);

  const partExercises = useMemo(
    () => exercises.filter((ex) => ex.bodyPart === safePart),
    [exercises, safePart]
  );

  const safeExerciseId =
    selectedExerciseId === 'ALL' || partExercises.some((e) => e.id === selectedExerciseId)
      ? selectedExerciseId
      : 'ALL';

  const activeExercise =
    safeExerciseId === 'ALL' ? null : partExercises.find((e) => e.id === safeExerciseId) || null;
  const activeEqStyle = activeExercise
    ? getEquipmentStyle(activeExercise.equipment, equipmentColors, isDark)
    : null;

  const safeCardioId =
    selectedCardioId === 'ALL' || cardioExercises.some((e) => e.id === selectedCardioId)
      ? selectedCardioId
      : 'ALL';
  const activeCardioExercise =
    safeCardioId === 'ALL' ? null : cardioExercises.find((e) => e.id === safeCardioId) || null;

  const cutoffDateKey = useMemo(() => {
    if (period === 'week') return shiftDateKey(todayKey, -6);
    if (period === 'month') return shiftDateKey(todayKey, -29);
    return null;
  }, [period, todayKey]);

  const periodLabel =
    period === 'week' ? '최근 일주일' : period === 'month' ? '최근 한달' : '전체 기간';

  // 근력 분석 데이터 (공란 루틴 세트 제외)
  const strengthData = useMemo(() => {
    const targetIds = activeExercise
      ? new Set([activeExercise.id])
      : new Set(partExercises.map((e) => e.id));
    const exerciseMap = {};
    partExercises.forEach((ex) => {
      exerciseMap[ex.id] = ex;
    });

    const filteredSets = workoutSets.filter(
      (s) => targetIds.has(s.exerciseId) && isSetRecorded(s)
    );
    const dateMap = {};

    for (const s of filteredSets) {
      const ex = exerciseMap[s.exerciseId];
      if (!ex) continue;
      const w = Number(s.weight) || 0;
      const r = Number(s.reps) || 0;
      const vol = w * r;
      const rm = calculate1RM(w, r);

      if (!dateMap[s.date]) {
        dateMap[s.date] = {
          date: s.date,
          volume: 0,
          setCount: 0,
          max1RM: null,
          maxWeight: 0,
          maxReps: 0,
          exerciseGroups: {},
        };
      }
      const bucket = dateMap[s.date];
      bucket.volume += vol;
      bucket.setCount += 1;
      if (w > bucket.maxWeight) bucket.maxWeight = w;
      if (r > bucket.maxReps) bucket.maxReps = r;
      if (rm !== null && (bucket.max1RM === null || rm > bucket.max1RM)) {
        bucket.max1RM = rm;
      }

      if (!bucket.exerciseGroups[ex.id]) {
        bucket.exerciseGroups[ex.id] = { exercise: ex, sets: [], volume: 0 };
      }
      bucket.exerciseGroups[ex.id].sets.push(s);
      bucket.exerciseGroups[ex.id].volume += vol;
    }

    const allSortedAsc = Object.values(dateMap).sort((a, b) => a.date.localeCompare(b.date));
    allSortedAsc.forEach((b) =>
      Object.values(b.exerciseGroups).forEach((g) => g.sets.sort((a, c) => a.setOrder - c.setOrder))
    );

    const rawPeriodAsc = cutoffDateKey
      ? allSortedAsc.filter((b) => b.date >= cutoffDateKey)
      : allSortedAsc;
    const periodSortedAsc = period === 'week' ? rawPeriodAsc.slice(-7) : rawPeriodAsc;

    let periodTotalVolume = 0;
    let periodTotalSets = 0;
    let periodMaxWeight = 0;
    let periodMax1RM = 0;

    for (const b of periodSortedAsc) {
      periodTotalVolume += b.volume;
      periodTotalSets += b.setCount;
      if (b.maxWeight > periodMaxWeight) periodMaxWeight = b.maxWeight;
      if (b.max1RM !== null && b.max1RM > periodMax1RM) periodMax1RM = b.max1RM;
    }

    const overallMaxWeight = allSortedAsc.reduce((m, b) => Math.max(m, b.maxWeight), 0);
    const allSortedDesc = [...allSortedAsc].reverse();

    return {
      periodSortedAsc,
      recentHistory: allSortedDesc.slice(0, 3),
      periodTotalSets,
      periodSessions: periodSortedAsc.length,
      periodTotalVolume,
      periodMaxWeight,
      periodMax1RM,
      isBodyweightOnly: activeExercise?.equipment === 'bodyweight' && overallMaxWeight === 0,
    };
  }, [workoutSets, partExercises, activeExercise, cutoffDateKey, period]);

  // 유산소 분석 데이터
  const cardioData = useMemo(() => {
    const targetIds = activeCardioExercise
      ? new Set([activeCardioExercise.id])
      : new Set(cardioExercises.map((e) => e.id));
    const cMap = {};
    cardioExercises.forEach((e) => {
      cMap[e.id] = e;
    });

    const filteredLogs = cardioLogs.filter(
      (l) => targetIds.has(l.exerciseId) && isCardioLogRecorded(l)
    );
    const dateMap = {};

    for (const l of filteredLogs) {
      const ex = cMap[l.exerciseId];
      if (!ex) continue;
      if (!dateMap[l.date]) {
        dateMap[l.date] = {
          date: l.date,
          duration: 0,
          distance: 0,
          hasDistance: false,
          calories: 0,
          hasCalories: false,
          hrSum: 0,
          hrCount: 0,
          logs: [],
        };
      }
      const b = dateMap[l.date];
      if (l.durationMinutes !== null && Number(l.durationMinutes) > 0) {
        b.duration += Number(l.durationMinutes);
      }
      if (l.distanceKm !== null && Number(l.distanceKm) > 0) {
        b.distance += Number(l.distanceKm);
        b.hasDistance = true;
      }
      if (l.calories !== null && Number(l.calories) > 0) {
        b.calories += Number(l.calories);
        b.hasCalories = true;
      }
      if (l.avgHr !== null && Number(l.avgHr) > 0) {
        b.hrSum += Number(l.avgHr);
        b.hrCount += 1;
      }
      b.logs.push({ log: l, exercise: ex });
    }

    const allSortedAsc = Object.values(dateMap).sort((a, b) => a.date.localeCompare(b.date));
    const rawPeriodAsc = cutoffDateKey
      ? allSortedAsc.filter((b) => b.date >= cutoffDateKey)
      : allSortedAsc;
    const periodSortedAsc = period === 'week' ? rawPeriodAsc.slice(-7) : rawPeriodAsc;

    let totalDuration = 0;
    let totalDistance = 0;
    let totalCalories = 0;
    let hrSum = 0;
    let hrCount = 0;

    for (const b of periodSortedAsc) {
      totalDuration += b.duration;
      if (b.hasDistance) totalDistance += b.distance;
      if (b.hasCalories) totalCalories += b.calories;
      hrSum += b.hrSum;
      hrCount += b.hrCount;
    }

    const durationSeries = periodSortedAsc
      .filter((b) => b.duration > 0)
      .map((b) => ({ date: b.date, value: b.duration, decimals: 0 }));
    const distanceSeries = periodSortedAsc
      .filter((b) => b.hasDistance)
      .map((b) => ({ date: b.date, value: b.distance, decimals: 1 }));
    const caloriesSeries = periodSortedAsc
      .filter((b) => b.hasCalories)
      .map((b) => ({ date: b.date, value: b.calories, decimals: 0 }));
    const avgHrSeries = periodSortedAsc
      .filter((b) => b.hrCount > 0)
      .map((b) => ({ date: b.date, value: Math.round(b.hrSum / b.hrCount), decimals: 0 }));

    return {
      periodSortedAsc,
      recentHistory: [...allSortedAsc].reverse().slice(0, 3),
      sessions: periodSortedAsc.length,
      totalDuration,
      totalDistance,
      totalCalories,
      avgHr: hrCount > 0 ? Math.round(hrSum / hrCount) : null,
      durationSeries,
      distanceSeries,
      caloriesSeries,
      avgHrSeries,
    };
  }, [cardioLogs, cardioExercises, activeCardioExercise, cutoffDateKey, period]);

  return (
    <div className="min-h-screen flex flex-col pb-28">
      <header className="px-4 pt-5 pb-3">
        <p className="text-[11px] font-medium text-stone-400 tracking-wide">ANALYSIS</p>
        <h1 className="text-xl font-bold text-stone-900 tracking-tight">트레이닝 분석</h1>
      </header>

      <div className="px-4 pb-3">
        <WorkoutModeToggle mode={mode} onChange={onChangeMode} />
      </div>

      {mode === 'strength' ? (
        <>
          <div className="px-3">
            <HorizontalSwipeRow innerClassName="gap-1">
              {bodyParts.map((part) => {
                const isSelected = part === safePart;
                return (
                  <button
                    key={part}
                    type="button"
                    onClick={() => onChangePart(part)}
                    className={`px-4 py-2 text-xs rounded-t-xl border border-b-0 shrink-0 transition-colors ${
                      isSelected
                        ? 'bg-white border-stone-200 text-stone-900 font-bold relative z-10'
                        : 'bg-[#F0EFEA] border-stone-200/70 text-stone-500 font-medium'
                    }`}
                  >
                    {part}
                  </button>
                );
              })}
            </HorizontalSwipeRow>
          </div>

          <div className="mx-3 -mt-px bg-white border border-stone-200 rounded-b-2xl rounded-tr-2xl shadow-sm overflow-hidden">
            <div className="px-3 py-2.5 border-b border-stone-100 bg-[#FAF9F6]/60">
              <HorizontalSwipeRow innerClassName="gap-1.5">
                <button
                  type="button"
                  onClick={() => onChangeExerciseId('ALL')}
                  className={`inline-flex items-center px-3 py-1.5 rounded-lg text-xs shrink-0 border transition-colors bg-white ${
                    safeExerciseId === 'ALL'
                      ? 'font-bold text-stone-900'
                      : 'border-stone-200 text-stone-500 font-medium'
                  }`}
                  style={safeExerciseId === 'ALL' ? { borderColor: partHex } : undefined}
                >
                  <span>전체</span>
                </button>

                {partExercises.map((ex) => {
                  const isSelected = safeExerciseId === ex.id;
                  const eqStyle = getEquipmentStyle(ex.equipment, equipmentColors, isDark);
                  return (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => onChangeExerciseId(ex.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs shrink-0 border transition-colors bg-white ${
                        isSelected
                          ? 'font-bold text-stone-900'
                          : 'border-stone-200 text-stone-600 font-medium'
                      }`}
                      style={isSelected ? { borderColor: partHex } : undefined}
                    >
                      <span>{ex.name}</span>
                      <EquipmentBadge equipment={ex.equipment} colorStyle={eqStyle} compact />
                    </button>
                  );
                })}
              </HorizontalSwipeRow>
            </div>

            <div className="px-4 pt-4 pb-2 flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0 pt-0.5">
                {activeExercise ? (
                  <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                    <h2 className="text-base font-bold text-stone-900 leading-snug">
                      {activeExercise.name}
                    </h2>
                    <EquipmentBadge
                      equipment={activeExercise.equipment}
                      machineBrand={activeExercise.machineBrand}
                      colorStyle={activeEqStyle}
                      compact
                    />
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: partHex }}
                    />
                    <h2 className="text-base font-bold text-stone-900 leading-snug">
                      {safePart} 전체
                    </h2>
                    <span className="text-xs font-medium text-stone-400">
                      {partExercises.length}종목 합산
                    </span>
                  </div>
                )}
              </div>

              <div className="inline-flex items-center p-0.5 rounded-lg bg-[#F0EFEA] border border-stone-200/80 shrink-0">
                {ANALYSIS_PERIOD_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => onChangePeriod(opt.key)}
                    className={`px-2 py-1 rounded-md text-[11px] transition-colors ${
                      period === opt.key
                        ? 'bg-white text-stone-900 font-bold shadow-sm'
                        : 'text-stone-500 font-medium'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="px-4 py-2 grid grid-cols-3 gap-2 tabular-nums">
              {safeExerciseId === 'ALL' ? (
                <>
                  <div className="p-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200/70">
                    <p className="text-[10px] font-medium text-stone-400">세션</p>
                    <p className="text-sm font-bold text-stone-900 mt-0.5">
                      {strengthData.periodSessions}회
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200/70">
                    <p className="text-[10px] font-medium text-stone-400">총 부하량</p>
                    <p className="text-sm font-bold text-stone-900 mt-0.5">
                      {formatNumber(strengthData.periodTotalVolume)}
                      <span className="text-[10px] font-normal text-stone-400 ml-0.5">kg</span>
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200/70">
                    <p className="text-[10px] font-medium text-stone-400">총 세트 수</p>
                    <p className="text-sm font-bold text-stone-900 mt-0.5">
                      {strengthData.periodTotalSets}세트
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="p-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200/70">
                    <p className="text-[10px] font-medium text-stone-400">최고 중량</p>
                    <p className="text-sm font-bold text-stone-900 mt-0.5">
                      {strengthData.isBodyweightOnly
                        ? '맨몸'
                        : strengthData.periodMaxWeight > 0
                        ? `${formatNumber(strengthData.periodMaxWeight, strengthData.periodMaxWeight % 1 ? 1 : 0)}kg`
                        : '-'}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200/70">
                    <p className="text-[10px] font-medium text-stone-400">추정 1RM</p>
                    <p className="text-sm font-bold text-stone-900 mt-0.5">
                      {strengthData.periodMax1RM > 0
                        ? `${formatNumber(strengthData.periodMax1RM, 1)}kg`
                        : '-'}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200/70">
                    <p className="text-[10px] font-medium text-stone-400">세트 수</p>
                    <p className="text-sm font-bold text-stone-900 mt-0.5">
                      {strengthData.periodTotalSets}세트
                    </p>
                  </div>
                </>
              )}
            </div>

            <div className="px-4 py-3 space-y-4">
              {safeExerciseId === 'ALL' ? (
                <>
                  <div className="p-3.5 rounded-2xl border border-stone-200/80 bg-white">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-xs font-bold text-stone-800">총 부하량 (kg)</h3>
                      <span className="text-[10px] font-medium text-stone-400">{periodLabel}</span>
                    </div>
                    <MiniBarChart
                      data={strengthData.periodSortedAsc.map((d) => ({
                        date: d.date,
                        value: d.volume,
                        decimals: 0,
                      }))}
                      color={partHex}
                      unit="kg"
                      emptyText={`${periodLabel} 운동 기록이 없습니다.`}
                      isDark={isDark}
                    />
                  </div>
                  <div className="p-3.5 rounded-2xl border border-stone-200/80 bg-white">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-xs font-bold text-stone-800">세트 수</h3>
                      <span className="text-[10px] font-medium text-stone-400">{periodLabel}</span>
                    </div>
                    <MiniBarChart
                      data={strengthData.periodSortedAsc.map((d) => ({
                        date: d.date,
                        value: d.setCount,
                        decimals: 0,
                      }))}
                      color={partHex}
                      unit="세트"
                      emptyText={`${periodLabel} 운동 기록이 없습니다.`}
                      isDark={isDark}
                    />
                  </div>
                </>
              ) : strengthData.isBodyweightOnly ? (
                <>
                  <div className="px-3 py-2 rounded-xl bg-amber-50/70 border border-amber-200/70 text-[11px] text-amber-800">
                    맨몸(추가 중량 0kg) 기록은 최대 횟수와 총 세트 수 추이로 확인합니다.
                  </div>
                  <div className="p-3.5 rounded-2xl border border-stone-200/80 bg-white">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-xs font-bold text-stone-800">일별 최대 횟수</h3>
                      <span className="text-[10px] font-medium text-stone-400">{periodLabel}</span>
                    </div>
                    <MiniLineChart
                      data={strengthData.periodSortedAsc.map((d) => ({
                        date: d.date,
                        value: d.maxReps,
                        decimals: 0,
                      }))}
                      color={partHex}
                      unit="회"
                      emptyText={`${periodLabel} 기록이 없습니다.`}
                      isDark={isDark}
                    />
                  </div>
                  <div className="p-3.5 rounded-2xl border border-stone-200/80 bg-white">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-xs font-bold text-stone-800">세트 수</h3>
                      <span className="text-[10px] font-medium text-stone-400">{periodLabel}</span>
                    </div>
                    <MiniBarChart
                      data={strengthData.periodSortedAsc.map((d) => ({
                        date: d.date,
                        value: d.setCount,
                        decimals: 0,
                      }))}
                      color={partHex}
                      unit="세트"
                      emptyText={`${periodLabel} 기록이 없습니다.`}
                      isDark={isDark}
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="p-3.5 rounded-2xl border border-stone-200/80 bg-white">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-xs font-bold text-stone-800">총 부하량 (kg)</h3>
                      <span className="text-[10px] font-medium text-stone-400">{periodLabel}</span>
                    </div>
                    <MiniBarChart
                      data={strengthData.periodSortedAsc.map((d) => ({
                        date: d.date,
                        value: d.volume,
                        decimals: 0,
                      }))}
                      color={partHex}
                      unit="kg"
                      emptyText={`${periodLabel} 기록이 없습니다.`}
                      isDark={isDark}
                    />
                  </div>
                  <div className="p-3.5 rounded-2xl border border-stone-200/80 bg-white">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-xs font-bold text-stone-800">세트 수</h3>
                      <span className="text-[10px] font-medium text-stone-400">{periodLabel}</span>
                    </div>
                    <MiniBarChart
                      data={strengthData.periodSortedAsc.map((d) => ({
                        date: d.date,
                        value: d.setCount,
                        decimals: 0,
                      }))}
                      color={partHex}
                      unit="세트"
                      emptyText={`${periodLabel} 기록이 없습니다.`}
                      isDark={isDark}
                    />
                  </div>
                  <div className="p-3.5 rounded-2xl border border-stone-200/80 bg-white">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-xs font-bold text-stone-800">추정 1RM 추이 (kg)</h3>
                      <span className="text-[10px] font-medium text-stone-400">{periodLabel}</span>
                    </div>
                    <MiniLineChart
                      data={strengthData.periodSortedAsc
                        .filter((d) => d.max1RM !== null)
                        .map((d) => ({
                          date: d.date,
                          value: d.max1RM,
                          decimals: 1,
                        }))}
                      color={partHex}
                      unit="kg"
                      emptyText={`${periodLabel} 추정 1RM 기록이 없습니다.`}
                      isDark={isDark}
                    />
                  </div>
                </>
              )}
            </div>

            <section className="border-t border-stone-100 px-4 py-4 space-y-3 bg-[#FAF9F6]/40">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-stone-800">일자별 상세 히스토리</h3>
                <span className="text-[11px] text-stone-400">최근 3개</span>
              </div>

              {strengthData.recentHistory.length === 0 ? (
                <p className="text-xs text-stone-400 text-center py-6">기록된 세션이 없습니다.</p>
              ) : (
                <div className="space-y-3">
                  {strengthData.recentHistory.map((bucket) => {
                    const groups = Object.values(bucket.exerciseGroups);

                    if (activeExercise && groups.length === 1) {
                      const g = groups[0];
                      const memoSets = g.sets.filter((s) => s.memo && s.memo.trim());
                      return (
                        <button
                          key={bucket.date}
                          type="button"
                          onClick={() => onOpenHistoryRecord(bucket.date, activeExercise.id)}
                          className="w-full text-left bg-white rounded-xl border border-stone-200/90 p-3 space-y-2 active:bg-stone-50"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-stone-900 tabular-nums">
                              {formatKoreanDate(bucket.date)}
                            </span>
                            <div className="flex items-center gap-1.5 text-[11px] text-stone-500 tabular-nums">
                              <span>{g.sets.length}세트</span>
                              <span className="text-stone-300">·</span>
                              <span>{formatNumber(g.volume)}kg</span>
                              {bucket.max1RM !== null && (
                                <>
                                  <span className="text-stone-300">·</span>
                                  <span className="font-semibold text-stone-700">
                                    RM {formatNumber(bucket.max1RM, 1)}
                                  </span>
                                </>
                              )}
                              <ChevronRight className="w-3.5 h-3.5 text-stone-300 ml-0.5" />
                            </div>
                          </div>

                          {memoSets.length > 0 && (
                            <div className="space-y-1.5 pt-1 border-t border-stone-100">
                              {memoSets.map((s) => (
                                <div
                                  key={s.id}
                                  className="px-2.5 py-1.5 rounded-lg bg-amber-50/70 border border-amber-200/60 text-xs text-stone-700 leading-relaxed"
                                >
                                  <span className="font-semibold text-amber-800 mr-1.5 tabular-nums">
                                    {s.setOrder}세트 · {formatWeightDisplay(s.weight, activeExercise.equipment)}×{s.reps}
                                  </span>
                                  <span>{s.memo}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </button>
                      );
                    }

                    return (
                      <div
                        key={bucket.date}
                        className="bg-white rounded-xl border border-stone-200/90 overflow-hidden"
                      >
                        <div className="px-3 py-2 bg-[#FAF9F6] border-b border-stone-100 flex items-center justify-between text-xs tabular-nums">
                          <span className="font-bold text-stone-900">
                            {formatKoreanDate(bucket.date)}
                          </span>
                          <span className="text-[11px] text-stone-500">
                            {bucket.setCount}세트 · {formatNumber(bucket.volume)}kg
                          </span>
                        </div>

                        <div className="divide-y divide-stone-100">
                          {groups.map((g) => {
                            const memoSets = g.sets.filter((s) => s.memo && s.memo.trim());
                            const eqStyle = getEquipmentStyle(g.exercise.equipment, equipmentColors, isDark);
                            return (
                              <button
                                key={g.exercise.id}
                                type="button"
                                onClick={() => onOpenHistoryRecord(bucket.date, g.exercise.id)}
                                className="w-full text-left px-3 py-2.5 active:bg-stone-50 space-y-1.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                                    <span className="text-xs font-bold text-stone-900 truncate">
                                      {g.exercise.name}
                                    </span>
                                    <EquipmentBadge
                                      equipment={g.exercise.equipment}
                                      machineBrand={g.exercise.machineBrand}
                                      colorStyle={eqStyle}
                                      compact
                                    />
                                  </div>
                                  <div className="flex items-center gap-1 text-[11px] text-stone-500 tabular-nums shrink-0">
                                    <span>{g.sets.length}세트</span>
                                    <ChevronRight className="w-3.5 h-3.5 text-stone-300" />
                                  </div>
                                </div>
                                {memoSets.length > 0 && (
                                  <div className="space-y-1">
                                    {memoSets.map((s) => (
                                      <div
                                        key={s.id}
                                        className="px-2.5 py-1.5 rounded-lg bg-amber-50/70 border border-amber-200/60 text-xs text-stone-700 leading-relaxed"
                                      >
                                        <span className="font-semibold text-amber-800 mr-1.5 tabular-nums">
                                          {s.setOrder}세트 · {formatWeightDisplay(s.weight, g.exercise.equipment)}×{s.reps}
                                        </span>
                                        <span>{s.memo}</span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                onClick={onOpenMonthlyMemos}
                className="w-full py-2.5 px-3 rounded-xl bg-white border border-stone-200 text-xs font-bold text-stone-700 flex items-center justify-center gap-1.5 active:bg-stone-100"
              >
                <span>더보기</span>
                <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
              </button>
            </section>
          </div>
        </>
      ) : (
        <div className="mx-3 bg-white border border-stone-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-3 py-2.5 border-b border-stone-100 bg-[#FAF9F6]/60">
            <HorizontalSwipeRow innerClassName="gap-1.5">
              <button
                type="button"
                onClick={() => onChangeCardioId('ALL')}
                className={`inline-flex items-center px-3 py-1.5 rounded-lg text-xs shrink-0 border transition-colors bg-white ${
                  safeCardioId === 'ALL'
                    ? 'font-bold text-stone-900'
                    : 'border-stone-200 text-stone-500 font-medium'
                }`}
                style={safeCardioId === 'ALL' ? { borderColor: cardioStyle.dotHex } : undefined}
              >
                <span>전체</span>
              </button>

              {cardioExercises.map((ex) => {
                const isSelected = safeCardioId === ex.id;
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => onChangeCardioId(ex.id)}
                    className={`inline-flex items-center px-3 py-1.5 rounded-lg text-xs shrink-0 border transition-colors bg-white ${
                      isSelected
                        ? 'font-bold text-stone-900'
                        : 'border-stone-200 text-stone-600 font-medium'
                    }`}
                    style={isSelected ? { borderColor: cardioStyle.dotHex } : undefined}
                  >
                    <span>{ex.name}</span>
                  </button>
                );
              })}
            </HorizontalSwipeRow>
          </div>

          <div className="px-4 pt-4 pb-2 flex items-start justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0 pt-0.5">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: cardioStyle.dotHex }}
              />
              <h2 className="text-base font-bold text-stone-900 truncate">
                {activeCardioExercise ? activeCardioExercise.name : '유산소 전체'}
              </h2>
            </div>

            <div className="inline-flex items-center p-0.5 rounded-lg bg-[#F0EFEA] border border-stone-200/80 shrink-0">
              {ANALYSIS_PERIOD_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => onChangePeriod(opt.key)}
                  className={`px-2 py-1 rounded-md text-[11px] transition-colors ${
                    period === opt.key
                      ? 'bg-white text-stone-900 font-bold shadow-sm'
                      : 'text-stone-500 font-medium'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="px-4 py-2 grid grid-cols-3 gap-2 tabular-nums">
            {safeCardioId === 'ALL' ? (
              <>
                <div className="p-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200/70">
                  <p className="text-[10px] font-medium text-stone-400">세션</p>
                  <p className="text-sm font-bold text-stone-900 mt-0.5">{cardioData.sessions}회</p>
                </div>
                <div className="p-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200/70">
                  <p className="text-[10px] font-medium text-stone-400">총 시간</p>
                  <p className="text-sm font-bold text-stone-900 mt-0.5">
                    {cardioData.totalDuration > 0 ? formatDuration(cardioData.totalDuration) : '-'}
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200/70">
                  <p className="text-[10px] font-medium text-stone-400">총 칼로리</p>
                  <p className="text-sm font-bold text-stone-900 mt-0.5">
                    {cardioData.totalCalories > 0
                      ? `${formatNumber(Math.round(cardioData.totalCalories))}`
                      : '-'}
                    {cardioData.totalCalories > 0 && (
                      <span className="text-[10px] font-normal text-stone-400 ml-0.5">kcal</span>
                    )}
                  </p>
                </div>
              </>
            ) : (
              <>
                <div className="p-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200/70">
                  <p className="text-[10px] font-medium text-stone-400">총 시간</p>
                  <p className="text-sm font-bold text-stone-900 mt-0.5">
                    {cardioData.totalDuration > 0 ? formatDuration(cardioData.totalDuration) : '-'}
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200/70">
                  <p className="text-[10px] font-medium text-stone-400">
                    {cardioData.distanceSeries.length > 0 ? '총 거리' : '평균 심박수'}
                  </p>
                  <p className="text-sm font-bold text-stone-900 mt-0.5">
                    {cardioData.distanceSeries.length > 0
                      ? `${formatNumber(cardioData.totalDistance, 1)}km`
                      : cardioData.avgHr !== null
                      ? `${cardioData.avgHr}bpm`
                      : '-'}
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200/70">
                  <p className="text-[10px] font-medium text-stone-400">총 칼로리</p>
                  <p className="text-sm font-bold text-stone-900 mt-0.5">
                    {cardioData.totalCalories > 0
                      ? `${formatNumber(Math.round(cardioData.totalCalories))}`
                      : '-'}
                    {cardioData.totalCalories > 0 && (
                      <span className="text-[10px] font-normal text-stone-400 ml-0.5">kcal</span>
                    )}
                  </p>
                </div>
              </>
            )}
          </div>

          <div className="px-4 py-3 space-y-4">
            {cardioData.durationSeries.length > 0 && (
              <div className="p-3.5 rounded-2xl border border-stone-200/80 bg-white">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-bold text-stone-800">시간 (분)</h3>
                  <span className="text-[10px] font-medium text-stone-400">{periodLabel}</span>
                </div>
                <MiniBarChart
                  data={cardioData.durationSeries}
                  color={cardioStyle.dotHex}
                  unit="분"
                  isDark={isDark}
                />
              </div>
            )}

            {cardioData.caloriesSeries.length > 0 && (
              <div className="p-3.5 rounded-2xl border border-stone-200/80 bg-white">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-bold text-stone-800">칼로리 (kcal)</h3>
                  <span className="text-[10px] font-medium text-stone-400">{periodLabel}</span>
                </div>
                <MiniBarChart
                  data={cardioData.caloriesSeries}
                  color={cardioStyle.dotHex}
                  unit="kcal"
                  isDark={isDark}
                />
              </div>
            )}

            {cardioData.distanceSeries.length > 0 && (
              <div className="p-3.5 rounded-2xl border border-stone-200/80 bg-white">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-bold text-stone-800">거리 (km)</h3>
                  <span className="text-[10px] font-medium text-stone-400">{periodLabel}</span>
                </div>
                <MiniBarChart
                  data={cardioData.distanceSeries}
                  color={cardioStyle.dotHex}
                  unit="km"
                  isDark={isDark}
                />
              </div>
            )}

            {activeCardioExercise && cardioData.avgHrSeries.length > 0 && (
              <div className="p-3.5 rounded-2xl border border-stone-200/80 bg-white">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-bold text-stone-800">평균 심박수 (bpm)</h3>
                  <span className="text-[10px] font-medium text-stone-400">{periodLabel}</span>
                </div>
                <MiniLineChart
                  data={cardioData.avgHrSeries}
                  color={cardioStyle.dotHex}
                  unit="bpm"
                  isDark={isDark}
                />
              </div>
            )}

            {cardioData.durationSeries.length === 0 &&
              cardioData.caloriesSeries.length === 0 &&
              cardioData.distanceSeries.length === 0 &&
              (!activeCardioExercise || cardioData.avgHrSeries.length === 0) && (
                <div className="py-10 text-center text-xs text-stone-400">
                  {periodLabel} 유산소 기록이 없습니다.
                </div>
              )}
          </div>

          <section className="border-t border-stone-100 px-4 py-4 space-y-3 bg-[#FAF9F6]/40">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-stone-800">일자별 상세 히스토리</h3>
              <span className="text-[11px] text-stone-400">최근 3개</span>
            </div>

            {cardioData.recentHistory.length === 0 ? (
              <p className="text-xs text-stone-400 text-center py-6">기록된 세션이 없습니다.</p>
            ) : (
              <div className="space-y-2.5">
                {cardioData.recentHistory.map((bucket) => (
                  <div
                    key={bucket.date}
                    className="bg-white rounded-xl border border-stone-200/90 overflow-hidden"
                  >
                    <div className="px-3 py-2 bg-[#FAF9F6] border-b border-stone-100 flex items-center justify-between text-xs tabular-nums">
                      <span className="font-bold text-stone-900">
                        {formatKoreanDate(bucket.date)}
                      </span>
                      <span className="text-[11px] text-stone-500">
                        {bucket.logs.length}건
                      </span>
                    </div>
                    <div className="divide-y divide-stone-100">
                      {bucket.logs.map(({ log, exercise }) => {
                        const metrics = formatCardioMetricsList(log);
                        return (
                          <button
                            key={log.id}
                            type="button"
                            onClick={() => onOpenCardioHistoryRecord(bucket.date, exercise.id, log.id)}
                            className="w-full text-left px-3 py-2.5 active:bg-stone-50 space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-stone-900 truncate">
                                {exercise.name}
                              </span>
                              <div className="flex items-center gap-1 text-[11px] text-stone-500 tabular-nums shrink-0">
                                <span>{metrics.join(' · ') || '-'}</span>
                                <ChevronRight className="w-3.5 h-3.5 text-stone-300" />
                              </div>
                            </div>
                            {log.memo && log.memo.trim() && (
                              <div className="px-2.5 py-1.5 rounded-lg bg-amber-50/70 border border-amber-200/60 text-xs text-stone-700 leading-relaxed">
                                {log.memo}
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={onOpenMonthlyMemos}
              className="w-full py-2.5 px-3 rounded-xl bg-white border border-stone-200 text-xs font-bold text-stone-700 flex items-center justify-center gap-1.5 active:bg-stone-100"
            >
              <span>더보기</span>
              <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
            </button>
          </section>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 9. 월별 메모기록 페이지 (MonthlyMemoView - 연·월 이동 팝업 색인 포함)
// ============================================================================

function MonthlyMemoView({
  mode,
  onChangeMode,
  bodyParts,
  bodyPartColors,
  equipmentColors,
  cardioColor,
  isDark = false,
  exercises,
  cardioExercises,
  workoutSets,
  cardioLogs,
  selectedPart,
  selectedExerciseId,
  selectedCardioId,
  currentMonth,
  onChangeMonth,
  onChangePart,
  onChangeExerciseId,
  onChangeCardioId,
  onBack,
  onOpenMemoRecord,
  onOpenCardioMemoRecord,
}) {
  const safePart = bodyParts.includes(selectedPart) ? selectedPart : bodyParts[0] || '';
  const partHex = getBodyPartHexColor(safePart, bodyPartColors);
  const cardioStyle = getCardioStyle(cardioColor, isDark);

  const partExercises = useMemo(
    () => exercises.filter((ex) => ex.bodyPart === safePart),
    [exercises, safePart]
  );

  const safeExerciseId =
    selectedExerciseId === 'ALL' || partExercises.some((e) => e.id === selectedExerciseId)
      ? selectedExerciseId
      : 'ALL';
  const activeExercise =
    safeExerciseId === 'ALL' ? null : partExercises.find((e) => e.id === safeExerciseId) || null;

  const safeCardioId =
    selectedCardioId === 'ALL' || cardioExercises.some((e) => e.id === selectedCardioId)
      ? selectedCardioId
      : 'ALL';
  const activeCardioExercise =
    safeCardioId === 'ALL' ? null : cardioExercises.find((e) => e.id === safeCardioId) || null;

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;

  // 연도·월 점프 캘린더 팝업 상태
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const [pickerYear, setPickerYear] = useState(year);

  const { monthBuckets, totalMemoCount, latestMemoMonthKey, memoCountByMonth } = useMemo(() => {
    const counts = {};
    let latestMonth = null;

    if (mode === 'strength') {
      const targetIds = activeExercise
        ? new Set([activeExercise.id])
        : new Set(partExercises.map((e) => e.id));
      const exMap = {};
      partExercises.forEach((ex) => {
        exMap[ex.id] = ex;
      });

      const memoSets = workoutSets.filter(
        (s) => targetIds.has(s.exerciseId) && Boolean(s.memo && s.memo.trim())
      );

      for (const s of memoSets) {
        const mk = s.date.slice(0, 7);
        counts[mk] = (counts[mk] || 0) + 1;
        if (!latestMonth || mk > latestMonth) latestMonth = mk;
      }

      const monthSets = memoSets.filter((s) => s.date.startsWith(monthPrefix));
      const dateMap = {};
      for (const s of monthSets) {
        const ex = exMap[s.exerciseId];
        if (!ex) continue;
        if (!dateMap[s.date]) dateMap[s.date] = { date: s.date, exerciseGroups: {} };
        if (!dateMap[s.date].exerciseGroups[ex.id]) {
          dateMap[s.date].exerciseGroups[ex.id] = { exercise: ex, memoSets: [] };
        }
        dateMap[s.date].exerciseGroups[ex.id].memoSets.push(s);
      }

      const sortedDesc = Object.values(dateMap).sort((a, b) => b.date.localeCompare(a.date));
      sortedDesc.forEach((b) =>
        Object.values(b.exerciseGroups).forEach((g) =>
          g.memoSets.sort((a, c) => a.setOrder - c.setOrder)
        )
      );

      return {
        monthBuckets: sortedDesc,
        totalMemoCount: monthSets.length,
        latestMemoMonthKey: latestMonth,
        memoCountByMonth: counts,
      };
    }

    // 유산소 메모 집계
    const targetIds = activeCardioExercise
      ? new Set([activeCardioExercise.id])
      : new Set(cardioExercises.map((e) => e.id));
    const cMap = {};
    cardioExercises.forEach((e) => {
      cMap[e.id] = e;
    });

    const memoLogs = cardioLogs.filter(
      (l) => targetIds.has(l.exerciseId) && Boolean(l.memo && l.memo.trim())
    );
    for (const l of memoLogs) {
      const mk = l.date.slice(0, 7);
      counts[mk] = (counts[mk] || 0) + 1;
      if (!latestMonth || mk > latestMonth) latestMonth = mk;
    }

    const monthLogs = memoLogs.filter((l) => l.date.startsWith(monthPrefix));
    const dateMap = {};
    for (const l of monthLogs) {
      const ex = cMap[l.exerciseId];
      if (!ex) continue;
      if (!dateMap[l.date]) dateMap[l.date] = { date: l.date, cardioItems: [] };
      dateMap[l.date].cardioItems.push({ log: l, exercise: ex });
    }

    return {
      monthBuckets: Object.values(dateMap).sort((a, b) => b.date.localeCompare(a.date)),
      totalMemoCount: monthLogs.length,
      latestMemoMonthKey: latestMonth,
      memoCountByMonth: counts,
    };
  }, [
    mode,
    workoutSets,
    cardioLogs,
    partExercises,
    cardioExercises,
    activeExercise,
    activeCardioExercise,
    monthPrefix,
  ]);

  const handleJumpToLatest = () => {
    if (!latestMemoMonthKey) return;
    const [y, m] = latestMemoMonthKey.split('-').map(Number);
    onChangeMonth(new Date(y, m - 1, 1));
  };

  const openMonthPicker = () => {
    setPickerYear(year);
    setShowMonthPicker(true);
  };

  return (
    <div className="min-h-screen flex flex-col pb-28">
      <header className="sticky top-0 z-20 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200/80 px-4 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="분석으로 돌아가기"
            className="p-2 -ml-2 rounded-xl text-stone-600 active:bg-stone-200/60 shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-base font-bold text-stone-900 truncate">월별 메모기록</h1>
        </div>
        <span className="text-xs font-semibold text-stone-500 tabular-nums shrink-0">
          메모 {totalMemoCount}건
        </span>
      </header>

      <div className="px-4 pt-4 pb-3">
        <WorkoutModeToggle mode={mode} onChange={onChangeMode} />
      </div>

      {mode === 'strength' && (
        <div className="px-3">
          <HorizontalSwipeRow innerClassName="gap-1">
            {bodyParts.map((part) => {
              const isSelected = part === safePart;
              return (
                <button
                  key={part}
                  type="button"
                  onClick={() => onChangePart(part)}
                  className={`px-4 py-2 text-xs rounded-t-xl border border-b-0 shrink-0 transition-colors ${
                    isSelected
                      ? 'bg-white border-stone-200 text-stone-900 font-bold relative z-10'
                      : 'bg-[#F0EFEA] border-stone-200/70 text-stone-500 font-medium'
                  }`}
                >
                  {part}
                </button>
              );
            })}
          </HorizontalSwipeRow>
        </div>
      )}

      <div
        className={`mx-3 bg-white border border-stone-200 shadow-sm overflow-hidden ${
          mode === 'strength' ? '-mt-px rounded-b-2xl rounded-tr-2xl' : 'rounded-2xl'
        }`}
      >
        <div className="px-3 py-2.5 border-b border-stone-100 bg-[#FAF9F6]/60">
          {mode === 'strength' ? (
            <HorizontalSwipeRow innerClassName="gap-1.5">
              <button
                type="button"
                onClick={() => onChangeExerciseId('ALL')}
                className={`inline-flex items-center px-3 py-1.5 rounded-lg text-xs shrink-0 border transition-colors bg-white ${
                  safeExerciseId === 'ALL'
                    ? 'font-bold text-stone-900'
                    : 'border-stone-200 text-stone-500 font-medium'
                }`}
                style={safeExerciseId === 'ALL' ? { borderColor: partHex } : undefined}
              >
                <span>전체</span>
              </button>

              {partExercises.map((ex) => {
                const isSelected = safeExerciseId === ex.id;
                const eqStyle = getEquipmentStyle(ex.equipment, equipmentColors, isDark);
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => onChangeExerciseId(ex.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs shrink-0 border transition-colors bg-white ${
                      isSelected
                        ? 'font-bold text-stone-900'
                        : 'border-stone-200 text-stone-600 font-medium'
                    }`}
                    style={isSelected ? { borderColor: partHex } : undefined}
                  >
                    <span>{ex.name}</span>
                    <EquipmentBadge equipment={ex.equipment} colorStyle={eqStyle} compact />
                  </button>
                );
              })}
            </HorizontalSwipeRow>
          ) : (
            <HorizontalSwipeRow innerClassName="gap-1.5">
              <button
                type="button"
                onClick={() => onChangeCardioId('ALL')}
                className={`inline-flex items-center px-3 py-1.5 rounded-lg text-xs shrink-0 border transition-colors bg-white ${
                  safeCardioId === 'ALL'
                    ? 'font-bold text-stone-900'
                    : 'border-stone-200 text-stone-500 font-medium'
                }`}
                style={safeCardioId === 'ALL' ? { borderColor: cardioStyle.dotHex } : undefined}
              >
                <span>전체</span>
              </button>

              {cardioExercises.map((ex) => {
                const isSelected = safeCardioId === ex.id;
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => onChangeCardioId(ex.id)}
                    className={`inline-flex items-center px-3 py-1.5 rounded-lg text-xs shrink-0 border transition-colors bg-white ${
                      isSelected
                        ? 'font-bold text-stone-900'
                        : 'border-stone-200 text-stone-600 font-medium'
                    }`}
                    style={isSelected ? { borderColor: cardioStyle.dotHex } : undefined}
                  >
                    <span>{ex.name}</span>
                  </button>
                );
              })}
            </HorizontalSwipeRow>
          )}
        </div>

        {/* 월 이동 바 + 연·월 선택 캘린더 팝업 아이콘 */}
        <div className="px-3 py-3 border-b border-stone-100 flex items-center justify-between">
          <button
            type="button"
            onClick={() => onChangeMonth(new Date(year, month - 1, 1))}
            aria-label="이전 달"
            className="p-2 rounded-xl text-stone-500 active:bg-stone-100 active:text-stone-900"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={openMonthPicker}
            aria-label="연도 및 월 선택"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl active:bg-stone-100 transition-colors"
          >
            <span className="text-sm font-bold text-stone-900 tabular-nums">
              {year}년 {month + 1}월
            </span>
            <Calendar className="w-4 h-4 text-stone-400" />
          </button>

          <button
            type="button"
            onClick={() => onChangeMonth(new Date(year, month + 1, 1))}
            aria-label="다음 달"
            className="p-2 rounded-xl text-stone-500 active:bg-stone-100 active:text-stone-900"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-3 bg-[#FAF9F6]/40">
          {monthBuckets.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-xs text-stone-400">
                {year}년 {month + 1}월에 작성된 메모 기록이 없습니다.
              </p>
              {latestMemoMonthKey && latestMemoMonthKey !== monthPrefix && (
                <button
                  type="button"
                  onClick={handleJumpToLatest}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-stone-200 text-xs font-semibold text-stone-700 active:bg-stone-100"
                >
                  최근 메모 있는 달({latestMemoMonthKey.replace('-', '년 ')}월)로 이동
                </button>
              )}
            </div>
          ) : mode === 'strength' ? (
            monthBuckets.map((bucket) => {
              const groups = Object.values(bucket.exerciseGroups);

              if (activeExercise && groups.length === 1) {
                const g = groups[0];
                return (
                  <button
                    key={bucket.date}
                    type="button"
                    onClick={() => onOpenMemoRecord(bucket.date, activeExercise.id)}
                    className="w-full text-left bg-white rounded-xl border border-stone-200/90 p-3 space-y-2 active:bg-stone-50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-stone-900 tabular-nums">
                        {formatKoreanDate(bucket.date)}
                      </span>
                      <div className="flex items-center gap-1 text-[11px] text-stone-400 tabular-nums">
                        <span>메모 {g.memoSets.length}건</span>
                        <ChevronRight className="w-3.5 h-3.5 text-stone-300" />
                      </div>
                    </div>
                    <div className="space-y-1.5 pt-1 border-t border-stone-100">
                      {g.memoSets.map((s) => (
                        <div
                          key={s.id}
                          className="px-2.5 py-1.5 rounded-lg bg-amber-50/70 border border-amber-200/60 text-xs text-stone-700 leading-relaxed"
                        >
                          <span className="font-semibold text-amber-800 mr-1.5 tabular-nums">
                            {s.setOrder}세트 · {formatWeightDisplay(s.weight, activeExercise.equipment)}×{s.reps}
                          </span>
                          <span>{s.memo}</span>
                        </div>
                      ))}
                    </div>
                  </button>
                );
              }

              return (
                <div
                  key={bucket.date}
                  className="bg-white rounded-xl border border-stone-200/90 overflow-hidden"
                >
                  <div className="px-3 py-2 bg-[#FAF9F6] border-b border-stone-100 flex items-center justify-between text-xs tabular-nums">
                    <span className="font-bold text-stone-900">
                      {formatKoreanDate(bucket.date)}
                    </span>
                    <span className="text-[11px] text-stone-400">
                      메모 {groups.reduce((sum, g) => sum + g.memoSets.length, 0)}건
                    </span>
                  </div>
                  <div className="divide-y divide-stone-100">
                    {groups.map((g) => {
                      const eqStyle = getEquipmentStyle(g.exercise.equipment, equipmentColors, isDark);
                      return (
                        <button
                          key={g.exercise.id}
                          type="button"
                          onClick={() => onOpenMemoRecord(bucket.date, g.exercise.id)}
                          className="w-full text-left px-3 py-2.5 active:bg-stone-50 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                              <span className="text-xs font-bold text-stone-900 truncate">
                                {g.exercise.name}
                              </span>
                              <EquipmentBadge
                                equipment={g.exercise.equipment}
                                machineBrand={g.exercise.machineBrand}
                                colorStyle={eqStyle}
                                compact
                              />
                            </div>
                            <ChevronRight className="w-3.5 h-3.5 text-stone-300 shrink-0" />
                          </div>
                          <div className="space-y-1">
                            {g.memoSets.map((s) => (
                              <div
                                key={s.id}
                                className="px-2.5 py-1.5 rounded-lg bg-amber-50/70 border border-amber-200/60 text-xs text-stone-700 leading-relaxed"
                              >
                                <span className="font-semibold text-amber-800 mr-1.5 tabular-nums">
                                  {s.setOrder}세트 · {formatWeightDisplay(s.weight, g.exercise.equipment)}×{s.reps}
                                </span>
                                <span>{s.memo}</span>
                              </div>
                            ))}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })
          ) : (
            monthBuckets.map((bucket) => (
              <div
                key={bucket.date}
                className="bg-white rounded-xl border border-stone-200/90 overflow-hidden"
              >
                <div className="px-3 py-2 bg-[#FAF9F6] border-b border-stone-100 flex items-center justify-between text-xs tabular-nums">
                  <span className="font-bold text-stone-900">{formatKoreanDate(bucket.date)}</span>
                  <span className="text-[11px] text-stone-400">
                    메모 {bucket.cardioItems.length}건
                  </span>
                </div>
                <div className="divide-y divide-stone-100">
                  {bucket.cardioItems.map(({ log, exercise }) => {
                    const metrics = formatCardioMetricsList(log);
                    return (
                      <button
                        key={log.id}
                        type="button"
                        onClick={() => onOpenCardioMemoRecord(bucket.date, exercise.id, log.id)}
                        className="w-full text-left px-3 py-2.5 active:bg-stone-50 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-stone-900 truncate">
                            {exercise.name}
                          </span>
                          <div className="flex items-center gap-1 text-[11px] text-stone-400 tabular-nums shrink-0">
                            <span>{metrics.join(' · ')}</span>
                            <ChevronRight className="w-3.5 h-3.5 text-stone-300" />
                          </div>
                        </div>
                        <div className="px-2.5 py-1.5 rounded-lg bg-amber-50/70 border border-amber-200/60 text-xs text-stone-700 leading-relaxed">
                          {log.memo}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* 연도·월 이동 캘린더 팝업 (월별 메모 건수 색인 표시) */}
      {showMonthPicker && (
        <div
          className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setShowMonthPicker(false)}
        >
          <div
            className="w-full max-w-xs bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-stone-100 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setPickerYear((y) => y - 1)}
                aria-label="이전 연도"
                className="p-1.5 rounded-lg text-stone-500 active:bg-stone-100"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-sm font-bold text-stone-900 tabular-nums">{pickerYear}년</span>
              <button
                type="button"
                onClick={() => setPickerYear((y) => y + 1)}
                aria-label="다음 연도"
                className="p-1.5 rounded-lg text-stone-500 active:bg-stone-100"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 grid grid-cols-3 gap-2">
              {Array.from({ length: 12 }, (_, idx) => {
                const mNum = idx + 1;
                const mk = `${pickerYear}-${String(mNum).padStart(2, '0')}`;
                const cnt = memoCountByMonth[mk] || 0;
                const isCurrent = pickerYear === year && idx === month;
                return (
                  <button
                    key={mk}
                    type="button"
                    onClick={() => {
                      onChangeMonth(new Date(pickerYear, idx, 1));
                      setShowMonthPicker(false);
                    }}
                    className={`py-2.5 px-2 rounded-xl border flex flex-col items-center justify-center gap-0.5 tabular-nums transition-colors ${
                      isCurrent
                        ? 'bg-stone-900 text-white border-stone-900 font-bold'
                        : cnt > 0
                        ? 'bg-[#FAF9F6] border-stone-300 text-stone-900 font-bold active:bg-stone-100'
                        : 'bg-white border-stone-100 text-stone-400 font-medium active:bg-stone-50'
                    }`}
                  >
                    <span className="text-xs">{mNum}월</span>
                    <span
                      className={`text-[10px] ${
                        isCurrent
                          ? 'text-amber-300'
                          : cnt > 0
                          ? 'text-amber-700'
                          : 'text-transparent'
                      }`}
                    >
                      {cnt > 0 ? `${cnt}건` : '0'}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="px-4 pb-4">
              <button
                type="button"
                onClick={() => setShowMonthPicker(false)}
                className="w-full py-2.5 rounded-xl border border-stone-200 text-xs font-semibold text-stone-600 active:bg-stone-50"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 10. 설정 탭 (부위 및 종목 [근력/유산소] / 디스플레이 / 캘린더)
// ============================================================================

function BodyPartFormModal({
  mode,
  initialName = '',
  initialColor,
  existingParts,
  onClose,
  onSubmit,
}) {
  const [name, setName] = useState(initialName);
  const [selectedHex, setSelectedHex] = useState(initialColor || PRESET_PART_COLORS[0].hex);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setErrorMsg('부위 이름을 입력해 주세요.');
      return;
    }
    if (mode === 'add' && existingParts.includes(trimmed)) {
      setErrorMsg('이미 등록된 부위입니다.');
      return;
    }
    if (mode === 'edit' && trimmed !== initialName && existingParts.includes(trimmed)) {
      setErrorMsg('이미 등록된 부위 이름입니다.');
      return;
    }
    onSubmit({ name: trimmed, color: selectedHex });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xs bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3.5 border-b border-stone-100 flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-stone-900">
            {mode === 'add' ? '부위 추가' : '부위 이름 편집'}
          </h3>
          <button type="button" onClick={onClose} aria-label="닫기" className="p-1.5 text-stone-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div>
            <label htmlFor="settings-part-name" className="block text-xs font-bold text-stone-700 mb-1.5">
              부위 이름
            </label>
            <input
              id="settings-part-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setErrorMsg('');
              }}
              placeholder="ex) 복근"
              autoFocus
              className="w-full px-3 py-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200 text-base text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900"
            />
          </div>

          {mode === 'add' && (
            <div className="space-y-2.5">
              <span className="block text-xs font-bold text-stone-700">색상</span>
              <div className="grid grid-cols-6 gap-2">
                {PRESET_PART_COLORS.map((c) => {
                  const isSelected = selectedHex.toLowerCase() === c.hex.toLowerCase();
                  return (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => setSelectedHex(c.hex)}
                      title={c.name}
                      className={`w-8 h-8 rounded-full flex items-center justify-center transition-transform ${
                        isSelected ? 'scale-110 ring-2 ring-offset-2 ring-stone-900' : ''
                      }`}
                      style={{ backgroundColor: c.hex }}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {errorMsg && <p className="text-xs font-semibold text-rose-600">{errorMsg}</p>}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold text-stone-600"
            >
              취소
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-stone-900 text-white text-sm font-semibold"
            >
              {mode === 'add' ? '추가' : '저장'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ExerciseFormModal({
  mode,
  initialExercise,
  bodyParts,
  bodyPartColors,
  equipmentColors,
  isDark = false,
  exercises,
  onClose,
  onSubmit,
}) {
  const [bodyPart, setBodyPart] = useState(initialExercise?.bodyPart || bodyParts[0] || '');
  const [name, setName] = useState(initialExercise?.name || '');
  const [equipment, setEquipment] = useState(initialExercise?.equipment || 'dumbbell');
  const [machineBrand, setMachineBrand] = useState(initialExercise?.machineBrand || '');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const part = bodyPart.trim();
    const trimmedName = name.trim();
    const brand = equipment === 'machine' ? machineBrand.trim() : '';

    if (!part) {
      setErrorMsg('부위를 선택해 주세요.');
      return;
    }
    if (!trimmedName) {
      setErrorMsg('종목 이름을 입력해 주세요.');
      return;
    }
    const isDuplicate = exercises.some(
      (ex) =>
        (mode === 'add' || ex.id !== initialExercise?.id) &&
        ex.bodyPart === part &&
        ex.name === trimmedName &&
        ex.equipment === equipment &&
        (ex.machineBrand || '') === brand
    );
    if (isDuplicate) {
      setErrorMsg('동일한 부위·종목·장비 조합이 이미 등록되어 있습니다.');
      return;
    }

    onSubmit({ bodyPart: part, name: trimmedName, equipment, machineBrand: brand });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xs bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3.5 border-b border-stone-100 flex items-center justify-between gap-2 shrink-0">
          <h3 className="text-sm font-bold text-stone-900">
            {mode === 'add' ? '종목 추가' : '종목 편집'}
          </h3>
          <button type="button" onClick={onClose} aria-label="닫기" className="p-1.5 text-stone-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4 overflow-y-auto">
          <div>
            <label htmlFor="settings-ex-name" className="block text-xs font-bold text-stone-700 mb-1.5">
              종목 이름
            </label>
            <input
              id="settings-ex-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setErrorMsg('');
              }}
              placeholder="ex) 벤치프레스"
              autoFocus
              className="w-full px-3 py-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200 text-base text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900"
            />
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-bold text-stone-700">부위</span>
            <div className="flex flex-wrap gap-1.5">
              {bodyParts.map((part) => {
                const isActive = bodyPart === part;
                const hex = getBodyPartHexColor(part, bodyPartColors);
                return (
                  <button
                    key={part}
                    type="button"
                    onClick={() => {
                      setBodyPart(part);
                      setErrorMsg('');
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border ${
                      isActive
                        ? 'bg-stone-900 text-white border-stone-900 font-bold'
                        : 'bg-white text-stone-600 border-stone-200 font-medium'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: hex }}
                    />
                    <span>{part}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-bold text-stone-700">장비 종류</span>
            <div className="grid grid-cols-2 gap-1.5">
              {EQUIPMENT_ORDER.map((eqKey) => {
                const meta = getEquipmentStyle(eqKey, equipmentColors, isDark);
                const isSelected = equipment === eqKey;
                return (
                  <button
                    key={eqKey}
                    type="button"
                    onClick={() => {
                      setEquipment(eqKey);
                      setErrorMsg('');
                    }}
                    className={`px-2.5 py-2 rounded-xl border text-left flex items-center gap-2 ${
                      isSelected ? 'font-bold shadow-xs' : 'bg-white border-stone-200 text-stone-600'
                    }`}
                    style={
                      isSelected
                        ? {
                            backgroundColor: meta.badgeBg,
                            borderColor: meta.barHex,
                            color: meta.badgeText,
                          }
                        : undefined
                    }
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: meta.dotHex }}
                    />
                    <span className="text-xs">{meta.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {equipment === 'machine' && (
            <div>
              <label htmlFor="settings-ex-brand" className="block text-xs font-bold text-stone-700 mb-1.5">
                머신 브랜드 <span className="font-normal text-stone-400">(선택)</span>
              </label>
              <input
                id="settings-ex-brand"
                type="text"
                value={machineBrand}
                onChange={(e) => setMachineBrand(e.target.value)}
                placeholder="ex) 해머스트렝스, 사이벡스"
                className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-stone-200 text-base text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900"
              />
            </div>
          )}

          {errorMsg && <p className="text-xs font-semibold text-rose-600">{errorMsg}</p>}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold text-stone-600"
            >
              취소
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-stone-900 text-white text-sm font-semibold"
            >
              {mode === 'add' ? '추가' : '저장'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function CardioExerciseFormModal({ mode, initialExercise, cardioExercises, onClose, onSubmit }) {
  const [name, setName] = useState(initialExercise?.name || '');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setErrorMsg('유산소 종목 이름을 입력해 주세요.');
      return;
    }
    const isDuplicate = cardioExercises.some(
      (ex) => (mode === 'add' || ex.id !== initialExercise?.id) && ex.name === trimmed
    );
    if (isDuplicate) {
      setErrorMsg('이미 등록된 유산소 종목입니다.');
      return;
    }
    onSubmit(trimmed);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xs bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3.5 border-b border-stone-100 flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-stone-900">
            {mode === 'add' ? '유산소 종목 추가' : '유산소 종목 편집'}
          </h3>
          <button type="button" onClick={onClose} aria-label="닫기" className="p-1.5 text-stone-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <input
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setErrorMsg('');
            }}
            placeholder="ex) 로잉머신"
            autoFocus
            className="w-full px-3 py-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200 text-base text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900"
          />
          {errorMsg && <p className="text-xs font-semibold text-rose-600">{errorMsg}</p>}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold text-stone-600"
            >
              취소
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-stone-900 text-white text-sm font-semibold"
            >
              {mode === 'add' ? '추가' : '저장'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function SettingsView({
  screen,
  onChangeScreen,
  theme,
  onChangeTheme,
  weekStartDay,
  onChangeWeekStartDay,
  bodyParts,
  bodyPartColors,
  equipmentColors,
  cardioColor,
  exercises,
  cardioExercises,
  onAddBodyPart,
  onRenameBodyPart,
  onAddExerciseInSettings,
  onUpdateExercise,
  onAddCardioExercise,
  onUpdateCardioExercise,
  onUpdatePartColor,
  onUpdateEquipmentColor,
  onResetEquipmentColor,
  onUpdateCardioColor,
  onResetCardioColor,
}) {
  const isDark = theme === 'dark';
  const cardioStyle = getCardioStyle(cardioColor, isDark);
  const [manageMode, setManageMode] = useState('strength');
  const [pickerTarget, setPickerTarget] = useState(null);
  const [partModal, setPartModal] = useState(null);
  const [exerciseModal, setExerciseModal] = useState(null);
  const [cardioModal, setCardioModal] = useState(null);

  const groupedExercises = useMemo(
    () =>
      bodyParts.map((part) => ({
        part,
        color: getBodyPartHexColor(part, bodyPartColors),
        items: exercises.filter((ex) => ex.bodyPart === part),
      })),
    [bodyParts, bodyPartColors, exercises]
  );

  const nextDefaultPartColor = useMemo(() => {
    const used = new Set(Object.values(bodyPartColors).map((h) => String(h || '').toLowerCase()));
    return (
      PRESET_PART_COLORS.find((c) => !used.has(c.hex.toLowerCase()))?.hex ||
      PRESET_PART_COLORS[0].hex
    );
  }, [bodyPartColors]);

  if (screen === 'main') {
    return (
      <div className="min-h-screen flex flex-col pb-28">
        <header className="px-4 pt-5 pb-3">
          <p className="text-[11px] font-medium text-stone-400 tracking-wide">SETTINGS</p>
          <h1 className="text-xl font-bold text-stone-900 tracking-tight">설정</h1>
        </header>

        <main className="px-4 pt-2 space-y-3 flex-1">
          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden divide-y divide-stone-100">
            <button
              type="button"
              onClick={() => onChangeScreen('partsAndExercises')}
              className="w-full px-4 py-4 flex items-center justify-between gap-3 active:bg-stone-50 text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#FAF9F6] border border-stone-200 flex items-center justify-center shrink-0">
                  <Palette className="w-4 h-4 text-stone-700" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-stone-900">부위 및 종목</p>
                  <p className="text-[11px] text-stone-400 mt-0.5">
                    근력·유산소 종목 편집 및 색상 설정
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-stone-300 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onChangeScreen('display')}
              className="w-full px-4 py-4 flex items-center justify-between gap-3 active:bg-stone-50 text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#FAF9F6] border border-stone-200 flex items-center justify-center shrink-0">
                  {isDark ? (
                    <Moon className="w-4 h-4 text-stone-700" />
                  ) : (
                    <Sun className="w-4 h-4 text-stone-700" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-stone-900">디스플레이</p>
                  <p className="text-[11px] text-stone-400 mt-0.5">
                    {isDark ? '다크 모드' : '라이트 모드'}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-stone-300 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onChangeScreen('calendar')}
              className="w-full px-4 py-4 flex items-center justify-between gap-3 active:bg-stone-50 text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#FAF9F6] border border-stone-200 flex items-center justify-center shrink-0">
                  <Calendar className="w-4 h-4 text-stone-700" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-stone-900">캘린더</p>
                  <p className="text-[11px] text-stone-400 mt-0.5">
                    한 주의 시작 · {weekStartDay === 1 ? '월요일' : '일요일'}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-stone-300 shrink-0" />
            </button>
          </div>
        </main>
      </div>
    );
  }

  if (screen === 'display') {
    return (
      <div className="min-h-screen flex flex-col pb-28">
        <header className="sticky top-0 z-20 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200/80 px-4 py-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeScreen('main')}
            aria-label="설정으로 돌아가기"
            className="p-2 -ml-2 rounded-xl text-stone-600 active:bg-stone-200/60"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-base font-bold text-stone-900">디스플레이</h1>
        </header>

        <main className="px-4 pt-4 space-y-3 flex-1">
          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden divide-y divide-stone-100">
            <button
              type="button"
              onClick={() => onChangeScreen('displayMode')}
              className="w-full px-4 py-4 flex items-center justify-between gap-3 active:bg-stone-50 text-left"
            >
              <span className="text-sm font-bold text-stone-900">모드 설정</span>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-xs font-medium text-stone-400">
                  {isDark ? '다크 모드' : '라이트 모드'}
                </span>
                <ChevronRight className="w-4 h-4 text-stone-300" />
              </div>
            </button>
          </div>
        </main>
      </div>
    );
  }

  if (screen === 'displayMode') {
    const displayOptions = [
      { key: 'light', label: '라이트 모드', sub: '기본', icon: Sun },
      { key: 'dark', label: '다크 모드', sub: '어두운 화면', icon: Moon },
    ];

    return (
      <div className="min-h-screen flex flex-col pb-28">
        <header className="sticky top-0 z-20 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200/80 px-4 py-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeScreen('display')}
            aria-label="디스플레이로 돌아가기"
            className="p-2 -ml-2 rounded-xl text-stone-600 active:bg-stone-200/60"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-base font-bold text-stone-900">모드 설정</h1>
        </header>

        <main className="px-4 pt-4 space-y-3 flex-1">
          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden divide-y divide-stone-100">
            {displayOptions.map((opt) => {
              const IconComp = opt.icon;
              const isSelected = theme === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => {
                    onChangeTheme(opt.key);
                    onChangeScreen('display');
                  }}
                  className="w-full px-4 py-4 flex items-center justify-between gap-3 active:bg-stone-50 text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#FAF9F6] border border-stone-200 flex items-center justify-center shrink-0">
                      <IconComp className="w-4 h-4 text-stone-700" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-stone-900">{opt.label}</p>
                      <p className="text-[11px] text-stone-400 mt-0.5">{opt.sub}</p>
                    </div>
                  </div>
                  <div
                    className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'bg-stone-900 border-stone-900 text-white'
                        : 'border-stone-300 bg-transparent'
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3" strokeWidth={3} />}
                  </div>
                </button>
              );
            })}
          </div>
        </main>
      </div>
    );
  }

  if (screen === 'calendar') {
    return (
      <div className="min-h-screen flex flex-col pb-28">
        <header className="sticky top-0 z-20 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200/80 px-4 py-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeScreen('main')}
            aria-label="설정으로 돌아가기"
            className="p-2 -ml-2 rounded-xl text-stone-600 active:bg-stone-200/60"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-base font-bold text-stone-900">캘린더</h1>
        </header>

        <main className="px-4 pt-4 space-y-3 flex-1">
          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden divide-y divide-stone-100">
            <button
              type="button"
              onClick={() => onChangeScreen('calendarWeekStart')}
              className="w-full px-4 py-4 flex items-center justify-between gap-3 active:bg-stone-50 text-left"
            >
              <span className="text-sm font-bold text-stone-900">한 주의 시작</span>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-xs font-medium text-stone-400">
                  {weekStartDay === 1 ? '월요일' : '일요일'}
                </span>
                <ChevronRight className="w-4 h-4 text-stone-300" />
              </div>
            </button>
          </div>
        </main>
      </div>
    );
  }

  if (screen === 'calendarWeekStart') {
    const startDayOptions = [
      { value: 1, label: '월요일', sub: '기본' },
      { value: 0, label: '일요일', sub: '일요일 시작' },
    ];

    return (
      <div className="min-h-screen flex flex-col pb-28">
        <header className="sticky top-0 z-20 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200/80 px-4 py-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeScreen('calendar')}
            aria-label="캘린더로 돌아가기"
            className="p-2 -ml-2 rounded-xl text-stone-600 active:bg-stone-200/60"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-base font-bold text-stone-900">한 주의 시작</h1>
        </header>

        <main className="px-4 pt-4 space-y-3 flex-1">
          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden divide-y divide-stone-100">
            {startDayOptions.map((opt) => {
              const isSelected = weekStartDay === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onChangeWeekStartDay(opt.value);
                    onChangeScreen('calendar');
                  }}
                  className="w-full px-4 py-4 flex items-center justify-between gap-3 active:bg-stone-50 text-left"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-stone-900">{opt.label}</p>
                    <p className="text-[11px] text-stone-400 mt-0.5">{opt.sub}</p>
                  </div>
                  <div
                    className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'bg-stone-900 border-stone-900 text-white'
                        : 'border-stone-300 bg-transparent'
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3" strokeWidth={3} />}
                  </div>
                </button>
              );
            })}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col pb-28">
      <header className="sticky top-0 z-20 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200/80 px-4 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeScreen('main')}
            aria-label="설정으로 돌아가기"
            className="p-2 -ml-2 rounded-xl text-stone-600 active:bg-stone-200/60"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-base font-bold text-stone-900">부위 및 종목</h1>
        </div>

        <button
          type="button"
          onClick={() => {
            if (manageMode === 'strength') {
              setPartModal({ mode: 'add', initialName: '', initialColor: nextDefaultPartColor });
            } else {
              setCardioModal({ mode: 'add', initialExercise: null });
            }
          }}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-stone-900 text-white text-xs font-bold active:bg-stone-800 shrink-0"
        >
          <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
          <span>{manageMode === 'strength' ? '부위 추가' : '종목 추가'}</span>
        </button>
      </header>

      <div className="px-4 pt-4">
        <WorkoutModeToggle mode={manageMode} onChange={setManageMode} />
      </div>

      <main className="px-4 pt-4 space-y-4 flex-1">
        {manageMode === 'strength' ? (
          <>
            {groupedExercises.map(({ part, color, items }) => (
              <section
                key={part}
                className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden"
              >
                <div className="px-3 py-2.5 bg-[#FAF9F6] border-b border-stone-100 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() =>
                        setPickerTarget({
                          type: 'part',
                          key: part,
                          title: `${part} 색상 변경`,
                          currentColor: color,
                        })
                      }
                      aria-label={`${part} 색상 편집`}
                      className="p-1.5 -ml-1 rounded-xl active:bg-stone-200/70 shrink-0"
                    >
                      <span
                        className="block w-6 h-6 rounded-full border border-black/10"
                        style={{ backgroundColor: color }}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setPartModal({ mode: 'edit', initialName: part, initialColor: color })
                      }
                      aria-label={`${part} 이름 편집`}
                      className="flex-1 min-w-0 py-1 px-1.5 rounded-xl text-left flex items-center gap-1.5 active:bg-stone-200/60"
                    >
                      <span className="text-sm font-bold text-stone-900 truncate">{part}</span>
                      <span className="text-[11px] font-medium text-stone-400 tabular-nums shrink-0">
                        {items.length}
                      </span>
                      <Pencil className="w-3 h-3 text-stone-300 shrink-0" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setExerciseModal({
                        mode: 'add',
                        initialExercise: {
                          bodyPart: part,
                          name: '',
                          equipment: 'dumbbell',
                          machineBrand: '',
                        },
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-stone-200 text-[11px] font-bold text-stone-700 active:bg-stone-100 shrink-0"
                  >
                    <Plus className="w-3 h-3" strokeWidth={2.5} />
                    <span>종목</span>
                  </button>
                </div>

                {items.length === 0 ? (
                  <div className="px-4 py-3.5 text-xs text-stone-400">등록된 종목이 없습니다.</div>
                ) : (
                  <div className="divide-y divide-stone-100">
                    {items.map((ex) => {
                      const eqStyle = getEquipmentStyle(ex.equipment, equipmentColors, isDark);
                      return (
                        <button
                          key={ex.id}
                          type="button"
                          onClick={() => setExerciseModal({ mode: 'edit', initialExercise: ex })}
                          aria-label={`${ex.name} 편집`}
                          className="w-full px-4 py-3 text-left flex items-center justify-between gap-2 active:bg-stone-50"
                        >
                          <div className="min-w-0 flex items-center gap-1.5 flex-wrap">
                            <span className="text-sm font-semibold text-stone-900 truncate">
                              {ex.name}
                            </span>
                            <EquipmentBadge
                              equipment={ex.equipment}
                              machineBrand={ex.machineBrand}
                              colorStyle={eqStyle}
                              compact
                            />
                          </div>
                          <Pencil className="w-3.5 h-3.5 text-stone-300 shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            ))}

            <section className="space-y-2 pt-2">
              <h2 className="text-xs font-bold text-stone-500 px-1">장비 색상</h2>
              <div className="grid grid-cols-2 gap-2">
                {EQUIPMENT_ORDER.map((eqKey) => {
                  const style = getEquipmentStyle(eqKey, equipmentColors, isDark);
                  const defaultHex = INITIAL_EQUIPMENT_COLORS[eqKey];
                  const isCustomized = style.dotHex.toLowerCase() !== defaultHex.toLowerCase();
                  return (
                    <button
                      key={eqKey}
                      type="button"
                      onClick={() =>
                        setPickerTarget({
                          type: 'equipment',
                          key: eqKey,
                          title: `${style.label} 색상 변경`,
                          currentColor: style.dotHex,
                          isCustomized,
                        })
                      }
                      className="bg-white rounded-xl border border-stone-200 px-3 py-2.5 flex items-center justify-between gap-2 active:bg-stone-50 text-left"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-5 h-5 rounded-full border border-black/10 shrink-0"
                          style={{ backgroundColor: style.dotHex }}
                        />
                        <span className="text-xs font-bold text-stone-800">{style.label}</span>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-stone-300 shrink-0" />
                    </button>
                  );
                })}
              </div>
            </section>
          </>
        ) : (
          <>
            <section className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
              <button
                type="button"
                onClick={() =>
                  setPickerTarget({
                    type: 'cardio',
                    key: 'cardio',
                    title: '유산소 대표 색상 변경',
                    currentColor: cardioStyle.dotHex,
                    isCustomized:
                      cardioStyle.dotHex.toLowerCase() !== INITIAL_CARDIO_COLOR.toLowerCase(),
                  })
                }
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 active:bg-stone-50 text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-6 h-6 rounded-full border border-black/10 shrink-0"
                    style={{ backgroundColor: cardioStyle.dotHex }}
                  />
                  <div>
                    <p className="text-sm font-bold text-stone-900">유산소 대표 색상</p>
                    <p className="text-[11px] text-stone-400">달력 도트·분석 그래프에 적용</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-stone-300 shrink-0" />
              </button>
            </section>

            <section className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden divide-y divide-stone-100">
              {cardioExercises.length === 0 ? (
                <div className="px-4 py-6 text-center text-xs text-stone-400">
                  등록된 유산소 종목이 없습니다.
                </div>
              ) : (
                cardioExercises.map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => setCardioModal({ mode: 'edit', initialExercise: ex })}
                    className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-2 active:bg-stone-50"
                  >
                    <span className="text-sm font-semibold text-stone-900 truncate">{ex.name}</span>
                    <Pencil className="w-3.5 h-3.5 text-stone-300 shrink-0" />
                  </button>
                ))
              )}
            </section>
          </>
        )}
      </main>

      {pickerTarget && (
        <ColorPickerModal
          title={pickerTarget.title}
          currentColor={pickerTarget.currentColor}
          onClose={() => setPickerTarget(null)}
          onSave={(hex) => {
            if (pickerTarget.type === 'part') onUpdatePartColor(pickerTarget.key, hex);
            else if (pickerTarget.type === 'equipment')
              onUpdateEquipmentColor(pickerTarget.key, hex);
            else if (pickerTarget.type === 'cardio') onUpdateCardioColor(hex);
          }}
          onReset={
            pickerTarget.type === 'equipment' && pickerTarget.isCustomized
              ? () => onResetEquipmentColor(pickerTarget.key)
              : pickerTarget.type === 'cardio' && pickerTarget.isCustomized
              ? () => onResetCardioColor()
              : undefined
          }
          resetLabel="기본 색상으로 복원"
        />
      )}

      {partModal && (
        <BodyPartFormModal
          mode={partModal.mode}
          initialName={partModal.initialName}
          initialColor={partModal.initialColor}
          existingParts={bodyParts}
          onClose={() => setPartModal(null)}
          onSubmit={({ name, color }) => {
            if (partModal.mode === 'add') onAddBodyPart(name, color);
            else onRenameBodyPart(partModal.initialName, name);
          }}
        />
      )}

      {exerciseModal && (
        <ExerciseFormModal
          mode={exerciseModal.mode}
          initialExercise={exerciseModal.initialExercise}
          bodyParts={bodyParts}
          bodyPartColors={bodyPartColors}
          equipmentColors={equipmentColors}
          isDark={isDark}
          exercises={exercises}
          onClose={() => setExerciseModal(null)}
          onSubmit={(payload) => {
            if (exerciseModal.mode === 'add') onAddExerciseInSettings(payload);
            else onUpdateExercise(exerciseModal.initialExercise.id, payload);
          }}
        />
      )}

      {cardioModal && (
        <CardioExerciseFormModal
          mode={cardioModal.mode}
          initialExercise={cardioModal.initialExercise}
          cardioExercises={cardioExercises}
          onClose={() => setCardioModal(null)}
          onSubmit={(name) => {
            if (cardioModal.mode === 'add') onAddCardioExercise(name);
            else onUpdateCardioExercise(cardioModal.initialExercise.id, name);
          }}
        />
      )}
    </div>
  );
}

// ============================================================================
// 메인 App 컴포넌트
// ============================================================================

export default function App() {
  const todayKey = useMemo(() => getDateKey(new Date()), []);

  const [bodyParts, setBodyParts] = useState(() =>
    loadFromStorage(STORAGE_KEYS.bodyParts, INITIAL_BODY_PARTS)
  );
  const [bodyPartColors, setBodyPartColors] = useState(() =>
    loadFromStorage(STORAGE_KEYS.partColors, INITIAL_PART_COLORS)
  );
  const [equipmentColors, setEquipmentColors] = useState(() =>
    loadFromStorage(STORAGE_KEYS.equipmentColors, INITIAL_EQUIPMENT_COLORS)
  );
  const [cardioColor, setCardioColor] = useState(() =>
    loadFromStorage(STORAGE_KEYS.cardioColor, INITIAL_CARDIO_COLOR)
  );
  const [exercises, setExercises] = useState(() =>
    loadFromStorage(STORAGE_KEYS.exercises, INITIAL_EXERCISES)
  );
  const [cardioExercises, setCardioExercises] = useState(() =>
    loadFromStorage(STORAGE_KEYS.cardioExercises, INITIAL_CARDIO_EXERCISES)
  );
  const [workoutSets, setWorkoutSets] = useState(() =>
    loadFromStorage(STORAGE_KEYS.sets, INITIAL_SETS)
  );
  const [cardioLogs, setCardioLogs] = useState(() =>
    loadFromStorage(STORAGE_KEYS.cardioLogs, INITIAL_CARDIO_LOGS)
  );
  const [pinnedMemos, setPinnedMemos] = useState(() =>
    loadFromStorage(STORAGE_KEYS.pinnedMemos, INITIAL_PINNED_MEMOS)
  );
  const [cardioPinnedMemos, setCardioPinnedMemos] = useState(() =>
    loadFromStorage(STORAGE_KEYS.cardioPinnedMemos, INITIAL_CARDIO_PINNED_MEMOS)
  );
  const [cardioFieldPrefs, setCardioFieldPrefs] = useState(() =>
    loadFromStorage(STORAGE_KEYS.cardioFieldPrefs, INITIAL_CARDIO_FIELD_PREFS)
  );
  const [weeklyRoutines, setWeeklyRoutines] = useState(() =>
    loadFromStorage(STORAGE_KEYS.weeklyRoutines, INITIAL_WEEKLY_ROUTINES)
  );
  const [savedRoutines, setSavedRoutines] = useState(() =>
    loadFromStorage(STORAGE_KEYS.savedRoutines, INITIAL_SAVED_ROUTINES)
  );
  const [theme, setTheme] = useState(() =>
    loadFromStorage(STORAGE_KEYS.theme, 'light') === 'dark' ? 'dark' : 'light'
  );
  const [weekStartDay, setWeekStartDay] = useState(() => {
    const saved = loadFromStorage(STORAGE_KEYS.weekStartDay, 1);
    return saved === 0 ? 0 : 1;
  });

  const isDark = theme === 'dark';

  // 내비게이션 상태 (홈 / 루틴 / 분석 / 설정)
  const [activeTab, setActiveTab] = useState('home');
  const [homeScreen, setHomeScreen] = useState('calendar');
  const [pickerMode, setPickerMode] = useState('strength');
  const [routineScreen, setRoutineScreen] = useState('main'); // 'main' | 'saved'
  const [settingsScreen, setSettingsScreen] = useState('main');

  const [currentMonth, setCurrentMonth] = useState(() => {
    const t = parseDateKey(todayKey);
    return new Date(t.getFullYear(), t.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [activeExerciseId, setActiveExerciseId] = useState(null);
  const [activeCardioId, setActiveCardioId] = useState(null);
  const [activeCardioLogId, setActiveCardioLogId] = useState(null);

  // 분석 탭 상태
  const [analysisMode, setAnalysisMode] = useState('strength');
  const [analysisPart, setAnalysisPart] = useState(
    () => loadFromStorage(STORAGE_KEYS.bodyParts, INITIAL_BODY_PARTS)[0] || '가슴'
  );
  const [analysisExerciseId, setAnalysisExerciseId] = useState('ALL');
  const [analysisCardioId, setAnalysisCardioId] = useState('ALL');
  const [analysisPeriod, setAnalysisPeriod] = useState('week');
  const [analysisSubScreen, setAnalysisSubScreen] = useState('main');
  const [analysisMemoMonth, setAnalysisMemoMonth] = useState(() => {
    const t = parseDateKey(todayKey);
    return new Date(t.getFullYear(), t.getMonth(), 1);
  });
  const [analysisWorkoutView, setAnalysisWorkoutView] = useState(null);
  const [analysisCardioView, setAnalysisCardioView] = useState(null);
  const analysisMainScrollRef = useRef(0);

  const [toast, setToast] = useState(null); // { message, onUndo? }
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, onUndo = null) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, onUndo });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 4000);
  }, []);

  // 로컬스토리지 동기화
  useEffect(() => saveToStorage(STORAGE_KEYS.bodyParts, bodyParts), [bodyParts]);
  useEffect(() => saveToStorage(STORAGE_KEYS.partColors, bodyPartColors), [bodyPartColors]);
  useEffect(() => saveToStorage(STORAGE_KEYS.equipmentColors, equipmentColors), [equipmentColors]);
  useEffect(() => saveToStorage(STORAGE_KEYS.cardioColor, cardioColor), [cardioColor]);
  useEffect(() => saveToStorage(STORAGE_KEYS.exercises, exercises), [exercises]);
  useEffect(() => saveToStorage(STORAGE_KEYS.cardioExercises, cardioExercises), [cardioExercises]);
  useEffect(() => saveToStorage(STORAGE_KEYS.sets, workoutSets), [workoutSets]);
  useEffect(() => saveToStorage(STORAGE_KEYS.cardioLogs, cardioLogs), [cardioLogs]);
  useEffect(() => saveToStorage(STORAGE_KEYS.pinnedMemos, pinnedMemos), [pinnedMemos]);
  useEffect(() => saveToStorage(STORAGE_KEYS.cardioPinnedMemos, cardioPinnedMemos), [cardioPinnedMemos]);
  useEffect(() => saveToStorage(STORAGE_KEYS.cardioFieldPrefs, cardioFieldPrefs), [cardioFieldPrefs]);
  useEffect(() => saveToStorage(STORAGE_KEYS.weeklyRoutines, weeklyRoutines), [weeklyRoutines]);
  useEffect(() => saveToStorage(STORAGE_KEYS.savedRoutines, savedRoutines), [savedRoutines]);
  useEffect(() => saveToStorage(STORAGE_KEYS.theme, theme), [theme]);
  useEffect(() => saveToStorage(STORAGE_KEYS.weekStartDay, weekStartDay), [weekStartDay]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // 부위/종목 관리
  const handleAddBodyPart = (partName, colorHex) => {
    const trimmed = partName.trim();
    if (!trimmed || bodyParts.includes(trimmed)) return;
    setBodyParts((prev) => [...prev, trimmed]);
    setBodyPartColors((prev) => ({
      ...prev,
      [trimmed]: colorHex || getBodyPartHexColor(trimmed, prev),
    }));
  };

  const handleRenameBodyPart = (oldName, newName) => {
    const trimmed = newName.trim();
    if (!trimmed || trimmed === oldName || bodyParts.includes(trimmed)) return;
    setBodyParts((prev) => prev.map((p) => (p === oldName ? trimmed : p)));
    setBodyPartColors((prev) => {
      const next = { ...prev };
      const existingColor = next[oldName] || getBodyPartHexColor(oldName, prev);
      delete next[oldName];
      next[trimmed] = existingColor;
      return next;
    });
    setExercises((prev) =>
      prev.map((ex) => (ex.bodyPart === oldName ? { ...ex, bodyPart: trimmed } : ex))
    );
    setAnalysisPart((prev) => (prev === oldName ? trimmed : prev));
  };

  const handleCreateExercise = ({ bodyPart, name, equipment, machineBrand }) => {
    if (!bodyParts.includes(bodyPart)) setBodyParts((prev) => [...prev, bodyPart]);
    if (!bodyPartColors[bodyPart]) {
      const used = new Set(Object.values(bodyPartColors).map((h) => String(h || '').toLowerCase()));
      const nextHex =
        PRESET_PART_COLORS.find((c) => !used.has(c.hex.toLowerCase()))?.hex ||
        getBodyPartHexColor(bodyPart, bodyPartColors);
      setBodyPartColors((prev) => ({ ...prev, [bodyPart]: nextHex }));
    }
    setExercises((prev) => [
      ...prev,
      { id: generateId('ex'), bodyPart, name, equipment, machineBrand: machineBrand || '' },
    ]);
  };

  const handleUpdateExercise = (exerciseId, { bodyPart, name, equipment, machineBrand }) => {
    setExercises((prev) =>
      prev.map((ex) =>
        ex.id === exerciseId
          ? {
              ...ex,
              bodyPart,
              name,
              equipment,
              machineBrand: equipment === 'machine' ? machineBrand || '' : '',
            }
          : ex
      )
    );
  };

  const handleCreateCardioExercise = (name) => {
    setCardioExercises((prev) => [...prev, { id: generateId('cardio_ex'), name }]);
  };

  const handleUpdateCardioExercise = (id, name) => {
    setCardioExercises((prev) => prev.map((ex) => (ex.id === id ? { ...ex, name } : ex)));
  };

  // 드래그 순서 변경
  const handleReorderExercisesInPart = useCallback((part, orderedIds) => {
    setExercises((prev) => {
      const partMap = {};
      prev.forEach((ex) => {
        if (ex.bodyPart === part) partMap[ex.id] = ex;
      });
      const reordered = orderedIds.map((id) => partMap[id]).filter(Boolean);
      let idx = 0;
      return prev.map((ex) => {
        if (ex.bodyPart === part && idx < reordered.length) {
          const replacement = reordered[idx];
          idx += 1;
          return replacement;
        }
        return ex;
      });
    });
  }, []);

  const handleReorderCardioExercises = useCallback((orderedIds) => {
    setCardioExercises((prev) => {
      const map = {};
      prev.forEach((ex) => {
        map[ex.id] = ex;
      });
      const next = orderedIds.map((id) => map[id]).filter(Boolean);
      prev.forEach((ex) => {
        if (!orderedIds.includes(ex.id)) next.push(ex);
      });
      return next;
    });
  }, []);

  // 근력/유산소 기록 저장 및 삭제
  const handleSaveExerciseDaySets = useCallback((dateKey, exerciseId, updatedSets) => {
    setWorkoutSets((prev) => {
      const others = prev.filter((s) => !(s.date === dateKey && s.exerciseId === exerciseId));
      return [...others, ...updatedSets];
    });
  }, []);

  const handleSaveCardioLog = useCallback((logObj) => {
    setCardioLogs((prev) => {
      const exists = prev.some((l) => l.id === logObj.id);
      if (exists) return prev.map((l) => (l.id === logObj.id ? logObj : l));
      return [...prev, logObj];
    });
  }, []);

  const handleSavePinnedMemo = useCallback((exerciseId, memoText) => {
    setPinnedMemos((prev) => ({ ...prev, [exerciseId]: memoText }));
  }, []);

  const handleSaveCardioPinnedMemo = useCallback((exerciseId, memoText) => {
    setCardioPinnedMemos((prev) => ({ ...prev, [exerciseId]: memoText }));
  }, []);

  const handleUpdateCardioFieldPrefs = useCallback((exerciseId, prefs) => {
    setCardioFieldPrefs((prev) => ({ ...prev, [exerciseId]: prefs }));
  }, []);

  const handleDeleteSingleSet = (setId) => {
    const target = workoutSets.find((s) => s.id === setId);
    if (!target) return;

    setWorkoutSets((prev) => {
      const remaining = prev.filter((s) => s.id !== setId);
      const sameGroup = remaining
        .filter((s) => s.date === target.date && s.exerciseId === target.exerciseId)
        .sort((a, b) => a.setOrder - b.setOrder)
        .map((s, idx) => ({ ...s, setOrder: idx + 1 }));
      const others = remaining.filter(
        (s) => !(s.date === target.date && s.exerciseId === target.exerciseId)
      );
      return [...others, ...sameGroup];
    });

    showToast('세트 기록을 삭제했습니다.', () => {
      setWorkoutSets((prev) => {
        const combined = [...prev, target];
        const sameGroup = combined
          .filter((s) => s.date === target.date && s.exerciseId === target.exerciseId)
          .sort((a, b) => a.setOrder - b.setOrder)
          .map((s, idx) => ({ ...s, setOrder: idx + 1 }));
        const others = combined.filter(
          (s) => !(s.date === target.date && s.exerciseId === target.exerciseId)
        );
        return [...others, ...sameGroup];
      });
    });
  };

  const handleDeleteCardioLog = (logId) => {
    const target = cardioLogs.find((l) => l.id === logId);
    if (!target) return;
    setCardioLogs((prev) => prev.filter((l) => l.id !== logId));
    showToast('유산소 기록을 삭제했습니다.', () => {
      setCardioLogs((prev) => [...prev, target]);
    });
  };

  const handleDeleteAllForDate = (dateKey) => {
    const removedSets = workoutSets.filter((s) => s.date === dateKey);
    const removedCardio = cardioLogs.filter((l) => l.date === dateKey);
    if (removedSets.length === 0 && removedCardio.length === 0) return;

    setWorkoutSets((prev) => prev.filter((s) => s.date !== dateKey));
    setCardioLogs((prev) => prev.filter((l) => l.date !== dateKey));

    showToast('해당 날짜의 기록을 모두 삭제했습니다.', () => {
      setWorkoutSets((prev) => [...prev, ...removedSets]);
      setCardioLogs((prev) => [...prev, ...removedCardio]);
    });
  };

  // 종목 선택 -> 요일별 루틴 불러오기 (근력: 무게/횟수 공란, 세트 수만 반영)
  const handleLoadRoutineToDate = (dow, strategy = 'append') => {
    const routineItems = weeklyRoutines[dow] || [];
    const existingSets = workoutSets.filter((s) => s.date === selectedDate);
    const existingCardio = cardioLogs.filter((l) => l.date === selectedDate);

    const existingStrengthIds = new Set(existingSets.map((s) => s.exerciseId));
    const existingCardioIds = new Set(existingCardio.map((l) => l.exerciseId));

    const newSets = [];
    const newCardio = [];

    routineItems.forEach((it) => {
      if (it.type === 'strength') {
        if (!exercises.some((e) => e.id === it.exerciseId)) return;
        if (strategy === 'append' && existingStrengthIds.has(it.exerciseId)) return;
        const count = Math.max(1, Number(it.targetSets) || 1);
        for (let i = 0; i < count; i += 1) {
          newSets.push({
            id: generateId(`rset_${i}`),
            date: selectedDate,
            exerciseId: it.exerciseId,
            setOrder: i + 1,
            weight: null,
            reps: null,
            memo: '',
            isBlankRoutine: true,
          });
        }
      } else if (it.type === 'cardio') {
        if (!cardioExercises.some((e) => e.id === it.exerciseId)) return;
        if (strategy === 'append' && existingCardioIds.has(it.exerciseId)) return;
        newCardio.push({
          id: generateId('rcardio'),
          date: selectedDate,
          exerciseId: it.exerciseId,
          durationMinutes: null,
          distanceKm: null,
          avgHr: null,
          calories: null,
          memo: '',
        });
      }
    });

    if (strategy === 'replace') {
      setWorkoutSets((prev) => [...prev.filter((s) => s.date !== selectedDate), ...newSets]);
      setCardioLogs((prev) => [...prev.filter((l) => l.date !== selectedDate), ...newCardio]);
    } else {
      setWorkoutSets((prev) => [...prev, ...newSets]);
      setCardioLogs((prev) => [...prev, ...newCardio]);
    }

    setHomeScreen('dateDetail');
    window.scrollTo({ top: 0 });
    showToast(`${WEEKDAY_LABELS[dow]}요일 루틴을 불러왔습니다.`);
  };

  // 루틴 관리 핸들러
  const handleAddDayItem = (dow, item) => {
    setWeeklyRoutines((prev) => ({
      ...prev,
      [dow]: [...(prev[dow] || []), item],
    }));
  };

  const handleUpdateDayItem = (dow, updatedItem) => {
    setWeeklyRoutines((prev) => ({
      ...prev,
      [dow]: (prev[dow] || []).map((it) => (it.id === updatedItem.id ? updatedItem : it)),
    }));
  };

  const handleDeleteDayItem = (dow, itemId) => {
    const prevList = weeklyRoutines[dow] || [];
    const removedIdx = prevList.findIndex((it) => it.id === itemId);
    const removed = prevList[removedIdx];
    if (!removed) return;

    setWeeklyRoutines((prev) => ({
      ...prev,
      [dow]: (prev[dow] || []).filter((it) => it.id !== itemId),
    }));

    showToast('루틴 항목을 삭제했습니다.', () => {
      setWeeklyRoutines((prev) => {
        const list = [...(prev[dow] || [])];
        list.splice(Math.min(removedIdx, list.length), 0, removed);
        return { ...prev, [dow]: list };
      });
    });
  };

  const handleMoveDayItem = (dow, idx, delta) => {
    setWeeklyRoutines((prev) => {
      const list = [...(prev[dow] || [])];
      const target = idx + delta;
      if (target < 0 || target >= list.length) return prev;
      const [moved] = list.splice(idx, 1);
      list.splice(target, 0, moved);
      return { ...prev, [dow]: list };
    });
  };

  const handleSaveRoutinePreset = (name, items) => {
    const cloned = items.map((it) => ({ ...it, id: generateId('sri') }));
    setSavedRoutines((prev) => [...prev, { id: generateId('sr'), name, items: cloned }]);
    showToast(`"${name}" 루틴을 저장했습니다.`);
  };

  const handleCreatePreset = (name, items) => {
    const cloned = items.map((it) => ({ ...it, id: generateId('sri') }));
    setSavedRoutines((prev) => [...prev, { id: generateId('sr'), name, items: cloned }]);
    showToast(`"${name}" 루틴을 만들었습니다.`);
  };

  const handleUpdatePreset = (presetId, name, items) => {
    setSavedRoutines((prev) =>
      prev.map((p) => (p.id === presetId ? { ...p, name, items } : p))
    );
    showToast('루틴을 수정했습니다.');
  };

  const handleDeletePreset = (presetId) => {
    setSavedRoutines((prev) => prev.filter((p) => p.id !== presetId));
    showToast('루틴을 삭제했습니다.');
  };

  const handleApplyPresetToDay = (presetId, dow, strategy = 'append') => {
    const preset = savedRoutines.find((p) => p.id === presetId);
    if (!preset) return;
    const cloned = preset.items.map((it) => ({ ...it, id: generateId('ri') }));
    setWeeklyRoutines((prev) => ({
      ...prev,
      [dow]: strategy === 'replace' ? cloned : [...(prev[dow] || []), ...cloned],
    }));
    showToast(`${WEEKDAY_LABELS[dow]}요일에 "${preset.name}"을 적용했습니다.`);
  };

  const handleApplyPresetToDays = (presetId, dows, strategy = 'append') => {
    const preset = savedRoutines.find((p) => p.id === presetId);
    if (!preset) return;
    setWeeklyRoutines((prev) => {
      const next = { ...prev };
      dows.forEach((dow) => {
        const cloned = preset.items.map((it) => ({ ...it, id: generateId('ri') }));
        next[dow] = strategy === 'replace' ? cloned : [...(next[dow] || []), ...cloned];
      });
      return next;
    });
    showToast(`${dows.length}개 요일에 "${preset.name}"을 적용했습니다.`);
  };

  // 분석 탭 <-> 기록 화면 복귀 스크롤 유지
  const handleOpenHistoryRecord = (dateKey, exerciseId) => {
    setAnalysisWorkoutView({
      dateKey,
      exerciseId,
      scrollY: typeof window !== 'undefined' ? window.scrollY : 0,
    });
    window.scrollTo({ top: 0 });
  };

  const handleBackFromAnalysisLog = () => {
    const prevScrollY = analysisWorkoutView?.scrollY ?? 0;
    setAnalysisWorkoutView(null);
    requestAnimationFrame(() => setTimeout(() => window.scrollTo({ top: prevScrollY }), 20));
  };

  const handleOpenCardioHistoryRecord = (dateKey, exerciseId, logId) => {
    setAnalysisCardioView({
      dateKey,
      exerciseId,
      logId,
      scrollY: typeof window !== 'undefined' ? window.scrollY : 0,
    });
    window.scrollTo({ top: 0 });
  };

  const handleBackFromAnalysisCardioLog = () => {
    const prevScrollY = analysisCardioView?.scrollY ?? 0;
    setAnalysisCardioView(null);
    requestAnimationFrame(() => setTimeout(() => window.scrollTo({ top: prevScrollY }), 20));
  };

  const handleOpenMonthlyMemos = () => {
    analysisMainScrollRef.current = typeof window !== 'undefined' ? window.scrollY : 0;
    setAnalysisSubScreen('monthlyMemos');
    window.scrollTo({ top: 0 });
  };

  const handleBackFromMonthlyMemos = () => {
    setAnalysisSubScreen('main');
    const prevScrollY = analysisMainScrollRef.current || 0;
    requestAnimationFrame(() => setTimeout(() => window.scrollTo({ top: prevScrollY }), 20));
  };

  const activeExercise = exercises.find((ex) => ex.id === activeExerciseId) || null;
  const activeCardioExercise = cardioExercises.find((ex) => ex.id === activeCardioId) || null;
  const activeAnalysisExercise = analysisWorkoutView
    ? exercises.find((ex) => ex.id === analysisWorkoutView.exerciseId) || null
    : null;
  const activeAnalysisCardioExercise = analysisCardioView
    ? cardioExercises.find((ex) => ex.id === analysisCardioView.exerciseId) || null
    : null;

  const hasExistingOnSelectedDate =
    workoutSets.some((s) => s.date === selectedDate) ||
    cardioLogs.some((l) => l.date === selectedDate);

  return (
    <AppErrorBoundary>
      <div className={`min-h-screen bg-[#EFEEE9] text-stone-900 ${isDark ? 'wt-dark' : ''}`}>
        <style>{`
          html, body, *, .no-scrollbar {
            -ms-overflow-style: none;
            scrollbar-width: none;
          }
          html::-webkit-scrollbar,
          body::-webkit-scrollbar,
          *::-webkit-scrollbar,
          .no-scrollbar::-webkit-scrollbar {
            display: none;
          }

          /* 다크 모드 디자인 토큰 오버라이드 */
          .wt-dark {
            color-scheme: dark;
            background-color: #0C0A09;
            color: #F5F5F4;
          }
          .wt-dark .bg-\\[\\#EFEEE9\\] { background-color: #0C0A09; }
          .wt-dark .bg-\\[\\#FAF9F6\\] { background-color: #141210; }
          .wt-dark .bg-\\[\\#FAF9F6\\]\\/95 { background-color: rgba(20, 18, 16, 0.95); }
          .wt-dark .bg-\\[\\#FAF9F6\\]\\/80 { background-color: rgba(28, 25, 23, 0.85); }
          .wt-dark .bg-\\[\\#FAF9F6\\]\\/70 { background-color: rgba(20, 18, 16, 0.78); }
          .wt-dark .bg-\\[\\#FAF9F6\\]\\/60 { background-color: rgba(20, 18, 16, 0.65); }
          .wt-dark .bg-\\[\\#FAF9F6\\]\\/50 { background-color: rgba(20, 18, 16, 0.55); }
          .wt-dark .bg-\\[\\#FAF9F6\\]\\/40 { background-color: rgba(20, 18, 16, 0.45); }
          .wt-dark .bg-\\[\\#F0EFEA\\] { background-color: #24211E; }
          .wt-dark .bg-white { background-color: #1C1917; }
          .wt-dark .bg-white\\/95 { background-color: rgba(28, 25, 23, 0.95); }
          .wt-dark .bg-stone-50 { background-color: #262320; }
          .wt-dark .bg-stone-50\\/80 { background-color: rgba(41, 37, 36, 0.85); }
          .wt-dark .bg-stone-100 { background-color: #292524; }
          .wt-dark .bg-stone-900 {
            background-color: #F5F5F4;
            color: #1C1917;
          }
          .wt-dark .bg-stone-900.text-white { color: #1C1917; }
          .wt-dark .bg-stone-900 .text-amber-300 { color: #B45309; }
          .wt-dark .bg-stone-900\\/40 { background-color: rgba(0, 0, 0, 0.68); }

          .wt-dark .border-stone-200,
          .wt-dark .border-stone-200\\/90,
          .wt-dark .border-stone-200\\/80,
          .wt-dark .border-stone-200\\/70 {
            border-color: #2E2A27;
          }
          .wt-dark .border-stone-100 { border-color: #262320; }
          .wt-dark .border-stone-300 { border-color: #44403C; }
          .wt-dark .border-stone-800 { border-color: #E7E5E4; }
          .wt-dark .border-stone-900 { border-color: #F5F5F4; }
          .wt-dark .border-black\\/10 { border-color: rgba(255, 255, 255, 0.16); }
          .wt-dark .divide-stone-100 > :not([hidden]) ~ :not([hidden]) {
            border-color: #262320;
          }

          .wt-dark .text-stone-900 { color: #F5F5F4; }
          .wt-dark .text-stone-800 { color: #E7E5E4; }
          .wt-dark .text-stone-700 { color: #D6D3D1; }
          .wt-dark .text-stone-600 { color: #A8A29E; }
          .wt-dark .text-stone-500 { color: #A8A29E; }
          .wt-dark .text-stone-400 { color: #78716C; }
          .wt-dark .text-stone-300 { color: #57534E; }

          .wt-dark .bg-amber-50,
          .wt-dark .bg-amber-50\\/60,
          .wt-dark .bg-amber-50\\/70,
          .wt-dark .bg-amber-50\\/80 {
            background-color: rgba(217, 119, 6, 0.14);
          }
          .wt-dark .bg-amber-100,
          .wt-dark .bg-amber-100\\/80 {
            background-color: rgba(217, 119, 6, 0.24);
          }
          .wt-dark .border-amber-200\\/60,
          .wt-dark .border-amber-200\\/70 {
            border-color: rgba(217, 119, 6, 0.32);
          }
          .wt-dark .text-amber-800,
          .wt-dark .text-amber-700 { color: #FCD34D; }
          .wt-dark .text-amber-600 { color: #FBBF24; }

          .wt-dark .bg-rose-50 { background-color: rgba(225, 29, 72, 0.16); }
          .wt-dark .border-rose-200 { border-color: rgba(225, 29, 72, 0.38); }
          .wt-dark .text-rose-700,
          .wt-dark .text-rose-600 { color: #FDA4AF; }

          .wt-dark .ring-stone-900 { --tw-ring-color: #F5F5F4; }
          .wt-dark .ring-stone-300 { --tw-ring-color: #57534E; }
          .wt-dark .ring-offset-2 { --tw-ring-offset-color: #1C1917; }
          .wt-dark .focus\\:border-stone-900:focus { border-color: #D6D3D1; }
          .wt-dark .focus\\:border-stone-500:focus { border-color: #A8A29E; }

          .wt-dark .active\\:bg-stone-50:active,
          .wt-dark .active\\:bg-stone-100:active { background-color: #292524; }
          .wt-dark .active\\:bg-stone-200\\/60:active,
          .wt-dark .active\\:bg-stone-200\\/70:active { background-color: #332E2B; }
          .wt-dark .active\\:bg-stone-800:active { background-color: #E7E5E4; }
          .wt-dark .active\\:bg-amber-100:active { background-color: rgba(217, 119, 6, 0.3); }
          .wt-dark .active\\:bg-rose-50:active,
          .wt-dark .active\\:bg-rose-100:active { background-color: rgba(225, 29, 72, 0.24); }
          .wt-dark .active\\:text-stone-900:active { color: #F5F5F4; }
        `}</style>

        <div className="max-w-md mx-auto min-h-screen bg-[#FAF9F6] shadow-sm relative">
          {activeTab === 'settings' ? (
            <SettingsView
              screen={settingsScreen}
              onChangeScreen={(next) => {
                setSettingsScreen(next);
                window.scrollTo({ top: 0 });
              }}
              theme={theme}
              onChangeTheme={setTheme}
              weekStartDay={weekStartDay}
              onChangeWeekStartDay={setWeekStartDay}
              bodyParts={bodyParts}
              bodyPartColors={bodyPartColors}
              equipmentColors={equipmentColors}
              cardioColor={cardioColor}
              exercises={exercises}
              cardioExercises={cardioExercises}
              onAddBodyPart={handleAddBodyPart}
              onRenameBodyPart={handleRenameBodyPart}
              onAddExerciseInSettings={handleCreateExercise}
              onUpdateExercise={handleUpdateExercise}
              onAddCardioExercise={handleCreateCardioExercise}
              onUpdateCardioExercise={handleUpdateCardioExercise}
              onUpdatePartColor={(part, hex) =>
                setBodyPartColors((prev) => ({ ...prev, [part]: hex }))
              }
              onUpdateEquipmentColor={(eqKey, hex) =>
                setEquipmentColors((prev) => ({ ...prev, [eqKey]: hex }))
              }
              onResetEquipmentColor={(eqKey) =>
                setEquipmentColors((prev) => ({
                  ...prev,
                  [eqKey]: INITIAL_EQUIPMENT_COLORS[eqKey],
                }))
              }
              onUpdateCardioColor={(hex) => setCardioColor(hex)}
              onResetCardioColor={() => setCardioColor(INITIAL_CARDIO_COLOR)}
            />
          ) : activeTab === 'routine' ? (
            routineScreen === 'saved' ? (
              <SavedRoutinesView
                savedRoutines={savedRoutines}
                weekStartDay={weekStartDay}
                bodyParts={bodyParts}
                bodyPartColors={bodyPartColors}
                equipmentColors={equipmentColors}
                cardioColor={cardioColor}
                exercises={exercises}
                cardioExercises={cardioExercises}
                isDark={isDark}
                onBack={() => {
                  setRoutineScreen('main');
                  window.scrollTo({ top: 0 });
                }}
                onCreatePreset={handleCreatePreset}
                onUpdatePreset={handleUpdatePreset}
                onDeletePreset={handleDeletePreset}
                onApplyPresetToDays={handleApplyPresetToDays}
              />
            ) : (
              <RoutineView
                weeklyRoutines={weeklyRoutines}
                savedRoutines={savedRoutines}
                weekStartDay={weekStartDay}
                bodyParts={bodyParts}
                bodyPartColors={bodyPartColors}
                equipmentColors={equipmentColors}
                cardioColor={cardioColor}
                exercises={exercises}
                cardioExercises={cardioExercises}
                isDark={isDark}
                onAddDayItem={handleAddDayItem}
                onUpdateDayItem={handleUpdateDayItem}
                onDeleteDayItem={handleDeleteDayItem}
                onMoveDayItem={handleMoveDayItem}
                onSaveRoutinePreset={handleSaveRoutinePreset}
                onApplyPresetToDay={handleApplyPresetToDay}
                onDeletePreset={handleDeletePreset}
                onOpenSavedRoutines={() => {
                  setRoutineScreen('saved');
                  window.scrollTo({ top: 0 });
                }}
              />
            )
          ) : activeTab === 'analysis' ? (
            analysisWorkoutView && activeAnalysisExercise ? (
              <WorkoutLogView
                key={`analysis_s_${analysisWorkoutView.dateKey}_${analysisWorkoutView.exerciseId}`}
                dateKey={analysisWorkoutView.dateKey}
                exercise={activeAnalysisExercise}
                equipmentColors={equipmentColors}
                isDark={isDark}
                allSetsForExercise={workoutSets.filter(
                  (s) => s.exerciseId === activeAnalysisExercise.id
                )}
                pinnedMemo={pinnedMemos[activeAnalysisExercise.id] || ''}
                backLabel={
                  analysisSubScreen === 'monthlyMemos'
                    ? '월별 메모기록으로 돌아가기'
                    : '분석으로 돌아가기'
                }
                onBack={handleBackFromAnalysisLog}
                onSaveExerciseDaySets={handleSaveExerciseDaySets}
                onSavePinnedMemo={handleSavePinnedMemo}
              />
            ) : analysisCardioView && activeAnalysisCardioExercise ? (
              <CardioLogView
                key={`analysis_c_${analysisCardioView.dateKey}_${analysisCardioView.logId || 'new'}`}
                dateKey={analysisCardioView.dateKey}
                exercise={activeAnalysisCardioExercise}
                cardioColor={cardioColor}
                isDark={isDark}
                allLogsForExercise={cardioLogs.filter(
                  (l) => l.exerciseId === activeAnalysisCardioExercise.id
                )}
                editingLogId={analysisCardioView.logId}
                pinnedMemo={cardioPinnedMemos[activeAnalysisCardioExercise.id] || ''}
                fieldPrefs={getFieldPrefsForExercise(
                  activeAnalysisCardioExercise.id,
                  cardioFieldPrefs
                )}
                backLabel={
                  analysisSubScreen === 'monthlyMemos'
                    ? '월별 메모기록으로 돌아가기'
                    : '분석으로 돌아가기'
                }
                onBack={handleBackFromAnalysisCardioLog}
                onSaveCardioLog={handleSaveCardioLog}
                onSavePinnedMemo={handleSaveCardioPinnedMemo}
                onUpdateFieldPrefs={handleUpdateCardioFieldPrefs}
              />
            ) : analysisSubScreen === 'monthlyMemos' ? (
              <MonthlyMemoView
                mode={analysisMode}
                onChangeMode={setAnalysisMode}
                bodyParts={bodyParts}
                bodyPartColors={bodyPartColors}
                equipmentColors={equipmentColors}
                cardioColor={cardioColor}
                isDark={isDark}
                exercises={exercises}
                cardioExercises={cardioExercises}
                workoutSets={workoutSets}
                cardioLogs={cardioLogs}
                selectedPart={analysisPart}
                selectedExerciseId={analysisExerciseId}
                selectedCardioId={analysisCardioId}
                currentMonth={analysisMemoMonth}
                onChangeMonth={setAnalysisMemoMonth}
                onChangePart={(part) => {
                  setAnalysisPart(part);
                  setAnalysisExerciseId('ALL');
                }}
                onChangeExerciseId={setAnalysisExerciseId}
                onChangeCardioId={setAnalysisCardioId}
                onBack={handleBackFromMonthlyMemos}
                onOpenMemoRecord={handleOpenHistoryRecord}
                onOpenCardioMemoRecord={handleOpenCardioHistoryRecord}
              />
            ) : (
              <AnalysisView
                todayKey={todayKey}
                mode={analysisMode}
                onChangeMode={setAnalysisMode}
                bodyParts={bodyParts}
                bodyPartColors={bodyPartColors}
                equipmentColors={equipmentColors}
                cardioColor={cardioColor}
                isDark={isDark}
                exercises={exercises}
                cardioExercises={cardioExercises}
                workoutSets={workoutSets}
                cardioLogs={cardioLogs}
                selectedPart={analysisPart}
                selectedExerciseId={analysisExerciseId}
                selectedCardioId={analysisCardioId}
                period={analysisPeriod}
                onChangePart={(part) => {
                  setAnalysisPart(part);
                  setAnalysisExerciseId('ALL');
                }}
                onChangeExerciseId={setAnalysisExerciseId}
                onChangeCardioId={setAnalysisCardioId}
                onChangePeriod={setAnalysisPeriod}
                onOpenHistoryRecord={handleOpenHistoryRecord}
                onOpenCardioHistoryRecord={handleOpenCardioHistoryRecord}
                onOpenMonthlyMemos={handleOpenMonthlyMemos}
              />
            )
          ) : (
            <>
              {homeScreen === 'calendar' && (
                <HomeCalendarView
                  todayKey={todayKey}
                  currentMonth={currentMonth}
                  onChangeMonth={setCurrentMonth}
                  weekStartDay={weekStartDay}
                  isDark={isDark}
                  bodyParts={bodyParts}
                  bodyPartColors={bodyPartColors}
                  equipmentColors={equipmentColors}
                  cardioColor={cardioColor}
                  exercises={exercises}
                  cardioExercises={cardioExercises}
                  workoutSets={workoutSets}
                  cardioLogs={cardioLogs}
                  onSelectDate={(dateKey) => {
                    setSelectedDate(dateKey);
                    setHomeScreen('dateDetail');
                    window.scrollTo({ top: 0 });
                  }}
                  onAddToday={() => {
                    setSelectedDate(todayKey);
                    setHomeScreen('exercisePicker');
                    window.scrollTo({ top: 0 });
                  }}
                  onOpenExerciseFromToday={(dateKey, exerciseId) => {
                    setSelectedDate(dateKey);
                    setActiveExerciseId(exerciseId);
                    setHomeScreen('workoutLog');
                    window.scrollTo({ top: 0 });
                  }}
                  onOpenCardioFromToday={(dateKey, cardioExId, logId) => {
                    setSelectedDate(dateKey);
                    setActiveCardioId(cardioExId);
                    setActiveCardioLogId(logId);
                    setHomeScreen('cardioLog');
                    window.scrollTo({ top: 0 });
                  }}
                />
              )}

              {homeScreen === 'dateDetail' && (
                <DateDetailView
                  dateKey={selectedDate}
                  exercises={exercises}
                  cardioExercises={cardioExercises}
                  bodyPartColors={bodyPartColors}
                  equipmentColors={equipmentColors}
                  cardioColor={cardioColor}
                  isDark={isDark}
                  workoutSets={workoutSets}
                  cardioLogs={cardioLogs}
                  onBack={() => {
                    setHomeScreen('calendar');
                    window.scrollTo({ top: 0 });
                  }}
                  onOpenExercisePicker={() => {
                    setHomeScreen('exercisePicker');
                    window.scrollTo({ top: 0 });
                  }}
                  onOpenWorkoutLog={(exerciseId) => {
                    setActiveExerciseId(exerciseId);
                    setHomeScreen('workoutLog');
                    window.scrollTo({ top: 0 });
                  }}
                  onOpenCardioLog={(cardioExId, logId) => {
                    setActiveCardioId(cardioExId);
                    setActiveCardioLogId(logId);
                    setHomeScreen('cardioLog');
                    window.scrollTo({ top: 0 });
                  }}
                  onDeleteSet={handleDeleteSingleSet}
                  onDeleteCardioLog={handleDeleteCardioLog}
                  onDeleteAllForDate={handleDeleteAllForDate}
                />
              )}

              {homeScreen === 'exercisePicker' && (
                <ExercisePickerView
                  selectedDate={selectedDate}
                  mode={pickerMode}
                  onChangeMode={setPickerMode}
                  weekStartDay={weekStartDay}
                  weeklyRoutines={weeklyRoutines}
                  bodyParts={bodyParts}
                  bodyPartColors={bodyPartColors}
                  equipmentColors={equipmentColors}
                  cardioColor={cardioColor}
                  exercises={exercises}
                  cardioExercises={cardioExercises}
                  isDark={isDark}
                  hasExistingOnDate={hasExistingOnSelectedDate}
                  onBack={() => {
                    setHomeScreen('dateDetail');
                    window.scrollTo({ top: 0 });
                  }}
                  onOpenAddExercise={() => {
                    setHomeScreen('addExercise');
                    window.scrollTo({ top: 0 });
                  }}
                  onSelectExercise={(exerciseId) => {
                    setActiveExerciseId(exerciseId);
                    setHomeScreen('workoutLog');
                    window.scrollTo({ top: 0 });
                  }}
                  onSelectCardioExercise={(cardioExId) => {
                    setActiveCardioId(cardioExId);
                    setActiveCardioLogId(null);
                    setHomeScreen('cardioLog');
                    window.scrollTo({ top: 0 });
                  }}
                  onReorderExercisesInPart={handleReorderExercisesInPart}
                  onReorderCardioExercises={handleReorderCardioExercises}
                  onLoadRoutineToDate={handleLoadRoutineToDate}
                />
              )}

              {homeScreen === 'addExercise' && (
                <AddExerciseView
                  initialMode={pickerMode}
                  bodyParts={bodyParts}
                  bodyPartColors={bodyPartColors}
                  equipmentColors={equipmentColors}
                  isDark={isDark}
                  exercises={exercises}
                  cardioExercises={cardioExercises}
                  onBack={() => {
                    setHomeScreen('exercisePicker');
                    window.scrollTo({ top: 0 });
                  }}
                  onAddExercise={(payload) => {
                    handleCreateExercise(payload);
                    setPickerMode('strength');
                    setHomeScreen('exercisePicker');
                  }}
                  onAddCardioExercise={(name) => {
                    handleCreateCardioExercise(name);
                    setPickerMode('cardio');
                    setHomeScreen('exercisePicker');
                  }}
                />
              )}

              {homeScreen === 'workoutLog' && activeExercise && (
                <WorkoutLogView
                  key={`home_s_${selectedDate}_${activeExercise.id}`}
                  dateKey={selectedDate}
                  exercise={activeExercise}
                  equipmentColors={equipmentColors}
                  isDark={isDark}
                  allSetsForExercise={workoutSets.filter(
                    (s) => s.exerciseId === activeExercise.id
                  )}
                  pinnedMemo={pinnedMemos[activeExercise.id] || ''}
                  backLabel="뒤로 가기"
                  onBack={() => {
                    setHomeScreen('dateDetail');
                    window.scrollTo({ top: 0 });
                  }}
                  onSaveExerciseDaySets={handleSaveExerciseDaySets}
                  onSavePinnedMemo={handleSavePinnedMemo}
                />
              )}

              {homeScreen === 'cardioLog' && activeCardioExercise && (
                <CardioLogView
                  key={`home_c_${selectedDate}_${activeCardioExercise.id}_${activeCardioLogId || 'new'}`}
                  dateKey={selectedDate}
                  exercise={activeCardioExercise}
                  cardioColor={cardioColor}
                  isDark={isDark}
                  allLogsForExercise={cardioLogs.filter(
                    (l) => l.exerciseId === activeCardioExercise.id
                  )}
                  editingLogId={activeCardioLogId}
                  pinnedMemo={cardioPinnedMemos[activeCardioExercise.id] || ''}
                  fieldPrefs={getFieldPrefsForExercise(
                    activeCardioExercise.id,
                    cardioFieldPrefs
                  )}
                  backLabel="뒤로 가기"
                  onBack={() => {
                    setHomeScreen('dateDetail');
                    window.scrollTo({ top: 0 });
                  }}
                  onSaveCardioLog={handleSaveCardioLog}
                  onSavePinnedMemo={handleSaveCardioPinnedMemo}
                  onUpdateFieldPrefs={handleUpdateCardioFieldPrefs}
                />
              )}
            </>
          )}

          {toast && (
            <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-40 px-4 w-full max-w-md flex justify-center pointer-events-none">
              <div className="pointer-events-auto inline-flex items-center gap-3 px-4 py-2.5 rounded-full bg-stone-900 text-white text-xs font-medium shadow-lg">
                <span>{toast.message}</span>
                {toast.onUndo && (
                  <button
                    type="button"
                    onClick={() => {
                      const undoFn = toast.onUndo;
                      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
                      setToast(null);
                      undoFn();
                    }}
                    className="text-amber-300 font-bold"
                  >
                    되돌리기
                  </button>
                )}
              </div>
            </div>
          )}

          {/* 하단 고정 4탭 바 (1. 홈 / 2. 루틴 / 3. 분석 / 4. 설정) */}
          <nav
            className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white/95 backdrop-blur-sm border-t border-stone-200 z-30"
            style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
          >
            <div className="grid grid-cols-4 h-16">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('home');
                  setAnalysisWorkoutView(null);
                  setAnalysisCardioView(null);
                  window.scrollTo({ top: 0 });
                }}
                className={`flex flex-col items-center justify-center gap-1 transition-colors ${
                  activeTab === 'home' ? 'text-stone-900' : 'text-stone-400'
                }`}
              >
                <Calendar
                  className="w-5 h-5"
                  strokeWidth={activeTab === 'home' ? 2.4 : 1.8}
                />
                <span className={`text-[11px] ${activeTab === 'home' ? 'font-bold' : 'font-medium'}`}>
                  홈
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (activeTab === 'routine') {
                    setRoutineScreen('main');
                  } else {
                    setActiveTab('routine');
                  }
                  setAnalysisWorkoutView(null);
                  setAnalysisCardioView(null);
                  window.scrollTo({ top: 0 });
                }}
                className={`flex flex-col items-center justify-center gap-1 transition-colors ${
                  activeTab === 'routine' ? 'text-stone-900' : 'text-stone-400'
                }`}
              >
                <Repeat
                  className="w-5 h-5"
                  strokeWidth={activeTab === 'routine' ? 2.4 : 1.8}
                />
                <span
                  className={`text-[11px] ${activeTab === 'routine' ? 'font-bold' : 'font-medium'}`}
                >
                  루틴
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (activeTab === 'analysis') {
                    setAnalysisWorkoutView(null);
                    setAnalysisCardioView(null);
                    setAnalysisSubScreen('main');
                  } else {
                    setActiveTab('analysis');
                  }
                  if (!bodyParts.includes(analysisPart) && bodyParts.length > 0) {
                    setAnalysisPart(bodyParts[0]);
                  }
                  window.scrollTo({ top: 0 });
                }}
                className={`flex flex-col items-center justify-center gap-1 transition-colors ${
                  activeTab === 'analysis' ? 'text-stone-900' : 'text-stone-400'
                }`}
              >
                <BarChart2
                  className="w-5 h-5"
                  strokeWidth={activeTab === 'analysis' ? 2.4 : 1.8}
                />
                <span
                  className={`text-[11px] ${activeTab === 'analysis' ? 'font-bold' : 'font-medium'}`}
                >
                  분석
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (activeTab === 'settings') {
                    setSettingsScreen('main');
                  } else {
                    setActiveTab('settings');
                  }
                  setAnalysisWorkoutView(null);
                  setAnalysisCardioView(null);
                  window.scrollTo({ top: 0 });
                }}
                className={`flex flex-col items-center justify-center gap-1 transition-colors ${
                  activeTab === 'settings' ? 'text-stone-900' : 'text-stone-400'
                }`}
              >
                <Settings
                  className="w-5 h-5"
                  strokeWidth={activeTab === 'settings' ? 2.4 : 1.8}
                />
                <span
                  className={`text-[11px] ${activeTab === 'settings' ? 'font-bold' : 'font-medium'}`}
                >
                  설정
                </span>
              </button>
            </div>
          </nav>
        </div>
      </div>
    </AppErrorBoundary>
  );
}