import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  ChevronDown,
  Plus,
  Trophy,
  Trash2,
  MessageSquare,
  ArrowLeft,
  Pin,
  Check,
} from 'lucide-react';
import {
  formatKoreanDate,
  formatDurationSeconds,
  splitDurationSeconds,
  combineDurationSeconds,
  isDurationExercise,
  isUnilateralExercise,
  isUnilateralSet,
  calculate1RM,
  isSetRecorded,
  countLogicalSets,
  getUnilateralAsymmetryLabel,
  formatSetMetricShort,
  evaluateProgressionTarget,
  formatNumber,
  getEquipmentStyle,
  generateId,
  formatWeightDisplay,
} from '../utils/workoutUtils';
import { EquipmentBadge, BestRecordModal } from '../components/CommonComponents';

// ============================================================================
// 5. 근력 세트 기록 화면 (WorkoutLogView)
// ============================================================================

function createEmptySideDraft(defaultWeight = '') {
  return {
    weight: defaultWeight,
    reps: '',
    minutes: '',
    seconds: '',
    done: false,
  };
}

function buildSideDraftFromSaved(side, fallbackWeight = '') {
  const dur = splitDurationSeconds(side?.durationSeconds);
  return {
    weight:
      side?.weight === null || side?.weight === undefined ? fallbackWeight : String(side.weight),
    reps: side?.reps === null || side?.reps === undefined ? '' : String(side.reps),
    minutes: dur.minutes,
    seconds: dur.seconds,
    done: Boolean(side?.done),
  };
}

function serializeSideDraft(sideDraft, isDuration) {
  if (isDuration) {
    return {
      weight: null,
      reps: null,
      durationSeconds: combineDurationSeconds(sideDraft.minutes, sideDraft.seconds),
      done: Boolean(sideDraft.done),
    };
  }
  const hasWeight = sideDraft.weight !== '' && !Number.isNaN(Number(sideDraft.weight));
  const hasReps = sideDraft.reps !== '' && Number(sideDraft.reps) > 0;
  return {
    weight: hasWeight ? Number(sideDraft.weight) : null,
    reps: hasReps ? Number(sideDraft.reps) : null,
    durationSeconds: null,
    done: Boolean(sideDraft.done),
  };
}

export default function WorkoutLogView({
  dateKey,
  exercise,
  equipmentColors,
  isDark = false,
  allSetsForExercise,
  routineTarget = null,
  pinnedMemo,
  backLabel = '뒤로 가기',
  onBack,
  onSaveExerciseDaySets,
  onSavePinnedMemo,
  backActionRef,
  saveDraftRef,
}) {
  const eqStyle = getEquipmentStyle(exercise.equipment, equipmentColors, isDark);
  const isDuration = isDurationExercise(exercise);
  const isUnilateral = isUnilateralExercise(exercise);
  const defaultWeightStr = exercise.equipment === 'bodyweight' ? '0' : '';

  const previousSession = useMemo(() => {
    const prevSets = allSetsForExercise.filter((s) => s.date < dateKey && isSetRecorded(s));
    if (prevSets.length === 0) return null;
    const latestDate = prevSets.reduce(
      (maxDate, s) => (s.date > maxDate ? s.date : maxDate),
      prevSets[0].date
    );
    const sets = prevSets
      .filter((s) => s.date === latestDate)
      .sort((a, b) => a.setOrder - b.setOrder);
    return { date: latestDate, sets };
  }, [allSetsForExercise, dateKey]);

  const [rows, setRows] = useState(() => {
    const existing = allSetsForExercise
      .filter((s) => s.date === dateKey)
      .sort((a, b) => a.setOrder - b.setOrder);

    if (existing.length > 0) {
      return existing.map((s) => {
        if (isUnilateral) {
          if (isUnilateralSet(s)) {
            return {
              id: s.id,
              left: buildSideDraftFromSaved(s.left, ''),
              right: buildSideDraftFromSaved(s.right, ''),
              memo: s.memo || '',
              isBlankRoutine: Boolean(s.isBlankRoutine && !isSetRecorded(s)),
            };
          }
          // 과거 양손 세트가 저장된 종목을 편측으로 전환한 경우 안전 마이그레이션
          const legacySide = {
            weight: s.weight,
            reps: s.reps,
            durationSeconds: s.durationSeconds,
            done: isSetRecorded(s),
          };
          return {
            id: s.id,
            left: buildSideDraftFromSaved(legacySide, ''),
            right: buildSideDraftFromSaved(legacySide, ''),
            memo: s.memo || '',
            isBlankRoutine: Boolean(s.isBlankRoutine && !isSetRecorded(s)),
          };
        }

        const dur = splitDurationSeconds(s.durationSeconds);
        return {
          id: s.id,
          weight: s.weight === null || s.weight === undefined ? '' : String(s.weight),
          reps: s.reps === null || s.reps === undefined ? '' : String(s.reps),
          minutes: dur.minutes,
          seconds: dur.seconds,
          memo: s.memo || '',
          isBlankRoutine: Boolean(s.isBlankRoutine && !isSetRecorded(s)),
        };
      });
    }

    return Array.from({ length: 4 }, (_, idx) =>
      isUnilateral
        ? {
            id: generateId(`row_${idx}`),
            left: createEmptySideDraft(defaultWeightStr),
            right: createEmptySideDraft(defaultWeightStr),
            memo: '',
            isBlankRoutine: false,
          }
        : {
            id: generateId(`row_${idx}`),
            weight: defaultWeightStr,
            reps: '',
            minutes: '',
            seconds: '',
            memo: '',
            isBlankRoutine: false,
          }
    );
  });

  const [isPrevOpen, setIsPrevOpen] = useState(true);
  const [isPinnedOpen, setIsPinnedOpen] = useState(false);
  const [draftPinnedMemo, setDraftPinnedMemo] = useState(pinnedMemo || '');
  const [showBestModal, setShowBestModal] = useState(false);

  const buildValidSets = useCallback(() => {
    const valid = [];
    rows.forEach((row) => {
      const hasMemo = Boolean(row.memo && row.memo.trim());

      if (isUnilateral) {
        const left = serializeSideDraft(row.left || createEmptySideDraft(), isDuration);
        const right = serializeSideDraft(row.right || createEmptySideDraft(), isDuration);
        const candidate = {
          id: row.id || generateId('set'),
          date: dateKey,
          exerciseId: exercise.id,
          setOrder: valid.length + 1,
          isUnilateral: true,
          left,
          right,
          memo: row.memo.trim(),
          isBlankRoutine: false,
        };
        if (isSetRecorded(candidate)) {
          valid.push(candidate);
        } else if (row.isBlankRoutine) {
          valid.push({
            ...candidate,
            left: { weight: null, reps: null, durationSeconds: null, done: false },
            right: { weight: null, reps: null, durationSeconds: null, done: false },
            memo: '',
            isBlankRoutine: true,
          });
        }
        return;
      }

      if (isDuration) {
        const durSec = combineDurationSeconds(row.minutes, row.seconds);
        if (durSec !== null || hasMemo) {
          valid.push({
            id: row.id || generateId('set'),
            date: dateKey,
            exerciseId: exercise.id,
            setOrder: valid.length + 1,
            weight: null,
            reps: null,
            durationSeconds: durSec,
            memo: row.memo.trim(),
            isBlankRoutine: false,
          });
        } else if (row.isBlankRoutine) {
          valid.push({
            id: row.id || generateId('set'),
            date: dateKey,
            exerciseId: exercise.id,
            setOrder: valid.length + 1,
            weight: null,
            reps: null,
            durationSeconds: null,
            memo: '',
            isBlankRoutine: true,
          });
        }
        return;
      }

      const hasWeight = row.weight !== '' && !Number.isNaN(Number(row.weight));
      const hasReps = row.reps !== '' && Number(row.reps) > 0;
      if (hasReps || (hasWeight && Number(row.weight) > 0) || hasMemo) {
        valid.push({
          id: row.id || generateId('set'),
          date: dateKey,
          exerciseId: exercise.id,
          setOrder: valid.length + 1,
          weight: hasWeight ? Number(row.weight) : 0,
          reps: hasReps ? Number(row.reps) : 0,
          memo: row.memo.trim(),
          isBlankRoutine: false,
        });
      } else if (row.isBlankRoutine) {
        valid.push({
          id: row.id || generateId('set'),
          date: dateKey,
          exerciseId: exercise.id,
          setOrder: valid.length + 1,
          weight: null,
          reps: null,
          memo: '',
          isBlankRoutine: true,
        });
      }
    });
    return valid;
  }, [rows, dateKey, exercise.id, isDuration, isUnilateral]);

  const liveTodaySets = useMemo(() => buildValidSets(), [buildValidSets]);

  const liveAllSetsForBest = useMemo(() => {
    const others = allSetsForExercise.filter((s) => s.date !== dateKey);
    return [...others, ...liveTodaySets];
  }, [allSetsForExercise, dateKey, liveTodaySets]);

  const logicalCounts = useMemo(() => countLogicalSets(liveTodaySets), [liveTodaySets]);

  const progressionStatus = useMemo(
    () => evaluateProgressionTarget(liveTodaySets, routineTarget, exercise),
    [liveTodaySets, routineTarget, exercise]
  );

  const handleRowChange = (rowId, field, value) => {
    setRows((prev) =>
      prev.map((r) => (r.id === rowId ? { ...r, [field]: value, isBlankRoutine: false } : r))
    );
  };

  // 편측 좌/우 입력 변경 (L 무게 수정 시 R 무게가 비어있거나 기존 L과 같으면 자동 반영)
  const handleUnilateralSideChange = (rowId, side, field, value) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== rowId) return r;
        const curLeft = r.left || createEmptySideDraft();
        const curRight = r.right || createEmptySideDraft();
        if (side === 'left') {
          const nextLeft = { ...curLeft, [field]: value };
          let nextRight = curRight;
          if (field === 'weight') {
            const shouldSyncRight = curRight.weight === '' || curRight.weight === curLeft.weight;
            if (shouldSyncRight) {
              nextRight = { ...curRight, weight: value };
            }
          }
          return { ...r, left: nextLeft, right: nextRight, isBlankRoutine: false };
        }
        return {
          ...r,
          right: { ...curRight, [field]: value },
          isBlankRoutine: false,
        };
      })
    );
  };

  const handleAddRow = () => {
    setRows((prev) => {
      const last = prev[prev.length - 1];
      if (isUnilateral) {
        return [
          ...prev,
          {
            id: generateId('row'),
            left: {
              weight: last?.left?.weight ?? defaultWeightStr,
              reps: last?.left?.reps ?? '',
              minutes: last?.left?.minutes ?? '',
              seconds: last?.left?.seconds ?? '',
              done: false,
            },
            right: {
              weight: last?.right?.weight ?? defaultWeightStr,
              reps: last?.right?.reps ?? '',
              minutes: last?.right?.minutes ?? '',
              seconds: last?.right?.seconds ?? '',
              done: false,
            },
            memo: '',
            isBlankRoutine: false,
          },
        ];
      }
      return [
        ...prev,
        {
          id: generateId('row'),
          weight: last?.weight ?? defaultWeightStr,
          reps: last?.reps ?? '',
          minutes: last?.minutes ?? '',
          seconds: last?.seconds ?? '',
          memo: '',
          isBlankRoutine: false,
        },
      ];
    });
  };

  const handleDeleteRow = (rowId) => {
    setRows((prev) => prev.filter((r) => r.id !== rowId));
  };

  const saveCurrentDraft = useCallback(() => {
    onSaveExerciseDaySets(dateKey, exercise.id, buildValidSets());
    onSavePinnedMemo(exercise.id, draftPinnedMemo);
  }, [onSaveExerciseDaySets, dateKey, exercise.id, buildValidSets, onSavePinnedMemo, draftPinnedMemo]);

  const handleSaveAndBack = useCallback(() => {
    saveCurrentDraft();
    onBack();
  }, [saveCurrentDraft, onBack]);

  useEffect(() => {
    if (saveDraftRef) saveDraftRef.current = saveCurrentDraft;
    if (backActionRef) backActionRef.current = handleSaveAndBack;
    return () => {
      if (saveDraftRef && saveDraftRef.current === saveCurrentDraft) saveDraftRef.current = null;
      if (backActionRef && backActionRef.current === handleSaveAndBack) backActionRef.current = null;
    };
  }, [saveDraftRef, backActionRef, saveCurrentDraft, handleSaveAndBack]);

  const hasPinnedContent = Boolean(draftPinnedMemo && draftPinnedMemo.trim());
  const prevHasUnilateral = Boolean(
    previousSession?.sets?.some((s) => isUnilateralSet(s))
  );

  return (
    <div className="min-h-screen flex flex-col pb-32">
      <header className="sticky top-0 z-20 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200/80 px-3 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 min-w-0">
          <button
            type="button"
            onClick={handleSaveAndBack}
            aria-label={backLabel}
            className="p-2 rounded-xl text-stone-600 active:bg-stone-200/60 shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => setShowBestModal(true)}
            aria-label="최고 기록 보기"
            className="p-2 rounded-xl text-amber-600 bg-amber-50 border border-amber-200/70 active:bg-amber-100 shrink-0"
          >
            <Trophy className="w-4 h-4" />
          </button>

          <div className="min-w-0 pl-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <h1 className="text-sm font-bold text-stone-900 truncate">{exercise.name}</h1>
              <EquipmentBadge equipment={exercise.equipment} colorStyle={eqStyle} compact />
              {isUnilateral && (
                <span className="inline-flex items-center px-1.5 py-0.5 text-[10px] rounded-md border border-stone-200 bg-[#FAF9F6] text-stone-600 font-semibold shrink-0">
                  편측
                </span>
              )}
            </div>
            <p className="text-[11px] text-stone-400 tabular-nums">
              {formatKoreanDate(dateKey)}
              {exercise.equipment === 'machine' && exercise.machineBrand
                ? ` · ${exercise.machineBrand}`
                : ''}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSaveAndBack}
          className="px-3.5 py-2 rounded-xl bg-stone-900 text-white text-xs font-bold active:bg-stone-800 shrink-0"
        >
          저장
        </button>
      </header>

      <main className="px-4 pt-4 space-y-3.5 flex-1">
        <section className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
          <button
            type="button"
            onClick={() => setIsPrevOpen((prev) => !prev)}
            className="w-full px-3.5 py-2.5 bg-[#FAF9F6] flex items-center justify-between gap-2 active:bg-stone-100 transition-colors"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs font-bold text-stone-800">직전 수행 기록</span>
              <span className="text-[11px] font-medium text-stone-400 tabular-nums">
                {previousSession ? formatKoreanDate(previousSession.date) : '기록 없음'}
              </span>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-stone-400 transition-transform duration-150 shrink-0 ${
                isPrevOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {isPrevOpen && (
            <div className="border-t border-stone-100 px-3 py-2.5">
              {!previousSession ? (
                <p className="text-xs text-stone-400 text-center py-3">
                  이전 수행 기록이 없습니다. 첫 기록을 남겨보세요!
                </p>
              ) : prevHasUnilateral ? (
                <div className="divide-y divide-stone-100">
                  {previousSession.sets.map((s) => {
                    const hasMemo = Boolean(s.memo && s.memo.trim());
                    const asym = getUnilateralAsymmetryLabel(s, exercise);
                    return (
                      <div key={s.id} className="py-1.5 space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-bold text-stone-400 shrink-0">
                              {s.setOrder}세트:
                            </span>
                            <span className="font-semibold text-stone-800 truncate">
                              {formatSetMetricShort(s, exercise)}
                            </span>
                          </div>
                          {asym && (
                            <span className="px-1.5 py-0.5 rounded-md bg-amber-50 border border-amber-200/80 text-[10px] font-semibold text-amber-700 shrink-0">
                              {asym}
                            </span>
                          )}
                        </div>
                        {hasMemo && (
                          <div className="px-2.5 py-1.5 rounded-lg bg-amber-50/80 border border-amber-200/70 text-xs text-stone-700 leading-relaxed flex items-start gap-1.5">
                            <MessageSquare className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                            <span>{s.memo}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : isDuration ? (
                <div className="space-y-1">
                  <div className="grid grid-cols-[44px_1fr] gap-1 pb-1 border-b border-stone-100 text-[10px] font-semibold text-stone-400 text-center">
                    <span>세트</span>
                    <span>유지 시간</span>
                  </div>

                  <div className="divide-y divide-stone-100">
                    {previousSession.sets.map((s) => {
                      const hasMemo = Boolean(s.memo && s.memo.trim());
                      return (
                        <div key={s.id} className="py-1.5">
                          <div className="grid grid-cols-[44px_1fr] gap-1 items-center text-xs tabular-nums text-center">
                            <span className="font-bold text-stone-400">{s.setOrder}</span>
                            <span className="font-semibold text-stone-800">
                              {formatDurationSeconds(s.durationSeconds) || '-'}
                            </span>
                          </div>
                          {hasMemo && (
                            <div className="mt-1.5 px-2.5 py-1.5 rounded-lg bg-amber-50/80 border border-amber-200/70 text-xs text-stone-700 leading-relaxed flex items-start gap-1.5">
                              <MessageSquare className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                              <span>{s.memo}</span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-1">
                  <div className="grid grid-cols-[34px_1fr_52px_62px] gap-1 pb-1 border-b border-stone-100 text-[10px] font-semibold text-stone-400 text-center">
                    <span>세트</span>
                    <span>무게(kg)</span>
                    <span>횟수</span>
                    <span>RM</span>
                  </div>

                  <div className="divide-y divide-stone-100">
                    {previousSession.sets.map((s) => {
                      const rm = calculate1RM(s.weight, s.reps);
                      const hasMemo = Boolean(s.memo && s.memo.trim());
                      return (
                        <div key={s.id} className="py-1.5">
                          <div className="grid grid-cols-[34px_1fr_52px_62px] gap-1 items-center text-xs tabular-nums text-center">
                            <span className="font-bold text-stone-400">{s.setOrder}</span>
                            <span className="font-semibold text-stone-800">
                              {formatWeightDisplay(s.weight, exercise.equipment)}
                            </span>
                            <span className="font-semibold text-stone-700">{s.reps}회</span>
                            <span className="text-stone-400">
                              {rm !== null ? `${formatNumber(rm, 1)}kg` : '-'}
                            </span>
                          </div>
                          {hasMemo && (
                            <div className="mt-1.5 px-2.5 py-1.5 rounded-lg bg-amber-50/80 border border-amber-200/70 text-xs text-stone-700 leading-relaxed flex items-start gap-1.5">
                              <MessageSquare className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                              <span>{s.memo}</span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        <section className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
          <button
            type="button"
            onClick={() => setIsPinnedOpen((prev) => !prev)}
            className="w-full px-3.5 py-2.5 bg-[#FAF9F6] flex items-center justify-between gap-2 active:bg-stone-100 transition-colors"
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <Pin className="w-3.5 h-3.5 text-stone-500 shrink-0" />
              <span className="text-xs font-bold text-stone-800">고정 메모</span>
              {hasPinnedContent && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-100/80 text-[10px] font-bold text-amber-800">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                  작성됨
                </span>
              )}
            </div>
            <ChevronDown
              className={`w-4 h-4 text-stone-400 transition-transform duration-150 shrink-0 ${
                isPinnedOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {isPinnedOpen && (
            <div className="border-t border-stone-100 p-3">
              <textarea
                value={draftPinnedMemo}
                onChange={(e) => {
                  setDraftPinnedMemo(e.target.value);
                  onSavePinnedMemo(exercise.id, e.target.value);
                }}
                rows={3}
                placeholder="의자 높이, 그립 너비, 항상 신경 쓸 자세 포인트 등 날짜와 무관하게 기억할 내용을 적어두세요."
                className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-stone-200 text-base text-stone-800 placeholder:text-stone-400 leading-relaxed focus:outline-none focus:border-stone-900 resize-none"
              />
            </div>
          )}
        </section>

        <section
          className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden"
          style={{ borderTop: `3px solid ${eqStyle.barHex}` }}
        >
          <div className="px-3.5 py-2.5 border-b border-stone-100 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap min-w-0">
              <span className="text-xs font-bold text-stone-900">오늘 세트 기록</span>
              <EquipmentBadge
                equipment={exercise.equipment}
                machineBrand={exercise.machineBrand}
                colorStyle={eqStyle}
                compact
              />
              {isDuration && (
                <span className="inline-flex items-center px-1.5 py-0.5 text-[10px] rounded-md border border-stone-200 bg-[#FAF9F6] text-stone-600 font-semibold shrink-0">
                  시간
                </span>
              )}
              {isUnilateral && (
                <span className="inline-flex items-center px-1.5 py-0.5 text-[10px] rounded-md border border-stone-200 bg-[#FAF9F6] text-stone-600 font-semibold shrink-0">
                  편측 L·R
                </span>
              )}
            </div>
            <span className="text-[11px] text-stone-400 tabular-nums shrink-0">
              {isUnilateral
                ? `${logicalCounts.completed}/${rows.length}세트 완료${
                    logicalCounts.partial > 0 ? ` · 부분 ${logicalCounts.partial}` : ''
                  }`
                : `${rows.length}세트`}
            </span>
          </div>

          {progressionStatus.hasTarget && (
            <div className="px-3.5 py-2 border-b border-stone-100 bg-[#FAF9F6]/70 flex items-center justify-between gap-2 text-[11px] tabular-nums">
              <span className="text-stone-500 truncate">
                루틴 목표: {progressionStatus.targetSets}세트 ×{' '}
                {progressionStatus.isDuration
                  ? formatDurationSeconds(progressionStatus.targetValue)
                  : `${progressionStatus.targetValue}회`}
                {isUnilateral ? ' (좌·우)' : ''}
              </span>
              {progressionStatus.achieved ? (
                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold shrink-0">
                  목표 달성 · 증량 가능
                </span>
              ) : (
                <span className="font-semibold text-stone-500 shrink-0">
                  {progressionStatus.metCount}/{progressionStatus.targetSets} 충족
                </span>
              )}
            </div>
          )}

          <div className="px-3 py-2">
            {!isUnilateral &&
              (isDuration ? (
                <div className="grid grid-cols-[30px_1fr_1fr_30px] gap-1.5 pb-2 border-b border-stone-100 text-[10px] font-semibold text-stone-400 text-center">
                  <span>세트</span>
                  <span>분</span>
                  <span>초</span>
                  <span />
                </div>
              ) : (
                <div className="grid grid-cols-[30px_1fr_1fr_58px_30px] gap-1.5 pb-2 border-b border-stone-100 text-[10px] font-semibold text-stone-400 text-center">
                  <span>세트</span>
                  <span>무게 (kg)</span>
                  <span>횟수</span>
                  <span>RM</span>
                  <span />
                </div>
              ))}

            {rows.length === 0 ? (
              <div className="py-8 text-center text-xs text-stone-400">
                우측 하단 + 버튼을 눌러 세트를 추가해 주세요.
              </div>
            ) : isUnilateral ? (
              <div className="space-y-2.5 py-1">
                {rows.map((row, idx) => {
                  const leftDraft = row.left || createEmptySideDraft();
                  const rightDraft = row.right || createEmptySideDraft();
                  const leftDone = Boolean(leftDraft.done);
                  const rightDone = Boolean(rightDraft.done);
                  const bothDone = leftDone && rightDone;
                  const partialDone = leftDone !== rightDone;
                  const previewSet = {
                    isUnilateral: true,
                    left: serializeSideDraft(leftDraft, isDuration),
                    right: serializeSideDraft(rightDraft, isDuration),
                  };
                  const asymLabel = getUnilateralAsymmetryLabel(previewSet, exercise);

                  return (
                    <div
                      key={row.id}
                      className={`rounded-2xl border p-2.5 space-y-2 transition-colors ${
                        bothDone
                          ? 'border-emerald-200 bg-emerald-50/30'
                          : partialDone
                          ? 'border-amber-200 bg-amber-50/20'
                          : 'border-stone-200 bg-[#FAF9F6]/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                          <span className="text-xs font-bold text-stone-800 tabular-nums">
                            {idx + 1}세트
                          </span>
                          {bothDone && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-700">
                              완료
                            </span>
                          )}
                          {partialDone && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-[10px] font-bold text-amber-700">
                              부분 완료 (1/2)
                            </span>
                          )}
                          {asymLabel && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-white border border-stone-200 text-[10px] font-semibold text-stone-600 tabular-nums">
                              {asymLabel}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteRow(row.id)}
                          aria-label={`${idx + 1}세트 삭제`}
                          className="p-1 rounded-lg text-stone-300 active:text-rose-500 active:bg-rose-50 flex items-center justify-center shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { key: 'left', badge: 'L', label: '좌', draft: leftDraft },
                          { key: 'right', badge: 'R', label: '우', draft: rightDraft },
                        ].map((side) => {
                          const isDone = Boolean(side.draft.done);
                          return (
                            <div
                              key={side.key}
                              className={`rounded-xl border p-2 space-y-1.5 transition-colors ${
                                isDone
                                  ? 'bg-white border-emerald-300/90'
                                  : 'bg-white border-stone-200/90'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[11px] font-bold text-stone-700">
                                  {side.badge}{' '}
                                  <span className="font-medium text-stone-400">({side.label})</span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUnilateralSideChange(
                                      row.id,
                                      side.key,
                                      'done',
                                      !isDone
                                    )
                                  }
                                  aria-label={`${idx + 1}세트 ${side.label} 완료 체크`}
                                  aria-pressed={isDone}
                                  className={`w-6 h-6 rounded-lg border flex items-center justify-center transition-colors ${
                                    isDone
                                      ? 'bg-emerald-600 border-emerald-600 text-white'
                                      : 'bg-[#FAF9F6] border-stone-200 text-stone-300 active:border-stone-400'
                                  }`}
                                >
                                  <Check className="w-3.5 h-3.5" strokeWidth={3} />
                                </button>
                              </div>

                              {isDuration ? (
                                <div className="grid grid-cols-2 gap-1">
                                  <div className="flex items-center gap-0.5 px-1.5 py-1 rounded-lg bg-[#FAF9F6] border border-stone-200 focus-within:border-stone-900">
                                    <input
                                      type="text"
                                      inputMode="numeric"
                                      value={side.draft.minutes}
                                      onChange={(e) =>
                                        handleUnilateralSideChange(
                                          row.id,
                                          side.key,
                                          'minutes',
                                          e.target.value.replace(/[^0-9]/g, '').slice(0, 3)
                                        )
                                      }
                                      placeholder="0"
                                      aria-label={`${idx + 1}세트 ${side.label} 분`}
                                      className="w-full min-w-0 bg-transparent text-center text-sm font-semibold text-stone-900 tabular-nums focus:outline-none"
                                    />
                                    <span className="text-[10px] text-stone-400 shrink-0">분</span>
                                  </div>
                                  <div className="flex items-center gap-0.5 px-1.5 py-1 rounded-lg bg-[#FAF9F6] border border-stone-200 focus-within:border-stone-900">
                                    <input
                                      type="text"
                                      inputMode="numeric"
                                      value={side.draft.seconds}
                                      onChange={(e) =>
                                        handleUnilateralSideChange(
                                          row.id,
                                          side.key,
                                          'seconds',
                                          e.target.value.replace(/[^0-9]/g, '').slice(0, 4)
                                        )
                                      }
                                      placeholder="0"
                                      aria-label={`${idx + 1}세트 ${side.label} 초`}
                                      className="w-full min-w-0 bg-transparent text-center text-sm font-semibold text-stone-900 tabular-nums focus:outline-none"
                                    />
                                    <span className="text-[10px] text-stone-400 shrink-0">초</span>
                                  </div>
                                </div>
                              ) : (
                                <div className="grid grid-cols-2 gap-1">
                                  <div className="flex items-center gap-0.5 px-1.5 py-1 rounded-lg bg-[#FAF9F6] border border-stone-200 focus-within:border-stone-900">
                                    <input
                                      type="number"
                                      inputMode="decimal"
                                      step="0.5"
                                      min="0"
                                      value={side.draft.weight}
                                      onChange={(e) =>
                                        handleUnilateralSideChange(
                                          row.id,
                                          side.key,
                                          'weight',
                                          e.target.value
                                        )
                                      }
                                      placeholder="-"
                                      aria-label={`${idx + 1}세트 ${side.label} 무게`}
                                      className="w-full min-w-0 bg-transparent text-center text-sm font-semibold text-stone-900 tabular-nums focus:outline-none"
                                    />
                                    <span className="text-[10px] text-stone-400 shrink-0">kg</span>
                                  </div>
                                  <div className="flex items-center gap-0.5 px-1.5 py-1 rounded-lg bg-[#FAF9F6] border border-stone-200 focus-within:border-stone-900">
                                    <input
                                      type="number"
                                      inputMode="numeric"
                                      min="0"
                                      value={side.draft.reps}
                                      onChange={(e) =>
                                        handleUnilateralSideChange(
                                          row.id,
                                          side.key,
                                          'reps',
                                          e.target.value
                                        )
                                      }
                                      placeholder="-"
                                      aria-label={`${idx + 1}세트 ${side.label} 횟수`}
                                      className="w-full min-w-0 bg-transparent text-center text-sm font-semibold text-stone-900 tabular-nums focus:outline-none"
                                    />
                                    <span className="text-[10px] text-stone-400 shrink-0">회</span>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      <input
                        type="text"
                        value={row.memo}
                        onChange={(e) => handleRowChange(row.id, 'memo', e.target.value)}
                        placeholder="메모 (좌우 밸런스, 자세 포인트 등)"
                        aria-label={`${idx + 1}세트 메모`}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-stone-200/80 text-base text-stone-700 placeholder:text-stone-400 placeholder:text-xs focus:outline-none focus:border-stone-500"
                      />
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="divide-y divide-stone-100">
                {rows.map((row, idx) => {
                  const rm = isDuration ? null : calculate1RM(row.weight, row.reps);
                  return (
                    <div key={row.id} className="py-2.5 space-y-1.5">
                      {isDuration ? (
                        <div className="grid grid-cols-[30px_1fr_1fr_30px] gap-1.5 items-center">
                          <span className="text-xs font-bold text-stone-500 text-center tabular-nums">
                            {idx + 1}
                          </span>

                          <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#FAF9F6] border border-stone-200 focus-within:border-stone-900">
                            <input
                              type="text"
                              inputMode="numeric"
                              value={row.minutes}
                              onChange={(e) =>
                                handleRowChange(
                                  row.id,
                                  'minutes',
                                  e.target.value.replace(/[^0-9]/g, '').slice(0, 3)
                                )
                              }
                              placeholder="0"
                              aria-label={`${idx + 1}세트 분`}
                              className="w-full bg-transparent text-center text-base font-semibold text-stone-900 tabular-nums focus:outline-none"
                            />
                            <span className="text-xs text-stone-400 shrink-0">분</span>
                          </div>

                          <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#FAF9F6] border border-stone-200 focus-within:border-stone-900">
                            <input
                              type="text"
                              inputMode="numeric"
                              value={row.seconds}
                              onChange={(e) =>
                                handleRowChange(
                                  row.id,
                                  'seconds',
                                  e.target.value.replace(/[^0-9]/g, '').slice(0, 4)
                                )
                              }
                              placeholder="0"
                              aria-label={`${idx + 1}세트 초`}
                              className="w-full bg-transparent text-center text-base font-semibold text-stone-900 tabular-nums focus:outline-none"
                            />
                            <span className="text-xs text-stone-400 shrink-0">초</span>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleDeleteRow(row.id)}
                            aria-label={`${idx + 1}세트 삭제`}
                            className="p-1.5 rounded-lg text-stone-300 active:text-rose-500 active:bg-rose-50 flex items-center justify-center"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="grid grid-cols-[30px_1fr_1fr_58px_30px] gap-1.5 items-center">
                          <span className="text-xs font-bold text-stone-500 text-center tabular-nums">
                            {idx + 1}
                          </span>

                          <input
                            type="number"
                            inputMode="decimal"
                            step="0.5"
                            min="0"
                            value={row.weight}
                            onChange={(e) => handleRowChange(row.id, 'weight', e.target.value)}
                            placeholder="-"
                            aria-label={`${idx + 1}세트 무게`}
                            className="w-full px-2 py-2 rounded-xl bg-[#FAF9F6] border border-stone-200 text-center text-base font-semibold text-stone-900 tabular-nums focus:outline-none focus:border-stone-900"
                          />

                          <input
                            type="number"
                            inputMode="numeric"
                            min="0"
                            value={row.reps}
                            onChange={(e) => handleRowChange(row.id, 'reps', e.target.value)}
                            placeholder="-"
                            aria-label={`${idx + 1}세트 횟수`}
                            className="w-full px-2 py-2 rounded-xl bg-[#FAF9F6] border border-stone-200 text-center text-base font-semibold text-stone-900 tabular-nums focus:outline-none focus:border-stone-900"
                          />

                          <div className="text-center text-xs font-medium text-stone-400 tabular-nums">
                            {rm !== null ? `${formatNumber(rm, 1)}` : '-'}
                          </div>

                          <button
                            type="button"
                            onClick={() => handleDeleteRow(row.id)}
                            aria-label={`${idx + 1}세트 삭제`}
                            className="p-1.5 rounded-lg text-stone-300 active:text-rose-500 active:bg-rose-50 flex items-center justify-center"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}

                      <div className="pl-[36px] pr-[36px]">
                        <input
                          type="text"
                          value={row.memo}
                          onChange={(e) => handleRowChange(row.id, 'memo', e.target.value)}
                          placeholder="메모 (자세 포인트, 힘 빼기, 느낌 등)"
                          aria-label={`${idx + 1}세트 메모`}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[#FAF9F6]/80 border border-stone-200/70 text-base text-stone-700 placeholder:text-stone-400 placeholder:text-xs focus:outline-none focus:border-stone-500"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>

      <div className="fixed bottom-20 left-1/2 -translate-x-1/2 w-full max-w-md pointer-events-none z-20 px-4 flex justify-end">
        <button
          type="button"
          onClick={handleAddRow}
          aria-label="세트 추가"
          className="pointer-events-auto w-14 h-14 rounded-full bg-stone-900 text-white shadow-lg flex items-center justify-center active:scale-95 active:bg-stone-800 transition-transform"
        >
          <Plus className="w-6 h-6" strokeWidth={2.5} />
        </button>
      </div>

      {showBestModal && (
        <BestRecordModal
          exercise={exercise}
          allSetsForExercise={liveAllSetsForBest}
          equipmentStyle={eqStyle}
          onClose={() => setShowBestModal(false)}
        />
      )}
    </div>
  );
}
