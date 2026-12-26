import React, { useState, useMemo, useRef } from 'react';
import {
  ChevronRight,
  Plus,
  Calendar,
  Palette,
  Check,
  ArrowLeft,
  Pencil,
  Sun,
  Moon,
  RotateCcw,
  Database,
  Download,
  Upload,
  X,
  PersonStanding,
} from 'lucide-react';
import {
  PRESET_PART_COLORS,
  INITIAL_EQUIPMENT_COLORS,
  INITIAL_CARDIO_COLOR,
  INITIAL_BODY_BAR_COLOR,
  DEFAULT_BODY_SETTINGS,
  EQUIPMENT_ORDER,
} from '../constants/tokens';
import {
  getBodyPartHexColor,
  getEquipmentStyle,
  getCardioStyle,
  formatNumber,
} from '../utils/workoutUtils';
import { parseAndValidateBackup } from '../utils/backupUtils';
import {
  WorkoutModeToggle,
  EquipmentBadge,
  ColorPickerModal,
  ConfirmModal,
} from '../components/CommonComponents';
import {
  BodyPartFormModal,
  ExerciseFormModal,
  CardioExerciseFormModal,
} from '../components/SettingsModals';

export default function SettingsView({
  screen,
  onChangeScreen,
  theme,
  onChangeTheme,
  weekStartDay,
  onChangeWeekStartDay,
  bodyParts,
  bodyPartColors,
  equipmentColors,
  cardioColor,
  exercises,
  cardioExercises,
  bodySettings = DEFAULT_BODY_SETTINGS,
  onUpdateBodySettings,
  onAddBodyPart,
  onRenameBodyPart,
  onAddExerciseInSettings,
  onUpdateExercise,
  onAddCardioExercise,
  onUpdateCardioExercise,
  onUpdatePartColor,
  onUpdateEquipmentColor,
  onResetEquipmentColor,
  onUpdateCardioColor,
  onResetCardioColor,
  hasRecords = false,
  onResetAllRecords,
  onExportBackup,
  onRestoreBackup,
}) {
  const isDark = theme === 'dark';
  const cardioStyle = getCardioStyle(cardioColor, isDark);
  const fileInputRef = useRef(null);
  const [manageMode, setManageMode] = useState('strength');
  const [pickerTarget, setPickerTarget] = useState(null);
  const [partModal, setPartModal] = useState(null);
  const [exerciseModal, setExerciseModal] = useState(null);
  const [cardioModal, setCardioModal] = useState(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [pendingImport, setPendingImport] = useState(null);
  const [importError, setImportError] = useState('');

  const handleExportClick = async () => {
    if (isExporting) return;
    setImportError('');
    setIsExporting(true);
    try {
      await onExportBackup?.();
    } finally {
      setIsExporting(false);
    }
  };

  const handleSelectBackupFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setImportError('');
    try {
      const text =
        typeof file.text === 'function'
          ? await file.text()
          : await new Promise((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(String(reader.result || ''));
              reader.onerror = () => reject(new Error('파일을 읽지 못했습니다.'));
              reader.readAsText(file, 'utf-8');
            });

      const result = parseAndValidateBackup(text);
      if (!result.ok) {
        setImportError(result.error);
        return;
      }
      setPendingImport(result);
    } catch {
      setImportError('파일을 읽지 못했습니다. 다시 시도해 주세요.');
    }
  };

  const groupedExercises = useMemo(
    () =>
      bodyParts.map((part) => ({
        part,
        color: getBodyPartHexColor(part, bodyPartColors),
        items: exercises.filter((ex) => ex.bodyPart === part),
      })),
    [bodyParts, bodyPartColors, exercises]
  );

  const nextDefaultPartColor = useMemo(() => {
    const used = new Set(Object.values(bodyPartColors).map((h) => String(h || '').toLowerCase()));
    return (
      PRESET_PART_COLORS.find((c) => !used.has(c.hex.toLowerCase()))?.hex ||
      PRESET_PART_COLORS[0].hex
    );
  }, [bodyPartColors]);

  if (screen === 'main') {
    return (
      <div className="min-h-screen flex flex-col pb-28">
        <header className="px-4 pt-5 pb-3">
          <p className="text-[11px] font-medium text-stone-400 tracking-wide">SETTINGS</p>
          <h1 className="text-xl font-bold text-stone-900 tracking-tight">설정</h1>
        </header>

        <main className="px-4 pt-2 space-y-3 flex-1">
          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden divide-y divide-stone-100">
            <button
              type="button"
              onClick={() => onChangeScreen('partsAndExercises')}
              className="w-full px-4 py-4 flex items-center justify-between gap-3 active:bg-stone-50 text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#FAF9F6] border border-stone-200 flex items-center justify-center shrink-0">
                  <Palette className="w-4 h-4 text-stone-700" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-stone-900">부위 및 종목</p>
                  <p className="text-[11px] text-stone-400 mt-0.5">
                    근력·유산소 종목 편집 및 색상 설정
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-stone-300 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onChangeScreen('body')}
              className="w-full px-4 py-4 flex items-center justify-between gap-3 active:bg-stone-50 text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#FAF9F6] border border-stone-200 flex items-center justify-center shrink-0">
                  <PersonStanding className="w-4 h-4 text-stone-700" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-stone-900">신체 설정</p>
                  <p className="text-[11px] text-stone-400 mt-0.5 truncate">
                    기본 BMR {bodySettings.baseBmr ? `${formatNumber(bodySettings.baseBmr)}kcal` : '미설정'} · 캘린더 바 색상
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span
                  className="w-4 h-1.5 rounded-full"
                  style={{ backgroundColor: bodySettings.barColor || INITIAL_BODY_BAR_COLOR }}
                />
                <ChevronRight className="w-4 h-4 text-stone-300" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => onChangeScreen('display')}
              className="w-full px-4 py-4 flex items-center justify-between gap-3 active:bg-stone-50 text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#FAF9F6] border border-stone-200 flex items-center justify-center shrink-0">
                  {isDark ? (
                    <Moon className="w-4 h-4 text-stone-700" />
                  ) : (
                    <Sun className="w-4 h-4 text-stone-700" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-stone-900">디스플레이</p>
                  <p className="text-[11px] text-stone-400 mt-0.5">
                    {isDark ? '다크 모드' : '라이트 모드'}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-stone-300 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onChangeScreen('calendar')}
              className="w-full px-4 py-4 flex items-center justify-between gap-3 active:bg-stone-50 text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#FAF9F6] border border-stone-200 flex items-center justify-center shrink-0">
                  <Calendar className="w-4 h-4 text-stone-700" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-stone-900">캘린더</p>
                  <p className="text-[11px] text-stone-400 mt-0.5">
                    한 주의 시작 · {weekStartDay === 1 ? '월요일' : '일요일'}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-stone-300 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => {
                setImportError('');
                onChangeScreen('dataManagement');
              }}
              className="w-full px-4 py-4 flex items-center justify-between gap-3 active:bg-stone-50 text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#FAF9F6] border border-stone-200 flex items-center justify-center shrink-0">
                  <Database className="w-4 h-4 text-stone-700" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-stone-900">데이터 관리</p>
                  <p className="text-[11px] text-stone-400 mt-0.5">
                    전체 기록 저장·불러오기 및 초기화
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-stone-300 shrink-0" />
            </button>
          </div>
        </main>
      </div>
    );
  }

  if (screen === 'body') {
    const currentBarColor = bodySettings.barColor || INITIAL_BODY_BAR_COLOR;
    const isBarColorCustomized =
      currentBarColor.toLowerCase() !== INITIAL_BODY_BAR_COLOR.toLowerCase();
    const bmrValueStr =
      bodySettings.baseBmr !== null && bodySettings.baseBmr !== undefined
        ? String(bodySettings.baseBmr)
        : '';

    const handleBmrInputChange = (e) => {
      const digits = e.target.value.replace(/[^0-9]/g, '').slice(0, 5);
      if (digits === '') {
        onUpdateBodySettings?.({ ...bodySettings, baseBmr: null });
        return;
      }
      const parsed = parseInt(digits, 10);
      onUpdateBodySettings?.({
        ...bodySettings,
        baseBmr: Number.isFinite(parsed) && parsed > 0 ? parsed : null,
      });
    };

    return (
      <div className="min-h-screen flex flex-col pb-28">
        <header className="sticky top-0 z-20 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200/80 px-4 py-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeScreen('main')}
            aria-label="설정으로 돌아가기"
            className="p-2 -ml-2 rounded-xl text-stone-600 active:bg-stone-200/60"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-base font-bold text-stone-900">신체 설정</h1>
        </header>

        <main className="px-4 pt-4 space-y-3.5 flex-1">
          <section className="bg-white rounded-2xl border border-stone-200 shadow-sm p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="settings-base-bmr" className="text-sm font-bold text-stone-900">
                기본 BMR
              </label>
              <span className="text-[11px] text-stone-400">자동 저장</span>
            </div>

            <div className="flex items-center gap-2 bg-[#FAF9F6] border border-stone-200 rounded-xl px-3.5 py-2.5 focus-within:border-stone-900 transition-colors">
              <input
                id="settings-base-bmr"
                type="text"
                inputMode="numeric"
                value={bmrValueStr}
                onChange={handleBmrInputChange}
                placeholder="예: 1700"
                className="w-full bg-transparent text-right text-base font-bold text-stone-900 placeholder:text-stone-300 tabular-nums focus:outline-none"
              />
              <span className="text-xs font-semibold text-stone-400 shrink-0">kcal</span>
            </div>

            <p className="text-[11px] text-stone-400 leading-relaxed">
              TEF는 일일 섭취 칼로리의 10%로 자동 합산됩니다.
            </p>
          </section>

          <section className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
            <button
              type="button"
              onClick={() =>
                setPickerTarget({
                  type: 'bodyBar',
                  key: 'bodyBar',
                  title: '신체 기록 바 색상 변경',
                  currentColor: currentBarColor,
                  isCustomized: isBarColorCustomized,
                })
              }
              className="w-full px-4 py-4 flex items-center justify-between gap-3 active:bg-stone-50 text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="w-6 h-6 rounded-full border border-black/10 shrink-0"
                  style={{ backgroundColor: currentBarColor }}
                />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-stone-900">홈 캘린더 신체 기록 바 색상</p>
                  <p className="text-[11px] text-stone-400 mt-0.5">
                    신체 기록이 있는 날짜 칸 하단에 표시
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span
                  className="w-6 h-[3px] rounded-full"
                  style={{ backgroundColor: currentBarColor }}
                />
                <ChevronRight className="w-4 h-4 text-stone-300" />
              </div>
            </button>
          </section>
        </main>

        {pickerTarget?.type === 'bodyBar' && (
          <ColorPickerModal
            title={pickerTarget.title}
            currentColor={pickerTarget.currentColor}
            onClose={() => setPickerTarget(null)}
            onSave={(hex) => onUpdateBodySettings?.({ ...bodySettings, barColor: hex })}
            onReset={
              pickerTarget.isCustomized
                ? () =>
                    onUpdateBodySettings?.({
                      ...bodySettings,
                      barColor: INITIAL_BODY_BAR_COLOR,
                    })
                : undefined
            }
            resetLabel="기본 색상으로 복원"
          />
        )}
      </div>
    );
  }

  if (screen === 'dataManagement') {
    return (
      <div className="min-h-screen flex flex-col pb-28">
        <header className="sticky top-0 z-20 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200/80 px-4 py-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setImportError('');
              onChangeScreen('main');
            }}
            aria-label="설정으로 돌아가기"
            className="p-2 -ml-2 rounded-xl text-stone-600 active:bg-stone-200/60"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-base font-bold text-stone-900">데이터 관리</h1>
        </header>

        <main className="px-4 pt-4 space-y-3 flex-1">
          {importError && (
            <div className="px-3.5 py-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 flex items-start justify-between gap-2">
              <p className="text-xs font-medium leading-relaxed">{importError}</p>
              <button
                type="button"
                onClick={() => setImportError('')}
                aria-label="오류 안내 닫기"
                className="p-0.5 rounded-lg text-rose-600 active:bg-rose-100 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden divide-y divide-stone-100">
            <button
              type="button"
              disabled={isExporting}
              onClick={handleExportClick}
              className="w-full px-4 py-4 flex items-center justify-between gap-3 active:bg-stone-50 text-left disabled:opacity-50"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#FAF9F6] border border-stone-200 flex items-center justify-center shrink-0">
                  <Download className="w-4 h-4 text-stone-700" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-stone-900">
                    {isExporting ? '저장 준비 중...' : '전체 기록 저장'}
                  </p>
                  <p className="text-[11px] text-stone-400 mt-0.5">
                    JSON 백업 파일로 내보내기·공유
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-stone-300 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => {
                setImportError('');
                fileInputRef.current?.click();
              }}
              className="w-full px-4 py-4 flex items-center justify-between gap-3 active:bg-stone-50 text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#FAF9F6] border border-stone-200 flex items-center justify-center shrink-0">
                  <Upload className="w-4 h-4 text-stone-700" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-stone-900">전체 기록 불러오기</p>
                  <p className="text-[11px] text-stone-400 mt-0.5">
                    저장한 JSON 백업 파일에서 복원
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-stone-300 shrink-0" />
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleSelectBackupFile}
              className="hidden"
            />
          </div>

          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
            <button
              type="button"
              disabled={!hasRecords}
              onClick={() => setShowResetConfirm(true)}
              className="w-full px-4 py-4 flex items-center justify-between gap-3 active:bg-rose-50 text-left disabled:opacity-45"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center shrink-0">
                  <RotateCcw className="w-4 h-4 text-rose-600" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-rose-600">전체 기록 초기화</p>
                  <p className="text-[11px] text-stone-400 mt-0.5">
                    {hasRecords
                      ? '모든 근력·유산소·신체 기록 삭제 (종목·루틴·설정 유지)'
                      : '초기화할 기록이 없습니다'}
                  </p>
                </div>
              </div>
            </button>
          </div>

          <p className="text-[11px] text-stone-400 px-1 leading-relaxed">
            백업 파일에는 근력·유산소·신체 기록, 부위·종목, 루틴, 고정 메모 및 앱 설정이 모두 포함됩니다.
          </p>
        </main>

        {pendingImport && (
          <ConfirmModal
            title="전체 기록 불러오기"
            description={`저장 시각: ${pendingImport.summary.exportedAtLabel}\n포함된 기록: 근력 ${pendingImport.summary.strengthSetCount}세트 · 유산소 ${pendingImport.summary.cardioLogCount}건 · 신체 ${pendingImport.summary.bodyLogCount}일\n\n현재 기기의 모든 기록과 설정이 선택한 백업 파일 내용으로 복원됩니다.`}
            confirmLabel="불러오기"
            danger={false}
            onCancel={() => setPendingImport(null)}
            onConfirm={() => {
              const data = pendingImport.data;
              setPendingImport(null);
              onRestoreBackup(data);
            }}
          />
        )}

        {showResetConfirm && (
          <ConfirmModal
            title="전체 기록 초기화"
            description={'저장된 모든 근력·유산소·신체 기록이 삭제됩니다.\n등록한 부위·종목·루틴·고정 메모·기본 BMR·색상 등 설정은 유지됩니다.\n초기화 후에는 복구할 수 없습니다.'}
            confirmLabel="초기화"
            danger
            onCancel={() => setShowResetConfirm(false)}
            onConfirm={() => {
              setShowResetConfirm(false);
              onResetAllRecords();
            }}
          />
        )}
      </div>
    );
  }

  if (screen === 'display') {
    return (
      <div className="min-h-screen flex flex-col pb-28">
        <header className="sticky top-0 z-20 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200/80 px-4 py-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeScreen('main')}
            aria-label="설정으로 돌아가기"
            className="p-2 -ml-2 rounded-xl text-stone-600 active:bg-stone-200/60"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-base font-bold text-stone-900">디스플레이</h1>
        </header>

        <main className="px-4 pt-4 space-y-3 flex-1">
          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden divide-y divide-stone-100">
            <button
              type="button"
              onClick={() => onChangeScreen('displayMode')}
              className="w-full px-4 py-4 flex items-center justify-between gap-3 active:bg-stone-50 text-left"
            >
              <span className="text-sm font-bold text-stone-900">모드 설정</span>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-xs font-medium text-stone-400">
                  {isDark ? '다크 모드' : '라이트 모드'}
                </span>
                <ChevronRight className="w-4 h-4 text-stone-300" />
              </div>
            </button>
          </div>
        </main>
      </div>
    );
  }

  if (screen === 'displayMode') {
    const displayOptions = [
      { key: 'light', label: '라이트 모드', sub: '기본', icon: Sun },
      { key: 'dark', label: '다크 모드', sub: '어두운 화면', icon: Moon },
    ];

    return (
      <div className="min-h-screen flex flex-col pb-28">
        <header className="sticky top-0 z-20 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200/80 px-4 py-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeScreen('display')}
            aria-label="디스플레이로 돌아가기"
            className="p-2 -ml-2 rounded-xl text-stone-600 active:bg-stone-200/60"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-base font-bold text-stone-900">모드 설정</h1>
        </header>

        <main className="px-4 pt-4 space-y-3 flex-1">
          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden divide-y divide-stone-100">
            {displayOptions.map((opt) => {
              const IconComp = opt.icon;
              const isSelected = theme === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => {
                    onChangeTheme(opt.key);
                    onChangeScreen('display');
                  }}
                  className="w-full px-4 py-4 flex items-center justify-between gap-3 active:bg-stone-50 text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#FAF9F6] border border-stone-200 flex items-center justify-center shrink-0">
                      <IconComp className="w-4 h-4 text-stone-700" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-stone-900">{opt.label}</p>
                      <p className="text-[11px] text-stone-400 mt-0.5">{opt.sub}</p>
                    </div>
                  </div>
                  <div
                    className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'bg-stone-900 border-stone-900 text-white'
                        : 'border-stone-300 bg-transparent'
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3" strokeWidth={3} />}
                  </div>
                </button>
              );
            })}
          </div>
        </main>
      </div>
    );
  }

  if (screen === 'calendar') {
    return (
      <div className="min-h-screen flex flex-col pb-28">
        <header className="sticky top-0 z-20 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200/80 px-4 py-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeScreen('main')}
            aria-label="설정으로 돌아가기"
            className="p-2 -ml-2 rounded-xl text-stone-600 active:bg-stone-200/60"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-base font-bold text-stone-900">캘린더</h1>
        </header>

        <main className="px-4 pt-4 space-y-3 flex-1">
          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden divide-y divide-stone-100">
            <button
              type="button"
              onClick={() => onChangeScreen('calendarWeekStart')}
              className="w-full px-4 py-4 flex items-center justify-between gap-3 active:bg-stone-50 text-left"
            >
              <span className="text-sm font-bold text-stone-900">한 주의 시작</span>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-xs font-medium text-stone-400">
                  {weekStartDay === 1 ? '월요일' : '일요일'}
                </span>
                <ChevronRight className="w-4 h-4 text-stone-300" />
              </div>
            </button>
          </div>
        </main>
      </div>
    );
  }

  if (screen === 'calendarWeekStart') {
    const startDayOptions = [
      { value: 1, label: '월요일', sub: '기본' },
      { value: 0, label: '일요일', sub: '일요일 시작' },
    ];

    return (
      <div className="min-h-screen flex flex-col pb-28">
        <header className="sticky top-0 z-20 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200/80 px-4 py-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeScreen('calendar')}
            aria-label="캘린더로 돌아가기"
            className="p-2 -ml-2 rounded-xl text-stone-600 active:bg-stone-200/60"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-base font-bold text-stone-900">한 주의 시작</h1>
        </header>

        <main className="px-4 pt-4 space-y-3 flex-1">
          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden divide-y divide-stone-100">
            {startDayOptions.map((opt) => {
              const isSelected = weekStartDay === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onChangeWeekStartDay(opt.value);
                    onChangeScreen('calendar');
                  }}
                  className="w-full px-4 py-4 flex items-center justify-between gap-3 active:bg-stone-50 text-left"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-stone-900">{opt.label}</p>
                    <p className="text-[11px] text-stone-400 mt-0.5">{opt.sub}</p>
                  </div>
                  <div
                    className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'bg-stone-900 border-stone-900 text-white'
                        : 'border-stone-300 bg-transparent'
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3" strokeWidth={3} />}
                  </div>
                </button>
              );
            })}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col pb-28">
      <header className="sticky top-0 z-20 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200/80 px-4 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeScreen('main')}
            aria-label="설정으로 돌아가기"
            className="p-2 -ml-2 rounded-xl text-stone-600 active:bg-stone-200/60"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-base font-bold text-stone-900">부위 및 종목</h1>
        </div>

        <button
          type="button"
          onClick={() => {
            if (manageMode === 'strength') {
              setPartModal({ mode: 'add', initialName: '', initialColor: nextDefaultPartColor });
            } else {
              setCardioModal({ mode: 'add', initialExercise: null });
            }
          }}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-stone-900 text-white text-xs font-bold active:bg-stone-800 shrink-0"
        >
          <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
          <span>{manageMode === 'strength' ? '부위 추가' : '종목 추가'}</span>
        </button>
      </header>

      <div className="px-4 pt-4">
        <WorkoutModeToggle mode={manageMode} onChange={setManageMode} />
      </div>

      <main className="px-4 pt-4 space-y-4 flex-1">
        {manageMode === 'strength' ? (
          <>
            {groupedExercises.map(({ part, color, items }) => (
              <section
                key={part}
                className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden"
              >
                <div className="px-3 py-2.5 bg-[#FAF9F6] border-b border-stone-100 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() =>
                        setPickerTarget({
                          type: 'part',
                          key: part,
                          title: `${part} 색상 변경`,
                          currentColor: color,
                        })
                      }
                      aria-label={`${part} 색상 편집`}
                      className="p-1.5 -ml-1 rounded-xl active:bg-stone-200/70 shrink-0"
                    >
                      <span
                        className="block w-6 h-6 rounded-full border border-black/10"
                        style={{ backgroundColor: color }}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setPartModal({ mode: 'edit', initialName: part, initialColor: color })
                      }
                      aria-label={`${part} 이름 편집`}
                      className="flex-1 min-w-0 py-1 px-1.5 rounded-xl text-left flex items-center gap-1.5 active:bg-stone-200/60"
                    >
                      <span className="text-sm font-bold text-stone-900 truncate">{part}</span>
                      <span className="text-[11px] font-medium text-stone-400 tabular-nums shrink-0">
                        {items.length}
                      </span>
                      <Pencil className="w-3 h-3 text-stone-300 shrink-0" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setExerciseModal({
                        mode: 'add',
                        initialExercise: {
                          bodyPart: part,
                          name: '',
                          equipment: 'dumbbell',
                          machineBrand: '',
                        },
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-stone-200 text-[11px] font-bold text-stone-700 active:bg-stone-100 shrink-0"
                  >
                    <Plus className="w-3 h-3" strokeWidth={2.5} />
                    <span>종목</span>
                  </button>
                </div>

                {items.length === 0 ? (
                  <div className="px-4 py-3.5 text-xs text-stone-400">등록된 종목이 없습니다.</div>
                ) : (
                  <div className="divide-y divide-stone-100">
                    {items.map((ex) => {
                      const eqStyle = getEquipmentStyle(ex.equipment, equipmentColors, isDark);
                      return (
                        <button
                          key={ex.id}
                          type="button"
                          onClick={() => setExerciseModal({ mode: 'edit', initialExercise: ex })}
                          aria-label={`${ex.name} 편집`}
                          className="w-full px-4 py-3 text-left flex items-center justify-between gap-2 active:bg-stone-50"
                        >
                          <div className="min-w-0 flex items-center gap-1.5 flex-wrap">
                            <span className="text-sm font-semibold text-stone-900 truncate">
                              {ex.name}
                            </span>
                            <EquipmentBadge
                              equipment={ex.equipment}
                              machineBrand={ex.machineBrand}
                              colorStyle={eqStyle}
                              compact
                            />
                          </div>
                          <Pencil className="w-3.5 h-3.5 text-stone-300 shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            ))}

            <section className="space-y-2 pt-2">
              <h2 className="text-xs font-bold text-stone-500 px-1">장비 색상</h2>
              <div className="grid grid-cols-2 gap-2">
                {EQUIPMENT_ORDER.map((eqKey) => {
                  const style = getEquipmentStyle(eqKey, equipmentColors, isDark);
                  const defaultHex = INITIAL_EQUIPMENT_COLORS[eqKey];
                  const isCustomized = style.dotHex.toLowerCase() !== defaultHex.toLowerCase();
                  return (
                    <button
                      key={eqKey}
                      type="button"
                      onClick={() =>
                        setPickerTarget({
                          type: 'equipment',
                          key: eqKey,
                          title: `${style.label} 색상 변경`,
                          currentColor: style.dotHex,
                          isCustomized,
                        })
                      }
                      className="bg-white rounded-xl border border-stone-200 px-3 py-2.5 flex items-center justify-between gap-2 active:bg-stone-50 text-left"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-5 h-5 rounded-full border border-black/10 shrink-0"
                          style={{ backgroundColor: style.dotHex }}
                        />
                        <span className="text-xs font-bold text-stone-800">{style.label}</span>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-stone-300 shrink-0" />
                    </button>
                  );
                })}
              </div>
            </section>
          </>
        ) : (
          <>
            <section className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
              <button
                type="button"
                onClick={() =>
                  setPickerTarget({
                    type: 'cardio',
                    key: 'cardio',
                    title: '유산소 대표 색상 변경',
                    currentColor: cardioStyle.dotHex,
                    isCustomized:
                      cardioStyle.dotHex.toLowerCase() !== INITIAL_CARDIO_COLOR.toLowerCase(),
                  })
                }
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 active:bg-stone-50 text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-6 h-6 rounded-full border border-black/10 shrink-0"
                    style={{ backgroundColor: cardioStyle.dotHex }}
                  />
                  <div>
                    <p className="text-sm font-bold text-stone-900">유산소 대표 색상</p>
                    <p className="text-[11px] text-stone-400">달력 도트·분석 그래프에 적용</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-stone-300 shrink-0" />
              </button>
            </section>

            <section className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden divide-y divide-stone-100">
              {cardioExercises.length === 0 ? (
                <div className="px-4 py-6 text-center text-xs text-stone-400">
                  등록된 유산소 종목이 없습니다.
                </div>
              ) : (
                cardioExercises.map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => setCardioModal({ mode: 'edit', initialExercise: ex })}
                    className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-2 active:bg-stone-50"
                  >
                    <span className="text-sm font-semibold text-stone-900 truncate">{ex.name}</span>
                    <Pencil className="w-3.5 h-3.5 text-stone-300 shrink-0" />
                  </button>
                ))
              )}
            </section>
          </>
        )}
      </main>

      {pickerTarget && (
        <ColorPickerModal
          title={pickerTarget.title}
          currentColor={pickerTarget.currentColor}
          onClose={() => setPickerTarget(null)}
          onSave={(hex) => {
            if (pickerTarget.type === 'part') onUpdatePartColor(pickerTarget.key, hex);
            else if (pickerTarget.type === 'equipment')
              onUpdateEquipmentColor(pickerTarget.key, hex);
            else if (pickerTarget.type === 'cardio') onUpdateCardioColor(hex);
          }}
          onReset={
            pickerTarget.type === 'equipment' && pickerTarget.isCustomized
              ? () => onResetEquipmentColor(pickerTarget.key)
              : pickerTarget.type === 'cardio' && pickerTarget.isCustomized
              ? () => onResetCardioColor()
              : undefined
          }
          resetLabel="기본 색상으로 복원"
        />
      )}

      {partModal && (
        <BodyPartFormModal
          mode={partModal.mode}
          initialName={partModal.initialName}
          initialColor={partModal.initialColor}
          existingParts={bodyParts}
          onClose={() => setPartModal(null)}
          onSubmit={({ name, color }) => {
            if (partModal.mode === 'add') onAddBodyPart(name, color);
            else onRenameBodyPart(partModal.initialName, name);
          }}
        />
      )}

      {exerciseModal && (
        <ExerciseFormModal
          mode={exerciseModal.mode}
          initialExercise={exerciseModal.initialExercise}
          bodyParts={bodyParts}
          bodyPartColors={bodyPartColors}
          equipmentColors={equipmentColors}
          isDark={isDark}
          exercises={exercises}
          onClose={() => setExerciseModal(null)}
          onSubmit={(payload) => {
            if (exerciseModal.mode === 'add') onAddExerciseInSettings(payload);
            else onUpdateExercise(exerciseModal.initialExercise.id, payload);
          }}
        />
      )}

      {cardioModal && (
        <CardioExerciseFormModal
          mode={cardioModal.mode}
          initialExercise={cardioModal.initialExercise}
          cardioExercises={cardioExercises}
          onClose={() => setCardioModal(null)}
          onSubmit={(name) => {
            if (cardioModal.mode === 'add') onAddCardioExercise(name);
            else onUpdateCardioExercise(cardioModal.initialExercise.id, name);
          }}
        />
      )}
    </div>
  );
}
