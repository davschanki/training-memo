import React, { useState, useEffect, useMemo } from 'react';
import { ChevronDown, ChevronUp, Plus, Trash2, ArrowLeft, Pencil } from 'lucide-react';
import { EQUIPMENT_META, CARDIO_ZONE_META, WEEKDAY_LABELS } from '../constants/tokens';
import {
  formatDuration,
  formatDurationSeconds,
  isDurationExercise,
  getBodyPartHexColor,
  getCardioStyle,
  getOrderedWeekdays,
  createEmptyWeeklyDays,
  normalizeWeeklyDays,
} from '../utils/workoutUtils';
import { ConfirmModal } from '../components/CommonComponents';
import RoutineItemModal from '../components/RoutineItemModal';

export default function SavedRoutinesView({
  savedRoutines,
  weekStartDay = 1,
  bodyParts,
  bodyPartColors,
  equipmentColors,
  cardioColor,
  exercises,
  cardioExercises,
  isDark = false,
  onBack,
  onCreatePreset,
  onUpdatePreset,
  onDeletePreset,
  onApplyWeeklyPreset,
  backActionRef,
}) {
  const orderedDows = useMemo(() => getOrderedWeekdays(weekStartDay), [weekStartDay]);
  const cardioStyle = getCardioStyle(cardioColor, isDark);

  const [editingPresetId, setEditingPresetId] = useState(null); // null | 'new' | presetId
  const [draftName, setDraftName] = useState('');
  const [draftDays, setDraftDays] = useState(() => createEmptyWeeklyDays());
  const [editingDow, setEditingDow] = useState(() => getOrderedWeekdays(weekStartDay)[0]);
  const [itemModal, setItemModal] = useState(null);
  const [applyTarget, setApplyTarget] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  useEffect(() => {
    if (!backActionRef) return undefined;
    const handleBack = () => {
      if (editingPresetId !== null) {
        setEditingPresetId(null);
        window.scrollTo({ top: 0 });
      } else {
        onBack();
      }
    };
    backActionRef.current = handleBack;
    return () => {
      if (backActionRef.current === handleBack) backActionRef.current = null;
    };
  }, [backActionRef, editingPresetId, onBack]);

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

  const getValidItems = (items) =>
    (items || []).filter((it) =>
      it.type === 'strength' ? Boolean(exerciseMap[it.exerciseId]) : Boolean(cardioMap[it.exerciseId])
    );

  const getDotsForItems = (items) => {
    const valid = getValidItems(items);
    const partSet = new Set();
    let hasCardio = false;
    valid.forEach((it) => {
      if (it.type === 'strength' && exerciseMap[it.exerciseId]) {
        partSet.add(exerciseMap[it.exerciseId].bodyPart);
      } else if (it.type === 'cardio' && cardioMap[it.exerciseId]) {
        hasCardio = true;
      }
    });
    const dots = bodyParts
      .filter((p) => partSet.has(p))
      .map((p) => ({ key: p, hex: getBodyPartHexColor(p, bodyPartColors) }));
    if (hasCardio) dots.push({ key: 'cardio', hex: cardioStyle.dotHex });
    return dots;
  };

  const getPresetSummary = (preset) => {
    const days = normalizeWeeklyDays(preset.days);
    let activeDays = 0;
    let totalItems = 0;
    for (let dow = 0; dow <= 6; dow += 1) {
      const valid = getValidItems(days[dow]);
      if (valid.length > 0) {
        activeDays += 1;
        totalItems += valid.length;
      }
    }
    return { days, activeDays, totalItems };
  };

  const startCreate = () => {
    setEditingPresetId('new');
    setDraftName('');
    setDraftDays(createEmptyWeeklyDays());
    setEditingDow(orderedDows[0]);
  };

  const startEdit = (preset) => {
    const normalized = normalizeWeeklyDays(preset.days);
    const cloned = createEmptyWeeklyDays();
    for (let dow = 0; dow <= 6; dow += 1) {
      cloned[dow] = normalized[dow].map((it) => ({ ...it }));
    }
    setEditingPresetId(preset.id);
    setDraftName(preset.name);
    setDraftDays(cloned);
    const firstActiveDow = orderedDows.find((dow) => cloned[dow].length > 0);
    setEditingDow(firstActiveDow !== undefined ? firstActiveDow : orderedDows[0]);
  };

  const handleSaveDraft = () => {
    const trimmed = draftName.trim();
    if (!trimmed) return;
    if (editingPresetId === 'new') {
      onCreatePreset(trimmed, draftDays);
    } else if (editingPresetId) {
      onUpdatePreset(editingPresetId, trimmed, draftDays);
    }
    setEditingPresetId(null);
  };

  const moveDraftItem = (dow, idx, delta) => {
    setDraftDays((prev) => {
      const list = [...(prev[dow] || [])];
      const target = idx + delta;
      if (target < 0 || target >= list.length) return prev;
      const [moved] = list.splice(idx, 1);
      list.splice(target, 0, moved);
      return { ...prev, [dow]: list };
    });
  };

  if (editingPresetId !== null) {
    const currentDayItems = getValidItems(draftDays[editingDow]);
    const totalDraftItems = orderedDows.reduce(
      (sum, dow) => sum + getValidItems(draftDays[dow]).length,
      0
    );

    return (
      <div className="min-h-screen flex flex-col pb-28">
        <header className="sticky top-0 z-20 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200/80 px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setEditingPresetId(null)}
              aria-label="뒤로 가기"
              className="p-2 -ml-2 rounded-xl text-stone-600 active:bg-stone-200/60"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-base font-bold text-stone-900">
              {editingPresetId === 'new' ? '새 주간 루틴 만들기' : '주간 루틴 편집'}
            </h1>
          </div>
          <button
            type="button"
            disabled={!draftName.trim()}
            onClick={handleSaveDraft}
            className="px-3.5 py-2 rounded-xl bg-stone-900 text-white text-xs font-bold disabled:opacity-40"
          >
            저장
          </button>
        </header>

        <main className="px-4 pt-4 space-y-4 flex-1">
          <div className="bg-white rounded-2xl border border-stone-200 p-4 space-y-2 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <label className="block text-xs font-bold text-stone-700">주간 루틴 이름</label>
              <span className="text-[11px] text-stone-400 tabular-nums">총 {totalDraftItems}종목</span>
            </div>
            <input
              type="text"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              placeholder="ex) 주 4회 상하체 분할"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200 text-base text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900"
            />
          </div>

          {/* 요일 선택 바 */}
          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-1.5">
            <div className="grid grid-cols-7 gap-1">
              {orderedDows.map((dow) => {
                const isSelected = editingDow === dow;
                const dots = getDotsForItems(draftDays[dow]);
                return (
                  <button
                    key={dow}
                    type="button"
                    onClick={() => setEditingDow(dow)}
                    className={`py-2 rounded-xl flex flex-col items-center justify-center gap-1 transition-colors border ${
                      isSelected
                        ? 'border-stone-800 bg-stone-50/80'
                        : 'border-transparent active:bg-stone-100'
                    }`}
                  >
                    <span
                      className={`text-xs ${
                        dow === 0
                          ? 'text-rose-500 font-semibold'
                          : dow === 6
                          ? 'text-blue-500 font-semibold'
                          : isSelected
                          ? 'text-stone-900 font-bold'
                          : 'text-stone-600 font-medium'
                      }`}
                    >
                      {WEEKDAY_LABELS[dow]}
                    </span>
                    <div className="flex items-center justify-center gap-0.5 h-2 flex-wrap max-w-[26px]">
                      {dots.slice(0, 3).map((d) => (
                        <span
                          key={d.key}
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: d.hex }}
                        />
                      ))}
                      {dots.length > 3 && (
                        <span className="text-[7px] leading-none text-stone-400 font-bold">+</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <section className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b border-stone-100 flex items-center justify-between">
              <span className="text-xs font-bold text-stone-800">
                {WEEKDAY_LABELS[editingDow]}요일 종목 ({currentDayItems.length})
              </span>
              <button
                type="button"
                onClick={() => setItemModal({ mode: 'add', dow: editingDow })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-900 text-white text-[11px] font-bold"
              >
                <Plus className="w-3 h-3" strokeWidth={2.5} />
                <span>추가</span>
              </button>
            </div>

            {currentDayItems.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-stone-400">
                {WEEKDAY_LABELS[editingDow]}요일에 등록된 운동이 없습니다.
              </div>
            ) : (
              <div className="divide-y divide-stone-100">
                {currentDayItems.map((it, idx) => {
                  const isStrength = it.type === 'strength';
                  const ex = isStrength ? exerciseMap[it.exerciseId] : cardioMap[it.exerciseId];
                  if (!ex) return null;
                  const dotHex = isStrength
                    ? getBodyPartHexColor(ex.bodyPart, bodyPartColors)
                    : cardioStyle.dotHex;

                  return (
                    <div key={it.id} className="px-3 py-2.5 flex items-center gap-2">
                      <div className="flex flex-col shrink-0">
                        <button
                          type="button"
                          onClick={() => moveDraftItem(editingDow, idx, -1)}
                          disabled={idx === 0}
                          className="p-0.5 text-stone-400 disabled:opacity-25"
                        >
                          <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveDraftItem(editingDow, idx, 1)}
                          disabled={idx === currentDayItems.length - 1}
                          className="p-0.5 text-stone-400 disabled:opacity-25"
                        >
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setItemModal({ mode: 'edit', dow: editingDow, index: idx, item: it })
                        }
                        className="flex-1 min-w-0 text-left"
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: dotHex }}
                          />
                          <span className="text-xs font-bold text-stone-900 truncate">
                            {ex.name}
                          </span>
                        </div>
                        <p className="text-[11px] text-stone-500 tabular-nums mt-0.5">
                          {isStrength
                            ? isDurationExercise(ex)
                              ? `${EQUIPMENT_META[ex.equipment]?.label || ''} · ${it.targetSets}세트${
                                  it.targetDurationSeconds > 0
                                    ? ` · ${formatDurationSeconds(it.targetDurationSeconds)}`
                                    : ''
                                }`
                              : `${EQUIPMENT_META[ex.equipment]?.label || ''} · ${it.targetSets}세트 · ${it.targetReps}회`
                            : `유산소${
                                ex.zone && CARDIO_ZONE_META[ex.zone]
                                  ? ` · ${CARDIO_ZONE_META[ex.zone].label}`
                                  : ''
                              }${
                                it.targetDurationMinutes > 0
                                  ? ` · ${formatDuration(it.targetDurationMinutes)}`
                                  : ''
                              }`}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDraftDays((prev) => ({
                            ...prev,
                            [editingDow]: (prev[editingDow] || []).filter(
                              (item) => item.id !== it.id
                            ),
                          }))
                        }
                        className="p-1.5 text-stone-300 active:text-rose-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </main>

        {itemModal && (
          <RoutineItemModal
            mode={itemModal.mode}
            initialItem={itemModal.item}
            bodyParts={bodyParts}
            bodyPartColors={bodyPartColors}
            equipmentColors={equipmentColors}
            cardioColor={cardioColor}
            exercises={exercises}
            cardioExercises={cardioExercises}
            isDark={isDark}
            onClose={() => setItemModal(null)}
            onSubmit={(payload) => {
              const targetDow = itemModal.dow;
              if (itemModal.mode === 'add') {
                setDraftDays((prev) => ({
                  ...prev,
                  [targetDow]: [...(prev[targetDow] || []), payload],
                }));
              } else {
                setDraftDays((prev) => ({
                  ...prev,
                  [targetDow]: (prev[targetDow] || []).map((it) =>
                    it.id === payload.id ? payload : it
                  ),
                }));
              }
            }}
          />
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col pb-28">
      <header className="sticky top-0 z-20 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200/80 px-4 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="루틴으로 돌아가기"
            className="p-2 -ml-2 rounded-xl text-stone-600 active:bg-stone-200/60"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-base font-bold text-stone-900">저장 주간 루틴</h1>
        </div>
        <button
          type="button"
          onClick={startCreate}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-stone-900 text-white text-xs font-bold active:bg-stone-800"
        >
          <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
          <span>루틴 만들기</span>
        </button>
      </header>

      <main className="px-4 pt-4 space-y-3 flex-1">
        {savedRoutines.length === 0 ? (
          <div className="mt-16 text-center text-xs text-stone-400">
            저장된 주간 루틴이 없습니다.
            <br />
            주간 보드에서 저장하거나 우측 상단 버튼으로 새 루틴을 만들어 보세요.
          </div>
        ) : (
          savedRoutines.map((preset) => {
            const { days, activeDays, totalItems } = getPresetSummary(preset);

            return (
              <section
                key={preset.id}
                className="bg-white rounded-2xl border border-stone-200 shadow-sm p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold text-stone-900 truncate">{preset.name}</h2>
                    <p className="text-[11px] text-stone-400 tabular-nums mt-0.5">
                      운동 {activeDays}일 · 총 {totalItems}종목
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(preset)}
                      aria-label={`${preset.name} 편집`}
                      className="p-2 rounded-xl text-stone-500 active:bg-stone-100"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteConfirm(preset)}
                      aria-label={`${preset.name} 삭제`}
                      className="p-2 rounded-xl text-stone-400 active:text-rose-600 active:bg-rose-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* 7일 주간 구성 미니 요약 */}
                <div className="grid grid-cols-7 gap-1 p-1.5 rounded-xl bg-[#FAF9F6] border border-stone-200/70">
                  {orderedDows.map((dow) => {
                    const dots = getDotsForItems(days[dow]);
                    const hasItems = dots.length > 0;
                    return (
                      <div
                        key={dow}
                        className="py-1 rounded-lg flex flex-col items-center justify-center gap-1"
                      >
                        <span
                          className={`text-[10px] leading-none ${
                            !hasItems
                              ? 'text-stone-300 font-medium'
                              : dow === 0
                              ? 'text-rose-500 font-bold'
                              : dow === 6
                              ? 'text-blue-500 font-bold'
                              : 'text-stone-700 font-bold'
                          }`}
                        >
                          {WEEKDAY_LABELS[dow]}
                        </span>
                        <div className="flex items-center justify-center gap-0.5 h-2">
                          {hasItems ? (
                            <>
                              {dots.slice(0, 3).map((d) => (
                                <span
                                  key={d.key}
                                  className="w-1.5 h-1.5 rounded-full shrink-0"
                                  style={{ backgroundColor: d.hex }}
                                />
                              ))}
                              {dots.length > 3 && (
                                <span className="text-[7px] leading-none text-stone-400 font-bold">
                                  +
                                </span>
                              )}
                            </>
                          ) : (
                            <span className="w-1 h-1 rounded-full bg-stone-300 opacity-50" />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setApplyTarget(preset)}
                  className="w-full py-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200 text-xs font-bold text-stone-700 active:bg-stone-100"
                >
                  주간 루틴에 적용하기
                </button>
              </section>
            );
          })
        )}
      </main>

      {applyTarget && (
        <div
          className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setApplyTarget(null)}
        >
          <div
            className="w-full max-w-xs bg-white rounded-2xl border border-stone-200 shadow-xl p-4 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-center space-y-1">
              <h3 className="text-sm font-bold text-stone-900">"{applyTarget.name}" 적용</h3>
              <p className="text-[11px] text-stone-500 leading-relaxed">
                전체 요일(월~일) 주간 루틴을 어떻게 적용할까요?
              </p>
            </div>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  onApplyWeeklyPreset(applyTarget.id, 'replace');
                  setApplyTarget(null);
                }}
                className="w-full py-2.5 rounded-xl bg-stone-900 text-white text-xs font-bold active:bg-stone-800"
              >
                전체 덮어쓰기
              </button>
              <button
                type="button"
                onClick={() => {
                  onApplyWeeklyPreset(applyTarget.id, 'append');
                  setApplyTarget(null);
                }}
                className="w-full py-2.5 rounded-xl border border-stone-200 text-xs font-bold text-stone-700 active:bg-stone-50"
              >
                기존 요일 루틴에 추가
              </button>
              <button
                type="button"
                onClick={() => setApplyTarget(null)}
                className="w-full py-2 rounded-xl text-xs font-semibold text-stone-400 active:bg-stone-50"
              >
                취소
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteConfirm && (
        <ConfirmModal
          title="저장 루틴 삭제"
          description={`"${deleteConfirm.name}" 주간 루틴을 삭제할까요?\n삭제 후에는 복구할 수 없습니다.`}
          confirmLabel="삭제"
          onCancel={() => setDeleteConfirm(null)}
          onConfirm={() => {
            onDeletePreset(deleteConfirm.id);
            setDeleteConfirm(null);
          }}
        />
      )}
    </div>
  );
}
