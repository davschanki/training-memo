import React, { useState, useMemo } from 'react';
import { X } from 'lucide-react';
import {
  splitDuration,
  combineDuration,
  splitDurationSeconds,
  combineDurationSeconds,
  isDurationExercise,
  isUnilateralExercise,
  getBodyPartHexColor,
  getEquipmentStyle,
  getCardioStyle,
  generateId,
} from '../utils/workoutUtils';
import { WorkoutModeToggle, EquipmentBadge, CardioZoneBadge } from './CommonComponents';

export default function RoutineItemModal({
  mode,
  initialItem,
  bodyParts,
  bodyPartColors,
  equipmentColors,
  cardioColor,
  exercises,
  cardioExercises,
  isDark = false,
  onClose,
  onSubmit,
}) {
  const [type, setType] = useState(initialItem?.type || 'strength');
  const [exerciseId, setExerciseId] = useState(
    initialItem?.exerciseId ||
      (initialItem?.type === 'cardio' ? cardioExercises[0]?.id : exercises[0]?.id) ||
      ''
  );
  const [targetSets, setTargetSets] = useState(String(initialItem?.targetSets ?? 3));
  const [targetReps, setTargetReps] = useState(String(initialItem?.targetReps ?? 10));
  const initialStrengthDur = splitDurationSeconds(initialItem?.targetDurationSeconds ?? 60);
  const [targetMinStr, setTargetMinStr] = useState(initialStrengthDur.minutes);
  const [targetSecStr, setTargetSecStr] = useState(initialStrengthDur.seconds);
  const initialDur = splitDuration(initialItem?.targetDurationMinutes ?? 30);
  const [hoursStr, setHoursStr] = useState(initialDur.hours);
  const [minutesStr, setMinutesStr] = useState(initialDur.minutes);
  const [selectedPart, setSelectedPart] = useState(() => {
    if (initialItem?.type === 'strength') {
      const ex = exercises.find((e) => e.id === initialItem.exerciseId);
      if (ex) return ex.bodyPart;
    }
    return bodyParts[0] || '';
  });

  const cardioStyle = getCardioStyle(cardioColor, isDark);
  const partExs = useMemo(
    () => exercises.filter((ex) => ex.bodyPart === selectedPart),
    [exercises, selectedPart]
  );
  const selectedStrengthEx = useMemo(
    () => exercises.find((ex) => ex.id === exerciseId) || null,
    [exercises, exerciseId]
  );
  const isSelectedDuration = isDurationExercise(selectedStrengthEx);

  const handleModeChange = (nextType) => {
    setType(nextType);
    if (nextType === 'strength') {
      const fallback = partExs[0]?.id || exercises[0]?.id || '';
      setExerciseId(fallback);
    } else {
      setExerciseId(cardioExercises[0]?.id || '');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!exerciseId) return;
    if (type === 'strength') {
      if (isSelectedDuration) {
        onSubmit({
          id: initialItem?.id || generateId('ri'),
          type: 'strength',
          exerciseId,
          targetSets: Math.max(1, Math.floor(Number(targetSets) || 1)),
          targetDurationSeconds: combineDurationSeconds(targetMinStr, targetSecStr) || 60,
        });
      } else {
        onSubmit({
          id: initialItem?.id || generateId('ri'),
          type: 'strength',
          exerciseId,
          targetSets: Math.max(1, Math.floor(Number(targetSets) || 1)),
          targetReps: Math.max(1, Math.floor(Number(targetReps) || 1)),
        });
      }
    } else {
      onSubmit({
        id: initialItem?.id || generateId('ri'),
        type: 'cardio',
        exerciseId,
        targetDurationMinutes: combineDuration(hoursStr, minutesStr) || 0,
      });
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xs bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3.5 border-b border-stone-100 flex items-center justify-between gap-2 shrink-0">
          <h3 className="text-sm font-bold text-stone-900">
            {mode === 'add' ? '루틴 운동 추가' : '루틴 운동 편집'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-1.5 rounded-lg text-stone-400 active:bg-stone-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4 overflow-y-auto">
          <WorkoutModeToggle mode={type} onChange={handleModeChange} />

          {type === 'strength' ? (
            <>
              <div className="space-y-1.5">
                <span className="block text-xs font-bold text-stone-700">부위</span>
                <div className="flex flex-wrap gap-1.5">
                  {bodyParts.map((part) => {
                    const active = selectedPart === part;
                    return (
                      <button
                        key={part}
                        type="button"
                        onClick={() => {
                          setSelectedPart(part);
                          const first = exercises.find((e) => e.bodyPart === part);
                          if (first) setExerciseId(first.id);
                        }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs border ${
                          active
                            ? 'bg-stone-900 text-white border-stone-900 font-bold'
                            : 'bg-white text-stone-600 border-stone-200 font-medium'
                        }`}
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: getBodyPartHexColor(part, bodyPartColors) }}
                        />
                        <span>{part}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-bold text-stone-700">종목</span>
                <div className="max-h-36 overflow-y-auto space-y-1.5 pr-0.5">
                  {partExs.map((ex) => {
                    const active = exerciseId === ex.id;
                    const eqStyle = getEquipmentStyle(ex.equipment, equipmentColors, isDark);
                    return (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => setExerciseId(ex.id)}
                        className={`w-full px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 ${
                          active
                            ? 'border-stone-900 bg-stone-50 font-bold'
                            : 'border-stone-200 bg-white'
                        }`}
                      >
                        <span className="text-xs text-stone-900 truncate">{ex.name}</span>
                        <div className="flex items-center gap-1 shrink-0">
                          {isDurationExercise(ex) && (
                            <span className="inline-flex items-center px-1.5 py-0.5 text-[10px] rounded-md border border-stone-200 bg-[#FAF9F6] text-stone-600 font-semibold">
                              시간
                            </span>
                          )}
                          {isUnilateralExercise(ex) && (
                            <span className="inline-flex items-center px-1.5 py-0.5 text-[10px] rounded-md border border-stone-200 bg-[#FAF9F6] text-stone-600 font-semibold">
                              편측
                            </span>
                          )}
                          <EquipmentBadge
                            equipment={ex.equipment}
                            machineBrand={ex.machineBrand}
                            colorStyle={eqStyle}
                            compact
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {isSelectedDuration ? (
                <div className="space-y-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-stone-600 mb-1">
                      목표 세트 수
                    </label>
                    <div className="flex items-center gap-1 bg-[#FAF9F6] border border-stone-200 rounded-xl px-2.5 py-1.5">
                      <input
                        type="number"
                        inputMode="numeric"
                        min="1"
                        value={targetSets}
                        onChange={(e) => setTargetSets(e.target.value)}
                        className="w-full bg-transparent text-center text-base font-bold text-stone-900 tabular-nums focus:outline-none"
                      />
                      <span className="text-xs text-stone-400 shrink-0">세트</span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-stone-600 mb-1">
                      세트당 목표 시간
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="flex items-center gap-1 bg-[#FAF9F6] border border-stone-200 rounded-xl px-2.5 py-1.5">
                        <input
                          type="text"
                          inputMode="numeric"
                          value={targetMinStr}
                          onChange={(e) =>
                            setTargetMinStr(e.target.value.replace(/[^0-9]/g, '').slice(0, 3))
                          }
                          placeholder="0"
                          className="w-full bg-transparent text-center text-base font-bold text-stone-900 tabular-nums focus:outline-none"
                        />
                        <span className="text-xs text-stone-400 shrink-0">분</span>
                      </div>
                      <div className="flex items-center gap-1 bg-[#FAF9F6] border border-stone-200 rounded-xl px-2.5 py-1.5">
                        <input
                          type="text"
                          inputMode="numeric"
                          value={targetSecStr}
                          onChange={(e) =>
                            setTargetSecStr(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))
                          }
                          placeholder="0"
                          className="w-full bg-transparent text-center text-base font-bold text-stone-900 tabular-nums focus:outline-none"
                        />
                        <span className="text-xs text-stone-400 shrink-0">초</span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-stone-600 mb-1">
                      목표 세트 수
                    </label>
                    <div className="flex items-center gap-1 bg-[#FAF9F6] border border-stone-200 rounded-xl px-2 py-1.5">
                      <input
                        type="number"
                        inputMode="numeric"
                        min="1"
                        value={targetSets}
                        onChange={(e) => setTargetSets(e.target.value)}
                        className="w-full bg-transparent text-center text-base font-bold text-stone-900 tabular-nums focus:outline-none"
                      />
                      <span className="text-xs text-stone-400 shrink-0">세트</span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-stone-600 mb-1">
                      목표 횟수
                    </label>
                    <div className="flex items-center gap-1 bg-[#FAF9F6] border border-stone-200 rounded-xl px-2 py-1.5">
                      <input
                        type="number"
                        inputMode="numeric"
                        min="1"
                        value={targetReps}
                        onChange={(e) => setTargetReps(e.target.value)}
                        className="w-full bg-transparent text-center text-base font-bold text-stone-900 tabular-nums focus:outline-none"
                      />
                      <span className="text-xs text-stone-400 shrink-0">회</span>
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="space-y-1.5">
                <span className="block text-xs font-bold text-stone-700">유산소 종목</span>
                <div className="max-h-36 overflow-y-auto space-y-1.5">
                  {cardioExercises.map((ex) => {
                    const active = exerciseId === ex.id;
                    return (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => setExerciseId(ex.id)}
                        className={`w-full px-3 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 ${
                          active
                            ? 'border-stone-900 bg-stone-50 font-bold'
                            : 'border-stone-200 bg-white'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: cardioStyle.dotHex }}
                          />
                          <span className="text-xs text-stone-900 truncate">{ex.name}</span>
                        </div>
                        <CardioZoneBadge zone={ex.zone} isDark={isDark} compact />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-[11px] font-bold text-stone-600">목표 시간</span>
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex items-center gap-1 bg-[#FAF9F6] border border-stone-200 rounded-xl px-2.5 py-1.5">
                    <input
                      type="number"
                      inputMode="numeric"
                      min="0"
                      value={hoursStr}
                      onChange={(e) => setHoursStr(e.target.value)}
                      placeholder="0"
                      className="w-full bg-transparent text-center text-base font-bold text-stone-900 tabular-nums focus:outline-none"
                    />
                    <span className="text-xs text-stone-400 shrink-0">시간</span>
                  </div>
                  <div className="flex items-center gap-1 bg-[#FAF9F6] border border-stone-200 rounded-xl px-2.5 py-1.5">
                    <input
                      type="number"
                      inputMode="numeric"
                      min="0"
                      value={minutesStr}
                      onChange={(e) => setMinutesStr(e.target.value)}
                      placeholder="0"
                      className="w-full bg-transparent text-center text-base font-bold text-stone-900 tabular-nums focus:outline-none"
                    />
                    <span className="text-xs text-stone-400 shrink-0">분</span>
                  </div>
                </div>
              </div>
            </>
          )}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold text-stone-600 active:bg-stone-50"
            >
              취소
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-stone-900 text-white text-sm font-bold active:bg-stone-800"
            >
              {mode === 'add' ? '추가' : '저장'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
