import React, { useState, useMemo } from 'react';
import { ChevronRight } from 'lucide-react';
import {
  ANALYSIS_PERIOD_OPTIONS,
  INITIAL_BODY_BAR_COLOR,
  DEFAULT_BODY_SETTINGS,
} from '../constants/tokens';
import {
  shiftDateKey,
  formatKoreanDate,
  formatNumber,
  isBodyLogRecorded,
  computeBodyMetrics,
} from '../utils/workoutUtils';
import { HorizontalSwipeRow } from '../components/CommonComponents';
import {
  MiniBarChart,
  MiniLineChart,
  MiniSignedBarChart,
  MiniDualBarChart,
} from '../components/Charts';

// ============================================================================
// 신체 분석 대시보드 (BodyAnalysisView)
// ============================================================================

const BODY_CHART_TABS = [
  { key: 'ALL', label: '전체' },
  { key: 'weight', label: '체중' },
  { key: 'waist', label: '허리둘레' },
  { key: 'deficit', label: '칼로리 적자' },
  { key: 'calories', label: '섭취·활동' },
  { key: 'protein', label: '단백질' },
  { key: 'hrv', label: 'HRV' },
];

function toFiniteOrNull(val) {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

export default function BodyAnalysisView({
  todayKey,
  period = 'week',
  onChangePeriod,
  bodyLogs = {},
  bodySettings = DEFAULT_BODY_SETTINGS,
  isDark = false,
  onSwitchToTraining,
  onOpenBodyHistoryRecord,
  onOpenBodyMonthlyMemos,
}) {
  const [selectedMetric, setSelectedMetric] = useState('ALL');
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
          intakeKcal: toFiniteOrNull(log.intakeKcal),
          proteinG: toFiniteOrNull(log.proteinG),
          activeKcal: toFiniteOrNull(log.activeKcal),
          memo: typeof log.memo === 'string' ? log.memo.trim() : '',
          metrics,
        };
      })
      .sort((a, b) => a.date.localeCompare(b.date));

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
    const calorieCompareSeries = periodSortedAsc
      .filter((d) => d.intakeKcal !== null || d.activeKcal !== null)
      .map((d) => ({
        date: d.date,
        primary: d.intakeKcal,
        secondary: d.activeKcal,
      }));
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

    const allSortedDesc = [...allSortedAsc].reverse();

    return {
      periodDays: periodSortedAsc.length,
      weightSeries,
      waistSeries,
      deficitSeries,
      calorieCompareSeries,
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
      recentHistory: allSortedDesc.slice(0, 3),
    };
  }, [bodyLogs, baseBmr, cutoffDateKey, period]);

  const showChart = (key) => selectedMetric === 'ALL' || selectedMetric === key;

  return (
    <div className="min-h-screen flex flex-col pb-28">
      <header className="px-4 pt-5 pb-3 flex items-end justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-stone-400 tracking-wide">BODY ANALYSIS</p>
          <h1 className="text-xl font-bold text-stone-900 tracking-tight">신체 분석</h1>
        </div>

        <div
          className="inline-flex items-center p-1 rounded-xl bg-[#F0EFEA] border border-stone-200/80 shrink-0"
          role="tablist"
          aria-label="분석 유형 전환"
        >
          <button
            type="button"
            role="tab"
            aria-selected={true}
            className="px-3 py-1.5 rounded-lg text-xs bg-white text-stone-900 font-bold shadow-sm transition-colors whitespace-nowrap"
          >
            신체
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={false}
            onClick={onSwitchToTraining}
            className="px-3 py-1.5 rounded-lg text-xs text-stone-500 font-medium transition-colors whitespace-nowrap"
          >
            운동
          </button>
        </div>
      </header>

      <div className="mx-3 bg-white border border-stone-200 rounded-2xl shadow-sm overflow-hidden">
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
        <div className="px-4 py-3 space-y-4">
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

          {showChart('deficit') && (
            <div className="p-3.5 rounded-2xl border border-stone-200/80 bg-white">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-bold text-stone-800">칼로리 적자 (kcal)</h3>
                <span className="text-[10px] font-medium text-stone-400">{periodLabel}</span>
              </div>
              <MiniSignedBarChart
                data={analysisData.deficitSeries}
                unit="kcal"
                emptyText={`${periodLabel} 칼로리 적자 데이터가 없습니다.`}
                isDark={isDark}
              />
            </div>
          )}

          {showChart('calories') && (
            <div className="p-3.5 rounded-2xl border border-stone-200/80 bg-white">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-bold text-stone-800">섭취 vs 활동 칼로리 (kcal)</h3>
                <span className="text-[10px] font-medium text-stone-400">{periodLabel}</span>
              </div>
              <MiniDualBarChart
                data={analysisData.calorieCompareSeries}
                primaryColor="#D97706"
                secondaryColor={barColor}
                primaryLabel="섭취"
                secondaryLabel="활동"
                unit="kcal"
                emptyText={`${periodLabel} 섭취·활동 칼로리 기록이 없습니다.`}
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

        {/* 최근 특이점 히스토리 */}
        <section className="border-t border-stone-100 px-4 py-4 space-y-3 bg-[#FAF9F6]/40">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-stone-800">최근 특이점 히스토리</h3>
            <span className="text-[11px] text-stone-400">최근 3개</span>
          </div>

          {analysisData.recentHistory.length === 0 ? (
            <p className="text-xs text-stone-400 text-center py-6">
              기록된 신체 데이터가 없습니다.
            </p>
          ) : (
            <div className="space-y-2.5">
              {analysisData.recentHistory.map((item) => {
                const pills = [];
                if (item.weight !== null) {
                  pills.push({
                    label: `${formatNumber(item.weight, item.weight % 1 ? 1 : 0)}kg`,
                    tone: 'default',
                  });
                }
                if (item.waist !== null) {
                  pills.push({
                    label: `${formatNumber(item.waist, item.waist % 1 ? 1 : 0)}cm`,
                    tone: 'default',
                  });
                }
                if (item.metrics.deficit !== null) {
                  const deficitTag =
                    item.metrics.deficit > 0
                      ? '적자'
                      : item.metrics.deficit < 0
                      ? '초과'
                      : '균형';
                  pills.push({
                    label: `${deficitTag} ${formatNumber(Math.abs(item.metrics.deficit))}kcal`,
                    tone:
                      item.metrics.deficit > 0
                        ? 'positive'
                        : item.metrics.deficit < 0
                        ? 'negative'
                        : 'default',
                  });
                }
                if (item.proteinG !== null) {
                  pills.push({
                    label: `단백질 ${formatNumber(item.proteinG)}g`,
                    tone: 'default',
                  });
                }
                if (item.hrv !== null) {
                  pills.push({
                    label: `HRV ${formatNumber(item.hrv)}ms`,
                    tone: 'default',
                  });
                }

                return (
                  <button
                    key={item.date}
                    type="button"
                    onClick={() => onOpenBodyHistoryRecord?.(item.date)}
                    className="w-full text-left bg-white rounded-xl border border-stone-200/90 p-3 space-y-2 active:bg-stone-50 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-stone-900 tabular-nums">
                        {formatKoreanDate(item.date)}
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-stone-300 shrink-0" />
                    </div>

                    {pills.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 tabular-nums">
                        {pills.map((pill, idx) => (
                          <span
                            key={`${item.date}_${idx}`}
                            className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                              pill.tone === 'positive'
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                : pill.tone === 'negative'
                                ? 'bg-rose-50 border-rose-200 text-rose-700'
                                : 'bg-[#FAF9F6] border-stone-200/80 text-stone-700'
                            }`}
                          >
                            {pill.label}
                          </span>
                        ))}
                      </div>
                    )}

                    {item.memo && (
                      <div className="px-2.5 py-1.5 rounded-lg bg-amber-50/70 border border-amber-200/60 text-xs text-stone-700 leading-relaxed whitespace-pre-line">
                        {item.memo}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={onOpenBodyMonthlyMemos}
            className="w-full py-2.5 px-3 rounded-xl bg-white border border-stone-200 text-xs font-bold text-stone-700 flex items-center justify-center gap-1.5 active:bg-stone-100"
          >
            <span>더보기</span>
            <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
          </button>
        </section>
      </div>
    </div>
  );
}
