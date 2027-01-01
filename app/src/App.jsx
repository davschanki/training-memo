import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Calendar,
  BarChart2,
  Settings,
  Repeat,
  ArrowLeft,
  PersonStanding,
  HeartPulse,
  CloudUpload,
  CloudDownload,
  X,
} from 'lucide-react';
import {
  STORAGE_KEYS,
  PRESET_PART_COLORS,
  INITIAL_EQUIPMENT_COLORS,
  INITIAL_CARDIO_COLOR,
  INITIAL_BODY_BAR_COLOR,
  DEFAULT_BODY_SETTINGS,
  WEEKDAY_LABELS,
} from './constants/tokens';
import {
  INITIAL_BODY_PARTS,
  INITIAL_PART_COLORS,
  INITIAL_EXERCISES,
  INITIAL_SETS,
  INITIAL_PINNED_MEMOS,
  INITIAL_CARDIO_EXERCISES,
  INITIAL_CARDIO_LOGS,
  INITIAL_CARDIO_PINNED_MEMOS,
  INITIAL_CARDIO_FIELD_PREFS,
  INITIAL_WEEKLY_ROUTINES,
  INITIAL_SAVED_ROUTINES,
} from './constants/initialData';
import {
  loadFromStorage,
  saveToStorage,
  getDateKey,
  parseDateKey,
  getBodyPartHexColor,
  generateId,
  getFieldPrefsForExercise,
  isBodyLogRecorded,
  normalizeBodyFieldOrder,
  normalizeWeeklyDays,
  normalizeSavedRoutinesList,
} from './utils/workoutUtils';
import { buildBackupPayload, exportBackupFile } from './utils/backupUtils';
import {
  loadGitHubSyncConfig,
  saveGitHubSyncConfig,
  clearGitHubSyncConfig,
  parseRepoSlug,
  normalizeFilePath,
  verifyGitHubRepo,
  fetchGitHubBackup,
  uploadGitHubBackup,
} from './utils/githubSyncUtils';
import { AppErrorBoundary, ConfirmModal } from './components/CommonComponents';
import HomeCalendarView from './views/HomeCalendarView';
import DateDetailView from './views/DateDetailView';
import ExercisePickerView from './views/ExercisePickerView';
import AddExerciseView from './views/AddExerciseView';
import WorkoutLogView from './views/WorkoutLogView';
import CardioLogView from './views/CardioLogView';
import BodyLogView from './views/BodyLogView';
import RoutineView from './views/RoutineView';
import SavedRoutinesView from './views/SavedRoutinesView';
import AnalysisView from './views/AnalysisView';
import MonthlyMemoView from './views/MonthlyMemoView';
import BodyAnalysisView from './views/BodyAnalysisView';
import BodyMonthlyMemoView from './views/BodyMonthlyMemoView';
import SettingsView from './views/SettingsView';

// ============================================================================
// 메인 App 컴포넌트
// ============================================================================

export default function App() {
  const [todayKey, setTodayKey] = useState(() => getDateKey(new Date()));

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
    normalizeSavedRoutinesList(loadFromStorage(STORAGE_KEYS.savedRoutines, INITIAL_SAVED_ROUTINES))
  );
  const [bodyLogs, setBodyLogs] = useState(() => {
    const saved = loadFromStorage(STORAGE_KEYS.bodyLogs, {});
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  });
  const [bodyPinnedMemo, setBodyPinnedMemo] = useState(() => {
    const saved = loadFromStorage(STORAGE_KEYS.bodyPinnedMemo, '');
    return typeof saved === 'string' ? saved : '';
  });
  const [bodySettings, setBodySettings] = useState(() => {
    const saved = loadFromStorage(STORAGE_KEYS.bodySettings, DEFAULT_BODY_SETTINGS);
    const baseBmr =
      saved &&
      saved.baseBmr !== null &&
      saved.baseBmr !== undefined &&
      saved.baseBmr !== '' &&
      Number.isFinite(Number(saved.baseBmr)) &&
      Number(saved.baseBmr) > 0
        ? Math.round(Number(saved.baseBmr))
        : null;
    const barColor =
      saved && typeof saved.barColor === 'string' && saved.barColor.trim()
        ? saved.barColor
        : INITIAL_BODY_BAR_COLOR;
    const fieldOrder = normalizeBodyFieldOrder(saved?.fieldOrder);
    return { baseBmr, barColor, fieldOrder };
  });
  const [theme, setTheme] = useState(() =>
    loadFromStorage(STORAGE_KEYS.theme, 'light') === 'dark' ? 'dark' : 'light'
  );
  const [weekStartDay, setWeekStartDay] = useState(() => {
    const saved = loadFromStorage(STORAGE_KEYS.weekStartDay, 1);
    return saved === 0 ? 0 : 1;
  });

  const isDark = theme === 'dark';

  // 내비게이션 상태 (홈 / 루틴 / 신체 / 운동분석 / 설정)
  const [activeTab, setActiveTab] = useState('home');
  const [homeScreen, setHomeScreen] = useState('calendar');
  const [dateDetailTab, setDateDetailTab] = useState('workout'); // 'workout' | 'body'
  const [homeBodyReturnScreen, setHomeBodyReturnScreen] = useState('calendar'); // 'calendar' | 'dateDetail'
  const [pickerMode, setPickerMode] = useState('strength');
  const [routineScreen, setRoutineScreen] = useState('main'); // 'main' | 'saved'
  const [settingsScreen, setSettingsScreen] = useState('main');

  const [currentMonth, setCurrentMonth] = useState(() => {
    const t = parseDateKey(todayKey);
    return new Date(t.getFullYear(), t.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [bodyTabDate, setBodyTabDate] = useState(todayKey);
  const [homeBodyDate, setHomeBodyDate] = useState(todayKey);
  const [activeExerciseId, setActiveExerciseId] = useState(null);
  const [activeCardioId, setActiveCardioId] = useState(null);
  const [activeCardioLogId, setActiveCardioLogId] = useState(null);

  // 분석 탭 상태 (듀얼 모드: 'training' | 'body')
  const [analysisMode, setAnalysisMode] = useState('training');
  const [trainingAnalysisMode, setTrainingAnalysisMode] = useState('strength');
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

  // 신체 분석 하위 상태
  const [bodyAnalysisPeriod, setBodyAnalysisPeriod] = useState('week');
  const [bodyAnalysisSubScreen, setBodyAnalysisSubScreen] = useState('main');
  const [bodyAnalysisMemoMonth, setBodyAnalysisMemoMonth] = useState(() => {
    const t = parseDateKey(todayKey);
    return new Date(t.getFullYear(), t.getMonth(), 1);
  });
  const [bodyAnalysisLogView, setBodyAnalysisLogView] = useState(null);
  const bodyAnalysisMainScrollRef = useRef(0);

  const [toast, setToast] = useState(null); // { message, onUndo? }
  const toastTimerRef = useRef(null);

  // GitHub 자동 백업·동기화 상태 (기기 전용 키 wt_memo_github_sync_config_v1에만 저장)
  const [githubSyncConfig, setGithubSyncConfig] = useState(() => loadGitHubSyncConfig());
  const [githubSyncStatus, setGithubSyncStatus] = useState({
    state: 'idle', // 'idle' | 'syncing' | 'synced' | 'error' | 'conflict' | 'auth_error'
    code: null,
    message: '',
    updatedAt: null,
  });
  const [pendingInitialSync, setPendingInitialSync] = useState(null); // { mode: 'initial' | 'conflict', remote }
  const [pendingRemoteUpdate, setPendingRemoteUpdate] = useState(null); // { sha, summary, data, source: 'auto' | 'manual' }

  const githubSyncConfigRef = useRef(githubSyncConfig);
  githubSyncConfigRef.current = githubSyncConfig;
  const autoUploadTimerRef = useRef(null);
  const isDataMountedRef = useRef(false);
  const suppressAutoUploadRef = useRef(false);
  const inFlightSyncRef = useRef(false);
  const dismissedRemoteShaRef = useRef(null);
  const lastForegroundCheckRef = useRef(0);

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
  useEffect(() => saveToStorage(STORAGE_KEYS.bodyLogs, bodyLogs), [bodyLogs]);
  useEffect(() => saveToStorage(STORAGE_KEYS.bodyPinnedMemo, bodyPinnedMemo), [bodyPinnedMemo]);
  useEffect(() => saveToStorage(STORAGE_KEYS.bodySettings, bodySettings), [bodySettings]);
  useEffect(() => saveToStorage(STORAGE_KEYS.theme, theme), [theme]);
  useEffect(() => saveToStorage(STORAGE_KEYS.weekStartDay, weekStartDay), [weekStartDay]);

  useEffect(() => {
    const syncToday = () => {
      const nextToday = getDateKey(new Date());
      setTodayKey((prevToday) => {
        if (prevToday === nextToday) return prevToday;
        setBodyTabDate((prevDate) => (prevDate === prevToday ? nextToday : prevDate));
        setHomeBodyDate((prevDate) => (prevDate === prevToday ? nextToday : prevDate));
        return nextToday;
      });
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') syncToday();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', syncToday);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', syncToday);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (autoUploadTimerRef.current) clearTimeout(autoUploadTimerRef.current);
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

  const handleCreateExercise = ({
    bodyPart,
    name,
    equipment,
    machineBrand,
    trackingType = 'weight',
    isUnilateral = false,
  }) => {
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
      {
        id: generateId('ex'),
        bodyPart,
        name,
        equipment,
        machineBrand: machineBrand || '',
        trackingType: trackingType === 'duration' ? 'duration' : 'weight',
        isUnilateral: Boolean(isUnilateral),
      },
    ]);
  };

  const handleUpdateExercise = (
    exerciseId,
    { bodyPart, name, equipment, machineBrand, trackingType = 'weight', isUnilateral = false }
  ) => {
    setExercises((prev) =>
      prev.map((ex) =>
        ex.id === exerciseId
          ? {
              ...ex,
              bodyPart,
              name,
              equipment,
              machineBrand: equipment === 'machine' ? machineBrand || '' : '',
              trackingType: trackingType === 'duration' ? 'duration' : 'weight',
              isUnilateral: Boolean(isUnilateral),
            }
          : ex
      )
    );
  };

  const handleCreateCardioExercise = (nameOrPayload) => {
    const payload =
      typeof nameOrPayload === 'string'
        ? { name: nameOrPayload, zone: null }
        : {
            name: nameOrPayload?.name || '',
            zone: nameOrPayload?.zone || null,
          };
    if (!payload.name.trim()) return;
    setCardioExercises((prev) => [
      ...prev,
      { id: generateId('cardio_ex'), name: payload.name.trim(), zone: payload.zone || null },
    ]);
  };

  const handleUpdateCardioExercise = (id, nameOrPayload) => {
    const payload =
      typeof nameOrPayload === 'string'
        ? { name: nameOrPayload, zone: undefined }
        : {
            name: nameOrPayload?.name || '',
            zone: nameOrPayload?.zone ?? null,
          };
    if (!payload.name.trim()) return;
    setCardioExercises((prev) =>
      prev.map((ex) =>
        ex.id === id
          ? {
              ...ex,
              name: payload.name.trim(),
              zone: payload.zone === undefined ? ex.zone || null : payload.zone || null,
            }
          : ex
      )
    );
  };

  const handleDeleteExercise = (exerciseId) => {
    const target = exercises.find((ex) => ex.id === exerciseId);
    setExercises((prev) => prev.filter((ex) => ex.id !== exerciseId));
    setWorkoutSets((prev) => prev.filter((s) => s.exerciseId !== exerciseId));
    setPinnedMemos((prev) => {
      if (!(exerciseId in prev)) return prev;
      const next = { ...prev };
      delete next[exerciseId];
      return next;
    });
    setWeeklyRoutines((prev) => {
      const next = {};
      for (const [dow, items] of Object.entries(prev)) {
        next[dow] = (items || []).filter(
          (it) => !(it.type === 'strength' && it.exerciseId === exerciseId)
        );
      }
      return next;
    });
    setSavedRoutines((prev) =>
      prev.map((preset) => {
        const nextDays = {};
        const srcDays = normalizeWeeklyDays(preset.days);
        for (let dow = 0; dow <= 6; dow += 1) {
          nextDays[dow] = srcDays[dow].filter(
            (it) => !(it.type === 'strength' && it.exerciseId === exerciseId)
          );
        }
        return { ...preset, days: nextDays };
      })
    );
    setActiveExerciseId((prev) => (prev === exerciseId ? null : prev));
    setAnalysisExerciseId((prev) => (prev === exerciseId ? 'ALL' : prev));
    setAnalysisWorkoutView((prev) => (prev?.exerciseId === exerciseId ? null : prev));
    if (target) {
      showToast(`'${target.name}' 종목을 삭제했습니다.`);
    }
  };

  const handleDeleteCardioExercise = (exerciseId) => {
    const target = cardioExercises.find((ex) => ex.id === exerciseId);
    setCardioExercises((prev) => prev.filter((ex) => ex.id !== exerciseId));
    setCardioLogs((prev) => prev.filter((l) => l.exerciseId !== exerciseId));
    setCardioPinnedMemos((prev) => {
      if (!(exerciseId in prev)) return prev;
      const next = { ...prev };
      delete next[exerciseId];
      return next;
    });
    setCardioFieldPrefs((prev) => {
      if (!(exerciseId in prev)) return prev;
      const next = { ...prev };
      delete next[exerciseId];
      return next;
    });
    setWeeklyRoutines((prev) => {
      const next = {};
      for (const [dow, items] of Object.entries(prev)) {
        next[dow] = (items || []).filter(
          (it) => !(it.type === 'cardio' && it.exerciseId === exerciseId)
        );
      }
      return next;
    });
    setSavedRoutines((prev) =>
      prev.map((preset) => {
        const nextDays = {};
        const srcDays = normalizeWeeklyDays(preset.days);
        for (let dow = 0; dow <= 6; dow += 1) {
          nextDays[dow] = srcDays[dow].filter(
            (it) => !(it.type === 'cardio' && it.exerciseId === exerciseId)
          );
        }
        return { ...preset, days: nextDays };
      })
    );
    setActiveCardioId((prev) => (prev === exerciseId ? null : prev));
    setAnalysisCardioId((prev) => (prev === exerciseId ? 'ALL' : prev));
    setAnalysisCardioView((prev) => (prev?.exerciseId === exerciseId ? null : prev));
    if (target) {
      showToast(`'${target.name}' 종목을 삭제했습니다.`);
    }
  };

  // 드래그 순서 변경
  const handleReorderBodyParts = useCallback((orderedParts) => {
    setBodyParts((prev) => {
      const valid = orderedParts.filter((p) => prev.includes(p));
      prev.forEach((p) => {
        if (!valid.includes(p)) valid.push(p);
      });
      return valid;
    });
  }, []);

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

  const handleDeleteExerciseForDate = (dateKey, exerciseId) => {
    const firstIdx = workoutSets.findIndex(
      (s) => s.date === dateKey && s.exerciseId === exerciseId
    );
    if (firstIdx < 0) return;

    const removedSets = workoutSets.filter(
      (s) => s.date === dateKey && s.exerciseId === exerciseId
    );
    const ex = exercises.find((e) => e.id === exerciseId);

    setWorkoutSets((prev) =>
      prev.filter((s) => !(s.date === dateKey && s.exerciseId === exerciseId))
    );

    showToast(
      ex ? `"${ex.name}" 기록을 삭제했습니다.` : '운동 기록을 삭제했습니다.',
      () => {
        setWorkoutSets((prev) => {
          const next = [...prev];
          next.splice(Math.min(firstIdx, next.length), 0, ...removedSets);
          return next;
        });
      }
    );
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

  // 신체 기록 / 고정 메모 / 신체 설정 저장
  const handleSaveBodyLog = useCallback((dateKey, logOrNull) => {
    setBodyLogs((prev) => {
      if (!logOrNull || !isBodyLogRecorded(logOrNull)) {
        if (!Object.prototype.hasOwnProperty.call(prev, dateKey)) return prev;
        const next = { ...prev };
        delete next[dateKey];
        return next;
      }
      return { ...prev, [dateKey]: logOrNull };
    });
  }, []);

  const handleDeleteBodyLog = (dateKey) => {
    const target = bodyLogs[dateKey];
    if (!target || !isBodyLogRecorded(target)) return;
    setBodyLogs((prev) => {
      if (!Object.prototype.hasOwnProperty.call(prev, dateKey)) return prev;
      const next = { ...prev };
      delete next[dateKey];
      return next;
    });
    showToast('신체 기록을 삭제했습니다.', () => {
      setBodyLogs((prev) => ({ ...prev, [dateKey]: target }));
    });
  };

  const handleSaveBodyPinnedMemo = useCallback((memoText) => {
    setBodyPinnedMemo(memoText);
  }, []);

  const handleUpdateBodySettings = useCallback((nextSettings) => {
    setBodySettings((prev) => ({
      ...prev,
      ...nextSettings,
      barColor:
        nextSettings?.barColor && String(nextSettings.barColor).trim()
          ? nextSettings.barColor
          : prev.barColor || INITIAL_BODY_BAR_COLOR,
      fieldOrder: normalizeBodyFieldOrder(
        nextSettings?.fieldOrder !== undefined ? nextSettings.fieldOrder : prev.fieldOrder
      ),
    }));
  }, []);

  const handleResetAllRecords = () => {
    setWorkoutSets([]);
    setCardioLogs([]);
    setBodyLogs({});
    setActiveCardioLogId(null);
    setAnalysisWorkoutView(null);
    setAnalysisCardioView(null);
    setBodyAnalysisLogView(null);
    showToast('모든 운동·신체 기록을 초기화했습니다.');
  };

  // 최신 앱 상태 참조 (디바운스·백그라운드 GitHub 백업에서 항상 최신 스냅샷 생성, 토큰 키는 절대 포함하지 않음)
  const latestAppDataRef = useRef(null);
  latestAppDataRef.current = {
    bodyParts,
    partColors: bodyPartColors,
    equipmentColors,
    cardioColor,
    exercises,
    cardioExercises,
    sets: workoutSets,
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
  };

  const buildCurrentBackupPayload = useCallback(
    () => buildBackupPayload(latestAppDataRef.current),
    []
  );

  const handleExportBackup = async () => {
    try {
      const payload = buildCurrentBackupPayload();
      const result = await exportBackupFile(payload);
      if (result.method === 'download') {
        showToast('백업 파일을 저장했습니다.');
      } else if (result.method === 'share') {
        showToast('백업 파일을 내보냈습니다.');
      }
    } catch {
      showToast('백업 파일 저장에 실패했습니다.');
    }
  };

  const handleRestoreBackup = useCallback(
    (data, { suppressAutoUpload = false, toastMessage = '전체 기록을 복원했습니다.' } = {}) => {
      if (suppressAutoUpload) {
        if (autoUploadTimerRef.current) {
          clearTimeout(autoUploadTimerRef.current);
          autoUploadTimerRef.current = null;
        }
        suppressAutoUploadRef.current = true;
      }

      saveToStorage(STORAGE_KEYS.bodyParts, data.bodyParts);
      saveToStorage(STORAGE_KEYS.partColors, data.partColors);
      saveToStorage(STORAGE_KEYS.equipmentColors, data.equipmentColors);
      saveToStorage(STORAGE_KEYS.cardioColor, data.cardioColor);
      saveToStorage(STORAGE_KEYS.exercises, data.exercises);
      saveToStorage(STORAGE_KEYS.cardioExercises, data.cardioExercises);
      saveToStorage(STORAGE_KEYS.sets, data.sets);
      saveToStorage(STORAGE_KEYS.cardioLogs, data.cardioLogs);
      saveToStorage(STORAGE_KEYS.pinnedMemos, data.pinnedMemos);
      saveToStorage(STORAGE_KEYS.cardioPinnedMemos, data.cardioPinnedMemos);
      saveToStorage(STORAGE_KEYS.cardioFieldPrefs, data.cardioFieldPrefs);
      saveToStorage(STORAGE_KEYS.weeklyRoutines, data.weeklyRoutines);
      saveToStorage(STORAGE_KEYS.savedRoutines, data.savedRoutines);
      saveToStorage(STORAGE_KEYS.bodyLogs, data.bodyLogs);
      saveToStorage(STORAGE_KEYS.bodyPinnedMemo, data.bodyPinnedMemo);
      saveToStorage(STORAGE_KEYS.bodySettings, data.bodySettings);
      saveToStorage(STORAGE_KEYS.theme, data.theme);
      saveToStorage(STORAGE_KEYS.weekStartDay, data.weekStartDay);

      setBodyParts(data.bodyParts);
      setBodyPartColors(data.partColors);
      setEquipmentColors(data.equipmentColors);
      setCardioColor(data.cardioColor);
      setExercises(data.exercises);
      setCardioExercises(data.cardioExercises);
      setWorkoutSets(data.sets);
      setCardioLogs(data.cardioLogs);
      setPinnedMemos(data.pinnedMemos);
      setCardioPinnedMemos(data.cardioPinnedMemos);
      setCardioFieldPrefs(data.cardioFieldPrefs);
      setWeeklyRoutines(data.weeklyRoutines);
      setSavedRoutines(data.savedRoutines);
      setBodyLogs(data.bodyLogs);
      setBodyPinnedMemo(data.bodyPinnedMemo);
      setBodySettings(data.bodySettings);
      setTheme(data.theme);
      setWeekStartDay(data.weekStartDay);

      setActiveExerciseId(null);
      setActiveCardioId(null);
      setActiveCardioLogId(null);
      setAnalysisWorkoutView(null);
      setAnalysisCardioView(null);
      setBodyAnalysisLogView(null);
      setAnalysisPart(data.bodyParts[0] || '가슴');
      setAnalysisExerciseId('ALL');
      setAnalysisCardioId('ALL');
      setHomeScreen('calendar');

      if (toastMessage) showToast(toastMessage);
    },
    [showToast]
  );

  // GitHub 동기화 설정 저장 헬퍼 (wt_memo_github_sync_config_v1에만 별도 저장)
  const updateGitHubSyncConfigState = useCallback((updater) => {
    setGithubSyncConfig((prev) => {
      const nextRaw = typeof updater === 'function' ? updater(prev) : updater;
      const saved = saveGitHubSyncConfig(nextRaw);
      githubSyncConfigRef.current = saved;
      return saved;
    });
  }, []);

  const applyGitHubErrorStatus = useCallback((res) => {
    const nowIso = new Date().toISOString();
    const nextState =
      res?.code === 'AUTH'
        ? 'auth_error'
        : res?.code === 'CONFLICT'
        ? 'conflict'
        : 'error';
    setGithubSyncStatus({
      state: nextState,
      code: res?.code || 'ERROR',
      message: res?.error || 'GitHub 동기화 중 오류가 발생했습니다.',
      updatedAt: nowIso,
    });
  }, []);

  const performGitHubUpload = useCallback(
    async ({ overrideSha = undefined, silent = false, clearInitialChoice = false } = {}) => {
      const cfg = githubSyncConfigRef.current;
      if (!cfg.enabled || !cfg.repo || !cfg.token) {
        return { ok: false, code: 'NOT_CONNECTED', error: 'GitHub 연동이 설정되지 않았습니다.' };
      }
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        const offlineRes = {
          ok: false,
          code: 'NETWORK',
          error: '오프라인 상태입니다. 인터넷에 연결되면 다시 동기화됩니다.',
        };
        applyGitHubErrorStatus(offlineRes);
        if (!silent) showToast('오프라인 상태라 GitHub에 올릴 수 없습니다.');
        return offlineRes;
      }
      if (inFlightSyncRef.current) {
        return { ok: false, code: 'BUSY', error: '다른 동기화 작업이 진행 중입니다.' };
      }

      inFlightSyncRef.current = true;
      setGithubSyncStatus((prev) => ({
        ...prev,
        state: 'syncing',
        code: null,
        message: '',
      }));

      try {
        const payload = buildCurrentBackupPayload();
        const shaToUse = overrideSha !== undefined ? overrideSha : cfg.lastKnownSha;
        const res = await uploadGitHubBackup(cfg, payload, { knownSha: shaToUse });
        const nowIso = new Date().toISOString();

        if (!res.ok) {
          applyGitHubErrorStatus(res);
          if (!silent) {
            showToast(
              res.code === 'CONFLICT'
                ? '다른 기기의 최신 변경과 충돌해 업로드를 중단했습니다.'
                : res.error
            );
          }
          return res;
        }

        updateGitHubSyncConfigState((prev) => ({
          ...prev,
          lastKnownSha: res.sha || prev.lastKnownSha,
          lastRemoteExportedAt: res.exportedAt || nowIso,
          lastUploadedAt: nowIso,
          lastCheckedAt: nowIso,
          needsInitialSyncChoice: clearInitialChoice ? false : prev.needsInitialSyncChoice,
        }));
        dismissedRemoteShaRef.current = null;
        setGithubSyncStatus({
          state: 'synced',
          code: null,
          message: '',
          updatedAt: nowIso,
        });
        if (!silent) showToast('GitHub에 전체 기록을 올렸습니다.');
        return res;
      } finally {
        inFlightSyncRef.current = false;
      }
    },
    [applyGitHubErrorStatus, buildCurrentBackupPayload, showToast, updateGitHubSyncConfigState]
  );

  // 앱 시작 및 포그라운드 복귀 시 원격 최신 기록 확인
  const checkRemoteForUpdates = useCallback(
    async ({ silent = true } = {}) => {
      const cfg = githubSyncConfigRef.current;
      if (!cfg.enabled || !cfg.repo || !cfg.token || cfg.needsInitialSyncChoice) return;
      if (inFlightSyncRef.current) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;

      const now = Date.now();
      if (silent && now - lastForegroundCheckRef.current < 5000) return;
      lastForegroundCheckRef.current = now;

      inFlightSyncRef.current = true;
      try {
        const res = await fetchGitHubBackup(cfg);
        const nowIso = new Date().toISOString();

        if (!res.ok) {
          applyGitHubErrorStatus(res);
          return;
        }

        updateGitHubSyncConfigState((prev) => ({
          ...prev,
          lastCheckedAt: nowIso,
        }));

        if (!res.exists || !res.sha) {
          setGithubSyncStatus((prev) =>
            prev.state === 'error' || prev.state === 'auth_error'
              ? { state: 'synced', code: null, message: '', updatedAt: nowIso }
              : prev
          );
          return;
        }

        if (res.sha === cfg.lastKnownSha) {
          setGithubSyncStatus((prev) =>
            prev.state === 'conflict' || prev.state === 'error' || prev.state === 'auth_error'
              ? { state: 'synced', code: null, message: '', updatedAt: nowIso }
              : prev
          );
          return;
        }

        const remoteTime = Date.parse(res.summary?.exportedAt || '');
        const localSyncTime = Math.max(
          Date.parse(cfg.lastUploadedAt || '') || 0,
          Date.parse(cfg.lastPulledAt || '') || 0,
          Date.parse(cfg.lastRemoteExportedAt || '') || 0
        );
        const isNewerRemote =
          !localSyncTime || (Number.isFinite(remoteTime) && remoteTime > localSyncTime);

        if (isNewerRemote && res.sha !== dismissedRemoteShaRef.current) {
          setPendingRemoteUpdate({
            sha: res.sha,
            summary: res.summary,
            data: res.data,
            source: 'auto',
          });
        }
      } finally {
        inFlightSyncRef.current = false;
      }
    },
    [applyGitHubErrorStatus, updateGitHubSyncConfigState]
  );

  // 데이터 변경 시 12초 디바운스 후 백그라운드 자동 업로드 (초기 마운트·원격 복원 직후 제외)
  useEffect(() => {
    if (!isDataMountedRef.current) {
      isDataMountedRef.current = true;
      return;
    }

    if (suppressAutoUploadRef.current) {
      suppressAutoUploadRef.current = false;
      return;
    }

    const cfg = githubSyncConfigRef.current;
    if (!cfg.enabled || !cfg.autoUpload || cfg.needsInitialSyncChoice || !cfg.repo || !cfg.token) {
      return;
    }

    if (autoUploadTimerRef.current) clearTimeout(autoUploadTimerRef.current);

    const scheduleUpload = (delayMs) => {
      autoUploadTimerRef.current = setTimeout(() => {
        autoUploadTimerRef.current = null;
        const latestCfg = githubSyncConfigRef.current;
        if (
          !latestCfg.enabled ||
          !latestCfg.autoUpload ||
          latestCfg.needsInitialSyncChoice ||
          !latestCfg.repo ||
          !latestCfg.token
        ) {
          return;
        }
        if (inFlightSyncRef.current) {
          scheduleUpload(5000);
          return;
        }
        performGitHubUpload({ silent: true });
      }, delayMs);
    };

    scheduleUpload(12000);
  }, [
    bodyParts,
    bodyPartColors,
    equipmentColors,
    cardioColor,
    exercises,
    cardioExercises,
    workoutSets,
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
    performGitHubUpload,
  ]);

  // 앱 실행 및 포그라운드 복귀(visibilitychange) 시 원격 최신 여부 확인
  useEffect(() => {
    if (!githubSyncConfig.enabled || githubSyncConfig.needsInitialSyncChoice) return undefined;

    checkRemoteForUpdates({ silent: true });

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkRemoteForUpdates({ silent: true });
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [
    githubSyncConfig.enabled,
    githubSyncConfig.needsInitialSyncChoice,
    githubSyncConfig.repo,
    githubSyncConfig.filePath,
    githubSyncConfig.branch,
    checkRemoteForUpdates,
  ]);

  const handleConnectGitHubSync = useCallback(
    async (draft) => {
      const parsedRepo = parseRepoSlug(draft?.repo);
      if (!parsedRepo) {
        return {
          ok: false,
          error: '저장소는 "owner/repo" 형식으로 입력해 주세요. (예: davschanki/training-memo-data)',
        };
      }
      const cleanedToken = String(draft?.token || '').trim();
      if (!cleanedToken) {
        return { ok: false, error: 'Fine-grained PAT 토큰을 입력해 주세요.' };
      }

      const candidate = {
        ...githubSyncConfigRef.current,
        repo: parsedRepo.slug,
        filePath: normalizeFilePath(draft?.filePath),
        branch: String(draft?.branch || '').trim() || 'main',
        deviceLabel: String(draft?.deviceLabel || '').trim(),
        token: cleanedToken,
        autoUpload: draft?.autoUpload !== false,
        enabled: true,
      };

      const verifyRes = await verifyGitHubRepo(candidate);
      if (!verifyRes.ok) {
        applyGitHubErrorStatus(verifyRes);
        return { ok: false, error: verifyRes.error };
      }

      const remoteRes = await fetchGitHubBackup(candidate);
      if (!remoteRes.ok) {
        applyGitHubErrorStatus(remoteRes);
        return { ok: false, error: remoteRes.error };
      }

      const prev = githubSyncConfigRef.current;
      const targetChanged =
        !prev.enabled ||
        prev.repo !== candidate.repo ||
        prev.filePath !== candidate.filePath ||
        prev.branch !== candidate.branch;
      const shouldAskInitialChoice = targetChanged || prev.needsInitialSyncChoice;
      const nowIso = new Date().toISOString();

      const nextConfig = {
        ...candidate,
        lastKnownSha: targetChanged
          ? remoteRes.exists
            ? remoteRes.sha
            : null
          : prev.lastKnownSha,
        lastRemoteExportedAt: targetChanged
          ? remoteRes.exists
            ? remoteRes.summary?.exportedAt || null
            : null
          : prev.lastRemoteExportedAt,
        lastCheckedAt: nowIso,
        needsInitialSyncChoice: shouldAskInitialChoice,
      };

      updateGitHubSyncConfigState(nextConfig);
      dismissedRemoteShaRef.current = null;
      setGithubSyncStatus({
        state: 'synced',
        code: null,
        message: '',
        updatedAt: nowIso,
      });

      if (shouldAskInitialChoice) {
        setPendingInitialSync({
          mode: 'initial',
          remote: remoteRes.exists
            ? { sha: remoteRes.sha, summary: remoteRes.summary, data: remoteRes.data }
            : null,
        });
      } else {
        showToast('GitHub 연결 설정을 저장했습니다.');
      }

      return { ok: true, needsInitialChoice: shouldAskInitialChoice };
    },
    [applyGitHubErrorStatus, showToast, updateGitHubSyncConfigState]
  );

  const handleOpenInitialOrConflictChoice = useCallback(
    async (mode = 'initial') => {
      const cfg = githubSyncConfigRef.current;
      if (!cfg.enabled || !cfg.repo || !cfg.token) return;
      if (inFlightSyncRef.current) return;

      inFlightSyncRef.current = true;
      setGithubSyncStatus((prev) => ({ ...prev, state: 'syncing', code: null, message: '' }));
      try {
        const remoteRes = await fetchGitHubBackup(cfg);
        if (!remoteRes.ok) {
          applyGitHubErrorStatus(remoteRes);
          showToast(remoteRes.error);
          return;
        }
        setGithubSyncStatus((prev) => ({
          ...prev,
          state: mode === 'conflict' ? 'conflict' : 'synced',
        }));
        setPendingInitialSync({
          mode,
          remote: remoteRes.exists
            ? { sha: remoteRes.sha, summary: remoteRes.summary, data: remoteRes.data }
            : null,
        });
      } finally {
        inFlightSyncRef.current = false;
      }
    },
    [applyGitHubErrorStatus, showToast]
  );

  const handleInitialSyncUpload = useCallback(async () => {
    const modal = pendingInitialSync;
    setPendingInitialSync(null);
    await performGitHubUpload({
      overrideSha: modal?.remote?.sha ?? null,
      silent: false,
      clearInitialChoice: true,
    });
  }, [pendingInitialSync, performGitHubUpload]);

  const handleInitialSyncPull = useCallback(() => {
    const modal = pendingInitialSync;
    if (!modal?.remote?.data) return;
    const nowIso = new Date().toISOString();
    setPendingInitialSync(null);
    handleRestoreBackup(modal.remote.data, {
      suppressAutoUpload: true,
      toastMessage: 'GitHub 기록으로 이 기기를 복원했습니다.',
    });
    updateGitHubSyncConfigState((prev) => ({
      ...prev,
      lastKnownSha: modal.remote.sha || prev.lastKnownSha,
      lastRemoteExportedAt: modal.remote.summary?.exportedAt || nowIso,
      lastPulledAt: nowIso,
      lastCheckedAt: nowIso,
      needsInitialSyncChoice: false,
    }));
    dismissedRemoteShaRef.current = null;
    setGithubSyncStatus({
      state: 'synced',
      code: null,
      message: '',
      updatedAt: nowIso,
    });
  }, [handleRestoreBackup, pendingInitialSync, updateGitHubSyncConfigState]);

  const handleManualGitHubUpload = useCallback(async () => {
    const cfg = githubSyncConfigRef.current;
    if (!cfg.enabled) return;
    if (cfg.needsInitialSyncChoice) {
      await handleOpenInitialOrConflictChoice('initial');
      return;
    }
    const res = await performGitHubUpload({ silent: false });
    if (!res.ok && res.code === 'CONFLICT') {
      await handleOpenInitialOrConflictChoice('conflict');
    }
  }, [handleOpenInitialOrConflictChoice, performGitHubUpload]);

  const handleManualGitHubPull = useCallback(async () => {
    const cfg = githubSyncConfigRef.current;
    if (!cfg.enabled || !cfg.repo || !cfg.token) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      showToast('오프라인 상태라 GitHub에서 가져올 수 없습니다.');
      return;
    }
    if (inFlightSyncRef.current) return;

    inFlightSyncRef.current = true;
    setGithubSyncStatus((prev) => ({ ...prev, state: 'syncing', code: null, message: '' }));
    try {
      const res = await fetchGitHubBackup(cfg);
      const nowIso = new Date().toISOString();
      if (!res.ok) {
        applyGitHubErrorStatus(res);
        showToast(res.error);
        return;
      }

      updateGitHubSyncConfigState((prev) => ({ ...prev, lastCheckedAt: nowIso }));
      setGithubSyncStatus({ state: 'synced', code: null, message: '', updatedAt: nowIso });

      if (!res.exists) {
        showToast('GitHub 저장소에 아직 백업 파일이 없습니다.');
        return;
      }

      setPendingRemoteUpdate({
        sha: res.sha,
        summary: res.summary,
        data: res.data,
        source: 'manual',
      });
    } finally {
      inFlightSyncRef.current = false;
    }
  }, [applyGitHubErrorStatus, showToast, updateGitHubSyncConfigState]);

  const handleConfirmRemotePull = useCallback(() => {
    if (!pendingRemoteUpdate?.data) return;
    const target = pendingRemoteUpdate;
    const nowIso = new Date().toISOString();
    setPendingRemoteUpdate(null);

    handleRestoreBackup(target.data, {
      suppressAutoUpload: true,
      toastMessage: 'GitHub 기록을 가져와 복원했습니다.',
    });
    updateGitHubSyncConfigState((prev) => ({
      ...prev,
      lastKnownSha: target.sha || prev.lastKnownSha,
      lastRemoteExportedAt: target.summary?.exportedAt || nowIso,
      lastPulledAt: nowIso,
      lastCheckedAt: nowIso,
      needsInitialSyncChoice: false,
    }));
    dismissedRemoteShaRef.current = null;
    setGithubSyncStatus({
      state: 'synced',
      code: null,
      message: '',
      updatedAt: nowIso,
    });
  }, [handleRestoreBackup, pendingRemoteUpdate, updateGitHubSyncConfigState]);

  const handleCancelRemotePull = useCallback(() => {
    if (pendingRemoteUpdate?.source === 'auto' && pendingRemoteUpdate.sha) {
      dismissedRemoteShaRef.current = pendingRemoteUpdate.sha;
    }
    setPendingRemoteUpdate(null);
  }, [pendingRemoteUpdate]);

  const handleToggleGitHubAutoUpload = useCallback(
    (nextValue) => {
      if (!nextValue && autoUploadTimerRef.current) {
        clearTimeout(autoUploadTimerRef.current);
        autoUploadTimerRef.current = null;
      }
      updateGitHubSyncConfigState((prev) => ({
        ...prev,
        autoUpload: Boolean(nextValue),
      }));
    },
    [updateGitHubSyncConfigState]
  );

  const handleDisconnectGitHubSync = useCallback(() => {
    if (autoUploadTimerRef.current) {
      clearTimeout(autoUploadTimerRef.current);
      autoUploadTimerRef.current = null;
    }
    const cleared = clearGitHubSyncConfig();
    githubSyncConfigRef.current = cleared;
    setGithubSyncConfig(cleared);
    setGithubSyncStatus({ state: 'idle', code: null, message: '', updatedAt: null });
    setPendingInitialSync(null);
    setPendingRemoteUpdate(null);
    dismissedRemoteShaRef.current = null;
    showToast('GitHub 연동을 해제했습니다.');
  }, [showToast]);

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
        const strengthEx = exercises.find((e) => e.id === it.exerciseId);
        if (!strengthEx) return;
        if (strategy === 'append' && existingStrengthIds.has(it.exerciseId)) return;
        const count = Math.max(1, Number(it.targetSets) || 1);
        const isUni = Boolean(strengthEx.isUnilateral);
        const isDur = strengthEx.trackingType === 'duration';
        for (let i = 0; i < count; i += 1) {
          if (isUni) {
            newSets.push({
              id: generateId(`rset_${i}`),
              date: selectedDate,
              exerciseId: it.exerciseId,
              setOrder: i + 1,
              isUnilateral: true,
              left: {
                weight: null,
                reps: null,
                durationSeconds: null,
                done: false,
              },
              right: {
                weight: null,
                reps: null,
                durationSeconds: null,
                done: false,
              },
              memo: '',
              isBlankRoutine: true,
            });
          } else {
            newSets.push({
              id: generateId(`rset_${i}`),
              date: selectedDate,
              exerciseId: it.exerciseId,
              setOrder: i + 1,
              weight: null,
              reps: null,
              ...(isDur ? { durationSeconds: null } : {}),
              memo: '',
              isBlankRoutine: true,
            });
          }
        }
      } else if (it.type === 'cardio') {
        const cardioEx = cardioExercises.find((e) => e.id === it.exerciseId);
        if (!cardioEx) return;
        if (strategy === 'append' && existingCardioIds.has(it.exerciseId)) return;
        newCardio.push({
          id: generateId('rcardio'),
          date: selectedDate,
          exerciseId: it.exerciseId,
          zone: cardioEx.zone || null,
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

  const getRoutineTargetForExercise = useCallback(
    (dateKey, exerciseId) => {
      if (!dateKey || !exerciseId) return null;
      const dow = parseDateKey(dateKey).getDay();
      const dayItems = weeklyRoutines[dow] || [];
      const exact = dayItems.find((it) => it.type === 'strength' && it.exerciseId === exerciseId);
      if (exact) return exact;
      for (let d = 0; d <= 6; d += 1) {
        const found = (weeklyRoutines[d] || []).find(
          (it) => it.type === 'strength' && it.exerciseId === exerciseId
        );
        if (found) return found;
      }
      return null;
    },
    [weeklyRoutines]
  );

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

  const handleReorderDayItems = useCallback((dow, orderedIds) => {
    setWeeklyRoutines((prev) => {
      const current = prev[dow] || [];
      const map = {};
      current.forEach((it) => {
        map[it.id] = it;
      });
      const next = orderedIds.map((id) => map[id]).filter(Boolean);
      current.forEach((it) => {
        if (!orderedIds.includes(it.id)) next.push(it);
      });
      return { ...prev, [dow]: next };
    });
  }, []);

  const cloneWeeklyDays = (daysObj, idPrefix) => {
    const normalized = normalizeWeeklyDays(daysObj);
    const cloned = {};
    for (let dow = 0; dow <= 6; dow += 1) {
      cloned[dow] = normalized[dow].map((it) => ({ ...it, id: generateId(idPrefix) }));
    }
    return cloned;
  };

  const handleSaveWeeklyRoutinePreset = (name, weeklyDays) => {
    const clonedDays = cloneWeeklyDays(weeklyDays, 'sri');
    setSavedRoutines((prev) => [...prev, { id: generateId('sr'), name, days: clonedDays }]);
    showToast(`"${name}" 주간 루틴을 저장했습니다.`);
  };

  const handleCreatePreset = (name, weeklyDays) => {
    const clonedDays = cloneWeeklyDays(weeklyDays, 'sri');
    setSavedRoutines((prev) => [...prev, { id: generateId('sr'), name, days: clonedDays }]);
    showToast(`"${name}" 주간 루틴을 만들었습니다.`);
  };

  const handleUpdatePreset = (presetId, name, weeklyDays) => {
    const normalizedDays = normalizeWeeklyDays(weeklyDays);
    setSavedRoutines((prev) =>
      prev.map((p) => (p.id === presetId ? { ...p, name, days: normalizedDays } : p))
    );
    showToast('주간 루틴을 수정했습니다.');
  };

  const handleDeletePreset = (presetId) => {
    setSavedRoutines((prev) => prev.filter((p) => p.id !== presetId));
    showToast('저장 루틴을 삭제했습니다.');
  };

  const handleApplyWeeklyPreset = (presetId, strategy = 'replace') => {
    const preset = savedRoutines.find((p) => p.id === presetId);
    if (!preset) return;
    const clonedDays = cloneWeeklyDays(preset.days, 'ri');
    setWeeklyRoutines((prev) => {
      const next = {};
      for (let dow = 0; dow <= 6; dow += 1) {
        next[dow] =
          strategy === 'replace'
            ? clonedDays[dow]
            : [...(prev[dow] || []), ...clonedDays[dow]];
      }
      return next;
    });
    showToast(`"${preset.name}" 주간 루틴을 적용했습니다.`);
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

  // 신체 분석 <-> 신체 기록/월별 메모 복귀 스크롤 유지
  const handleOpenBodyHistoryRecord = (dateKey) => {
    setBodyAnalysisLogView({
      dateKey,
      scrollY: typeof window !== 'undefined' ? window.scrollY : 0,
    });
    window.scrollTo({ top: 0 });
  };

  const handleBackFromBodyAnalysisLog = () => {
    const prevScrollY = bodyAnalysisLogView?.scrollY ?? 0;
    setBodyAnalysisLogView(null);
    requestAnimationFrame(() => setTimeout(() => window.scrollTo({ top: prevScrollY }), 20));
  };

  const handleOpenBodyMonthlyMemos = () => {
    bodyAnalysisMainScrollRef.current = typeof window !== 'undefined' ? window.scrollY : 0;
    setBodyAnalysisSubScreen('monthlyMemos');
    window.scrollTo({ top: 0 });
  };

  const handleBackFromBodyMonthlyMemos = () => {
    setBodyAnalysisSubScreen('main');
    const prevScrollY = bodyAnalysisMainScrollRef.current || 0;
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

  // 전역 뒤로가기 스와이프 & 탭 더블탭 복귀/전환용 ref
  const customBackActionRef = useRef(null);
  const activeSaveDraftRef = useRef(null);
  const lastHomeTapRef = useRef(0);
  const lastAnalysisTapRef = useRef(0);
  const swipeBackRef = useRef(null);
  const [swipeBackOffset, setSwipeBackOffset] = useState(0);

  const blurActiveElement = () => {
    if (
      typeof document !== 'undefined' &&
      document.activeElement &&
      typeof document.activeElement.blur === 'function'
    ) {
      document.activeElement.blur();
    }
  };

  const getCurrentBackAction = () => {
    if (customBackActionRef.current) {
      return customBackActionRef.current;
    }

    if (activeTab === 'home') {
      if (homeScreen === 'dateDetail') {
        return () => {
          setHomeScreen('calendar');
          window.scrollTo({ top: 0 });
        };
      }
      if (homeScreen === 'exercisePicker') {
        return () => {
          setHomeScreen('dateDetail');
          window.scrollTo({ top: 0 });
        };
      }
      if (homeScreen === 'addExercise') {
        return () => {
          setHomeScreen('exercisePicker');
          window.scrollTo({ top: 0 });
        };
      }
      if (homeScreen === 'bodyLog') {
        return () => {
          if (homeBodyReturnScreen === 'dateDetail') {
            setSelectedDate(homeBodyDate);
            setHomeScreen('dateDetail');
          } else {
            setHomeScreen('calendar');
          }
          window.scrollTo({ top: 0 });
        };
      }
      return null;
    }

    if (activeTab === 'analysis') {
      if (analysisMode === 'body') {
        if (bodyAnalysisSubScreen === 'monthlyMemos') {
          return handleBackFromBodyMonthlyMemos;
        }
        return null;
      }
      if (analysisSubScreen === 'monthlyMemos') {
        return handleBackFromMonthlyMemos;
      }
      return null;
    }

    if (activeTab === 'settings') {
      if (settingsScreen === 'main') return null;
      if (settingsScreen === 'displayMode') {
        return () => {
          setSettingsScreen('display');
          window.scrollTo({ top: 0 });
        };
      }
      if (settingsScreen === 'calendarWeekStart') {
        return () => {
          setSettingsScreen('calendar');
          window.scrollTo({ top: 0 });
        };
      }
      return () => {
        setSettingsScreen('main');
        window.scrollTo({ top: 0 });
      };
    }

    return null;
  };

  const isInsideHorizontalScrollable = (target, stopAt) => {
    let el = target;
    while (el && el !== stopAt && el !== document.body) {
      if (el instanceof HTMLElement) {
        const style = window.getComputedStyle(el);
        const overflowX = style.overflowX;
        if (
          (overflowX === 'auto' || overflowX === 'scroll') &&
          el.scrollWidth > el.clientWidth + 1 &&
          el.scrollLeft > 1
        ) {
          return true;
        }
      }
      el = el.parentElement;
    }
    return false;
  };

  const handleSwipeTouchStart = (e) => {
    if (e.touches.length !== 1) {
      swipeBackRef.current = null;
      setSwipeBackOffset(0);
      return;
    }
    if (typeof document !== 'undefined' && document.querySelector('.fixed.inset-0.z-50')) {
      return;
    }
    const backAction = getCurrentBackAction();
    if (!backAction) return;

    const target = e.target;
    if (target instanceof HTMLElement) {
      if (target.closest('input, textarea, select, [data-no-swipe-back]')) return;
      if (target.closest('button[aria-label*="순서 이동"]')) return;
      if (isInsideHorizontalScrollable(target, e.currentTarget)) return;
    }

    const touch = e.touches[0];
    swipeBackRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      startTime: Date.now(),
      locked: null,
      dx: 0,
    };
  };

  const handleSwipeTouchMove = (e) => {
    const state = swipeBackRef.current;
    if (!state) return;
    if (e.touches.length !== 1) {
      swipeBackRef.current = null;
      setSwipeBackOffset(0);
      return;
    }

    const touch = e.touches[0];
    const dx = touch.clientX - state.startX;
    const dy = touch.clientY - state.startY;

    if (state.locked === null) {
      if (Math.hypot(dx, dy) < 12) return;
      if (dx > 0 && dx > Math.abs(dy) * 1.4) {
        state.locked = 'back';
      } else {
        state.locked = 'cancel';
        swipeBackRef.current = null;
        setSwipeBackOffset(0);
        return;
      }
    }

    if (state.locked === 'back') {
      state.dx = dx;
      setSwipeBackOffset(Math.max(0, Math.min(dx, 120)));
    }
  };

  const handleSwipeTouchEnd = () => {
    const state = swipeBackRef.current;
    swipeBackRef.current = null;
    setSwipeBackOffset(0);
    if (!state || state.locked !== 'back') return;

    const elapsed = Math.max(1, Date.now() - state.startTime);
    const velocity = state.dx / elapsed;
    if (state.dx >= 75 || (state.dx >= 45 && velocity >= 0.35)) {
      const backAction = getCurrentBackAction();
      if (backAction) {
        blurActiveElement();
        backAction();
      }
    }
  };

  const handleSwipeTouchCancel = () => {
    swipeBackRef.current = null;
    setSwipeBackOffset(0);
  };

  const handleHomeTabClick = () => {
    const now = Date.now();
    const isAlreadyHome = activeTab === 'home';
    const isDoubleTap = now - lastHomeTapRef.current <= 600;
    lastAnalysisTapRef.current = 0;

    if (isAlreadyHome && homeScreen !== 'calendar') {
      if (isDoubleTap) {
        activeSaveDraftRef.current?.();
        blurActiveElement();
        setHomeScreen('calendar');
        lastHomeTapRef.current = 0;
        window.scrollTo({ top: 0 });
      } else {
        lastHomeTapRef.current = now;
      }
      return;
    }

    if (!isAlreadyHome) {
      activeSaveDraftRef.current?.();
      blurActiveElement();
      setActiveTab('home');
      setAnalysisWorkoutView(null);
      setAnalysisCardioView(null);
      setBodyAnalysisLogView(null);
      lastHomeTapRef.current = now;
      window.scrollTo({ top: 0 });
      return;
    }

    lastHomeTapRef.current = now;
    window.scrollTo({ top: 0 });
  };

  const handleAnalysisTabClick = () => {
    const now = Date.now();
    const isAlreadyAnalysis = activeTab === 'analysis';
    const isDoubleTap = now - lastAnalysisTapRef.current <= 600;
    lastHomeTapRef.current = 0;

    if (!isAlreadyAnalysis) {
      activeSaveDraftRef.current?.();
      blurActiveElement();
      setActiveTab('analysis');
      if (!bodyParts.includes(analysisPart) && bodyParts.length > 0) {
        setAnalysisPart(bodyParts[0]);
      }
      lastAnalysisTapRef.current = now;
      window.scrollTo({ top: 0 });
      return;
    }

    const isInSubScreen =
      analysisMode === 'training'
        ? Boolean(analysisWorkoutView || analysisCardioView || analysisSubScreen !== 'main')
        : Boolean(bodyAnalysisLogView || bodyAnalysisSubScreen !== 'main');

    if (isInSubScreen) {
      if (isDoubleTap) {
        activeSaveDraftRef.current?.();
        blurActiveElement();
        if (analysisMode === 'training') {
          setAnalysisWorkoutView(null);
          setAnalysisCardioView(null);
          setAnalysisSubScreen('main');
        } else {
          setBodyAnalysisLogView(null);
          setBodyAnalysisSubScreen('main');
        }
        lastAnalysisTapRef.current = 0;
        window.scrollTo({ top: 0 });
      } else {
        lastAnalysisTapRef.current = now;
      }
      return;
    }

    if (isDoubleTap) {
      blurActiveElement();
      setAnalysisMode((prev) => (prev === 'training' ? 'body' : 'training'));
      lastAnalysisTapRef.current = 0;
      window.scrollTo({ top: 0 });
      return;
    }

    lastAnalysisTapRef.current = now;
    window.scrollTo({ top: 0 });
  };

  const handleOpenBodySettings = () => {
    lastHomeTapRef.current = 0;
    lastAnalysisTapRef.current = 0;
    activeSaveDraftRef.current?.();
    blurActiveElement();
    setAnalysisWorkoutView(null);
    setAnalysisCardioView(null);
    setBodyAnalysisLogView(null);
    setSettingsScreen('body');
    setActiveTab('settings');
    window.scrollTo({ top: 0 });
  };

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
          .wt-dark .bg-stone-300 { background-color: #57534E; }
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
          .wt-dark .placeholder\\:text-stone-300::placeholder { color: #57534E; }
          .wt-dark .placeholder\\:text-stone-400::placeholder { color: #78716C; }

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

          .wt-dark .bg-emerald-50 { background-color: rgba(5, 150, 105, 0.16); }
          .wt-dark .border-emerald-200 { border-color: rgba(5, 150, 105, 0.38); }
          .wt-dark .text-emerald-700,
          .wt-dark .text-emerald-600 { color: #6EE7B7; }

          .wt-dark .bg-rose-50 { background-color: rgba(225, 29, 72, 0.16); }
          .wt-dark .border-rose-200 { border-color: rgba(225, 29, 72, 0.38); }
          .wt-dark .text-rose-700,
          .wt-dark .text-rose-600 { color: #FDA4AF; }

          .wt-dark .ring-stone-900 { --tw-ring-color: #F5F5F4; }
          .wt-dark .ring-stone-300 { --tw-ring-color: #57534E; }
          .wt-dark .ring-offset-2 { --tw-ring-offset-color: #1C1917; }
          .wt-dark .focus\\:border-stone-900:focus { border-color: #D6D3D1; }
          .wt-dark .focus-within\\:border-stone-900:focus-within { border-color: #D6D3D1; }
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

        <div
          className="max-w-md mx-auto min-h-screen bg-[#FAF9F6] shadow-sm relative"
          onTouchStart={handleSwipeTouchStart}
          onTouchMove={handleSwipeTouchMove}
          onTouchEnd={handleSwipeTouchEnd}
          onTouchCancel={handleSwipeTouchCancel}
        >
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
              bodySettings={bodySettings}
              onUpdateBodySettings={handleUpdateBodySettings}
              onAddBodyPart={handleAddBodyPart}
              onRenameBodyPart={handleRenameBodyPart}
              onReorderBodyParts={handleReorderBodyParts}
              onAddExerciseInSettings={handleCreateExercise}
              onUpdateExercise={handleUpdateExercise}
              onDeleteExercise={handleDeleteExercise}
              onReorderExercisesInPart={handleReorderExercisesInPart}
              onAddCardioExercise={handleCreateCardioExercise}
              onUpdateCardioExercise={handleUpdateCardioExercise}
              onDeleteCardioExercise={handleDeleteCardioExercise}
              onReorderCardioExercises={handleReorderCardioExercises}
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
              hasRecords={
                workoutSets.length > 0 ||
                cardioLogs.length > 0 ||
                Object.values(bodyLogs).some(isBodyLogRecorded)
              }
              onResetAllRecords={handleResetAllRecords}
              onExportBackup={handleExportBackup}
              onRestoreBackup={handleRestoreBackup}
              githubSyncConfig={githubSyncConfig}
              githubSyncStatus={githubSyncStatus}
              onConnectGitHubSync={handleConnectGitHubSync}
              onToggleGitHubAutoUpload={handleToggleGitHubAutoUpload}
              onManualGitHubUpload={handleManualGitHubUpload}
              onManualGitHubPull={handleManualGitHubPull}
              onOpenInitialSyncChoice={() => handleOpenInitialOrConflictChoice('initial')}
              onResolveGitHubConflict={() => handleOpenInitialOrConflictChoice('conflict')}
              onDisconnectGitHubSync={handleDisconnectGitHubSync}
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
                onApplyWeeklyPreset={(presetId, strategy) => {
                  handleApplyWeeklyPreset(presetId, strategy);
                  setRoutineScreen('main');
                  window.scrollTo({ top: 0 });
                }}
                backActionRef={customBackActionRef}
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
                onReorderDayItems={handleReorderDayItems}
                onSaveWeeklyRoutinePreset={handleSaveWeeklyRoutinePreset}
                onApplyWeeklyPreset={handleApplyWeeklyPreset}
                onDeletePreset={handleDeletePreset}
                onOpenSavedRoutines={() => {
                  setRoutineScreen('saved');
                  window.scrollTo({ top: 0 });
                }}
              />
            )
          ) : activeTab === 'body' ? (
            <BodyLogView
              dateKey={bodyTabDate}
              todayKey={todayKey}
              weekStartDay={weekStartDay}
              bodyLogs={bodyLogs}
              bodyPinnedMemo={bodyPinnedMemo}
              bodySettings={bodySettings}
              onChangeDate={setBodyTabDate}
              onSaveBodyLog={handleSaveBodyLog}
              onSaveBodyPinnedMemo={handleSaveBodyPinnedMemo}
              onUpdateBodySettings={handleUpdateBodySettings}
              onOpenBodySettings={handleOpenBodySettings}
              saveDraftRef={activeSaveDraftRef}
            />
          ) : activeTab === 'analysis' ? (
            analysisMode === 'body' ? (
              bodyAnalysisLogView ? (
                <BodyLogView
                  dateKey={bodyAnalysisLogView.dateKey}
                  todayKey={todayKey}
                  weekStartDay={weekStartDay}
                  bodyLogs={bodyLogs}
                  bodyPinnedMemo={bodyPinnedMemo}
                  bodySettings={bodySettings}
                  onChangeDate={(nextDate) =>
                    setBodyAnalysisLogView((prev) =>
                      prev ? { ...prev, dateKey: nextDate } : null
                    )
                  }
                  onSaveBodyLog={handleSaveBodyLog}
                  onSaveBodyPinnedMemo={handleSaveBodyPinnedMemo}
                  onUpdateBodySettings={handleUpdateBodySettings}
                  onOpenBodySettings={handleOpenBodySettings}
                  backLabel={
                    bodyAnalysisSubScreen === 'monthlyMemos'
                      ? '신체 월별 메모기록으로 돌아가기'
                      : '신체 분석으로 돌아가기'
                  }
                  onBack={handleBackFromBodyAnalysisLog}
                  backActionRef={customBackActionRef}
                  saveDraftRef={activeSaveDraftRef}
                />
              ) : bodyAnalysisSubScreen === 'monthlyMemos' ? (
                <BodyMonthlyMemoView
                  bodyLogs={bodyLogs}
                  bodySettings={bodySettings}
                  currentMonth={bodyAnalysisMemoMonth}
                  onChangeMonth={setBodyAnalysisMemoMonth}
                  onBack={handleBackFromBodyMonthlyMemos}
                  onOpenBodyMemoRecord={handleOpenBodyHistoryRecord}
                />
              ) : (
                <BodyAnalysisView
                  todayKey={todayKey}
                  weekStartDay={weekStartDay}
                  period={bodyAnalysisPeriod}
                  onChangePeriod={setBodyAnalysisPeriod}
                  bodyLogs={bodyLogs}
                  bodySettings={bodySettings}
                  isDark={isDark}
                  onSwitchToTraining={() => {
                    lastAnalysisTapRef.current = 0;
                    setAnalysisMode('training');
                    window.scrollTo({ top: 0 });
                  }}
                />
              )
            ) : analysisWorkoutView && activeAnalysisExercise ? (
              <WorkoutLogView
                key={`analysis_s_${analysisWorkoutView.dateKey}_${analysisWorkoutView.exerciseId}`}
                dateKey={analysisWorkoutView.dateKey}
                exercise={activeAnalysisExercise}
                equipmentColors={equipmentColors}
                isDark={isDark}
                allSetsForExercise={workoutSets.filter(
                  (s) => s.exerciseId === activeAnalysisExercise.id
                )}
                routineTarget={getRoutineTargetForExercise(
                  analysisWorkoutView.dateKey,
                  activeAnalysisExercise.id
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
                backActionRef={customBackActionRef}
                saveDraftRef={activeSaveDraftRef}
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
                backActionRef={customBackActionRef}
                saveDraftRef={activeSaveDraftRef}
              />
            ) : analysisSubScreen === 'monthlyMemos' ? (
              <MonthlyMemoView
                mode={trainingAnalysisMode}
                onChangeMode={setTrainingAnalysisMode}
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
                mode={trainingAnalysisMode}
                onChangeMode={setTrainingAnalysisMode}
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
                onSwitchToBodyAnalysis={() => {
                  lastAnalysisTapRef.current = 0;
                  setAnalysisMode('body');
                  window.scrollTo({ top: 0 });
                }}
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
                  bodyLogs={bodyLogs}
                  bodySettings={bodySettings}
                  onSelectDate={(dateKey) => {
                    setSelectedDate(dateKey);
                    setDateDetailTab('workout');
                    setHomeScreen('dateDetail');
                    window.scrollTo({ top: 0 });
                  }}
                  onAddToday={() => {
                    setSelectedDate(todayKey);
                    setDateDetailTab('workout');
                    setHomeScreen('exercisePicker');
                    window.scrollTo({ top: 0 });
                  }}
                  onOpenTodayBodyLog={() => {
                    setHomeBodyDate(todayKey);
                    setHomeBodyReturnScreen('calendar');
                    setHomeScreen('bodyLog');
                    window.scrollTo({ top: 0 });
                  }}
                  onOpenExerciseFromToday={(dateKey, exerciseId) => {
                    setSelectedDate(dateKey);
                    setDateDetailTab('workout');
                    setActiveExerciseId(exerciseId);
                    setHomeScreen('workoutLog');
                    window.scrollTo({ top: 0 });
                  }}
                  onOpenCardioFromToday={(dateKey, cardioExId, logId) => {
                    setSelectedDate(dateKey);
                    setDateDetailTab('workout');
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
                  activeTab={dateDetailTab}
                  onChangeTab={setDateDetailTab}
                  exercises={exercises}
                  cardioExercises={cardioExercises}
                  bodyPartColors={bodyPartColors}
                  equipmentColors={equipmentColors}
                  cardioColor={cardioColor}
                  isDark={isDark}
                  workoutSets={workoutSets}
                  cardioLogs={cardioLogs}
                  bodyLogs={bodyLogs}
                  bodySettings={bodySettings}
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
                  onOpenBodyLog={(targetDateKey) => {
                    setHomeBodyDate(targetDateKey);
                    setHomeBodyReturnScreen('dateDetail');
                    setHomeScreen('bodyLog');
                    window.scrollTo({ top: 0 });
                  }}
                  onDeleteExerciseForDate={handleDeleteExerciseForDate}
                  onDeleteCardioLog={handleDeleteCardioLog}
                  onDeleteAllForDate={handleDeleteAllForDate}
                  onDeleteBodyLog={handleDeleteBodyLog}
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
                  routineTarget={getRoutineTargetForExercise(selectedDate, activeExercise.id)}
                  pinnedMemo={pinnedMemos[activeExercise.id] || ''}
                  backLabel="뒤로 가기"
                  onBack={() => {
                    setHomeScreen('dateDetail');
                    window.scrollTo({ top: 0 });
                  }}
                  onSaveExerciseDaySets={handleSaveExerciseDaySets}
                  onSavePinnedMemo={handleSavePinnedMemo}
                  backActionRef={customBackActionRef}
                  saveDraftRef={activeSaveDraftRef}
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
                  backActionRef={customBackActionRef}
                  saveDraftRef={activeSaveDraftRef}
                />
              )}

              {homeScreen === 'bodyLog' && (
                <BodyLogView
                  dateKey={homeBodyDate}
                  todayKey={todayKey}
                  weekStartDay={weekStartDay}
                  bodyLogs={bodyLogs}
                  bodyPinnedMemo={bodyPinnedMemo}
                  bodySettings={bodySettings}
                  onChangeDate={setHomeBodyDate}
                  onSaveBodyLog={handleSaveBodyLog}
                  onSaveBodyPinnedMemo={handleSaveBodyPinnedMemo}
                  onUpdateBodySettings={handleUpdateBodySettings}
                  onOpenBodySettings={handleOpenBodySettings}
                  backLabel={
                    homeBodyReturnScreen === 'dateDetail' ? '뒤로 가기' : '홈으로 돌아가기'
                  }
                  onBack={() => {
                    if (homeBodyReturnScreen === 'dateDetail') {
                      setSelectedDate(homeBodyDate);
                      setHomeScreen('dateDetail');
                    } else {
                      setHomeScreen('calendar');
                    }
                    window.scrollTo({ top: 0 });
                  }}
                  backActionRef={customBackActionRef}
                  saveDraftRef={activeSaveDraftRef}
                />
              )}
            </>
          )}

          {swipeBackOffset > 0 && (
            <div className="fixed inset-y-0 left-1/2 -translate-x-1/2 w-full max-w-md pointer-events-none z-40">
              <div
                className={`absolute top-1/2 -left-1 w-9 h-9 rounded-full border shadow-md flex items-center justify-center transition-colors ${
                  swipeBackOffset >= 75
                    ? 'bg-stone-900 border-stone-900 text-white'
                    : 'bg-white border-stone-200 text-stone-600'
                }`}
                style={{
                  transform: `translate3d(${Math.min(swipeBackOffset * 0.45, 36)}px, -50%, 0)`,
                  opacity: Math.min(1, swipeBackOffset / 40),
                }}
              >
                <ArrowLeft className="w-4 h-4" />
              </div>
            </div>
          )}

          {pendingInitialSync && (
            <div
              className="fixed inset-0 z-50 bg-stone-900/40 flex items-center justify-center p-4"
              onClick={() => setPendingInitialSync(null)}
            >
              <div
                className="w-full max-w-sm bg-white rounded-3xl border border-stone-200 shadow-xl p-5 space-y-4"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-stone-900">
                      {pendingInitialSync.mode === 'conflict'
                        ? 'GitHub 기록 충돌 확인'
                        : '첫 동기화 방식 선택'}
                    </h3>
                    <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                      {pendingInitialSync.mode === 'conflict'
                        ? '다른 기기에서 먼저 저장된 최신 변경이 감지되어 자동으로 덮어쓰지 않았습니다. 어떤 기록을 기준으로 맞출지 선택해 주세요.'
                        : pendingInitialSync.remote
                        ? 'GitHub 저장소에 이미 백업 파일이 있습니다. 기존 기록이 실수로 덮어쓰이지 않도록 첫 동기화 방향을 선택해 주세요.'
                        : 'GitHub 저장소에 아직 백업 파일이 없습니다. 현재 이 기기의 기록을 GitHub에 올릴까요?'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPendingInitialSync(null)}
                    aria-label="닫기"
                    className="p-1.5 -mr-1.5 -mt-1 rounded-xl text-stone-400 active:bg-stone-100 shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {pendingInitialSync.remote ? (
                  <div className="p-3 rounded-2xl bg-[#FAF9F6] border border-stone-200 space-y-1">
                    <p className="text-[11px] font-bold text-stone-700">GitHub 저장소 기록</p>
                    <p className="text-[11px] text-stone-500">
                      저장 시각: {pendingInitialSync.remote.summary.exportedAtLabel}
                    </p>
                    <p className="text-[11px] text-stone-500">
                      근력 {pendingInitialSync.remote.summary.strengthSetCount}세트 · 유산소{' '}
                      {pendingInitialSync.remote.summary.cardioLogCount}건 · 신체{' '}
                      {pendingInitialSync.remote.summary.bodyLogCount}일
                    </p>
                  </div>
                ) : (
                  <div className="p-3 rounded-2xl bg-[#FAF9F6] border border-stone-200">
                    <p className="text-[11px] text-stone-500">
                      원격 파일 없음 · 새 백업 파일({githubSyncConfig.filePath})이 생성됩니다.
                    </p>
                  </div>
                )}

                <div className="space-y-2 pt-0.5">
                  <button
                    type="button"
                    onClick={handleInitialSyncUpload}
                    className="w-full py-3 px-4 rounded-xl bg-stone-900 text-white text-xs font-bold flex items-center justify-center gap-2 active:bg-stone-800"
                  >
                    <CloudUpload className="w-4 h-4 shrink-0" />
                    <span>이 기기 기록을 GitHub에 올리기</span>
                  </button>

                  {pendingInitialSync.remote && (
                    <button
                      type="button"
                      onClick={handleInitialSyncPull}
                      className="w-full py-3 px-4 rounded-xl bg-stone-100 border border-stone-200 text-stone-800 text-xs font-bold flex items-center justify-center gap-2 active:bg-stone-200/70"
                    >
                      <CloudDownload className="w-4 h-4 shrink-0" />
                      <span>GitHub 기록으로 이 기기 덮어쓰기</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setPendingInitialSync(null)}
                    className="w-full py-2.5 rounded-xl text-xs font-semibold text-stone-500 active:bg-stone-50"
                  >
                    나중에 선택
                  </button>
                </div>
              </div>
            </div>
          )}

          {pendingRemoteUpdate && (
            <ConfirmModal
              title={
                pendingRemoteUpdate.source === 'auto'
                  ? 'GitHub 최신 기록이 있습니다'
                  : 'GitHub에서 전체 기록 가져오기'
              }
              description={`저장 시각: ${pendingRemoteUpdate.summary.exportedAtLabel}\n포함된 기록: 근력 ${pendingRemoteUpdate.summary.strengthSetCount}세트 · 유산소 ${pendingRemoteUpdate.summary.cardioLogCount}건 · 신체 ${pendingRemoteUpdate.summary.bodyLogCount}일\n\n현재 기기의 모든 기록과 설정이 GitHub 백업 내용으로 복원됩니다.`}
              confirmLabel="가져오기"
              cancelLabel={pendingRemoteUpdate.source === 'auto' ? '나중에' : '취소'}
              danger={false}
              onCancel={handleCancelRemotePull}
              onConfirm={handleConfirmRemotePull}
            />
          )}

          {toast && (
            <div
              className="fixed left-1/2 -translate-x-1/2 z-40 px-4 w-full max-w-md flex justify-center pointer-events-none"
              style={{ bottom: 'calc(5rem + env(safe-area-inset-bottom))' }}
            >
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

          {/* 하단 고정 5탭 바 (1. 홈 / 2. 신체 / 3. 분석 / 4. 루틴 / 5. 설정) */}
          <nav
            className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white/95 backdrop-blur-sm border-t border-stone-200 z-30"
            style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
          >
            <div className="grid grid-cols-5 h-16 px-1">
              <button
                type="button"
                onClick={handleHomeTabClick}
                className={`flex flex-col items-center justify-center gap-1 min-w-0 transition-colors ${
                  activeTab === 'home' ? 'text-stone-900' : 'text-stone-400'
                }`}
              >
                <Calendar
                  className="w-[19px] h-[19px] shrink-0"
                  strokeWidth={activeTab === 'home' ? 2.4 : 1.8}
                />
                <span
                  className={`text-[10px] leading-none whitespace-nowrap tracking-tight ${
                    activeTab === 'home' ? 'font-bold' : 'font-medium'
                  }`}
                >
                  홈
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  lastHomeTapRef.current = 0;
                  lastAnalysisTapRef.current = 0;
                  activeSaveDraftRef.current?.();
                  blurActiveElement();
                  setBodyTabDate(todayKey);
                  setActiveTab('body');
                  setAnalysisWorkoutView(null);
                  setAnalysisCardioView(null);
                  setBodyAnalysisLogView(null);
                  window.scrollTo({ top: 0 });
                }}
                className={`flex flex-col items-center justify-center gap-1 min-w-0 transition-colors ${
                  activeTab === 'body' ? 'text-stone-900' : 'text-stone-400'
                }`}
              >
                <PersonStanding
                  className="w-[19px] h-[19px] shrink-0"
                  strokeWidth={activeTab === 'body' ? 2.4 : 1.8}
                />
                <span
                  className={`text-[10px] leading-none whitespace-nowrap tracking-tight ${
                    activeTab === 'body' ? 'font-bold' : 'font-medium'
                  }`}
                >
                  신체
                </span>
              </button>

              <button
                type="button"
                onClick={handleAnalysisTabClick}
                className={`flex flex-col items-center justify-center gap-1 min-w-0 transition-colors ${
                  activeTab === 'analysis' ? 'text-stone-900' : 'text-stone-400'
                }`}
              >
                <div className="relative flex items-center justify-center">
                  {analysisMode === 'body' ? (
                    <HeartPulse
                      className="w-[19px] h-[19px] shrink-0"
                      strokeWidth={activeTab === 'analysis' ? 2.4 : 1.8}
                    />
                  ) : (
                    <BarChart2
                      className="w-[19px] h-[19px] shrink-0"
                      strokeWidth={activeTab === 'analysis' ? 2.4 : 1.8}
                    />
                  )}
                  <span
                    aria-hidden="true"
                    className="absolute -right-2.5 top-1/2 -translate-y-1/2 flex flex-col gap-[3px]"
                  >
                    <span
                      className={`w-[5px] h-[5px] rounded-full border border-current transition-all ${
                        analysisMode === 'body' ? 'bg-current' : 'bg-transparent opacity-45'
                      }`}
                    />
                    <span
                      className={`w-[5px] h-[5px] rounded-full border border-current transition-all ${
                        analysisMode === 'training' ? 'bg-current' : 'bg-transparent opacity-45'
                      }`}
                    />
                  </span>
                </div>
                <span
                  className={`text-[10px] leading-none whitespace-nowrap tracking-tight ${
                    activeTab === 'analysis' ? 'font-bold' : 'font-medium'
                  }`}
                >
                  {analysisMode === 'body' ? '신체 분석' : '운동 분석'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  lastHomeTapRef.current = 0;
                  lastAnalysisTapRef.current = 0;
                  activeSaveDraftRef.current?.();
                  blurActiveElement();
                  if (activeTab === 'routine') {
                    setRoutineScreen('main');
                  } else {
                    setActiveTab('routine');
                  }
                  setAnalysisWorkoutView(null);
                  setAnalysisCardioView(null);
                  setBodyAnalysisLogView(null);
                  window.scrollTo({ top: 0 });
                }}
                className={`flex flex-col items-center justify-center gap-1 min-w-0 transition-colors ${
                  activeTab === 'routine' ? 'text-stone-900' : 'text-stone-400'
                }`}
              >
                <Repeat
                  className="w-[19px] h-[19px] shrink-0"
                  strokeWidth={activeTab === 'routine' ? 2.4 : 1.8}
                />
                <span
                  className={`text-[10px] leading-none whitespace-nowrap tracking-tight ${
                    activeTab === 'routine' ? 'font-bold' : 'font-medium'
                  }`}
                >
                  루틴
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  lastHomeTapRef.current = 0;
                  lastAnalysisTapRef.current = 0;
                  activeSaveDraftRef.current?.();
                  blurActiveElement();
                  if (activeTab === 'settings') {
                    setSettingsScreen('main');
                  } else {
                    setActiveTab('settings');
                  }
                  setAnalysisWorkoutView(null);
                  setAnalysisCardioView(null);
                  setBodyAnalysisLogView(null);
                  window.scrollTo({ top: 0 });
                }}
                className={`flex flex-col items-center justify-center gap-1 min-w-0 transition-colors ${
                  activeTab === 'settings' ? 'text-stone-900' : 'text-stone-400'
                }`}
              >
                <Settings
                  className="w-[19px] h-[19px] shrink-0"
                  strokeWidth={activeTab === 'settings' ? 2.4 : 1.8}
                />
                <span
                  className={`text-[10px] leading-none whitespace-nowrap tracking-tight ${
                    activeTab === 'settings' ? 'font-bold' : 'font-medium'
                  }`}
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