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
  onApplyPresetToDays,
  backActionRef,
}) {
  const orderedDows = useMemo(() => getOrderedWeekdays(weekStartDay), [weekStartDay]);
  const cardioStyle = getCardioStyle(cardioColor, isDark);

  const [editingPresetId, setEditingPresetId] = useState(null); // null | 'new' | presetId
  const [draftName, setDraftName] = useState('');
  const [draftItems, setDraftItems] = useState([]);
  const [itemModal, setItemModal] = useState(null);
  const [applyTarget, setApplyTarget] = useState(null);
  const [selectedApplyDows, setSelectedApplyDows] = useState([]);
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

  const startCreate = () => {
    setEditingPresetId('new');
    setDraftName('');
    setDraftItems([]);
  };

  const startEdit = (preset) => {
    setEditingPresetId(preset.id);
    setDraftName(preset.name);
    setDraftItems(preset.items.map((it) => ({ ...it })));
  };

  const handleSaveDraft = () => {
    const trimmed = draftName.trim();
    if (!trimmed) return;
    if (editingPresetId === 'new') {
      onCreatePreset(trimmed, draftItems);
    } else if (editingPresetId) {
      onUpdatePreset(editingPresetId, trimmed, draftItems);
    }
    setEditingPresetId(null);
  };

  const moveDraftItem = (idx, delta) => {
    setDraftItems((prev) => {
      const target = idx + delta;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  if (editingPresetId !== null) {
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
              {editingPresetId === 'new' ? '새 루틴 만들기' : '루틴 편집'}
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
            <label className="block text-xs font-bold text-stone-700">루틴 이름</label>
            <input
              type="text"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              placeholder="ex) 상체 A 루틴"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200 text-base text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900"
            />
          </div>

          <section className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b border-stone-100 flex items-center justify-between">
              <span className="text-xs font-bold text-stone-800">구성 종목 ({draftItems.length})</span>
              <button
                type="button"
                onClick={() => setItemModal({ mode: 'add' })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-900 text-white text-[11px] font-bold"
              >
                <Plus className="w-3 h-3" strokeWidth={2.5} />
                <span>추가</span>
              </button>
            </div>

            {draftItems.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-stone-400">
                종목을 추가해 루틴을 구성해 보세요.
              </div>
            ) : (
              <div className="divide-y divide-stone-100">
                {draftItems.map((it, idx) => {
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
                          onClick={() => moveDraftItem(idx, -1)}
                          disabled={idx === 0}
                          className="p-0.5 text-stone-400 disabled:opacity-25"
                        >
                          <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveDraftItem(idx, 1)}
                          disabled={idx === draftItems.length - 1}
                          className="p-0.5 text-stone-400 disabled:opacity-25"
                        >
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => setItemModal({ mode: 'edit', index: idx, item: it })}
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
                          setDraftItems((prev) => prev.filter((item) => item.id !== it.id))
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
              if (itemModal.mode === 'add') {
                setDraftItems((prev) => [...prev, payload]);
              } else {
                setDraftItems((prev) =>
                  prev.map((it, i) => (i === itemModal.index ? payload : it))
                );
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
          <h1 className="text-base font-bold text-stone-900">저장 루틴</h1>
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
            저장된 루틴이 없습니다. 우측 상단 버튼으로 새 루틴을 만들어 보세요.
          </div>
        ) : (
          savedRoutines.map((preset) => (
            <section
              key={preset.id}
              className="bg-white rounded-2xl border border-stone-200 shadow-sm p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-sm font-bold text-stone-900 truncate">{preset.name}</h2>
                  <p className="text-[11px] text-stone-400 tabular-nums mt-0.5">
                    {preset.items.length}종목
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

              <div className="flex flex-wrap gap-1.5">
                {preset.items.map((it) => {
                  const isStrength = it.type === 'strength';
                  const ex = isStrength ? exerciseMap[it.exerciseId] : cardioMap[it.exerciseId];
                  if (!ex) return null;
                  const dotHex = isStrength
                    ? getBodyPartHexColor(ex.bodyPart, bodyPartColors)
                    : cardioStyle.dotHex;
                  return (
                    <span
                      key={it.id}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#FAF9F6] border border-stone-200/70 text-[11px] text-stone-700"
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: dotHex }}
                      />
                      <span className="font-semibold">{ex.name}</span>
                      <span className="text-stone-400 tabular-nums">
                        {isStrength
                          ? isDurationExercise(ex)
                            ? `${it.targetSets}세트${
                                it.targetDurationSeconds > 0
                                  ? `·${formatDurationSeconds(it.targetDurationSeconds)}`
                                  : ''
                              }`
                            : `${it.targetSets}×${it.targetReps}`
                          : [
                              ex.zone && CARDIO_ZONE_META[ex.zone]
                                ? CARDIO_ZONE_META[ex.zone].shortLabel
                                : '',
                              formatDuration(it.targetDurationMinutes),
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                      </span>
                    </span>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  setApplyTarget(preset);
                  setSelectedApplyDows([]);
                }}
                className="w-full py-2 rounded-xl bg-[#FAF9F6] border border-stone-200 text-xs font-bold text-stone-700 active:bg-stone-100"
              >
                요일에 적용하기
              </button>
            </section>
          ))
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
              <h3 className="text-sm font-bold text-stone-900">{applyTarget.name} 적용</h3>
              <p className="text-[11px] text-stone-500">적용할 요일을 모두 선택하세요.</p>
            </div>
            <div className="grid grid-cols-7 gap-1">
              {orderedDows.map((dow) => {
                const selected = selectedApplyDows.includes(dow);
                return (
                  <button
                    key={dow}
                    type="button"
                    onClick={() =>
                      setSelectedApplyDows((prev) =>
                        prev.includes(dow) ? prev.filter((d) => d !== dow) : [...prev, dow]
                      )
                    }
                    className={`h-10 rounded-xl text-xs border font-bold ${
                      selected
                        ? 'bg-stone-900 text-white border-stone-900'
                        : 'bg-[#FAF9F6] text-stone-600 border-stone-200'
                    }`}
                  >
                    {WEEKDAY_LABELS[dow]}
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={selectedApplyDows.length === 0}
                onClick={() => {
                  onApplyPresetToDays(applyTarget.id, selectedApplyDows, 'append');
                  setApplyTarget(null);
                }}
                className="flex-1 py-2.5 rounded-xl border border-stone-200 text-xs font-bold text-stone-700 disabled:opacity-40"
              >
                추가
              </button>
              <button
                type="button"
                disabled={selectedApplyDows.length === 0}
                onClick={() => {
                  onApplyPresetToDays(applyTarget.id, selectedApplyDows, 'replace');
                  setApplyTarget(null);
                }}
                className="flex-1 py-2.5 rounded-xl bg-stone-900 text-white text-xs font-bold disabled:opacity-40"
              >
                덮어쓰기
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteConfirm && (
        <ConfirmModal
          title="루틴 삭제"
          description={`"${deleteConfirm.name}" 루틴을 삭제할까요?\n삭제 후에는 복구할 수 없습니다.`}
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
