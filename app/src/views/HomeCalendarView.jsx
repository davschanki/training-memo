import React, { useState, useEffect, useMemo, useRef } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import {
  WEEKDAY_LABELS,
  INITIAL_BODY_BAR_COLOR,
  DEFAULT_BODY_SETTINGS,
} from '../constants/tokens';
import {
  formatDuration,
  formatDurationSeconds,
  isDurationExercise,
  isUnilateralExercise,
  isUnilateralSet,
  isSetRecorded,
  countLogicalSets,
  getSetPeakMetrics,
  isBodyLogRecorded,
  computeBodyMetrics,
  getBodyPartHexColor,
  getEquipmentStyle,
  getCardioStyle,
  getEffectiveCardioZone,
  formatWeightDisplay,
  formatCardioMetricsList,
  formatNumber,
} from '../utils/workoutUtils';
import {
  HorizontalSwipeRow,
  EquipmentBadge,
  CardioZoneBadge,
} from '../components/CommonComponents';

// ============================================================================
// 1. 홈 캘린더 화면 (HomeCalendarView)
// ============================================================================

export default function HomeCalendarView({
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
  bodyLogs = {},
  bodySettings = DEFAULT_BODY_SETTINGS,
  onSelectDate,
  onAddToday,
  onOpenTodayBodyLog,
  onOpenExerciseFromToday,
  onOpenCardioFromToday,
}) {
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const cardioStyle = getCardioStyle(cardioColor, isDark);
  const bodyBarColor = bodySettings?.barColor || INITIAL_BODY_BAR_COLOR;

  const [calendarSwipeX, setCalendarSwipeX] = useState(0);
  const [isCalendarDragging, setIsCalendarDragging] = useState(false);
  const calendarSwipeRef = useRef(null);
  const suppressCalendarClickRef = useRef(false);
  const removeCalendarListenersRef = useRef(null);
  const monthStateRef = useRef({ year, month, onChangeMonth });
  monthStateRef.current = { year, month, onChangeMonth };

  // 오늘의 기록 카드 (0: 트레이닝, 1: 신체) 좌우 스와이프 전환 상태
  const [todayCardPage, setTodayCardPage] = useState(0);
  const [cardSwipeX, setCardSwipeX] = useState(0);
  const [isCardDragging, setIsCardDragging] = useState(false);
  const cardSwipeRef = useRef(null);
  const suppressCardClickRef = useRef(false);
  const removeCardListenersRef = useRef(null);
  const todayCardPageRef = useRef(todayCardPage);
  todayCardPageRef.current = todayCardPage;

  useEffect(() => {
    return () => {
      if (removeCalendarListenersRef.current) {
        removeCalendarListenersRef.current();
        removeCalendarListenersRef.current = null;
      }
      if (removeCardListenersRef.current) {
        removeCardListenersRef.current();
        removeCardListenersRef.current = null;
      }
    };
  }, []);

  const handleCalendarPointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    if (removeCalendarListenersRef.current) {
      removeCalendarListenersRef.current();
      removeCalendarListenersRef.current = null;
    }

    calendarSwipeRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: Date.now(),
      locked: null,
      dx: 0,
    };

    const handleMove = (ev) => {
      const state = calendarSwipeRef.current;
      if (!state || ev.pointerId !== state.pointerId) return;

      const dx = ev.clientX - state.startX;
      const dy = ev.clientY - state.startY;

      if (state.locked === null) {
        if (Math.hypot(dx, dy) < 10) return;
        if (Math.abs(dy) >= Math.abs(dx)) {
          calendarSwipeRef.current = null;
          detach();
          return;
        }
        state.locked = 'swipe';
        suppressCalendarClickRef.current = true;
        setIsCalendarDragging(true);
      }

      if (state.locked === 'swipe') {
        state.dx = dx;
        setCalendarSwipeX(Math.max(-72, Math.min(72, dx * 0.45)));
      }
    };

    const handleEnd = (ev) => {
      const state = calendarSwipeRef.current;
      if (!state || (ev && ev.pointerId !== state.pointerId)) return;

      calendarSwipeRef.current = null;
      detach();

      if (state.locked === 'swipe') {
        const elapsed = Math.max(1, Date.now() - state.startTime);
        const velocity = state.dx / elapsed;
        if (Math.abs(state.dx) >= 48 || (Math.abs(state.dx) >= 26 && Math.abs(velocity) >= 0.3)) {
          const { year: curY, month: curM, onChangeMonth: changeMonth } = monthStateRef.current;
          if (state.dx < 0) {
            changeMonth(new Date(curY, curM + 1, 1));
          } else {
            changeMonth(new Date(curY, curM - 1, 1));
          }
        }
        setIsCalendarDragging(false);
        setCalendarSwipeX(0);
        setTimeout(() => {
          suppressCalendarClickRef.current = false;
        }, 0);
      }
    };

    const detach = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleEnd);
      window.removeEventListener('pointercancel', handleEnd);
      if (removeCalendarListenersRef.current === detach) {
        removeCalendarListenersRef.current = null;
      }
    };

    removeCalendarListenersRef.current = detach;
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleEnd);
    window.addEventListener('pointercancel', handleEnd);
  };

  const handleCalendarClickCapture = (e) => {
    if (suppressCalendarClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
      suppressCalendarClickRef.current = false;
    }
  };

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
        groups[ex.id] = { exercise: ex, sets: [], bestSet: null, bestDuration: null };
        groupOrder.push(ex.id);
      }
      groups[ex.id].sets.push(s);

      if (isSetRecorded(s)) {
        const peak = getSetPeakMetrics(s, ex);
        if (isDurationExercise(ex)) {
          if (
            peak.maxDuration > 0 &&
            (!groups[ex.id].bestDuration || peak.maxDuration > groups[ex.id].bestDuration)
          ) {
            groups[ex.id].bestDuration = peak.maxDuration;
          }
        } else if (peak.maxWeight > 0 || peak.maxWeightReps > 0) {
          const prevBest = groups[ex.id].bestSet;
          if (
            !prevBest ||
            peak.maxWeight > prevBest.weight ||
            (peak.maxWeight === prevBest.weight && peak.maxWeightReps > prevBest.reps)
          ) {
            groups[ex.id].bestSet = { weight: peak.maxWeight, reps: peak.maxWeightReps };
          }
        }
      }
    }

    const strengthItems = groupOrder.map((id) => {
      const g = groups[id];
      g.sets.sort((a, b) => a.setOrder - b.setOrder);
      const counts = countLogicalSets(g.sets);
      const hasRecorded = g.sets.some(isSetRecorded);
      return { ...g, logicalCounts: counts, hasRecorded };
    });

    const todayCardio = cardioLogs
      .filter((l) => l.date === todayKey && cardioExMap[l.exerciseId])
      .map((l) => ({ log: l, exercise: cardioExMap[l.exerciseId] }));

    const cardioTotalMins = todayCardio.reduce(
      (sum, item) => sum + (Number(item.log.durationMinutes) || 0),
      0
    );

    const todayStrengthSets = todaySets.filter((s) => Boolean(exerciseMap[s.exerciseId]));
    const todayStrengthLogical = countLogicalSets(todayStrengthSets);
    const hasAnyRecordedToday = todayStrengthSets.some(isSetRecorded);

    const summaryParts = [];
    if (strengthItems.length > 0) {
      const setLabel = !hasAnyRecordedToday
        ? `${todayStrengthLogical.total}세트`
        : `${todayStrengthLogical.completed}세트${
            todayStrengthLogical.partial > 0 ? ` (부분 ${todayStrengthLogical.partial})` : ''
          }`;
      summaryParts.push(`근력 ${strengthItems.length}종목 ${setLabel}`);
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

  const todayBodySummary = useMemo(() => {
    const log = bodyLogs[todayKey] || null;
    const hasBody = isBodyLogRecorded(log);
    const metrics = computeBodyMetrics(log, bodySettings?.baseBmr ?? null);
    return { log, hasBody, metrics };
  }, [bodyLogs, todayKey, bodySettings?.baseBmr]);

  const handleTodayCardPointerDown = (e) => {
    e.stopPropagation();
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    if (removeCardListenersRef.current) {
      removeCardListenersRef.current();
      removeCardListenersRef.current = null;
    }

    cardSwipeRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: Date.now(),
      locked: null,
      dx: 0,
    };

    const handleMove = (ev) => {
      const state = cardSwipeRef.current;
      if (!state || ev.pointerId !== state.pointerId) return;

      const dx = ev.clientX - state.startX;
      const dy = ev.clientY - state.startY;

      if (state.locked === null) {
        if (Math.hypot(dx, dy) < 10) return;
        if (Math.abs(dy) >= Math.abs(dx)) {
          cardSwipeRef.current = null;
          detach();
          return;
        }
        state.locked = 'swipe';
        suppressCardClickRef.current = true;
        setIsCardDragging(true);
      }

      if (state.locked === 'swipe') {
        state.dx = dx;
        const page = todayCardPageRef.current;
        const isAtEdge = (page === 0 && dx > 0) || (page === 1 && dx < 0);
        const factor = isAtEdge ? 0.18 : 0.45;
        setCardSwipeX(Math.max(-72, Math.min(72, dx * factor)));
      }
    };

    const handleEnd = (ev) => {
      const state = cardSwipeRef.current;
      if (!state || (ev && ev.pointerId !== state.pointerId)) return;

      cardSwipeRef.current = null;
      detach();

      if (state.locked === 'swipe') {
        const elapsed = Math.max(1, Date.now() - state.startTime);
        const velocity = state.dx / elapsed;
        const page = todayCardPageRef.current;
        if (page === 0 && (state.dx <= -42 || (state.dx <= -22 && velocity <= -0.28))) {
          setTodayCardPage(1);
        } else if (page === 1 && (state.dx >= 42 || (state.dx >= 22 && velocity >= 0.28))) {
          setTodayCardPage(0);
        }
        setIsCardDragging(false);
        setCardSwipeX(0);
        setTimeout(() => {
          suppressCardClickRef.current = false;
        }, 0);
      }
    };

    const detach = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleEnd);
      window.removeEventListener('pointercancel', handleEnd);
      if (removeCardListenersRef.current === detach) {
        removeCardListenersRef.current = null;
      }
    };

    removeCardListenersRef.current = detach;
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleEnd);
    window.addEventListener('pointercancel', handleEnd);
  };

  const handleTodayCardClickCapture = (e) => {
    if (suppressCardClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
      suppressCardClickRef.current = false;
    }
  };

  const formatBodyNum = (val, unit, decimalsIfFloat = 1) => {
    if (val === null || val === undefined || val === '' || !Number.isFinite(Number(val))) {
      return '-';
    }
    const n = Number(val);
    const decimals = n % 1 ? decimalsIfFloat : 0;
    return `${formatNumber(n, decimals)}${unit}`;
  };

  return (
    <div className="min-h-screen flex flex-col pb-28">
      <header className="px-4 pt-5 pb-3">
        <p className="text-[11px] font-medium text-stone-400 tracking-wide">WORKOUT NOTE</p>
        <h1 className="text-xl font-bold text-stone-900 tracking-tight">트레이닝 메모</h1>
      </header>

      <section className="mx-4 bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
        <div
          data-no-swipe-back="true"
          onPointerDown={handleCalendarPointerDown}
          onClickCapture={handleCalendarClickCapture}
          style={{ touchAction: 'pan-y' }}
        >
          <div className="px-3 py-3 border-b border-stone-100 flex items-center justify-between">
            <button
              type="button"
              onClick={() => onChangeMonth(new Date(year, month - 1, 1))}
              aria-label="이전 달"
              className="p-2 rounded-xl text-stone-500 active:bg-stone-100 active:text-stone-900"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <h2 className="text-lg font-bold text-stone-900 tabular-nums">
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

          <div
            style={{
              transform: `translate3d(${calendarSwipeX}px, 0, 0)`,
              opacity: 1 - Math.min(0.35, Math.abs(calendarSwipeX) / 140),
              transition: isCalendarDragging
                ? 'none'
                : 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease-out',
            }}
          >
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
                const hasBodyLog = isBodyLogRecorded(bodyLogs[cell.dateKey]);
                const dayOfWeek = cell.dayOfWeek;

                return (
                  <button
                    key={cell.dateKey}
                    type="button"
                    onClick={() => onSelectDate(cell.dateKey)}
                    className={`h-12 rounded-xl flex flex-col items-center justify-between pt-1.5 pb-1 transition-colors active:bg-stone-100 ${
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

                    <div className="flex items-center justify-center gap-0.5 flex-wrap max-w-[34px] min-h-[12px]">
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

                    <span
                      className={`w-5 h-[3px] rounded-full shrink-0 ${
                        hasBodyLog ? 'opacity-100' : 'opacity-0'
                      }`}
                      style={hasBodyLog ? { backgroundColor: bodyBarColor } : undefined}
                    />
                  </button>
                );
              })}
            </div>
          </div>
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
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-stone-200/80 text-[11px] font-medium text-stone-600 shrink-0">
              <span
                className="w-3 h-[3px] rounded-full shrink-0"
                style={{ backgroundColor: bodyBarColor }}
              />
              <span>신체</span>
            </div>
          </HorizontalSwipeRow>
        </div>
      </section>

      {/* 상단 추가 버튼 50:50 분할 */}
      <div className="px-4 mt-4 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onAddToday}
          className="py-3.5 px-3 rounded-2xl bg-white border border-stone-200 text-stone-900 text-sm font-bold shadow-sm flex items-center justify-center gap-1.5 active:bg-stone-50 transition-colors whitespace-nowrap"
        >
          <Plus
            className="w-4 h-4 shrink-0"
            strokeWidth={2.6}
            style={{ color: isDark ? '#FB923C' : '#EA580C' }}
          />
          <span>트레이닝 추가</span>
        </button>

        <button
          type="button"
          onClick={onOpenTodayBodyLog}
          className="py-3.5 px-3 rounded-2xl bg-white border border-stone-200 text-stone-900 text-sm font-bold shadow-sm flex items-center justify-center gap-1.5 active:bg-stone-50 transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4 shrink-0" strokeWidth={2.6} style={{ color: bodyBarColor }} />
          <span>신체 기록</span>
        </button>
      </div>

      {/* 오늘의 기록 카드 (좌우 스와이프 & 하단 점 탭 전환: 트레이닝 ↔ 신체) */}
      <section className="px-4 mt-3.5">
        <div
          data-no-swipe-back="true"
          onTouchStart={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
          onTouchEnd={(e) => e.stopPropagation()}
          onPointerDown={handleTodayCardPointerDown}
          onClickCapture={handleTodayCardClickCapture}
          style={{ touchAction: 'pan-y' }}
          className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden"
        >
          <button
            type="button"
            onClick={() =>
              todayCardPage === 0 ? onSelectDate(todayKey) : onOpenTodayBodyLog?.()
            }
            aria-label={
              todayCardPage === 0 ? '오늘의 트레이닝 상세 보기' : '오늘의 신체 기록 열기'
            }
            className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left active:bg-stone-50 transition-colors"
          >
            <span className="text-sm font-bold text-stone-900 truncate">
              {todayCardPage === 0 ? '오늘의 트레이닝 기록' : '오늘의 신체 기록'}
            </span>
            <ChevronRight className="w-4 h-4 text-stone-300 shrink-0" />
          </button>

          <div
            style={{
              transform: `translate3d(${cardSwipeX}px, 0, 0)`,
              opacity: 1 - Math.min(0.35, Math.abs(cardSwipeX) / 140),
              transition: isCardDragging
                ? 'none'
                : 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease-out',
            }}
          >
            {todayCardPage === 0 ? (
              !todaySummary.hasAny ? (
                <button
                  type="button"
                  onClick={() => onSelectDate(todayKey)}
                  className="w-full px-4 py-5 text-center active:bg-stone-50 transition-colors"
                >
                  <p className="text-xs text-stone-400">오늘 기록된 트레이닝이 없습니다.</p>
                </button>
              ) : (
                <div>
                  {todaySummary.strengthItems.length > 0 && (
                    <div>
                      <div className="px-3.5 pt-2 pb-0.5 bg-white text-[10px] leading-none font-bold text-stone-400">
                        근력
                      </div>
                      <div className="divide-y divide-stone-100">
                        {todaySummary.strengthItems.map(
                          ({ exercise, sets, bestSet, bestDuration, logicalCounts, hasRecorded }) => {
                            const partHex = getBodyPartHexColor(exercise.bodyPart, bodyPartColors);
                            const eqStyle = getEquipmentStyle(
                              exercise.equipment,
                              equipmentColors,
                              isDark
                            );
                            const isDuration = isDurationExercise(exercise);
                            const isUni =
                              isUnilateralExercise(exercise) || sets.some(isUnilateralSet);
                            const memoSets = sets.filter((s) => s.memo && s.memo.trim());
                            const setCountLabel = !hasRecorded
                              ? `${sets.length}세트`
                              : isUni
                              ? `${logicalCounts.completed}세트${
                                  logicalCounts.partial > 0
                                    ? ` · 부분 ${logicalCounts.partial}`
                                    : ''
                                }`
                              : `${sets.length}세트`;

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
                                    {isUni && (
                                      <span className="inline-flex items-center px-1.5 py-0.5 text-[10px] rounded-md border border-stone-200 bg-[#FAF9F6] text-stone-600 font-semibold shrink-0">
                                        편측
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-1.5 text-[11px] text-stone-500 tabular-nums mt-0.5">
                                    <span className="font-semibold text-stone-700">
                                      {setCountLabel}
                                    </span>
                                  {isDuration && bestDuration > 0 && (
                                    <>
                                      <span className="text-stone-300">·</span>
                                      <span>최장 {formatDurationSeconds(bestDuration)}</span>
                                    </>
                                  )}
                                  {!isDuration && bestSet && (
                                    <>
                                      <span className="text-stone-300">·</span>
                                      <span>
                                        {formatWeightDisplay(bestSet.weight, exercise.equipment)} ×{' '}
                                        {bestSet.reps}회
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
                    <div>
                      <div className="px-3.5 pt-2 pb-0.5 bg-white text-[10px] leading-none font-bold text-stone-400">
                        유산소
                      </div>
                      <div className="divide-y divide-stone-100">
                        {todaySummary.cardioItems.map(({ log, exercise }) => {
                          const metrics = formatCardioMetricsList(log);
                          const hasMemo = Boolean(log.memo && log.memo.trim());
                          const effectiveZone = getEffectiveCardioZone(log, exercise);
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
                                <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                                  <span
                                    className="w-1.5 h-1.5 rounded-full shrink-0"
                                    style={{ backgroundColor: cardioStyle.dotHex }}
                                  />
                                  <span className="text-xs font-bold text-stone-900 truncate">
                                    {exercise.name}
                                  </span>
                                  <CardioZoneBadge zone={effectiveZone} isDark={isDark} compact />
                                </div>
                                <div className="flex items-center gap-1.5 text-[11px] text-stone-500 tabular-nums mt-0.5 truncate">
                                  <span>
                                    {metrics.length > 0 ? metrics.join(' · ') : '기록 미입력'}
                                  </span>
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
              )
            ) : (
              <button
                type="button"
                onClick={onOpenTodayBodyLog}
                className="w-full text-left active:bg-stone-50 transition-colors"
              >
                {!todayBodySummary.hasBody ? (
                  <div className="px-4 py-5 text-center">
                    <p className="text-xs text-stone-400">오늘 기록된 신체 데이터가 없습니다.</p>
                  </div>
                ) : (
                  <div className="px-3.5 pb-3.5 pt-0.5 space-y-2">
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        {
                          label: '체중',
                          value: formatBodyNum(todayBodySummary.log?.weight, 'kg', 1),
                        },
                        {
                          label: '허리둘레',
                          value: formatBodyNum(todayBodySummary.log?.waist, 'cm', 1),
                        },
                        {
                          label: 'HRV',
                          value: formatBodyNum(todayBodySummary.log?.hrv, 'ms', 0),
                        },
                        {
                          label: '섭취',
                          value: formatBodyNum(todayBodySummary.log?.intakeKcal, 'kcal', 0),
                        },
                        {
                          label: '단백질',
                          value: formatBodyNum(todayBodySummary.log?.proteinG, 'g', 0),
                        },
                        {
                          label:
                            todayBodySummary.metrics.deficit === null
                              ? '칼로리 적자'
                              : todayBodySummary.metrics.deficit > 0
                              ? '칼로리 적자'
                              : todayBodySummary.metrics.deficit < 0
                              ? '칼로리 초과'
                              : '칼로리 균형',
                          value:
                            todayBodySummary.metrics.deficit !== null
                              ? `${formatNumber(Math.abs(todayBodySummary.metrics.deficit))}kcal`
                              : '-',
                          tone:
                            todayBodySummary.metrics.deficit === null
                              ? 'neutral'
                              : todayBodySummary.metrics.deficit > 0
                              ? 'positive'
                              : todayBodySummary.metrics.deficit < 0
                              ? 'negative'
                              : 'neutral',
                        },
                      ].map((item) => (
                        <div
                          key={item.label}
                          className="rounded-xl bg-[#FAF9F6] border border-stone-200/70 px-2.5 py-2"
                        >
                          <p className="text-[10px] font-medium text-stone-400 leading-none">
                            {item.label}
                          </p>
                          <p
                            className={`text-xs font-bold tabular-nums mt-1 truncate ${
                              item.tone === 'positive'
                                ? 'text-emerald-600'
                                : item.tone === 'negative'
                                ? 'text-rose-600'
                                : item.value === '-'
                                ? 'text-stone-400'
                                : 'text-stone-900'
                            }`}
                          >
                            {item.value}
                          </p>
                        </div>
                      ))}
                    </div>

                    {todayBodySummary.log?.memo && todayBodySummary.log.memo.trim() && (
                      <p className="text-[11px] text-amber-700 truncate px-0.5">
                        {todayBodySummary.log.memo.trim()}
                      </p>
                    )}
                  </div>
                )}
              </button>
            )}
          </div>
        </div>

        {/* 박스 밖 하단 중앙 페이지 인디케이터 */}
        <div
          className="mt-2.5 flex items-center justify-center gap-2"
          role="tablist"
          aria-label="오늘의 기록 전환"
        >
          <button
            type="button"
            role="tab"
            aria-selected={todayCardPage === 0}
            aria-label="오늘의 트레이닝 기록 보기"
            onClick={() => setTodayCardPage(0)}
            className="p-1 flex items-center justify-center"
          >
            <span
              className={`w-1.5 h-1.5 rounded-full transition-colors ${
                todayCardPage === 0 ? 'bg-stone-900' : 'bg-stone-300'
              }`}
            />
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={todayCardPage === 1}
            aria-label="오늘의 신체 기록 보기"
            onClick={() => setTodayCardPage(1)}
            className="p-1 flex items-center justify-center"
          >
            <span
              className={`w-1.5 h-1.5 rounded-full transition-colors ${
                todayCardPage === 1 ? 'bg-stone-900' : 'bg-stone-300'
              }`}
            />
          </button>
        </div>
      </section>
    </div>
  );
}
