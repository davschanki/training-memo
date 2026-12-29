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
  Pencil,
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
  normalizeBodyFieldOrder,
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

function getLatestPreviousBodyValues(bodyLogs, dateKey) {
  const prevEntries = Object.entries(bodyLogs || {})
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
}

function buildInitialFormForDate(bodyLogs, dateKey) {
  const existing = bodyLogs?.[dateKey] || null;
  if (existing && isBodyLogRecorded(existing)) {
    return buildFormFromLog(existing);
  }
  const latestPrev = getLatestPreviousBodyValues(bodyLogs, dateKey);
  return {
    weight: latestPrev.weight,
    waist: latestPrev.waist,
    hrv: latestPrev.hrv,
    intakeKcal: latestPrev.intakeKcal,
    proteinG: latestPrev.proteinG,
    activeKcal: latestPrev.activeKcal,
    memo: '',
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
  onUpdateBodySettings,
  onOpenBodySettings,
  backLabel = '뒤로 가기',
  onBack = null,
  backActionRef = null,
  saveDraftRef = null,
}) {
  const barColor = bodySettings?.barColor || INITIAL_BODY_BAR_COLOR;
  const baseBmr = bodySettings?.baseBmr ?? null;
  const savedFieldOrder = useMemo(
    () => normalizeBodyFieldOrder(bodySettings?.fieldOrder),
    [bodySettings?.fieldOrder]
  );
  const existingLog = bodyLogs[dateKey] || null;
  const hasSavedLogForDate = isBodyLogRecorded(existingLog);

  const [form, setForm] = useState(() => buildInitialFormForDate(bodyLogs, dateKey));
  const [isPinnedOpen, setIsPinnedOpen] = useState(false);
  const [isEnergyBalanceOpen, setIsEnergyBalanceOpen] = useState(false);
  const [isOrderEditOpen, setIsOrderEditOpen] = useState(false);
  const [fieldDragState, setFieldDragState] = useState(null); // { activeKey, list }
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
  const bodySettingsRef = useRef(bodySettings);
  bodySettingsRef.current = bodySettings;
  const hasUserEditedRef = useRef(false);
  const lastOwnSavedRef = useRef(null);
  const fieldItemRefs = useRef({});
  const fieldDragRef = useRef(null);
  const removeFieldDragListenersRef = useRef(null);

  useEffect(() => {
    return () => {
      if (removeFieldDragListenersRef.current) {
        removeFieldDragListenersRef.current();
        removeFieldDragListenersRef.current = null;
      }
    };
  }, []);

  // 날짜 변경 시 해당 날짜 저장값 또는 직전 기록값으로 폼 초기화
  useEffect(() => {
    hasUserEditedRef.current = false;
    lastOwnSavedRef.current = null;
    const nextForm = buildInitialFormForDate(bodyLogsRef.current, dateKey);
    formRef.current = nextForm;
    setForm(nextForm);
  }, [dateKey]);

  // 외부 백업 복원·GitHub 동기화·초기화 등으로 bodyLogs가 변경된 경우 폼 동기화
  useEffect(() => {
    const own = lastOwnSavedRef.current;
    if (own && own.dateKey === dateKey && own.payload === existingLog) {
      return;
    }
    hasUserEditedRef.current = false;
    const nextForm = buildInitialFormForDate(bodyLogs, dateKey);
    formRef.current = nextForm;
    setForm(nextForm);
  }, [existingLog, bodyLogs, dateKey]);

  // 외부 복원/초기화로 고정 메모가 바뀐 경우 동기화
  useEffect(() => {
    setDraftPinnedMemo(bodyPinnedMemo || '');
  }, [bodyPinnedMemo]);

  // 직전 기록 탐색 (새 날짜 기본 고정값 및 안내 표시용)
  const previousHints = useMemo(
    () => getLatestPreviousBodyValues(bodyLogs, dateKey),
    [bodyLogs, dateKey]
  );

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
      lastOwnSavedRef.current = { dateKey, payload };
      existingLogRef.current = payload;
      onSaveBodyLog?.(dateKey, payload);
    },
    [buildPayloadFromForm, dateKey, onSaveBodyLog]
  );

  const saveCurrentDraft = useCallback(() => {
    if (hasUserEditedRef.current || isBodyLogRecorded(existingLogRef.current)) {
      const payload = buildPayloadFromForm(dateKey, formRef.current, existingLogRef.current);
      lastOwnSavedRef.current = { dateKey, payload };
      existingLogRef.current = payload;
      onSaveBodyLog?.(dateKey, payload);
    }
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

    const next = { ...formRef.current, [field]: cleaned };
    formRef.current = next;
    hasUserEditedRef.current = true;
    setForm(next);
    persistForm(next);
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

  const numericInputMap = useMemo(
    () => ({
      weight: {
        key: 'weight',
        label: '체중',
        unit: 'kg',
        inputMode: 'decimal',
        placeholder: previousHints.weight || '0.0',
      },
      waist: {
        key: 'waist',
        label: '허리둘레',
        unit: 'cm',
        inputMode: 'decimal',
        placeholder: previousHints.waist || '0.0',
      },
      hrv: {
        key: 'hrv',
        label: 'HRV',
        unit: 'ms',
        inputMode: 'numeric',
        placeholder: previousHints.hrv || '0',
      },
      activeKcal: {
        key: 'activeKcal',
        label: '활동 칼로리',
        unit: 'kcal',
        inputMode: 'numeric',
        placeholder: previousHints.activeKcal || '0',
      },
      intakeKcal: {
        key: 'intakeKcal',
        label: '섭취 칼로리',
        unit: 'kcal',
        inputMode: 'numeric',
        placeholder: previousHints.intakeKcal || '0',
      },
      proteinG: {
        key: 'proteinG',
        label: '단백질',
        unit: 'g',
        inputMode: 'numeric',
        placeholder: previousHints.proteinG || '0',
      },
    }),
    [previousHints]
  );

  const displayedOrder = fieldDragState ? fieldDragState.list : savedFieldOrder;
  const numericInputs = displayedOrder.map((key) => numericInputMap[key]).filter(Boolean);

  const startFieldDrag = (e, activeKey) => {
    if (!isOrderEditOpen) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();

    if (removeFieldDragListenersRef.current) {
      removeFieldDragListenersRef.current();
      removeFieldDragListenersRef.current = null;
    }

    const initialList = [...savedFieldOrder];
    fieldDragRef.current = {
      pointerId: e.pointerId,
      activeKey,
      list: initialList,
    };
    setFieldDragState({ activeKey, list: initialList });

    const handleMove = (ev) => {
      const state = fieldDragRef.current;
      if (!state || ev.pointerId !== state.pointerId) return;
      ev.preventDefault();

      const { clientX, clientY } = ev;
      let targetKey = null;

      for (const k of state.list) {
        const el = fieldItemRefs.current[k];
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (
          clientX >= rect.left &&
          clientX <= rect.right &&
          clientY >= rect.top &&
          clientY <= rect.bottom
        ) {
          targetKey = k;
          break;
        }
      }

      if (!targetKey || targetKey === state.activeKey) return;

      const fromIdx = state.list.indexOf(state.activeKey);
      const toIdx = state.list.indexOf(targetKey);
      if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return;

      const nextList = [...state.list];
      nextList.splice(fromIdx, 1);
      nextList.splice(toIdx, 0, state.activeKey);
      state.list = nextList;
      setFieldDragState({ activeKey: state.activeKey, list: nextList });
    };

    const handleEnd = (ev) => {
      const state = fieldDragRef.current;
      if (!state || (ev && ev.pointerId !== state.pointerId)) return;

      const finalList = [...state.list];
      fieldDragRef.current = null;
      detach();
      setFieldDragState(null);
      onUpdateBodySettings?.({
        ...bodySettingsRef.current,
        fieldOrder: finalList,
      });
    };

    const detach = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleEnd);
      window.removeEventListener('pointercancel', handleEnd);
      if (removeFieldDragListenersRef.current === detach) {
        removeFieldDragListenersRef.current = null;
      }
    };

    removeFieldDragListenersRef.current = detach;
    window.addEventListener('pointermove', handleMove, { passive: false });
    window.addEventListener('pointerup', handleEnd);
    window.addEventListener('pointercancel', handleEnd);
  };

  // 신체 탭(!onBack)에서 좌우 스와이프로 날짜 이동 (우→좌: 다음 날, 좌→우: 이전 날)
  const canSwipeDates = !onBack;
  const [dateSwipeX, setDateSwipeX] = useState(0);
  const [isDateSwiping, setIsDateSwiping] = useState(false);
  const dateSwipeStateRef = useRef(null);
  const removeDateSwipeListenersRef = useRef(null);
  const suppressDateSwipeClickRef = useRef(false);
  const dateKeyRef = useRef(dateKey);
  const handleSelectDateRef = useRef(handleSelectDate);
  const isOrderEditOpenRef = useRef(isOrderEditOpen);
  const showDatePickerRef = useRef(showDatePicker);

  dateKeyRef.current = dateKey;
  handleSelectDateRef.current = handleSelectDate;
  isOrderEditOpenRef.current = isOrderEditOpen;
  showDatePickerRef.current = showDatePicker;

  useEffect(() => {
    setDateSwipeX(0);
    setIsDateSwiping(false);
  }, [dateKey]);

  useEffect(() => {
    return () => {
      if (removeDateSwipeListenersRef.current) {
        removeDateSwipeListenersRef.current();
        removeDateSwipeListenersRef.current = null;
      }
    };
  }, []);

  const handleDateSwipePointerDown = (e) => {
    if (!canSwipeDates) return;
    if (isOrderEditOpenRef.current || showDatePickerRef.current) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    const target = e.target;
    if (target instanceof HTMLElement) {
      if (target.closest('textarea, select, .fixed.inset-0.z-50')) return;
      if (target instanceof HTMLInputElement && document.activeElement === target) return;
    }

    if (removeDateSwipeListenersRef.current) {
      removeDateSwipeListenersRef.current();
      removeDateSwipeListenersRef.current = null;
    }

    dateSwipeStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: Date.now(),
      locked: null,
      lastDx: 0,
    };

    const handleMove = (ev) => {
      const state = dateSwipeStateRef.current;
      if (!state || ev.pointerId !== state.pointerId) return;

      const dx = ev.clientX - state.startX;
      const dy = ev.clientY - state.startY;

      if (state.locked === null) {
        if (Math.hypot(dx, dy) < 10) return;
        if (Math.abs(dy) >= Math.abs(dx)) {
          dateSwipeStateRef.current = null;
          detach();
          return;
        }
        state.locked = 'swipe';
        suppressDateSwipeClickRef.current = true;
        if (
          typeof document !== 'undefined' &&
          document.activeElement &&
          typeof document.activeElement.blur === 'function'
        ) {
          document.activeElement.blur();
        }
        setIsDateSwiping(true);
      }

      if (state.locked === 'swipe') {
        state.lastDx = dx;
        setDateSwipeX(Math.max(-96, Math.min(96, dx * 0.45)));
      }
    };

    const handleEnd = (ev) => {
      const state = dateSwipeStateRef.current;
      if (!state || (ev && ev.pointerId !== state.pointerId)) return;

      dateSwipeStateRef.current = null;
      detach();

      if (state.locked === 'swipe') {
        const dx = state.lastDx;
        const elapsed = Math.max(1, Date.now() - state.startTime);
        const velocity = dx / elapsed;

        if (dx <= -52 || (dx <= -28 && velocity <= -0.35)) {
          handleSelectDateRef.current?.(shiftDateKey(dateKeyRef.current, 1));
        } else if (dx >= 52 || (dx >= 28 && velocity >= 0.35)) {
          handleSelectDateRef.current?.(shiftDateKey(dateKeyRef.current, -1));
        }

        setIsDateSwiping(false);
        setDateSwipeX(0);
        setTimeout(() => {
          suppressDateSwipeClickRef.current = false;
        }, 0);
      }
    };

    const detach = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleEnd);
      window.removeEventListener('pointercancel', handleEnd);
      if (removeDateSwipeListenersRef.current === detach) {
        removeDateSwipeListenersRef.current = null;
      }
    };

    removeDateSwipeListenersRef.current = detach;
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleEnd);
    window.addEventListener('pointercancel', handleEnd);
  };

  const handleDateSwipeClickCapture = (e) => {
    if (suppressDateSwipeClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
      suppressDateSwipeClickRef.current = false;
    }
  };

  return (
    <div
      onPointerDown={canSwipeDates ? handleDateSwipePointerDown : undefined}
      onClickCapture={canSwipeDates ? handleDateSwipeClickCapture : undefined}
      style={canSwipeDates ? { touchAction: 'pan-y' } : undefined}
      className="min-h-screen flex flex-col pb-28"
    >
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

      <main className="px-4 pt-4 flex-1 overflow-x-clip">
        <div
          className="space-y-3.5"
          style={
            canSwipeDates
              ? {
                  transform: `translate3d(${dateSwipeX}px, 0, 0)`,
                  opacity: 1 - Math.min(0.32, Math.abs(dateSwipeX) / 140),
                  transition: isDateSwiping
                    ? 'none'
                    : 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease-out',
                }
              : undefined
          }
        >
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
        <section className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
          <div className="px-3.5 py-2.5 border-b border-stone-100 flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-stone-900">신체 · 식단 기록</span>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[11px] text-stone-400 tabular-nums">
                {isOrderEditOpen
                  ? '드래그로 순서 변경'
                  : hasSavedLogForDate
                  ? '자동 저장'
                  : previousHints.latestDate
                  ? `${formatShortDate(previousHints.latestDate)} 기준 · 수정 시 저장`
                  : '자동 저장'}
              </span>
              <button
                type="button"
                onClick={() => {
                  if (
                    typeof document !== 'undefined' &&
                    document.activeElement &&
                    typeof document.activeElement.blur === 'function'
                  ) {
                    document.activeElement.blur();
                  }
                  setIsOrderEditOpen((prev) => !prev);
                }}
                aria-label={`항목 순서 편집 ${isOrderEditOpen ? '완료' : '열기'}`}
                aria-expanded={isOrderEditOpen}
                className={`p-1 rounded-lg transition-colors shrink-0 ${
                  isOrderEditOpen
                    ? 'bg-stone-900 text-white'
                    : 'text-stone-400 active:bg-stone-200/60 active:text-stone-900'
                }`}
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div
            data-no-swipe-back={isOrderEditOpen ? 'true' : undefined}
            className="p-3.5 grid grid-cols-2 gap-2.5"
          >
            {numericInputs.map((item) => {
              const isBeingDragged = fieldDragState?.activeKey === item.key;
              return (
                <div
                  key={item.key}
                  ref={(el) => {
                    fieldItemRefs.current[item.key] = el;
                  }}
                  onPointerDown={(e) => {
                    if (isOrderEditOpen) startFieldDrag(e, item.key);
                  }}
                  onContextMenu={(e) => {
                    if (isOrderEditOpen) e.preventDefault();
                  }}
                  style={isOrderEditOpen ? { touchAction: 'none' } : undefined}
                  className={`space-y-1 rounded-xl transition-all ${
                    isOrderEditOpen
                      ? isBeingDragged
                        ? 'relative z-20 scale-[1.03] ring-2 ring-stone-300 shadow-md bg-white p-1.5 -m-1.5 select-none cursor-grabbing'
                        : 'select-none cursor-grab'
                      : ''
                  }`}
                >
                  <div className="flex items-center px-0.5">
                    <div
                      className={`shrink-0 overflow-hidden transition-[width,margin,opacity,transform] duration-200 ease-out flex items-center ${
                        isOrderEditOpen
                          ? 'w-4 mr-1 opacity-100 translate-x-0'
                          : 'w-0 mr-0 opacity-0 -translate-x-1.5 pointer-events-none'
                      }`}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        aria-hidden="true"
                        className={`w-3.5 h-3.5 text-stone-400 transition-opacity ${
                          isBeingDragged ? 'opacity-100 text-stone-900' : 'opacity-65'
                        }`}
                      >
                        <line x1="5" y1="5" x2="19" y2="5" />
                        <line x1="5" y1="12" x2="19" y2="12" />
                        <line x1="5" y1="19" x2="19" y2="19" />
                      </svg>
                    </div>
                    <label
                      htmlFor={`body-input-${item.key}`}
                      className={`block text-[11px] font-bold text-stone-600 truncate ${
                        isOrderEditOpen ? 'pointer-events-none' : ''
                      }`}
                    >
                      {item.label}
                    </label>
                  </div>
                  <div
                    className={`flex items-center gap-1.5 bg-[#FAF9F6] border rounded-xl px-3 py-2 transition-colors ${
                      isOrderEditOpen
                        ? isBeingDragged
                          ? 'border-stone-900'
                          : 'border-stone-300 border-dashed'
                        : 'border-stone-200 focus-within:border-stone-900'
                    }`}
                  >
                    <input
                      id={`body-input-${item.key}`}
                      type="text"
                      inputMode={item.inputMode}
                      autoComplete="off"
                      readOnly={isOrderEditOpen}
                      tabIndex={isOrderEditOpen ? -1 : 0}
                      value={form[item.key]}
                      onChange={(e) => handleFieldChange(item.key, e.target.value, item.inputMode)}
                      placeholder={item.placeholder}
                      className={`w-full min-w-0 bg-transparent text-right text-base font-bold text-stone-900 placeholder:text-stone-300 tabular-nums focus:outline-none ${
                        isOrderEditOpen ? 'pointer-events-none select-none' : ''
                      }`}
                    />
                    <span className="text-[11px] font-semibold text-stone-400 shrink-0">
                      {item.unit}
                    </span>
                  </div>
                </div>
              );
            })}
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
        </div>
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
