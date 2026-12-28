import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { ChevronDown, Plus, Trophy, X, MessageSquare, ArrowLeft, Pin } from 'lucide-react';
import {
  CARDIO_FIELDS,
  CARDIO_ZONE_ORDER,
  DEFAULT_CARDIO_FIELD_PREFS,
} from '../constants/tokens';
import {
  formatKoreanDate,
  splitDuration,
  combineDuration,
  isCardioLogRecorded,
  getCardioStyle,
  getCardioZoneStyle,
  getEffectiveCardioZone,
  generateId,
  formatCardioMetricsList,
} from '../utils/workoutUtils';
import { CardioBestRecordModal, CardioZoneBadge } from '../components/CommonComponents';

// ============================================================================
// 6. 유산소 기록 화면 (CardioLogView - 시간/분 분리, X 항목 제외 & 기억, Zone 1~5 선택)
// ============================================================================

export default function CardioLogView({
  dateKey,
  exercise,
  cardioColor,
  isDark = false,
  allLogsForExercise,
  editingLogId = null,
  pinnedMemo,
  fieldPrefs,
  backLabel = '뒤로 가기',
  onBack,
  onSaveCardioLog,
  onSavePinnedMemo,
  onUpdateFieldPrefs,
  backActionRef,
  saveDraftRef,
}) {
  const cardioStyle = getCardioStyle(cardioColor, isDark);

  const existingLog = useMemo(() => {
    if (editingLogId) {
      return allLogsForExercise.find((l) => l.id === editingLogId) || null;
    }
    return null;
  }, [allLogsForExercise, editingLogId]);

  const previousLog = useMemo(() => {
    const prev = allLogsForExercise
      .filter((l) => l.date < dateKey && isCardioLogRecorded(l))
      .sort((a, b) => b.date.localeCompare(a.date));
    return prev[0] || null;
  }, [allLogsForExercise, dateKey]);

  const [enabledFields, setEnabledFields] = useState(() => ({
    ...DEFAULT_CARDIO_FIELD_PREFS,
    ...(fieldPrefs || {}),
  }));

  const [selectedZone, setSelectedZone] = useState(() =>
    getEffectiveCardioZone(existingLog, exercise)
  );
  const initialDur = splitDuration(existingLog?.durationMinutes);
  const [hoursStr, setHoursStr] = useState(initialDur.hours);
  const [minutesStr, setMinutesStr] = useState(initialDur.minutes);
  const [distanceStr, setDistanceStr] = useState(
    existingLog?.distanceKm !== null && existingLog?.distanceKm !== undefined
      ? String(existingLog.distanceKm)
      : ''
  );
  const [avgHrStr, setAvgHrStr] = useState(
    existingLog?.avgHr !== null && existingLog?.avgHr !== undefined
      ? String(existingLog.avgHr)
      : ''
  );
  const [caloriesStr, setCaloriesStr] = useState(
    existingLog?.calories !== null && existingLog?.calories !== undefined
      ? String(existingLog.calories)
      : ''
  );
  const [memo, setMemo] = useState(existingLog?.memo || '');

  const [isPrevOpen, setIsPrevOpen] = useState(true);
  const [isPinnedOpen, setIsPinnedOpen] = useState(false);
  const [draftPinnedMemo, setDraftPinnedMemo] = useState(pinnedMemo || '');
  const [showBestModal, setShowBestModal] = useState(false);

  const toggleField = (fieldKey, nextVal) => {
    setEnabledFields((prev) => {
      const updated = { ...prev, [fieldKey]: nextVal };
      onUpdateFieldPrefs(exercise.id, updated);
      return updated;
    });
  };

  const saveCurrentDraft = useCallback(() => {
    const durMins = enabledFields.duration ? combineDuration(hoursStr, minutesStr) : null;
    const dist =
      enabledFields.distance && distanceStr !== '' && Number(distanceStr) > 0
        ? Number(distanceStr)
        : null;
    const hr =
      enabledFields.avgHr && avgHrStr !== '' && Number(avgHrStr) > 0
        ? Math.round(Number(avgHrStr))
        : null;
    const cal =
      enabledFields.calories && caloriesStr !== '' && Number(caloriesStr) > 0
        ? Math.round(Number(caloriesStr))
        : null;
    const trimmedMemo = memo.trim();

    onUpdateFieldPrefs(exercise.id, enabledFields);
    onSavePinnedMemo(exercise.id, draftPinnedMemo);

    if (durMins !== null || dist !== null || hr !== null || cal !== null || trimmedMemo || existingLog) {
      onSaveCardioLog({
        id: existingLog?.id || generateId('cardio'),
        date: dateKey,
        exerciseId: exercise.id,
        zone: selectedZone || null,
        durationMinutes: durMins,
        distanceKm: dist,
        avgHr: hr,
        calories: cal,
        memo: trimmedMemo,
      });
    }
  }, [
    enabledFields,
    hoursStr,
    minutesStr,
    distanceStr,
    avgHrStr,
    caloriesStr,
    memo,
    selectedZone,
    onUpdateFieldPrefs,
    exercise.id,
    onSavePinnedMemo,
    draftPinnedMemo,
    existingLog,
    onSaveCardioLog,
    dateKey,
  ]);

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

  const excludedFields = CARDIO_FIELDS.filter((f) => !enabledFields[f.key]);
  const hasPinnedContent = Boolean(draftPinnedMemo && draftPinnedMemo.trim());

  const prevMetrics = previousLog ? formatCardioMetricsList(previousLog) : [];
  const prevZone = previousLog ? getEffectiveCardioZone(previousLog, exercise) : null;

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
              {selectedZone ? (
                <CardioZoneBadge zone={selectedZone} isDark={isDark} compact />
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
            <p className="text-[11px] text-stone-400 tabular-nums">{formatKoreanDate(dateKey)}</p>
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
                {previousLog ? formatKoreanDate(previousLog.date) : '기록 없음'}
              </span>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-stone-400 transition-transform duration-150 shrink-0 ${
                isPrevOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {isPrevOpen && (
            <div className="border-t border-stone-100 px-3.5 py-3 space-y-2">
              {!previousLog ? (
                <p className="text-xs text-stone-400 text-center py-2">
                  이전 수행 기록이 없습니다. 첫 기록을 남겨보세요!
                </p>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-1.5 tabular-nums">
                    {prevZone && <CardioZoneBadge zone={prevZone} isDark={isDark} compact />}
                    {prevMetrics.length > 0 ? (
                      prevMetrics.map((txt, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-1 rounded-lg bg-[#FAF9F6] border border-stone-200/70 text-xs font-bold text-stone-800"
                        >
                          {txt}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-stone-400">수치 기록 없음</span>
                    )}
                  </div>
                  {previousLog.memo && previousLog.memo.trim() && (
                    <div className="px-2.5 py-1.5 rounded-lg bg-amber-50/80 border border-amber-200/70 text-xs text-stone-700 leading-relaxed flex items-start gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                      <span>{previousLog.memo}</span>
                    </div>
                  )}
                </>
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
                placeholder="경사·속도·레벨 기준이나 주의할 자세 포인트를 적어두세요."
                className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-stone-200 text-base text-stone-800 placeholder:text-stone-400 leading-relaxed focus:outline-none focus:border-stone-900 resize-none"
              />
            </div>
          )}
        </section>

        <section
          className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden"
          style={{ borderTop: `3px solid ${cardioStyle.barHex}` }}
        >
          <div className="px-3.5 py-2.5 border-b border-stone-100 flex items-center justify-between">
            <span className="text-xs font-bold text-stone-900">오늘 유산소 기록</span>
            <span className="text-[11px] text-stone-400">×로 불필요 항목 제외</span>
          </div>

          <div className="p-3.5 space-y-3">
            {/* 심박 존 선택 (선택 사항 - 다시 누르면 해제) */}
            <div className="space-y-1.5 pb-1 border-b border-stone-100">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-stone-700">
                  심박 존 <span className="font-normal text-stone-400">(선택)</span>
                </span>
                {selectedZone && (
                  <button
                    type="button"
                    onClick={() => setSelectedZone(null)}
                    className="text-[11px] font-medium text-stone-400 active:text-stone-700"
                  >
                    선택 해제
                  </button>
                )}
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {CARDIO_ZONE_ORDER.map((zKey) => {
                  const style = getCardioZoneStyle(zKey, isDark);
                  const isSelected = selectedZone === zKey;
                  return (
                    <button
                      key={zKey}
                      type="button"
                      onClick={() => setSelectedZone((prev) => (prev === zKey ? null : zKey))}
                      className={`py-2 px-1 rounded-xl border text-center flex flex-col items-center justify-center gap-1 transition-colors ${
                        isSelected
                          ? 'font-bold shadow-xs'
                          : 'bg-[#FAF9F6] border-stone-200 text-stone-500'
                      }`}
                      style={
                        isSelected
                          ? {
                              backgroundColor: style.badgeBg,
                              borderColor: style.barHex,
                              color: style.badgeText,
                            }
                          : undefined
                      }
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: style.dotHex }}
                      />
                      <span className="text-[11px] tabular-nums leading-none">{style.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {enabledFields.duration && (
              <div className="flex items-center gap-2">
                <span className="w-20 text-xs font-bold text-stone-700 shrink-0">시간</span>
                <div className="flex-1 flex items-center gap-1.5">
                  <div className="flex-1 flex items-center gap-1 bg-[#FAF9F6] border border-stone-200 rounded-xl px-2.5 py-1.5">
                    <input
                      type="number"
                      inputMode="numeric"
                      min="0"
                      value={hoursStr}
                      onChange={(e) => setHoursStr(e.target.value)}
                      placeholder="0"
                      aria-label="시간"
                      className="w-full bg-transparent text-center text-base font-bold text-stone-900 tabular-nums focus:outline-none"
                    />
                    <span className="text-xs text-stone-400 shrink-0">시간</span>
                  </div>
                  <div className="flex-1 flex items-center gap-1 bg-[#FAF9F6] border border-stone-200 rounded-xl px-2.5 py-1.5">
                    <input
                      type="number"
                      inputMode="numeric"
                      min="0"
                      value={minutesStr}
                      onChange={(e) => setMinutesStr(e.target.value)}
                      placeholder="0"
                      aria-label="분"
                      className="w-full bg-transparent text-center text-base font-bold text-stone-900 tabular-nums focus:outline-none"
                    />
                    <span className="text-xs text-stone-400 shrink-0">분</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => toggleField('duration', false)}
                  aria-label="시간 항목 제외"
                  className="p-2 rounded-xl text-stone-300 active:text-rose-500 active:bg-rose-50 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {enabledFields.distance && (
              <div className="flex items-center gap-2">
                <span className="w-20 text-xs font-bold text-stone-700 shrink-0">거리</span>
                <div className="flex-1 flex items-center gap-1.5 bg-[#FAF9F6] border border-stone-200 rounded-xl px-3 py-1.5">
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0"
                    value={distanceStr}
                    onChange={(e) => setDistanceStr(e.target.value)}
                    placeholder="0.0"
                    aria-label="거리"
                    className="w-full bg-transparent text-right text-base font-bold text-stone-900 tabular-nums focus:outline-none"
                  />
                  <span className="text-xs text-stone-400 shrink-0">km</span>
                </div>
                <button
                  type="button"
                  onClick={() => toggleField('distance', false)}
                  aria-label="거리 항목 제외"
                  className="p-2 rounded-xl text-stone-300 active:text-rose-500 active:bg-rose-50 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {enabledFields.avgHr && (
              <div className="flex items-center gap-2">
                <span className="w-20 text-xs font-bold text-stone-700 shrink-0">평균 심박수</span>
                <div className="flex-1 flex items-center gap-1.5 bg-[#FAF9F6] border border-stone-200 rounded-xl px-3 py-1.5">
                  <input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    value={avgHrStr}
                    onChange={(e) => setAvgHrStr(e.target.value)}
                    placeholder="0"
                    aria-label="평균 심박수"
                    className="w-full bg-transparent text-right text-base font-bold text-stone-900 tabular-nums focus:outline-none"
                  />
                  <span className="text-xs text-stone-400 shrink-0">bpm</span>
                </div>
                <button
                  type="button"
                  onClick={() => toggleField('avgHr', false)}
                  aria-label="평균 심박수 항목 제외"
                  className="p-2 rounded-xl text-stone-300 active:text-rose-500 active:bg-rose-50 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {enabledFields.calories && (
              <div className="flex items-center gap-2">
                <span className="w-20 text-xs font-bold text-stone-700 shrink-0">칼로리</span>
                <div className="flex-1 flex items-center gap-1.5 bg-[#FAF9F6] border border-stone-200 rounded-xl px-3 py-1.5">
                  <input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    value={caloriesStr}
                    onChange={(e) => setCaloriesStr(e.target.value)}
                    placeholder="0"
                    aria-label="칼로리"
                    className="w-full bg-transparent text-right text-base font-bold text-stone-900 tabular-nums focus:outline-none"
                  />
                  <span className="text-xs text-stone-400 shrink-0">kcal</span>
                </div>
                <button
                  type="button"
                  onClick={() => toggleField('calories', false)}
                  aria-label="칼로리 항목 제외"
                  className="p-2 rounded-xl text-stone-300 active:text-rose-500 active:bg-rose-50 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {excludedFields.length > 0 && (
              <div className="pt-1 flex flex-wrap gap-1.5">
                {excludedFields.map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => toggleField(f.key, true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#FAF9F6] border border-dashed border-stone-300 text-xs font-semibold text-stone-600 active:bg-stone-100"
                  >
                    <Plus className="w-3 h-3" />
                    <span>{f.label}</span>
                  </button>
                ))}
              </div>
            )}

            <div className="pt-2 border-t border-stone-100 space-y-1.5">
              <label htmlFor="cardio-memo" className="block text-xs font-bold text-stone-700">
                메모
              </label>
              <textarea
                id="cardio-memo"
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                rows={2}
                placeholder="경사, 속도, 레벨, 컨디션 등을 자유롭게 기록하세요."
                className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-stone-200 text-base text-stone-800 placeholder:text-stone-400 leading-relaxed focus:outline-none focus:border-stone-900 resize-none"
              />
            </div>
          </div>
        </section>
      </main>

      {showBestModal && (
        <CardioBestRecordModal
          exercise={exercise}
          allLogsForExercise={allLogsForExercise}
          cardioStyle={cardioStyle}
          isDark={isDark}
          onClose={() => setShowBestModal(false)}
        />
      )}
    </div>
  );
}
