import React, { useState, useMemo } from 'react';
import { ChevronRight, Plus, Trash2, MessageSquare, ArrowLeft } from 'lucide-react';
import {
  formatKoreanDateWithDay,
  formatDuration,
  calculate1RM,
  isSetRecorded,
  formatNumber,
  getBodyPartHexColor,
  getEquipmentStyle,
  getCardioStyle,
} from '../utils/workoutUtils';
import { EquipmentBadge, ConfirmModal } from '../components/CommonComponents';

// ============================================================================
// 2. 날짜별 상세 기록 화면 (DateDetailView)
// ============================================================================

export default function DateDetailView({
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
