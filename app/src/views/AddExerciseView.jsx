import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import {
  EQUIPMENT_ORDER,
  CARDIO_ZONE_ORDER,
  STRENGTH_TRACKING_TYPES,
} from '../constants/tokens';
import {
  getBodyPartHexColor,
  getEquipmentStyle,
  getCardioZoneStyle,
} from '../utils/workoutUtils';
import { WorkoutModeToggle } from '../components/CommonComponents';

// ============================================================================
// 4. 부위 및 종목 추가 화면 (AddExerciseView - 근력/유산소 토글)
// ============================================================================

export default function AddExerciseView({
  initialMode = 'strength',
  bodyParts,
  bodyPartColors,
  equipmentColors,
  isDark = false,
  exercises,
  cardioExercises,
  onBack,
  onAddExercise,
  onAddCardioExercise,
}) {
  const [mode, setMode] = useState(initialMode);
  const [bodyPartInput, setBodyPartInput] = useState(bodyParts[0] || '');
  const [exerciseName, setExerciseName] = useState('');
  const [equipment, setEquipment] = useState('dumbbell');
  const [machineBrand, setMachineBrand] = useState('');
  const [trackingType, setTrackingType] = useState('weight');
  const [isUnilateral, setIsUnilateral] = useState(false);
  const [cardioName, setCardioName] = useState('');
  const [cardioZone, setCardioZone] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (mode === 'cardio') {
      const trimmed = cardioName.trim();
      if (!trimmed) {
        setErrorMsg('유산소 종목 이름을 입력해 주세요.');
        return;
      }
      const normalizedZone = cardioZone || null;
      if (
        cardioExercises.some(
          (ex) => ex.name === trimmed && (ex.zone || null) === normalizedZone
        )
      ) {
        setErrorMsg(
          normalizedZone
            ? '동일한 유산소 종목·Zone 조합이 이미 등록되어 있습니다.'
            : '이미 등록된 유산소 종목입니다.'
        );
        return;
      }
      onAddCardioExercise({ name: trimmed, zone: normalizedZone });
      return;
    }

    const part = bodyPartInput.trim();
    const name = exerciseName.trim();
    const brand = equipment === 'machine' ? machineBrand.trim() : '';

    if (!part) {
      setErrorMsg('부위를 입력해 주세요.');
      return;
    }
    if (!name) {
      setErrorMsg('종목 이름을 입력해 주세요.');
      return;
    }
    const isDuplicate = exercises.some(
      (ex) =>
        ex.bodyPart === part &&
        ex.name === name &&
        ex.equipment === equipment &&
        (ex.machineBrand || '') === brand &&
        (ex.trackingType || 'weight') === trackingType &&
        Boolean(ex.isUnilateral) === isUnilateral
    );
    if (isDuplicate) {
      setErrorMsg('동일한 부위·종목·장비 조합이 이미 등록되어 있습니다.');
      return;
    }

    onAddExercise({
      bodyPart: part,
      name,
      equipment,
      machineBrand: brand,
      trackingType,
      isUnilateral,
    });
  };

  return (
    <div className="min-h-screen flex flex-col pb-28">
      <header className="sticky top-0 z-20 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200/80 px-4 py-3 flex items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          aria-label="뒤로 가기"
          className="p-2 -ml-2 rounded-xl text-stone-600 active:bg-stone-200/60"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-base font-bold text-stone-900">
          {mode === 'strength' ? '부위 및 종목 추가' : '유산소 종목 추가'}
        </h1>
      </header>

      <div className="px-4 pt-4">
        <WorkoutModeToggle
          mode={mode}
          onChange={(next) => {
            setMode(next);
            setErrorMsg('');
          }}
        />
      </div>

      <form onSubmit={handleSubmit} className="px-4 pt-4 space-y-5 flex-1">
        {mode === 'strength' ? (
          <>
            <div className="bg-white rounded-2xl border border-stone-200 p-4 space-y-3 shadow-sm">
              <div>
                <label htmlFor="part-input" className="block text-xs font-bold text-stone-800 mb-1.5">
                  부위
                </label>
                <input
                  id="part-input"
                  type="text"
                  value={bodyPartInput}
                  onChange={(e) => {
                    setBodyPartInput(e.target.value);
                    setErrorMsg('');
                  }}
                  placeholder="ex) 가슴"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200 text-base text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900"
                />
              </div>

              {bodyParts.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-medium text-stone-400">등록된 부위 빠른 선택</p>
                  <div className="flex flex-wrap gap-1.5">
                    {bodyParts.map((part) => {
                      const isActive = bodyPartInput.trim() === part;
                      const hex = getBodyPartHexColor(part, bodyPartColors);
                      return (
                        <button
                          key={part}
                          type="button"
                          onClick={() => {
                            setBodyPartInput(part);
                            setErrorMsg('');
                          }}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border transition-colors ${
                            isActive
                              ? 'bg-stone-900 text-white border-stone-900 font-bold'
                              : 'bg-white text-stone-600 border-stone-200 font-medium'
                          }`}
                        >
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: hex }}
                          />
                          <span>{part}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-4 space-y-4 shadow-sm">
              <div>
                <label htmlFor="name-input" className="block text-xs font-bold text-stone-800 mb-1.5">
                  종목
                </label>
                <input
                  id="name-input"
                  type="text"
                  value={exerciseName}
                  onChange={(e) => {
                    setExerciseName(e.target.value);
                    setErrorMsg('');
                  }}
                  placeholder="ex) 벤치프레스, 플랭크"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200 text-base text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900"
                />
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-bold text-stone-800">장비 종류</span>
                <div className="grid grid-cols-2 gap-2">
                  {EQUIPMENT_ORDER.map((eqKey, index) => {
                    const meta = getEquipmentStyle(eqKey, equipmentColors, isDark);
                    const isSelected = equipment === eqKey;
                    return (
                      <button
                        key={eqKey}
                        type="button"
                        onClick={() => {
                          setEquipment(eqKey);
                          setErrorMsg('');
                        }}
                        className={`px-3 py-2.5 rounded-xl border text-left flex items-center gap-2 transition-colors ${
                          isSelected ? 'font-bold shadow-sm' : 'bg-white border-stone-200 text-stone-600'
                        }`}
                        style={
                          isSelected
                            ? {
                                backgroundColor: meta.badgeBg,
                                borderColor: meta.barHex,
                                color: meta.badgeText,
                              }
                            : undefined
                        }
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: meta.dotHex }}
                        />
                        <span className="text-xs">
                          {index + 1}) {meta.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {equipment === 'machine' && (
                <div className="pt-1">
                  <label htmlFor="brand-input" className="block text-xs font-bold text-stone-800 mb-1.5">
                    머신 브랜드 <span className="font-normal text-stone-400">(선택)</span>
                  </label>
                  <input
                    id="brand-input"
                    type="text"
                    value={machineBrand}
                    onChange={(e) => setMachineBrand(e.target.value)}
                    placeholder="ex) 해머스트렝스, 사이벡스"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200 text-base text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900"
                  />
                </div>
              )}

              <div className="space-y-2">
                <span className="block text-xs font-bold text-stone-800">기록 방식</span>
                <div className="grid grid-cols-2 gap-2">
                  {STRENGTH_TRACKING_TYPES.map((opt) => {
                    const isSelected = trackingType === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => {
                          setTrackingType(opt.key);
                          setErrorMsg('');
                        }}
                        className={`px-3 py-2.5 rounded-xl border text-left transition-colors ${
                          isSelected
                            ? 'bg-stone-900 text-white border-stone-900 font-bold shadow-sm'
                            : 'bg-white border-stone-200 text-stone-600 font-medium'
                        }`}
                      >
                        <p className="text-xs leading-tight">{opt.label}</p>
                        <p
                          className={`text-[10px] mt-0.5 ${
                            isSelected ? 'opacity-75' : 'text-stone-400'
                          }`}
                        >
                          {opt.sub}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-1">
                <button
                  type="button"
                  role="switch"
                  aria-checked={isUnilateral}
                  onClick={() => {
                    setIsUnilateral((prev) => !prev);
                    setErrorMsg('');
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-[#FAF9F6] flex items-center justify-between gap-3 text-left active:bg-stone-100 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-stone-800 leading-snug">
                      원암/편측 운동 (좌·우 1세트 묶기)
                    </p>
                    <p className="text-[11px] text-stone-400 mt-0.5 leading-snug">
                      좌(L)·우(R)를 함께 기록하고 총 세트 수는 1세트로 집계
                    </p>
                  </div>
                  <span
                    className={`w-10 h-6 rounded-full p-0.5 flex items-center transition-colors shrink-0 ${
                      isUnilateral ? 'bg-stone-900 justify-end' : 'bg-stone-300 justify-start'
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-white shadow-sm block" />
                  </span>
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="bg-white rounded-2xl border border-stone-200 p-4 space-y-4 shadow-sm">
            <div>
              <label htmlFor="cardio-name-input" className="block text-xs font-bold text-stone-800 mb-1.5">
                유산소 종목 이름
              </label>
              <input
                id="cardio-name-input"
                type="text"
                value={cardioName}
                onChange={(e) => {
                  setCardioName(e.target.value);
                  setErrorMsg('');
                }}
                placeholder="ex) 로잉머신, 수영, 일립티컬"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200 text-base text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-stone-800">
                  심박 존 <span className="font-normal text-stone-400">(선택)</span>
                </span>
                {cardioZone && (
                  <button
                    type="button"
                    onClick={() => {
                      setCardioZone(null);
                      setErrorMsg('');
                    }}
                    className="text-[11px] font-medium text-stone-400 active:text-stone-700"
                  >
                    선택 해제
                  </button>
                )}
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {CARDIO_ZONE_ORDER.map((zKey) => {
                  const style = getCardioZoneStyle(zKey, isDark);
                  const isSelected = cardioZone === zKey;
                  return (
                    <button
                      key={zKey}
                      type="button"
                      onClick={() => {
                        setCardioZone((prev) => (prev === zKey ? null : zKey));
                        setErrorMsg('');
                      }}
                      className={`py-2 px-1 rounded-xl border text-center flex flex-col items-center justify-center gap-1 transition-colors ${
                        isSelected ? 'font-bold shadow-sm' : 'bg-white border-stone-200 text-stone-600'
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
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: style.dotHex }}
                      />
                      <span className="text-[11px] tabular-nums leading-none">{style.label}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-stone-400">
                선택하지 않아도 등록할 수 있습니다. 다시 누르면 해제됩니다.
              </p>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
            {errorMsg}
          </div>
        )}

        <button
          type="submit"
          className="w-full py-3.5 rounded-2xl bg-stone-900 text-white text-sm font-bold shadow-sm active:bg-stone-800"
        >
          종목 추가하기
        </button>
      </form>
    </div>
  );
}
