import React, { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Calendar, ArrowLeft } from 'lucide-react';
import {
  formatKoreanDate,
  formatSetMetricShort,
  getBodyPartHexColor,
  getEquipmentStyle,
  getCardioStyle,
  getEffectiveCardioZone,
  formatCardioMetricsList,
} from '../utils/workoutUtils';
import {
  HorizontalSwipeRow,
  WorkoutModeToggle,
  EquipmentBadge,
  CardioZoneBadge,
} from '../components/CommonComponents';

// ============================================================================
// 9. 월별 메모기록 페이지 (MonthlyMemoView - 연·월 이동 팝업 색인 포함)
// ============================================================================

export default function MonthlyMemoView({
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
                            {s.setOrder}세트 · {formatSetMetricShort(s, activeExercise)}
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
                                  {s.setOrder}세트 · {formatSetMetricShort(s, g.exercise)}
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
                    const effectiveZone = getEffectiveCardioZone(log, exercise);
                    return (
                      <button
                        key={log.id}
                        type="button"
                        onClick={() => onOpenCardioMemoRecord(bucket.date, exercise.id, log.id)}
                        className="w-full text-left px-3 py-2.5 active:bg-stone-50 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                            <span className="text-xs font-bold text-stone-900 truncate">
                              {exercise.name}
                            </span>
                            <CardioZoneBadge zone={effectiveZone} isDark={isDark} compact />
                          </div>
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
