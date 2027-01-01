import {
  INITIAL_EQUIPMENT_COLORS,
  INITIAL_CARDIO_COLOR,
  INITIAL_BODY_BAR_COLOR,
  DEFAULT_BODY_SETTINGS,
} from '../constants/tokens';
import {
  isBodyLogRecorded,
  normalizeBodyFieldOrder,
  isUnilateralSet,
  normalizeUnilateralSide,
} from './workoutUtils';

export const BACKUP_SCHEMA_VERSION = 2;

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isValidString(value) {
  return typeof value === 'string';
}

function isValidNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function normalizeOptionalNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

export function formatBackupFilename(dateObj = new Date()) {
  const d = dateObj instanceof Date && !Number.isNaN(dateObj.getTime()) ? dateObj : new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `training-memo-backup-${yyyy}${mm}${dd}-${hh}${min}.json`;
}

export function formatExportedAtKorean(isoString) {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return String(isoString || '');
  const yyyy = d.getFullYear();
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}년 ${m}월 ${day}일 ${hh}:${min}`;
}

export function buildBackupPayload({
  bodyParts,
  partColors,
  equipmentColors,
  cardioColor,
  exercises,
  cardioExercises,
  sets,
  cardioLogs,
  pinnedMemos,
  cardioPinnedMemos,
  cardioFieldPrefs,
  weeklyRoutines,
  savedRoutines,
  bodyLogs,
  bodyPinnedMemo,
  bodySettings,
  theme,
  weekStartDay,
}) {
  return {
    app: 'training-memo',
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data: {
      bodyParts,
      partColors,
      equipmentColors,
      cardioColor,
      exercises,
      cardioExercises,
      sets,
      cardioLogs,
      pinnedMemos,
      cardioPinnedMemos,
      cardioFieldPrefs,
      weeklyRoutines,
      savedRoutines,
      bodyLogs: isPlainObject(bodyLogs) ? bodyLogs : {},
      bodyPinnedMemo: isValidString(bodyPinnedMemo) ? bodyPinnedMemo : '',
      bodySettings: isPlainObject(bodySettings)
        ? {
            baseBmr: normalizeOptionalNumber(bodySettings.baseBmr),
            barColor: isValidNonEmptyString(bodySettings.barColor)
              ? bodySettings.barColor
              : INITIAL_BODY_BAR_COLOR,
            fieldOrder: normalizeBodyFieldOrder(bodySettings.fieldOrder),
          }
        : { ...DEFAULT_BODY_SETTINGS },
      theme,
      weekStartDay,
    },
  };
}

export async function exportBackupFile(payload) {
  const jsonText = JSON.stringify(payload, null, 2);
  const filename = formatBackupFilename(new Date(payload.exportedAt));
  const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });

  const isIOS =
    typeof navigator !== 'undefined' &&
    (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

  if (isIOS && typeof File !== 'undefined' && typeof navigator.share === 'function') {
    const file = new File([blob], filename, { type: 'application/json' });
    const canShareFiles =
      typeof navigator.canShare !== 'function' || navigator.canShare({ files: [file] });
    if (canShareFiles) {
      try {
        await navigator.share({ files: [file], title: filename });
        return { method: 'share', filename };
      } catch (err) {
        if (err && err.name === 'AbortError') {
          return { method: 'cancelled', filename };
        }
        // 공유 시트 미지원·예외 시 다운로드 방식으로 폴백
      }
    }
  }

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return { method: 'download', filename };
}

export function parseAndValidateBackup(rawText) {
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: '올바른 JSON 파일이 아닙니다.' };
  }

  if (!isPlainObject(parsed)) {
    return { ok: false, error: '백업 파일 형식이 올바르지 않습니다.' };
  }

  if (
    typeof parsed.schemaVersion !== 'number' ||
    !Number.isInteger(parsed.schemaVersion) ||
    parsed.schemaVersion < 1
  ) {
    return { ok: false, error: '백업 버전 정보(schemaVersion)가 올바르지 않습니다.' };
  }

  if (parsed.schemaVersion > BACKUP_SCHEMA_VERSION) {
    return {
      ok: false,
      error: '지원하지 않는 백업 버전입니다. 최신 버전의 앱에서 불러와 주세요.',
    };
  }

  if (!isValidNonEmptyString(parsed.exportedAt) || Number.isNaN(new Date(parsed.exportedAt).getTime())) {
    return { ok: false, error: '백업 저장 시각(exportedAt) 정보가 올바르지 않습니다.' };
  }

  const { data } = parsed;
  if (!isPlainObject(data)) {
    return { ok: false, error: '백업 데이터(data) 항목이 누락되었거나 올바르지 않습니다.' };
  }

  if (!Array.isArray(data.bodyParts) || !data.bodyParts.every(isValidNonEmptyString)) {
    return { ok: false, error: '부위 목록(bodyParts) 형식이 올바르지 않습니다.' };
  }

  if (
    !Array.isArray(data.exercises) ||
    !data.exercises.every(
      (ex) =>
        isPlainObject(ex) &&
        isValidString(ex.id) &&
        isValidString(ex.bodyPart) &&
        isValidString(ex.name)
    )
  ) {
    return { ok: false, error: '근력 종목 목록(exercises) 형식이 올바르지 않습니다.' };
  }

  if (
    !Array.isArray(data.cardioExercises) ||
    !data.cardioExercises.every(
      (ex) => isPlainObject(ex) && isValidString(ex.id) && isValidString(ex.name)
    )
  ) {
    return { ok: false, error: '유산소 종목 목록(cardioExercises) 형식이 올바르지 않습니다.' };
  }

  if (
    !Array.isArray(data.sets) ||
    !data.sets.every(
      (s) =>
        isPlainObject(s) &&
        isValidString(s.id) &&
        isValidString(s.date) &&
        isValidString(s.exerciseId)
    )
  ) {
    return { ok: false, error: '근력 세트 기록(sets) 형식이 올바르지 않습니다.' };
  }

  if (
    !Array.isArray(data.cardioLogs) ||
    !data.cardioLogs.every(
      (l) =>
        isPlainObject(l) &&
        isValidString(l.id) &&
        isValidString(l.date) &&
        isValidString(l.exerciseId)
    )
  ) {
    return { ok: false, error: '유산소 기록(cardioLogs) 형식이 올바르지 않습니다.' };
  }

  if (!isPlainObject(data.weeklyRoutines)) {
    return { ok: false, error: '주간 루틴(weeklyRoutines) 형식이 올바르지 않습니다.' };
  }

  const normalizedWeeklyRoutines = {};
  for (let dow = 0; dow <= 6; dow += 1) {
    const rawDay = data.weeklyRoutines[dow] ?? data.weeklyRoutines[String(dow)];
    if (rawDay === undefined) {
      normalizedWeeklyRoutines[dow] = [];
    } else if (Array.isArray(rawDay) && rawDay.every(isPlainObject)) {
      normalizedWeeklyRoutines[dow] = rawDay;
    } else {
      return { ok: false, error: '주간 루틴(weeklyRoutines) 요일 항목이 올바르지 않습니다.' };
    }
  }

  if (!Array.isArray(data.savedRoutines)) {
    return { ok: false, error: '저장 루틴(savedRoutines) 형식이 올바르지 않습니다.' };
  }

  const normalizedSavedRoutines = [];
  for (const r of data.savedRoutines) {
    if (!isPlainObject(r) || !isValidString(r.id) || !isValidString(r.name)) {
      return { ok: false, error: '저장 루틴(savedRoutines) 형식이 올바르지 않습니다.' };
    }
    if (isPlainObject(r.days)) {
      const normalizedDays = {};
      for (let dow = 0; dow <= 6; dow += 1) {
        const rawDay = r.days[dow] ?? r.days[String(dow)];
        if (rawDay === undefined) {
          normalizedDays[dow] = [];
        } else if (Array.isArray(rawDay) && rawDay.every(isPlainObject)) {
          normalizedDays[dow] = rawDay;
        } else {
          return { ok: false, error: '저장 루틴(savedRoutines) 요일 항목이 올바르지 않습니다.' };
        }
      }
      normalizedSavedRoutines.push({ id: r.id, name: r.name, days: normalizedDays });
    } else if (Array.isArray(r.items) && r.items.every(isPlainObject)) {
      // 구버전 단일 요일 저장 루틴 백업 파일 호환
      const normalizedDays = { 0: [], 1: r.items, 2: [], 3: [], 4: [], 5: [], 6: [] };
      normalizedSavedRoutines.push({ id: r.id, name: r.name, days: normalizedDays });
    } else {
      return { ok: false, error: '저장 루틴(savedRoutines) 형식이 올바르지 않습니다.' };
    }
  }

  // 신체 기록·메모·설정은 선택 항목 (기존 v1 백업 파일 호환)
  const normalizedBodyLogs = {};
  if (data.bodyLogs !== undefined) {
    if (!isPlainObject(data.bodyLogs)) {
      return { ok: false, error: '신체 기록(bodyLogs) 형식이 올바르지 않습니다.' };
    }
    for (const [dateKey, entry] of Object.entries(data.bodyLogs)) {
      if (!isValidNonEmptyString(dateKey) || !isPlainObject(entry)) {
        return { ok: false, error: '신체 기록(bodyLogs) 항목 형식이 올바르지 않습니다.' };
      }
      const cleaned = {
        date: isValidNonEmptyString(entry.date) ? entry.date : dateKey,
        weight: normalizeOptionalNumber(entry.weight),
        waist: normalizeOptionalNumber(entry.waist),
        hrv: normalizeOptionalNumber(entry.hrv),
        intakeKcal: normalizeOptionalNumber(entry.intakeKcal),
        proteinG: normalizeOptionalNumber(entry.proteinG),
        activeKcal: normalizeOptionalNumber(entry.activeKcal),
        bmrSnapshot: normalizeOptionalNumber(entry.bmrSnapshot),
        memo: isValidString(entry.memo) ? entry.memo : '',
      };
      if (isBodyLogRecorded(cleaned)) {
        normalizedBodyLogs[dateKey] = cleaned;
      }
    }
  }

  if (data.bodyPinnedMemo !== undefined && !isValidString(data.bodyPinnedMemo)) {
    return { ok: false, error: '신체 고정 메모(bodyPinnedMemo) 형식이 올바르지 않습니다.' };
  }
  const normalizedBodyPinnedMemo = isValidString(data.bodyPinnedMemo) ? data.bodyPinnedMemo : '';

  if (data.bodySettings !== undefined && !isPlainObject(data.bodySettings)) {
    return { ok: false, error: '신체 설정(bodySettings) 형식이 올바르지 않습니다.' };
  }
  const rawBodySettings = isPlainObject(data.bodySettings) ? data.bodySettings : {};
  const rawBaseBmr = normalizeOptionalNumber(rawBodySettings.baseBmr);
  const normalizedBodySettings = {
    baseBmr: rawBaseBmr !== null && rawBaseBmr > 0 ? Math.round(rawBaseBmr) : null,
    barColor: isValidNonEmptyString(rawBodySettings.barColor)
      ? rawBodySettings.barColor
      : INITIAL_BODY_BAR_COLOR,
    fieldOrder: normalizeBodyFieldOrder(rawBodySettings.fieldOrder),
  };

  const normalizedExercises = data.exercises.map((ex) => ({
    ...ex,
    isUnilateral: Boolean(ex.isUnilateral),
  }));

  const normalizedSets = data.sets.map((s) => {
    if (isUnilateralSet(s)) {
      return {
        ...s,
        isUnilateral: true,
        left: normalizeUnilateralSide(s.left),
        right: normalizeUnilateralSide(s.right),
      };
    }
    return s;
  });

  const normalizedData = {
    bodyParts: data.bodyParts,
    partColors: isPlainObject(data.partColors) ? data.partColors : {},
    equipmentColors: {
      ...INITIAL_EQUIPMENT_COLORS,
      ...(isPlainObject(data.equipmentColors) ? data.equipmentColors : {}),
    },
    cardioColor: isValidNonEmptyString(data.cardioColor)
      ? data.cardioColor
      : INITIAL_CARDIO_COLOR,
    exercises: normalizedExercises,
    cardioExercises: data.cardioExercises,
    sets: normalizedSets,
    cardioLogs: data.cardioLogs,
    pinnedMemos: isPlainObject(data.pinnedMemos) ? data.pinnedMemos : {},
    cardioPinnedMemos: isPlainObject(data.cardioPinnedMemos) ? data.cardioPinnedMemos : {},
    cardioFieldPrefs: isPlainObject(data.cardioFieldPrefs) ? data.cardioFieldPrefs : {},
    weeklyRoutines: normalizedWeeklyRoutines,
    savedRoutines: normalizedSavedRoutines,
    bodyLogs: normalizedBodyLogs,
    bodyPinnedMemo: normalizedBodyPinnedMemo,
    bodySettings: normalizedBodySettings,
    theme: data.theme === 'dark' ? 'dark' : 'light',
    weekStartDay: data.weekStartDay === 0 ? 0 : 1,
  };

  return {
    ok: true,
    data: normalizedData,
    summary: {
      schemaVersion: parsed.schemaVersion,
      exportedAt: parsed.exportedAt,
      exportedAtLabel: formatExportedAtKorean(parsed.exportedAt),
      strengthSetCount: normalizedData.sets.length,
      cardioLogCount: normalizedData.cardioLogs.length,
      bodyLogCount: Object.keys(normalizedData.bodyLogs).length,
      exerciseCount: normalizedData.exercises.length,
      cardioExerciseCount: normalizedData.cardioExercises.length,
      savedRoutineCount: normalizedData.savedRoutines.length,
    },
  };
}
