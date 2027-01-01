import React, { useState, useMemo, useRef } from 'react';
import { ChevronRight, ChevronDown, Plus, ArrowLeft, GripVertical } from 'lucide-react';
import { WEEKDAY_LABELS } from '../constants/tokens';
import {
  formatKoreanDateWithDay,
  formatDuration,
  isDurationExercise,
  isUnilateralExercise,
  getBodyPartHexColor,
  getEquipmentStyle,
  getCardioStyle,
  getCardioZoneStyle,
  getOrderedWeekdays,
} from '../utils/workoutUtils';
import { WorkoutModeToggle, CardioZoneBadge } from '../components/CommonComponents';

// ============================================================================
// 3. 종목 선택 화면 (ExercisePickerView)
//    1) 요일별 루틴 불러오기 (미니멀) -> 간격 -> 2) 근력/유산소 선택 -> 3) 부위 및 종목
// ============================================================================

export default function ExercisePickerView({
  selectedDate,
  mode,
  onChangeMode,
  weekStartDay = 1,
  weeklyRoutines,
  bodyParts,
  bodyPartColors,
  equipmentColors,
  cardioColor,
  exercises,
  cardioExercises,
  isDark = false,
  hasExistingOnDate = false,
  onBack,
  onOpenAddExercise,
  onSelectExercise,
  onSelectCardioExercise,
  onReorderExercisesInPart,
  onReorderCardioExercises,
  onLoadRoutineToDate,
}) {
  const orderedDows = useMemo(() => getOrderedWeekdays(weekStartDay), [weekStartDay]);
  const cardioStyle = getCardioStyle(cardioColor, isDark);

  const [selectedRoutineDow, setSelectedRoutineDow] = useState(orderedDows[0]);
  const [isRoutinePreviewOpen, setIsRoutinePreviewOpen] = useState(false);
  const [loadConflictMode, setLoadConflictMode] = useState(false);

  // 부위 묶음 기본 접힘
  const [expandedParts, setExpandedParts] = useState({});

  // 드래그 정렬 상태 (Pointer Events 기반)
  const [dragState, setDragState] = useState(null); // { scope: 'part'|'cardio', key: string, activeId: string, list: string[] }
  const itemRefs = useRef({});
  const dragActiveRef = useRef(null);

  const exerciseMap = useMemo(() => {
    const map = {};
    exercises.forEach((ex) => {
      map[ex.id] = ex;
    });
    return map;
  }, [exercises]);

  const cardioMap = useMemo(() => {
    const map = {};
    cardioExercises.forEach((ex) => {
      map[ex.id] = ex;
    });
    return map;
  }, [cardioExercises]);

  const selectedRoutineItems = useMemo(() => {
    const list = weeklyRoutines[selectedRoutineDow] || [];
    return list.filter((it) =>
      it.type === 'strength' ? Boolean(exerciseMap[it.exerciseId]) : Boolean(cardioMap[it.exerciseId])
    );
  }, [weeklyRoutines, selectedRoutineDow, exerciseMap, cardioMap]);

  const handleTogglePart = (part) => {
    setExpandedParts((prev) => ({ ...prev, [part]: !prev[part] }));
  };

  const handleAttemptLoadRoutine = () => {
    if (selectedRoutineItems.length === 0) return;
    if (hasExistingOnDate) {
      setLoadConflictMode(true);
    } else {
      onLoadRoutineToDate(selectedRoutineDow, 'append');
    }
  };

  const startDrag = (e, scope, key, activeId, currentIds) => {
    if (currentIds.length < 2) return;
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // 일부 브라우저 예외 무시
    }
    const initial = { scope, key, activeId, list: [...currentIds] };
    dragActiveRef.current = initial;
    setDragState(initial);
  };

  const handleDragMove = (e) => {
    const state = dragActiveRef.current;
    if (!state) return;
    e.preventDefault();

    const { scope, key, activeId, list } = state;
    const pointerY = e.clientY;
    let targetIndex = list.indexOf(activeId);
    if (targetIndex < 0) return;

    let closestIdx = targetIndex;
    let minDist = Infinity;

    for (let i = 0; i < list.length; i += 1) {
      const el = itemRefs.current[`${scope}_${key}_${list[i]}`];
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      const center = rect.top + rect.height / 2;
      const dist = Math.abs(pointerY - center);
      if (dist < minDist) {
        minDist = dist;
        closestIdx = i;
      }
    }

    if (closestIdx !== targetIndex) {
      const next = [...list];
      const [moved] = next.splice(targetIndex, 1);
      next.splice(closestIdx, 0, moved);
      const updated = { ...state, list: next };
      dragActiveRef.current = updated;
      setDragState(updated);
    }
  };

  const finishDrag = (e) => {
    const state = dragActiveRef.current;
    if (!state) return;
    try {
      if (e?.currentTarget?.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // 무시
    }
    const { scope, key, list } = state;
    dragActiveRef.current = null;
    setDragState(null);
    if (scope === 'part') {
      onReorderExercisesInPart(key, list);
    } else if (scope === 'cardio') {
      onReorderCardioExercises(list);
    }
  };

  return (
    <div className="min-h-screen flex flex-col pb-28">
      <header className="sticky top-0 z-20 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200/80 px-4 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="뒤로 가기"
            className="p-2 -ml-2 rounded-xl text-stone-600 active:bg-stone-200/60 shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-base font-bold text-stone-900 leading-tight">종목 선택</h1>
            <p className="text-[11px] text-stone-400 tabular-nums mt-0.5 truncate">
              {formatKoreanDateWithDay(selectedDate)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenAddExercise}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-stone-900 text-white text-xs font-bold active:bg-stone-800 shrink-0"
        >
          <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
          <span>{mode === 'strength' ? '부위 및 종목 추가' : '유산소 종목 추가'}</span>
        </button>
      </header>

      {/* 1) 요일별 루틴 불러오기 (타이틀·안내 문구 줄 제거 미니멀 구성) */}
      <div className="px-4 pt-4">
        <section className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
          <div className="px-3 pt-3 pb-2.5">
            <div className="grid grid-cols-7 gap-1.5">
              {orderedDows.map((dow) => {
                const isSelected = selectedRoutineDow === dow;
                return (
                  <button
                    key={dow}
                    type="button"
                    onClick={() => setSelectedRoutineDow(dow)}
                    className={`h-9 rounded-xl text-xs border transition-colors flex items-center justify-center ${
                      isSelected
                        ? 'bg-stone-900 text-white border-stone-900 font-bold'
                        : 'bg-[#FAF9F6] text-stone-600 border-stone-200/80 font-medium'
                    }`}
                  >
                    {WEEKDAY_LABELS[dow]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="px-3 pb-3 pt-1 flex flex-col gap-2">
            {selectedRoutineItems.length === 0 ? (
              <div className="py-2 text-center text-[11px] text-stone-400">
                {WEEKDAY_LABELS[selectedRoutineDow]}요일에 등록된 루틴이 없습니다.
              </div>
            ) : (
              <>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleAttemptLoadRoutine}
                    className="flex-1 py-2 px-3 rounded-xl bg-stone-900 text-white text-xs font-bold active:bg-stone-800"
                  >
                    {WEEKDAY_LABELS[selectedRoutineDow]}요일 루틴 불러오기
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsRoutinePreviewOpen((prev) => !prev)}
                    aria-label="루틴 운동 목록 펼치기/접기"
                    className="w-9 h-8 rounded-xl bg-[#FAF9F6] border border-stone-200 text-stone-600 flex items-center justify-center active:bg-stone-100 shrink-0"
                  >
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-150 ${
                        isRoutinePreviewOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                </div>

                {isRoutinePreviewOpen && (
                  <div className="pt-1 border-t border-stone-100 flex flex-wrap gap-1.5">
                    {selectedRoutineItems.map((it) => {
                      if (it.type === 'strength') {
                        const ex = exerciseMap[it.exerciseId];
                        if (!ex) return null;
                        const partHex = getBodyPartHexColor(ex.bodyPart, bodyPartColors);
                        return (
                          <span
                            key={it.id}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#FAF9F6] border border-stone-200/80 text-[11px] text-stone-700"
                          >
                            <span
                              className="w-1.5 h-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: partHex }}
                            />
                            <span className="font-semibold">{ex.name}</span>
                            <span className="text-stone-400 tabular-nums">{it.targetSets}세트</span>
                          </span>
                        );
                      }
                      const cEx = cardioMap[it.exerciseId];
                      if (!cEx) return null;
                      return (
                        <span
                          key={it.id}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#FAF9F6] border border-stone-200/80 text-[11px] text-stone-700"
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: cardioStyle.dotHex }}
                          />
                          <span className="font-semibold">{cEx.name}</span>
                          {it.targetDurationMinutes > 0 && (
                            <span className="text-stone-400 tabular-nums">
                              {formatDuration(it.targetDurationMinutes)}
                            </span>
                          )}
                        </span>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </div>

      {/* 루틴 불러오기와 수동 선택 기능 구분 간격 */}
      <div className="mx-4 mt-7 border-t border-stone-200/70" />

      {/* 2) 근력/유산소 선택 */}
      <div className="px-4 pt-6">
        <WorkoutModeToggle mode={mode} onChange={onChangeMode} />
      </div>

      {/* 3) 부위 및 종목 선택 리스트 */}
      <main className="px-4 pt-3.5 space-y-2.5 flex-1">
        {mode === 'strength' ? (
          bodyParts.map((part) => {
            const rawPartExs = exercises.filter((ex) => ex.bodyPart === part);
            const isDraggingHere = dragState?.scope === 'part' && dragState?.key === part;
            const partExs = isDraggingHere
              ? dragState.list.map((id) => rawPartExs.find((e) => e.id === id)).filter(Boolean)
              : rawPartExs;
            const ids = partExs.map((e) => e.id);
            const color = getBodyPartHexColor(part, bodyPartColors);
            const isOpen = Boolean(expandedParts[part]);

            return (
              <section
                key={part}
                className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => handleTogglePart(part)}
                  className="w-full px-4 py-3.5 flex items-center justify-between gap-2 active:bg-stone-50 transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: color }}
                    />
                    <h2 className="text-sm font-bold text-stone-900 truncate">{part}</h2>
                    <span className="text-[11px] font-medium text-stone-400 tabular-nums">
                      {rawPartExs.length}
                    </span>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-stone-400 transition-transform duration-150 shrink-0 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="border-t border-stone-100 divide-y divide-stone-100">
                    {partExs.length === 0 ? (
                      <div className="px-4 py-3.5 text-xs text-stone-400">
                        등록된 종목이 없습니다.
                      </div>
                    ) : (
                      partExs.map((ex) => {
                        const eqStyle = getEquipmentStyle(ex.equipment, equipmentColors, isDark);
                        const isBeingDragged = isDraggingHere && dragState.activeId === ex.id;

                        return (
                          <div
                            key={ex.id}
                            ref={(el) => {
                              itemRefs.current[`part_${part}_${ex.id}`] = el;
                            }}
                            className={`flex items-stretch transition-shadow bg-white ${
                              isBeingDragged ? 'shadow-lg ring-1 ring-stone-300 relative z-20 scale-[1.01]' : ''
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => onSelectExercise(ex.id)}
                              className="flex-1 min-w-0 text-left flex items-stretch active:bg-stone-50 transition-colors"
                            >
                              <div
                                className="w-16 shrink-0 flex items-center justify-center text-[11px] font-bold border-r"
                                style={{
                                  backgroundColor: eqStyle.badgeBg,
                                  color: eqStyle.badgeText,
                                  borderRightColor: eqStyle.badgeBorder,
                                  borderLeft: `3px solid ${eqStyle.barHex}`,
                                }}
                              >
                                {eqStyle.label}
                              </div>

                              <div className="flex-1 min-w-0 px-3 py-3 flex items-center justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    <p className="text-sm font-bold text-stone-900 truncate">
                                      {ex.name}
                                    </p>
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
                                  </div>
                                  {ex.equipment === 'machine' && ex.machineBrand && (
                                    <p className="text-[11px] text-stone-400 truncate mt-0.5">
                                      {ex.machineBrand}
                                    </p>
                                  )}
                                </div>
                                {partExs.length < 2 && (
                                  <ChevronRight className="w-4 h-4 text-stone-300 shrink-0" />
                                )}
                              </div>
                            </button>

                            {partExs.length >= 2 && (
                              <button
                                type="button"
                                aria-label={`${ex.name} 순서 이동`}
                                onPointerDown={(e) => startDrag(e, 'part', part, ex.id, ids)}
                                onPointerMove={handleDragMove}
                                onPointerUp={finishDrag}
                                onPointerCancel={finishDrag}
                                style={{ touchAction: 'none' }}
                                className="w-11 shrink-0 flex items-center justify-center text-stone-400 active:text-stone-900 active:bg-stone-100 cursor-grab active:cursor-grabbing border-l border-stone-100"
                              >
                                <GripVertical className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </section>
            );
          })
        ) : (
          <section className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden divide-y divide-stone-100">
            {cardioExercises.length === 0 ? (
              <div className="px-4 py-6 text-center text-xs text-stone-400">
                등록된 유산소 종목이 없습니다.
              </div>
            ) : (
              (() => {
                const isDraggingCardio = dragState?.scope === 'cardio';
                const list = isDraggingCardio
                  ? dragState.list.map((id) => cardioExercises.find((e) => e.id === id)).filter(Boolean)
                  : cardioExercises;
                const ids = list.map((e) => e.id);

                return list.map((ex) => {
                  const isBeingDragged = isDraggingCardio && dragState.activeId === ex.id;
                  const zoneStyle = getCardioZoneStyle(ex.zone, isDark);
                  return (
                    <div
                      key={ex.id}
                      ref={(el) => {
                        itemRefs.current[`cardio_all_${ex.id}`] = el;
                      }}
                      className={`flex items-stretch bg-white transition-shadow ${
                        isBeingDragged ? 'shadow-lg ring-1 ring-stone-300 relative z-20 scale-[1.01]' : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectCardioExercise(ex.id)}
                        className="flex-1 min-w-0 text-left px-4 py-3.5 flex items-center justify-between gap-2 active:bg-stone-50"
                        style={{ borderLeft: `3px solid ${zoneStyle?.barHex || cardioStyle.barHex}` }}
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-wrap">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: zoneStyle?.dotHex || cardioStyle.dotHex }}
                          />
                          <span className="text-sm font-bold text-stone-900 truncate">
                            {ex.name}
                          </span>
                          <CardioZoneBadge zone={ex.zone} isDark={isDark} compact />
                        </div>
                        {list.length < 2 && (
                          <ChevronRight className="w-4 h-4 text-stone-300 shrink-0" />
                        )}
                      </button>

                      {list.length >= 2 && (
                        <button
                          type="button"
                          aria-label={`${ex.name} 순서 이동`}
                          onPointerDown={(e) => startDrag(e, 'cardio', 'all', ex.id, ids)}
                          onPointerMove={handleDragMove}
                          onPointerUp={finishDrag}
                          onPointerCancel={finishDrag}
                          style={{ touchAction: 'none' }}
                          className="w-11 shrink-0 flex items-center justify-center text-stone-400 active:text-stone-900 active:bg-stone-100 cursor-grab active:cursor-grabbing border-l border-stone-100"
                        >
                          <GripVertical className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  );
                });
              })()
            )}
          </section>
        )}
      </main>

      {loadConflictMode && (
        <div
          className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setLoadConflictMode(false)}
        >
          <div
            className="w-full max-w-xs bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 space-y-1.5 text-center">
              <h3 className="text-sm font-bold text-stone-900">이미 기록이 있습니다</h3>
              <p className="text-xs text-stone-500 leading-relaxed">
                {WEEKDAY_LABELS[selectedRoutineDow]}요일 루틴을 어떻게 불러올까요?
              </p>
            </div>
            <div className="px-4 pb-4 space-y-2">
              <button
                type="button"
                onClick={() => {
                  setLoadConflictMode(false);
                  onLoadRoutineToDate(selectedRoutineDow, 'append');
                }}
                className="w-full py-2.5 rounded-xl bg-stone-900 text-white text-sm font-bold active:bg-stone-800"
              >
                없는 종목만 추가
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoadConflictMode(false);
                  onLoadRoutineToDate(selectedRoutineDow, 'replace');
                }}
                className="w-full py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-bold active:bg-rose-100"
              >
                전체 덮어쓰기
              </button>
              <button
                type="button"
                onClick={() => setLoadConflictMode(false)}
                className="w-full py-2.5 rounded-xl border border-stone-200 text-sm font-semibold text-stone-600 active:bg-stone-50"
              >
                취소
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
