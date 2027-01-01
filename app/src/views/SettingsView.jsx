import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  ChevronRight,
  ChevronDown,
  Plus,
  Calendar,
  Palette,
  Check,
  ArrowLeft,
  Pencil,
  Sun,
  Moon,
  RotateCcw,
  Database,
  Download,
  Upload,
  X,
  PersonStanding,
  Cloud,
  CloudUpload,
  CloudDownload,
  Eye,
  EyeOff,
  RefreshCw,
  Unlink,
  AlertCircle,
  Trash2,
} from 'lucide-react';
import {
  PRESET_PART_COLORS,
  INITIAL_EQUIPMENT_COLORS,
  INITIAL_CARDIO_COLOR,
  INITIAL_BODY_BAR_COLOR,
  DEFAULT_BODY_SETTINGS,
  DEFAULT_GITHUB_SYNC_CONFIG,
  EQUIPMENT_ORDER,
} from '../constants/tokens';
import {
  getBodyPartHexColor,
  getEquipmentStyle,
  getCardioStyle,
  formatNumber,
  isDurationExercise,
  isUnilateralExercise,
} from '../utils/workoutUtils';
import { parseAndValidateBackup, formatExportedAtKorean } from '../utils/backupUtils';
import { detectDefaultDeviceLabel } from '../utils/githubSyncUtils';
import {
  WorkoutModeToggle,
  EquipmentBadge,
  CardioZoneBadge,
  ColorPickerModal,
  ConfirmModal,
} from '../components/CommonComponents';
import {
  BodyPartFormModal,
  ExerciseFormModal,
  CardioExerciseFormModal,
} from '../components/SettingsModals';

const SWIPE_DELETE_ACTION_WIDTH = 72;
const DEFAULT_GH_REPO = 'davschanki/training-memo-data';

function ClearableInput({
  id,
  type = 'text',
  value,
  onChange,
  onClear,
  placeholder,
  clearAriaLabel = '내용 지우기',
  rightSlot = null,
  ...rest
}) {
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef(null);
  const blurTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
    };
  }, []);

  const showClear = isFocused && Boolean(value);

  return (
    <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FAF9F6] border border-stone-200 focus-within:border-stone-900 transition-colors">
      <input
        ref={inputRef}
        id={id}
        type={type}
        value={value}
        onChange={onChange}
        onFocus={() => {
          if (blurTimerRef.current) {
            clearTimeout(blurTimerRef.current);
            blurTimerRef.current = null;
          }
          setIsFocused(true);
        }}
        onBlur={() => {
          if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
          blurTimerRef.current = setTimeout(() => {
            setIsFocused(false);
            blurTimerRef.current = null;
          }, 120);
        }}
        placeholder={placeholder}
        className="w-full min-w-0 bg-transparent text-base text-stone-900 placeholder:text-stone-300 focus:outline-none py-0.5"
        {...rest}
      />
      {showClear && (
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            if (blurTimerRef.current) {
              clearTimeout(blurTimerRef.current);
              blurTimerRef.current = null;
            }
            onClear?.();
            setIsFocused(true);
            inputRef.current?.focus();
          }}
          aria-label={clearAriaLabel}
          className="p-1 rounded-full text-stone-400 active:bg-stone-200/70 active:text-stone-700 shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
      {rightSlot}
    </div>
  );
}

function SwipeToDeleteRow({
  isOpen,
  onOpenChange,
  onBeforeSwipe,
  onDelete,
  deleteAriaLabel,
  children,
}) {
  const [dragOffset, setDragOffset] = useState(null);
  const dragRef = useRef(null);
  const suppressClickRef = useRef(false);
  const isOpenRef = useRef(isOpen);
  const onOpenChangeRef = useRef(onOpenChange);
  const onBeforeSwipeRef = useRef(onBeforeSwipe);
  const removeListenersRef = useRef(null);

  isOpenRef.current = isOpen;
  onOpenChangeRef.current = onOpenChange;
  onBeforeSwipeRef.current = onBeforeSwipe;

  useEffect(() => {
    return () => {
      if (removeListenersRef.current) {
        removeListenersRef.current();
        removeListenersRef.current = null;
      }
    };
  }, []);

  const handlePointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    if (removeListenersRef.current) {
      removeListenersRef.current();
      removeListenersRef.current = null;
    }

    const baseOffset = isOpenRef.current ? -SWIPE_DELETE_ACTION_WIDTH : 0;
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: Date.now(),
      baseOffset,
      locked: null,
      currentOffset: baseOffset,
    };

    const handleMove = (ev) => {
      const state = dragRef.current;
      if (!state || ev.pointerId !== state.pointerId) return;

      const dx = ev.clientX - state.startX;
      const dy = ev.clientY - state.startY;

      if (state.locked === null) {
        if (Math.hypot(dx, dy) < 8) return;
        if (Math.abs(dy) >= Math.abs(dx)) {
          dragRef.current = null;
          detach();
          return;
        }
        if (!isOpenRef.current && dx > 0) {
          dragRef.current = null;
          detach();
          return;
        }
        state.locked = 'swipe';
        onBeforeSwipeRef.current?.();
        suppressClickRef.current = true;
      }

      if (state.locked === 'swipe') {
        const raw = state.baseOffset + dx;
        let nextOffset;
        if (raw > 0) {
          nextOffset = 0;
        } else if (raw >= -SWIPE_DELETE_ACTION_WIDTH) {
          nextOffset = raw;
        } else {
          nextOffset = Math.max(
            -SWIPE_DELETE_ACTION_WIDTH - 24,
            -SWIPE_DELETE_ACTION_WIDTH + (raw + SWIPE_DELETE_ACTION_WIDTH) * 0.25
          );
        }
        state.currentOffset = nextOffset;
        setDragOffset(nextOffset);
      }
    };

    const handleEnd = (ev) => {
      const state = dragRef.current;
      if (!state || (ev && ev.pointerId !== state.pointerId)) return;

      dragRef.current = null;
      detach();

      if (state.locked === 'swipe') {
        const elapsed = Math.max(1, Date.now() - state.startTime);
        const velocity = (state.currentOffset - state.baseOffset) / elapsed;
        let shouldOpen;
        if (state.baseOffset === 0) {
          shouldOpen =
            state.currentOffset <= -34 || (state.currentOffset <= -18 && velocity <= -0.3);
        } else {
          shouldOpen = !(
            state.currentOffset >= -SWIPE_DELETE_ACTION_WIDTH + 22 ||
            (state.currentOffset >= -SWIPE_DELETE_ACTION_WIDTH + 12 && velocity >= 0.3)
          );
        }
        setDragOffset(null);
        onOpenChangeRef.current?.(shouldOpen);
        setTimeout(() => {
          suppressClickRef.current = false;
        }, 0);
      }
    };

    const detach = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleEnd);
      window.removeEventListener('pointercancel', handleEnd);
      if (removeListenersRef.current === detach) {
        removeListenersRef.current = null;
      }
    };

    removeListenersRef.current = detach;
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleEnd);
    window.addEventListener('pointercancel', handleEnd);
  };

  const handleClickCapture = (e) => {
    if (suppressClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
      suppressClickRef.current = false;
      return;
    }
    if (isOpenRef.current) {
      e.preventDefault();
      e.stopPropagation();
      onOpenChangeRef.current?.(false);
    }
  };

  const displayOffset = dragOffset !== null ? dragOffset : isOpen ? -SWIPE_DELETE_ACTION_WIDTH : 0;
  const isRevealed = isOpen || displayOffset < -1;

  return (
    <div
      className="relative overflow-hidden"
      data-no-swipe-back={isOpen ? 'true' : undefined}
    >
      <div
        className={`absolute inset-0 bg-rose-600 flex justify-end transition-opacity duration-150 ${
          isRevealed ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            onOpenChange(false);
            onDelete();
          }}
          aria-label={deleteAriaLabel}
          tabIndex={isOpen ? 0 : -1}
          style={{ width: `${SWIPE_DELETE_ACTION_WIDTH}px` }}
          className="h-full flex items-center justify-center text-white active:bg-rose-700 transition-colors shrink-0"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      <div
        onPointerDown={handlePointerDown}
        onClickCapture={handleClickCapture}
        style={{
          transform: `translate3d(${displayOffset}px, 0, 0)`,
          transition: dragOffset !== null ? 'none' : 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1)',
          touchAction: 'pan-y',
        }}
        className="relative z-10 bg-white"
      >
        {children}
      </div>
    </div>
  );
}

export default function SettingsView({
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
  bodySettings = DEFAULT_BODY_SETTINGS,
  onUpdateBodySettings,
  onAddBodyPart,
  onRenameBodyPart,
  onReorderBodyParts,
  onAddExerciseInSettings,
  onUpdateExercise,
  onDeleteExercise,
  onReorderExercisesInPart,
  onAddCardioExercise,
  onUpdateCardioExercise,
  onDeleteCardioExercise,
  onReorderCardioExercises,
  onUpdatePartColor,
  onUpdateEquipmentColor,
  onResetEquipmentColor,
  onUpdateCardioColor,
  onResetCardioColor,
  hasRecords = false,
  onResetAllRecords,
  onExportBackup,
  onRestoreBackup,
  githubSyncConfig = DEFAULT_GITHUB_SYNC_CONFIG,
  githubSyncStatus = { state: 'idle', code: null, message: '', updatedAt: null },
  onConnectGitHubSync,
  onToggleGitHubAutoUpload,
  onManualGitHubUpload,
  onManualGitHubPull,
  onOpenInitialSyncChoice,
  onResolveGitHubConflict,
  onDisconnectGitHubSync,
}) {
  const isDark = theme === 'dark';
  const cardioStyle = getCardioStyle(cardioColor, isDark);
  const fileInputRef = useRef(null);
  const [manageMode, setManageMode] = useState('strength');
  const [swipedExerciseKey, setSwipedExerciseKey] = useState(null);
  const [deleteExerciseConfirm, setDeleteExerciseConfirm] = useState(null);
  const [dragState, setDragState] = useState(null); // { scope: 'bodyPart'|'strength'|'cardio', groupKey, activeId, list }
  const dragItemRefs = useRef({});
  const dragActiveRef = useRef(null);
  const removeDragListenersRef = useRef(null);
  const autoScrollRafRef = useRef(null);
  const lastPointerYRef = useRef(0);
  const onReorderBodyPartsRef = useRef(onReorderBodyParts);
  const onReorderExercisesInPartRef = useRef(onReorderExercisesInPart);
  const onReorderCardioExercisesRef = useRef(onReorderCardioExercises);
  onReorderBodyPartsRef.current = onReorderBodyParts;
  onReorderExercisesInPartRef.current = onReorderExercisesInPart;
  onReorderCardioExercisesRef.current = onReorderCardioExercises;

  useEffect(() => {
    return () => {
      if (removeDragListenersRef.current) {
        removeDragListenersRef.current();
        removeDragListenersRef.current = null;
      }
      if (autoScrollRafRef.current !== null) {
        cancelAnimationFrame(autoScrollRafRef.current);
        autoScrollRafRef.current = null;
      }
    };
  }, []);

  const evaluateReorderAtPointer = (pointerY) => {
    const state = dragActiveRef.current;
    if (!state) return;
    const { scope, groupKey, activeId, list } = state;
    const targetIndex = list.indexOf(activeId);
    if (targetIndex < 0) return;

    let nextIndex = targetIndex;

    if (scope === 'bodyPart') {
      if (targetIndex > 0) {
        const prevEl = dragItemRefs.current[`${scope}_${groupKey}_${list[targetIndex - 1]}`];
        if (prevEl) {
          const rect = prevEl.getBoundingClientRect();
          if (pointerY < rect.top + rect.height / 2) {
            nextIndex = targetIndex - 1;
          }
        }
      }
      if (nextIndex === targetIndex && targetIndex < list.length - 1) {
        const nextEl = dragItemRefs.current[`${scope}_${groupKey}_${list[targetIndex + 1]}`];
        if (nextEl) {
          const rect = nextEl.getBoundingClientRect();
          if (pointerY > rect.top + rect.height / 2) {
            nextIndex = targetIndex + 1;
          }
        }
      }
    } else {
      let minDist = Infinity;
      for (let i = 0; i < list.length; i += 1) {
        const el = dragItemRefs.current[`${scope}_${groupKey}_${list[i]}`];
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        const center = rect.top + rect.height / 2;
        const dist = Math.abs(pointerY - center);
        if (dist < minDist) {
          minDist = dist;
          nextIndex = i;
        }
      }
    }

    if (nextIndex !== targetIndex) {
      const nextList = [...list];
      const [moved] = nextList.splice(targetIndex, 1);
      nextList.splice(nextIndex, 0, moved);
      state.list = nextList;
      setDragState({ scope, groupKey, activeId, list: nextList });
    }
  };

  const startReorderDrag = (e, scope, groupKey, activeId, currentIds) => {
    if (currentIds.length < 2) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();

    setSwipedExerciseKey(null);

    if (removeDragListenersRef.current) {
      removeDragListenersRef.current();
      removeDragListenersRef.current = null;
    }
    if (autoScrollRafRef.current !== null) {
      cancelAnimationFrame(autoScrollRafRef.current);
      autoScrollRafRef.current = null;
    }

    const captureTarget = e.currentTarget;
    const pointerId = e.pointerId;
    try {
      captureTarget?.setPointerCapture?.(pointerId);
    } catch {
      // 일부 브라우저 예외 무시
    }

    const initialList = [...currentIds];
    lastPointerYRef.current = e.clientY;
    dragActiveRef.current = {
      scope,
      groupKey,
      activeId,
      list: initialList,
      pointerId,
      captureTarget,
    };
    setDragState({ scope, groupKey, activeId, list: initialList });

    const runAutoScroll = () => {
      if (!dragActiveRef.current) {
        autoScrollRafRef.current = null;
        return;
      }
      const y = lastPointerYRef.current;
      const topZone = 88;
      const bottomZone = window.innerHeight - 104;
      let delta = 0;
      if (y < topZone) {
        delta = -Math.ceil(((topZone - y) / topZone) * 14);
      } else if (y > bottomZone) {
        delta = Math.ceil(((y - bottomZone) / 104) * 14);
      }
      if (delta !== 0) {
        window.scrollBy(0, delta);
        evaluateReorderAtPointer(y);
      }
      autoScrollRafRef.current = requestAnimationFrame(runAutoScroll);
    };
    autoScrollRafRef.current = requestAnimationFrame(runAutoScroll);

    const handleMove = (ev) => {
      const state = dragActiveRef.current;
      if (!state || ev.pointerId !== state.pointerId) return;
      if (ev.cancelable) ev.preventDefault();
      lastPointerYRef.current = ev.clientY;
      evaluateReorderAtPointer(ev.clientY);
    };

    const preventTouchScroll = (ev) => {
      if (dragActiveRef.current && ev.cancelable) {
        ev.preventDefault();
      }
    };

    const handleEnd = (ev) => {
      const state = dragActiveRef.current;
      if (!state || (ev && ev.pointerId !== state.pointerId)) return;

      try {
        if (state.captureTarget?.hasPointerCapture?.(state.pointerId)) {
          state.captureTarget.releasePointerCapture(state.pointerId);
        }
      } catch {
        // 무시
      }

      const finalScope = state.scope;
      const finalGroupKey = state.groupKey;
      const finalList = [...state.list];
      dragActiveRef.current = null;
      detach();
      setDragState(null);

      if (finalScope === 'bodyPart') {
        onReorderBodyPartsRef.current?.(finalList);
      } else if (finalScope === 'strength') {
        onReorderExercisesInPartRef.current?.(finalGroupKey, finalList);
      } else if (finalScope === 'cardio') {
        onReorderCardioExercisesRef.current?.(finalList);
      }
    };

    const detach = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleEnd);
      window.removeEventListener('pointercancel', handleEnd);
      document.removeEventListener('touchmove', preventTouchScroll);
      if (autoScrollRafRef.current !== null) {
        cancelAnimationFrame(autoScrollRafRef.current);
        autoScrollRafRef.current = null;
      }
      if (removeDragListenersRef.current === detach) {
        removeDragListenersRef.current = null;
      }
    };

    removeDragListenersRef.current = detach;
    window.addEventListener('pointermove', handleMove, { passive: false });
    window.addEventListener('pointerup', handleEnd);
    window.addEventListener('pointercancel', handleEnd);
    document.addEventListener('touchmove', preventTouchScroll, { passive: false });
  };

  const [pickerTarget, setPickerTarget] = useState(null);
  const [partModal, setPartModal] = useState(null);
  const [exerciseModal, setExerciseModal] = useState(null);
  const [cardioModal, setCardioModal] = useState(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [pendingImport, setPendingImport] = useState(null);
  const [importError, setImportError] = useState('');

  // GitHub 자동 백업·동기화 설정 입력 상태
  const [ghRepo, setGhRepo] = useState(githubSyncConfig?.repo || DEFAULT_GH_REPO);
  const [ghFilePath, setGhFilePath] = useState(
    githubSyncConfig?.filePath || DEFAULT_GITHUB_SYNC_CONFIG.filePath
  );
  const [ghBranch, setGhBranch] = useState(
    githubSyncConfig?.branch || DEFAULT_GITHUB_SYNC_CONFIG.branch
  );
  const [ghDeviceLabel, setGhDeviceLabel] = useState(
    githubSyncConfig?.deviceLabel || detectDefaultDeviceLabel()
  );
  const [ghToken, setGhToken] = useState(githubSyncConfig?.token || '');
  const [showGhToken, setShowGhToken] = useState(false);
  const [isGhDetailsOpen, setIsGhDetailsOpen] = useState(false);
  const [isEditingGhConfig, setIsEditingGhConfig] = useState(!githubSyncConfig?.enabled);
  const [isConnectingGh, setIsConnectingGh] = useState(false);
  const [ghFormError, setGhFormError] = useState('');
  const [showDisconnectConfirm, setShowDisconnectConfirm] = useState(false);

  useEffect(() => {
    setGhRepo(githubSyncConfig?.repo || DEFAULT_GH_REPO);
    setGhFilePath(githubSyncConfig?.filePath || DEFAULT_GITHUB_SYNC_CONFIG.filePath);
    setGhBranch(githubSyncConfig?.branch || DEFAULT_GITHUB_SYNC_CONFIG.branch);
    setGhDeviceLabel(githubSyncConfig?.deviceLabel || detectDefaultDeviceLabel());
    setGhToken(githubSyncConfig?.token || '');
    if (!githubSyncConfig?.enabled) {
      setIsEditingGhConfig(true);
    }
  }, [
    githubSyncConfig?.enabled,
    githubSyncConfig?.repo,
    githubSyncConfig?.filePath,
    githubSyncConfig?.branch,
    githubSyncConfig?.deviceLabel,
    githubSyncConfig?.token,
  ]);

  const handleConnectGitHubSubmit = async (e) => {
    e.preventDefault();
    if (isConnectingGh) return;
    setGhFormError('');
    setIsConnectingGh(true);
    try {
      const res = await onConnectGitHubSync?.({
        repo: ghRepo,
        filePath: ghFilePath,
        branch: ghBranch,
        deviceLabel: ghDeviceLabel,
        token: ghToken,
        autoUpload: githubSyncConfig?.autoUpload !== false,
      });
      if (!res?.ok) {
        setGhFormError(res?.error || 'GitHub 연결 확인에 실패했습니다.');
        return;
      }
      setShowGhToken(false);
      setIsEditingGhConfig(false);
    } finally {
      setIsConnectingGh(false);
    }
  };

  const handleExportClick = async () => {
    if (isExporting) return;
    setImportError('');
    setIsExporting(true);
    try {
      await onExportBackup?.();
    } finally {
      setIsExporting(false);
    }
  };

  const handleSelectBackupFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setImportError('');
    try {
      const text =
        typeof file.text === 'function'
          ? await file.text()
          : await new Promise((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(String(reader.result || ''));
              reader.onerror = () => reject(new Error('파일을 읽지 못했습니다.'));
              reader.readAsText(file, 'utf-8');
            });

      const result = parseAndValidateBackup(text);
      if (!result.ok) {
        setImportError(result.error);
        return;
      }
      setPendingImport(result);
    } catch {
      setImportError('파일을 읽지 못했습니다. 다시 시도해 주세요.');
    }
  };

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
              onClick={() => onChangeScreen('body')}
              className="w-full px-4 py-4 flex items-center justify-between gap-3 active:bg-stone-50 text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#FAF9F6] border border-stone-200 flex items-center justify-center shrink-0">
                  <PersonStanding className="w-4 h-4 text-stone-700" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-stone-900">신체 설정</p>
                  <p className="text-[11px] text-stone-400 mt-0.5 truncate">
                    기본 BMR 설정 · 캘린더 바 색상 설정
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
                    라이트 / 다크모드 설정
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
                    한주의 시작 요일 설정
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-stone-300 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => {
                setImportError('');
                setGhFormError('');
                onChangeScreen('dataManagement');
              }}
              className="w-full px-4 py-4 flex items-center justify-between gap-3 active:bg-stone-50 text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#FAF9F6] border border-stone-200 flex items-center justify-center shrink-0">
                  <Database className="w-4 h-4 text-stone-700" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-bold text-stone-900">데이터 관리</p>
                    {githubSyncConfig?.enabled &&
                      (githubSyncStatus?.state === 'auth_error' ||
                        githubSyncStatus?.state === 'error') && (
                        <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 border border-rose-200 text-rose-600">
                          동기화 오류
                        </span>
                      )}
                    {githubSyncConfig?.enabled && githubSyncStatus?.state === 'conflict' && (
                      <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 border border-amber-200/70 text-amber-700">
                        충돌 확인
                      </span>
                    )}
                    {githubSyncConfig?.enabled &&
                      githubSyncConfig?.needsInitialSyncChoice &&
                      githubSyncStatus?.state !== 'auth_error' &&
                      githubSyncStatus?.state !== 'error' &&
                      githubSyncStatus?.state !== 'conflict' && (
                        <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 border border-amber-200/70 text-amber-700">
                          첫 동기화
                        </span>
                      )}
                  </div>
                  <p className="text-[11px] text-stone-400 mt-0.5 truncate">
                    GitHub 백업 · 데이터 저장 및 불러오기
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

  if (screen === 'body') {
    const currentBarColor = bodySettings.barColor || INITIAL_BODY_BAR_COLOR;
    const isBarColorCustomized =
      currentBarColor.toLowerCase() !== INITIAL_BODY_BAR_COLOR.toLowerCase();
    const bmrValueStr =
      bodySettings.baseBmr !== null && bodySettings.baseBmr !== undefined
        ? String(bodySettings.baseBmr)
        : '';

    const handleBmrInputChange = (e) => {
      const digits = e.target.value.replace(/[^0-9]/g, '').slice(0, 5);
      if (digits === '') {
        onUpdateBodySettings?.({ ...bodySettings, baseBmr: null });
        return;
      }
      const parsed = parseInt(digits, 10);
      onUpdateBodySettings?.({
        ...bodySettings,
        baseBmr: Number.isFinite(parsed) && parsed > 0 ? parsed : null,
      });
    };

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
          <h1 className="text-base font-bold text-stone-900">신체 설정</h1>
        </header>

        <main className="px-4 pt-4 space-y-3.5 flex-1">
          <section className="bg-white rounded-2xl border border-stone-200 shadow-sm p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="settings-base-bmr" className="text-sm font-bold text-stone-900">
                기본 BMR
              </label>
              <span className="text-[11px] text-stone-400">자동 저장</span>
            </div>

            <div className="flex items-center gap-2 bg-[#FAF9F6] border border-stone-200 rounded-xl px-3.5 py-2.5 focus-within:border-stone-900 transition-colors">
              <input
                id="settings-base-bmr"
                type="text"
                inputMode="numeric"
                value={bmrValueStr}
                onChange={handleBmrInputChange}
                placeholder="예: 1700"
                className="w-full bg-transparent text-right text-base font-bold text-stone-900 placeholder:text-stone-300 tabular-nums focus:outline-none"
              />
              <span className="text-xs font-semibold text-stone-400 shrink-0">kcal</span>
            </div>

            <p className="text-[11px] text-stone-400 leading-relaxed">
              TEF는 일일 섭취 칼로리의 10%로 자동 합산됩니다.
            </p>
          </section>

          <section className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
            <button
              type="button"
              onClick={() =>
                setPickerTarget({
                  type: 'bodyBar',
                  key: 'bodyBar',
                  title: '신체 기록 바 색상 변경',
                  currentColor: currentBarColor,
                  isCustomized: isBarColorCustomized,
                })
              }
              className="w-full px-4 py-4 flex items-center justify-between gap-3 active:bg-stone-50 text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="w-6 h-6 rounded-full border border-black/10 shrink-0"
                  style={{ backgroundColor: currentBarColor }}
                />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-stone-900">홈 캘린더 신체 기록 바 색상</p>
                  <p className="text-[11px] text-stone-400 mt-0.5">
                    신체 기록이 있는 날짜 칸 하단에 표시
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-stone-300 shrink-0" />
            </button>
          </section>
        </main>

        {pickerTarget?.type === 'bodyBar' && (
          <ColorPickerModal
            title={pickerTarget.title}
            currentColor={pickerTarget.currentColor}
            onClose={() => setPickerTarget(null)}
            onSave={(hex) => onUpdateBodySettings?.({ ...bodySettings, barColor: hex })}
            onReset={
              pickerTarget.isCustomized
                ? () =>
                    onUpdateBodySettings?.({
                      ...bodySettings,
                      barColor: INITIAL_BODY_BAR_COLOR,
                    })
                : undefined
            }
            resetLabel="기본 색상으로 복원"
          />
        )}
      </div>
    );
  }

  if (screen === 'dataManagement') {
    const isConnected = Boolean(githubSyncConfig?.enabled);
    const isSyncing = githubSyncStatus?.state === 'syncing' || isConnectingGh;

    const getSyncBadge = () => {
      if (!isConnected) {
        return {
          label: '미연결',
          cls: 'bg-stone-100 border-stone-200 text-stone-500',
        };
      }
      if (isSyncing) {
        return {
          label: '동기화 중',
          cls: 'bg-stone-100 border-stone-200 text-stone-700',
          spin: true,
        };
      }
      if (githubSyncStatus?.state === 'auth_error') {
        return {
          label: '인증 오류',
          cls: 'bg-rose-50 border-rose-200 text-rose-700',
        };
      }
      if (githubSyncStatus?.state === 'conflict') {
        return {
          label: '충돌 발생',
          cls: 'bg-amber-50 border-amber-200/70 text-amber-700',
        };
      }
      if (githubSyncStatus?.state === 'error') {
        return {
          label: '오류',
          cls: 'bg-rose-50 border-rose-200 text-rose-700',
        };
      }
      if (githubSyncConfig?.needsInitialSyncChoice) {
        return {
          label: '첫 동기화 필요',
          cls: 'bg-amber-50 border-amber-200/70 text-amber-700',
        };
      }
      return {
        label: '연결됨',
        cls: 'bg-emerald-50 border-emerald-200 text-emerald-700',
      };
    };

    const syncBadge = getSyncBadge();

    return (
      <div className="min-h-screen flex flex-col pb-28">
        <header className="sticky top-0 z-20 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200/80 px-4 py-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setImportError('');
              setGhFormError('');
              onChangeScreen('main');
            }}
            aria-label="설정으로 돌아가기"
            className="p-2 -ml-2 rounded-xl text-stone-600 active:bg-stone-200/60"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-base font-bold text-stone-900">데이터 관리</h1>
        </header>

        <main className="px-4 pt-4 space-y-3.5 flex-1">
          {importError && (
            <div className="px-3.5 py-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 flex items-start justify-between gap-2">
              <p className="text-xs font-medium leading-relaxed">{importError}</p>
              <button
                type="button"
                onClick={() => setImportError('')}
                aria-label="오류 안내 닫기"
                className="p-0.5 rounded-lg text-rose-600 active:bg-rose-100 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* GitHub 자동 백업·동기화 섹션 */}
          <section className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
            {isConnected ? (
              <button
                type="button"
                onClick={() => {
                  setIsGhDetailsOpen((prev) => {
                    const next = !prev;
                    if (!next) {
                      setIsEditingGhConfig(false);
                      setGhFormError('');
                    }
                    return next;
                  });
                }}
                aria-expanded={isGhDetailsOpen}
                className="w-full px-4 py-4 flex items-center justify-between gap-2 border-b border-stone-100 text-left active:bg-stone-50"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#FAF9F6] border border-stone-200 flex items-center justify-center shrink-0">
                    <Cloud className="w-4 h-4 text-stone-700" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-stone-900">GitHub 자동 백업·동기화</p>
                    <p className="text-[11px] text-stone-400 mt-0.5">
                      Private 저장소에 JSON 스냅샷 동기화
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${syncBadge.cls}`}
                  >
                    {syncBadge.spin && <RefreshCw className="w-3 h-3 animate-spin" />}
                    {syncBadge.label}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-stone-400 transition-transform ${
                      isGhDetailsOpen ? 'rotate-180' : ''
                    }`}
                  />
                </div>
              </button>
            ) : (
              <div className="px-4 py-4 flex items-center justify-between gap-2 border-b border-stone-100">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#FAF9F6] border border-stone-200 flex items-center justify-center shrink-0">
                    <Cloud className="w-4 h-4 text-stone-700" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-stone-900">GitHub 자동 백업·동기화</p>
                    <p className="text-[11px] text-stone-400 mt-0.5">
                      Private 저장소에 JSON 스냅샷 동기화
                    </p>
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border shrink-0 ${syncBadge.cls}`}
                >
                  {syncBadge.spin && <RefreshCw className="w-3 h-3 animate-spin" />}
                  {syncBadge.label}
                </span>
              </div>
            )}

            <div className="p-4 space-y-3.5">
              {isConnected && (
                <>
                  {/* 저장소 정보 (상단 GitHub 헤더 화살표로 접기/펼치기, 우측 상단 연필 아이콘으로 연결 설정 편집) */}
                  {isGhDetailsOpen && (
                    <div className="rounded-xl bg-[#FAF9F6] border border-stone-200 p-3 space-y-1.5 text-[11px]">
                      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-stone-200/70">
                        <span className="text-xs font-semibold text-stone-700">저장소 정보</span>
                        <button
                          type="button"
                          onClick={() => {
                            setGhFormError('');
                            setIsEditingGhConfig((prev) => !prev);
                          }}
                          aria-label={isEditingGhConfig ? '연결 설정 편집 닫기' : '연결 설정 수정'}
                          className={`p-1.5 -mr-1 -my-1 rounded-lg transition-colors shrink-0 ${
                            isEditingGhConfig
                              ? 'bg-stone-900 text-white'
                              : 'text-stone-400 active:bg-stone-200/60'
                          }`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <span className="text-stone-400 shrink-0">저장소</span>
                        <span className="font-semibold text-stone-800 truncate">
                          {githubSyncConfig.repo}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-stone-400 shrink-0">파일 · 브랜치</span>
                        <span className="font-medium text-stone-700 truncate">
                          {githubSyncConfig.filePath} ({githubSyncConfig.branch})
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-stone-400 shrink-0">기기 라벨</span>
                        <span className="font-medium text-stone-700 truncate">
                          {githubSyncConfig.deviceLabel}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-stone-200/70">
                        <span className="text-stone-400 shrink-0">마지막 가져오기</span>
                        <span className="font-medium text-stone-700 tabular-nums">
                          {githubSyncConfig.lastPulledAt
                            ? formatExportedAtKorean(githubSyncConfig.lastPulledAt)
                            : '기록 없음'}
                        </span>
                      </div>
                    </div>
                  )}

                  {isGhDetailsOpen && isEditingGhConfig && (
                    <form
                      onSubmit={handleConnectGitHubSubmit}
                      className="space-y-3 pt-1 pb-3 border-b border-stone-100"
                    >
                      <div>
                        <label
                          htmlFor="gh-sync-repo"
                          className="block text-xs font-semibold text-stone-700 mb-1"
                        >
                          저장소 (owner/repo)
                        </label>
                        <ClearableInput
                          id="gh-sync-repo"
                          value={ghRepo}
                          onChange={(e) => setGhRepo(e.target.value)}
                          onClear={() => setGhRepo('')}
                          clearAriaLabel="저장소 입력 지우기"
                          placeholder="예: davschanki/training-memo-data"
                          autoCapitalize="none"
                          autoCorrect="off"
                          spellCheck={false}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="gh-sync-filepath"
                          className="block text-xs font-semibold text-stone-700 mb-1"
                        >
                          파일명
                        </label>
                        <ClearableInput
                          id="gh-sync-filepath"
                          value={ghFilePath}
                          onChange={(e) => setGhFilePath(e.target.value)}
                          onClear={() => setGhFilePath('')}
                          clearAriaLabel="파일명 입력 지우기"
                          placeholder="training-memo-backup.json"
                          autoCapitalize="none"
                          autoCorrect="off"
                          spellCheck={false}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label
                            htmlFor="gh-sync-branch"
                            className="block text-xs font-semibold text-stone-700 mb-1"
                          >
                            브랜치
                          </label>
                          <ClearableInput
                            id="gh-sync-branch"
                            value={ghBranch}
                            onChange={(e) => setGhBranch(e.target.value)}
                            onClear={() => setGhBranch('')}
                            clearAriaLabel="브랜치 입력 지우기"
                            placeholder="main"
                            autoCapitalize="none"
                            autoCorrect="off"
                            spellCheck={false}
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="gh-sync-device"
                            className="block text-xs font-semibold text-stone-700 mb-1"
                          >
                            기기 라벨
                          </label>
                          <ClearableInput
                            id="gh-sync-device"
                            value={ghDeviceLabel}
                            onChange={(e) => setGhDeviceLabel(e.target.value)}
                            onClear={() => setGhDeviceLabel('')}
                            clearAriaLabel="기기 라벨 입력 지우기"
                            placeholder="예: iPhone"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="gh-sync-token"
                          className="block text-xs font-semibold text-stone-700 mb-1"
                        >
                          Fine-grained PAT
                        </label>
                        <ClearableInput
                          id="gh-sync-token"
                          type={showGhToken ? 'text' : 'password'}
                          value={ghToken}
                          onChange={(e) => setGhToken(e.target.value)}
                          onClear={() => setGhToken('')}
                          clearAriaLabel="토큰 입력 지우기"
                          placeholder="github_pat_..."
                          autoComplete="off"
                          autoCapitalize="none"
                          autoCorrect="off"
                          spellCheck={false}
                          rightSlot={
                            <button
                              type="button"
                              onClick={() => setShowGhToken((prev) => !prev)}
                              aria-label={showGhToken ? '토큰 숨기기' : '토큰 보기'}
                              className="p-1 rounded-lg text-stone-400 active:bg-stone-200/60 shrink-0"
                            >
                              {showGhToken ? (
                                <EyeOff className="w-4 h-4" />
                              ) : (
                                <Eye className="w-4 h-4" />
                              )}
                            </button>
                          }
                        />
                      </div>

                      {ghFormError && (
                        <div className="px-3 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium leading-relaxed">
                          {ghFormError}
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="submit"
                          disabled={isConnectingGh || !ghRepo.trim() || !ghToken.trim()}
                          className="py-3 px-3 rounded-xl bg-stone-900 text-white text-xs font-bold active:bg-stone-800 disabled:opacity-45"
                        >
                          {isConnectingGh ? '연결 확인 중...' : '연결 확인 및 저장'}
                        </button>
                        <button
                          type="button"
                          disabled={isSyncing}
                          onClick={() => setShowDisconnectConfirm(true)}
                          className="py-3 px-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs font-bold flex items-center justify-center gap-1.5 active:bg-rose-100 disabled:opacity-45"
                        >
                          <Unlink className="w-3.5 h-3.5 shrink-0" />
                          <span>연결 해제</span>
                        </button>
                      </div>

                      <p className="text-[11px] text-stone-400 leading-relaxed">
                        토큰은 이 기기의 브라우저(localStorage)에만 별도 저장되며, JSON 백업 파일과
                        GitHub 업로드 내용에는 절대 포함되지 않습니다.
                      </p>
                    </form>
                  )}

                  {githubSyncConfig.needsInitialSyncChoice && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200/70 space-y-2">
                      <p className="text-xs font-medium text-amber-800 leading-relaxed">
                        첫 동기화 방향을 아직 선택하지 않았습니다. 기존 기록이 실수로 덮어쓰이지
                        않도록 자동 업로드가 잠시 대기 중입니다.
                      </p>
                      <button
                        type="button"
                        disabled={isSyncing}
                        onClick={onOpenInitialSyncChoice}
                        className="w-full py-2 px-3 rounded-lg bg-stone-900 text-white text-xs font-bold active:bg-stone-800 disabled:opacity-50"
                      >
                        첫 동기화 방식 선택하기
                      </button>
                    </div>
                  )}

                  {githubSyncStatus?.message && (
                    <div
                      className={`p-3 rounded-xl border space-y-2 ${
                        githubSyncStatus.state === 'conflict'
                          ? 'bg-amber-50 border-amber-200/70 text-amber-800'
                          : 'bg-rose-50 border-rose-200 text-rose-700'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <p className="text-xs font-medium leading-relaxed">
                          {githubSyncStatus.message}
                        </p>
                      </div>
                      {githubSyncStatus.state === 'conflict' && (
                        <button
                          type="button"
                          disabled={isSyncing}
                          onClick={onResolveGitHubConflict}
                          className="w-full py-2 px-3 rounded-lg bg-stone-900 text-white text-xs font-bold active:bg-stone-800 disabled:opacity-50"
                        >
                          충돌 기록 확인 및 선택
                        </button>
                      )}
                    </div>
                  )}

                  {/* 자동 업로드 토글 */}
                  <div className="flex items-center justify-between gap-3 py-1">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-stone-900">자동 업로드</p>
                      <p className="text-[11px] text-stone-400 mt-0.5">
                        기록 변경 후 약 12초 뒤 백그라운드 자동 백업
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={Boolean(githubSyncConfig.autoUpload)}
                      aria-label="자동 업로드 전환"
                      onClick={() => onToggleGitHubAutoUpload?.(!githubSyncConfig.autoUpload)}
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                        githubSyncConfig.autoUpload ? 'bg-stone-900' : 'bg-stone-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
                          githubSyncConfig.autoUpload ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  {/* 수동 올리기 / 가져오기 버튼 + 마지막 업로드 */}
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={isSyncing}
                        onClick={onManualGitHubUpload}
                        className="py-2.5 px-3 rounded-xl bg-stone-900 text-white text-xs font-bold flex items-center justify-center gap-1.5 active:bg-stone-800 disabled:opacity-50"
                      >
                        <CloudUpload className="w-4 h-4 shrink-0" />
                        <span className="truncate">지금 GitHub에 올리기</span>
                      </button>
                      <button
                        type="button"
                        disabled={isSyncing}
                        onClick={onManualGitHubPull}
                        className="py-2.5 px-3 rounded-xl bg-stone-100 border border-stone-200 text-stone-800 text-xs font-bold flex items-center justify-center gap-1.5 active:bg-stone-200/70 disabled:opacity-50"
                      >
                        <CloudDownload className="w-4 h-4 shrink-0" />
                        <span className="truncate">GitHub에서 가져오기</span>
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2 px-1 text-[11px]">
                      <span className="text-stone-400">마지막 업로드</span>
                      <span className="font-medium text-stone-700 tabular-nums">
                        {githubSyncConfig.lastUploadedAt
                          ? formatExportedAtKorean(githubSyncConfig.lastUploadedAt)
                          : '기록 없음'}
                      </span>
                    </div>
                  </div>
                </>
              )}

              {!isConnected && (
                <form onSubmit={handleConnectGitHubSubmit} className="space-y-3">
                  <div>
                    <label
                      htmlFor="gh-sync-repo"
                      className="block text-xs font-semibold text-stone-700 mb-1"
                    >
                      저장소 (owner/repo)
                    </label>
                    <ClearableInput
                      id="gh-sync-repo"
                      value={ghRepo}
                      onChange={(e) => setGhRepo(e.target.value)}
                      onClear={() => setGhRepo('')}
                      clearAriaLabel="저장소 입력 지우기"
                      placeholder="예: davschanki/training-memo-data"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="gh-sync-filepath"
                      className="block text-xs font-semibold text-stone-700 mb-1"
                    >
                      파일명
                    </label>
                    <ClearableInput
                      id="gh-sync-filepath"
                      value={ghFilePath}
                      onChange={(e) => setGhFilePath(e.target.value)}
                      onClear={() => setGhFilePath('')}
                      clearAriaLabel="파일명 입력 지우기"
                      placeholder="training-memo-backup.json"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label
                        htmlFor="gh-sync-branch"
                        className="block text-xs font-semibold text-stone-700 mb-1"
                      >
                        브랜치
                      </label>
                      <ClearableInput
                        id="gh-sync-branch"
                        value={ghBranch}
                        onChange={(e) => setGhBranch(e.target.value)}
                        onClear={() => setGhBranch('')}
                        clearAriaLabel="브랜치 입력 지우기"
                        placeholder="main"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="gh-sync-device"
                        className="block text-xs font-semibold text-stone-700 mb-1"
                      >
                        기기 라벨
                      </label>
                      <ClearableInput
                        id="gh-sync-device"
                        value={ghDeviceLabel}
                        onChange={(e) => setGhDeviceLabel(e.target.value)}
                        onClear={() => setGhDeviceLabel('')}
                        clearAriaLabel="기기 라벨 입력 지우기"
                        placeholder="예: iPhone"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="gh-sync-token"
                      className="block text-xs font-semibold text-stone-700 mb-1"
                    >
                      Fine-grained PAT
                    </label>
                    <ClearableInput
                      id="gh-sync-token"
                      type={showGhToken ? 'text' : 'password'}
                      value={ghToken}
                      onChange={(e) => setGhToken(e.target.value)}
                      onClear={() => setGhToken('')}
                      clearAriaLabel="토큰 입력 지우기"
                      placeholder="github_pat_..."
                      autoComplete="off"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      rightSlot={
                        <button
                          type="button"
                          onClick={() => setShowGhToken((prev) => !prev)}
                          aria-label={showGhToken ? '토큰 숨기기' : '토큰 보기'}
                          className="p-1 rounded-lg text-stone-400 active:bg-stone-200/60 shrink-0"
                        >
                          {showGhToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      }
                    />
                  </div>

                  {ghFormError && (
                    <div className="px-3 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium leading-relaxed">
                      {ghFormError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isConnectingGh || !ghRepo.trim() || !ghToken.trim()}
                    className="w-full py-3 rounded-xl bg-stone-900 text-white text-xs font-bold active:bg-stone-800 disabled:opacity-45"
                  >
                    {isConnectingGh ? '연결 확인 중...' : '연결 확인 및 저장'}
                  </button>

                  <p className="text-[11px] text-stone-400 leading-relaxed">
                    토큰은 이 기기의 브라우저(localStorage)에만 별도 저장되며, JSON 백업 파일과
                    GitHub 업로드 내용에는 절대 포함되지 않습니다.
                  </p>
                </form>
              )}
            </div>
          </section>

          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden divide-y divide-stone-100">
            <button
              type="button"
              disabled={isExporting}
              onClick={handleExportClick}
              className="w-full px-4 py-4 flex items-center justify-between gap-3 active:bg-stone-50 text-left disabled:opacity-50"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#FAF9F6] border border-stone-200 flex items-center justify-center shrink-0">
                  <Download className="w-4 h-4 text-stone-700" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-stone-900">
                    {isExporting ? '저장 준비 중...' : '전체 기록 저장'}
                  </p>
                  <p className="text-[11px] text-stone-400 mt-0.5">
                    JSON 백업 파일로 내보내기·공유
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-stone-300 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => {
                setImportError('');
                fileInputRef.current?.click();
              }}
              className="w-full px-4 py-4 flex items-center justify-between gap-3 active:bg-stone-50 text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#FAF9F6] border border-stone-200 flex items-center justify-center shrink-0">
                  <Upload className="w-4 h-4 text-stone-700" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-stone-900">전체 기록 불러오기</p>
                  <p className="text-[11px] text-stone-400 mt-0.5">
                    저장한 JSON 백업 파일에서 복원
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-stone-300 shrink-0" />
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleSelectBackupFile}
              className="hidden"
            />
          </div>

          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
            <button
              type="button"
              disabled={!hasRecords}
              onClick={() => setShowResetConfirm(true)}
              className="w-full px-4 py-4 flex items-center justify-between gap-3 active:bg-rose-50 text-left disabled:opacity-45"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center shrink-0">
                  <RotateCcw className="w-4 h-4 text-rose-600" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-rose-600">전체 기록 초기화</p>
                  <p className="text-[11px] text-stone-400 mt-0.5">
                    {hasRecords
                      ? '모든 근력·유산소·신체 기록 삭제 (종목·루틴·설정 유지)'
                      : '초기화할 기록이 없습니다'}
                  </p>
                </div>
              </div>
            </button>
          </div>

          <p className="text-[11px] text-stone-400 px-1 leading-relaxed">
            백업 파일에는 근력·유산소·신체 기록, 부위·종목, 루틴, 고정 메모 및 앱 설정이 모두 포함됩니다. (GitHub 토큰 정보는 제외)
          </p>
        </main>

        {pendingImport && (
          <ConfirmModal
            title="전체 기록 불러오기"
            description={`저장 시각: ${pendingImport.summary.exportedAtLabel}\n포함된 기록: 근력 ${pendingImport.summary.strengthSetCount}세트 · 유산소 ${pendingImport.summary.cardioLogCount}건 · 신체 ${pendingImport.summary.bodyLogCount}일\n\n현재 기기의 모든 기록과 설정이 선택한 백업 파일 내용으로 복원됩니다.`}
            confirmLabel="불러오기"
            danger={false}
            onCancel={() => setPendingImport(null)}
            onConfirm={() => {
              const data = pendingImport.data;
              setPendingImport(null);
              onRestoreBackup(data);
            }}
          />
        )}

        {showResetConfirm && (
          <ConfirmModal
            title="전체 기록 초기화"
            description={'저장된 모든 근력·유산소·신체 기록이 삭제됩니다.\n등록한 부위·종목·루틴·고정 메모·기본 BMR·색상·GitHub 연동 설정은 유지됩니다.\n초기화 후에는 복구할 수 없습니다.'}
            confirmLabel="초기화"
            danger
            onCancel={() => setShowResetConfirm(false)}
            onConfirm={() => {
              setShowResetConfirm(false);
              onResetAllRecords();
            }}
          />
        )}

        {showDisconnectConfirm && (
          <ConfirmModal
            title="GitHub 연결 해제"
            description={'이 기기에 저장된 GitHub 토큰과 연동 설정을 삭제합니다.\n이 기기의 운동·신체 기록과 GitHub 저장소의 기존 백업 파일은 그대로 유지됩니다.'}
            confirmLabel="연결 해제"
            danger
            onCancel={() => setShowDisconnectConfirm(false)}
            onConfirm={() => {
              setShowDisconnectConfirm(false);
              setGhFormError('');
              setShowGhToken(false);
              onDisconnectGitHubSync?.();
            }}
          />
        )}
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
        <WorkoutModeToggle
          mode={manageMode}
          onChange={(nextMode) => {
            setSwipedExerciseKey(null);
            setManageMode(nextMode);
          }}
        />
      </div>

      {(() => {
        const displayedGroups =
          dragState?.scope === 'bodyPart'
            ? dragState.list
                .map((partName) => groupedExercises.find((g) => g.part === partName))
                .filter(Boolean)
            : groupedExercises;
        const displayedPartNames = displayedGroups.map((g) => g.part);

        const displayedCardioExercises =
          dragState?.scope === 'cardio'
            ? dragState.list
                .map((id) => cardioExercises.find((ex) => ex.id === id))
                .filter(Boolean)
            : cardioExercises;
        const displayedCardioIds = displayedCardioExercises.map((ex) => ex.id);

        return (
          <main
            className="px-4 pt-4 space-y-4 flex-1"
            data-no-swipe-back={dragState ? 'true' : undefined}
          >
            {manageMode === 'strength' ? (
              <>
                {displayedGroups.map(({ part, color, items }) => {
                  const isPartDragged =
                    dragState?.scope === 'bodyPart' && dragState.activeId === part;
                  const displayedItems =
                    dragState?.scope === 'strength' && dragState.groupKey === part
                      ? dragState.list
                          .map((id) => items.find((ex) => ex.id === id))
                          .filter(Boolean)
                      : items;
                  const displayedItemIds = displayedItems.map((ex) => ex.id);

                  return (
                    <section
                      key={part}
                      ref={(el) => {
                        dragItemRefs.current[`bodyPart_all_${part}`] = el;
                      }}
                      className={`bg-white rounded-2xl border border-stone-200 overflow-hidden transition-shadow ${
                        isPartDragged
                          ? 'relative z-20 shadow-lg ring-2 ring-stone-300 scale-[1.01]'
                          : 'shadow-sm'
                      }`}
                    >
                      <div className="px-3 py-2.5 bg-[#FAF9F6] border-b border-stone-100 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1 min-w-0 flex-1">
                          {displayedGroups.length >= 2 && (
                            <button
                              type="button"
                              data-no-swipe-back="true"
                              aria-label={`${part} 부위 순서 이동`}
                              onPointerDown={(e) =>
                                startReorderDrag(e, 'bodyPart', 'all', part, displayedPartNames)
                              }
                              onContextMenu={(e) => e.preventDefault()}
                              style={{ touchAction: 'none' }}
                              className="group w-7 h-7 -ml-1 rounded-lg flex items-center justify-center text-stone-400 active:text-stone-900 active:bg-stone-200/60 cursor-grab active:cursor-grabbing shrink-0"
                            >
                              <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                aria-hidden="true"
                                className={`w-4 h-4 transition-opacity ${
                                  isPartDragged
                                    ? 'opacity-100 text-stone-900'
                                    : 'opacity-45 group-active:opacity-100'
                                }`}
                              >
                                <line x1="5" y1="5" x2="19" y2="5" />
                                <line x1="5" y1="12" x2="19" y2="12" />
                                <line x1="5" y1="19" x2="19" y2="19" />
                              </svg>
                            </button>
                          )}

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
                            className="p-1.5 rounded-xl active:bg-stone-200/70 shrink-0"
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

                      {displayedItems.length === 0 ? (
                        <div className="px-4 py-3.5 text-xs text-stone-400">
                          등록된 종목이 없습니다.
                        </div>
                      ) : (
                        <div className="divide-y divide-stone-100">
                          {displayedItems.map((ex) => {
                            const eqStyle = getEquipmentStyle(ex.equipment, equipmentColors, isDark);
                            const rowKey = `strength_${ex.id}`;
                            const isRowDragged =
                              dragState?.scope === 'strength' &&
                              dragState.groupKey === part &&
                              dragState.activeId === ex.id;
                            return (
                              <div
                                key={ex.id}
                                ref={(el) => {
                                  dragItemRefs.current[`strength_${part}_${ex.id}`] = el;
                                }}
                                className={
                                  isRowDragged
                                    ? 'relative z-20 bg-white shadow-md ring-1 ring-stone-300'
                                    : ''
                                }
                              >
                                <SwipeToDeleteRow
                                  isOpen={swipedExerciseKey === rowKey}
                                  onOpenChange={(open) => setSwipedExerciseKey(open ? rowKey : null)}
                                  onBeforeSwipe={() => {
                                    if (swipedExerciseKey && swipedExerciseKey !== rowKey) {
                                      setSwipedExerciseKey(null);
                                    }
                                  }}
                                  onDelete={() =>
                                    setDeleteExerciseConfirm({
                                      type: 'strength',
                                      id: ex.id,
                                      name: ex.name,
                                    })
                                  }
                                  deleteAriaLabel={`${ex.name} 삭제`}
                                >
                                  <div className="w-full px-3 py-3 text-left flex items-center gap-2 select-none">
                                    {displayedItems.length >= 2 && (
                                      <button
                                        type="button"
                                        data-no-swipe-back="true"
                                        aria-label={`${ex.name} 순서 이동`}
                                        onPointerDown={(e) =>
                                          startReorderDrag(
                                            e,
                                            'strength',
                                            part,
                                            ex.id,
                                            displayedItemIds
                                          )
                                        }
                                        onContextMenu={(e) => e.preventDefault()}
                                        style={{ touchAction: 'none' }}
                                        className="group w-6 h-6 rounded-lg flex items-center justify-center text-stone-400 active:text-stone-900 active:bg-stone-100 cursor-grab active:cursor-grabbing shrink-0"
                                      >
                                        <svg
                                          viewBox="0 0 24 24"
                                          fill="none"
                                          stroke="currentColor"
                                          strokeWidth="2"
                                          strokeLinecap="round"
                                          aria-hidden="true"
                                          className={`w-3.5 h-3.5 transition-opacity ${
                                            isRowDragged
                                              ? 'opacity-100 text-stone-900'
                                              : 'opacity-45 group-active:opacity-100'
                                          }`}
                                        >
                                          <line x1="5" y1="5" x2="19" y2="5" />
                                          <line x1="5" y1="12" x2="19" y2="12" />
                                          <line x1="5" y1="19" x2="19" y2="19" />
                                        </svg>
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setExerciseModal({
                                          mode: 'edit',
                                          initialExercise: ex,
                                        })
                                      }
                                      className="flex-1 min-w-0 py-0.5 text-left flex items-center gap-1.5 flex-wrap active:opacity-70"
                                    >
                                      <span className="text-sm font-semibold text-stone-900 truncate">
                                        {ex.name}
                                      </span>
                                      <EquipmentBadge
                                        equipment={ex.equipment}
                                        machineBrand={ex.machineBrand}
                                        colorStyle={eqStyle}
                                        compact
                                      />
                                      {isDurationExercise(ex) && (
                                        <span className="inline-flex items-center px-1.5 py-0.5 text-[10px] rounded-md border border-stone-200 bg-[#FAF9F6] text-stone-600 font-semibold shrink-0">
                                          시간
                                        </span>
                                      )}
                                      {isUnilateralExercise(ex) && (
                                        <span className="inline-flex items-center px-1.5 py-0.5 text-[10px] rounded-md border border-stone-200 bg-[#FAF9F6] text-stone-600 font-semibold shrink-0">
                                          편측
                                        </span>
                                      )}
                                    </button>
                                  </div>
                                </SwipeToDeleteRow>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </section>
                  );
                })}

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
                  {displayedCardioExercises.length === 0 ? (
                    <div className="px-4 py-6 text-center text-xs text-stone-400">
                      등록된 유산소 종목이 없습니다.
                    </div>
                  ) : (
                    displayedCardioExercises.map((ex) => {
                      const rowKey = `cardio_${ex.id}`;
                      const isRowDragged =
                        dragState?.scope === 'cardio' && dragState.activeId === ex.id;
                      return (
                        <div
                          key={ex.id}
                          ref={(el) => {
                            dragItemRefs.current[`cardio_all_${ex.id}`] = el;
                          }}
                          className={
                            isRowDragged
                              ? 'relative z-20 bg-white shadow-md ring-1 ring-stone-300'
                              : ''
                          }
                        >
                          <SwipeToDeleteRow
                            isOpen={swipedExerciseKey === rowKey}
                            onOpenChange={(open) => setSwipedExerciseKey(open ? rowKey : null)}
                            onBeforeSwipe={() => {
                              if (swipedExerciseKey && swipedExerciseKey !== rowKey) {
                                setSwipedExerciseKey(null);
                              }
                            }}
                            onDelete={() =>
                              setDeleteExerciseConfirm({
                                type: 'cardio',
                                id: ex.id,
                                name: ex.name,
                              })
                            }
                            deleteAriaLabel={`${ex.name} 삭제`}
                          >
                            <div className="w-full px-3 py-3.5 text-left flex items-center gap-2 select-none">
                              {displayedCardioExercises.length >= 2 && (
                                <button
                                  type="button"
                                  data-no-swipe-back="true"
                                  aria-label={`${ex.name} 순서 이동`}
                                  onPointerDown={(e) =>
                                    startReorderDrag(e, 'cardio', 'all', ex.id, displayedCardioIds)
                                  }
                                  onContextMenu={(e) => e.preventDefault()}
                                  style={{ touchAction: 'none' }}
                                  className="group w-6 h-6 rounded-lg flex items-center justify-center text-stone-400 active:text-stone-900 active:bg-stone-100 cursor-grab active:cursor-grabbing shrink-0"
                                >
                                  <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    aria-hidden="true"
                                    className={`w-3.5 h-3.5 transition-opacity ${
                                      isRowDragged
                                        ? 'opacity-100 text-stone-900'
                                        : 'opacity-45 group-active:opacity-100'
                                    }`}
                                  >
                                    <line x1="5" y1="5" x2="19" y2="5" />
                                    <line x1="5" y1="12" x2="19" y2="12" />
                                    <line x1="5" y1="19" x2="19" y2="19" />
                                  </svg>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  setCardioModal({
                                    mode: 'edit',
                                    initialExercise: ex,
                                  })
                                }
                                className="flex-1 min-w-0 py-0.5 text-left flex items-center gap-1.5 flex-wrap active:opacity-70"
                              >
                                <span className="text-sm font-semibold text-stone-900 truncate">
                                  {ex.name}
                                </span>
                                <CardioZoneBadge zone={ex.zone} isDark={isDark} compact />
                              </button>
                            </div>
                          </SwipeToDeleteRow>
                        </div>
                      );
                    })
                  )}
                </section>
              </>
            )}
          </main>
        );
      })()}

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
          isDark={isDark}
          onClose={() => setCardioModal(null)}
          onSubmit={(payload) => {
            if (cardioModal.mode === 'add') onAddCardioExercise(payload);
            else onUpdateCardioExercise(cardioModal.initialExercise.id, payload);
          }}
        />
      )}

      {deleteExerciseConfirm && (
        <ConfirmModal
          title="종목 삭제"
          description={`"${deleteExerciseConfirm.name}" 종목을 삭제할까요?\n해당 종목의 기록과 루틴 항목도 함께 삭제되며, 삭제 후에는 복구할 수 없습니다.`}
          confirmLabel="삭제"
          danger
          onCancel={() => setDeleteExerciseConfirm(null)}
          onConfirm={() => {
            const target = deleteExerciseConfirm;
            setDeleteExerciseConfirm(null);
            setSwipedExerciseKey(null);
            if (target.type === 'strength') {
              onDeleteExercise?.(target.id);
            } else {
              onDeleteCardioExercise?.(target.id);
            }
          }}
        />
      )}
    </div>
  );
}
