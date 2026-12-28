import React, { useState, useEffect, useMemo, useRef } from 'react';
import { ChevronRight } from 'lucide-react';
import { ANALYSIS_PERIOD_OPTIONS } from '../constants/tokens';
import {
  shiftDateKey,
  formatKoreanDate,
  formatDuration,
  formatDurationSeconds,
  isDurationExercise,
  formatSetMetricShort,
  calculate1RM,
  isSetRecorded,
  isCardioLogRecorded,
  formatNumber,
  getBodyPartHexColor,
  getEquipmentStyle,
  getCardioStyle,
  getEffectiveCardioZone,
  formatCardioMetricsList,
} from '../utils/workoutUtils';
import {
  HorizontalSwipeRow,
  WorkoutModeToggle,
  AnalysisModeToggle,
  EquipmentBadge,
  CardioZoneBadge,
} from '../components/CommonComponents';
import { MiniBarChart, MiniLineChart } from '../components/Charts';

// ============================================================================
// 8. 분석 탭 (AnalysisView - 근력 / 유산소 토글)
// ============================================================================

export default function AnalysisView({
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
  onSwitchToBodyAnalysis,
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
      const isDur = isDurationExercise(ex);
      const w = isDur ? 0 : Number(s.weight) || 0;
      const r = isDur ? 0 : Number(s.reps) || 0;
      const dur = isDur ? Number(s.durationSeconds) || 0 : 0;
      const vol = w * r;
      const rm = isDur ? null : calculate1RM(w, r);

      if (!dateMap[s.date]) {
        dateMap[s.date] = {
          date: s.date,
          volume: 0,
          setCount: 0,
          max1RM: null,
          maxWeight: 0,
          maxReps: 0,
          maxDuration: 0,
          totalDuration: 0,
          exerciseGroups: {},
        };
      }
      const bucket = dateMap[s.date];
      bucket.volume += vol;
      bucket.setCount += 1;
      if (w > bucket.maxWeight) bucket.maxWeight = w;
      if (r > bucket.maxReps) bucket.maxReps = r;
      if (dur > bucket.maxDuration) bucket.maxDuration = dur;
      bucket.totalDuration += dur;
      if (rm !== null && (bucket.max1RM === null || rm > bucket.max1RM)) {
        bucket.max1RM = rm;
      }

      if (!bucket.exerciseGroups[ex.id]) {
        bucket.exerciseGroups[ex.id] = {
          exercise: ex,
          sets: [],
          volume: 0,
          totalDuration: 0,
          maxDuration: 0,
        };
      }
      bucket.exerciseGroups[ex.id].sets.push(s);
      bucket.exerciseGroups[ex.id].volume += vol;
      bucket.exerciseGroups[ex.id].totalDuration += dur;
      if (dur > bucket.exerciseGroups[ex.id].maxDuration) {
        bucket.exerciseGroups[ex.id].maxDuration = dur;
      }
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
    let periodMaxDuration = 0;
    let periodTotalDuration = 0;

    for (const b of periodSortedAsc) {
      periodTotalVolume += b.volume;
      periodTotalSets += b.setCount;
      if (b.maxWeight > periodMaxWeight) periodMaxWeight = b.maxWeight;
      if (b.max1RM !== null && b.max1RM > periodMax1RM) periodMax1RM = b.max1RM;
      if (b.maxDuration > periodMaxDuration) periodMaxDuration = b.maxDuration;
      periodTotalDuration += b.totalDuration;
    }

    const overallMaxWeight = allSortedAsc.reduce((m, b) => Math.max(m, b.maxWeight), 0);
    const allSortedDesc = [...allSortedAsc].reverse();
    const isDurationOnly = isDurationExercise(activeExercise);

    return {
      periodSortedAsc,
      recentHistory: allSortedDesc.slice(0, 3),
      periodTotalSets,
      periodSessions: periodSortedAsc.length,
      periodTotalVolume,
      periodMaxWeight,
      periodMax1RM,
      periodMaxDuration,
      periodTotalDuration,
      isDurationOnly,
      isBodyweightOnly:
        !isDurationOnly && activeExercise?.equipment === 'bodyweight' && overallMaxWeight === 0,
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

  // 좌우 스와이프로 신체 ↔ 운동(근력) ↔ 운동(유산소) 전환
  const [swipeX, setSwipeX] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);
  const swipeStateRef = useRef(null);
  const suppressSwipeClickRef = useRef(false);
  const removeSwipeListenersRef = useRef(null);
  const navRef = useRef({ mode, onChangeMode, onSwitchToBodyAnalysis });
  navRef.current = { mode, onChangeMode, onSwitchToBodyAnalysis };

  useEffect(() => {
    return () => {
      if (removeSwipeListenersRef.current) {
        removeSwipeListenersRef.current();
        removeSwipeListenersRef.current = null;
      }
    };
  }, []);

  const handlePagePointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const target = e.target;
    if (target instanceof HTMLElement && target.closest('[data-horizontal-scroll]')) {
      return;
    }

    if (removeSwipeListenersRef.current) {
      removeSwipeListenersRef.current();
      removeSwipeListenersRef.current = null;
    }

    swipeStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: Date.now(),
      locked: null,
      dx: 0,
    };

    const handleMove = (ev) => {
      const state = swipeStateRef.current;
      if (!state || ev.pointerId !== state.pointerId) return;

      const dx = ev.clientX - state.startX;
      const dy = ev.clientY - state.startY;

      if (state.locked === null) {
        if (Math.hypot(dx, dy) < 12) return;
        if (Math.abs(dy) >= Math.abs(dx)) {
          swipeStateRef.current = null;
          detach();
          return;
        }
        state.locked = 'swipe';
        suppressSwipeClickRef.current = true;
        setIsSwiping(true);
      }

      if (state.locked === 'swipe') {
        state.dx = dx;
        const { mode: curMode, onSwitchToBodyAnalysis: toBody } = navRef.current;
        const isAtRightEdge = curMode === 'cardio' && dx < 0;
        const isAtLeftEdge = curMode === 'strength' && !toBody && dx > 0;
        const factor = isAtRightEdge || isAtLeftEdge ? 0.16 : 0.42;
        setSwipeX(Math.max(-68, Math.min(68, dx * factor)));
      }
    };

    const handleEnd = (ev) => {
      const state = swipeStateRef.current;
      if (!state || (ev && ev.pointerId !== state.pointerId)) return;

      swipeStateRef.current = null;
      detach();

      if (state.locked === 'swipe') {
        const elapsed = Math.max(1, Date.now() - state.startTime);
        const velocity = state.dx / elapsed;
        const { mode: curMode, onChangeMode: changeMode, onSwitchToBodyAnalysis: toBody } =
          navRef.current;

        const swipedLeft = state.dx <= -48 || (state.dx <= -26 && velocity <= -0.3);
        const swipedRight = state.dx >= 48 || (state.dx >= 26 && velocity >= 0.3);

        if (swipedLeft && curMode === 'strength') {
          changeMode('cardio');
        } else if (swipedRight) {
          if (curMode === 'cardio') {
            changeMode('strength');
          } else if (curMode === 'strength' && toBody) {
            toBody();
          }
        }

        setIsSwiping(false);
        setSwipeX(0);
        setTimeout(() => {
          suppressSwipeClickRef.current = false;
        }, 0);
      }
    };

    const detach = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleEnd);
      window.removeEventListener('pointercancel', handleEnd);
      if (removeSwipeListenersRef.current === detach) {
        removeSwipeListenersRef.current = null;
      }
    };

    removeSwipeListenersRef.current = detach;
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleEnd);
    window.addEventListener('pointercancel', handleEnd);
  };

  const handlePageClickCapture = (e) => {
    if (suppressSwipeClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
      suppressSwipeClickRef.current = false;
    }
  };

  return (
    <div
      onPointerDown={handlePagePointerDown}
      onClickCapture={handlePageClickCapture}
      style={{ touchAction: 'pan-y' }}
      className="min-h-screen flex flex-col pb-28 overflow-x-hidden"
    >
      <header className="px-4 pt-5 pb-3 flex items-end justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-stone-400 tracking-wide">ANALYSIS</p>
          <h1 className="text-xl font-bold text-stone-900 tracking-tight">트레이닝 분석</h1>
        </div>

        {onSwitchToBodyAnalysis && (
          <AnalysisModeToggle
            mode="training"
            onChange={(next) => {
              if (next === 'body') onSwitchToBodyAnalysis();
            }}
          />
        )}
      </header>

      <div className="px-4 pb-3">
        <WorkoutModeToggle mode={mode} onChange={onChangeMode} />
      </div>

      <div
        style={{
          transform: `translate3d(${swipeX}px, 0, 0)`,
          opacity: 1 - Math.min(0.32, Math.abs(swipeX) / 140),
          transition: isSwiping
            ? 'none'
            : 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease-out',
        }}
      >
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
              ) : strengthData.isDurationOnly ? (
                <>
                  <div className="p-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200/70">
                    <p className="text-[10px] font-medium text-stone-400">최장 시간</p>
                    <p className="text-sm font-bold text-stone-900 mt-0.5">
                      {strengthData.periodMaxDuration > 0
                        ? formatDurationSeconds(strengthData.periodMaxDuration)
                        : '-'}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200/70">
                    <p className="text-[10px] font-medium text-stone-400">총 누적 시간</p>
                    <p className="text-sm font-bold text-stone-900 mt-0.5">
                      {strengthData.periodTotalDuration > 0
                        ? formatDurationSeconds(strengthData.periodTotalDuration)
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
              ) : strengthData.isDurationOnly ? (
                <>
                  <div className="p-3.5 rounded-2xl border border-stone-200/80 bg-white">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-xs font-bold text-stone-800">일별 최장 시간 (초)</h3>
                      <span className="text-[10px] font-medium text-stone-400">{periodLabel}</span>
                    </div>
                    <MiniLineChart
                      data={strengthData.periodSortedAsc
                        .filter((d) => d.maxDuration > 0)
                        .map((d) => ({
                          date: d.date,
                          value: d.maxDuration,
                          decimals: 0,
                        }))}
                      color={partHex}
                      unit="초"
                      emptyText={`${periodLabel} 시간 기록이 없습니다.`}
                      isDark={isDark}
                    />
                  </div>
                  <div className="p-3.5 rounded-2xl border border-stone-200/80 bg-white">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-xs font-bold text-stone-800">일별 총 누적 시간 (초)</h3>
                      <span className="text-[10px] font-medium text-stone-400">{periodLabel}</span>
                    </div>
                    <MiniBarChart
                      data={strengthData.periodSortedAsc
                        .filter((d) => d.totalDuration > 0)
                        .map((d) => ({
                          date: d.date,
                          value: d.totalDuration,
                          decimals: 0,
                        }))}
                      color={partHex}
                      unit="초"
                      emptyText={`${periodLabel} 시간 기록이 없습니다.`}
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
                      const isDur = isDurationExercise(activeExercise);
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
                              {isDur ? (
                                g.totalDuration > 0 && (
                                  <>
                                    <span className="text-stone-300">·</span>
                                    <span className="font-semibold text-stone-700">
                                      총 {formatDurationSeconds(g.totalDuration)}
                                    </span>
                                  </>
                                )
                              ) : (
                                <>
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
                                    {s.setOrder}세트 · {formatSetMetricShort(s, activeExercise)}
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
                            {bucket.setCount}세트
                            {bucket.volume > 0 ? ` · ${formatNumber(bucket.volume)}kg` : ''}
                            {bucket.totalDuration > 0
                              ? ` · ${formatDurationSeconds(bucket.totalDuration)}`
                              : ''}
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
                                          {s.setOrder}세트 · {formatSetMetricShort(s, g.exercise)}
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
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs shrink-0 border transition-colors bg-white ${
                      isSelected
                        ? 'font-bold text-stone-900'
                        : 'border-stone-200 text-stone-600 font-medium'
                    }`}
                    style={isSelected ? { borderColor: cardioStyle.dotHex } : undefined}
                  >
                    <span>{ex.name}</span>
                    <CardioZoneBadge zone={ex.zone} isDark={isDark} compact />
                  </button>
                );
              })}
            </HorizontalSwipeRow>
          </div>

          <div className="px-4 pt-4 pb-2 flex items-start justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0 pt-0.5 flex-wrap">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: cardioStyle.dotHex }}
              />
              <h2 className="text-base font-bold text-stone-900 truncate">
                {activeCardioExercise ? activeCardioExercise.name : '유산소 전체'}
              </h2>
              {activeCardioExercise && (
                <CardioZoneBadge zone={activeCardioExercise.zone} isDark={isDark} compact />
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
                        const effectiveZone = getEffectiveCardioZone(log, exercise);
                        return (
                          <button
                            key={log.id}
                            type="button"
                            onClick={() => onOpenCardioHistoryRecord(bucket.date, exercise.id, log.id)}
                            className="w-full text-left px-3 py-2.5 active:bg-stone-50 space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                                <span className="text-xs font-bold text-stone-900 truncate">
                                  {exercise.name}
                                </span>
                                <CardioZoneBadge zone={effectiveZone} isDark={isDark} compact />
                              </div>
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
    </div>
  );
}
