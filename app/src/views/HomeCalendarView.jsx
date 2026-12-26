import React, { useState, useEffect, useMemo, useRef } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { WEEKDAY_LABELS } from '../constants/tokens';
import {
  formatDuration,
  isSetRecorded,
  getBodyPartHexColor,
  getEquipmentStyle,
  getCardioStyle,
  formatWeightDisplay,
  formatCardioMetricsList,
} from '../utils/workoutUtils';
import { HorizontalSwipeRow, EquipmentBadge } from '../components/CommonComponents';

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
  onSelectDate,
  onAddToday,
  onOpenExerciseFromToday,
  onOpenCardioFromToday,
}) {
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const cardioStyle = getCardioStyle(cardioColor, isDark);

  const [calendarSwipeX, setCalendarSwipeX] = useState(0);
  const [isCalendarDragging, setIsCalendarDragging] = useState(false);
  const calendarSwipeRef = useRef(null);
  const suppressCalendarClickRef = useRef(false);
  const removeCalendarListenersRef = useRef(null);
  const monthStateRef = useRef({ year, month, onChangeMonth });
  monthStateRef.current = { year, month, onChangeMonth };

  useEffect(() => {
    return () => {
      if (removeCalendarListenersRef.current) {
        removeCalendarListenersRef.current();
        removeCalendarListenersRef.current = null;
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
          <button
            type="button"
            onClick={() => onSelectDate(todayKey)}
            className="w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-2 active:bg-stone-50 transition-colors"
          >
            <span className="flex items-center gap-2 min-w-0">
              <span className="text-xs font-bold text-stone-900 shrink-0">오늘의 기록</span>
              {todaySummary.hasAny && (
                <span className="text-[11px] text-stone-400 tabular-nums truncate">
                  {todaySummary.summaryLine}
                </span>
              )}
            </span>
            {todaySummary.hasAny && (
              <span className="text-xs font-semibold text-stone-500 px-2 py-0.5 rounded-lg shrink-0">
                보기
              </span>
            )}
          </button>

          {!todaySummary.hasAny ? (
            <div className="px-4 py-5 text-center">
              <p className="text-xs text-stone-400">아직 오늘 기록된 트레이닝이 없습니다.</p>
            </div>
          ) : (
            <div>
              {todaySummary.strengthItems.length > 0 && (
                <div>
                  <div className="px-3.5 pt-2 pb-0.5 bg-white text-[10px] leading-none font-bold text-stone-400">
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
                <div>
                  <div className="px-3.5 pt-2 pb-0.5 bg-white text-[10px] leading-none font-bold text-stone-400">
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
