import React, { useState } from 'react';
import { X, Check } from 'lucide-react';
import {
  PRESET_PART_COLORS,
  EQUIPMENT_ORDER,
  CARDIO_ZONE_ORDER,
  STRENGTH_TRACKING_TYPES,
} from '../constants/tokens';
import {
  getBodyPartHexColor,
  getEquipmentStyle,
  getCardioZoneStyle,
} from '../utils/workoutUtils';

export function BodyPartFormModal({
  mode,
  initialName = '',
  initialColor,
  existingParts,
  onClose,
  onSubmit,
}) {
  const [name, setName] = useState(initialName);
  const [selectedHex, setSelectedHex] = useState(initialColor || PRESET_PART_COLORS[0].hex);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setErrorMsg('부위 이름을 입력해 주세요.');
      return;
    }
    if (mode === 'add' && existingParts.includes(trimmed)) {
      setErrorMsg('이미 등록된 부위입니다.');
      return;
    }
    if (mode === 'edit' && trimmed !== initialName && existingParts.includes(trimmed)) {
      setErrorMsg('이미 등록된 부위 이름입니다.');
      return;
    }
    onSubmit({ name: trimmed, color: selectedHex });
    onClose();
  };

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
          <h3 className="text-sm font-bold text-stone-900">
            {mode === 'add' ? '부위 추가' : '부위 이름 편집'}
          </h3>
          <button type="button" onClick={onClose} aria-label="닫기" className="p-1.5 text-stone-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div>
            <label htmlFor="settings-part-name" className="block text-xs font-bold text-stone-700 mb-1.5">
              부위 이름
            </label>
            <input
              id="settings-part-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setErrorMsg('');
              }}
              placeholder="ex) 복근"
              autoFocus
              className="w-full px-3 py-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200 text-base text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900"
            />
          </div>

          {mode === 'add' && (
            <div className="space-y-2.5">
              <span className="block text-xs font-bold text-stone-700">색상</span>
              <div className="grid grid-cols-6 gap-2">
                {PRESET_PART_COLORS.map((c) => {
                  const isSelected = selectedHex.toLowerCase() === c.hex.toLowerCase();
                  return (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => setSelectedHex(c.hex)}
                      title={c.name}
                      className={`w-8 h-8 rounded-full flex items-center justify-center transition-transform ${
                        isSelected ? 'scale-110 ring-2 ring-offset-2 ring-stone-900' : ''
                      }`}
                      style={{ backgroundColor: c.hex }}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {errorMsg && <p className="text-xs font-semibold text-rose-600">{errorMsg}</p>}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold text-stone-600"
            >
              취소
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-stone-900 text-white text-sm font-semibold"
            >
              {mode === 'add' ? '추가' : '저장'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ExerciseFormModal({
  mode,
  initialExercise,
  bodyParts,
  bodyPartColors,
  equipmentColors,
  isDark = false,
  exercises,
  onClose,
  onSubmit,
}) {
  const [bodyPart, setBodyPart] = useState(initialExercise?.bodyPart || bodyParts[0] || '');
  const [name, setName] = useState(initialExercise?.name || '');
  const [equipment, setEquipment] = useState(initialExercise?.equipment || 'dumbbell');
  const [machineBrand, setMachineBrand] = useState(initialExercise?.machineBrand || '');
  const [trackingType, setTrackingType] = useState(
    initialExercise?.trackingType === 'duration' ? 'duration' : 'weight'
  );
  const [isUnilateral, setIsUnilateral] = useState(Boolean(initialExercise?.isUnilateral));
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const part = bodyPart.trim();
    const trimmedName = name.trim();
    const brand = equipment === 'machine' ? machineBrand.trim() : '';

    if (!part) {
      setErrorMsg('부위를 선택해 주세요.');
      return;
    }
    if (!trimmedName) {
      setErrorMsg('종목 이름을 입력해 주세요.');
      return;
    }
    const isDuplicate = exercises.some(
      (ex) =>
        (mode === 'add' || ex.id !== initialExercise?.id) &&
        ex.bodyPart === part &&
        ex.name === trimmedName &&
        ex.equipment === equipment &&
        (ex.machineBrand || '') === brand &&
        (ex.trackingType || 'weight') === trackingType &&
        Boolean(ex.isUnilateral) === isUnilateral
    );
    if (isDuplicate) {
      setErrorMsg('동일한 부위·종목·장비 조합이 이미 등록되어 있습니다.');
      return;
    }

    onSubmit({
      bodyPart: part,
      name: trimmedName,
      equipment,
      machineBrand: brand,
      trackingType,
      isUnilateral,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xs bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3.5 border-b border-stone-100 flex items-center justify-between gap-2 shrink-0">
          <h3 className="text-sm font-bold text-stone-900">
            {mode === 'add' ? '종목 추가' : '종목 편집'}
          </h3>
          <button type="button" onClick={onClose} aria-label="닫기" className="p-1.5 text-stone-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4 overflow-y-auto">
          <div>
            <label htmlFor="settings-ex-name" className="block text-xs font-bold text-stone-700 mb-1.5">
              종목 이름
            </label>
            <input
              id="settings-ex-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setErrorMsg('');
              }}
              placeholder="ex) 벤치프레스, 플랭크"
              autoFocus
              className="w-full px-3 py-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200 text-base text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900"
            />
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-bold text-stone-700">부위</span>
            <div className="flex flex-wrap gap-1.5">
              {bodyParts.map((part) => {
                const isActive = bodyPart === part;
                const hex = getBodyPartHexColor(part, bodyPartColors);
                return (
                  <button
                    key={part}
                    type="button"
                    onClick={() => {
                      setBodyPart(part);
                      setErrorMsg('');
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border ${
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

          <div className="space-y-1.5">
            <span className="block text-xs font-bold text-stone-700">장비 종류</span>
            <div className="grid grid-cols-2 gap-1.5">
              {EQUIPMENT_ORDER.map((eqKey) => {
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
                    className={`px-2.5 py-2 rounded-xl border text-left flex items-center gap-2 ${
                      isSelected ? 'font-bold shadow-xs' : 'bg-white border-stone-200 text-stone-600'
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
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: meta.dotHex }}
                    />
                    <span className="text-xs">{meta.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {equipment === 'machine' && (
            <div>
              <label htmlFor="settings-ex-brand" className="block text-xs font-bold text-stone-700 mb-1.5">
                머신 브랜드 <span className="font-normal text-stone-400">(선택)</span>
              </label>
              <input
                id="settings-ex-brand"
                type="text"
                value={machineBrand}
                onChange={(e) => setMachineBrand(e.target.value)}
                placeholder="ex) 해머스트렝스, 사이벡스"
                className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-stone-200 text-base text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <span className="block text-xs font-bold text-stone-700">기록 방식</span>
            <div className="grid grid-cols-2 gap-1.5">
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
                    className={`px-2.5 py-2 rounded-xl border text-left transition-colors ${
                      isSelected
                        ? 'bg-stone-900 text-white border-stone-900 font-bold'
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

          <button
            type="button"
            role="switch"
            aria-checked={isUnilateral}
            onClick={() => {
              setIsUnilateral((prev) => !prev);
              setErrorMsg('');
            }}
            className="w-full px-3 py-2.5 rounded-xl border border-stone-200 bg-[#FAF9F6] flex items-center justify-between gap-2.5 text-left active:bg-stone-100 transition-colors"
          >
            <div className="min-w-0">
              <p className="text-xs font-bold text-stone-800 leading-snug">
                원암/편측 운동 (좌·우 1세트 묶기)
              </p>
              <p className="text-[10px] text-stone-400 mt-0.5 leading-snug">
                L·R을 각각 기록하고 1세트로 집계
              </p>
            </div>
            <span
              className={`w-9 h-5 rounded-full p-0.5 flex items-center transition-colors shrink-0 ${
                isUnilateral ? 'bg-stone-900 justify-end' : 'bg-stone-300 justify-start'
              }`}
            >
              <span className="w-4 h-4 rounded-full bg-white shadow-sm block" />
            </span>
          </button>

          {errorMsg && <p className="text-xs font-semibold text-rose-600">{errorMsg}</p>}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold text-stone-600"
            >
              취소
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-stone-900 text-white text-sm font-semibold"
            >
              {mode === 'add' ? '추가' : '저장'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function CardioExerciseFormModal({
  mode,
  initialExercise,
  cardioExercises,
  isDark = false,
  onClose,
  onSubmit,
}) {
  const [name, setName] = useState(initialExercise?.name || '');
  const [zone, setZone] = useState(initialExercise?.zone || null);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setErrorMsg('유산소 종목 이름을 입력해 주세요.');
      return;
    }
    const normalizedZone = zone || null;
    const isDuplicate = cardioExercises.some(
      (ex) =>
        (mode === 'add' || ex.id !== initialExercise?.id) &&
        ex.name === trimmed &&
        (ex.zone || null) === normalizedZone
    );
    if (isDuplicate) {
      setErrorMsg(
        normalizedZone
          ? '동일한 유산소 종목·Zone 조합이 이미 등록되어 있습니다.'
          : '이미 등록된 유산소 종목입니다.'
      );
      return;
    }
    onSubmit({ name: trimmed, zone: normalizedZone });
    onClose();
  };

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
          <h3 className="text-sm font-bold text-stone-900">
            {mode === 'add' ? '유산소 종목 추가' : '유산소 종목 편집'}
          </h3>
          <button type="button" onClick={onClose} aria-label="닫기" className="p-1.5 text-stone-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div>
            <label htmlFor="settings-cardio-name" className="block text-xs font-bold text-stone-700 mb-1.5">
              유산소 종목 이름
            </label>
            <input
              id="settings-cardio-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setErrorMsg('');
              }}
              placeholder="ex) 로잉머신"
              autoFocus
              className="w-full px-3 py-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200 text-base text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-stone-700">
                심박 존 <span className="font-normal text-stone-400">(선택)</span>
              </span>
              {zone && (
                <button
                  type="button"
                  onClick={() => {
                    setZone(null);
                    setErrorMsg('');
                  }}
                  className="text-[11px] font-medium text-stone-400 active:text-stone-700"
                >
                  선택 해제
                </button>
              )}
            </div>
            <div className="grid grid-cols-5 gap-1">
              {CARDIO_ZONE_ORDER.map((zKey) => {
                const style = getCardioZoneStyle(zKey, isDark);
                const isSelected = zone === zKey;
                return (
                  <button
                    key={zKey}
                    type="button"
                    onClick={() => {
                      setZone((prev) => (prev === zKey ? null : zKey));
                      setErrorMsg('');
                    }}
                    className={`py-2 px-0.5 rounded-xl border text-center flex flex-col items-center justify-center gap-1 transition-colors ${
                      isSelected ? 'font-bold shadow-xs' : 'bg-white border-stone-200 text-stone-600'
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
                    <span className="text-[10px] tabular-nums leading-none">{style.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {errorMsg && <p className="text-xs font-semibold text-rose-600">{errorMsg}</p>}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold text-stone-600"
            >
              취소
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-stone-900 text-white text-sm font-semibold"
            >
              {mode === 'add' ? '추가' : '저장'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
