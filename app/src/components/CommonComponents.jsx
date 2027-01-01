import React, { useState, useMemo, useRef } from 'react';
import { Trophy, X, Check, RotateCcw } from 'lucide-react';
import { PRESET_PART_COLORS, EQUIPMENT_META } from '../constants/tokens';
import {
  formatKoreanDate,
  formatDuration,
  formatDurationSeconds,
  isDurationExercise,
  isSetRecorded,
  isSetCompleted,
  getSetPeakMetrics,
  formatNumber,
  formatWeightDisplay,
  getCardioZoneStyle,
} from '../utils/workoutUtils';

// ============================================================================
// 공용 에러 바운더리 & UX 컴포넌트
// ============================================================================

export class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    // 런타임 예외 시 안전 복구 화면 표시
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-6">
          <div className="max-w-sm w-full bg-white rounded-2xl border border-stone-200 p-6 text-center space-y-3 shadow-sm">
            <h2 className="text-base font-bold text-stone-900">화면을 불러오지 못했습니다</h2>
            <p className="text-xs text-stone-500 leading-relaxed">
              일시적인 오류가 발생했습니다. 아래 버튼으로 다시 시도해 주세요.
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false })}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-stone-900 text-white text-sm font-semibold"
            >
              <RotateCcw className="w-4 h-4" />
              다시 불러오기
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function HorizontalSwipeRow({ children, className = '', innerClassName = '' }) {
  const containerRef = useRef(null);
  const dragStateRef = useRef({ isDown: false, startX: 0, scrollLeft: 0, moved: false });

  const handleMouseDown = (e) => {
    const el = containerRef.current;
    if (!el || e.button !== 0) return;
    dragStateRef.current = {
      isDown: true,
      startX: e.pageX,
      scrollLeft: el.scrollLeft,
      moved: false,
    };
  };

  const handleMouseMove = (e) => {
    const el = containerRef.current;
    const state = dragStateRef.current;
    if (!el || !state.isDown) return;
    const delta = e.pageX - state.startX;
    if (Math.abs(delta) > 5) state.moved = true;
    if (state.moved) {
      e.preventDefault();
      el.scrollLeft = state.scrollLeft - delta;
    }
  };

  const endDrag = () => {
    dragStateRef.current.isDown = false;
    setTimeout(() => {
      dragStateRef.current.moved = false;
    }, 0);
  };

  const handleClickCapture = (e) => {
    if (dragStateRef.current.moved) {
      e.preventDefault();
      e.stopPropagation();
      dragStateRef.current.moved = false;
    }
  };

  return (
    <div
      ref={containerRef}
      data-horizontal-scroll="true"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={endDrag}
      onMouseLeave={endDrag}
      onClickCapture={handleClickCapture}
      className={`overflow-x-auto no-scrollbar select-none cursor-grab active:cursor-grabbing ${className}`}
    >
      <div className={`flex flex-nowrap items-center ${innerClassName}`}>{children}</div>
    </div>
  );
}

export function SwipeSegmentedToggle({
  options,
  value,
  onChange,
  ariaLabel,
  className = '',
  buttonClassName = 'py-2 rounded-lg text-xs',
}) {
  const containerRef = useRef(null);
  const swipeRef = useRef(null);
  const suppressClickRef = useRef(false);

  const handlePointerDown = (e) => {
    e.stopPropagation();
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    swipeRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
    };

    const handleMove = (ev) => {
      const state = swipeRef.current;
      if (!state || ev.pointerId !== state.pointerId) return;
      const dx = ev.clientX - state.startX;
      const dy = ev.clientY - state.startY;
      if (!state.moved && Math.abs(dx) >= 12 && Math.abs(dx) > Math.abs(dy)) {
        state.moved = true;
        suppressClickRef.current = true;
      }
      if (state.moved && containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        if (rect.width > 0) {
          const idx = ev.clientX - rect.left < rect.width / 2 ? 0 : 1;
          const targetKey = options[idx]?.key;
          if (targetKey && targetKey !== value) {
            onChange?.(targetKey);
          }
        }
      }
    };

    const handleEnd = (ev) => {
      const state = swipeRef.current;
      if (!state || (ev && ev.pointerId !== state.pointerId)) return;
      if (state.moved && containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        if (rect.width > 0) {
          const idx = ev.clientX - rect.left < rect.width / 2 ? 0 : 1;
          const targetKey = options[idx]?.key;
          if (targetKey) onChange?.(targetKey);
        }
      }
      swipeRef.current = null;
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleEnd);
      window.removeEventListener('pointercancel', handleEnd);
      if (state.moved) {
        setTimeout(() => {
          suppressClickRef.current = false;
        }, 0);
      }
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleEnd);
    window.addEventListener('pointercancel', handleEnd);
  };

  const handleClickCapture = (e) => {
    if (suppressClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
      suppressClickRef.current = false;
    }
  };

  return (
    <div
      ref={containerRef}
      data-no-swipe-back="true"
      onTouchStart={(e) => e.stopPropagation()}
      onTouchMove={(e) => e.stopPropagation()}
      onTouchEnd={(e) => e.stopPropagation()}
      onPointerDown={handlePointerDown}
      onClickCapture={handleClickCapture}
      style={{ touchAction: 'pan-y' }}
      className={`p-1 rounded-xl bg-[#F0EFEA] border border-stone-200/80 select-none ${className}`}
      role="tablist"
      aria-label={ariaLabel}
    >
      {options.map((opt) => {
        const isSelected = value === opt.key;
        return (
          <button
            key={opt.key}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => onChange?.(opt.key)}
            className={`${buttonClassName} transition-colors whitespace-nowrap ${
              isSelected
                ? 'bg-white text-stone-900 font-bold shadow-sm'
                : 'text-stone-500 font-medium'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function WorkoutModeToggle({ mode, onChange, className = '' }) {
  return (
    <SwipeSegmentedToggle
      options={[
        { key: 'strength', label: '근력' },
        { key: 'cardio', label: '유산소' },
      ]}
      value={mode}
      onChange={onChange}
      ariaLabel="운동 유형 전환"
      className={`grid grid-cols-2 ${className}`}
      buttonClassName="py-2 rounded-lg text-xs"
    />
  );
}

export function AnalysisModeToggle({ mode, onChange, className = '' }) {
  return (
    <SwipeSegmentedToggle
      options={[
        { key: 'body', label: '신체' },
        { key: 'training', label: '운동' },
      ]}
      value={mode}
      onChange={onChange}
      ariaLabel="분석 유형 전환"
      className={`inline-flex items-center shrink-0 ${className}`}
      buttonClassName="px-3 py-1.5 rounded-lg text-xs"
    />
  );
}

export function EquipmentBadge({ equipment, machineBrand, colorStyle, compact = false }) {
  const meta = colorStyle || EQUIPMENT_META[equipment] || EQUIPMENT_META.barbell;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border font-semibold shrink-0 ${
        compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]'
      }`}
      style={{
        backgroundColor: meta.badgeBg,
        color: meta.badgeText,
        borderColor: meta.badgeBorder,
      }}
    >
      <span>{meta.label}</span>
      {equipment === 'machine' && machineBrand && (
        <span className="opacity-75 font-medium">· {machineBrand}</span>
      )}
    </span>
  );
}

export function CardioZoneBadge({ zone, isDark = false, compact = false }) {
  const style = getCardioZoneStyle(zone, isDark);
  if (!style) return null;
  return (
    <span
      className={`inline-flex items-center rounded-md border font-semibold shrink-0 tabular-nums ${
        compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]'
      }`}
      style={{
        backgroundColor: style.badgeBg,
        color: style.badgeText,
        borderColor: style.badgeBorder,
      }}
    >
      {style.label}
    </span>
  );
}

export function ConfirmModal({
  title,
  description,
  confirmLabel = '삭제',
  cancelLabel = '취소',
  danger = true,
  onConfirm,
  onCancel,
}) {
  return (
    <div
      className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-xs bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 space-y-2 text-center">
          <h3 className="text-sm font-bold text-stone-900">{title}</h3>
          {description && (
            <p className="text-xs text-stone-500 leading-relaxed whitespace-pre-line">
              {description}
            </p>
          )}
        </div>
        <div className="px-4 pb-4 flex gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold text-stone-600 active:bg-stone-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`flex-1 py-2.5 rounded-xl text-sm font-bold ${
              danger
                ? 'bg-rose-600 text-white active:bg-rose-700'
                : 'bg-stone-900 text-white active:bg-stone-800'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ColorPickerModal({
  title,
  currentColor,
  onClose,
  onSave,
  onReset,
  resetLabel = '기본 색상으로 복원',
}) {
  const [selectedHex, setSelectedHex] = useState(currentColor || PRESET_PART_COLORS[0].hex);

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xs bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3.5 border-b border-stone-100 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-3.5 h-3.5 rounded-full shrink-0"
              style={{ backgroundColor: selectedHex }}
            />
            <h3 className="text-sm font-bold text-stone-900 truncate">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-1.5 rounded-lg text-stone-400 active:bg-stone-100 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div className="grid grid-cols-6 gap-2.5">
            {PRESET_PART_COLORS.map((c) => {
              const isSelected = selectedHex.toLowerCase() === c.hex.toLowerCase();
              return (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => setSelectedHex(c.hex)}
                  title={c.name}
                  aria-label={c.name}
                  className={`w-9 h-9 rounded-full flex items-center justify-center transition-transform ${
                    isSelected ? 'scale-110 ring-2 ring-offset-2 ring-stone-900' : ''
                  }`}
                  style={{ backgroundColor: c.hex }}
                >
                  {isSelected && <Check className="w-4 h-4 text-white" strokeWidth={3} />}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-stone-50 border border-stone-200">
            <span className="text-xs font-medium text-stone-600">직접 색상 고르기</span>
            <label className="flex items-center gap-2 cursor-pointer">
              <span className="text-xs font-mono text-stone-500 uppercase">{selectedHex}</span>
              <input
                type="color"
                value={selectedHex}
                onChange={(e) => setSelectedHex(e.target.value)}
                className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent p-0"
              />
            </label>
          </div>

          {onReset && (
            <button
              type="button"
              onClick={() => {
                onReset();
                onClose();
              }}
              className="w-full py-2 rounded-xl bg-[#FAF9F6] border border-stone-200 text-xs font-semibold text-stone-600 active:bg-stone-100"
            >
              {resetLabel}
            </button>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold text-stone-600 active:bg-stone-50"
            >
              취소
            </button>
            <button
              type="button"
              onClick={() => {
                onSave(selectedHex);
                onClose();
              }}
              className="flex-1 py-2.5 rounded-xl bg-stone-900 text-white text-sm font-semibold active:bg-stone-800"
            >
              적용
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function BestRecordModal({ exercise, allSetsForExercise, equipmentStyle, onClose }) {
  const isDuration = isDurationExercise(exercise);

  const bestRecords = useMemo(() => {
    let maxWeight = null;
    let maxReps = null;
    let max1RM = null;
    let maxDuration = null;
    let maxDailyDuration = null;
    let totalDurationSets = 0;

    const sorted = [...allSetsForExercise]
      .filter(isSetRecorded)
      .sort((a, b) => a.date.localeCompare(b.date));

    const dailyDurationMap = {};

    for (const s of sorted) {
      const peak = getSetPeakMetrics(s, exercise);
      if (isDuration) {
        if (peak.maxDuration > 0 || peak.totalDuration > 0) {
          const completedInc = isSetCompleted(s) ? 1 : 0;
          totalDurationSets += completedInc;
          if (peak.maxDuration > 0 && (!maxDuration || peak.maxDuration > maxDuration.value)) {
            maxDuration = { value: peak.maxDuration, date: s.date };
          }
          if (!dailyDurationMap[s.date]) {
            dailyDurationMap[s.date] = { total: 0, sets: 0, date: s.date };
          }
          dailyDurationMap[s.date].total += peak.totalDuration;
          dailyDurationMap[s.date].sets += completedInc;
        }
        continue;
      }

      if (peak.maxWeight > 0) {
        if (
          !maxWeight ||
          peak.maxWeight > maxWeight.value ||
          (peak.maxWeight === maxWeight.value && peak.maxWeightReps > maxWeight.reps)
        ) {
          maxWeight = { value: peak.maxWeight, reps: peak.maxWeightReps, date: s.date };
        }
      }
      if (peak.maxReps > 0) {
        if (
          !maxReps ||
          peak.maxReps > maxReps.value ||
          (peak.maxReps === maxReps.value && peak.maxRepsWeight > maxReps.weight)
        ) {
          maxReps = { value: peak.maxReps, weight: peak.maxRepsWeight, date: s.date };
        }
      }
      if (peak.max1RM !== null && (!max1RM || peak.max1RM > max1RM.value)) {
        max1RM = {
          value: peak.max1RM,
          weight: peak.max1RMWeight,
          reps: peak.max1RMReps,
          date: s.date,
        };
      }
    }

    if (isDuration) {
      Object.values(dailyDurationMap).forEach((entry) => {
        if (!maxDailyDuration || entry.total > maxDailyDuration.value) {
          maxDailyDuration = { value: entry.total, sets: entry.sets, date: entry.date };
        }
      });
    }

    return { maxWeight, maxReps, max1RM, maxDuration, maxDailyDuration, totalDurationSets };
  }, [allSetsForExercise, isDuration, exercise]);

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xs bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-4 border-b border-stone-100 flex items-center gap-2.5 bg-amber-50/60">
          <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-amber-700">최고 기록</p>
            <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
              <h3 className="text-sm font-bold text-stone-900 truncate">{exercise.name}</h3>
              <EquipmentBadge
                equipment={exercise.equipment}
                machineBrand={exercise.machineBrand}
                colorStyle={equipmentStyle}
                compact
              />
            </div>
          </div>
        </div>

        <div className="p-4 space-y-2.5">
          {isDuration ? (
            <>
              <div className="flex items-center justify-between p-3 rounded-xl bg-[#FAF9F6] border border-stone-200/70">
                <div>
                  <p className="text-[11px] font-medium text-stone-500">최장 유지 시간</p>
                  <p className="text-xs text-stone-400 tabular-nums mt-0.5">
                    {bestRecords.maxDuration ? formatKoreanDate(bestRecords.maxDuration.date) : '기록 없음'}
                  </p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="text-lg font-bold text-stone-900">
                    {bestRecords.maxDuration
                      ? formatDurationSeconds(bestRecords.maxDuration.value)
                      : '-'}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-[#FAF9F6] border border-stone-200/70">
                <div>
                  <p className="text-[11px] font-medium text-stone-500">1일 최대 누적 시간</p>
                  <p className="text-xs text-stone-400 tabular-nums mt-0.5">
                    {bestRecords.maxDailyDuration
                      ? formatKoreanDate(bestRecords.maxDailyDuration.date)
                      : '기록 없음'}
                  </p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="text-lg font-bold text-stone-900">
                    {bestRecords.maxDailyDuration
                      ? formatDurationSeconds(bestRecords.maxDailyDuration.value)
                      : '-'}
                  </p>
                  {bestRecords.maxDailyDuration && (
                    <p className="text-[11px] text-stone-500">
                      {bestRecords.maxDailyDuration.sets}세트
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-[#FAF9F6] border border-stone-200/70">
                <div>
                  <p className="text-[11px] font-medium text-stone-500">누적 기록 세트</p>
                  <p className="text-xs text-stone-400 mt-0.5">전체 기간 합산</p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="text-lg font-bold text-stone-900">
                    {bestRecords.totalDurationSets > 0 ? `${bestRecords.totalDurationSets}세트` : '-'}
                  </p>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between p-3 rounded-xl bg-[#FAF9F6] border border-stone-200/70">
                <div>
                  <p className="text-[11px] font-medium text-stone-500">최대 중량</p>
                  <p className="text-xs text-stone-400 tabular-nums mt-0.5">
                    {bestRecords.maxWeight ? formatKoreanDate(bestRecords.maxWeight.date) : '기록 없음'}
                  </p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="text-lg font-bold text-stone-900">
                    {bestRecords.maxWeight
                      ? `${formatNumber(bestRecords.maxWeight.value, bestRecords.maxWeight.value % 1 ? 1 : 0)}kg`
                      : '-'}
                  </p>
                  {bestRecords.maxWeight && (
                    <p className="text-[11px] text-stone-500">{bestRecords.maxWeight.reps}회</p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-[#FAF9F6] border border-stone-200/70">
                <div>
                  <p className="text-[11px] font-medium text-stone-500">최대 횟수</p>
                  <p className="text-xs text-stone-400 tabular-nums mt-0.5">
                    {bestRecords.maxReps ? formatKoreanDate(bestRecords.maxReps.date) : '기록 없음'}
                  </p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="text-lg font-bold text-stone-900">
                    {bestRecords.maxReps ? `${bestRecords.maxReps.value}회` : '-'}
                  </p>
                  {bestRecords.maxReps && (
                    <p className="text-[11px] text-stone-500">
                      {formatWeightDisplay(bestRecords.maxReps.weight, exercise.equipment)}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-[#FAF9F6] border border-stone-200/70">
                <div>
                  <p className="text-[11px] font-medium text-stone-500">추정 1RM</p>
                  <p className="text-xs text-stone-400 tabular-nums mt-0.5">
                    {bestRecords.max1RM ? formatKoreanDate(bestRecords.max1RM.date) : '기록 없음'}
                  </p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="text-lg font-bold text-stone-900">
                    {bestRecords.max1RM ? `${formatNumber(bestRecords.max1RM.value, 1)}kg` : '-'}
                  </p>
                  {bestRecords.max1RM && (
                    <p className="text-[11px] text-stone-500">
                      {formatNumber(bestRecords.max1RM.weight, bestRecords.max1RM.weight % 1 ? 1 : 0)}kg × {bestRecords.max1RM.reps}회
                    </p>
                  )}
                </div>
              </div>
            </>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full mt-2 py-2.5 rounded-xl bg-stone-900 text-white text-sm font-semibold active:bg-stone-800 transition-colors"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}

export function CardioBestRecordModal({
  exercise,
  allLogsForExercise,
  cardioStyle,
  isDark = false,
  onClose,
}) {
  const best = useMemo(() => {
    let maxDuration = null;
    let maxDistance = null;
    let maxCalories = null;
    let maxAvgHr = null;

    const sorted = [...allLogsForExercise].sort((a, b) => a.date.localeCompare(b.date));
    for (const l of sorted) {
      if (l.durationMinutes !== null && Number(l.durationMinutes) > 0) {
        const v = Number(l.durationMinutes);
        if (!maxDuration || v > maxDuration.value) maxDuration = { value: v, date: l.date };
      }
      if (l.distanceKm !== null && Number(l.distanceKm) > 0) {
        const v = Number(l.distanceKm);
        if (!maxDistance || v > maxDistance.value) maxDistance = { value: v, date: l.date };
      }
      if (l.calories !== null && Number(l.calories) > 0) {
        const v = Number(l.calories);
        if (!maxCalories || v > maxCalories.value) maxCalories = { value: v, date: l.date };
      }
      if (l.avgHr !== null && Number(l.avgHr) > 0) {
        const v = Number(l.avgHr);
        if (!maxAvgHr || v > maxAvgHr.value) maxAvgHr = { value: v, date: l.date };
      }
    }
    return { maxDuration, maxDistance, maxCalories, maxAvgHr };
  }, [allLogsForExercise]);

  const rows = [
    {
      label: '최장 시간',
      data: best.maxDuration,
      fmt: (v) => formatDuration(v),
    },
    {
      label: '최장 거리',
      data: best.maxDistance,
      fmt: (v) => `${formatNumber(v, v % 1 ? 2 : 0)}km`,
    },
    {
      label: '최대 칼로리',
      data: best.maxCalories,
      fmt: (v) => `${formatNumber(Math.round(v))}kcal`,
    },
    {
      label: '최고 평균 심박수',
      data: best.maxAvgHr,
      fmt: (v) => `${Math.round(v)}bpm`,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xs bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-4 border-b border-stone-100 flex items-center gap-2.5 bg-amber-50/60">
          <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-amber-700">최고 기록</p>
            <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
              <h3 className="text-sm font-bold text-stone-900 truncate">{exercise.name}</h3>
              {exercise.zone ? (
                <CardioZoneBadge zone={exercise.zone} isDark={isDark} compact />
              ) : (
                <span
                  className="inline-flex items-center px-1.5 py-0.5 text-[10px] rounded-md border font-semibold shrink-0"
                  style={{
                    backgroundColor: cardioStyle.badgeBg,
                    color: cardioStyle.badgeText,
                    borderColor: cardioStyle.badgeBorder,
                  }}
                >
                  유산소
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="p-4 space-y-2">
          {rows.map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between p-3 rounded-xl bg-[#FAF9F6] border border-stone-200/70"
            >
              <div>
                <p className="text-[11px] font-medium text-stone-500">{row.label}</p>
                <p className="text-xs text-stone-400 tabular-nums mt-0.5">
                  {row.data ? formatKoreanDate(row.data.date) : '기록 없음'}
                </p>
              </div>
              <p className="text-base font-bold text-stone-900 tabular-nums">
                {row.data ? row.fmt(row.data.value) : '-'}
              </p>
            </div>
          ))}

          <button
            type="button"
            onClick={onClose}
            className="w-full mt-2 py-2.5 rounded-xl bg-stone-900 text-white text-sm font-semibold active:bg-stone-800 transition-colors"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}
