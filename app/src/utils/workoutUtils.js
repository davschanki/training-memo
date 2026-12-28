import {
  PRESET_PART_COLORS,
  EQUIPMENT_META,
  CARDIO_ZONE_META,
  INITIAL_CARDIO_COLOR,
  DEFAULT_BODY_FIELD_ORDER,
  CARDIO_BASE_META,
  WEEKDAY_LABELS,
} from '../constants/tokens';

// ============================================================================
// 유틸리티 함수
// ============================================================================

export function loadFromStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 저장 공간 부족·사생활 보호 모드 예외 무시
  }
}

export function getDateKey(dateObj = new Date()) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function shiftDateKey(dateKey, deltaDays) {
  const d = parseDateKey(dateKey);
  d.setDate(d.getDate() + deltaDays);
  return getDateKey(d);
}

export function formatKoreanDate(dateKey) {
  if (!dateKey) return '';
  const [y, m, d] = dateKey.split('-');
  return `${y}년 ${m}월 ${d}일`;
}

export function formatKoreanDateWithDay(dateKey) {
  if (!dateKey) return '';
  const d = parseDateKey(dateKey);
  return `${formatKoreanDate(dateKey)} (${WEEKDAY_LABELS[d.getDay()]})`;
}

export function formatShortDate(dateKey) {
  if (!dateKey) return '';
  const [, m, d] = dateKey.split('-');
  return `${Number(m)}/${Number(d)}`;
}

export function formatDuration(totalMinutes) {
  const mins = Number(totalMinutes);
  if (!Number.isFinite(mins) || mins <= 0) return '';
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  if (h > 0 && m > 0) return `${h}시간 ${m}분`;
  if (h > 0) return `${h}시간`;
  return `${m}분`;
}

export function splitDuration(totalMinutes) {
  const mins = Number(totalMinutes);
  if (!Number.isFinite(mins) || mins <= 0) return { hours: '', minutes: '' };
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  return {
    hours: h > 0 ? String(h) : '',
    minutes: m > 0 ? String(m) : h > 0 ? '0' : '',
  };
}

export function combineDuration(hoursStr, minutesStr) {
  const h = hoursStr === '' ? 0 : Math.max(0, Math.floor(Number(hoursStr) || 0));
  const m = minutesStr === '' ? 0 : Math.max(0, Math.floor(Number(minutesStr) || 0));
  if (hoursStr === '' && minutesStr === '') return null;
  const total = h * 60 + m;
  return total > 0 ? total : null;
}

export function isDurationExercise(exercise) {
  return exercise?.trackingType === 'duration';
}

export function formatDurationSeconds(totalSeconds) {
  const sec = Number(totalSeconds);
  if (!Number.isFinite(sec) || sec <= 0) return '';
  const rounded = Math.round(sec);
  const m = Math.floor(rounded / 60);
  const s = rounded % 60;
  if (m > 0 && s > 0) return `${m}분 ${s}초`;
  if (m > 0) return `${m}분`;
  return `${s}초`;
}

export function splitDurationSeconds(totalSeconds) {
  const sec = Number(totalSeconds);
  if (!Number.isFinite(sec) || sec <= 0) return { minutes: '', seconds: '' };
  const rounded = Math.round(sec);
  const m = Math.floor(rounded / 60);
  const s = rounded % 60;
  return {
    minutes: m > 0 ? String(m) : '',
    seconds: s > 0 ? String(s) : '',
  };
}

export function combineDurationSeconds(minutesStr, secondsStr) {
  const cleanM = String(minutesStr ?? '').trim();
  const cleanS = String(secondsStr ?? '').trim();
  if (cleanM === '' && cleanS === '') return null;
  const m = cleanM === '' ? 0 : Math.max(0, Math.floor(Number(cleanM) || 0));
  const s = cleanS === '' ? 0 : Math.max(0, Math.floor(Number(cleanS) || 0));
  const total = m * 60 + s;
  return total > 0 ? total : null;
}

// 오코너(O'Conner) 공식: 1RM = 무게 × (1 + 횟수 / 40), 1회는 입력 무게 그대로
export function calculate1RM(weight, reps) {
  if (weight === null || weight === undefined || weight === '') return null;
  if (reps === null || reps === undefined || reps === '') return null;
  const w = Number(weight);
  const r = Number(reps);
  if (!Number.isFinite(w) || !Number.isFinite(r) || w <= 0 || r <= 0) return null;
  if (r === 1) return w;
  return w * (1 + r / 40);
}

// 루틴에서 불러온 공란 세트와 실제 수행된 세트를 구분
export function isSetRecorded(s) {
  if (!s) return false;
  const hasWeight =
    s.weight !== null && s.weight !== undefined && s.weight !== '' && Number(s.weight) > 0;
  const hasReps =
    s.reps !== null && s.reps !== undefined && s.reps !== '' && Number(s.reps) > 0;
  const hasDuration =
    s.durationSeconds !== null &&
    s.durationSeconds !== undefined &&
    s.durationSeconds !== '' &&
    Number(s.durationSeconds) > 0;
  const hasMemo = Boolean(s.memo && s.memo.trim());
  return hasWeight || hasReps || hasDuration || hasMemo;
}

export function isCardioLogRecorded(log) {
  if (!log) return false;
  return (
    (log.durationMinutes !== null && Number(log.durationMinutes) > 0) ||
    (log.distanceKm !== null && Number(log.distanceKm) > 0) ||
    (log.avgHr !== null && Number(log.avgHr) > 0) ||
    (log.calories !== null && Number(log.calories) > 0) ||
    Boolean(log.memo && log.memo.trim())
  );
}

export function formatKoreanDateNoPadWithDay(dateKey) {
  if (!dateKey) return '';
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return '';
  const dateObj = new Date(y, m - 1, d);
  return `${y}년 ${m}월 ${d}일 (${WEEKDAY_LABELS[dateObj.getDay()]})`;
}

export function isBodyLogRecorded(log) {
  if (!log || typeof log !== 'object') return false;
  const numericFields = ['weight', 'waist', 'hrv', 'intakeKcal', 'proteinG', 'activeKcal'];
  const hasMetric = numericFields.some(
    (key) =>
      log[key] !== null &&
      log[key] !== undefined &&
      log[key] !== '' &&
      Number.isFinite(Number(log[key]))
  );
  const hasMemo = Boolean(typeof log.memo === 'string' && log.memo.trim());
  return hasMetric || hasMemo;
}

export function computeBodyMetrics(log, fallbackBaseBmr = null) {
  const toFiniteOrNull = (val) => {
    if (val === null || val === undefined || val === '') return null;
    const n = Number(val);
    return Number.isFinite(n) ? n : null;
  };

  const snapshotBmr = toFiniteOrNull(log?.bmrSnapshot);
  const fallbackBmr = toFiniteOrNull(fallbackBaseBmr);
  const effectiveBmr = snapshotBmr !== null ? snapshotBmr : fallbackBmr;
  const isSnapshot = snapshotBmr !== null;

  const intakeKcal = toFiniteOrNull(log?.intakeKcal);
  const activeKcal = toFiniteOrNull(log?.activeKcal);
  const tef = intakeKcal !== null ? Math.round(intakeKcal * 0.1) : null;
  const bmrPlusTef = effectiveBmr !== null && tef !== null ? effectiveBmr + tef : null;
  const totalBurn = bmrPlusTef !== null && activeKcal !== null ? bmrPlusTef + activeKcal : null;
  const deficit = totalBurn !== null && intakeKcal !== null ? totalBurn - intakeKcal : null;

  return {
    effectiveBmr,
    isSnapshot,
    intakeKcal,
    activeKcal,
    tef,
    bmrPlusTef,
    totalBurn,
    deficit,
  };
}

export function normalizeBodyFieldOrder(order) {
  if (!Array.isArray(order)) return [...DEFAULT_BODY_FIELD_ORDER];
  const validSet = new Set(DEFAULT_BODY_FIELD_ORDER);
  const seen = new Set();
  const next = [];
  for (const key of order) {
    if (typeof key === 'string' && validSet.has(key) && !seen.has(key)) {
      seen.add(key);
      next.push(key);
    }
  }
  for (const key of DEFAULT_BODY_FIELD_ORDER) {
    if (!seen.has(key)) next.push(key);
  }
  return next;
}

export function formatNumber(num, decimals = 0) {
  if (!Number.isFinite(num)) return '-';
  return num.toLocaleString('ko-KR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function getBodyPartHexColor(bodyPart, partColors) {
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

export function hexToRgb(hex) {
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

export function mixHex(hex, targetRgb, ratio) {
  const { r, g, b } = hexToRgb(hex);
  const nr = Math.round(r * (1 - ratio) + targetRgb.r * ratio);
  const ng = Math.round(g * (1 - ratio) + targetRgb.g * ratio);
  const nb = Math.round(b * (1 - ratio) + targetRgb.b * ratio);
  return `#${[nr, ng, nb]
    .map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0'))
    .join('')}`;
}

export function buildColorStyleFromHex(hex, baseMeta, isDark = false) {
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

export function getEquipmentStyle(equipment, equipmentColors, isDark = false) {
  const baseMeta = EQUIPMENT_META[equipment] || EQUIPMENT_META.barbell;
  const customHex = equipmentColors && equipmentColors[baseMeta.key];
  return buildColorStyleFromHex(customHex, baseMeta, isDark);
}

export function getCardioStyle(cardioColor, isDark = false) {
  return buildColorStyleFromHex(cardioColor || INITIAL_CARDIO_COLOR, CARDIO_BASE_META, isDark);
}

export function getCardioZoneStyle(zoneKey, isDark = false) {
  if (!zoneKey || !CARDIO_ZONE_META[zoneKey]) return null;
  return buildColorStyleFromHex(null, CARDIO_ZONE_META[zoneKey], isDark);
}

export function getEffectiveCardioZone(log, exercise) {
  if (log && log.zone !== undefined) {
    return log.zone && CARDIO_ZONE_META[log.zone] ? log.zone : null;
  }
  return exercise?.zone && CARDIO_ZONE_META[exercise.zone] ? exercise.zone : null;
}

export function formatSetMetricShort(set, exercise) {
  if (isDurationExercise(exercise)) {
    return formatDurationSeconds(set?.durationSeconds) || '-';
  }
  return `${formatWeightDisplay(set?.weight, exercise?.equipment)}×${set?.reps ?? '-'}`;
}

export function getOrderedWeekdays(weekStartDay = 1) {
  return Array.from({ length: 7 }, (_, i) => (weekStartDay + i) % 7);
}

export function generateId(prefix = 'id') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function formatWeightDisplay(weight, equipment) {
  if (weight === null || weight === undefined || weight === '') return '-';
  const w = Number(weight) || 0;
  if (w === 0 && equipment === 'bodyweight') return '맨몸';
  return `${formatNumber(w, w % 1 ? 1 : 0)}kg`;
}

export function formatCardioMetricsList(log) {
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

export function getFieldPrefsForExercise(exerciseId, cardioFieldPrefs) {
  const stored = cardioFieldPrefs && cardioFieldPrefs[exerciseId];
  return {
    duration: stored?.duration !== false,
    distance: stored?.distance !== false,
    avgHr: stored?.avgHr !== false,
    calories: stored?.calories !== false,
  };
}

export function createEmptyWeeklyDays() {
  return { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
}

export function normalizeWeeklyDays(rawDays) {
  const days = createEmptyWeeklyDays();
  if (!rawDays || typeof rawDays !== 'object' || Array.isArray(rawDays)) return days;
  for (let dow = 0; dow <= 6; dow += 1) {
    const raw = rawDays[dow] ?? rawDays[String(dow)];
    if (Array.isArray(raw)) {
      days[dow] = raw.filter((it) => it && typeof it === 'object');
    }
  }
  return days;
}

export function normalizeSavedRoutine(preset) {
  if (!preset || typeof preset !== 'object') return null;
  if (preset.days && typeof preset.days === 'object' && !Array.isArray(preset.days)) {
    return {
      id: preset.id,
      name: preset.name || '',
      days: normalizeWeeklyDays(preset.days),
    };
  }
  // 기존 단일 요일 저장 루틴(items 배열) 하위 호환 마이그레이션 (월요일에 배치)
  const days = createEmptyWeeklyDays();
  if (Array.isArray(preset.items)) {
    days[1] = preset.items.filter((it) => it && typeof it === 'object');
  }
  return {
    id: preset.id,
    name: preset.name || '',
    days,
  };
}

export function normalizeSavedRoutinesList(list) {
  if (!Array.isArray(list)) return [];
  return list.map(normalizeSavedRoutine).filter(Boolean);
}
