// ============================================================================
// 초기 샘플 데이터
// ============================================================================

export const INITIAL_BODY_PARTS = ['가슴', '등', '하체', '어깨', '팔'];

export const INITIAL_PART_COLORS = {
  가슴: '#E11D48',
  등: '#2563EB',
  하체: '#059669',
  어깨: '#7C3AED',
  팔: '#D97706',
};

export const INITIAL_EXERCISES = [
  { id: 'ex_bench_bar', bodyPart: '가슴', name: '벤치프레스', equipment: 'barbell', machineBrand: '' },
  { id: 'ex_bench_db', bodyPart: '가슴', name: '벤치프레스', equipment: 'dumbbell', machineBrand: '' },
  { id: 'ex_incline_mc', bodyPart: '가슴', name: '인클라인 프레스', equipment: 'machine', machineBrand: '해머스트렝스' },
  { id: 'ex_dips_bw', bodyPart: '가슴', name: '딥스', equipment: 'bodyweight', machineBrand: '' },
  { id: 'ex_lat_mc', bodyPart: '등', name: '랫풀다운', equipment: 'machine', machineBrand: '라이프피트니스' },
  { id: 'ex_row_bar', bodyPart: '등', name: '바벨 로우', equipment: 'barbell', machineBrand: '' },
  { id: 'ex_pullup_bw', bodyPart: '등', name: '풀업', equipment: 'bodyweight', machineBrand: '' },
  { id: 'ex_squat_bar', bodyPart: '하체', name: '스쿼트', equipment: 'barbell', machineBrand: '' },
  { id: 'ex_legpress_mc', bodyPart: '하체', name: '레그프레스', equipment: 'machine', machineBrand: '사이벡스' },
  { id: 'ex_ohp_bar', bodyPart: '어깨', name: '오버헤드프레스', equipment: 'barbell', machineBrand: '' },
  { id: 'ex_lateral_db', bodyPart: '어깨', name: '사이드 레터럴 레이즈', equipment: 'dumbbell', machineBrand: '' },
  { id: 'ex_curl_db', bodyPart: '팔', name: '덤벨 컬', equipment: 'dumbbell', machineBrand: '' },
];

export const INITIAL_SETS = [
  { id: 's0_1', date: '2026-11-15', exerciseId: 'ex_bench_bar', setOrder: 1, weight: 60, reps: 10, memo: '손목 중립 유지하면서 궤적 점검' },
  { id: 's0_2', date: '2026-11-15', exerciseId: 'ex_bench_bar', setOrder: 2, weight: 72.5, reps: 8, memo: '하단 바운스 없이 컨트롤' },
  { id: 's0_3', date: '2026-11-15', exerciseId: 'ex_dips_bw', setOrder: 1, weight: 0, reps: 11, memo: '어깨 전면 자극 안 오게 각도 유지' },
  { id: 's0_4', date: '2026-11-18', exerciseId: 'ex_lat_mc', setOrder: 1, weight: 45, reps: 12, memo: '견갑 먼저 아래로 누르고 당기기' },
  { id: 's0_5', date: '2026-11-18', exerciseId: 'ex_lat_mc', setOrder: 2, weight: 50, reps: 10, memo: '' },
  { id: 's0_6', date: '2026-11-20', exerciseId: 'ex_squat_bar', setOrder: 1, weight: 75, reps: 8, memo: '호흡 크게 마시고 복압 단단히' },
  { id: 's0_7', date: '2026-11-20', exerciseId: 'ex_squat_bar', setOrder: 2, weight: 85, reps: 6, memo: '' },
  { id: 's1', date: '2026-12-08', exerciseId: 'ex_bench_bar', setOrder: 1, weight: 60, reps: 10, memo: '웜업 겸 견갑 패킹 확인' },
  { id: 's2', date: '2026-12-08', exerciseId: 'ex_bench_bar', setOrder: 2, weight: 75, reps: 8, memo: '' },
  { id: 's3', date: '2026-12-08', exerciseId: 'ex_bench_bar', setOrder: 3, weight: 75, reps: 7, memo: '하단에서 반동 조금 줄이기' },
  { id: 's4', date: '2026-12-08', exerciseId: 'ex_dips_bw', setOrder: 1, weight: 0, reps: 12, memo: '상체 살짝 숙이기' },
  { id: 's5', date: '2026-12-08', exerciseId: 'ex_dips_bw', setOrder: 2, weight: 0, reps: 10, memo: '' },
  { id: 's6', date: '2026-12-10', exerciseId: 'ex_lat_mc', setOrder: 1, weight: 50, reps: 12, memo: '승모근 힘 빼기 집중' },
  { id: 's7', date: '2026-12-10', exerciseId: 'ex_lat_mc', setOrder: 2, weight: 55, reps: 10, memo: '' },
  { id: 's8', date: '2026-12-10', exerciseId: 'ex_lat_mc', setOrder: 3, weight: 55, reps: 9, memo: '마지막 2개 팔로 당긴 느낌' },
  { id: 's9', date: '2026-12-10', exerciseId: 'ex_pullup_bw', setOrder: 1, weight: 0, reps: 8, memo: '' },
  { id: 's10', date: '2026-12-10', exerciseId: 'ex_pullup_bw', setOrder: 2, weight: 0, reps: 7, memo: '이완 끝까지 천천히' },
  { id: 's11', date: '2026-12-12', exerciseId: 'ex_squat_bar', setOrder: 1, weight: 80, reps: 8, memo: '발바닥 삼각대 접지 유지' },
  { id: 's12', date: '2026-12-12', exerciseId: 'ex_squat_bar', setOrder: 2, weight: 90, reps: 6, memo: '' },
  { id: 's13', date: '2026-12-12', exerciseId: 'ex_squat_bar', setOrder: 3, weight: 90, reps: 6, memo: '올라올 때 무릎 안으로 안 모이게' },
  { id: 's14', date: '2026-12-12', exerciseId: 'ex_legpress_mc', setOrder: 1, weight: 140, reps: 12, memo: '' },
  { id: 's15', date: '2026-12-12', exerciseId: 'ex_legpress_mc', setOrder: 2, weight: 160, reps: 10, memo: '발 위치 한 칸 높임' },
  { id: 's16', date: '2026-12-14', exerciseId: 'ex_bench_bar', setOrder: 1, weight: 65, reps: 10, memo: '' },
  { id: 's17', date: '2026-12-14', exerciseId: 'ex_bench_bar', setOrder: 2, weight: 80, reps: 6, memo: '팔꿈치 너무 벌리지 않기' },
  { id: 's18', date: '2026-12-14', exerciseId: 'ex_bench_bar', setOrder: 3, weight: 80, reps: 5, memo: '바 경로 수직보다 살짝 사선' },
  { id: 's19', date: '2026-12-14', exerciseId: 'ex_bench_db', setOrder: 1, weight: 26, reps: 10, memo: '하단 이완 1초 정지' },
  { id: 's20', date: '2026-12-14', exerciseId: 'ex_bench_db', setOrder: 2, weight: 28, reps: 8, memo: '' },
  { id: 's21', date: '2026-12-14', exerciseId: 'ex_ohp_bar', setOrder: 1, weight: 40, reps: 8, memo: '복압 유지' },
  { id: 's22', date: '2026-12-14', exerciseId: 'ex_ohp_bar', setOrder: 2, weight: 40, reps: 7, memo: '' },
  { id: 's23', date: '2026-12-16', exerciseId: 'ex_lat_mc', setOrder: 1, weight: 55, reps: 12, memo: '가슴 먼저 열면서 내리기' },
  { id: 's24', date: '2026-12-16', exerciseId: 'ex_lat_mc', setOrder: 2, weight: 60, reps: 10, memo: '마지막 세트 오른쪽 광배 자극 좋음' },
  { id: 's25', date: '2026-12-16', exerciseId: 'ex_lat_mc', setOrder: 3, weight: 60, reps: 8, memo: '' },
  { id: 's26', date: '2026-12-16', exerciseId: 'ex_row_bar', setOrder: 1, weight: 60, reps: 10, memo: '' },
  { id: 's27', date: '2026-12-16', exerciseId: 'ex_row_bar', setOrder: 2, weight: 65, reps: 8, memo: '허리 각도 들리지 않게 고정' },
  { id: 's28', date: '2026-12-16', exerciseId: 'ex_curl_db', setOrder: 1, weight: 10, reps: 12, memo: '손목 안 꺾이게 주의' },
  { id: 's29', date: '2026-12-16', exerciseId: 'ex_curl_db', setOrder: 2, weight: 12, reps: 10, memo: '' },
  { id: 's30', date: '2026-12-18', exerciseId: 'ex_squat_bar', setOrder: 1, weight: 85, reps: 8, memo: '' },
  { id: 's31', date: '2026-12-18', exerciseId: 'ex_squat_bar', setOrder: 2, weight: 95, reps: 5, memo: '코어 더 단단히 잡고 내려가기' },
  { id: 's32', date: '2026-12-18', exerciseId: 'ex_squat_bar', setOrder: 3, weight: 95, reps: 5, memo: '' },
  { id: 's33', date: '2026-12-18', exerciseId: 'ex_legpress_mc', setOrder: 1, weight: 160, reps: 12, memo: '' },
  { id: 's34', date: '2026-12-18', exerciseId: 'ex_legpress_mc', setOrder: 2, weight: 180, reps: 10, memo: '엉덩이 안 뜨는 깊이까지만' },
  { id: 's35', date: '2026-12-19', exerciseId: 'ex_bench_bar', setOrder: 1, weight: 60, reps: 10, memo: '가볍게 신경계 활성화' },
  { id: 's36', date: '2026-12-19', exerciseId: 'ex_bench_bar', setOrder: 2, weight: 80, reps: 6, memo: '' },
  { id: 's37', date: '2026-12-19', exerciseId: 'ex_bench_bar', setOrder: 3, weight: 82.5, reps: 5, memo: '마지막 렙에서 오른쪽 어깨 살짝 뜸 → 힘 빼고 다시' },
  { id: 's38', date: '2026-12-19', exerciseId: 'ex_bench_bar', setOrder: 4, weight: 70, reps: 9, memo: '하단 1초 멈춤 후 수축 집중' },
  { id: 's39', date: '2026-12-19', exerciseId: 'ex_incline_mc', setOrder: 1, weight: 50, reps: 12, memo: '의자 높이 3번 세팅이 윗가슴 잘 먹음' },
  { id: 's40', date: '2026-12-19', exerciseId: 'ex_incline_mc', setOrder: 2, weight: 55, reps: 10, memo: '' },
  { id: 's41', date: '2026-12-19', exerciseId: 'ex_dips_bw', setOrder: 1, weight: 0, reps: 14, memo: '어깨 으쓱 주의' },
  { id: 's42', date: '2026-12-19', exerciseId: 'ex_dips_bw', setOrder: 2, weight: 0, reps: 12, memo: '' },
  { id: 's43', date: '2026-12-19', exerciseId: 'ex_ohp_bar', setOrder: 1, weight: 42.5, reps: 8, memo: '엉덩이 힘 주고 흔들림 잡기' },
  { id: 's44', date: '2026-12-19', exerciseId: 'ex_ohp_bar', setOrder: 2, weight: 42.5, reps: 6, memo: '' },
];

export const INITIAL_PINNED_MEMOS = {
  ex_bench_bar:
    '그립 너비: 바벨 널링 안쪽 검지 마디 기준\n어깨 뜨지 않도록 견갑 하강/후인 먼저 고정하기',
  ex_lat_mc:
    '의자 핀: 4번\n손가락 고리만 걸고 팔꿈치를 아래로 누르는 느낌으로 당기기',
};

export const INITIAL_CARDIO_EXERCISES = [
  { id: 'cardio_treadmill', name: '트레드밀' },
  { id: 'cardio_stairmaster', name: '천국의 계단' },
  { id: 'cardio_cycle', name: '실내 사이클' },
  { id: 'cardio_run', name: '야외 러닝' },
];

export const INITIAL_CARDIO_LOGS = [
  { id: 'c0_1', date: '2026-11-18', exerciseId: 'cardio_treadmill', durationMinutes: 35, distanceKm: 3.2, avgHr: 138, calories: 290, memo: '경사 5 / 속도 5.5 빠르게 걷기' },
  { id: 'c1', date: '2026-12-10', exerciseId: 'cardio_cycle', durationMinutes: 40, distanceKm: 14.5, avgHr: 132, calories: 320, memo: '기어 7 유지, 무릎 안쪽 안 쏠리게' },
  { id: 'c2', date: '2026-12-14', exerciseId: 'cardio_stairmaster', durationMinutes: 25, distanceKm: null, avgHr: 152, calories: 265, memo: '레벨 6~7, 손잡이 잡지 않기' },
  { id: 'c3', date: '2026-12-18', exerciseId: 'cardio_treadmill', durationMinutes: 65, distanceKm: 6.2, avgHr: 146, calories: 540, memo: '초반 10분 워밍업 후 속도 7.5' },
  { id: 'c4', date: '2026-12-19', exerciseId: 'cardio_stairmaster', durationMinutes: 30, distanceKm: null, avgHr: 154, calories: 310, memo: '마지막 5분 레벨 8' },
  { id: 'c5', date: '2026-12-19', exerciseId: 'cardio_run', durationMinutes: 45, distanceKm: 7.1, avgHr: 158, calories: 490, memo: '찬 바람 때문에 초반 1km 천천히' },
];

export const INITIAL_CARDIO_PINNED_MEMOS = {
  cardio_stairmaster: '손잡이 잡지 않고 허리 중립 유지\n거리 측정 불가 종목이라 거리 X 처리',
  cardio_treadmill: '기본 세팅: 경사 3~6, 속도 5.5~6.0',
};

export const INITIAL_CARDIO_FIELD_PREFS = {
  cardio_stairmaster: { duration: true, distance: false, avgHr: true, calories: true },
};

export const INITIAL_WEEKLY_ROUTINES = {
  0: [],
  1: [
    { id: 'ri_m1', type: 'strength', exerciseId: 'ex_bench_bar', targetSets: 4, targetReps: 8 },
    { id: 'ri_m2', type: 'strength', exerciseId: 'ex_incline_mc', targetSets: 3, targetReps: 10 },
    { id: 'ri_m3', type: 'strength', exerciseId: 'ex_dips_bw', targetSets: 3, targetReps: 12 },
    { id: 'ri_m4', type: 'cardio', exerciseId: 'cardio_treadmill', targetDurationMinutes: 30 },
  ],
  2: [
    { id: 'ri_t1', type: 'strength', exerciseId: 'ex_lat_mc', targetSets: 4, targetReps: 10 },
    { id: 'ri_t2', type: 'strength', exerciseId: 'ex_row_bar', targetSets: 3, targetReps: 8 },
    { id: 'ri_t3', type: 'strength', exerciseId: 'ex_curl_db', targetSets: 3, targetReps: 12 },
  ],
  3: [
    { id: 'ri_w1', type: 'cardio', exerciseId: 'cardio_stairmaster', targetDurationMinutes: 30 },
  ],
  4: [
    { id: 'ri_th1', type: 'strength', exerciseId: 'ex_squat_bar', targetSets: 4, targetReps: 6 },
    { id: 'ri_th2', type: 'strength', exerciseId: 'ex_legpress_mc', targetSets: 3, targetReps: 12 },
  ],
  5: [
    { id: 'ri_f1', type: 'strength', exerciseId: 'ex_ohp_bar', targetSets: 4, targetReps: 8 },
    { id: 'ri_f2', type: 'strength', exerciseId: 'ex_lateral_db', targetSets: 4, targetReps: 15 },
    { id: 'ri_f3', type: 'cardio', exerciseId: 'cardio_run', targetDurationMinutes: 40 },
  ],
  6: [],
};

export const INITIAL_SAVED_ROUTINES = [
  {
    id: 'sr_weekly_default',
    name: '주 5회 기본 분할',
    days: {
      0: [],
      1: [
        { id: 'sri_m1', type: 'strength', exerciseId: 'ex_bench_bar', targetSets: 4, targetReps: 8 },
        { id: 'sri_m2', type: 'strength', exerciseId: 'ex_incline_mc', targetSets: 3, targetReps: 10 },
        { id: 'sri_m3', type: 'strength', exerciseId: 'ex_dips_bw', targetSets: 3, targetReps: 12 },
        { id: 'sri_m4', type: 'cardio', exerciseId: 'cardio_treadmill', targetDurationMinutes: 30 },
      ],
      2: [
        { id: 'sri_t1', type: 'strength', exerciseId: 'ex_lat_mc', targetSets: 4, targetReps: 10 },
        { id: 'sri_t2', type: 'strength', exerciseId: 'ex_row_bar', targetSets: 3, targetReps: 8 },
        { id: 'sri_t3', type: 'strength', exerciseId: 'ex_curl_db', targetSets: 3, targetReps: 12 },
      ],
      3: [
        { id: 'sri_w1', type: 'cardio', exerciseId: 'cardio_stairmaster', targetDurationMinutes: 30 },
      ],
      4: [
        { id: 'sri_th1', type: 'strength', exerciseId: 'ex_squat_bar', targetSets: 4, targetReps: 6 },
        { id: 'sri_th2', type: 'strength', exerciseId: 'ex_legpress_mc', targetSets: 3, targetReps: 12 },
      ],
      5: [
        { id: 'sri_f1', type: 'strength', exerciseId: 'ex_ohp_bar', targetSets: 4, targetReps: 8 },
        { id: 'sri_f2', type: 'strength', exerciseId: 'ex_lateral_db', targetSets: 4, targetReps: 15 },
        { id: 'sri_f3', type: 'cardio', exerciseId: 'cardio_run', targetDurationMinutes: 40 },
      ],
      6: [],
    },
  },
];
