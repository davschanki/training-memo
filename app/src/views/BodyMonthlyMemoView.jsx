import React, { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Calendar, ArrowLeft } from 'lucide-react';
import { DEFAULT_BODY_SETTINGS } from '../constants/tokens';
import {
  formatKoreanDate,
  formatNumber,
  computeBodyMetrics,
} from '../utils/workoutUtils';

// ============================================================================
// 신체 월별 메모기록 페이지 (BodyMonthlyMemoView - 연·월 이동 팝업 색인 포함)
// ============================================================================

function toFiniteOrNull(val) {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

export default function BodyMonthlyMemoView({
  bodyLogs = {},
  bodySettings = DEFAULT_BODY_SETTINGS,
  currentMonth,
  onChangeMonth,
  onBack,
  onOpenBodyMemoRecord,
}) {
  const baseBmr = bodySettings?.baseBmr ?? null;
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;

  // 연도·월 점프 캘린더 팝업 상태
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const [pickerYear, setPickerYear] = useState(year);

  const { monthItems, totalMemoCount, latestMemoMonthKey, memoCountByMonth } = useMemo(() => {
    const counts = {};
    let latestMonth = null;
    const allMemoEntries = [];

    for (const [dateKey, log] of Object.entries(bodyLogs)) {
      if (!log || typeof log.memo !== 'string' || !log.memo.trim()) continue;
      const mk = dateKey.slice(0, 7);
      counts[mk] = (counts[mk] || 0) + 1;
      if (!latestMonth || mk > latestMonth) latestMonth = mk;

      if (dateKey.startsWith(monthPrefix)) {
        const metrics = computeBodyMetrics(log, baseBmr);
        allMemoEntries.push({
          date: dateKey,
          weight: toFiniteOrNull(log.weight),
          waist: toFiniteOrNull(log.waist),
          hrv: toFiniteOrNull(log.hrv),
          intakeKcal: toFiniteOrNull(log.intakeKcal),
          proteinG: toFiniteOrNull(log.proteinG),
          activeKcal: toFiniteOrNull(log.activeKcal),
          memo: log.memo.trim(),
          metrics,
        });
      }
    }

    allMemoEntries.sort((a, b) => b.date.localeCompare(a.date));

    return {
      monthItems: allMemoEntries,
      totalMemoCount: allMemoEntries.length,
      latestMemoMonthKey: latestMonth,
      memoCountByMonth: counts,
    };
  }, [bodyLogs, baseBmr, monthPrefix]);

  const handleJumpToLatest = () => {
    if (!latestMemoMonthKey) return;
    const [y, m] = latestMemoMonthKey.split('-').map(Number);
    onChangeMonth(new Date(y, m - 1, 1));
  };

  const openMonthPicker = () => {
    setPickerYear(year);
    setShowMonthPicker(true);
  };

  return (
    <div className="min-h-screen flex flex-col pb-28">
      <header className="sticky top-0 z-20 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200/80 px-4 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="신체 분석으로 돌아가기"
            className="p-2 -ml-2 rounded-xl text-stone-600 active:bg-stone-200/60 shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-base font-bold text-stone-900 truncate">신체 월별 메모기록</h1>
        </div>
        <span className="text-xs font-semibold text-stone-500 tabular-nums shrink-0">
          메모 {totalMemoCount}건
        </span>
      </header>

      <div className="mx-3 mt-4 bg-white border border-stone-200 rounded-2xl shadow-sm overflow-hidden">
        {/* 월 이동 바 + 연·월 선택 캘린더 팝업 아이콘 */}
        <div className="px-3 py-3 border-b border-stone-100 flex items-center justify-between">
          <button
            type="button"
            onClick={() => onChangeMonth(new Date(year, month - 1, 1))}
            aria-label="이전 달"
            className="p-2 rounded-xl text-stone-500 active:bg-stone-100 active:text-stone-900"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={openMonthPicker}
            aria-label="연도 및 월 선택"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl active:bg-stone-100 transition-colors"
          >
            <span className="text-sm font-bold text-stone-900 tabular-nums">
              {year}년 {month + 1}월
            </span>
            <Calendar className="w-4 h-4 text-stone-400" />
          </button>

          <button
            type="button"
            onClick={() => onChangeMonth(new Date(year, month + 1, 1))}
            aria-label="다음 달"
            className="p-2 rounded-xl text-stone-500 active:bg-stone-100 active:text-stone-900"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-3 bg-[#FAF9F6]/40">
          {monthItems.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-xs text-stone-400">
                {year}년 {month + 1}월에 작성된 특이점 메모가 없습니다.
              </p>
              {latestMemoMonthKey && latestMemoMonthKey !== monthPrefix && (
                <button
                  type="button"
                  onClick={handleJumpToLatest}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-stone-200 text-xs font-semibold text-stone-700 active:bg-stone-100"
                >
                  최근 메모 있는 달({latestMemoMonthKey.replace('-', '년 ')}월)로 이동
                </button>
              )}
            </div>
          ) : (
            monthItems.map((item) => {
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
                  onClick={() => onOpenBodyMemoRecord?.(item.date)}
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

                  <div className="px-2.5 py-1.5 rounded-lg bg-amber-50/70 border border-amber-200/60 text-xs text-stone-700 leading-relaxed whitespace-pre-line">
                    {item.memo}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* 연도·월 이동 캘린더 팝업 (월별 메모 건수 색인 표시) */}
      {showMonthPicker && (
        <div
          className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setShowMonthPicker(false)}
        >
          <div
            className="w-full max-w-xs bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-stone-100 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setPickerYear((y) => y - 1)}
                aria-label="이전 연도"
                className="p-1.5 rounded-lg text-stone-500 active:bg-stone-100"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-sm font-bold text-stone-900 tabular-nums">{pickerYear}년</span>
              <button
                type="button"
                onClick={() => setPickerYear((y) => y + 1)}
                aria-label="다음 연도"
                className="p-1.5 rounded-lg text-stone-500 active:bg-stone-100"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 grid grid-cols-3 gap-2">
              {Array.from({ length: 12 }, (_, idx) => {
                const mNum = idx + 1;
                const mk = `${pickerYear}-${String(mNum).padStart(2, '0')}`;
                const cnt = memoCountByMonth[mk] || 0;
                const isCurrent = pickerYear === year && idx === month;
                return (
                  <button
                    key={mk}
                    type="button"
                    onClick={() => {
                      onChangeMonth(new Date(pickerYear, idx, 1));
                      setShowMonthPicker(false);
                    }}
                    className={`py-2.5 px-2 rounded-xl border flex flex-col items-center justify-center gap-0.5 tabular-nums transition-colors ${
                      isCurrent
                        ? 'bg-stone-900 text-white border-stone-900 font-bold'
                        : cnt > 0
                        ? 'bg-[#FAF9F6] border-stone-300 text-stone-900 font-bold active:bg-stone-100'
                        : 'bg-white border-stone-100 text-stone-400 font-medium active:bg-stone-50'
                    }`}
                  >
                    <span className="text-xs">{mNum}월</span>
                    <span
                      className={`text-[10px] ${
                        isCurrent
                          ? 'text-amber-300'
                          : cnt > 0
                          ? 'text-amber-700'
                          : 'text-transparent'
                      }`}
                    >
                      {cnt > 0 ? `${cnt}건` : '0'}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="px-4 pb-4">
              <button
                type="button"
                onClick={() => setShowMonthPicker(false)}
                className="w-full py-2.5 rounded-xl border border-stone-200 text-xs font-semibold text-stone-600 active:bg-stone-50"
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
