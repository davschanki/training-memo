import React, { useState, useEffect, useMemo, useRef } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  ANALYSIS_PERIOD_OPTIONS,
  WEEKDAY_LABELS,
  INITIAL_BODY_BAR_COLOR,
  DEFAULT_BODY_SETTINGS,
} from '../constants/tokens';
import {
  shiftDateKey,
  parseDateKey,
  formatShortDate,
  formatNumber,
  isBodyLogRecorded,
  computeBodyMetrics,
} from '../utils/workoutUtils';
import { HorizontalSwipeRow, AnalysisModeToggle } from '../components/CommonComponents';
import {
  MiniBarChart,
  MiniLineChart,
  MiniSignedBarChart,
} from '../components/Charts';

// ============================================================================
// 신체 분석 대시보드 (BodyAnalysisView)
// ============================================================================

const BODY_CHART_TABS = [
  { key: 'ALL', label: '전체' },
  { key: 'deficit', label: '칼로리 적자' },
  { key: 'weight', label: '체중' },
  { key: 'waist', label: '허리둘레' },
  { key: 'protein', label: '단백질' },
  { key: 'hrv', label: 'HRV' },
];

function toFiniteOrNull(val) {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

function formatDotDate(dateKey) {
  if (!dateKey) return '-';
  const [y, m, d] = dateKey.split('-');
  return `${y}.${Number(m)}.${Number(d)}`;
}

export default function BodyAnalysisView({
  todayKey,
  weekStartDay = 1,
  period = 'week',
  onChangePeriod,
  bodyLogs = {},
  bodySettings = DEFAULT_BODY_SETTINGS,
  isDark = false,
  onSwitchToTraining,
}) {
  const [selectedMetric, setSelectedMetric] = useState('ALL');
  const [deficitRange, setDeficitRange] = useState(null); // null | { startDate, endDate }
  const [showDeficitRangeModal, setShowDeficitRangeModal] = useState(false);
  const [draftStartDate, setDraftStartDate] = useState(null);
  const [draftEndDate, setDraftEndDate] = useState(null);
  const [pickingEndpoint, setPickingEndpoint] = useState('start'); // 'start' | 'end'
  const [rangePickerMonth, setRangePickerMonth] = useState(() => {
    const d = parseDateKey(todayKey);
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const barColor = bodySettings?.barColor || INITIAL_BODY_BAR_COLOR;
  const baseBmr = bodySettings?.baseBmr ?? null;

  const cutoffDateKey = useMemo(() => {
    if (period === 'week') return shiftDateKey(todayKey, -6);
    if (period === 'month') return shiftDateKey(todayKey, -29);
    return null;
  }, [period, todayKey]);

  const periodLabel =
    period === 'week' ? '최근 일주일' : period === 'month' ? '최근 한달' : '전체 기간';

  const analysisData = useMemo(() => {
    const allSortedAsc = Object.entries(bodyLogs)
      .filter(([, log]) => isBodyLogRecorded(log))
      .map(([dateKey, log]) => {
        const metrics = computeBodyMetrics(log, baseBmr);
        return {
          date: dateKey,
          weight: toFiniteOrNull(log.weight),
          waist: toFiniteOrNull(log.waist),
          hrv: toFiniteOrNull(log.hrv),
          proteinG: toFiniteOrNull(log.proteinG),
          metrics,
        };
      })
      .sort((a, b) => a.date.localeCompare(b.date));

    const allDeficitSeries = allSortedAsc
      .filter((d) => d.metrics.deficit !== null)
      .map((d) => ({ date: d.date, value: d.metrics.deficit, decimals: 0 }));
    const deficitDateSet = new Set(allDeficitSeries.map((d) => d.date));

    const rawPeriodAsc = cutoffDateKey
      ? allSortedAsc.filter((item) => item.date >= cutoffDateKey)
      : allSortedAsc;
    const periodSortedAsc = period === 'week' ? rawPeriodAsc.slice(-7) : rawPeriodAsc;

    // 시리즈 생성 (값이 기록된 날짜 기준)
    const weightSeries = periodSortedAsc
      .filter((d) => d.weight !== null)
      .map((d) => ({ date: d.date, value: d.weight, decimals: 1 }));
    const waistSeries = periodSortedAsc
      .filter((d) => d.waist !== null)
      .map((d) => ({ date: d.date, value: d.waist, decimals: 1 }));
    const deficitSeries = periodSortedAsc
      .filter((d) => d.metrics.deficit !== null)
      .map((d) => ({ date: d.date, value: d.metrics.deficit, decimals: 0 }));
    const proteinSeries = periodSortedAsc
      .filter((d) => d.proteinG !== null)
      .map((d) => ({ date: d.date, value: d.proteinG, decimals: 0 }));
    const hrvSeries = periodSortedAsc
      .filter((d) => d.hrv !== null)
      .map((d) => ({ date: d.date, value: d.hrv, decimals: 0 }));

    // 요약 지표 계산
    let weightDelta = null;
    let weightFirst = null;
    let weightLast = null;
    if (weightSeries.length >= 2) {
      weightFirst = weightSeries[0].value;
      weightLast = weightSeries[weightSeries.length - 1].value;
      weightDelta = Number((weightLast - weightFirst).toFixed(1));
    } else if (weightSeries.length === 1) {
      weightFirst = weightSeries[0].value;
      weightLast = weightSeries[0].value;
    }

    const avgDeficit =
      deficitSeries.length > 0
        ? Math.round(deficitSeries.reduce((s, d) => s + d.value, 0) / deficitSeries.length)
        : null;
    const avgProtein =
      proteinSeries.length > 0
        ? Math.round(proteinSeries.reduce((s, d) => s + d.value, 0) / proteinSeries.length)
        : null;
    const avgHrv =
      hrvSeries.length > 0
        ? Math.round(hrvSeries.reduce((s, d) => s + d.value, 0) / hrvSeries.length)
        : null;

    return {
      periodDays: periodSortedAsc.length,
      allDeficitSeries,
      deficitDateSet,
      weightSeries,
      waistSeries,
      deficitSeries,
      proteinSeries,
      hrvSeries,
      weightDelta,
      weightFirst,
      weightLast,
      weightCount: weightSeries.length,
      avgDeficit,
      deficitCount: deficitSeries.length,
      avgProtein,
      proteinCount: proteinSeries.length,
      avgHrv,
      hrvCount: hrvSeries.length,
    };
  }, [bodyLogs, baseBmr, cutoffDateKey, period]);

  const deficitChartData = useMemo(() => {
    const series = deficitRange
      ? analysisData.allDeficitSeries.filter(
          (d) => d.date >= deficitRange.startDate && d.date <= deficitRange.endDate
        )
      : analysisData.deficitSeries;

    const totalDeficit =
      series.length > 0 ? series.reduce((sum, item) => sum + item.value, 0) : null;
    const avgDeficit =
      totalDeficit !== null ? Math.round(totalDeficit / series.length) : null;

    const label = deficitRange
      ? deficitRange.startDate === deficitRange.endDate
        ? formatShortDate(deficitRange.startDate)
        : `${formatShortDate(deficitRange.startDate)}~${formatShortDate(deficitRange.endDate)}`
      : periodLabel;

    return {
      series,
      count: series.length,
      totalDeficit,
      avgDeficit,
      label,
      isCustom: Boolean(deficitRange),
    };
  }, [analysisData.allDeficitSeries, analysisData.deficitSeries, deficitRange, periodLabel]);

  const openDeficitRangeModal = () => {
    const initialStart =
      deficitRange?.startDate ||
      (period === 'week'
        ? shiftDateKey(todayKey, -6)
        : period === 'month'
        ? shiftDateKey(todayKey, -29)
        : analysisData.allDeficitSeries[0]?.date || shiftDateKey(todayKey, -6));
    const initialEnd = deficitRange?.endDate || todayKey;
    const anchorDate = parseDateKey(initialEnd);
    setDraftStartDate(initialStart);
    setDraftEndDate(initialEnd);
    setPickingEndpoint('start');
    setRangePickerMonth(new Date(anchorDate.getFullYear(), anchorDate.getMonth(), 1));
    setShowDeficitRangeModal(true);
  };

  const handleSelectRangeDate = (clickedKey) => {
    if (pickingEndpoint === 'start' || !draftStartDate) {
      setDraftStartDate(clickedKey);
      setDraftEndDate(null);
      setPickingEndpoint('end');
      return;
    }
    if (clickedKey < draftStartDate) {
      setDraftEndDate(draftStartDate);
      setDraftStartDate(clickedKey);
    } else {
      setDraftEndDate(clickedKey);
    }
    setPickingEndpoint('start');
  };

  const applyRangePreset = (startDate, endDate) => {
    setDraftStartDate(startDate);
    setDraftEndDate(endDate);
    setPickingEndpoint('start');
    const anchor = parseDateKey(endDate);
    setRangePickerMonth(new Date(anchor.getFullYear(), anchor.getMonth(), 1));
  };

  const handleConfirmDeficitRange = () => {
    if (!draftStartDate) {
      setShowDeficitRangeModal(false);
      return;
    }
    const finalEnd = draftEndDate || draftStartDate;
    const startDate = draftStartDate <= finalEnd ? draftStartDate : finalEnd;
    const endDate = draftStartDate <= finalEnd ? finalEnd : draftStartDate;
    setDeficitRange({ startDate, endDate });
    setShowDeficitRangeModal(false);
  };

  const pickerYear = rangePickerMonth.getFullYear();
  const pickerMonthIdx = rangePickerMonth.getMonth();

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

  const showChart = (key) => selectedMetric === 'ALL' || selectedMetric === key;

  // 좌우 스와이프로 신체 → 운동 분석 전환
  const [swipeX, setSwipeX] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);
  const swipeStateRef = useRef(null);
  const suppressSwipeClickRef = useRef(false);
  const removeSwipeListenersRef = useRef(null);
  const onSwitchRef = useRef(onSwitchToTraining);
  onSwitchRef.current = onSwitchToTraining;

  useEffect(() => {
    return () => {
      if (removeSwipeListenersRef.current) {
        removeSwipeListenersRef.current();
        removeSwipeListenersRef.current = null;
      }
    };
  }, []);

  const handlePagePointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const target = e.target;
    if (
      target instanceof HTMLElement &&
      target.closest('[data-horizontal-scroll], .fixed.inset-0.z-50')
    ) {
      return;
    }

    if (removeSwipeListenersRef.current) {
      removeSwipeListenersRef.current();
      removeSwipeListenersRef.current = null;
    }

    swipeStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: Date.now(),
      locked: null,
      dx: 0,
    };

    const handleMove = (ev) => {
      const state = swipeStateRef.current;
      if (!state || ev.pointerId !== state.pointerId) return;

      const dx = ev.clientX - state.startX;
      const dy = ev.clientY - state.startY;

      if (state.locked === null) {
        if (Math.hypot(dx, dy) < 12) return;
        if (Math.abs(dy) >= Math.abs(dx)) {
          swipeStateRef.current = null;
          detach();
          return;
        }
        state.locked = 'swipe';
        suppressSwipeClickRef.current = true;
        setIsSwiping(true);
      }

      if (state.locked === 'swipe') {
        state.dx = dx;
        const factor = dx > 0 ? 0.16 : 0.42;
        setSwipeX(Math.max(-68, Math.min(68, dx * factor)));
      }
    };

    const handleEnd = (ev) => {
      const state = swipeStateRef.current;
      if (!state || (ev && ev.pointerId !== state.pointerId)) return;

      swipeStateRef.current = null;
      detach();

      if (state.locked === 'swipe') {
        const elapsed = Math.max(1, Date.now() - state.startTime);
        const velocity = state.dx / elapsed;
        if (state.dx <= -48 || (state.dx <= -26 && velocity <= -0.3)) {
          onSwitchRef.current?.();
        }
        setIsSwiping(false);
        setSwipeX(0);
        setTimeout(() => {
          suppressSwipeClickRef.current = false;
        }, 0);
      }
    };

    const detach = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleEnd);
      window.removeEventListener('pointercancel', handleEnd);
      if (removeSwipeListenersRef.current === detach) {
        removeSwipeListenersRef.current = null;
      }
    };

    removeSwipeListenersRef.current = detach;
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleEnd);
    window.addEventListener('pointercancel', handleEnd);
  };

  const handlePageClickCapture = (e) => {
    if (suppressSwipeClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
      suppressSwipeClickRef.current = false;
    }
  };

  return (
    <div
      onPointerDown={handlePagePointerDown}
      onClickCapture={handlePageClickCapture}
      style={{ touchAction: 'pan-y' }}
      className="min-h-screen flex flex-col pb-28 overflow-x-hidden"
    >
      <header className="px-4 pt-5 pb-3 flex items-end justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-stone-400 tracking-wide">BODY ANALYSIS</p>
          <h1 className="text-xl font-bold text-stone-900 tracking-tight">신체 분석</h1>
        </div>

        <AnalysisModeToggle
          mode="body"
          onChange={(next) => {
            if (next === 'training') onSwitchToTraining?.();
          }}
        />
      </header>

      <div
        style={{
          transform: `translate3d(${swipeX}px, 0, 0)`,
          opacity: 1 - Math.min(0.32, Math.abs(swipeX) / 140),
          transition: isSwiping
            ? 'none'
            : 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease-out',
        }}
        className="mx-3 bg-white border border-stone-200 rounded-2xl shadow-sm overflow-hidden"
      >
        {/* 지표 필터 탭 */}
        <div className="px-3 py-2.5 border-b border-stone-100 bg-[#FAF9F6]/60">
          <HorizontalSwipeRow innerClassName="gap-1.5">
            {BODY_CHART_TABS.map((tab) => {
              const isSelected = selectedMetric === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setSelectedMetric(tab.key)}
                  className={`inline-flex items-center px-3 py-1.5 rounded-lg text-xs shrink-0 border transition-colors bg-white ${
                    isSelected
                      ? 'font-bold text-stone-900'
                      : 'border-stone-200 text-stone-500 font-medium'
                  }`}
                  style={isSelected ? { borderColor: barColor } : undefined}
                >
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </HorizontalSwipeRow>
        </div>

        {/* 타이틀 + 기간 선택기 */}
        <div className="px-4 pt-4 pb-2 flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0 pt-0.5 flex-wrap">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: barColor }}
            />
            <h2 className="text-base font-bold text-stone-900 leading-snug">신체 요약</h2>
            <span className="text-xs font-medium text-stone-400 tabular-nums">
              {analysisData.periodDays}일 기록
            </span>
          </div>

          <div className="inline-flex items-center p-0.5 rounded-lg bg-[#F0EFEA] border border-stone-200/80 shrink-0">
            {ANALYSIS_PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => onChangePeriod(opt.key)}
                className={`px-2 py-1 rounded-md text-[11px] transition-colors ${
                  period === opt.key
                    ? 'bg-white text-stone-900 font-bold shadow-sm'
                    : 'text-stone-500 font-medium'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* 기간 평균/변화량 요약 카드 */}
        <div className="px-4 py-2 grid grid-cols-2 gap-2 tabular-nums">
          <div className="p-3 rounded-xl bg-[#FAF9F6] border border-stone-200/70">
            <p className="text-[10px] font-medium text-stone-400">체중 변화</p>
            <p
              className={`text-sm font-bold mt-0.5 ${
                analysisData.weightDelta === null
                  ? 'text-stone-900'
                  : analysisData.weightDelta < 0
                  ? 'text-emerald-600'
                  : analysisData.weightDelta > 0
                  ? 'text-rose-600'
                  : 'text-stone-900'
              }`}
            >
              {analysisData.weightDelta !== null
                ? `${analysisData.weightDelta > 0 ? '+' : ''}${formatNumber(analysisData.weightDelta, 1)}kg`
                : analysisData.weightLast !== null
                ? `${formatNumber(analysisData.weightLast, analysisData.weightLast % 1 ? 1 : 0)}kg`
                : '-'}
            </p>
            <p className="text-[10px] text-stone-400 mt-0.5 truncate">
              {analysisData.weightDelta !== null
                ? `${formatNumber(analysisData.weightFirst, analysisData.weightFirst % 1 ? 1 : 0)} → ${formatNumber(analysisData.weightLast, analysisData.weightLast % 1 ? 1 : 0)}kg`
                : analysisData.weightCount === 1
                ? '1일 기록'
                : '기록 없음'}
            </p>
          </div>

          <div className="p-3 rounded-xl bg-[#FAF9F6] border border-stone-200/70">
            <p className="text-[10px] font-medium text-stone-400">평균 칼로리 적자</p>
            <p
              className={`text-sm font-bold mt-0.5 ${
                analysisData.avgDeficit === null
                  ? 'text-stone-900'
                  : analysisData.avgDeficit > 0
                  ? 'text-emerald-600'
                  : analysisData.avgDeficit < 0
                  ? 'text-rose-600'
                  : 'text-stone-900'
              }`}
            >
              {analysisData.avgDeficit !== null
                ? `${formatNumber(Math.abs(analysisData.avgDeficit))}kcal ${
                    analysisData.avgDeficit > 0
                      ? '적자'
                      : analysisData.avgDeficit < 0
                      ? '초과'
                      : '균형'
                  }`
                : '-'}
            </p>
            <p className="text-[10px] text-stone-400 mt-0.5">
              {analysisData.deficitCount > 0 ? `${analysisData.deficitCount}일 평균` : '계산 데이터 없음'}
            </p>
          </div>

          <div className="p-3 rounded-xl bg-[#FAF9F6] border border-stone-200/70">
            <p className="text-[10px] font-medium text-stone-400">평균 단백질</p>
            <p className="text-sm font-bold text-stone-900 mt-0.5">
              {analysisData.avgProtein !== null ? `${formatNumber(analysisData.avgProtein)}g` : '-'}
            </p>
            <p className="text-[10px] text-stone-400 mt-0.5">
              {analysisData.proteinCount > 0 ? `${analysisData.proteinCount}일 평균` : '기록 없음'}
            </p>
          </div>

          <div className="p-3 rounded-xl bg-[#FAF9F6] border border-stone-200/70">
            <p className="text-[10px] font-medium text-stone-400">평균 HRV</p>
            <p className="text-sm font-bold text-stone-900 mt-0.5">
              {analysisData.avgHrv !== null ? `${formatNumber(analysisData.avgHrv)}ms` : '-'}
            </p>
            <p className="text-[10px] text-stone-400 mt-0.5">
              {analysisData.hrvCount > 0 ? `${analysisData.hrvCount}일 평균` : '기록 없음'}
            </p>
          </div>
        </div>

        {/* 반응형 SVG 차트 목록 */}
        <div className="px-4 pt-3 pb-4 space-y-4">
          {showChart('deficit') && (
            <div className="p-3.5 rounded-2xl border border-stone-200/80 bg-white">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <h3 className="text-xs font-bold text-stone-800">칼로리 적자 (kcal)</h3>
                <button
                  type="button"
                  onClick={openDeficitRangeModal}
                  aria-label="칼로리 적자 기간 선택"
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-semibold tabular-nums transition-colors active:bg-stone-100 shrink-0 ${
                    deficitChartData.isCustom
                      ? 'bg-white text-stone-900'
                      : 'bg-[#FAF9F6] border-stone-200 text-stone-600'
                  }`}
                  style={deficitChartData.isCustom ? { borderColor: barColor } : undefined}
                >
                  <CalendarDays className="w-3 h-3 text-stone-400 shrink-0" />
                  <span>{deficitChartData.label}</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 tabular-nums mb-3">
                <div className="px-3 py-2 rounded-xl bg-[#FAF9F6] border border-stone-200/70">
                  <p className="text-[10px] font-medium text-stone-400">평균 칼로리 적자</p>
                  <p
                    className={`text-xs font-bold mt-0.5 truncate ${
                      deficitChartData.avgDeficit === null
                        ? 'text-stone-400'
                        : deficitChartData.avgDeficit > 0
                        ? 'text-emerald-600'
                        : deficitChartData.avgDeficit < 0
                        ? 'text-rose-600'
                        : 'text-stone-900'
                    }`}
                  >
                    {deficitChartData.avgDeficit !== null
                      ? `${formatNumber(Math.abs(deficitChartData.avgDeficit))}kcal ${
                          deficitChartData.avgDeficit > 0
                            ? '적자'
                            : deficitChartData.avgDeficit < 0
                            ? '초과'
                            : '균형'
                        }`
                      : '-'}
                  </p>
                  <p className="text-[10px] text-stone-400 mt-0.5">
                    {deficitChartData.count > 0 ? `${deficitChartData.count}일 평균` : '데이터 없음'}
                  </p>
                </div>

                <div className="px-3 py-2 rounded-xl bg-[#FAF9F6] border border-stone-200/70">
                  <p className="text-[10px] font-medium text-stone-400">총 칼로리 적자</p>
                  <p
                    className={`text-xs font-bold mt-0.5 truncate ${
                      deficitChartData.totalDeficit === null
                        ? 'text-stone-400'
                        : deficitChartData.totalDeficit > 0
                        ? 'text-emerald-600'
                        : deficitChartData.totalDeficit < 0
                        ? 'text-rose-600'
                        : 'text-stone-900'
                    }`}
                  >
                    {deficitChartData.totalDeficit !== null
                      ? `${formatNumber(Math.abs(deficitChartData.totalDeficit))}kcal ${
                          deficitChartData.totalDeficit > 0
                            ? '적자'
                            : deficitChartData.totalDeficit < 0
                            ? '초과'
                            : '균형'
                        }`
                      : '-'}
                  </p>
                  <p className="text-[10px] text-stone-400 mt-0.5">
                    {deficitChartData.count > 0 ? `${deficitChartData.count}일 합계` : '데이터 없음'}
                  </p>
                </div>
              </div>

              <MiniSignedBarChart
                data={deficitChartData.series}
                unit="kcal"
                emptyText={`${deficitChartData.label} 칼로리 적자 데이터가 없습니다.`}
                isDark={isDark}
              />
            </div>
          )}

          {showChart('weight') && (
            <div className="p-3.5 rounded-2xl border border-stone-200/80 bg-white">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-bold text-stone-800">체중 추이 (kg)</h3>
                <span className="text-[10px] font-medium text-stone-400">{periodLabel}</span>
              </div>
              <MiniLineChart
                data={analysisData.weightSeries}
                color={barColor}
                unit="kg"
                emptyText={`${periodLabel} 체중 기록이 없습니다.`}
                isDark={isDark}
              />
            </div>
          )}

          {showChart('waist') && (
            <div className="p-3.5 rounded-2xl border border-stone-200/80 bg-white">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-bold text-stone-800">허리둘레 추이 (cm)</h3>
                <span className="text-[10px] font-medium text-stone-400">{periodLabel}</span>
              </div>
              <MiniLineChart
                data={analysisData.waistSeries}
                color="#7C3AED"
                unit="cm"
                emptyText={`${periodLabel} 허리둘레 기록이 없습니다.`}
                isDark={isDark}
              />
            </div>
          )}

          {showChart('protein') && (
            <div className="p-3.5 rounded-2xl border border-stone-200/80 bg-white">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-bold text-stone-800">단백질 섭취 (g)</h3>
                <span className="text-[10px] font-medium text-stone-400">{periodLabel}</span>
              </div>
              <MiniBarChart
                data={analysisData.proteinSeries}
                color="#2563EB"
                unit="g"
                emptyText={`${periodLabel} 단백질 기록이 없습니다.`}
                isDark={isDark}
              />
            </div>
          )}

          {showChart('hrv') && (
            <div className="p-3.5 rounded-2xl border border-stone-200/80 bg-white">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-bold text-stone-800">HRV 추이 (ms)</h3>
                <span className="text-[10px] font-medium text-stone-400">{periodLabel}</span>
              </div>
              <MiniLineChart
                data={analysisData.hrvSeries}
                color="#E11D48"
                unit="ms"
                emptyText={`${periodLabel} HRV 기록이 없습니다.`}
                isDark={isDark}
              />
            </div>
          )}
        </div>
      </div>

      {/* 칼로리 적자 기간 선택 팝업 */}
      {showDeficitRangeModal && (
        <div
          data-no-swipe-back="true"
          className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setShowDeficitRangeModal(false)}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div
            className="w-full max-w-xs bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-stone-100 flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-stone-900">칼로리 적자 기간 선택</h3>
              <button
                type="button"
                onClick={() => setShowDeficitRangeModal(false)}
                aria-label="닫기"
                className="p-1 rounded-lg text-stone-400 active:bg-stone-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 space-y-3">
              {/* 빠른 기간 선택 */}
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: '최근 7일', start: shiftDateKey(todayKey, -6), end: todayKey },
                  { label: '최근 14일', start: shiftDateKey(todayKey, -13), end: todayKey },
                  { label: '최근 30일', start: shiftDateKey(todayKey, -29), end: todayKey },
                  {
                    label: '이번 달',
                    start: `${todayKey.slice(0, 7)}-01`,
                    end: todayKey,
                  },
                ].map((preset) => {
                  const isActive =
                    draftStartDate === preset.start && draftEndDate === preset.end;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => applyRangePreset(preset.start, preset.end)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                        isActive
                          ? 'bg-stone-900 border-stone-900 text-white'
                          : 'bg-[#FAF9F6] border-stone-200 text-stone-600 active:bg-stone-100'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              {/* 시작일 / 종료일 표시 */}
              <div className="grid grid-cols-2 gap-2 tabular-nums">
                <button
                  type="button"
                  onClick={() => setPickingEndpoint('start')}
                  className={`px-2.5 py-2 rounded-xl border text-left transition-colors ${
                    pickingEndpoint === 'start'
                      ? 'bg-white border-stone-900'
                      : 'bg-[#FAF9F6] border-stone-200'
                  }`}
                >
                  <p className="text-[10px] font-medium text-stone-400">시작일</p>
                  <p className="text-xs font-bold text-stone-900 mt-0.5">
                    {draftStartDate ? formatDotDate(draftStartDate) : '날짜 선택'}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setPickingEndpoint('end')}
                  className={`px-2.5 py-2 rounded-xl border text-left transition-colors ${
                    pickingEndpoint === 'end'
                      ? 'bg-white border-stone-900'
                      : 'bg-[#FAF9F6] border-stone-200'
                  }`}
                >
                  <p className="text-[10px] font-medium text-stone-400">종료일</p>
                  <p className="text-xs font-bold text-stone-900 mt-0.5">
                    {draftEndDate
                      ? formatDotDate(draftEndDate)
                      : draftStartDate
                      ? '종료일 선택'
                      : '날짜 선택'}
                  </p>
                </button>
              </div>

              {/* 월간 캘린더 */}
              <div className="rounded-xl border border-stone-200/80 overflow-hidden">
                <div className="px-2.5 py-2 border-b border-stone-100 bg-[#FAF9F6]/70 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setRangePickerMonth(new Date(pickerYear, pickerMonthIdx - 1, 1))}
                    aria-label="이전 달"
                    className="p-1 rounded-lg text-stone-500 active:bg-stone-100"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-bold text-stone-900 tabular-nums">
                    {pickerYear}년 {pickerMonthIdx + 1}월
                  </span>
                  <button
                    type="button"
                    onClick={() => setRangePickerMonth(new Date(pickerYear, pickerMonthIdx + 1, 1))}
                    aria-label="다음 달"
                    className="p-1 rounded-lg text-stone-500 active:bg-stone-100"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-2">
                  <div className="grid grid-cols-7 text-center mb-1">
                    {pickerWeekdayHeaders.map(({ label, dow }) => (
                      <div
                        key={label}
                        className={`text-[10px] font-semibold ${
                          dow === 0
                            ? 'text-rose-400'
                            : dow === 6
                            ? 'text-blue-400'
                            : 'text-stone-400'
                        }`}
                      >
                        {label}
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-0.5">
                    {pickerCells.map((cell, idx) => {
                      if (!cell) return <div key={`empty_${idx}`} className="h-9" />;
                      const isStart = cell.dateKey === draftStartDate;
                      const isEnd = cell.dateKey === draftEndDate;
                      const isEndpoint = isStart || isEnd;
                      const isInRange =
                        draftStartDate &&
                        draftEndDate &&
                        cell.dateKey > draftStartDate &&
                        cell.dateKey < draftEndDate;
                      const isTodayCell = cell.dateKey === todayKey;
                      const hasDeficit = analysisData.deficitDateSet.has(cell.dateKey);

                      return (
                        <button
                          key={cell.dateKey}
                          type="button"
                          onClick={() => handleSelectRangeDate(cell.dateKey)}
                          className={`h-9 rounded-lg flex flex-col items-center justify-center gap-0.5 text-xs tabular-nums transition-colors ${
                            isEndpoint
                              ? 'bg-stone-900 text-white font-bold'
                              : isInRange
                              ? 'bg-stone-200/70 text-stone-900 font-semibold'
                              : isTodayCell
                              ? 'border border-stone-400 text-stone-900 font-bold'
                              : cell.dayOfWeek === 0
                              ? 'text-rose-500 active:bg-stone-100'
                              : cell.dayOfWeek === 6
                              ? 'text-blue-500 active:bg-stone-100'
                              : 'text-stone-700 active:bg-stone-100'
                          }`}
                        >
                          <span className="leading-none">{cell.day}</span>
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              hasDeficit ? 'opacity-100' : 'opacity-0'
                            }`}
                            style={
                              hasDeficit
                                ? { backgroundColor: isEndpoint ? '#FFFFFF' : barColor }
                                : undefined
                            }
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 하단 액션 */}
              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setDeficitRange(null);
                    setShowDeficitRangeModal(false);
                  }}
                  className="py-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200 text-xs font-bold text-stone-700 active:bg-stone-100"
                >
                  기본 기간
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeficitRange}
                  className="py-2.5 rounded-xl bg-stone-900 text-white text-xs font-bold active:bg-stone-800"
                >
                  적용
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
