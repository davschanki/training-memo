import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { EQUIPMENT_META, CARDIO_ZONE_META, WEEKDAY_LABELS } from '../constants/tokens';
import {
  formatDuration,
  formatDurationSeconds,
  isDurationExercise,
  isUnilateralExercise,
  getBodyPartHexColor,
  getEquipmentStyle,
  getCardioStyle,
  getOrderedWeekdays,
  normalizeWeeklyDays,
} from '../utils/workoutUtils';
import { ConfirmModal, HorizontalSwipeRow } from '../components/CommonComponents';
import RoutineItemModal from '../components/RoutineItemModal';

export default function RoutineView({
  weeklyRoutines,
  savedRoutines,
  weekStartDay = 1,
  bodyParts,
  bodyPartColors,
  equipmentColors,
  cardioColor,
  exercises,
  cardioExercises,
  isDark = false,
  onAddDayItem,
  onUpdateDayItem,
  onDeleteDayItem,
  onReorderDayItems,
  onSaveWeeklyRoutinePreset,
  onApplyWeeklyPreset,
  onDeletePreset,
  onOpenSavedRoutines,
}) {
  const orderedDows = useMemo(() => getOrderedWeekdays(weekStartDay), [weekStartDay]);
  const cardioStyle = getCardioStyle(cardioColor, isDark);

  const stripScrollRef = useRef(null);
  const cardRefs = useRef({});
  const mouseDragRef = useRef({ isDown: false, startX: 0, scrollLeft: 0, moved: false });

  // 드래그 순서 변경 상태 (Pointer Events 기반)
  const [dragState, setDragState] = useState(null); // { dow: number, activeId: string, list: string[] }
  const itemRefs = useRef({});
  const dragActiveRef = useRef(null);
  const pendingDragRef = useRef(null);
  const holdTimerRef = useRef(null);
  const suppressClickRef = useRef(false);

  const [itemModal, setItemModal] = useState(null);
  const [showSaveWeeklyModal, setShowSaveWeeklyModal] = useState(false);
  const [presetNameInput, setPresetNameInput] = useState('');
  const [showLoadWeeklyModal, setShowLoadWeeklyModal] = useState(false);
  const [deletePresetConfirm, setDeletePresetConfirm] = useState(null);

  // 현재 중심에 두고 보거나 편집 중인 요일 상태
  const [focusedDow, setFocusedDow] = useState(() => getOrderedWeekdays(weekStartDay)[0]);
  const [openActionsByDow, setOpenActionsByDow] = useState({});
  const footerRefs = useRef({});
  const footerScrollTimerRef = useRef(null);
  const programmaticScrollRef = useRef(false);
  const scrollLockTimerRef = useRef(null);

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

  const getDayDots = (dow) => {
    const items = weeklyRoutines[dow] || [];
    const partSet = new Set();
    let hasCardio = false;
    items.forEach((it) => {
      if (it.type === 'strength' && exerciseMap[it.exerciseId]) {
        partSet.add(exerciseMap[it.exerciseId].bodyPart);
      } else if (it.type === 'cardio' && cardioMap[it.exerciseId]) {
        hasCardio = true;
      }
    });
    const dots = bodyParts
      .filter((p) => partSet.has(p))
      .map((p) => ({ key: p, hex: getBodyPartHexColor(p, bodyPartColors) }));
    if (hasCardio) dots.push({ key: 'cardio', hex: cardioStyle.dotHex });
    return dots;
  };

  const updateFocusedFromScroll = useCallback(() => {
    if (programmaticScrollRef.current) return;
    const container = stripScrollRef.current;
    if (!container) return;

    const maxScroll = container.scrollWidth - container.clientWidth;
    if (maxScroll <= 0 || container.scrollLeft <= 4) {
      setFocusedDow(orderedDows[0]);
      return;
    }
    if (container.scrollLeft >= maxScroll - 4) {
      setFocusedDow(orderedDows[orderedDows.length - 1]);
      return;
    }

    const containerRect = container.getBoundingClientRect();
    const centerX = containerRect.left + containerRect.width / 2;
    let closestDow = orderedDows[0];
    let minDist = Infinity;

    orderedDows.forEach((dow) => {
      const cardEl = cardRefs.current[dow];
      if (!cardEl) return;
      const rect = cardEl.getBoundingClientRect();
      const dist = Math.abs(rect.left + rect.width / 2 - centerX);
      if (dist < minDist) {
        minDist = dist;
        closestDow = dow;
      }
    });

    setFocusedDow(closestDow);
  }, [orderedDows]);

  useEffect(() => {
    const container = stripScrollRef.current;
    if (!container) return undefined;

    let rafId = null;
    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        updateFocusedFromScroll();
      });
    };

    const handleManualInteract = () => {
      programmaticScrollRef.current = false;
      if (scrollLockTimerRef.current) {
        clearTimeout(scrollLockTimerRef.current);
        scrollLockTimerRef.current = null;
      }
    };

    container.addEventListener('scroll', handleScroll, { passive: true });
    container.addEventListener('touchstart', handleManualInteract, { passive: true });
    container.addEventListener('mousedown', handleManualInteract);
    window.addEventListener('resize', handleScroll);
    return () => {
      container.removeEventListener('scroll', handleScroll);
      container.removeEventListener('touchstart', handleManualInteract);
      container.removeEventListener('mousedown', handleManualInteract);
      window.removeEventListener('resize', handleScroll);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [updateFocusedFromScroll]);

  useEffect(() => {
    updateFocusedFromScroll();
  }, [weekStartDay, updateFocusedFromScroll]);

  const scrollToDay = (dow) => {
    setFocusedDow(dow);
    programmaticScrollRef.current = true;
    if (scrollLockTimerRef.current) clearTimeout(scrollLockTimerRef.current);
    scrollLockTimerRef.current = setTimeout(() => {
      programmaticScrollRef.current = false;
    }, 500);

    const el = cardRefs.current[dow];
    if (el && el.scrollIntoView) {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  };

  const handleStripMouseDown = (e) => {
    const el = stripScrollRef.current;
    if (!el || e.button !== 0 || dragActiveRef.current) return;
    if (e.target.closest('button')) return;
    mouseDragRef.current = { isDown: true, startX: e.pageX, scrollLeft: el.scrollLeft, moved: false };
  };

  const handleStripMouseMove = (e) => {
    const el = stripScrollRef.current;
    const state = mouseDragRef.current;
    if (!el || !state.isDown || dragActiveRef.current) return;
    const delta = e.pageX - state.startX;
    if (Math.abs(delta) > 5) state.moved = true;
    if (state.moved) {
      e.preventDefault();
      el.scrollLeft = state.scrollLeft - delta;
    }
  };

  const endStripMouseDrag = () => {
    mouseDragRef.current.isDown = false;
    setTimeout(() => {
      mouseDragRef.current.moved = false;
    }, 0);
  };

  const onReorderDayItemsRef = useRef(onReorderDayItems);
  onReorderDayItemsRef.current = onReorderDayItems;

  const clearPendingDrag = useCallback(() => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    pendingDragRef.current = null;
  }, []);

  const updateDragOrder = useCallback((pointerY) => {
    const state = dragActiveRef.current;
    if (!state) return;
    const { dow, activeId, list } = state;
    const targetIndex = list.indexOf(activeId);
    if (targetIndex < 0) return;

    let closestIdx = targetIndex;
    let minDist = Infinity;

    for (let i = 0; i < list.length; i += 1) {
      const el = itemRefs.current[`${dow}_${list[i]}`];
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      const center = rect.top + rect.height / 2;
      const dist = Math.abs(pointerY - center);
      if (dist < minDist) {
        minDist = dist;
        closestIdx = i;
      }
    }

    if (closestIdx !== targetIndex) {
      const next = [...list];
      const [moved] = next.splice(targetIndex, 1);
      next.splice(closestIdx, 0, moved);
      const updated = { ...state, list: next };
      dragActiveRef.current = updated;
      setDragState(updated);
    }
  }, []);

  const activateItemDrag = useCallback((dow, activeId, currentIds, pointerId, captureTarget) => {
    if (currentIds.length < 2) return;
    mouseDragRef.current.isDown = false;
    setFocusedDow(dow);
    try {
      captureTarget?.setPointerCapture?.(pointerId);
    } catch {
      // 일부 브라우저 예외 무시
    }
    const initial = { dow, activeId, list: [...currentIds], pointerId, captureTarget };
    dragActiveRef.current = initial;
    setDragState({ dow, activeId, list: initial.list });
  }, []);

  const handleGlobalPointerMove = useCallback(
    (e) => {
      if (dragActiveRef.current) {
        if (e.cancelable) e.preventDefault();
        updateDragOrder(e.clientY);
        return;
      }

      const pending = pendingDragRef.current;
      if (!pending || e.pointerId !== pending.pointerId) return;
      const dx = e.clientX - pending.startX;
      const dy = e.clientY - pending.startY;

      if (pending.pointerType === 'mouse') {
        if (Math.abs(dy) > 6 && Math.abs(dy) >= Math.abs(dx)) {
          if (e.cancelable) e.preventDefault();
          clearPendingDrag();
          suppressClickRef.current = true;
          activateItemDrag(
            pending.dow,
            pending.activeId,
            pending.ids,
            pending.pointerId,
            pending.target
          );
          updateDragOrder(e.clientY);
        } else if (Math.abs(dx) > 10) {
          clearPendingDrag();
        }
      } else if (Math.hypot(dx, dy) > 8) {
        // 터치 홀드 전 움직이면 가로 스와이프·스크롤을 우선 허용
        clearPendingDrag();
      }
    },
    [activateItemDrag, clearPendingDrag, updateDragOrder]
  );

  const finishDrag = useCallback(
    (e) => {
      clearPendingDrag();
      const state = dragActiveRef.current;
      if (!state) return;
      try {
        const target = state.captureTarget || e?.currentTarget;
        const pid = e?.pointerId ?? state.pointerId;
        if (target?.hasPointerCapture?.(pid)) {
          target.releasePointerCapture(pid);
        }
      } catch {
        // 무시
      }
      const { dow, list } = state;
      dragActiveRef.current = null;
      setDragState(null);
      suppressClickRef.current = true;
      setTimeout(() => {
        suppressClickRef.current = false;
      }, 0);
      onReorderDayItemsRef.current(dow, list);
    },
    [clearPendingDrag]
  );

  useEffect(() => {
    const preventTouchScrollWhileDragging = (e) => {
      if (dragActiveRef.current && e.cancelable) {
        e.preventDefault();
      }
    };
    window.addEventListener('pointermove', handleGlobalPointerMove, { passive: false });
    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);
    document.addEventListener('touchmove', preventTouchScrollWhileDragging, { passive: false });
    return () => {
      window.removeEventListener('pointermove', handleGlobalPointerMove);
      window.removeEventListener('pointerup', finishDrag);
      window.removeEventListener('pointercancel', finishDrag);
      document.removeEventListener('touchmove', preventTouchScrollWhileDragging);
      if (scrollLockTimerRef.current) clearTimeout(scrollLockTimerRef.current);
      if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
      if (footerScrollTimerRef.current) clearTimeout(footerScrollTimerRef.current);
    };
  }, [handleGlobalPointerMove, finishDrag]);

  const handleToggleDayActions = (dow) => {
    setFocusedDow(dow);
    const nextOpen = !openActionsByDow[dow];
    setOpenActionsByDow((prev) => ({ ...prev, [dow]: nextOpen }));
    if (footerScrollTimerRef.current) {
      clearTimeout(footerScrollTimerRef.current);
      footerScrollTimerRef.current = null;
    }
    if (nextOpen) {
      footerScrollTimerRef.current = setTimeout(() => {
        footerRefs.current[dow]?.scrollIntoView?.({
          behavior: 'smooth',
          block: 'nearest',
          inline: 'nearest',
        });
      }, 120);
    } else {
      clearPendingDrag();
      if (dragActiveRef.current?.dow === dow) {
        dragActiveRef.current = null;
        setDragState(null);
      }
    }
  };

  const startHandleDrag = (e, dow, activeId, currentIds) => {
    if (currentIds.length < 2) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    clearPendingDrag();
    activateItemDrag(dow, activeId, currentIds, e.pointerId, e.currentTarget);
  };

  const startCardPointerDown = (e, dow, activeId, currentIds) => {
    if (currentIds.length < 2) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.stopPropagation();
    clearPendingDrag();

    const target = e.currentTarget;
    const pointerId = e.pointerId;
    const pointerType = e.pointerType;
    pendingDragRef.current = {
      dow,
      activeId,
      ids: [...currentIds],
      startX: e.clientX,
      startY: e.clientY,
      pointerId,
      pointerType,
      target,
    };

    if (pointerType !== 'mouse') {
      holdTimerRef.current = setTimeout(() => {
        const pending = pendingDragRef.current;
        if (!pending || pending.activeId !== activeId || pending.dow !== dow) return;
        pendingDragRef.current = null;
        holdTimerRef.current = null;
        suppressClickRef.current = true;
        activateItemDrag(dow, activeId, pending.ids, pointerId, target);
      }, 200);
    }
  };

  const getValidItems = (items) =>
    (items || []).filter((it) =>
      it.type === 'strength' ? Boolean(exerciseMap[it.exerciseId]) : Boolean(cardioMap[it.exerciseId])
    );

  const getDotsForItems = (items) => {
    const valid = getValidItems(items);
    const partSet = new Set();
    let hasCardio = false;
    valid.forEach((it) => {
      if (it.type === 'strength' && exerciseMap[it.exerciseId]) {
        partSet.add(exerciseMap[it.exerciseId].bodyPart);
      } else if (it.type === 'cardio' && cardioMap[it.exerciseId]) {
        hasCardio = true;
      }
    });
    const dots = bodyParts
      .filter((p) => partSet.has(p))
      .map((p) => ({ key: p, hex: getBodyPartHexColor(p, bodyPartColors) }));
    if (hasCardio) dots.push({ key: 'cardio', hex: cardioStyle.dotHex });
    return dots;
  };

  const weeklySummary = useMemo(() => {
    let activeDays = 0;
    let totalItems = 0;
    for (let dow = 0; dow <= 6; dow += 1) {
      const valid = getValidItems(weeklyRoutines[dow]);
      if (valid.length > 0) {
        activeDays += 1;
        totalItems += valid.length;
      }
    }
    return { activeDays, totalItems };
  }, [weeklyRoutines, exerciseMap, cardioMap]);

  const handleConfirmSavePreset = (e) => {
    e.preventDefault();
    const trimmed = presetNameInput.trim();
    if (!trimmed) return;
    onSaveWeeklyRoutinePreset(trimmed, weeklyRoutines);
    setShowSaveWeeklyModal(false);
    setPresetNameInput('');
  };

  return (
    <div className="min-h-screen flex flex-col pb-28">
      <header className="px-4 pt-5 pb-3 flex items-end justify-between gap-2">
        <div>
          <p className="text-[11px] font-medium text-stone-400 tracking-wide">ROUTINE</p>
          <h1 className="text-xl font-bold text-stone-900 tracking-tight">루틴</h1>
        </div>
        <button
          type="button"
          onClick={onOpenSavedRoutines}
          className="px-3 py-1.5 rounded-xl bg-white border border-stone-200 text-xs font-bold text-stone-800 shadow-sm active:bg-stone-100 shrink-0"
        >
          저장 루틴 ({savedRoutines.length})
        </button>
      </header>

      {/* 상단 미니 요일 바 (현재 보고 있거나 편집 중인 요일 테두리 표시) */}
      <div className="mx-4 mb-2.5 bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
        <div className="p-1.5">
          <div className="grid grid-cols-7 gap-1">
            {orderedDows.map((dow) => {
              const dots = getDayDots(dow);
              const isFocused = focusedDow === dow;
              return (
                <button
                  key={dow}
                  type="button"
                  onClick={() => scrollToDay(dow)}
                  aria-current={isFocused ? 'true' : undefined}
                  className={`py-2 rounded-xl flex flex-col items-center justify-center gap-1 transition-colors active:bg-stone-100 border ${
                    isFocused
                      ? 'border-stone-800 bg-stone-50/80'
                      : 'border-transparent'
                  }`}
                >
                  <span
                    className={`text-xs ${
                      dow === 0
                        ? 'text-rose-500 font-semibold'
                        : dow === 6
                        ? 'text-blue-500 font-semibold'
                        : isFocused
                        ? 'text-stone-900 font-bold'
                        : 'text-stone-600 font-medium'
                    }`}
                  >
                    {WEEKDAY_LABELS[dow]}
                  </span>
                  <div className="flex items-center justify-center gap-0.5 h-2 flex-wrap max-w-[26px]">
                    {dots.slice(0, 3).map((d) => (
                      <span
                        key={d.key}
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: d.hex }}
                      />
                    ))}
                    {dots.length > 3 && (
                      <span className="text-[7px] leading-none text-stone-400 font-bold">+</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="px-3 py-2 border-t border-stone-100 bg-[#FAF9F6]/70">
          <HorizontalSwipeRow innerClassName="gap-2">
            {bodyParts.map((part) => (
              <div
                key={part}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-stone-200/80 text-[11px] font-medium text-stone-600 shrink-0"
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: getBodyPartHexColor(part, bodyPartColors) }}
                />
                <span>{part}</span>
              </div>
            ))}
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-stone-200/80 text-[11px] font-medium text-stone-600 shrink-0">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: cardioStyle.dotHex }}
              />
              <span>유산소</span>
            </div>
          </HorizontalSwipeRow>
        </div>
      </div>

      {/* 전체 주간 루틴 불러오기 / 저장 바 */}
      <div className="mx-4 mb-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setShowLoadWeeklyModal(true)}
          className="py-2.5 px-3 rounded-xl bg-white border border-stone-200 text-xs font-bold text-stone-700 shadow-sm active:bg-stone-100"
        >
          주간 루틴 불러오기
        </button>
        <button
          type="button"
          disabled={weeklySummary.totalItems === 0}
          onClick={() => {
            setPresetNameInput('');
            setShowSaveWeeklyModal(true);
          }}
          className="py-2.5 px-3 rounded-xl bg-white border border-stone-200 text-xs font-bold text-stone-900 shadow-sm active:bg-stone-100 disabled:opacity-40"
        >
          주간 루틴 저장
        </button>
      </div>

      {/* 연속 가로 스와이프 주간 보드 (스냅 없음) */}
      <div
        ref={stripScrollRef}
        onMouseDown={handleStripMouseDown}
        onMouseMove={handleStripMouseMove}
        onMouseUp={endStripMouseDrag}
        onMouseLeave={endStripMouseDrag}
        className="overflow-x-auto no-scrollbar px-4 pb-2 cursor-grab active:cursor-grabbing"
      >
        <div className="flex flex-nowrap items-start gap-3 w-max pr-4">
          {orderedDows.map((dow) => {
            const rawItems = weeklyRoutines[dow] || [];
            const baseItems = rawItems.filter((it) =>
              it.type === 'strength'
                ? Boolean(exerciseMap[it.exerciseId])
                : Boolean(cardioMap[it.exerciseId])
            );
            const isDraggingHere = dragState?.dow === dow;
            const items = isDraggingHere
              ? dragState.list.map((id) => baseItems.find((it) => it.id === id)).filter(Boolean)
              : baseItems;
            const ids = items.map((it) => it.id);
            const isActionsOpen = Boolean(openActionsByDow[dow]);

            return (
              <section
                key={dow}
                ref={(el) => {
                  cardRefs.current[dow] = el;
                }}
                className="w-[78vw] max-w-[300px] shrink-0 bg-white rounded-2xl border border-stone-200 shadow-sm flex flex-col overflow-hidden"
              >
                <div className="px-3.5 py-3 border-b border-stone-100 bg-[#FAF9F6]/70 flex items-center justify-between gap-2">
                  <h2
                    className={`text-sm font-bold ${
                      dow === 0 ? 'text-rose-500' : dow === 6 ? 'text-blue-500' : 'text-stone-900'
                    }`}
                  >
                    {WEEKDAY_LABELS[dow]}요일
                  </h2>
                  <button
                    type="button"
                    onClick={() => handleToggleDayActions(dow)}
                    aria-label={`${WEEKDAY_LABELS[dow]}요일 편집 메뉴 ${isActionsOpen ? '닫기' : '열기'}`}
                    aria-expanded={isActionsOpen}
                    className={`p-1 rounded-lg transition-colors shrink-0 ${
                      isActionsOpen
                        ? 'bg-stone-900 text-white'
                        : 'text-stone-400 active:bg-stone-200/60 active:text-stone-900'
                    }`}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex-1 p-2.5 space-y-2 min-h-[220px]">
                  {items.length === 0 ? (
                    <div className="h-full min-h-[180px] flex items-center justify-center text-xs text-stone-400 text-center px-3">
                      등록된 루틴이 없습니다.
                      <br />
                      {isActionsOpen
                        ? '아래 버튼으로 추가해 보세요.'
                        : '연필 아이콘을 눌러 추가해 보세요.'}
                    </div>
                  ) : (
                    items.map((it, idx) => {
                      const isStrength = it.type === 'strength';
                      const ex = isStrength ? exerciseMap[it.exerciseId] : cardioMap[it.exerciseId];
                      if (!ex) return null;
                      const dotHex = isStrength
                        ? getBodyPartHexColor(ex.bodyPart, bodyPartColors)
                        : cardioStyle.dotHex;
                      const isBeingDragged = isDraggingHere && dragState.activeId === it.id;

                      return (
                        <div
                          key={it.id}
                          ref={(el) => {
                            itemRefs.current[`${dow}_${it.id}`] = el;
                          }}
                          className={`rounded-xl border border-stone-200/80 px-2.5 py-2 flex items-center select-none transition-shadow ${
                            isBeingDragged
                              ? 'bg-white shadow-lg ring-1 ring-stone-300 relative z-20 scale-[1.01]'
                              : 'bg-[#FAF9F6]/60'
                          }`}
                        >
                          {items.length >= 2 && (
                            <div
                              className={`shrink-0 overflow-hidden transition-[width,margin,opacity,transform] duration-200 ease-out ${
                                isActionsOpen
                                  ? 'w-6 mr-1.5 opacity-100 translate-x-0'
                                  : 'w-0 mr-0 opacity-0 -translate-x-2 pointer-events-none'
                              }`}
                            >
                              <button
                                type="button"
                                tabIndex={isActionsOpen ? 0 : -1}
                                aria-hidden={!isActionsOpen}
                                aria-label={`${ex.name} 순서 이동`}
                                onPointerDown={(e) => {
                                  if (!isActionsOpen) return;
                                  startHandleDrag(e, dow, it.id, ids);
                                }}
                                onContextMenu={(e) => e.preventDefault()}
                                style={{ touchAction: 'none' }}
                                className="group w-6 h-6 rounded-lg flex items-center justify-center text-stone-400 active:text-stone-900 active:bg-stone-100 cursor-grab active:cursor-grabbing"
                              >
                                <svg
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                  aria-hidden="true"
                                  className={`w-4 h-4 transition-opacity ${
                                    isBeingDragged ? 'opacity-100' : 'opacity-45 group-active:opacity-100'
                                  }`}
                                >
                                  <line x1="5" y1="5" x2="19" y2="5" />
                                  <line x1="5" y1="12" x2="19" y2="12" />
                                  <line x1="5" y1="19" x2="19" y2="19" />
                                </svg>
                              </button>
                            </div>
                          )}

                          <button
                            type="button"
                            onPointerDown={(e) => {
                              if (!isActionsOpen) return;
                              startCardPointerDown(e, dow, it.id, ids);
                            }}
                            onContextMenu={(e) => {
                              if (dragActiveRef.current || pendingDragRef.current) e.preventDefault();
                            }}
                            onClick={(e) => {
                              if (suppressClickRef.current) {
                                e.preventDefault();
                                suppressClickRef.current = false;
                                return;
                              }
                              setFocusedDow(dow);
                              setItemModal({ dow, mode: 'edit', index: idx, item: it });
                            }}
                            className={`flex-1 min-w-0 text-left ${
                              isActionsOpen && items.length >= 2 ? 'cursor-grab active:cursor-grabbing' : ''
                            }`}
                          >
                            <div className="flex items-center gap-1 min-w-0">
                              <span
                                className="w-1.5 h-1.5 rounded-full shrink-0"
                                style={{ backgroundColor: dotHex }}
                              />
                              <p className="text-xs font-bold text-stone-900 truncate">
                                {ex.name}
                              </p>
                              {isStrength && isUnilateralExercise(ex) && (
                                <span className="inline-flex items-center px-1.5 py-0.5 text-[10px] rounded-md border border-stone-200 bg-[#FAF9F6] text-stone-600 font-semibold shrink-0">
                                  편측
                                </span>
                              )}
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

                          <div
                            className={`shrink-0 overflow-hidden transition-[width,margin,opacity,transform] duration-200 ease-out ${
                              isActionsOpen
                                ? 'w-7 ml-1.5 opacity-100 translate-x-0'
                                : 'w-0 ml-0 opacity-0 translate-x-2 pointer-events-none'
                            }`}
                          >
                            <button
                              type="button"
                              tabIndex={isActionsOpen ? 0 : -1}
                              aria-hidden={!isActionsOpen}
                              onClick={() => {
                                setFocusedDow(dow);
                                onDeleteDayItem(dow, it.id);
                              }}
                              aria-label="항목 삭제"
                              className="w-7 h-7 rounded-lg flex items-center justify-center text-stone-300 active:text-rose-500 active:bg-rose-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <div
                  ref={(el) => {
                    footerRefs.current[dow] = el;
                  }}
                  className={`grid scroll-mb-24 transition-[grid-template-rows,opacity] duration-200 ease-out ${
                    isActionsOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                  }`}
                >
                  <div className="overflow-hidden">
                    <div className="p-2.5 border-t border-stone-100 bg-[#FAF9F6]/50">
                      <button
                        type="button"
                        tabIndex={isActionsOpen ? 0 : -1}
                        onClick={() => {
                          setFocusedDow(dow);
                          setItemModal({ dow, mode: 'add' });
                        }}
                        className="w-full py-2.5 rounded-xl bg-stone-900 text-white text-xs font-bold flex items-center justify-center gap-1 active:bg-stone-800"
                      >
                        <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
                        <span>운동 추가</span>
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      </div>

      {/* 운동 추가 / 편집 모달 */}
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
              onAddDayItem(itemModal.dow, payload);
            } else {
              onUpdateDayItem(itemModal.dow, payload);
            }
          }}
        />
      )}

      {/* 전체 주간 구성을 루틴으로 저장 모달 */}
      {showSaveWeeklyModal && (
        <div
          className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setShowSaveWeeklyModal(false)}
        >
          <form
            onSubmit={handleConfirmSavePreset}
            className="w-full max-w-xs bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3.5 border-b border-stone-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-stone-900">주간 루틴 저장</h3>
              <button
                type="button"
                onClick={() => setShowSaveWeeklyModal(false)}
                className="p-1 text-stone-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <p className="text-[11px] text-stone-500 tabular-nums">
                현재 주간 보드 전체(운동 {weeklySummary.activeDays}일 · 총 {weeklySummary.totalItems}종목)를 저장합니다.
              </p>
              <input
                type="text"
                value={presetNameInput}
                onChange={(e) => setPresetNameInput(e.target.value)}
                placeholder="ex) 주 4회 상하체 분할"
                autoFocus
                className="w-full px-3 py-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200 text-base text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowSaveWeeklyModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold text-stone-600"
                >
                  취소
                </button>
                <button
                  type="submit"
                  disabled={!presetNameInput.trim()}
                  className="flex-1 py-2.5 rounded-xl bg-stone-900 text-white text-sm font-bold disabled:opacity-40"
                >
                  저장
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* 저장된 주간 루틴 불러오기 모달 (삭제 확인 팝업 포함) */}
      {showLoadWeeklyModal && (
        <div
          className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setShowLoadWeeklyModal(false)}
        >
          <div
            className="w-full max-w-xs bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden max-h-[80vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3.5 border-b border-stone-100 flex items-center justify-between shrink-0">
              <h3 className="text-sm font-bold text-stone-900">주간 루틴 불러오기</h3>
              <button
                type="button"
                onClick={() => setShowLoadWeeklyModal(false)}
                className="p-1 text-stone-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-2.5 overflow-y-auto">
              {savedRoutines.length === 0 ? (
                <p className="text-xs text-stone-400 text-center py-6">
                  저장된 주간 루틴이 없습니다.
                </p>
              ) : (
                savedRoutines.map((preset) => {
                  const days = normalizeWeeklyDays(preset.days);
                  let activeDays = 0;
                  let totalItems = 0;
                  for (let d = 0; d <= 6; d += 1) {
                    const valid = getValidItems(days[d]);
                    if (valid.length > 0) {
                      activeDays += 1;
                      totalItems += valid.length;
                    }
                  }

                  return (
                    <div
                      key={preset.id}
                      className="rounded-xl border border-stone-200 bg-[#FAF9F6]/70 p-3 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-stone-900 truncate">{preset.name}</p>
                          <p className="text-[11px] text-stone-500 mt-0.5 tabular-nums">
                            운동 {activeDays}일 · 총 {totalItems}종목
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setDeletePresetConfirm(preset)}
                          aria-label={`${preset.name} 삭제`}
                          className="p-1.5 rounded-lg text-stone-400 active:text-rose-600 active:bg-rose-50 shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-7 gap-0.5 px-1 py-1 rounded-lg bg-white border border-stone-200/70">
                        {orderedDows.map((d) => {
                          const dots = getDotsForItems(days[d]);
                          const hasItems = dots.length > 0;
                          return (
                            <div
                              key={d}
                              className="flex flex-col items-center justify-center gap-0.5 py-0.5"
                            >
                              <span
                                className={`text-[9px] leading-none ${
                                  !hasItems
                                    ? 'text-stone-300 font-medium'
                                    : d === 0
                                    ? 'text-rose-500 font-bold'
                                    : d === 6
                                    ? 'text-blue-500 font-bold'
                                    : 'text-stone-700 font-bold'
                                }`}
                              >
                                {WEEKDAY_LABELS[d]}
                              </span>
                              <div className="flex items-center justify-center gap-0.5 h-1.5">
                                {hasItems ? (
                                  dots.slice(0, 2).map((dot) => (
                                    <span
                                      key={dot.key}
                                      className="w-1 h-1 rounded-full shrink-0"
                                      style={{ backgroundColor: dot.hex }}
                                    />
                                  ))
                                ) : (
                                  <span className="w-1 h-1 rounded-full bg-stone-300 opacity-50" />
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onApplyWeeklyPreset(preset.id, 'append');
                            setShowLoadWeeklyModal(false);
                          }}
                          className="flex-1 py-1.5 rounded-lg bg-white border border-stone-200 text-[11px] font-bold text-stone-700 active:bg-stone-100"
                        >
                          기존에 추가
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onApplyWeeklyPreset(preset.id, 'replace');
                            setShowLoadWeeklyModal(false);
                          }}
                          className="flex-1 py-1.5 rounded-lg bg-stone-900 text-white text-[11px] font-bold active:bg-stone-800"
                        >
                          전체 덮어쓰기
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* 불러오기 내 루틴 삭제 재확인 팝업 */}
      {deletePresetConfirm && (
        <ConfirmModal
          title="저장 루틴 삭제"
          description={`"${deletePresetConfirm.name}" 주간 루틴을 삭제할까요?\n삭제 후에는 복구할 수 없습니다.`}
          confirmLabel="삭제"
          onCancel={() => setDeletePresetConfirm(null)}
          onConfirm={() => {
            onDeletePreset(deletePresetConfirm.id);
            setDeletePresetConfirm(null);
          }}
        />
      )}
    </div>
  );
}
