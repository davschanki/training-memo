import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  parseDateKey,
  formatKoreanDate,
  formatShortDate,
  formatNumber,
  generateId,
} from '../utils/workoutUtils';

// ============================================================================
// 분석용 경량 반응형 SVG 차트 (기존 12231437_2.tsx 로직 유지)
// ============================================================================

function clampNumber(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function shouldUseYearMonthTicks(data) {
  if (!data || data.length < 2) return false;
  const first = data[0].date;
  const last = data[data.length - 1].date;
  if (!first || !last) return false;
  if (first.slice(0, 4) === last.slice(0, 4)) return false;
  const diffMs = parseDateKey(last).getTime() - parseDateKey(first).getTime();
  return diffMs / (1000 * 60 * 60 * 24) > 90;
}

function formatChartTickDate(dateKey, useYearMonth) {
  if (!dateKey) return '';
  if (useYearMonth) {
    const [y, m] = dateKey.split('-');
    return `${y.slice(2)}.${Number(m)}`;
  }
  return formatShortDate(dateKey);
}

function getChartTickIndices(length, maxTicks = 5) {
  if (length <= 0) return [];
  if (length <= 7) return Array.from({ length }, (_, idx) => idx);
  const indices = new Set([0, length - 1]);
  const step = (length - 1) / (maxTicks - 1);
  for (let i = 1; i < maxTicks - 1; i += 1) {
    indices.add(Math.round(step * i));
  }
  return Array.from(indices).sort((a, b) => a - b);
}

export function MiniBarChart({
  data,
  color,
  unit = '',
  emptyText = '표시할 데이터가 없습니다.',
  isDark = false,
}) {
  const [activeIndex, setActiveIndex] = useState(null);
  const svgRef = useRef(null);

  useEffect(() => {
    setActiveIndex(null);
  }, [data]);

  if (!data || data.length === 0) {
    return (
      <div className="h-44 flex items-center justify-center text-xs text-stone-400">
        {emptyText}
      </div>
    );
  }

  const count = data.length;
  const isDense = count > 7;
  const maxVal = Math.max(...data.map((d) => d.value), 1);
  const midVal = maxVal / 2;
  const gridStroke = isDark ? '#2E2A27' : '#E7E5E4';
  const yTickFill = isDark ? '#78716C' : '#A8A29E';
  const selectedTextFill = isDark ? '#F5F5F4' : '#1C1917';
  const mutedTextFill = isDark ? '#A8A29E' : '#78716C';

  const svgW = 320;
  const svgH = 158;
  const padL = 8;
  const padR = 8;
  const padT = 24;
  const padB = 26;
  const chartW = svgW - padL - padR;
  const chartH = svgH - padT - padB;
  const slotW = chartW / count;

  let barW;
  if (count <= 7) {
    barW = Math.min(34, slotW * 0.52);
  } else if (count <= 16) {
    barW = Math.max(4.5, slotW * 0.62);
  } else if (count <= 45) {
    barW = Math.max(2, slotW * 0.72);
  } else {
    barW = Math.max(1.2, slotW * 0.82);
  }

  const barRx = barW >= 5 ? Math.min(5, barW / 2) : barW >= 2.5 ? 1 : 0;
  const safeActiveIndex = activeIndex !== null && activeIndex < count ? activeIndex : count - 1;
  const activeItem = data[safeActiveIndex];
  const useYearMonth = shouldUseYearMonthTicks(data);
  const tickIndices = getChartTickIndices(count, 5);
  const yDecimals = activeItem?.decimals ?? 0;

  const handleSvgTap = (e) => {
    const svgEl = svgRef.current;
    if (!svgEl) return;
    const rect = svgEl.getBoundingClientRect();
    if (!rect.width) return;
    const relX = ((e.clientX - rect.left) / rect.width) * svgW;
    const rawIdx = Math.floor((relX - padL) / slotW);
    setActiveIndex(clampNumber(rawIdx, 0, count - 1));
  };

  const selectedCenterX = padL + slotW * safeActiveIndex + slotW / 2;
  const selectedRatio = Math.max(0, activeItem.value / maxVal);
  const selectedH = activeItem.value > 0 ? Math.max(3, chartH * selectedRatio) : 0;
  const selectedY = padT + chartH - selectedH;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between px-1 text-[11px] tabular-nums">
        <span className="text-stone-500">
          선택 날짜: <strong className="text-stone-800">{formatKoreanDate(activeItem.date)}</strong>
        </span>
        <span className="font-bold" style={{ color }}>
          {formatNumber(activeItem.value, activeItem.decimals ?? 0)}
          {unit}
        </span>
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${svgW} ${svgH}`}
        onClick={handleSvgTap}
        className="w-full h-40 overflow-visible cursor-pointer select-none"
        role="img"
        aria-label="막대 그래프"
      >
        {[0, 0.5, 1].map((ratio) => {
          const y = padT + chartH * (1 - ratio);
          return (
            <line
              key={ratio}
              x1={padL}
              y1={y}
              x2={svgW - padR}
              y2={y}
              stroke={gridStroke}
              strokeWidth="1"
              strokeDasharray={ratio === 0 ? undefined : '3 3'}
            />
          );
        })}

        <text x={padL} y={padT - 4} textAnchor="start" fontSize="8.5" fill={yTickFill}>
          {formatNumber(maxVal, yDecimals)}
        </text>
        <text
          x={padL}
          y={padT + chartH * 0.5 - 3}
          textAnchor="start"
          fontSize="8.5"
          fill={yTickFill}
        >
          {formatNumber(midVal, yDecimals)}
        </text>

        {isDense && (
          <line
            x1={selectedCenterX}
            y1={padT}
            x2={selectedCenterX}
            y2={padT + chartH}
            stroke={color}
            strokeOpacity="0.35"
            strokeWidth="1"
            strokeDasharray="2 2"
          />
        )}

        {data.map((item, idx) => {
          const ratio = Math.max(0, item.value / maxVal);
          const h = item.value > 0 ? Math.max(3, chartH * ratio) : 0;
          const cx = padL + slotW * idx + slotW / 2;
          const x = cx - barW / 2;
          const y = padT + chartH - h;
          const isSelected = safeActiveIndex === idx;

          return (
            <g key={item.date}>
              <rect
                x={x}
                y={y}
                width={barW}
                height={h}
                rx={barRx}
                fill={color}
                fillOpacity={isSelected ? 1 : count > 20 ? 0.52 : 0.42}
                className="transition-all duration-150"
              />
              {!isDense && item.value > 0 && (
                <text
                  x={cx}
                  y={Math.max(12, y - 5)}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight={isSelected ? '700' : '500'}
                  fill={isSelected ? selectedTextFill : mutedTextFill}
                >
                  {formatNumber(item.value, item.decimals ?? 0)}
                </text>
              )}
            </g>
          );
        })}

        {isDense && activeItem.value > 0 && (
          <text
            x={clampNumber(selectedCenterX, padL + 18, svgW - padR - 18)}
            y={Math.max(12, selectedY - 5)}
            textAnchor="middle"
            fontSize="9.5"
            fontWeight="700"
            fill={selectedTextFill}
          >
            {formatNumber(activeItem.value, activeItem.decimals ?? 0)}
          </text>
        )}

        {tickIndices.map((idx) => {
          const item = data[idx];
          const cx = padL + slotW * idx + slotW / 2;
          const isSelected = safeActiveIndex === idx;
          let anchor = 'middle';
          let tx = cx;
          if (isDense) {
            if (idx === 0) {
              anchor = 'start';
              tx = padL;
            } else if (idx === count - 1) {
              anchor = 'end';
              tx = svgW - padR;
            }
          }
          return (
            <text
              key={`tick_${item.date}_${idx}`}
              x={tx}
              y={svgH - 8}
              textAnchor={anchor}
              fontSize="9.5"
              fontWeight={isSelected ? '700' : '500'}
              fill={isSelected ? selectedTextFill : mutedTextFill}
            >
              {formatChartTickDate(item.date, useYearMonth)}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

export function MiniLineChart({
  data,
  color,
  unit = '',
  emptyText = '표시할 데이터가 없습니다.',
  isDark = false,
}) {
  const [activeIndex, setActiveIndex] = useState(null);
  const svgRef = useRef(null);
  const gradientId = useMemo(() => generateId('line_area'), []);

  useEffect(() => {
    setActiveIndex(null);
  }, [data]);

  if (!data || data.length === 0) {
    return (
      <div className="h-44 flex items-center justify-center text-xs text-stone-400">
        {emptyText}
      </div>
    );
  }

  const count = data.length;
  const isDense = count > 7;
  const vals = data.map((d) => d.value);
  const minRaw = Math.min(...vals);
  const maxRaw = Math.max(...vals);
  const padVal = minRaw === maxRaw ? Math.max(1, maxRaw * 0.1) : (maxRaw - minRaw) * 0.2;
  const minY = Math.max(0, minRaw - padVal);
  const maxY = maxRaw + padVal;
  const spanY = Math.max(1, maxY - minY);
  const gridStroke = isDark ? '#2E2A27' : '#E7E5E4';
  const yTickFill = isDark ? '#78716C' : '#A8A29E';
  const selectedTextFill = isDark ? '#F5F5F4' : '#1C1917';
  const mutedTextFill = isDark ? '#A8A29E' : '#78716C';
  const dotBgFill = isDark ? '#1C1917' : '#FFFFFF';

  const svgW = 320;
  const svgH = 158;
  const padL = 14;
  const padR = 14;
  const padT = 24;
  const padB = 26;
  const chartW = svgW - padL - padR;
  const chartH = svgH - padT - padB;
  const slotW = chartW / count;

  const points = data.map((item, idx) => {
    const x = isDense
      ? padL + (chartW / (count - 1)) * idx
      : padL + slotW * idx + slotW / 2;
    const y = padT + chartH - ((item.value - minY) / spanY) * chartH;
    return { ...item, x, y, idx };
  });

  const polyline = points.map((p) => `${p.x},${p.y}`).join(' ');
  const baselineY = padT + chartH;
  const areaPath =
    points.length > 1
      ? `M ${points[0].x} ${baselineY} ${points.map((p) => `L ${p.x} ${p.y}`).join(' ')} L ${points[points.length - 1].x} ${baselineY} Z`
      : '';

  const safeActiveIndex =
    activeIndex !== null && activeIndex < points.length ? activeIndex : points.length - 1;
  const activeItem = points[safeActiveIndex];
  const useYearMonth = shouldUseYearMonthTicks(data);
  const tickIndices = getChartTickIndices(count, 5);
  const yDecimals = activeItem?.decimals ?? 1;

  const handleSvgTap = (e) => {
    const svgEl = svgRef.current;
    if (!svgEl) return;
    const rect = svgEl.getBoundingClientRect();
    if (!rect.width) return;
    const relX = ((e.clientX - rect.left) / rect.width) * svgW;

    let nearestIdx = 0;
    let minDist = Infinity;
    for (let i = 0; i < points.length; i += 1) {
      const dist = Math.abs(points[i].x - relX);
      if (dist < minDist) {
        minDist = dist;
        nearestIdx = i;
      }
    }
    setActiveIndex(nearestIdx);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between px-1 text-[11px] tabular-nums">
        <span className="text-stone-500">
          선택 날짜: <strong className="text-stone-800">{formatKoreanDate(activeItem.date)}</strong>
        </span>
        <span className="font-bold" style={{ color }}>
          {formatNumber(activeItem.value, activeItem.decimals ?? 1)}
          {unit}
        </span>
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${svgW} ${svgH}`}
        onClick={handleSvgTap}
        className="w-full h-40 overflow-visible cursor-pointer select-none"
        role="img"
        aria-label="추이 선 그래프"
      >
        {isDense && (
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.16" />
              <stop offset="100%" stopColor={color} stopOpacity="0.01" />
            </linearGradient>
          </defs>
        )}

        {[0, 0.5, 1].map((ratio) => {
          const y = padT + chartH * (1 - ratio);
          return (
            <line
              key={ratio}
              x1={padL}
              y1={y}
              x2={svgW - padR}
              y2={y}
              stroke={gridStroke}
              strokeWidth="1"
              strokeDasharray={ratio === 0 ? undefined : '3 3'}
            />
          );
        })}

        <text x={padL} y={padT - 4} textAnchor="start" fontSize="8.5" fill={yTickFill}>
          {formatNumber(maxRaw, yDecimals)}
        </text>
        <text x={padL} y={baselineY - 3} textAnchor="start" fontSize="8.5" fill={yTickFill}>
          {formatNumber(minRaw, yDecimals)}
        </text>

        {isDense && areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}

        {isDense && (
          <line
            x1={activeItem.x}
            y1={padT}
            x2={activeItem.x}
            y2={baselineY}
            stroke={color}
            strokeOpacity="0.35"
            strokeWidth="1"
            strokeDasharray="2 2"
          />
        )}

        {points.length > 1 && (
          <polyline
            points={polyline}
            fill="none"
            stroke={color}
            strokeWidth={count > 40 ? 1.8 : isDense ? 2.2 : 2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {points.map((p) => {
          const isSelected = safeActiveIndex === p.idx;
          const showDot = isSelected || !isDense || count <= 16;
          const dotRadius = isSelected ? (isDense ? 4.5 : 5) : isDense ? 2.2 : 3.5;

          return (
            <g key={p.date}>
              {showDot && (
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={dotRadius}
                  fill={isSelected ? color : dotBgFill}
                  stroke={color}
                  strokeWidth={isDense && !isSelected ? 1.6 : 2.2}
                />
              )}
              {!isDense && (
                <text
                  x={p.x}
                  y={Math.max(12, p.y - 10)}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight={isSelected ? '700' : '500'}
                  fill={isSelected ? selectedTextFill : mutedTextFill}
                >
                  {formatNumber(p.value, p.decimals ?? 1)}
                </text>
              )}
            </g>
          );
        })}

        {isDense && (
          <text
            x={clampNumber(activeItem.x, padL + 18, svgW - padR - 18)}
            y={Math.max(12, activeItem.y - 10)}
            textAnchor="middle"
            fontSize="9.5"
            fontWeight="700"
            fill={selectedTextFill}
          >
            {formatNumber(activeItem.value, activeItem.decimals ?? 1)}
          </text>
        )}

        {tickIndices.map((idx) => {
          const p = points[idx];
          const isSelected = safeActiveIndex === idx;
          let anchor = 'middle';
          let tx = p.x;
          if (isDense) {
            if (idx === 0) {
              anchor = 'start';
              tx = padL;
            } else if (idx === count - 1) {
              anchor = 'end';
              tx = svgW - padR;
            }
          }
          return (
            <text
              key={`tick_${p.date}_${idx}`}
              x={tx}
              y={svgH - 8}
              textAnchor={anchor}
              fontSize="9.5"
              fontWeight={isSelected ? '700' : '500'}
              fill={isSelected ? selectedTextFill : mutedTextFill}
            >
              {formatChartTickDate(p.date, useYearMonth)}
            </text>
          );
        })}
      </svg>
    </div>
  );
}
