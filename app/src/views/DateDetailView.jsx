import React, { useState, useEffect, useMemo, useRef } from 'react';
import { ChevronRight, Plus, Pencil, Trash2, MessageSquare, ArrowLeft } from 'lucide-react';
import { DEFAULT_BODY_SETTINGS } from '../constants/tokens';
import {
  formatKoreanDateWithDay,
  formatDuration,
  formatDurationSeconds,
  isDurationExercise,
  isUnilateralExercise,
  isUnilateralSet,
  calculate1RM,
  isSetRecorded,
  isSetCompleted,
  isSetPartiallyCompleted,
  countLogicalSets,
  getSetVolume,
  getUnilateralAsymmetryLabel,
  formatSetMetricShort,
  formatNumber,
  getBodyPartHexColor,
  getEquipmentStyle,
  getEffectiveCardioZone,
  isBodyLogRecorded,
  computeBodyMetrics,
  normalizeBodyFieldOrder,
} from '../utils/workoutUtils';
import {
  EquipmentBadge,
  CardioZoneBadge,
  ConfirmModal,
  SwipeSegmentedToggle,
} from '../components/CommonComponents';

const SWIPE_DELETE_ACTION_WIDTH = 76;
const RIGHT_EDGE_SWIPE_ZONE = 40;

function SwipeToDeleteCard({
  isOpen,
  onOpenChange,
  onBeforeSwipe,
  onDelete,
  deleteAriaLabel,
  shouldIgnoreSwipeStart = null,
  children,
}) {
  const [dragOffset, setDragOffset] = useState(null);
  const dragRef = useRef(null);
  const suppressClickRef = useRef(false);
  const isOpenRef = useRef(isOpen);
  const onOpenChangeRef = useRef(onOpenChange);
  const onBeforeSwipeRef = useRef(onBeforeSwipe);
  const shouldIgnoreSwipeStartRef = useRef(shouldIgnoreSwipeStart);
  const removeListenersRef = useRef(null);

  isOpenRef.current = isOpen;
  onOpenChangeRef.current = onOpenChange;
  onBeforeSwipeRef.current = onBeforeSwipe;
  shouldIgnoreSwipeStartRef.current = shouldIgnoreSwipeStart;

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
    if (!isOpenRef.current && shouldIgnoreSwipeStartRef.current?.(e.clientX)) {
      return;
    }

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
            state.currentOffset <= -36 || (state.currentOffset <= -20 && velocity <= -0.3);
        } else {
          shouldOpen = !(
            state.currentOffset >= -SWIPE_DELETE_ACTION_WIDTH + 24 ||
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
      className="relative rounded-2xl shadow-sm overflow-hidden"
      data-swipe-delete-card="true"
      data-swipe-delete-open={isOpen ? 'true' : undefined}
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
          className="h-full flex flex-col items-center justify-center gap-1 text-white active:bg-rose-700 transition-colors shrink-0"
        >
          <Trash2 className="w-5 h-5" />
          <span className="text-[11px] font-bold">삭제</span>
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
        className="relative z-10"
      >
        {children}
      </div>
    </div>
  );
}

// ============================================================================
// 2. 날짜별 상세 기록 화면 (DateDetailView)
// ============================================================================

const BODY_DETAIL_FIELDS = {
  weight: { label: '체중', unit: 'kg', allowDecimal: true },
  waist: { label: '허리둘레', unit: 'cm', allowDecimal: true },
  hrv: { label: 'HRV', unit: 'ms', allowDecimal: false },
  activeKcal: { label: '활동 칼로리', unit: 'kcal', allowDecimal: false },
  intakeKcal: { label: '섭취 칼로리', unit: 'kcal', allowDecimal: false },
  proteinG: { label: '단백질', unit: 'g', allowDecimal: false },
};

function formatBodyDetailMetric(val, unit, allowDecimal = false) {
  if (val === null || val === undefined || val === '') return '-';
  const num = Number(val);
  if (!Number.isFinite(num)) return '-';
  const decimals = allowDecimal && num % 1 !== 0 ? 1 : 0;
  return `${formatNumber(num, decimals)}${unit}`;
}

export default function DateDetailView({
  dateKey,
  activeTab = 'workout',
  onChangeTab,
  exercises,
  cardioExercises,
  bodyPartColors,
  equipmentColors,
  cardioColor,
  isDark = false,
  workoutSets,
  cardioLogs,
  bodyLogs = {},
  bodySettings = DEFAULT_BODY_SETTINGS,
  onBack,
  onOpenExercisePicker,
  onOpenWorkoutLog,
  onOpenCardioLog,
  onOpenBodyLog,
  onDeleteExerciseForDate,
  onDeleteCardioLog,
  onDeleteAllForDate,
  onDeleteBodyLog,
}) {
  const [internalTab, setInternalTab] = useState(activeTab);
  const [showDeleteAllConfirm, setShowDeleteAllConfirm] = useState(false);
  const [openCardId, setOpenCardId] = useState(null);

  const detailTab = onChangeTab ? activeTab : internalTab;
  const handleChangeTab = (nextTab) => {
    if (nextTab === detailTab) return;
    setOpenCardId(null);
    if (onChangeTab) onChangeTab(nextTab);
    else setInternalTab(nextTab);
  };

  useEffect(() => {
    setOpenCardId(null);
  }, [dateKey, detailTab]);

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
        const vol = getSetVolume(s, ex);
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

    const strengthLogical = countLogicalSets(
      daySets.filter((s) => Boolean(exerciseMap[s.exerciseId]))
    );
    const hasAnyRecordedStrength = daySets.some(
      (s) => Boolean(exerciseMap[s.exerciseId]) && isSetRecorded(s)
    );

    const summaryParts = [];
    if (strengthList.length > 0) {
      const setLabel = !hasAnyRecordedStrength
        ? `${strengthLogical.total}세트`
        : `${strengthLogical.completed}세트${
            strengthLogical.partial > 0 ? ` (부분 ${strengthLogical.partial})` : ''
          }`;
      summaryParts.push(`근력 ${strengthList.length}종목 ${setLabel}`);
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

  const bodyData = useMemo(() => {
    const log = bodyLogs?.[dateKey] || null;
    const hasBody = isBodyLogRecorded(log);
    const metrics = computeBodyMetrics(log, bodySettings?.baseBmr ?? null);
    const fieldOrder = normalizeBodyFieldOrder(bodySettings?.fieldOrder);

    const metricItems = fieldOrder.map((key) => {
      const meta = BODY_DETAIL_FIELDS[key];
      return {
        key,
        label: meta.label,
        value: formatBodyDetailMetric(log?.[key], meta.unit, meta.allowDecimal),
      };
    });

    const summaryParts = [];
    if (hasBody) {
      if (log?.weight !== null && log?.weight !== undefined && log?.weight !== '' && Number.isFinite(Number(log.weight))) {
        summaryParts.push(`체중 ${formatBodyDetailMetric(log.weight, 'kg', true)}`);
      }
      if (metrics.deficit !== null) {
        const deficitLabel =
          metrics.deficit > 0 ? '적자' : metrics.deficit < 0 ? '초과' : '균형';
        summaryParts.push(`${deficitLabel} ${formatNumber(Math.abs(metrics.deficit))}kcal`);
      } else if (metrics.intakeKcal !== null) {
        summaryParts.push(`섭취 ${formatNumber(metrics.intakeKcal)}kcal`);
      }
      if (summaryParts.length === 0 && log?.memo && log.memo.trim()) {
        summaryParts.push('특이점 메모 기록됨');
      }
    }

    return {
      log,
      hasBody,
      metrics,
      metricItems,
      summaryLine: summaryParts.join(' · '),
    };
  }, [bodyLogs, bodySettings?.baseBmr, bodySettings?.fieldOrder, dateKey]);

  const headerSubtitle =
    detailTab === 'workout'
      ? dayData.hasAny
        ? dayData.summaryLine
        : ''
      : bodyData.hasBody
      ? bodyData.summaryLine
      : '';

  // 운동 ↔ 신체 탭 스와이프 전환
  // - 운동 탭: 카드 밖 빈 공간·상단 바·화면 오른쪽 끝에서 우→좌 스와이프 시 신체로 전환
  // - 신체 탭: 좌→우 스와이프 시 운동으로 전환 (열린 삭제 트레이는 먼저 닫힘)
  const [swipeX, setSwipeX] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);
  const pageRef = useRef(null);
  const swipeStateRef = useRef(null);
  const removePageSwipeListenersRef = useRef(null);
  const suppressPageClickRef = useRef(false);
  const detailTabRef = useRef(detailTab);
  const openCardIdRef = useRef(openCardId);
  const handleChangeTabRef = useRef(handleChangeTab);

  detailTabRef.current = detailTab;
  openCardIdRef.current = openCardId;
  handleChangeTabRef.current = handleChangeTab;

  const isInRightEdgeZone = (clientX) => {
    const rect = pageRef.current?.getBoundingClientRect();
    if (rect) {
      return rect.right - clientX <= RIGHT_EDGE_SWIPE_ZONE;
    }
    return typeof window !== 'undefined' && window.innerWidth - clientX <= RIGHT_EDGE_SWIPE_ZONE;
  };

  useEffect(() => {
    setSwipeX(0);
    setIsSwiping(false);
  }, [dateKey, detailTab]);

  useEffect(() => {
    return () => {
      if (removePageSwipeListenersRef.current) {
        removePageSwipeListenersRef.current();
        removePageSwipeListenersRef.current = null;
      }
    };
  }, []);

  const handlePagePointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    const target = e.target;
    if (target instanceof HTMLElement) {
      if (target.closest('input, textarea, select, [data-swipe-delete-open="true"]')) return;
    }

    const currentTab = detailTabRef.current;
    if (currentTab === 'workout') {
      if (openCardIdRef.current !== null) return;
      const startedOnCard =
        target instanceof HTMLElement && Boolean(target.closest('[data-swipe-delete-card="true"]'));
      if (startedOnCard && !isInRightEdgeZone(e.clientX)) {
        return;
      }
    }

    if (removePageSwipeListenersRef.current) {
      removePageSwipeListenersRef.current();
      removePageSwipeListenersRef.current = null;
    }

    const expected = currentTab === 'workout' ? 'toBody' : 'toWorkout';
    swipeStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: Date.now(),
      expected,
      locked: null,
      lastDx: 0,
    };

    const handleMove = (ev) => {
      const state = swipeStateRef.current;
      if (!state || ev.pointerId !== state.pointerId) return;

      const dx = ev.clientX - state.startX;
      const dy = ev.clientY - state.startY;

      if (state.locked === null) {
        if (Math.hypot(dx, dy) < 10) return;
        if (Math.abs(dy) >= Math.abs(dx)) {
          swipeStateRef.current = null;
          detach();
          return;
        }
        if (state.expected === 'toBody' && dx >= 0) {
          swipeStateRef.current = null;
          detach();
          return;
        }
        if (state.expected === 'toWorkout' && dx <= 0) {
          swipeStateRef.current = null;
          detach();
          return;
        }
        state.locked = 'swipe';
        suppressPageClickRef.current = true;
        setIsSwiping(true);
      }

      if (state.locked === 'swipe') {
        state.lastDx = dx;
        const nextOffset =
          state.expected === 'toBody'
            ? Math.max(-96, Math.min(0, dx * 0.45))
            : Math.min(96, Math.max(0, dx * 0.45));
        setSwipeX(nextOffset);
      }
    };

    const handleEnd = (ev) => {
      const state = swipeStateRef.current;
      if (!state || (ev && ev.pointerId !== state.pointerId)) return;

      swipeStateRef.current = null;
      detach();

      if (state.locked === 'swipe') {
        const dx = state.lastDx;
        const elapsed = Math.max(1, Date.now() - state.startTime);
        const velocity = dx / elapsed;

        if (state.expected === 'toBody' && (dx <= -52 || (dx <= -28 && velocity <= -0.35))) {
          handleChangeTabRef.current?.('body');
        } else if (state.expected === 'toWorkout' && (dx >= 52 || (dx >= 28 && velocity >= 0.35))) {
          handleChangeTabRef.current?.('workout');
        }

        setIsSwiping(false);
        setSwipeX(0);
        setTimeout(() => {
          suppressPageClickRef.current = false;
        }, 0);
      }
    };

    const detach = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleEnd);
      window.removeEventListener('pointercancel', handleEnd);
      if (removePageSwipeListenersRef.current === detach) {
        removePageSwipeListenersRef.current = null;
      }
    };

    removePageSwipeListenersRef.current = detach;
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleEnd);
    window.addEventListener('pointercancel', handleEnd);
  };

  const handlePageClickCapture = (e) => {
    if (suppressPageClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
      suppressPageClickRef.current = false;
    }
  };

  return (
    <div
      ref={pageRef}
      data-no-swipe-back={detailTab === 'body' ? 'true' : undefined}
      onPointerDown={handlePagePointerDown}
      onClickCapture={handlePageClickCapture}
      className="min-h-screen flex flex-col"
      style={{
        paddingBottom: 'calc(9.5rem + env(safe-area-inset-bottom))',
        touchAction: 'pan-y',
      }}
    >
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
            {headerSubtitle && (
              <p className="text-[11px] text-stone-400 tabular-nums truncate">
                {headerSubtitle}
              </p>
            )}
          </div>
        </div>

        <SwipeSegmentedToggle
          options={[
            { key: 'workout', label: '운동' },
            { key: 'body', label: '신체' },
          ]}
          value={detailTab}
          onChange={handleChangeTab}
          ariaLabel="기록 유형 전환"
          className="inline-flex items-center shrink-0"
          buttonClassName="px-3 py-1.5 rounded-lg text-xs"
        />
      </header>

      <main className="px-4 pt-4 flex-1 overflow-x-clip">
        <div
          className="space-y-5"
          style={{
            transform: `translate3d(${swipeX}px, 0, 0)`,
            opacity: 1 - Math.min(0.32, Math.abs(swipeX) / 140),
            transition: isSwiping
              ? 'none'
              : 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease-out',
          }}
        >
        {detailTab === 'workout' ? (
          !dayData.hasAny ? (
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
                {dayData.strengthList.map(({ exercise, sets }) => {
                  const partHex = getBodyPartHexColor(exercise.bodyPart, bodyPartColors);
                  const eqStyle = getEquipmentStyle(exercise.equipment, equipmentColors, isDark);
                  const cardKey = `strength_${exercise.id}`;

                  return (
                    <SwipeToDeleteCard
                      key={exercise.id}
                      isOpen={openCardId === cardKey}
                      onOpenChange={(next) =>
                        setOpenCardId(
                          next ? cardKey : (prev) => (prev === cardKey ? null : prev)
                        )
                      }
                      onBeforeSwipe={() =>
                        setOpenCardId((prev) => (prev && prev !== cardKey ? null : prev))
                      }
                      onDelete={() => onDeleteExerciseForDate(dateKey, exercise.id)}
                      deleteAriaLabel={`${exercise.name} 기록 삭제`}
                      shouldIgnoreSwipeStart={isInRightEdgeZone}
                    >
                      <article className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
                        <button
                          type="button"
                          onClick={() => onOpenWorkoutLog(exercise.id)}
                          className="w-full text-left px-3.5 py-2.5 border-b border-stone-100 flex items-center justify-between gap-2 active:bg-stone-50 transition-colors"
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <h3 className="text-base font-bold text-stone-900 truncate leading-snug">
                              {exercise.name}
                            </h3>
                            <EquipmentBadge
                              equipment={exercise.equipment}
                              machineBrand={exercise.machineBrand}
                              colorStyle={eqStyle}
                              compact
                            />
                            {isUnilateralExercise(exercise) && (
                              <span className="inline-flex items-center px-1.5 py-0.5 text-[10px] rounded-md border border-stone-200 bg-[#FAF9F6] text-stone-600 font-semibold shrink-0">
                                편측
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-stone-400 shrink-0">
                              <span
                                className="w-1.5 h-1.5 rounded-full shrink-0"
                                style={{ backgroundColor: partHex }}
                              />
                              <span>{exercise.bodyPart}</span>
                            </span>
                          </div>

                          <ChevronRight className="w-4 h-4 text-stone-300 shrink-0" />
                        </button>

                        <div className="px-3 py-2">
                          {sets.some((s) => isUnilateralSet(s)) ? (
                            <div className="divide-y divide-stone-100">
                              {sets.map((s) => {
                                const hasMemo = Boolean(s.memo && s.memo.trim());
                                const isPartial = isSetPartiallyCompleted(s);
                                const isDone = isSetCompleted(s);
                                const asym = getUnilateralAsymmetryLabel(s, exercise);
                                return (
                                  <div key={s.id} className="py-2 space-y-1">
                                    <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                                      <div className="flex items-center gap-1.5 min-w-0">
                                        <span className="font-bold text-stone-500 shrink-0">
                                          {s.setOrder}세트
                                        </span>
                                        <span className="font-semibold text-stone-900 truncate">
                                          {formatSetMetricShort(s, exercise)}
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-1 shrink-0">
                                        {isPartial && (
                                          <span className="px-1.5 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-[10px] font-bold text-amber-700">
                                            부분 1/2
                                          </span>
                                        )}
                                        {asym && (
                                          <span className="px-1.5 py-0.5 rounded-md bg-[#FAF9F6] border border-stone-200 text-[10px] font-semibold text-stone-600">
                                            {asym}
                                          </span>
                                        )}
                                        {isDone && !asym && (
                                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                                        )}
                                      </div>
                                    </div>

                                    {hasMemo && (
                                      <div className="px-2.5 py-1 rounded-lg bg-[#FAF9F6] border border-stone-200/70 text-[11px] text-stone-600 leading-relaxed">
                                        {s.memo}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          ) : isDurationExercise(exercise) ? (
                            <>
                              <div className="grid grid-cols-[44px_1fr] gap-1 pb-1.5 border-b border-stone-100 text-[10px] font-semibold text-stone-400 text-center">
                                <span>세트</span>
                                <span>유지 시간</span>
                              </div>

                              <div className="divide-y divide-stone-100">
                                {sets.map((s) => {
                                  const durLabel = formatDurationSeconds(s.durationSeconds);
                                  const hasMemo = Boolean(s.memo && s.memo.trim());
                                  return (
                                    <div key={s.id} className="py-2">
                                      <div className="grid grid-cols-[44px_1fr] gap-1 items-center text-xs tabular-nums text-center">
                                        <span className="font-bold text-stone-500">{s.setOrder}</span>
                                        <span className="font-semibold text-stone-900">
                                          {durLabel || '-'}
                                        </span>
                                      </div>

                                      {hasMemo && (
                                        <div className="mt-1.5 ml-11 mr-1 px-2.5 py-1 rounded-lg bg-[#FAF9F6] border border-stone-200/70 text-[11px] text-stone-600 leading-relaxed">
                                          {s.memo}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="grid grid-cols-[40px_1fr_1fr_1fr] gap-1 pb-1.5 border-b border-stone-100 text-[10px] font-semibold text-stone-400 text-center">
                                <span>세트</span>
                                <span>무게(kg)</span>
                                <span>횟수</span>
                                <span>RM</span>
                              </div>

                              <div className="divide-y divide-stone-100">
                                {sets.map((s) => {
                                  const hasW = s.weight !== null && s.weight !== undefined && s.weight !== '';
                                  const hasR = s.reps !== null && s.reps !== undefined && s.reps !== '';
                                  const rm = calculate1RM(s.weight, s.reps);
                                  const hasMemo = Boolean(s.memo && s.memo.trim());

                                  return (
                                    <div key={s.id} className="py-2">
                                      <div className="grid grid-cols-[40px_1fr_1fr_1fr] gap-1 items-center text-xs tabular-nums text-center">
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
                                      </div>

                                      {hasMemo && (
                                        <div className="mt-1.5 ml-10 mr-1 px-2.5 py-1 rounded-lg bg-[#FAF9F6] border border-stone-200/70 text-[11px] text-stone-600 leading-relaxed">
                                          {s.memo}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </>
                          )}
                        </div>
                      </article>
                    </SwipeToDeleteCard>
                  );
                })}
              </section>
            )}

            {dayData.cardioList.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-xs font-bold text-stone-500 px-1">유산소</h2>
                {dayData.cardioList.map(({ log, exercise }) => {
                  const hasMemo = Boolean(log.memo && log.memo.trim());
                  const effectiveZone = getEffectiveCardioZone(log, exercise);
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

                  const cardKey = `cardio_${log.id}`;

                  return (
                    <SwipeToDeleteCard
                      key={log.id}
                      isOpen={openCardId === cardKey}
                      onOpenChange={(next) =>
                        setOpenCardId(
                          next ? cardKey : (prev) => (prev === cardKey ? null : prev)
                        )
                      }
                      onBeforeSwipe={() =>
                        setOpenCardId((prev) => (prev && prev !== cardKey ? null : prev))
                      }
                      onDelete={() => onDeleteCardioLog(log.id)}
                      deleteAriaLabel={`${exercise.name} 기록 삭제`}
                      shouldIgnoreSwipeStart={isInRightEdgeZone}
                    >
                      <article className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
                        <button
                          type="button"
                          onClick={() => onOpenCardioLog(exercise.id, log.id)}
                          className="w-full text-left px-3.5 py-2.5 border-b border-stone-100 flex items-center justify-between gap-2 active:bg-stone-50 transition-colors"
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <h3 className="text-base font-bold text-stone-900 truncate leading-snug">
                              {exercise.name}
                            </h3>
                            <CardioZoneBadge zone={effectiveZone} isDark={isDark} compact />
                          </div>
                          <ChevronRight className="w-4 h-4 text-stone-300 shrink-0" />
                        </button>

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
                    </SwipeToDeleteCard>
                  );
                })}
              </section>
            )}

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setShowDeleteAllConfirm(true)}
                className="px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold active:bg-rose-100"
              >
                전체 삭제
              </button>
            </div>
          </>
          )
        ) : !bodyData.hasBody ? (
          <div className="mt-16 text-center space-y-2">
            <p className="text-sm font-semibold text-stone-500">저장된 신체 기록이 없습니다.</p>
            <p className="text-xs text-stone-400">
              우측 하단 + 버튼을 눌러 신체·식단을 기록해 보세요.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <section className="space-y-3">
              <h2 className="text-xs font-bold text-stone-500 px-1">신체 · 식단</h2>
              <SwipeToDeleteCard
                isOpen={openCardId === 'body_record'}
                onOpenChange={(next) =>
                  setOpenCardId(
                    next ? 'body_record' : (prev) => (prev === 'body_record' ? null : prev)
                  )
                }
                onBeforeSwipe={() =>
                  setOpenCardId((prev) => (prev && prev !== 'body_record' ? null : prev))
                }
                onDelete={() => onDeleteBodyLog?.(dateKey)}
                deleteAriaLabel="신체 기록 삭제"
              >
                <article className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => onOpenBodyLog?.(dateKey)}
                    className="w-full text-left px-3.5 py-2.5 border-b border-stone-100 flex items-center justify-between gap-2 active:bg-stone-50 transition-colors"
                  >
                    <h3 className="text-base font-bold text-stone-900 truncate leading-snug">
                      신체 · 식단 기록
                    </h3>
                    <ChevronRight className="w-4 h-4 text-stone-300 shrink-0" />
                  </button>

                  <div className="p-3 space-y-2.5">
                    <div className="grid grid-cols-2 gap-2 tabular-nums">
                      {bodyData.metricItems.map((item) => (
                        <div
                          key={item.key}
                          className="px-3 py-2 rounded-xl bg-[#FAF9F6] border border-stone-200/70 flex items-center justify-between gap-2"
                        >
                          <span className="text-[11px] text-stone-400 shrink-0">{item.label}</span>
                          <span
                            className={`text-xs font-bold truncate ${
                              item.value === '-' ? 'text-stone-400' : 'text-stone-900'
                            }`}
                          >
                            {item.value}
                          </span>
                        </div>
                      ))}
                    </div>

                    {bodyData.log?.memo && bodyData.log.memo.trim() && (
                      <div className="px-2.5 py-1.5 rounded-lg bg-amber-50/70 border border-amber-200/60 text-xs text-stone-700 leading-relaxed flex items-start gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                        <span className="whitespace-pre-wrap break-words">
                          {bodyData.log.memo.trim()}
                        </span>
                      </div>
                    )}
                  </div>
                </article>
              </SwipeToDeleteCard>
            </section>

            {(bodyData.metrics.deficit !== null ||
              bodyData.metrics.bmrPlusTef !== null ||
              bodyData.metrics.effectiveBmr !== null) && (
              <section className="bg-white rounded-2xl border border-stone-200 shadow-sm px-4 py-4 space-y-3">
                <div className="text-center space-y-1.5">
                  <p className="text-[11px] font-semibold text-stone-400">칼로리 적자</p>
                  {bodyData.metrics.deficit !== null ? (
                    <>
                      <div className="flex items-center justify-center gap-2 tabular-nums">
                        <span
                          className={`text-2xl font-bold tracking-tight ${
                            bodyData.metrics.deficit > 0
                              ? 'text-emerald-600'
                              : bodyData.metrics.deficit < 0
                              ? 'text-rose-600'
                              : 'text-stone-800'
                          }`}
                        >
                          {formatNumber(Math.abs(bodyData.metrics.deficit))}
                          <span className="text-sm font-semibold ml-1">kcal</span>
                        </span>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-bold leading-none ${
                            bodyData.metrics.deficit > 0
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                              : bodyData.metrics.deficit < 0
                              ? 'bg-rose-50 border-rose-200 text-rose-700'
                              : 'bg-stone-100 border-stone-200 text-stone-600'
                          }`}
                        >
                          {bodyData.metrics.deficit > 0
                            ? '적자'
                            : bodyData.metrics.deficit < 0
                            ? '초과'
                            : '균형'}
                        </span>
                      </div>
                      <p className="text-[11px] text-stone-400 tabular-nums">
                        총 소비 {formatNumber(bodyData.metrics.totalBurn)} − 섭취{' '}
                        {formatNumber(bodyData.metrics.intakeKcal)} kcal
                      </p>
                    </>
                  ) : (
                    <p className="text-xs text-stone-400">
                      기준 BMR·섭취·활동 칼로리가 모두 입력되면 자동 계산됩니다.
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-stone-100 tabular-nums">
                  <div className="px-2.5 py-2 rounded-xl bg-[#FAF9F6] border border-stone-200/70 text-center">
                    <p className="text-[10px] font-medium text-stone-400">기준 BMR</p>
                    <p className="text-xs font-bold text-stone-900 mt-0.5">
                      {bodyData.metrics.effectiveBmr !== null
                        ? `${formatNumber(bodyData.metrics.effectiveBmr)}`
                        : '-'}
                    </p>
                  </div>
                  <div className="px-2.5 py-2 rounded-xl bg-[#FAF9F6] border border-stone-200/70 text-center">
                    <p className="text-[10px] font-medium text-stone-400">TEF (10%)</p>
                    <p className="text-xs font-bold text-stone-900 mt-0.5">
                      {bodyData.metrics.tef !== null ? `${formatNumber(bodyData.metrics.tef)}` : '-'}
                    </p>
                  </div>
                  <div className="px-2.5 py-2 rounded-xl bg-[#FAF9F6] border border-stone-200/70 text-center">
                    <p className="text-[10px] font-medium text-stone-400">BMR+TEF</p>
                    <p className="text-xs font-bold text-stone-900 mt-0.5">
                      {bodyData.metrics.bmrPlusTef !== null
                        ? `${formatNumber(bodyData.metrics.bmrPlusTef)}`
                        : '-'}
                    </p>
                  </div>
                </div>
              </section>
            )}
          </div>
        )}
        </div>
      </main>

      <div
        className="fixed left-1/2 -translate-x-1/2 w-full max-w-md pointer-events-none z-20 px-4 flex justify-end"
        style={{ bottom: 'calc(5.25rem + env(safe-area-inset-bottom))' }}
      >
        {detailTab === 'workout' ? (
          <button
            type="button"
            onClick={onOpenExercisePicker}
            aria-label="운동 추가"
            className="pointer-events-auto w-14 h-14 rounded-full bg-stone-900 text-white shadow-lg flex items-center justify-center active:scale-95 active:bg-stone-800 transition-transform"
          >
            <Plus className="w-6 h-6" strokeWidth={2.5} />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onOpenBodyLog?.(dateKey)}
            aria-label={bodyData.hasBody ? '신체 기록 편집' : '신체 기록 추가'}
            className="pointer-events-auto w-14 h-14 rounded-full bg-stone-900 text-white shadow-lg flex items-center justify-center active:scale-95 active:bg-stone-800 transition-transform"
          >
            {bodyData.hasBody ? (
              <Pencil className="w-5 h-5" strokeWidth={2.2} />
            ) : (
              <Plus className="w-6 h-6" strokeWidth={2.5} />
            )}
          </button>
        )}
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
