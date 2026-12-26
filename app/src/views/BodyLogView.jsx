import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  CalendarDays,
  Pin,
  X,
  MessageSquare,
} from 'lucide-react';
import {
  WEEKDAY_LABELS,
  INITIAL_BODY_BAR_COLOR,
  DEFAULT_BODY_SETTINGS,
} from '../constants/tokens';
import {
  shiftDateKey,
  parseDateKey,
  formatKoreanDateNoPadWithDay,
  formatShortDate,
  formatNumber,
  isBodyLogRecorded,
  computeBodyMetrics,
} from '../utils/workoutUtils';

// ============================================================================
// 신체·다이어트 기록 화면 (BodyLogView)
// ============================================================================

function sanitizeDecimalInput(raw) {
  const normalized = String(raw || '').replace(/,/g, '.').replace(/[^0-9.]/g, '');
  const dotIdx = normalized.indexOf('.');
  if (dotIdx === -1) {
    return normalized.slice(0, 4);
  }
  const intPart = (dotIdx === 0 ? '0' : normalized.slice(0, dotIdx)).slice(0, 4);
  const decPart = normalized.slice(dotIdx + 1).replace(/\./g, '').slice(0, 2);
  return `${intPart}.${decPart}`;
}

function sanitizeIntegerInput(raw) {
  const digits = String(raw || '').replace(/[^0-9]/g, '').slice(0, 5);
  if (digits.length > 1) {
    return digits.replace(/^0+/, '') || '0';
  }
  return digits;
}

function parseOptionalNumber(str) {
  if (str === '' || str === '.' || str === null || str === undefined) return null;
  const num = Number(str);
  return Number.isFinite(num) ? num : null;
}

function buildFormFromLog(log) {
  const toStr = (val) =>
    val !== null && val !== undefined && val !== '' && Number.isFinite(Number(val))
      ? String(val)
      : '';
  return {
    weight: toStr(log?.weight),
    waist: toStr(log?.waist),
    hrv: toStr(log?.hrv),
    intakeKcal: toStr(log?.intakeKcal),
    proteinG: toStr(log?.proteinG),
    activeKcal: toStr(log?.activeKcal),
    memo: typeof log?.memo === 'string' ? log.memo : '',
  };
}

export default function BodyLogView({
  dateKey,
  todayKey,
  weekStartDay = 1,
  bodyLogs = {},
  bodyPinnedMemo = '',
  bodySettings = DEFAULT_BODY_SETTINGS,
  onChangeDate,
  onSaveBodyLog,
  onSaveBodyPinnedMemo,
  onOpenBodySettings,
  backLabel = '뒤로 가기',
  onBack = null,
  backActionRef = null,
  saveDraftRef = null,
}) {
  const barColor = bodySettings?.barColor || INITIAL_BODY_BAR_COLOR;
  const baseBmr = bodySettings?.baseBmr ?? null;
  const existingLog = bodyLogs[dateKey] || null;

  const [form, setForm] = useState(() => buildFormFromLog(existingLog));
  const [isPinnedOpen, setIsPinnedOpen] = useState(false);
  const [isEnergyBalanceOpen, setIsEnergyBalanceOpen] = useState(false);
  const [draftPinnedMemo, setDraftPinnedMemo] = useState(bodyPinnedMemo || '');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [pickerMonth, setPickerMonth] = useState(() => {
    const d = parseDateKey(dateKey);
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const formRef = useRef(form);
  formRef.current = form;
  const pinnedMemoRef = useRef(draftPinnedMemo);
  pinnedMemoRef.current = draftPinnedMemo;
  const existingLogRef = useRef(existingLog);
  existingLogRef.current = existingLog;
  const bodyLogsRef = useRef(bodyLogs);
  bodyLogsRef.current = bodyLogs;

  // 날짜 변경 시 해당 날짜의 저장 데이터로 폼 초기화
  useEffect(() => {
    setForm(buildFormFromLog(bodyLogsRef.current[dateKey] || null));
  }, [dateKey]);

  // 외부 복원/초기화로 고정 메모가 바뀐 경우 동기화
  useEffect(() => {
    setDraftPinnedMemo(bodyPinnedMemo || '');
  }, [bodyPinnedMemo]);

  // 직전 기록 탐색 (placeholder 힌트용)
  const previousHints = useMemo(() => {
    const prevEntries = Object.entries(bodyLogs)
      .filter(([d, log]) => d < dateKey && isBodyLogRecorded(log))
      .sort((a, b) => b[0].localeCompare(a[0]));

    if (prevEntries.length === 0) {
      return {
        latestDate: null,
        weight: '',
        waist: '',
        hrv: '',
        intakeKcal: '',
        proteinG: '',
        activeKcal: '',
      };
    }

    const findLatestField = (field) => {
      for (const [, log] of prevEntries) {
        const val = log?.[field];
        if (val !== null && val !== undefined && val !== '' && Number.isFinite(Number(val))) {
          return String(val);
        }
      }
      return '';
    };

    return {
      latestDate: prevEntries[0][0],
      weight: findLatestField('weight'),
      waist: findLatestField('waist'),
      hrv: findLatestField('hrv'),
      intakeKcal: findLatestField('intakeKcal'),
      proteinG: findLatestField('proteinG'),
      activeKcal: findLatestField('activeKcal'),
    };
  }, [bodyLogs, dateKey]);

  const buildPayloadFromForm = useCallback(
    (targetDateKey, currentForm, currentExisting) => {
      const weight = parseOptionalNumber(currentForm.weight);
      const waist = parseOptionalNumber(currentForm.waist);
      const hrv = parseOptionalNumber(currentForm.hrv);
      const intakeKcal = parseOptionalNumber(currentForm.intakeKcal);
      const proteinG = parseOptionalNumber(currentForm.proteinG);
      const activeKcal = parseOptionalNumber(currentForm.activeKcal);
      const memo = currentForm.memo || '';

      const existingSnapshot =
        currentExisting &&
        currentExisting.bmrSnapshot !== null &&
        currentExisting.bmrSnapshot !== undefined &&
        Number.isFinite(Number(currentExisting.bmrSnapshot))
          ? Number(currentExisting.bmrSnapshot)
          : null;

      const candidate = {
        date: targetDateKey,
        weight,
        waist,
        hrv: hrv !== null ? Math.round(hrv) : null,
        intakeKcal: intakeKcal !== null ? Math.round(intakeKcal) : null,
        proteinG: proteinG !== null ? Math.round(proteinG) : null,
        activeKcal: activeKcal !== null ? Math.round(activeKcal) : null,
        bmrSnapshot: existingSnapshot !== null ? existingSnapshot : baseBmr,
        memo,
      };

      return isBodyLogRecorded(candidate) ? candidate : null;
    },
    [baseBmr]
  );

  const persistForm = useCallback(
    (nextForm) => {
      const payload = buildPayloadFromForm(dateKey, nextForm, existingLogRef.current);
      onSaveBodyLog?.(dateKey, payload);
    },
    [buildPayloadFromForm, dateKey, onSaveBodyLog]
  );

  const saveCurrentDraft = useCallback(() => {
    const payload = buildPayloadFromForm(dateKey, formRef.current, existingLogRef.current);
    onSaveBodyLog?.(dateKey, payload);
    onSaveBodyPinnedMemo?.(pinnedMemoRef.current);
  }, [buildPayloadFromForm, dateKey, onSaveBodyLog, onSaveBodyPinnedMemo]);

  const handleBack = useCallback(() => {
    saveCurrentDraft();
    onBack?.();
  }, [saveCurrentDraft, onBack]);

  useEffect(() => {
    if (saveDraftRef) saveDraftRef.current = saveCurrentDraft;
    if (backActionRef && onBack) {
      backActionRef.current = handleBack;
    }
    return () => {
      if (saveDraftRef && saveDraftRef.current === saveCurrentDraft) {
        saveDraftRef.current = null;
      }
      if (backActionRef && backActionRef.current === handleBack) {
        backActionRef.current = null;
      }
    };
  }, [saveDraftRef, backActionRef, saveCurrentDraft, handleBack, onBack]);

  const handleFieldChange = (field, rawValue, mode = 'text') => {
    let cleaned = rawValue;
    if (mode === 'decimal') cleaned = sanitizeDecimalInput(rawValue);
    else if (mode === 'numeric') cleaned = sanitizeIntegerInput(rawValue);

    setForm((prev) => {
      const next = { ...prev, [field]: cleaned };
      persistForm(next);
      return next;
    });
  };

  const handleSelectDate = (nextDateKey) => {
    if (nextDateKey === dateKey) return;
    saveCurrentDraft();
    onChangeDate?.(nextDateKey);
  };

  const openDatePicker = () => {
    const d = parseDateKey(dateKey);
    setPickerMonth(new Date(d.getFullYear(), d.getMonth(), 1));
    setShowDatePicker(true);
  };

  // 현재 입력 기준 자동 계산
  const liveCandidate = useMemo(
    () => ({
      intakeKcal: parseOptionalNumber(form.intakeKcal),
      activeKcal: parseOptionalNumber(form.activeKcal),
      bmrSnapshot: existingLog?.bmrSnapshot ?? null,
    }),
    [form.intakeKcal, form.activeKcal, existingLog?.bmrSnapshot]
  );

  const metrics = useMemo(
    () => computeBodyMetrics(liveCandidate, baseBmr),
    [liveCandidate, baseBmr]
  );

  const hasPinnedContent = Boolean(draftPinnedMemo && draftPinnedMemo.trim());

  // 월간 날짜 선택 팝업용 셀 계산
  const pickerYear = pickerMonth.getFullYear();
  const pickerMonthIdx = pickerMonth.getMonth();

  const pickerWeekdayHeaders = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const dow = (weekStartDay + i) % 7;
        return { label: WEEKDAY_LABELS[dow], dow };
      }),
    [weekStartDay]
  );

  const pickerCells = useMemo(() => {
    const firstDayOfWeek = new Date(pickerYear, pickerMonthIdx, 1).getDay();
    const leadingEmpty = (firstDayOfWeek - weekStartDay + 7) % 7;
    const daysInMonth = new Date(pickerYear, pickerMonthIdx + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < leadingEmpty; i += 1) cells.push(null);
    for (let day = 1; day <= daysInMonth; day += 1) {
      const key = `${pickerYear}-${String(pickerMonthIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      cells.push({ day, dateKey: key, dayOfWeek: (firstDayOfWeek + day - 1) % 7 });
    }
    return cells;
  }, [pickerYear, pickerMonthIdx, weekStartDay]);

  const numericInputs = [
    {
      key: 'weight',
      label: '체중',
      unit: 'kg',
      inputMode: 'decimal',
      placeholder: previousHints.weight || '0.0',
    },
    {
      key: 'waist',
      label: '허리둘레',
      unit: 'cm',
      inputMode: 'decimal',
      placeholder: previousHints.waist || '0.0',
    },
    {
      key: 'hrv',
      label: 'HRV',
      unit: 'ms',
      inputMode: 'numeric',
      placeholder: previousHints.hrv || '0',
    },
    {
      key: 'activeKcal',
      label: '활동 칼로리',
      unit: 'kcal',
      inputMode: 'numeric',
      placeholder: previousHints.activeKcal || '0',
    },
    {
      key: 'intakeKcal',
      label: '섭취 칼로리',
      unit: 'kcal',
      inputMode: 'numeric',
      placeholder: previousHints.intakeKcal || '0',
    },
    {
      key: 'proteinG',
      label: '단백질',
      unit: 'g',
      inputMode: 'numeric',
      placeholder: previousHints.proteinG || '0',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col pb-28">
      {/* 상단 날짜 네비게이션 바 */}
      <header className="sticky top-0 z-20 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200/80 px-3 py-2.5 flex items-center gap-1">
        {onBack && (
          <button
            type="button"
            onClick={handleBack}
            aria-label={backLabel}
            className="p-2 -ml-1 rounded-xl text-stone-600 active:bg-stone-200/60 shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        )}

        <div className="flex-1 min-w-0 flex items-center justify-between gap-1">
          <button
            type="button"
            onClick={() => handleSelectDate(shiftDateKey(dateKey, -1))}
            aria-label="이전 날짜"
            className="p-2 rounded-xl text-stone-500 active:bg-stone-200/60 active:text-stone-900 shrink-0"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={openDatePicker}
            aria-label="날짜 선택 열기"
            className="px-2.5 py-1.5 rounded-xl flex items-center justify-center gap-1.5 min-w-0 active:bg-stone-200/60 transition-colors"
          >
            <CalendarDays className="w-4 h-4 text-stone-400 shrink-0" />
            <span className="text-sm font-bold text-stone-900 tabular-nums truncate">
              {formatKoreanDateNoPadWithDay(dateKey)}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectDate(shiftDateKey(dateKey, 1))}
            aria-label="다음 날짜"
            className="p-2 rounded-xl text-stone-500 active:bg-stone-200/60 active:text-stone-900 shrink-0"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {onBack && <div className="w-8 shrink-0" aria-hidden="true" />}
      </header>

      <main className="px-4 pt-4 space-y-3.5 flex-1">
        {/* 상단 고정 메모 카드 */}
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
                  const val = e.target.value;
                  setDraftPinnedMemo(val);
                  onSaveBodyPinnedMemo?.(val);
                }}
                rows={3}
                placeholder="측정 조건(기상 직후 공복 등), 목표 칼로리·단백질 기준을 적어두세요."
                className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-stone-200 text-base text-stone-800 placeholder:text-stone-400 leading-relaxed focus:outline-none focus:border-stone-900 resize-none"
              />
            </div>
          )}
        </section>

        {/* 수치 입력 폼 */}
        <section
          className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden"
          style={{ borderTop: `3px solid ${barColor}` }}
        >
          <div className="px-3.5 py-2.5 border-b border-stone-100 flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-stone-900">신체 · 식단 기록</span>
            <span className="text-[11px] text-stone-400 tabular-nums">
              {previousHints.latestDate
                ? `직전 기록 ${formatShortDate(previousHints.latestDate)} 힌트`
                : '자동 저장'}
            </span>
          </div>

          <div className="p-3.5 grid grid-cols-2 gap-2.5">
            {numericInputs.map((item) => (
              <div key={item.key} className="space-y-1">
                <label
                  htmlFor={`body-input-${item.key}`}
                  className="block text-[11px] font-bold text-stone-600 px-0.5"
                >
                  {item.label}
                </label>
                <div className="flex items-center gap-1.5 bg-[#FAF9F6] border border-stone-200 rounded-xl px-3 py-2 focus-within:border-stone-900 transition-colors">
                  <input
                    id={`body-input-${item.key}`}
                    type="text"
                    inputMode={item.inputMode}
                    autoComplete="off"
                    value={form[item.key]}
                    onChange={(e) => handleFieldChange(item.key, e.target.value, item.inputMode)}
                    placeholder={item.placeholder}
                    className="w-full min-w-0 bg-transparent text-right text-base font-bold text-stone-900 placeholder:text-stone-300 tabular-nums focus:outline-none"
                  />
                  <span className="text-[11px] font-semibold text-stone-400 shrink-0">
                    {item.unit}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 칼로리 적자 중심 카드 (중간 정렬, +/- 부호 없이 적자/초과 명확 표시) */}
        <section className="bg-white rounded-2xl border border-stone-200 shadow-sm px-4 py-4 text-center space-y-1.5">
          <p className="text-[11px] font-semibold text-stone-400">칼로리 적자</p>

          {metrics.deficit !== null ? (
            <>
              <div className="flex items-center justify-center gap-2 tabular-nums">
                <span
                  className={`text-2xl font-bold tracking-tight ${
                    metrics.deficit > 0
                      ? 'text-emerald-600'
                      : metrics.deficit < 0
                      ? 'text-rose-600'
                      : 'text-stone-800'
                  }`}
                >
                  {formatNumber(Math.abs(metrics.deficit))}
                  <span className="text-sm font-semibold ml-1">kcal</span>
                </span>
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-bold leading-none ${
                    metrics.deficit > 0
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : metrics.deficit < 0
                      ? 'bg-rose-50 border-rose-200 text-rose-700'
                      : 'bg-stone-100 border-stone-200 text-stone-600'
                  }`}
                >
                  {metrics.deficit > 0 ? '적자' : metrics.deficit < 0 ? '초과' : '균형'}
                </span>
              </div>
              <p className="text-[11px] text-stone-400 tabular-nums">
                총 소비 {formatNumber(metrics.totalBurn)} − 섭취 {formatNumber(metrics.intakeKcal)} kcal
              </p>
            </>
          ) : (
            <div className="space-y-2 py-0.5">
              <p className="text-xl font-bold text-stone-300 tabular-nums">-</p>
              <p className="text-[11px] text-stone-400">
                {metrics.effectiveBmr === null
                  ? '설정 > 신체 설정에서 기본 BMR을 입력해 주세요'
                  : metrics.intakeKcal === null && metrics.activeKcal === null
                  ? '섭취·활동 칼로리 입력 시 자동 계산됩니다'
                  : metrics.intakeKcal === null
                  ? '섭취 칼로리 입력 시 자동 계산됩니다'
                  : '활동 칼로리 입력 시 자동 계산됩니다'}
              </p>
              {metrics.effectiveBmr === null && onOpenBodySettings && (
                <button
                  type="button"
                  onClick={() => {
                    saveCurrentDraft();
                    onOpenBodySettings();
                  }}
                  className="inline-flex items-center px-3 py-1.5 rounded-lg bg-[#FAF9F6] border border-stone-200 text-[11px] font-bold text-stone-700 active:bg-stone-100"
                >
                  기본 BMR 설정하기
                </button>
              )}
            </div>
          )}
        </section>

        {/* 에너지 밸런스 상세 (기본 접힘) */}
        <section className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
          <button
            type="button"
            onClick={() => setIsEnergyBalanceOpen((prev) => !prev)}
            className="w-full px-3.5 py-2.5 bg-[#FAF9F6] flex items-center justify-between gap-2 active:bg-stone-100 transition-colors"
          >
            <span className="text-xs font-bold text-stone-800">에너지 밸런스</span>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[11px] text-stone-400 tabular-nums">
                {metrics.bmrPlusTef !== null
                  ? `BMR+TEF ${formatNumber(metrics.bmrPlusTef)}kcal`
                  : metrics.effectiveBmr !== null
                  ? `BMR ${formatNumber(metrics.effectiveBmr)}kcal`
                  : 'BMR 미설정'}
              </span>
              <ChevronDown
                className={`w-4 h-4 text-stone-400 transition-transform duration-150 shrink-0 ${
                  isEnergyBalanceOpen ? 'rotate-180' : ''
                }`}
              />
            </div>
          </button>

          {isEnergyBalanceOpen && (
            <div className="border-t border-stone-100 divide-y divide-stone-100">
              {/* 기준 BMR */}
              <div className="px-3.5 py-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-stone-700">기준 BMR</p>
                  {metrics.effectiveBmr === null ? (
                    <p className="text-[11px] text-stone-400 mt-0.5">
                      설정 &gt; 신체 설정에서 기본 BMR을 입력해 주세요
                    </p>
                  ) : (
                    <p className="text-[11px] text-stone-400 mt-0.5">
                      {metrics.isSnapshot && baseBmr !== null && metrics.effectiveBmr !== baseBmr
                        ? '기록 당시 기준 BMR 적용'
                        : '일일 기초대사량 기준'}
                    </p>
                  )}
                </div>

                {metrics.effectiveBmr !== null ? (
                  <span className="text-sm font-bold text-stone-900 tabular-nums shrink-0">
                    {formatNumber(metrics.effectiveBmr)} kcal
                  </span>
                ) : onOpenBodySettings ? (
                  <button
                    type="button"
                    onClick={() => {
                      saveCurrentDraft();
                      onOpenBodySettings();
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#FAF9F6] border border-stone-200 text-[11px] font-bold text-stone-700 active:bg-stone-100 shrink-0"
                  >
                    설정하기
                  </button>
                ) : (
                  <span className="text-xs font-semibold text-stone-400 shrink-0">미설정</span>
                )}
              </div>

              {/* BMR + TEF */}
              <div className="px-3.5 py-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-stone-700">BMR + TEF</p>
                  <p className="text-[11px] text-stone-400 tabular-nums mt-0.5">
                    {metrics.bmrPlusTef !== null
                      ? `BMR ${formatNumber(metrics.effectiveBmr)} + TEF ${formatNumber(metrics.tef)} (10%)`
                      : metrics.effectiveBmr === null
                      ? '기본 BMR 미설정'
                      : '섭취 칼로리 입력 시 자동 계산'}
                  </p>
                </div>
                <span className="text-sm font-bold text-stone-900 tabular-nums shrink-0">
                  {metrics.bmrPlusTef !== null ? `${formatNumber(metrics.bmrPlusTef)} kcal` : '-'}
                </span>
              </div>

              {/* 총 소비 칼로리 */}
              <div className="px-3.5 py-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-stone-700">총 소비 칼로리</p>
                  <p className="text-[11px] text-stone-400 tabular-nums mt-0.5">
                    {metrics.totalBurn !== null
                      ? `BMR+TEF ${formatNumber(metrics.bmrPlusTef)} + 활동 ${formatNumber(metrics.activeKcal)}`
                      : 'BMR · 섭취 · 활동 입력 시 자동 계산'}
                  </p>
                </div>
                <span className="text-sm font-bold text-stone-900 tabular-nums shrink-0">
                  {metrics.totalBurn !== null ? `${formatNumber(metrics.totalBurn)} kcal` : '-'}
                </span>
              </div>
            </div>
          )}
        </section>

        {/* 일일 특이점 메모 */}
        <section className="bg-white rounded-2xl border border-stone-200 shadow-sm p-3.5 space-y-2">
          <div className="flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5 text-stone-500" />
            <label htmlFor="body-daily-memo" className="text-xs font-bold text-stone-900">
              일일 특이점 메모
            </label>
          </div>
          <textarea
            id="body-daily-memo"
            value={form.memo}
            onChange={(e) => handleFieldChange('memo', e.target.value, 'text')}
            rows={3}
            placeholder="전날 수면 상태, 변비·부종, 컨디션 등 특이점을 기록해 두세요."
            className="w-full px-3 py-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200 text-base text-stone-800 placeholder:text-stone-400 leading-relaxed focus:outline-none focus:border-stone-900 resize-none"
          />
        </section>
      </main>

      {/* 월간 날짜 선택 팝업 */}
      {showDatePicker && (
        <div
          className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setShowDatePicker(false)}
        >
          <div
            className="w-full max-w-xs bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-3.5 py-3 border-b border-stone-100 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setPickerMonth(new Date(pickerYear, pickerMonthIdx - 1, 1))}
                aria-label="이전 달"
                className="p-1.5 rounded-xl text-stone-500 active:bg-stone-100 active:text-stone-900"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <h3 className="text-sm font-bold text-stone-900 tabular-nums">
                {pickerYear}년 {pickerMonthIdx + 1}월
              </h3>

              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => setPickerMonth(new Date(pickerYear, pickerMonthIdx + 1, 1))}
                  aria-label="다음 달"
                  className="p-1.5 rounded-xl text-stone-500 active:bg-stone-100 active:text-stone-900"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowDatePicker(false)}
                  aria-label="닫기"
                  className="p-1.5 rounded-xl text-stone-400 active:bg-stone-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="px-2.5 pt-2.5 pb-1 grid grid-cols-7 text-center">
              {pickerWeekdayHeaders.map(({ label, dow }) => (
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

            <div className="px-2.5 pb-3 grid grid-cols-7 gap-1">
              {pickerCells.map((cell, idx) => {
                if (!cell) return <div key={`empty_${idx}`} className="h-10" />;
                const isSelected = cell.dateKey === dateKey;
                const isToday = cell.dateKey === todayKey;
                const hasLog = isBodyLogRecorded(bodyLogs[cell.dateKey]);
                const dow = cell.dayOfWeek;

                return (
                  <button
                    key={cell.dateKey}
                    type="button"
                    onClick={() => {
                      handleSelectDate(cell.dateKey);
                      setShowDatePicker(false);
                    }}
                    className={`h-10 rounded-xl flex flex-col items-center justify-center gap-1 transition-colors ${
                      isSelected
                        ? 'bg-stone-900 text-white font-bold'
                        : isToday
                        ? 'border border-stone-800 bg-stone-50/80 text-stone-900 font-bold'
                        : 'active:bg-stone-100'
                    }`}
                  >
                    <span
                      className={`text-xs tabular-nums leading-none ${
                        isSelected
                          ? ''
                          : isToday
                          ? 'text-stone-900'
                          : dow === 0
                          ? 'text-rose-500 font-medium'
                          : dow === 6
                          ? 'text-blue-500 font-medium'
                          : 'text-stone-700 font-medium'
                      }`}
                    >
                      {cell.day}
                    </span>
                    <span
                      className={`w-4 h-[3px] rounded-full ${hasLog ? 'opacity-100' : 'opacity-0'}`}
                      style={
                        hasLog
                          ? { backgroundColor: isSelected ? 'currentColor' : barColor }
                          : undefined
                      }
                    />
                  </button>
                );
              })}
            </div>

            <div className="px-3.5 pb-3.5 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  handleSelectDate(todayKey);
                  setShowDatePicker(false);
                }}
                className="flex-1 py-2 rounded-xl bg-[#FAF9F6] border border-stone-200 text-xs font-bold text-stone-700 active:bg-stone-100"
              >
                오늘로 이동
              </button>
              <button
                type="button"
                onClick={() => setShowDatePicker(false)}
                className="flex-1 py-2 rounded-xl bg-stone-900 text-white text-xs font-bold active:bg-stone-800"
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
