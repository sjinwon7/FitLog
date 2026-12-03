import React, { useState, useEffect, useMemo, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  signInWithCustomToken,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  collection,
  writeBatch,
} from 'firebase/firestore';
import {
  Calendar as CalendarIcon,
  PlusCircle,
  BarChart3,
  Dumbbell,
  Flag,
  Mountain,
  ChevronLeft,
  ChevronRight,
  Clock,
  Check,
  Trash2,
  Plus,
  Trophy,
  MapPin,
  Sun,
  Play,
  Square,
  Timer,
  ChevronDown,
  ChevronUp,
  BookmarkCheck,
  Search,
  Edit3,
  X,
  Users,
  Navigation,
  Share2,
  Copy,
  LogOut,
  Mail,
  Lock,
  UserPlus,
  ArrowUp,
  ArrowDown,
  Moon,
  ArrowLeft,
  RefreshCw,
  ShieldCheck,
  Cloud,
} from 'lucide-react';

// ============================================================================
// 1. 클라우드 DB(Firebase) & 국토교통부 브이월드(V-World) 초기화
// ============================================================================
const firebaseConfig = {
  apiKey: "AIzaSyB4UtvS2QOU8QzXkunNjWS2oy0lH2fbCtY",
  authDomain: "fitlog-9fb21.firebaseapp.com",
  projectId: "fitlog-9fb21",
  storageBucket: "fitlog-9fb21.firebasestorage.app",
  messagingSenderId: "609124363783",
  appId: "1:609124363783:web:a1a5e7e474fda0fdfec4a2",
  measurementId: "G-1DXRBHK0H3",
};
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'fitlog-prod';

// 국토교통부 브이월드(V-World) 무료 오픈API 인증키 (vworld.kr 에서 무료 발급 후 교체)
const VWORLD_API_KEY = '57E64035-2E59-4055-9104-41427D710B73';

function FitLogLogo({ size = 36 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
    >
      <defs>
        <linearGradient id="fitlogGrad" x1="0" y1="0" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="52%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#F97316" />
        </linearGradient>
      </defs>
      <rect width="44" height="44" rx="13" fill="url(#fitlogGrad)" />
      <path
        d="M9 28L16.5 18.5L22 24L29.5 14L35 28H9Z"
        fill="white"
        fillOpacity="0.22"
      />
      <path
        d="M11 26.5L17.2 19L22.2 23.5L29.2 14.5L33.5 21"
        stroke="white"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="33.5" cy="14.5" r="2.6" fill="#FDE047" />
    </svg>
  );
}

// ============================================================================
// 2. 실제 스포츠 레전드 & 국가대표 검증된 운동 명언 50선
// ============================================================================
const ATHLETE_QUOTES = [
  { text: '나는 9,000번 이상 슛을 놓쳤고, 300번 가까이 졌다. 내가 성공한 이유는 계속 실패했기 때문이다.', author: '마이클 조던' },
  { text: '훈련의 모든 순간이 싫었지만, "포기하지 마라. 지금 고통받고 남은 인생을 챔피언으로 살아라"라고 말했다.', author: '무하마드 알리' },
  { text: '어제보다 나아지려는 집착이 평범함과 위대함을 가른다.', author: '코비 브라이언트' },
  { text: '재능은 게임을 이기게 하지만, 팀워크와 꾸준함은 챔피언십을 만든다.', author: '마이클 조던' },
  { text: '오늘의 땀방울은 내일의 자신감이 된다.', author: '손흥민' },
  { text: '무슨 생각을 해, 그냥 하는 거지.', author: '김연아' },
  { text: '가장 어려운 점은 연습하기로 마음먹는 것이고, 그다음은 매일 반복하는 것이다.', author: '타이거 우즈' },
  { text: '한계는 두려움처럼 종종 환상에 불과하다.', author: '마이클 조던' },
  { text: '몸이 안 된다고 말할 때, 정신이 "한 번 더"라고 말하게 하라.', author: '아놀드 슈워제네거' },
  { text: '승리는 가장 끈기 있는 사람에게 돌아간다.', author: '라파엘 나달' },
  { text: '성공은 우연이 아니다. 노력, 인내, 배움, 그리고 무엇보다 자신이 하는 일에 대한 사랑이다.', author: '펠레' },
  { text: '산 정상에 오르는 유일한 방법은 한 걸음씩 내딛는 것이다.', author: '에드먼드 힐러리' },
  { text: '골프는 내일의 샷을 위해 오늘의 실수를 잊는 운동이다.', author: '벤 호건' },
  { text: '남들이 쉴 때 움직이는 사람이 결국 원하는 곳에 도착한다.', author: '크리스티아누 호날두' },
  { text: '완벽함을 추구할 수는 없지만, 매일 조금씩 더 강해질 수는 있다.', author: '르브론 제임스' },
  { text: '기록은 깨지기 위해 존재하며, 어제의 나는 오늘 넘어야 할 첫 번째 상대다.', author: '우사인 볼트' },
  { text: '작은 습관이 쌓여 거대한 변화를 만든다. 오늘의 한 세트를 소중히 하라.', author: '로저 페더러' },
  { text: '불가능은 사실이 아니라 하나의 의견일 뿐이다.', author: '무하마드 알리' },
  { text: '내가 더 열심히 연습할수록, 나에게 더 많은 행운이 찾아왔다.', author: '게리 플레이어' },
  { text: '두려움은 한계를 만들고, 용기는 새로운 길을 연다.', author: '세레나 윌리엄스' },
  { text: '땀은 절대 배신하지 않는다.', author: '박지성' },
  { text: '오늘 걷지 않으면 내일은 뛰어야 한다.', author: '카를레스 푸욜' },
  { text: '챔피언은 체육관에서 만들어진다. 그들 안의 열망, 꿈, 비전으로부터 탄생한다.', author: '무하마드 알리' },
  { text: '시도조차 하지 않은 슛은 100% 빗나간다.', author: '웨인 그레츠키' },
  { text: '내가 통제할 수 있는 것에 집중하라. 그것은 바로 나의 노력과 태도다.', author: '스테판 커리' },
  { text: '어려운 길일수록 정상에 올랐을 때의 풍경이 아름답다.', author: '라인홀트 메스너' },
  { text: '골프에서 가장 중요한 거리는 두 귀 사이의 6인치(멘탈)다.', author: '바비 존스' },
  { text: '포기하고 싶을 때, 왜 시작했는지를 떠올려라.', author: '유승민' },
  { text: '산은 정복하는 대상이 아니라, 그 품에서 나를 돌아보는 곳이다.', author: '엄홍길' },
  { text: '꾸준함은 평범한 사람을 비범하게 만드는 가장 강력한 무기다.', author: '알렉스 퍼거슨' },
  { text: '운동은 몸을 바꾸기 전에 먼저 마음을 단단하게 만든다.', author: '리치 프로닝' },
  { text: '결과는 거짓말을 하지 않는다. 흘린 땀만큼 정직하게 돌아온다.', author: '이승엽' },
  { text: '지치지 않는 열정은 재능마저 뛰어넘는다.', author: '안세영' },
  { text: '골프는 완벽의 게임이 아니라, 실수를 얼마나 잘 수습하느냐의 게임이다.', author: '잭 니클라우스' },
  { text: '한 걸음 더 내딛는 용기가 새로운 기록을 만든다.', author: '이봉주' },
  { text: '휴식도 훈련의 일부다. 잘 쉬어야 더 강하게 들 수 있다.', author: '도리안 예이츠' },
  { text: '최선을 다한 사람에게는 후회라는 단어가 어울리지 않는다.', author: '박세리' },
  { text: '이길 수 있다고 믿는 사람이 결국 이긴다.', author: '노박 조코비치' },
  { text: '오직 자기 자신에게만 한계를 두는 인간은 아무것도 이룰 수 없다.', author: '엘리우드 킵초게' },
  { text: '어제보다 0.01초라도 빨라지기 위해 오늘의 고통을 견딘다.', author: '이상화' },
  { text: '바벨의 무게는 정직하다. 내가 들 수 있는 만큼만 올라간다.', author: '장미란' },
  { text: '정상에 오르기까지 17년이 걸렸지만, 나는 단 하루도 훈련을 거르지 않았다.', author: '리오넬 메시' },
  { text: '실패를 두려워하지 마라. 실패는 위대함으로 가는 필수 과정이다.', author: '마이클 조던' },
  { text: '완벽한 스윙은 없다. 오직 반복된 연습으로 만든 나만의 스윙이 있을 뿐이다.', author: '벤 호건' },
  { text: '매일 아침 침대에서 일어날 때마다 어제보다 더 강해지겠다고 다짐한다.', author: '코비 브라이언트' },
  { text: '마라톤은 다리가 아니라 심장과 의지로 달리는 것이다.', author: '이봉주' },
  { text: '힘들다는 건 내가 지금 성장하고 있다는 가장 확실한 증거다.', author: '김연아' },
  { text: '승리는 링 위가 아니라, 아무도 보지 않는 새벽 러닝에서 결정된다.', author: '무하마드 알리' },
  { text: '한 번의 기적보다 매일의 루틴이 더 위대하다.', author: '엘리우드 킵초게' },
  { text: '오늘 흘린 땀은 내일 경기장에서 나의 가장 든든한 무기가 된다.', author: '손흥민' },
];

// ============================================================================
// 3. 기본 상수 및 운동 데이터
// ============================================================================
function getLocalTodayStr() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const TODAY_STR = getLocalTodayStr();

const SPORT_META = {
  fitness: {
    id: 'fitness',
    label: '헬스',
    dotColor: 'bg-blue-500',
    badgeBg: 'bg-blue-50 text-blue-700 border-blue-200',
    activeBg: 'bg-blue-600 text-white border-blue-600',
  },
  golf: {
    id: 'golf',
    label: '골프',
    dotColor: 'bg-emerald-500',
    badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    activeBg: 'bg-emerald-600 text-white border-emerald-600',
  },
  hiking: {
    id: 'hiking',
    label: '하이킹',
    dotColor: 'bg-orange-500',
    badgeBg: 'bg-orange-50 text-orange-700 border-orange-200',
    activeBg: 'bg-orange-500 text-white border-orange-500',
  },
};

const EXERCISE_LIBRARY = [
  // 가슴 (가슴 머신 + 바벨/덤벨 프리웨이트 + 케이블/맨몸)
  { id: 'ex-bench', name: '벤치 프레스 (바벨)', part: '가슴', type: 'weight' },
  { id: 'ex-incline-bb', name: '인클라인 벤치 프레스 (바벨)', part: '가슴', type: 'weight' },
  { id: 'ex-decline-bb', name: '디클라인 벤치 프레스 (바벨)', part: '가슴', type: 'weight' },
  { id: 'ex-db-bench', name: '덤벨 벤치 프레스', part: '가슴', type: 'weight' },
  { id: 'ex-incline', name: '인클라인 덤벨 프레스', part: '가슴', type: 'weight' },
  { id: 'ex-db-fly', name: '덤벨 플라이', part: '가슴', type: 'weight' },
  { id: 'ex-incline-fly', name: '인클라인 덤벨 플라이', part: '가슴', type: 'weight' },
  { id: 'ex-chestpress', name: '체스트 프레스 머신', part: '가슴', type: 'weight' },
  { id: 'ex-incline-machine', name: '인클라인 체스트 프레스 머신', part: '가슴', type: 'weight' },
  { id: 'ex-smith-bench', name: '스미스 머신 벤치 프레스', part: '가슴', type: 'weight' },
  { id: 'ex-smith-incline', name: '스미스 머신 인클라인 프레스', part: '가슴', type: 'weight' },
  { id: 'ex-pecdeck', name: '펙 덱 플라이 머신', part: '가슴', type: 'weight' },
  { id: 'ex-cable-cross', name: '케이블 크로스오버', part: '가슴', type: 'weight' },
  { id: 'ex-dips', name: '딥스 (가슴)', part: '가슴', type: 'weight' },
  { id: 'ex-pushup', name: '푸시업', part: '가슴', type: 'weight' },

  // 등 (등 머신 + 케이블 + 프리웨이트)
  { id: 'ex-latpull', name: '랫풀다운', part: '등', type: 'weight' },
  { id: 'ex-mag-latpull', name: '맥그립 랫풀다운', part: '등', type: 'weight' },
  { id: 'ex-under-latpull', name: '언더그립 랫풀다운', part: '등', type: 'weight' },
  { id: 'ex-seatedrow', name: '시티드 케이블 로우', part: '등', type: 'weight' },
  { id: 'ex-machine-row', name: '시티드 로우 머신', part: '등', type: 'weight' },
  { id: 'ex-high-row', name: '하이 로우 머신', part: '등', type: 'weight' },
  { id: 'ex-low-row', name: '로우 로우 머신', part: '등', type: 'weight' },
  { id: 'ex-tbar-row', name: '티바 로우 (T-Bar)', part: '등', type: 'weight' },
  { id: 'ex-barbellrow', name: '바벨 로우', part: '등', type: 'weight' },
  { id: 'ex-pendlay-row', name: '펜들레이 로우', part: '등', type: 'weight' },
  { id: 'ex-onearm-dbrow', name: '원암 덤벨 로우', part: '등', type: 'weight' },
  { id: 'ex-deadlift', name: '컨벤셔널 데드리프트', part: '등', type: 'weight' },
  { id: 'ex-rackpull', name: '랙 풀', part: '등', type: 'weight' },
  { id: 'ex-pullup', name: '풀업 (턱걸이)', part: '등', type: 'weight' },
  { id: 'ex-assist-pullup', name: '어시스트 풀업 머신', part: '등', type: 'weight' },
  { id: 'ex-straight-arm', name: '스트레이트 암 풀다운 (케이블)', part: '등', type: 'weight' },
  { id: 'ex-hyperext', name: '백 익스텐션', part: '등', type: 'weight' },

  // 어깨 (어깨 머신 + 케이블 + 프리웨이트)
  { id: 'ex-ohp', name: '오버헤드 프레스 (바벨)', part: '어깨', type: 'weight' },
  { id: 'ex-db-shoulder', name: '덤벨 숄더 프레스', part: '어깨', type: 'weight' },
  { id: 'ex-arnold-press', name: '아놀드 프레스', part: '어깨', type: 'weight' },
  { id: 'ex-machine-shoulder', name: '숄더 프레스 머신', part: '어깨', type: 'weight' },
  { id: 'ex-smith-shoulder', name: '스미스 머신 숄더 프레스', part: '어깨', type: 'weight' },
  { id: 'ex-sidelat', name: '사이드 레터럴 레이즈 (덤벨)', part: '어깨', type: 'weight' },
  { id: 'ex-cable-sidelat', name: '케이블 사이드 레터럴 레이즈', part: '어깨', type: 'weight' },
  { id: 'ex-machine-sidelat', name: '사이드 레터럴 레이즈 머신', part: '어깨', type: 'weight' },
  { id: 'ex-front-raise', name: '프론트 레이즈 (덤벨/케이블)', part: '어깨', type: 'weight' },
  { id: 'ex-reardelt', name: '리어 델트 플라이 머신 (역펙덱)', part: '어깨', type: 'weight' },
  { id: 'ex-bentover-lat', name: '벤트오버 덤벨 레터럴 레이즈', part: '어깨', type: 'weight' },
  { id: 'ex-facepull', name: '페이스 풀 (케이블)', part: '어깨', type: 'weight' },
  { id: 'ex-upright-row', name: '업라이트 로우', part: '어깨', type: 'weight' },
  { id: 'ex-shrug', name: '덤벨 / 바벨 슈러그', part: '어깨', type: 'weight' },

  // 팔 (이두 · 삼두 프리웨이트 + 케이블 + 머신)
  { id: 'ex-barbell-curl', name: '바벨 컬', part: '팔', type: 'weight' },
  { id: 'ex-ezbar-curl', name: '이지바(EZ) 컬', part: '팔', type: 'weight' },
  { id: 'ex-bicep', name: '덤벨 바이셉 컬', part: '팔', type: 'weight' },
  { id: 'ex-hammer-curl', name: '해머 컬', part: '팔', type: 'weight' },
  { id: 'ex-incline-curl', name: '인클라인 덤벨 컬', part: '팔', type: 'weight' },
  { id: 'ex-preacher-curl', name: '프리처 컬 (머신/이지바)', part: '팔', type: 'weight' },
  { id: 'ex-cablecurl', name: '케이블 바이셉 컬', part: '팔', type: 'weight' },
  { id: 'ex-tricep', name: '케이블 푸시 다운 (바/로프)', part: '팔', type: 'weight' },
  { id: 'ex-overhead-tri', name: '케이블 오버헤드 트라이셉 익스텐션', part: '팔', type: 'weight' },
  { id: 'ex-lying-tri', name: '라잉 트라이셉 익스텐션 (스컬크러셔)', part: '팔', type: 'weight' },
  { id: 'ex-db-kickback', name: '덤벨 킥백', part: '팔', type: 'weight' },
  { id: 'ex-tricep-dips', name: '트라이셉 딥스 머신', part: '팔', type: 'weight' },
  { id: 'ex-closegrip-bench', name: '클로즈그립 벤치 프레스', part: '팔', type: 'weight' },

  // 하체 (하체 머신 + 바벨/덤벨 프리웨이트)
  { id: 'ex-squat', name: '바벨 백 스쿼트', part: '하체', type: 'weight' },
  { id: 'ex-front-squat', name: '프론트 스쿼트', part: '하체', type: 'weight' },
  { id: 'ex-smith-squat', name: '스미스 머신 스쿼트', part: '하체', type: 'weight' },
  { id: 'ex-hacksquat', name: '핵 스쿼트 머신', part: '하체', type: 'weight' },
  { id: 'ex-v-squat', name: '브이 스쿼트 머신', part: '하체', type: 'weight' },
  { id: 'ex-goblet-squat', name: '고블릿 스쿼트 (덤벨/케틀벨)', part: '하체', type: 'weight' },
  { id: 'ex-legpress', name: '레그 프레스 머신', part: '하체', type: 'weight' },
  { id: 'ex-legext', name: '레그 익스텐션 머신', part: '하체', type: 'weight' },
  { id: 'ex-legcurl', name: '시티드 레그 컬 머신', part: '하체', type: 'weight' },
  { id: 'ex-lying-legcurl', name: '라잉 레그 컬 머신', part: '하체', type: 'weight' },
  { id: 'ex-rdl', name: '루마니안 데드리프트', part: '하체', type: 'weight' },
  { id: 'ex-lunge', name: '워킹 런지 / 덤벨 런지', part: '하체', type: 'weight' },
  { id: 'ex-bulgarian', name: '불가리안 스플릿 스쿼트', part: '하체', type: 'weight' },
  { id: 'ex-hipthrust', name: '힙 쓰러스트 (바벨/머신)', part: '하체', type: 'weight' },
  { id: 'ex-hip-abduction', name: '힙 어브덕션 머신 (아웃타이)', part: '하체', type: 'weight' },
  { id: 'ex-hip-adduction', name: '힙 어덕션 머신 (이너타이)', part: '하체', type: 'weight' },
  { id: 'ex-calf-raise', name: '스탠딩 / 시티드 카프 레이즈', part: '하체', type: 'weight' },

  // 복부 (코어 + 복근 머신/케이블)
  { id: 'ex-crunch', name: '크런치', part: '복부', type: 'weight' },
  { id: 'ex-crunch-machine', name: '복근 크런치 머신', part: '복부', type: 'weight' },
  { id: 'ex-cable-crunch', name: '케이블 크런치', part: '복부', type: 'weight' },
  { id: 'ex-plank', name: '행잉 레그 레이즈', part: '복부', type: 'weight' },
  { id: 'ex-captains-chair', name: '캡틴스 체어 레그 레이즈', part: '복부', type: 'weight' },
  { id: 'ex-ab-wheel', name: 'AB 슬라이드 (복근 롤아웃)', part: '복부', type: 'weight' },
  { id: 'ex-russian-twist', name: '러시안 트위스트', part: '복부', type: 'weight' },
  { id: 'ex-torso-rotation', name: '토르소 로테이션 머신', part: '복부', type: 'weight' },

  // 유산소
  { id: 'ex-treadmill', name: '트레드밀 (러닝머신)', part: '유산소', type: 'cardio' },
  { id: 'ex-incline-walk', name: '인클라인 트레드밀 걷기', part: '유산소', type: 'cardio' },
  { id: 'ex-cycle', name: '실내 싸이클', part: '유산소', type: 'cardio' },
  { id: 'ex-stair', name: '천국의 계단 (스텝밀)', part: '유산소', type: 'cardio' },
  { id: 'ex-rowing', name: '로잉 머신', part: '유산소', type: 'cardio' },
  { id: 'ex-elliptical', name: '일립티컬 (크로스 트레이너)', part: '유산소', type: 'cardio' },
  { id: 'ex-skierg', name: '스키 에르그', part: '유산소', type: 'cardio' },
];

const INITIAL_ROUTINES = [
  {
    id: 'rt-full',
    name: '전신 루틴',
    exerciseIds: [
      'ex-cycle',
      'ex-legpress',
      'ex-latpull',
      'ex-chestpress',
      'ex-crunch',
      'ex-treadmill',
    ],
  },
  {
    id: 'rt-upper',
    name: '상체 루틴',
    exerciseIds: [
      'ex-cycle',
      'ex-latpull',
      'ex-seatedrow',
      'ex-chestpress',
      'ex-tricep',
      'ex-cablecurl',
      'ex-crunch-machine',
      'ex-treadmill',
    ],
  },
  {
    id: 'rt-lower',
    name: '하체 루틴',
    exerciseIds: [
      'ex-cycle',
      'ex-legpress',
      'ex-legext',
      'ex-legcurl',
      'ex-crunch-machine',
      'ex-treadmill',
    ],
  },
];

const GOLF_VENUE_DIRECTORY = [
  { name: '힐마루 CC', region: '경남 창녕', type: 'field' },
  { name: '포천 힐마루 CC', region: '경기 포천', type: 'field' },
  { name: '레이크사이드 CC', region: '경기 용인', type: 'field' },
  { name: '남서울 CC', region: '경기 성남', type: 'field' },
  { name: '안성베네스트 GC', region: '경기 안성', type: 'field' },
  { name: '가평베네스트 GC', region: '경기 가평', type: 'field' },
  { name: '스카이72 골프앤리조트', region: '인천 중구', type: 'field' },
  { name: '잭니클라우스 골프클럽 코리아', region: '인천 연수', type: 'field' },
  { name: '웰링턴 CC', region: '경기 이천', type: 'field' },
  { name: '휘슬링락 CC', region: '강원 춘천', type: 'field' },
  { name: '해슬리 나인브릿지', region: '경기 여주', type: 'field' },
  { name: '파인비치 골프링크스', region: '전남 해남', type: 'field' },
  { name: '중문 CC', region: '제주 서귀포', type: 'field' },
  { name: '핀크스 GC', region: '제주 서귀포', type: 'field' },
  { name: '블랙스톤 제주', region: '제주 한림', type: 'field' },
  { name: '롯데스카이힐 제주 CC', region: '제주 서귀포', type: 'field' },
  { name: '트리니티 클럽', region: '경기 여주', type: 'field' },
  { name: '소피아그린 CC', region: '경기 여주', type: 'field' },
  { name: '서원밸리 CC', region: '경기 파주', type: 'field' },
  { name: '베어즈베스트 청라 GC', region: '인천 서구', type: 'field' },
  { name: 'GDR 아카데미 강남점', region: '서울 강남', type: 'range' },
  { name: '골프존파크 역삼점', region: '서울 강남', type: 'range' },
  { name: '쇼골프 김포공항점', region: '서울 강서', type: 'range' },
  { name: '카카오VX 판교점', region: '경기 성남', type: 'range' },
];

const HIKING_COURSE_DIRECTORY = [
  { name: '북한산 백운대 코스', region: '서울 강북 · 고양', avgDist: 4.2, avgElev: 520 },
  { name: '북한산 둘레길 1구간', region: '서울 강북', avgDist: 5.5, avgElev: 180 },
  { name: '관악산 연주대 코스', region: '서울 관악 · 과천', avgDist: 5.8, avgElev: 490 },
  { name: '남산 둘레길 순환코스', region: '서울 중구 · 용산', avgDist: 6.2, avgElev: 245 },
  { name: '인왕산 성곽길 코스', region: '서울 종로', avgDist: 3.8, avgElev: 290 },
  { name: '청계산 매봉 코스', region: '서울 서초 · 성남', avgDist: 5.4, avgElev: 440 },
  { name: '아차산 · 용마산 연계산행', region: '서울 광진 · 중랑', avgDist: 6.5, avgElev: 310 },
  { name: '도봉산 신선대 코스', region: '서울 도봉', avgDist: 6.8, avgElev: 580 },
  { name: '수락산 주봉 코스', region: '서울 노원 · 의정부', avgDist: 6.1, avgElev: 510 },
  { name: '불암산 정상 코스', region: '서울 노원 · 남양주', avgDist: 4.5, avgElev: 390 },
  { name: '올림픽공원 산책 코스', region: '서울 송파', avgDist: 4.8, avgElev: 85 },
  { name: '한강공원 반포~여의도 트레킹', region: '서울 서초 · 영등포', avgDist: 7.4, avgElev: 45 },
  { name: '광교산 시루봉 코스', region: '경기 수원 · 용인', avgDist: 7.2, avgElev: 460 },
  { name: '계양산 정상 코스', region: '인천 계양', avgDist: 4.1, avgElev: 340 },
  { name: '설악산 울산바위 코스', region: '강원 속초 · 고성', avgDist: 7.6, avgElev: 650 },
  { name: '오대산 선재길 코스', region: '강원 평창', avgDist: 9.0, avgElev: 260 },
  { name: '지리산 노고단 코스', region: '전남 구례', avgDist: 5.2, avgElev: 420 },
  { name: '한라산 영실~윗세오름 코스', region: '제주 서귀포', avgDist: 7.4, avgElev: 590 },
  { name: '한라산 어리목 코스', region: '제주 제주시', avgDist: 9.4, avgElev: 720 },
  { name: '다랑쉬오름 둘레길', region: '제주 구좌', avgDist: 5.4, avgElev: 210 },
  { name: '새별오름 정상 코스', region: '제주 애월', avgDist: 2.4, avgElev: 145 },
  { name: '사려니숲길 트레킹', region: '제주 조천', avgDist: 8.2, avgElev: 190 },
];

// 최초 접속 시 클라우드 DB가 비어 있을 경우 시드되는 샘플 기록
const INITIAL_WORKOUTS = [
  {
    id: 'w-1201',
    date: '2026-12-01',
    sport: 'fitness',
    routineName: '상체 루틴',
    startTime: '07:10',
    endTime: '08:02',
    duration: 52,
    exercises: [
      {
        id: 'ex-cycle',
        name: '싸이클',
        part: '유산소',
        type: 'cardio',
        sets: [{ id: 's1', minutes: 10, distance: 4.2, completed: true }],
      },
      {
        id: 'ex-latpull',
        name: '랫풀다운',
        part: '등',
        type: 'weight',
        sets: [
          { id: 's2', weight: 45, reps: 12, completed: true },
          { id: 's3', weight: 50, reps: 10, completed: true },
          { id: 's4', weight: 50, reps: 10, completed: true },
        ],
      },
      {
        id: 'ex-chestpress',
        name: '체스트 프레스',
        part: '가슴',
        type: 'weight',
        sets: [
          { id: 's5', weight: 40, reps: 12, completed: true },
          { id: 's6', weight: 45, reps: 10, completed: true },
          { id: 's7', weight: 45, reps: 10, completed: true },
        ],
      },
      {
        id: 'ex-treadmill',
        name: '트레드밀',
        part: '유산소',
        type: 'cardio',
        sets: [{ id: 's8', minutes: 20, distance: 3.1, completed: true }],
      },
    ],
    memo: '상체 집중 루틴 완료. 랫풀다운 견갑 고정 느낌 좋았음.',
  },
  {
    id: 'w-1129',
    date: '2026-11-29',
    sport: 'hiking',
    course: '올림픽공원 산책 코스',
    startTime: '09:30',
    endTime: '10:35',
    duration: 65,
    distance: 4.8,
    elevationGain: 85,
    weather: { condition: '맑음', temp: 9, wind: 2.1, icon: 'sun' },
    gpsTrack: [
      { lat: 37.5162, lng: 127.1155, ele: 24 },
      { lat: 37.5184, lng: 127.1192, ele: 38 },
      { lat: 37.5215, lng: 127.1228, ele: 62 },
      { lat: 37.5231, lng: 127.1264, ele: 49 },
      { lat: 37.5198, lng: 127.1289, ele: 35 },
      { lat: 37.5169, lng: 127.1211, ele: 28 },
    ],
    memo: '가벼운 주말 유산소 트레킹. 무릎 통증 없음.',
  },
  {
    id: 'w-1128',
    date: '2026-11-28',
    sport: 'golf',
    golfType: 'screen',
    venue: '골프존파크 역삼점',
    score: 85,
    companions: ['김민수', '이현우'],
    memo: '퇴근 후 스크린 18홀 라운딩.',
  },
  {
    id: 'w-1127',
    date: '2026-11-27',
    sport: 'golf',
    golfType: 'range',
    venue: 'GDR 아카데미 강남점',
    duration: 60,
    ballsCount: 150,
    focusClubs: ['드라이버', '7번 아이언', '어프로치'],
    memo: '백스윙 탑에서 힘 빼고 하체 리드 타이밍 연습.',
  },
  {
    id: 'w-1124',
    date: '2026-11-24',
    sport: 'fitness',
    routineName: '하체 루틴',
    startTime: '19:15',
    endTime: '20:10',
    duration: 55,
    exercises: [
      {
        id: 'ex-legpress',
        name: '레그 프레스',
        part: '하체',
        type: 'weight',
        sets: [
          { id: 's10', weight: 100, reps: 12, completed: true },
          { id: 's11', weight: 120, reps: 10, completed: true },
          { id: 's12', weight: 120, reps: 10, completed: true },
        ],
      },
      {
        id: 'ex-legext',
        name: '레그 익스텐션',
        part: '하체',
        type: 'weight',
        sets: [
          { id: 's13', weight: 35, reps: 15, completed: true },
          { id: 's14', weight: 40, reps: 12, completed: true },
        ],
      },
      {
        id: 'ex-legcurl',
        name: '시티드 레그 컬',
        part: '하체',
        type: 'weight',
        sets: [
          { id: 's15', weight: 30, reps: 15, completed: true },
          { id: 's16', weight: 35, reps: 12, completed: true },
        ],
      },
    ],
    memo: '레그프레스 120kg 안정적으로 10회 성공.',
  },
  {
    id: 'w-1122',
    date: '2026-11-22',
    sport: 'golf',
    golfType: 'field',
    venue: '레이크사이드 CC',
    score: 88,
    companions: ['김민수', '박지훈', '이현우'],
    weather: { condition: '맑음', temp: 12, wind: 2.8, icon: 'sun' },
    memo: '전반 45 / 후반 43. 드라이버 페어웨이 안착률 70%.',
  },
  {
    id: 'w-1108',
    date: '2026-11-08',
    sport: 'hiking',
    course: '남산 둘레길 순환코스',
    startTime: '08:40',
    endTime: '10:05',
    duration: 85,
    distance: 6.2,
    elevationGain: 245,
    weather: { condition: '맑음', temp: 15, wind: 1.9, icon: 'sun' },
    gpsTrack: [
      { lat: 37.5528, lng: 126.9812, ele: 95 },
      { lat: 37.5545, lng: 126.9854, ele: 158 },
      { lat: 37.5512, lng: 126.9909, ele: 262 },
      { lat: 37.5489, lng: 126.9942, ele: 210 },
      { lat: 37.5504, lng: 126.9865, ele: 132 },
    ],
    memo: '단풍 절정 시기 남산 북측순환로~정상 코스 완주.',
  },
];

// ============================================================================
// 4. 유틸리티 함수
// ============================================================================
function getCurrentHHMM() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

function addMinutesToHHMM(hhmm, addMins) {
  if (!hhmm || !hhmm.includes(':')) return getCurrentHHMM();
  const [h, m] = hhmm.split(':').map(Number);
  const total = (h * 60 + m + (Number(addMins) || 0)) % (24 * 60);
  const nh = Math.floor(total / 60);
  const nm = total % 60;
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
}

function formatDateKorean(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  const days = ['일', '월', '화', '수', '목', '금', '토'];
  return `${m}월 ${d}일 (${days[dateObj.getDay()]})`;
}

function formatShortDate(dateStr) {
  if (!dateStr) return '';
  const [, m, d] = dateStr.split('-');
  return `${Number(m)}/${Number(d)}`;
}

function calcFitnessTotalVolume(workout) {
  if (!workout || workout.sport !== 'fitness' || !workout.exercises) return 0;
  let total = 0;
  workout.exercises.forEach((ex) => {
    if (ex.type === 'weight' && ex.sets) {
      ex.sets.forEach((s) => {
        if (s.completed) {
          total += (Number(s.weight) || 0) * (Number(s.reps) || 0);
        }
      });
    }
  });
  return total;
}

function getFitnessBodyPartsSummary(workout) {
  if (!workout || workout.sport !== 'fitness' || !workout.exercises) return '';
  const partOrder = ['가슴', '등', '어깨', '팔', '하체', '복부', '유산소'];
  const present = new Set(workout.exercises.map((ex) => ex.part).filter(Boolean));
  const sorted = partOrder.filter((p) => present.has(p));
  present.forEach((p) => {
    if (!sorted.includes(p)) sorted.push(p);
  });
  return sorted.join(', ');
}

function getFitnessGroupedExercisesByPart(workout) {
  if (!workout || workout.sport !== 'fitness' || !workout.exercises) return [];
  const partOrder = ['가슴', '등', '어깨', '팔', '하체', '복부', '유산소'];
  const map = new Map();
  workout.exercises.forEach((ex) => {
    const part = ex.part || '기타';
    if (!map.has(part)) map.set(part, []);
    map.get(part).push(ex.name);
  });
  const result = [];
  partOrder.forEach((p) => {
    if (map.has(p)) {
      result.push({ part: p, names: map.get(p) });
      map.delete(p);
    }
  });
  map.forEach((names, part) => {
    result.push({ part, names });
  });
  return result;
}

function getHikingPeakElevation(workout) {
  if (!workout) return 0;
  if (
    workout.gpsTrack &&
    workout.gpsTrack.length > 0 &&
    workout.gpsTrack.some((p) => typeof p.ele === 'number')
  ) {
    return Math.round(
      Math.max(...workout.gpsTrack.map((p) => Number(p.ele) || 0))
    );
  }
  return Number(workout.elevationGain) || 0;
}

function getPreviousExerciseStats(exerciseId, allWorkouts, currentDate) {
  const pastWorkouts = [...allWorkouts]
    .filter((w) => w.sport === 'fitness' && w.date <= currentDate)
    .sort((a, b) => b.date.localeCompare(a.date));

  for (const w of pastWorkouts) {
    const found = w.exercises?.find((ex) => ex.id === exerciseId);
    if (found && found.sets && found.sets.length > 0) {
      if (found.type === 'weight') {
        let bestSet = found.sets[0];
        found.sets.forEach((s) => {
          if ((Number(s.weight) || 0) > (Number(bestSet.weight) || 0)) bestSet = s;
        });
        return {
          label: `이전 최고: ${bestSet.weight}kg × ${bestSet.reps}회`,
          sets: found.sets.map((s, idx) => ({
            id: `init-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
            weight: s.weight,
            reps: s.reps,
            completed: false,
          })),
        };
      } else {
        const s = found.sets[0];
        return {
          label: `이전 기록: ${s.minutes}분 · ${s.distance}km`,
          sets: [
            {
              id: `init-${Date.now()}-0`,
              minutes: s.minutes,
              distance: s.distance,
              completed: false,
            },
          ],
        };
      }
    }
  }
  return null;
}

async function fetchRealWeatherForLocation(locationName) {
  const fallback = { condition: '맑음', temp: 12, wind: 2.1, icon: 'sun' };
  try {
    let lat = 37.5665;
    let lon = 126.978;

    const cleanQuery = (locationName || '')
      .replace(/(CC|GC|골프클럽|골프장|코스|둘레길|등산로)/gi, '')
      .trim();

    if (cleanQuery) {
      const geoRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          cleanQuery
        )}&count=1&language=ko&format=json`
      );
      if (geoRes.ok) {
        const geoData = await geoRes.json();
        if (geoData.results && geoData.results.length > 0) {
          lat = geoData.results[0].latitude;
          lon = geoData.results[0].longitude;
        }
      }
    }

    const weatherRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,wind_speed_10m&wind_speed_unit=ms&timezone=Asia%2FSeoul`
    );
    if (!weatherRes.ok) return fallback;

    const wData = await weatherRes.json();
    const cur = wData.current;
    if (!cur) return fallback;

    const code = Number(cur.weather_code ?? 0);
    let condition = '맑음';
    let icon = 'sun';
    if (code >= 1 && code <= 3) {
      condition = '구름많음';
      icon = 'cloud';
    } else if (code >= 45 && code <= 48) {
      condition = '안개';
      icon = 'cloud';
    } else if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
      condition = '비';
      icon = 'rain';
    } else if (code >= 71 && code <= 77) {
      condition = '눈';
      icon = 'cloud';
    }

    return {
      condition,
      temp: Math.round(Number(cur.temperature_2m ?? 12)),
      wind: Number((Number(cur.wind_speed_10m ?? 2.0)).toFixed(1)),
      icon,
    };
  } catch {
    return fallback;
  }
}

function haversineKm(p1, p2) {
  const R = 6371;
  const dLat = ((p2.lat - p1.lat) * Math.PI) / 180;
  const dLon = ((p2.lng - p1.lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((p1.lat * Math.PI) / 180) *
      Math.cos((p2.lat * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function latLngToTile(lat, lng, zoom) {
  const n = Math.pow(2, zoom);
  const x = Math.floor(((lng + 180) / 360) * n);
  const latRad = (lat * Math.PI) / 180;
  const y = Math.floor(
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n
  );
  return { x, y };
}

function latLngToPixelInTile(lat, lng, zoom) {
  const n = Math.pow(2, zoom);
  const xExact = ((lng + 180) / 360) * n;
  const latRad = (lat * Math.PI) / 180;
  const yExact =
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
  return {
    tileX: Math.floor(xExact),
    tileY: Math.floor(yExact),
    px: (xExact - Math.floor(xExact)) * 256,
    py: (yExact - Math.floor(yExact)) * 256,
  };
}

// ============================================================================
// 5. 국토교통부 브이월드(V-World) GPS 경로 지도 컴포넌트 (일반 / 위성 전환 지원)
// ============================================================================
function GpsRouteMapCanvas({ track, height = 165, compact = false, darkMode = false }) {
  const [mapMode, setMapMode] = useState('base');
  const hasValidVworldKey =
    VWORLD_API_KEY && VWORLD_API_KEY !== 'YOUR_VWORLD_API_KEY';

  const points =
    track && track.length > 1
      ? track
      : [
          { lat: 37.5528, lng: 126.9812, ele: 95 },
          { lat: 37.5542, lng: 126.9845, ele: 145 },
          { lat: 37.5521, lng: 126.9888, ele: 215 },
          { lat: 37.5495, lng: 126.9918, ele: 180 },
          { lat: 37.5504, lng: 126.9862, ele: 120 },
        ];

  const lats = points.map((p) => p.lat);
  const lngs = points.map((p) => p.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const centerLat = (minLat + maxLat) / 2;
  const centerLng = (minLng + maxLng) / 2;

  const span = Math.max(maxLat - minLat, maxLng - minLng, 0.004);
  let zoom = 15;
  if (span > 0.04) zoom = 12;
  else if (span > 0.02) zoom = 13;
  else if (span > 0.009) zoom = 14;
  else zoom = 15;

  const centerTile = latLngToTile(centerLat, centerLng, zoom);
  const centerPxInfo = latLngToPixelInTile(centerLat, centerLng, zoom);

  const tiles = [];
  for (let dx = -1; dx <= 1; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      const tx = centerTile.x + dx;
      const ty = centerTile.y + dy;
      const left = 180 + dx * 256 - centerPxInfo.px;
      const top = 90 + dy * 256 - centerPxInfo.py;

      const vworldBaseLayer =
        mapMode === 'satellite' ? 'Satellite' : darkMode ? 'midnight' : 'Base';
      const vworldExt = mapMode === 'satellite' ? 'jpeg' : 'png';
      const vworldUrl = `https://api.vworld.kr/req/wmts/1.0.0/${VWORLD_API_KEY}/${vworldBaseLayer}/${zoom}/${ty}/${tx}.${vworldExt}`;
      const vworldHybridUrl =
        mapMode === 'satellite'
          ? `https://api.vworld.kr/req/wmts/1.0.0/${VWORLD_API_KEY}/Hybrid/${zoom}/${ty}/${tx}.png`
          : null;

      const fallbackUrl =
        mapMode === 'satellite'
          ? `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${zoom}/${ty}/${tx}`
          : `https://a.basemaps.cartocdn.com/${
              darkMode ? 'dark_all' : 'rastertiles/voyager'
            }/${zoom}/${tx}/${ty}@2x.png`;

      tiles.push({
        key: `${mapMode}-${zoom}-${tx}-${ty}`,
        url: hasValidVworldKey ? vworldUrl : fallbackUrl,
        hybridUrl: hasValidVworldKey ? vworldHybridUrl : null,
        fallbackUrl,
        left,
        top,
      });
    }
  }

  const svgPoints = points.map((p) => {
    const info = latLngToPixelInTile(p.lat, p.lng, zoom);
    const x = 180 + (info.tileX - centerTile.x) * 256 + (info.px - centerPxInfo.px);
    const y = 90 + (info.tileY - centerTile.y) * 256 + (info.py - centerPxInfo.py);
    return { x, y };
  });

  const polylineStr = svgPoints.map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(' ');
  const startPt = svgPoints[0];
  const endPt = svgPoints[svgPoints.length - 1];

  return (
    <div
      className="relative w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-900 select-none"
      style={{ height }}
    >
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          width: 360,
          height: 180,
          left: '50%',
          top: '50%',
          transform: 'translate(-50%, -50%)',
        }}
      >
        {tiles.map((t) => (
          <React.Fragment key={t.key}>
            <img
              src={t.url}
              alt=""
              onError={(e) => {
                if (e.currentTarget.src !== t.fallbackUrl) {
                  e.currentTarget.src = t.fallbackUrl;
                } else {
                  e.currentTarget.style.display = 'none';
                }
              }}
              style={{
                position: 'absolute',
                left: t.left,
                top: t.top,
                width: 256,
                height: 256,
                maxWidth: 'none',
              }}
            />
            {t.hybridUrl && (
              <img
                src={t.hybridUrl}
                alt=""
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
                style={{
                  position: 'absolute',
                  left: t.left,
                  top: t.top,
                  width: 256,
                  height: 256,
                  maxWidth: 'none',
                }}
              />
            )}
          </React.Fragment>
        ))}
      </div>

      <div className="absolute top-2 right-2 z-20 flex rounded-lg overflow-hidden shadow-sm border border-slate-300/80 bg-white/95 backdrop-blur-xs">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setMapMode('base');
          }}
          className={`px-2 py-1 text-[10px] font-extrabold transition ${
            mapMode === 'base'
              ? 'bg-orange-500 text-white'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          일반
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setMapMode('satellite');
          }}
          className={`px-2 py-1 text-[10px] font-extrabold transition ${
            mapMode === 'satellite'
              ? 'bg-orange-500 text-white'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          위성
        </button>
      </div>

      <svg
        viewBox="0 0 360 180"
        preserveAspectRatio="xMidYMid slice"
        className="relative z-10 w-full h-full pointer-events-none"
      >
        <defs>
          <linearGradient id="fitnessRouteGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#10B981" />
            <stop offset="50%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#EF4444" />
          </linearGradient>
        </defs>

        <polyline
          fill="none"
          stroke={mapMode === 'satellite' || darkMode ? '#0F172A' : '#FFFFFF'}
          strokeWidth="7.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity="0.92"
          points={polylineStr}
        />

        <polyline
          fill="none"
          stroke="url(#fitnessRouteGrad)"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={polylineStr}
        />

        {startPt && (
          <g>
            <circle cx={startPt.x} cy={startPt.y} r="6.5" fill="#FFFFFF" />
            <circle cx={startPt.x} cy={startPt.y} r="4.5" fill="#10B981" />
          </g>
        )}

        {endPt && (
          <g>
            <circle cx={endPt.x} cy={endPt.y} r="7.5" fill="#FFFFFF" />
            <circle cx={endPt.x} cy={endPt.y} r="5" fill="#EF4444" />
          </g>
        )}
      </svg>

      {!compact && (
        <div className="absolute bottom-2 left-2.5 right-2.5 z-20 flex items-center justify-between text-[10px] font-bold px-2.5 py-1 rounded-lg bg-white/90 backdrop-blur-xs text-slate-700 shadow-xs border border-slate-200/70">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" /> 출발
            <span className="w-2 h-2 rounded-full bg-rose-500 inline-block ml-1.5" /> 도착
          </span>
          <span className="text-slate-500">
            V-World · {mapMode === 'satellite' ? '위성 하이브리드' : '등산로 지도'}
          </span>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 6. 하이킹 고도 변화 그래프 컴포넌트
// ============================================================================
function HikingElevationChart({ track, elevationGain = 150, darkCard = false }) {
  const elevations = useMemo(() => {
    if (track && track.length >= 2 && track.some((p) => typeof p.ele === 'number')) {
      return track.map((p, i) => ({
        idx: i,
        ele: Math.round(p.ele ?? 100),
      }));
    }
    const base = 60;
    const peak = base + Math.max(Number(elevationGain) || 120, 40);
    return [
      { idx: 0, ele: base },
      { idx: 1, ele: Math.round(base + (peak - base) * 0.42) },
      { idx: 2, ele: Math.round(base + (peak - base) * 0.78) },
      { idx: 3, ele: peak },
      { idx: 4, ele: Math.round(base + (peak - base) * 0.65) },
      { idx: 5, ele: Math.round(base + (peak - base) * 0.25) },
    ];
  }, [track, elevationGain]);

  const W = 320;
  const H = 84;
  const padX = 14;
  const padY = 16;

  const vals = elevations.map((d) => d.ele);
  const minVal = Math.min(...vals);
  const maxVal = Math.max(...vals);
  const range = maxVal - minVal || 1;

  const pts = elevations.map((d, i) => {
    const x =
      elevations.length === 1
        ? W / 2
        : padX + (i / (elevations.length - 1)) * (W - padX * 2);
    const y = H - padY - ((d.ele - minVal) / range) * (H - padY * 2);
    return { x, y, ele: d.ele };
  });

  const linePath = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${pts[0].x.toFixed(1)},${H - padY} ${linePath} ${pts[
    pts.length - 1
  ].x.toFixed(1)},${H - padY}`;

  const peakPt = pts.reduce((best, cur) => (cur.ele > best.ele ? cur : best), pts[0]);

  return (
    <div
      className={`w-full rounded-xl p-2.5 border ${
        darkCard
          ? 'bg-slate-800/80 border-slate-700'
          : 'bg-orange-50/40 border-orange-100'
      }`}
    >
      <div className="flex items-center justify-between text-[11px] font-bold mb-1">
        <span className={darkCard ? 'text-orange-300' : 'text-orange-700'}>
          고도 변화 추이
        </span>
        <span className={darkCard ? 'text-slate-400' : 'text-slate-500'}>
          최저 {minVal}m · 최고 {maxVal}m
        </span>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-20 overflow-visible">
        <defs>
          <linearGradient id="eleFillGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F97316" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#F97316" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        <line
          x1={padX}
          y1={H - padY}
          x2={W - padX}
          y2={H - padY}
          stroke={darkCard ? '#334155' : '#FED7AA'}
          strokeWidth="1"
        />

        <polygon points={areaPath} fill="url(#eleFillGrad)" />

        <polyline
          fill="none"
          stroke="#F97316"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={linePath}
        />

        {pts.map((p, idx) => (
          <circle
            key={idx}
            cx={p.x}
            cy={p.y}
            r={p === peakPt ? '3.8' : '2.2'}
            fill={p === peakPt ? '#EA580C' : '#FB923C'}
            stroke={darkCard ? '#1E293B' : '#FFFFFF'}
            strokeWidth="1.2"
          />
        ))}

        <text
          x={peakPt.x}
          y={peakPt.y - 6}
          textAnchor="middle"
          fontSize="9.5"
          fontWeight="800"
          fill={darkCard ? '#FDBA74' : '#C2410C'}
        >
          최고 {peakPt.ele}m
        </text>
      </svg>
    </div>
  );
}

// ============================================================================
// 7. 통계용 꺾은선 그래프 컴포넌트
// ============================================================================
function LineTrendChart({
  data,
  color = '#2563EB',
  unit = '',
  invertY = false,
  onPointClick,
}) {
  if (!data || data.length === 0) {
    return (
      <div className="py-10 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
        선택한 조건의 누적 데이터가 아직 충분하지 않습니다.
      </div>
    );
  }

  const width = 340;
  const height = 165;
  const padX = 28;
  const padTop = 26;
  const padBottom = 30;

  const values = data.map((d) => d.value);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const span = rawMax - rawMin || Math.max(rawMax * 0.2, 5);
  const minVal = Math.max(0, rawMin - span * 0.15);
  const maxVal = rawMax + span * 0.15;

  const points = data.map((d, idx) => {
    const x =
      data.length === 1
        ? width / 2
        : padX + (idx / (data.length - 1)) * (width - padX * 2);
    const ratio = (d.value - minVal) / (maxVal - minVal || 1);
    const y = invertY
      ? padTop + ratio * (height - padTop - padBottom)
      : height - padBottom - ratio * (height - padTop - padBottom);
    return { ...d, x, y };
  });

  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPoints = `${points[0].x},${height - padBottom} ${polylinePoints} ${
    points[points.length - 1].x
  },${height - padBottom}`;

  return (
    <div className="w-full overflow-hidden">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-44 overflow-visible">
        <defs>
          <linearGradient id={`grad-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.22" />
            <stop offset="100%" stopColor={color} stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {[0, 0.5, 1].map((t, i) => {
          const gy = padTop + t * (height - padTop - padBottom);
          return (
            <line
              key={i}
              x1={padX}
              y1={gy}
              x2={width - padX}
              y2={gy}
              stroke="#E2E8F0"
              strokeDasharray="3 3"
              strokeWidth="1"
            />
          );
        })}

        {points.length > 1 && (
          <polygon points={areaPoints} fill={`url(#grad-${color.replace('#', '')})`} />
        )}

        {points.length > 1 && (
          <polyline
            fill="none"
            stroke={color}
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polylinePoints}
          />
        )}

        {points.map((p, idx) => (
          <g
            key={idx}
            onClick={() => onPointClick && p.fullDate && onPointClick(p.fullDate)}
            className={onPointClick && p.fullDate ? 'cursor-pointer group' : ''}
          >
            <circle cx={p.x} cy={p.y} r="14" fill="transparent" />
            <circle
              cx={p.x}
              cy={p.y}
              r="4.8"
              fill="#FFFFFF"
              stroke={color}
              strokeWidth="2.8"
            />
            <text
              x={p.x}
              y={p.y - 9}
              textAnchor="middle"
              fontSize="10.5"
              fontWeight="700"
              fill="#1E293B"
            >
              {p.value.toLocaleString()}
              {unit}
            </text>
            <text
              x={p.x}
              y={height - 8}
              textAnchor="middle"
              fontSize="10.5"
              fontWeight="600"
              fill={onPointClick && p.fullDate ? color : '#64748B'}
              textDecoration={onPointClick && p.fullDate ? 'underline' : 'none'}
            >
              {p.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

// ============================================================================
// 8. 운동 기록 공유 카드 모달 컴포넌트
// ============================================================================
function WorkoutShareModal({ workout, userName, onClose, onShowToast }) {
  if (!workout) return null;

  const buildShareText = () => {
    const header = `[FitLog 운동 기록] ${formatDateKorean(workout.date)} · ${userName}`;
    if (workout.sport === 'fitness') {
      const vol = calcFitnessTotalVolume(workout);
      const grouped = getFitnessGroupedExercisesByPart(workout);
      const partLines = grouped.map((g) => `  - ${g.part}: ${g.names.join(', ')}`);
      const lines = [
        header,
        `🏋️ 헬스 (${workout.routineName || '자유 운동'})`,
        `• 총 운동시간: ${workout.duration || 0}분${
          workout.startTime && workout.endTime ? ` (${workout.startTime}~${workout.endTime})` : ''
        }`,
        `• 총 볼륨(중량): ${vol.toLocaleString()}kg`,
        `• 운동 부위별 종목:`,
        ...partLines,
        workout.memo ? `• 메모: ${workout.memo}` : null,
      ].filter(Boolean);
      return lines.join('\n');
    }
    if (workout.sport === 'golf') {
      const compList = Array.isArray(workout.companions)
        ? workout.companions
        : workout.companions
        ? String(workout.companions)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [];
      const typeLabel =
        workout.golfType === 'field'
          ? `⛳ 필드 라운딩: ${workout.venue}`
          : workout.golfType === 'screen'
          ? `🖥️ 스크린 골프: ${workout.venue}`
          : `🏌️ 골프 연습장: ${workout.venue}`;
      const lines = [
        header,
        typeLabel,
        workout.golfType === 'field' || workout.golfType === 'screen'
          ? `• 최종 스코어: ${workout.score}타`
          : `• 연습 시간: ${workout.duration || 0}분 / 볼 ${workout.ballsCount || 0}구`,
        workout.golfType === 'field' && workout.weather
          ? `• 날씨: ${workout.weather.condition} ${workout.weather.temp}°C (바람 ${workout.weather.wind}m/s)`
          : null,
        compList.length > 0 ? `• 동반자: ${compList.join(', ')}` : null,
        workout.memo ? `• 메모: ${workout.memo}` : null,
      ].filter(Boolean);
      return lines.join('\n');
    }
    if (workout.sport === 'hiking') {
      const peakEle = getHikingPeakElevation(workout);
      const compList = Array.isArray(workout.companions)
        ? workout.companions
        : workout.companions
        ? String(workout.companions)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [];
      const lines = [
        header,
        `🥾 하이킹: ${workout.course}`,
        `• 거리: ${workout.distance || 0}km / 최고 고도: ${peakEle}m / 시간: ${workout.duration || 0}분${
          workout.startTime && workout.endTime ? ` (${workout.startTime}~${workout.endTime})` : ''
        }`,
        compList.length > 0 ? `• 동반자: ${compList.join(', ')}` : null,
        workout.weather
          ? `• 날씨: ${workout.weather.condition} ${workout.weather.temp}°C (바람 ${workout.weather.wind}m/s)`
          : null,
        workout.memo ? `• 메모: ${workout.memo}` : null,
      ].filter(Boolean);
      return lines.join('\n');
    }
    return header;
  };

  const handleCopyShareText = () => {
    const text = buildShareText();
    const textarea = document.createElement('textarea');
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
      onShowToast('공유용 운동 요약 텍스트가 클립보드에 복사되었습니다!');
    } catch {
      onShowToast('복사에 실패했습니다.');
    }
    document.body.removeChild(textarea);
  };

  const handleNativeShare = async () => {
    const text = buildShareText();
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'FitLog 운동 기록 공유',
          text,
        });
      } catch {
        // 사용자 취소
      }
    } else {
      handleCopyShareText();
    }
  };

  const groupedParts =
    workout.sport === 'fitness' ? getFitnessGroupedExercisesByPart(workout) : [];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Share2 className="w-4 h-4 text-blue-600" />
            <h3 className="text-base font-extrabold text-slate-900">운동 기록 공유 카드</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white p-5 shadow-lg space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FitLogLogo size={26} />
                <span className="text-xs font-extrabold tracking-tight text-slate-200">
                  FitLog
                </span>
              </div>
              <span className="text-[11px] font-semibold text-slate-400">
                {formatDateKorean(workout.date)} · {userName}
              </span>
            </div>

            {workout.sport === 'hiking' && (
              <>
                <div>
                  <span className="text-[11px] font-bold text-orange-400 uppercase tracking-wider">
                    HIKING & TREKKING
                  </span>
                  <h4 className="text-xl font-extrabold text-white mt-0.5">
                    {workout.course}
                  </h4>
                </div>

                <GpsRouteMapCanvas track={workout.gpsTrack} height={145} compact />

                <div className="grid grid-cols-3 gap-2 pt-1">
                  <div className="bg-white/10 rounded-xl p-2.5 text-center">
                    <div className="text-[10px] text-slate-300 font-semibold">이동 거리</div>
                    <div className="text-base font-extrabold text-orange-400 mt-0.5">
                      {workout.distance || 0}km
                    </div>
                  </div>
                  <div className="bg-white/10 rounded-xl p-2.5 text-center">
                    <div className="text-[10px] text-slate-300 font-semibold">최고 고도</div>
                    <div className="text-base font-extrabold text-amber-300 mt-0.5">
                      {getHikingPeakElevation(workout)}m
                    </div>
                  </div>
                  <div className="bg-white/10 rounded-xl p-2.5 text-center">
                    <div className="text-[10px] text-slate-300 font-semibold">소요 시간</div>
                    <div className="text-base font-extrabold text-white mt-0.5">
                      {workout.duration || 0}분
                    </div>
                    {workout.startTime && workout.endTime && (
                      <div className="text-[9px] text-slate-400 mt-0.5">
                        {workout.startTime}~{workout.endTime}
                      </div>
                    )}
                  </div>
                </div>

                <HikingElevationChart
                  track={workout.gpsTrack}
                  elevationGain={workout.elevationGain}
                  darkCard
                />

                {(() => {
                  const compList = Array.isArray(workout.companions)
                    ? workout.companions
                    : workout.companions
                    ? String(workout.companions)
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean)
                    : [];
                  return compList.length > 0 ? (
                    <div className="text-xs text-slate-300 pt-1">
                      동반자: {compList.join(', ')}
                    </div>
                  ) : null;
                })()}

                {workout.weather && (
                  <div className="text-xs text-slate-300 flex items-center justify-between pt-2 border-t border-white/10">
                    <span>
                      날씨: {workout.weather.condition} {workout.weather.temp}°C
                    </span>
                    <span>바람 {workout.weather.wind}m/s</span>
                  </div>
                )}
              </>
            )}

            {workout.sport === 'fitness' && (
              <>
                <div>
                  <span className="text-[11px] font-bold text-blue-400 uppercase tracking-wider">
                    FITNESS WORKOUT
                  </span>
                  <h4 className="text-xl font-extrabold text-white mt-0.5">
                    {workout.routineName || '헬스 트레이닝'}
                  </h4>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="bg-white/10 rounded-xl p-3">
                    <div className="text-[11px] text-slate-300 font-semibold">총 운동시간</div>
                    <div className="text-lg font-extrabold text-white mt-0.5">
                      {workout.duration || 0}분
                    </div>
                    {workout.startTime && workout.endTime && (
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        ({workout.startTime}~{workout.endTime})
                      </div>
                    )}
                  </div>
                  <div className="bg-white/10 rounded-xl p-3">
                    <div className="text-[11px] text-slate-300 font-semibold">총 중량(볼륨)</div>
                    <div className="text-lg font-extrabold text-blue-400 mt-0.5">
                      {calcFitnessTotalVolume(workout).toLocaleString()}kg
                    </div>
                  </div>
                </div>

                <div className="bg-white/5 rounded-xl p-3 space-y-1.5">
                  <div className="text-[11px] font-bold text-slate-400 mb-1">
                    부위별 완료 운동
                  </div>
                  {groupedParts.map((group) => (
                    <div key={group.part} className="text-xs leading-relaxed">
                      <span className="font-extrabold text-blue-300">{group.part}</span>
                      <span className="text-slate-400 mx-1.5">·</span>
                      <span className="text-slate-200">{group.names.join(', ')}</span>
                    </div>
                  ))}
                </div>
              </>
            )}

            {workout.sport === 'golf' && (
              <>
                <div>
                  <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
                    {workout.golfType === 'field'
                      ? 'FIELD ROUNDING'
                      : workout.golfType === 'screen'
                      ? 'SCREEN GOLF'
                      : 'DRIVING RANGE'}
                  </span>
                  <h4 className="text-xl font-extrabold text-white mt-0.5">
                    {workout.venue}
                  </h4>
                </div>

                {workout.golfType === 'field' || workout.golfType === 'screen' ? (
                  <div className="bg-white/10 rounded-xl p-3.5">
                    <div className="text-[11px] text-slate-300 font-semibold">최종 스코어</div>
                    <div className="text-2xl font-extrabold text-emerald-400 mt-0.5">
                      {workout.score}타
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="bg-white/10 rounded-xl p-3">
                      <div className="text-[11px] text-slate-300 font-semibold">연습 시간</div>
                      <div className="text-xl font-extrabold text-white mt-0.5">
                        {workout.duration || 0}분
                      </div>
                    </div>
                    <div className="bg-white/10 rounded-xl p-3">
                      <div className="text-[11px] text-slate-300 font-semibold">연습 볼 수</div>
                      <div className="text-xl font-extrabold text-emerald-400 mt-0.5">
                        {workout.ballsCount || 0}구
                      </div>
                    </div>
                  </div>
                )}

                {workout.golfType === 'field' && workout.weather && (
                  <div className="text-xs text-slate-300 pt-1">
                    날씨: {workout.weather.condition} {workout.weather.temp}°C · 바람{' '}
                    {workout.weather.wind}m/s
                  </div>
                )}

                {(() => {
                  const compList = Array.isArray(workout.companions)
                    ? workout.companions
                    : workout.companions
                    ? String(workout.companions)
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean)
                    : [];
                  return compList.length > 0 ? (
                    <div className="text-xs text-slate-300">
                      동반자: {compList.join(', ')}
                    </div>
                  ) : null;
                })()}
              </>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleCopyShareText}
              className="py-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-extrabold flex items-center justify-center gap-1.5 transition"
            >
              <Copy className="w-4 h-4 text-slate-600" />
              요약 텍스트 복사
            </button>
            <button
              type="button"
              onClick={handleNativeShare}
              className="py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm transition"
            >
              <Share2 className="w-4 h-4" />
              공유하기
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 9. 메인 애플리케이션
// ============================================================================
export default function App() {
  const [darkMode, setDarkMode] = useState(false);

  const [firebaseUser, setFirebaseUser] = useState(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isCloudSyncing, setIsCloudSyncing] = useState(true);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [workouts, setWorkouts] = useState(INITIAL_WORKOUTS);
  const [routines, setRoutines] = useState(INITIAL_ROUTINES);
  const seededUidRef = useRef(null);

  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else if (!auth.currentUser) {
          await signInAnonymously(auth);
        }
      } catch {
        // 환경에 따라 익명 인증 실패 시 오프라인/인메모리 폴백 유지
      }
    };
    initAuth();

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!firebaseUser) {
      setIsCloudSyncing(false);
      return;
    }

    const uid = firebaseUser.uid;
    setIsCloudSyncing(true);

    const workoutsCol = collection(db, 'artifacts', appId, 'users', uid, 'workouts');
    const routinesCol = collection(db, 'artifacts', appId, 'users', uid, 'routines');

    const unsubWorkouts = onSnapshot(
      workoutsCol,
      async (snapshot) => {
        if (snapshot.empty) {
          if (firebaseUser.isAnonymous && seededUidRef.current !== uid) {
            seededUidRef.current = uid;
            try {
              const batch = writeBatch(db);
              INITIAL_WORKOUTS.forEach((w) => {
                batch.set(doc(workoutsCol, w.id), w);
              });
              await batch.commit();
            } catch {
              setWorkouts(INITIAL_WORKOUTS);
            }
          } else if (!firebaseUser.isAnonymous) {
            setWorkouts([]);
          }
        } else {
          const list = snapshot.docs.map((d) => ({ ...d.data(), id: d.id }));
          setWorkouts(list);
        }
        setIsCloudSyncing(false);
      },
      () => {
        setIsCloudSyncing(false);
      }
    );

    const unsubRoutines = onSnapshot(
      routinesCol,
      async (snapshot) => {
        if (snapshot.empty) {
          if (seededUidRef.current !== `${uid}-rt`) {
            seededUidRef.current = `${uid}-rt`;
            try {
              const batch = writeBatch(db);
              INITIAL_ROUTINES.forEach((r) => {
                batch.set(doc(routinesCol, r.id), r);
              });
              await batch.commit();
            } catch {
              setRoutines(INITIAL_ROUTINES);
            }
          }
        } else {
          const list = snapshot.docs.map((d) => ({ ...d.data(), id: d.id }));
          const order = { 'rt-full': 1, 'rt-upper': 2, 'rt-lower': 3 };
          list.sort((a, b) => (order[a.id] || 99) - (order[b.id] || 99));
          setRoutines(list);
        }
      },
      () => {
        // 오류 시 기본 루틴 유지
      }
    );

    return () => {
      unsubWorkouts();
      unsubRoutines();
    };
  }, [firebaseUser]);

  const currentAccountName = useMemo(() => {
    if (!firebaseUser) return '진원';
    if (firebaseUser.displayName) return firebaseUser.displayName;
    if (firebaseUser.email) return firebaseUser.email.split('@')[0];
    return '진원';
  }, [firebaseUser]);

  // 검증된 스포츠 선수 명언 랜덤 인덱스 & 확장 상태
  const [quoteIdx, setQuoteIdx] = useState(() =>
    Math.floor(Math.random() * ATHLETE_QUOTES.length)
  );
  const [isQuoteExpanded, setIsQuoteExpanded] = useState(false);

  const handleNextQuote = () => {
    setQuoteIdx((prev) => {
      if (ATHLETE_QUOTES.length <= 1) return 0;
      let next = Math.floor(Math.random() * ATHLETE_QUOTES.length);
      if (next === prev) next = (prev + 1) % ATHLETE_QUOTES.length;
      return next;
    });
  };

  // 네비게이션 및 캘린더 상태
  const [activeTab, setActiveTab] = useState('calendar');
  const [selectedDate, setSelectedDate] = useState(TODAY_STR);
  const [currentMonth, setCurrentMonth] = useState(() => {
    const [y, m] = TODAY_STR.split('-').map(Number);
    return { year: y, month: m };
  });
  const [expandedWorkoutIds, setExpandedWorkoutIds] = useState({});
  const [toastMsg, setToastMsg] = useState('');
  const [shareTargetWorkout, setShareTargetWorkout] = useState(null);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 2800);
  };

  // 운동 기록 탭 상태
  const [editingWorkoutId, setEditingWorkoutId] = useState(null);
  const [logSport, setLogSport] = useState('fitness');
  const [activeRoutineId, setActiveRoutineId] = useState('rt-upper');
  const [routineName, setRoutineName] = useState('상체 루틴');
  const [fitnessExercises, setFitnessExercises] = useState(() => {
    const defaultRt = INITIAL_ROUTINES.find((r) => r.id === 'rt-upper') || INITIAL_ROUTINES[0];
    return defaultRt.exerciseIds.map((exId) => {
      const meta = EXERCISE_LIBRARY.find((e) => e.id === exId) || EXERCISE_LIBRARY[0];
      return {
        ...meta,
        sets:
          meta.type === 'weight'
            ? [
                { id: `s-${exId}-1`, weight: 40, reps: 12, completed: false },
                { id: `s-${exId}-2`, weight: 45, reps: 10, completed: false },
                { id: `s-${exId}-3`, weight: 45, reps: 10, completed: false },
              ]
            : [{ id: `s-${exId}-1`, minutes: 20, distance: 3.0, completed: false }],
      };
    });
  });
  const [fitnessMemo, setFitnessMemo] = useState('');
  const [isAddExerciseOpen, setIsAddExerciseOpen] = useState(false);
  const [exercisePartFilter, setExercisePartFilter] = useState('전체');
  const [exerciseSearch, setExerciseSearch] = useState('');
  const [customExName, setCustomExName] = useState('');
  const [customExPart, setCustomExPart] = useState('가슴');
  const [customExType, setCustomExType] = useState('weight');
  const [isSaveRoutineModalOpen, setIsSaveRoutineModalOpen] = useState(false);
  const [newRoutineTitle, setNewRoutineTitle] = useState('');

  // 운동 시작 시간 & 세트 휴식 타이머 (마지막 선택 값 자동 유지)
  const [workoutStartTime, setWorkoutStartTime] = useState(null);
  const [workoutElapsedSec, setWorkoutElapsedSec] = useState(0);
  const [restTimerEnabled, setRestTimerEnabled] = useState(() => {
    try {
      const saved = localStorage.getItem('fitlog_rest_timer_enabled');
      return saved !== null ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });
  const [restDurationSec, setRestDurationSec] = useState(() => {
    try {
      const saved = localStorage.getItem('fitlog_rest_duration_sec');
      const parsed = Number(saved);
      return [30, 60, 90, 120, 180].includes(parsed) ? parsed : 90;
    } catch {
      return 90;
    }
  });
  const [restRemainingSec, setRestRemainingSec] = useState(0);
  const [isRestRunning, setIsRestRunning] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem('fitlog_rest_timer_enabled', JSON.stringify(restTimerEnabled));
    } catch {
      // ignore storage errors
    }
  }, [restTimerEnabled]);

  useEffect(() => {
    try {
      localStorage.setItem('fitlog_rest_duration_sec', String(restDurationSec));
    } catch {
      // ignore storage errors
    }
  }, [restDurationSec]);

  // 골프 입력 상태
  const [golfType, setGolfType] = useState('field');
  const [golfVenue, setGolfVenue] = useState('');
  const [isGolfVenueFocused, setIsGolfVenueFocused] = useState(false);
  const [golfDuration, setGolfDuration] = useState('60');
  const [golfBallsCount, setGolfBallsCount] = useState('150');
  const [golfFocusClubs, setGolfFocusClubs] = useState(['드라이버', '7번 아이언']);
  const [golfScore, setGolfScore] = useState('90');
  const [golfCompanions, setGolfCompanions] = useState([]);
  const [companionInput, setCompanionInput] = useState('');
  const [golfMemo, setGolfMemo] = useState('');

  // 하이킹 입력 상태
  const [hikingCourse, setHikingCourse] = useState('');
  const [isHikingCourseFocused, setIsHikingCourseFocused] = useState(false);
  const [hikingDuration, setHikingDuration] = useState('80');
  const [hikingDistance, setHikingDistance] = useState('5.5');
  const [hikingElevation, setHikingElevation] = useState('220');
  const [hikingCompanions, setHikingCompanions] = useState([]);
  const [hikingCompanionInput, setHikingCompanionInput] = useState('');
  const [hikingMemo, setHikingMemo] = useState('');

  // GPS 실시간 경로 트래킹 상태
  const [isGpsTracking, setIsGpsTracking] = useState(false);
  const [gpsTrack, setGpsTrack] = useState([]);
  const [gpsElapsedSec, setGpsElapsedSec] = useState(0);
  const [gpsStartTime, setGpsStartTime] = useState(null);
  const [gpsStatusText, setGpsStatusText] = useState('');
  const geoWatchIdRef = useRef(null);
  const wakeLockRef = useRef(null);

  // 실제 기상 API 상태
  const [outdoorWeather, setOutdoorWeather] = useState({
    condition: '맑음',
    temp: 12,
    wind: 2.1,
    icon: 'sun',
  });

  // 통계 탭 상태
  const [statsSport, setStatsSport] = useState('all');
  const [statsPeriod, setStatsPeriod] = useState('thisMonth');
  const [customSubMode, setCustomSubMode] = useState('month');
  const [periodOffset, setPeriodOffset] = useState(0);
  const [customStartDate, setCustomStartDate] = useState(() => {
    const [y, m] = TODAY_STR.split('-').map(Number);
    return `${y}-${String(m).padStart(2, '0')}-01`;
  });
  const [customEndDate, setCustomEndDate] = useState(TODAY_STR);
  const [statsRoutineFilter, setStatsRoutineFilter] = useState('상체 루틴');
  const [statsExerciseId, setStatsExerciseId] = useState('ex-latpull');
  const [statsGolfType, setStatsGolfType] = useState('field');

  // 운동 기록 탭 커스텀 미니 캘린더 팝오버 상태
  const [isLogDatePickerOpen, setIsLogDatePickerOpen] = useState(false);
  const [logPickerMonth, setLogPickerMonth] = useState(() => {
    const [y, m] = TODAY_STR.split('-').map(Number);
    return { year: y, month: m };
  });

  const logPickerDays = useMemo(() => {
    const { year, month } = logPickerMonth;
    const firstDayOfWeek = new Date(year, month - 1, 1).getDay();
    const daysInMonth = new Date(year, month, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, dateStr });
    }
    return cells;
  }, [logPickerMonth]);

  // 헬스 운동 경과 시간 & 휴식 타이머 Effect
  useEffect(() => {
    if (!workoutStartTime && !isRestRunning) return;
    const timer = setInterval(() => {
      if (workoutStartTime) {
        setWorkoutElapsedSec((prev) => prev + 1);
      }
      if (isRestRunning) {
        setRestRemainingSec((prev) => {
          if (prev <= 1) {
            setIsRestRunning(false);
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [workoutStartTime, isRestRunning]);

  // GPS 트래킹 & 화면 꺼짐 방지(Wake Lock) Effect
  useEffect(() => {
    if (!isGpsTracking) {
      if (geoWatchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(geoWatchIdRef.current);
        geoWatchIdRef.current = null;
      }
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
      return;
    }

    if ('wakeLock' in navigator) {
      navigator.wakeLock
        .request('screen')
        .then((lock) => {
          wakeLockRef.current = lock;
        })
        .catch(() => {});
    }

    const secTimer = setInterval(() => {
      setGpsElapsedSec((prev) => prev + 1);
    }, 1000);

    if (navigator.geolocation) {
      setGpsStatusText('실제 GPS 위성 신호 수신 중...');
      geoWatchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          const newPt = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            ele: pos.coords.altitude ? Math.round(pos.coords.altitude) : 100,
          };
          setGpsTrack((prev) => {
            if (prev.length === 0) return [newPt];
            const last = prev[prev.length - 1];
            const distDelta = haversineKm(last, newPt);
            if (distDelta < 0.003) return prev;
            const next = [...prev, newPt];
            let totalKm = 0;
            let totalGain = 0;
            for (let i = 1; i < next.length; i++) {
              totalKm += haversineKm(next[i - 1], next[i]);
              const diffEle = (next[i].ele || 0) - (next[i - 1].ele || 0);
              if (diffEle > 0) totalGain += diffEle;
            }
            setHikingDistance(totalKm.toFixed(2));
            if (totalGain > 0) setHikingElevation(String(Math.round(totalGain)));
            return next;
          });
        },
        () => {
          setGpsStatusText('위치 권한을 허용해 주시면 경로가 자동 기록됩니다.');
        },
        { enableHighAccuracy: true, maximumAge: 2000, timeout: 10000 }
      );
    }

    return () => {
      clearInterval(secTimer);
      if (geoWatchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(geoWatchIdRef.current);
        geoWatchIdRef.current = null;
      }
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    };
  }, [isGpsTracking]);

  // 실제 무료 기상 API(Open-Meteo) 디바운스 자동 조회
  useEffect(() => {
    let cancelled = false;
    const loc = logSport === 'golf' ? golfVenue : hikingCourse;
    const timer = setTimeout(async () => {
      const w = await fetchRealWeatherForLocation(loc);
      if (!cancelled) {
        setOutdoorWeather(w);
      }
    }, 450);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [logSport, golfVenue, hikingCourse, selectedDate]);

  // 최근 방문 골프장 / 하이킹 코스
  const recentGolfVenues = useMemo(() => {
    const list = [];
    [...workouts]
      .filter((w) => w.sport === 'golf' && w.golfType === golfType && w.venue)
      .sort((a, b) => b.date.localeCompare(a.date))
      .forEach((w) => {
        if (!list.includes(w.venue)) list.push(w.venue);
      });
    return list;
  }, [workouts, golfType]);

  const recentHikingCourses = useMemo(() => {
    const list = [];
    [...workouts]
      .filter((w) => w.sport === 'hiking' && w.course)
      .sort((a, b) => b.date.localeCompare(a.date))
      .forEach((w) => {
        if (!list.includes(w.course)) list.push(w.course);
      });
    return list;
  }, [workouts]);

  const golfVenueSuggestions = useMemo(() => {
    const query = golfVenue.trim().toLowerCase();
    if (!query) return [];
    const targetType = golfType === 'range' ? 'range' : 'field';
    const matched = GOLF_VENUE_DIRECTORY.filter(
      (item) =>
        (golfType === 'screen' ? true : item.type === targetType) &&
        (item.name.toLowerCase().includes(query) ||
          item.region.toLowerCase().includes(query))
    );
    return matched.slice(0, 6);
  }, [golfVenue, golfType]);

  const hikingCourseSuggestions = useMemo(() => {
    const query = hikingCourse.trim().toLowerCase();
    if (!query) return [];
    const matched = HIKING_COURSE_DIRECTORY.filter(
      (item) =>
        item.name.toLowerCase().includes(query) ||
        item.region.toLowerCase().includes(query)
    );
    return matched.slice(0, 6);
  }, [hikingCourse]);

  // 현재 선택된 루틴이 원본 대비 수정되었는지 감지
  const isCurrentRoutineModified = useMemo(() => {
    if (!activeRoutineId) return false;
    const target = routines.find((r) => r.id === activeRoutineId);
    if (!target) return false;
    const currentIds = fitnessExercises.map((e) => e.id);
    if (currentIds.length !== target.exerciseIds.length) return true;
    return currentIds.some((id, idx) => id !== target.exerciseIds[idx]);
  }, [activeRoutineId, routines, fitnessExercises]);

  const handleSelectSportTab = (sport) => {
    setLogSport(sport);
    if (!editingWorkoutId) {
      if (sport === 'golf') {
        const recent = [...workouts]
          .filter((w) => w.sport === 'golf' && w.golfType === golfType && w.venue)
          .sort((a, b) => b.date.localeCompare(a.date))[0];
        if (recent) setGolfVenue(recent.venue);
      } else if (sport === 'hiking') {
        const recent = [...workouts]
          .filter((w) => w.sport === 'hiking' && w.course)
          .sort((a, b) => b.date.localeCompare(a.date))[0];
        if (recent) setHikingCourse(recent.course);
      }
    }
  };

  const handleChangeGolfType = (nextType) => {
    setGolfType(nextType);
    if (!editingWorkoutId) {
      const recent = [...workouts]
        .filter((w) => w.sport === 'golf' && w.golfType === nextType && w.venue)
        .sort((a, b) => b.date.localeCompare(a.date))[0];
      setGolfVenue(recent ? recent.venue : '');
    }
  };

  const handleToggleGpsTracking = () => {
    if (!isGpsTracking) {
      setGpsTrack([]);
      setGpsElapsedSec(0);
      setGpsStartTime(getCurrentHHMM());
      setIsGpsTracking(true);
      showToast('GPS 하이킹 경로 트래킹을 시작합니다.');
    } else {
      setIsGpsTracking(false);
      const mins = Math.max(1, Math.round(gpsElapsedSec / 60));
      setHikingDuration(String(mins));
      setGpsStatusText('');
      showToast(`트래킹이 종료되어 소요 시간(${mins}분)과 거리가 반영되었습니다.`);
    }
  };

  // 클라우드 계정 로그인 / 회원가입 / 게스트 복귀 핸들러
  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const email = authEmail.trim();
      const pw = authPassword.trim();
      if (authMode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, email, pw);
        const displayName = authName.trim() || email.split('@')[0];
        await updateProfile(cred.user, { displayName });
        showToast(`${displayName}님, 클라우드 계정이 생성되었습니다!`);
      } else {
        const cred = await signInWithEmailAndPassword(auth, email, pw);
        const name = cred.user.displayName || email.split('@')[0];
        showToast(`${name}님, 클라우드 데이터가 동기화되었습니다!`);
      }
      setAuthEmail('');
      setAuthPassword('');
      setAuthName('');
      setShowAuthModal(false);
    } catch {
      setAuthError('이메일 또는 비밀번호를 확인해 주세요. (비밀번호 6자 이상)');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSwitchToGuestDemo = async () => {
    setAuthError('');
    setAuthLoading(true);
    try {
      await signOut(auth);
      await signInAnonymously(auth);
      setShowAuthModal(false);
      showToast('기본 둘러보기 계정으로 전환되었습니다.');
    } catch {
      setShowAuthModal(false);
    } finally {
      setAuthLoading(false);
    }
  };

  // 캘린더 월 이동 및 날짜 데이터
  const handlePrevMonth = () => {
    setCurrentMonth((prev) =>
      prev.month === 1
        ? { year: prev.year - 1, month: 12 }
        : { year: prev.year, month: prev.month - 1 }
    );
  };

  const handleNextMonth = () => {
    setCurrentMonth((prev) =>
      prev.month === 12
        ? { year: prev.year + 1, month: 1 }
        : { year: prev.year, month: prev.month + 1 }
    );
  };

  const calendarDays = useMemo(() => {
    const { year, month } = currentMonth;
    const firstDayOfWeek = new Date(year, month - 1, 1).getDay();
    const daysInMonth = new Date(year, month, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayWorkouts = workouts.filter((w) => w.date === dateStr);
      cells.push({ day: d, dateStr, workouts: dayWorkouts });
    }
    return cells;
  }, [currentMonth, workouts]);

  const selectedDayWorkouts = useMemo(() => {
    const sportOrder = { golf: 1, hiking: 2, fitness: 3 };
    return workouts
      .filter((w) => w.date === selectedDate)
      .sort((a, b) => (sportOrder[a.sport] || 99) - (sportOrder[b.sport] || 99));
  }, [workouts, selectedDate]);

  // 루틴 적용, 덮어쓰기, 새 루틴 저장 (클라우드 DB 연동)
  const handleApplyRoutine = (routine) => {
    setActiveRoutineId(routine.id);
    setRoutineName(routine.name);
    const built = routine.exerciseIds.map((exId) => {
      const meta = EXERCISE_LIBRARY.find((e) => e.id === exId) || EXERCISE_LIBRARY[0];
      const prevStats = getPreviousExerciseStats(exId, workouts, selectedDate);
      return {
        ...meta,
        sets: prevStats
          ? prevStats.sets
          : meta.type === 'weight'
          ? [
              { id: `s-${exId}-1`, weight: 40, reps: 12, completed: false },
              { id: `s-${exId}-2`, weight: 45, reps: 10, completed: false },
              { id: `s-${exId}-3`, weight: 45, reps: 10, completed: false },
            ]
          : [{ id: `s-${exId}-1`, minutes: 20, distance: 3.0, completed: false }],
      };
    });
    setFitnessExercises(built);
    showToast(`'${routine.name}' 구성을 불러왔습니다.`);
  };

  const handleOverwriteActiveRoutine = async () => {
    if (!activeRoutineId) return;
    const updatedIds = fitnessExercises.map((e) => e.id);
    const updatedObj = { id: activeRoutineId, name: routineName, exerciseIds: updatedIds };

    setRoutines((prev) =>
      prev.map((r) => (r.id === activeRoutineId ? updatedObj : r))
    );

    if (firebaseUser) {
      try {
        await setDoc(
          doc(db, 'artifacts', appId, 'users', firebaseUser.uid, 'routines', activeRoutineId),
          updatedObj
        );
      } catch {
        // fallback handled
      }
    }
    showToast(`'${routineName}' 기본 구성이 클라우드에 업데이트되었습니다!`);
  };

  const handleSaveCurrentAsRoutine = async () => {
    const trimmed = newRoutineTitle.trim();
    if (!trimmed) return;
    const newId = `rt-${Date.now()}`;
    const newRt = {
      id: newId,
      name: trimmed,
      exerciseIds: fitnessExercises.map((e) => e.id),
    };
    setRoutines((prev) => [...prev, newRt]);
    setActiveRoutineId(newId);
    setRoutineName(trimmed);
    setNewRoutineTitle('');
    setIsSaveRoutineModalOpen(false);

    if (firebaseUser) {
      try {
        await setDoc(
          doc(db, 'artifacts', appId, 'users', firebaseUser.uid, 'routines', newId),
          newRt
        );
      } catch {
        // fallback handled
      }
    }
    showToast(`새 루틴 '${trimmed}'이 클라우드에 저장되었습니다.`);
  };

  const handleDeleteCustomRoutine = async (routineId) => {
    const isDefault = ['rt-full', 'rt-upper', 'rt-lower'].includes(routineId);
    if (isDefault) return;
    const target = routines.find((r) => r.id === routineId);
    const nextList = routines.filter((r) => r.id !== routineId);
    setRoutines(nextList);

    if (nextList.length > 0) {
      handleApplyRoutine(nextList[0]);
    } else {
      setActiveRoutineId(null);
      setRoutineName('자유 루틴');
    }

    if (firebaseUser) {
      try {
        await deleteDoc(
          doc(db, 'artifacts', appId, 'users', firebaseUser.uid, 'routines', routineId)
        );
      } catch {
        // fallback handled
      }
    }
    showToast(`'${target?.name || '루틴'}'이 삭제되었습니다.`);
  };

  // 운동 종목 추가/삭제/이동 및 세트 조작
  const handleAddExercise = (exMeta) => {
    const prevStats = getPreviousExerciseStats(exMeta.id, workouts, selectedDate);
    const newEx = {
      ...exMeta,
      sets: prevStats
        ? prevStats.sets
        : exMeta.type === 'weight'
        ? [
            { id: `s-${Date.now()}-1`, weight: 30, reps: 12, completed: false },
            { id: `s-${Date.now()}-2`, weight: 35, reps: 10, completed: false },
            { id: `s-${Date.now()}-3`, weight: 35, reps: 10, completed: false },
          ]
        : [{ id: `s-${Date.now()}-1`, minutes: 20, distance: 3.0, completed: false }],
    };
    setFitnessExercises((prev) => [...prev, newEx]);
    setIsAddExerciseOpen(false);
  };

  const handleAddCustomExercise = () => {
    const trimmed = customExName.trim();
    if (!trimmed) return;
    const isCardio = customExPart === '유산소' || customExType === 'cardio';
    const customMeta = {
      id: `ex-custom-${Date.now()}`,
      name: trimmed,
      part: customExPart,
      type: isCardio ? 'cardio' : 'weight',
    };
    handleAddExercise(customMeta);
    setCustomExName('');
    showToast(`'${trimmed}' 종목이 추가되었습니다.`);
  };

  const handleMoveExercise = (idx, dir) => {
    setFitnessExercises((prev) => {
      const next = [...prev];
      const targetIdx = idx + dir;
      if (targetIdx < 0 || targetIdx >= next.length) return prev;
      const temp = next[idx];
      next[idx] = next[targetIdx];
      next[targetIdx] = temp;
      return next;
    });
  };

  const handleRemoveExercise = (idx) => {
    setFitnessExercises((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleAddSet = (exIdx) => {
    setFitnessExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        const lastSet = ex.sets[ex.sets.length - 1];
        const nextSet =
          ex.type === 'weight'
            ? {
                id: `s-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                weight: lastSet ? lastSet.weight : 40,
                reps: lastSet ? lastSet.reps : 10,
                completed: false,
              }
            : {
                id: `s-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                minutes: lastSet ? lastSet.minutes : 20,
                distance: lastSet ? lastSet.distance : 3.0,
                completed: false,
              };
        return { ...ex, sets: [...ex.sets, nextSet] };
      })
    );
  };

  const handleRemoveSet = (exIdx, setIdx) => {
    setFitnessExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        if (ex.sets.length <= 1) return ex;
        return { ...ex, sets: ex.sets.filter((_, si) => si !== setIdx) };
      })
    );
  };

  const handleUpdateSetValue = (exIdx, setIdx, field, val) => {
    setFitnessExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s, si) => (si === setIdx ? { ...s, [field]: val } : s)),
        };
      })
    );
  };

  const handleToggleSetComplete = (exIdx, setIdx) => {
    setFitnessExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s, si) => {
            if (si !== setIdx) return s;
            const nextDone = !s.completed;
            if (nextDone) {
              if (!workoutStartTime) {
                setWorkoutStartTime(getCurrentHHMM());
              }
              if (restTimerEnabled) {
                setRestRemainingSec(restDurationSec);
                setIsRestRunning(true);
              }
            }
            return { ...s, completed: nextDone };
          }),
        };
      })
    );
  };

  const formatSeconds = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // 신규 기록 작성 진입 / 기존 기록 수정 / 삭제 / 저장 (클라우드 DB 연동)
  const handleStartNewLogForDate = (dateStr) => {
    setSelectedDate(dateStr);
    setEditingWorkoutId(null);
    setWorkoutStartTime(null);
    setWorkoutElapsedSec(0);
    setIsRestRunning(false);
    setIsGpsTracking(false);
    setGpsTrack([]);
    setGpsStartTime(null);
    setFitnessMemo('');
    setGolfMemo('');
    setHikingCompanions([]);
    setHikingCompanionInput('');
    setHikingMemo('');
    setActiveTab('log');
  };

  const handleEditWorkout = (workout) => {
    setEditingWorkoutId(workout.id);
    setSelectedDate(workout.date);
    setLogSport(workout.sport);
    if (workout.sport === 'fitness') {
      setRoutineName(workout.routineName || '자유 루틴');
      const matchedRt = routines.find((r) => r.name === workout.routineName);
      setActiveRoutineId(matchedRt ? matchedRt.id : null);
      setFitnessExercises(
        (workout.exercises || []).map((ex) => ({
          ...ex,
          sets: (ex.sets || []).map((s) => ({ ...s })),
        }))
      );
      setFitnessMemo(workout.memo || '');
    } else if (workout.sport === 'golf') {
      setGolfType(workout.golfType || 'field');
      setGolfVenue(workout.venue || '');
      setGolfDuration(workout.duration ? String(workout.duration) : '60');
      setGolfBallsCount(workout.ballsCount ? String(workout.ballsCount) : '150');
      setGolfFocusClubs(workout.focusClubs || ['드라이버']);
      setGolfScore(workout.score ? String(workout.score) : '90');
      const parsedCompanions = Array.isArray(workout.companions)
        ? workout.companions
        : workout.companions
        ? String(workout.companions)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [];
      setGolfCompanions(parsedCompanions);
      setCompanionInput('');
      setGolfMemo(workout.memo || '');
    } else if (workout.sport === 'hiking') {
      setHikingCourse(workout.course || '');
      setHikingDuration(workout.duration ? String(workout.duration) : '80');
      setHikingDistance(workout.distance ? String(workout.distance) : '5.5');
      setHikingElevation(
        workout.elevationGain !== undefined ? String(workout.elevationGain) : '220'
      );
      const parsedHikingCompanions = Array.isArray(workout.companions)
        ? workout.companions
        : workout.companions
        ? String(workout.companions)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [];
      setHikingCompanions(parsedHikingCompanions);
      setHikingCompanionInput('');
      setGpsStartTime(workout.startTime || null);
      setGpsTrack(workout.gpsTrack || []);
      setHikingMemo(workout.memo || '');
    }
    setActiveTab('log');
  };

  const handleDeleteWorkout = async (id) => {
    setWorkouts((prev) => prev.filter((w) => w.id !== id));
    if (firebaseUser) {
      try {
        await deleteDoc(
          doc(db, 'artifacts', appId, 'users', firebaseUser.uid, 'workouts', id)
        );
      } catch {
        // fallback handled
      }
    }
    showToast('운동 기록이 삭제되었습니다.');
  };

  const handleSaveWorkout = async () => {
    const recordId = editingWorkoutId || `w-${Date.now()}`;
    let payload = null;

    if (logSport === 'fitness') {
      const startStr = workoutStartTime || getCurrentHHMM();
      const endStr = getCurrentHHMM();
      const calcMins = Math.max(1, Math.round(workoutElapsedSec / 60));
      const existing = editingWorkoutId
        ? workouts.find((w) => w.id === editingWorkoutId)
        : null;

      payload = {
        id: recordId,
        date: selectedDate,
        sport: 'fitness',
        routineName: routineName || '자유 루틴',
        startTime: existing?.startTime || startStr,
        endTime: existing?.endTime || endStr,
        duration: existing?.duration || calcMins,
        exercises: fitnessExercises,
        memo: fitnessMemo.trim(),
      };
    } else if (logSport === 'golf') {
      const pendingComp = companionInput.trim();
      const finalCompanions =
        pendingComp && !golfCompanions.includes(pendingComp)
          ? [...golfCompanions, pendingComp]
          : golfCompanions;

      payload = {
        id: recordId,
        date: selectedDate,
        sport: 'golf',
        golfType,
        venue:
          golfVenue.trim() ||
          (golfType === 'field'
            ? '골프장'
            : golfType === 'screen'
            ? '스크린 골프'
            : '골프 연습장'),
        ...(golfType === 'range'
          ? {
              duration: Number(golfDuration) || 60,
              ballsCount: Number(golfBallsCount) || 0,
              focusClubs: golfFocusClubs,
            }
          : {
              score: Number(golfScore) || 90,
              companions: finalCompanions,
              ...(golfType === 'field' ? { weather: outdoorWeather } : {}),
            }),
        memo: golfMemo.trim(),
      };
      setCompanionInput('');
    } else if (logSport === 'hiking') {
      setIsGpsTracking(false);
      const hDurationMins = Number(hikingDuration) || 0;
      const existingHiking = editingWorkoutId
        ? workouts.find((w) => w.id === editingWorkoutId)
        : null;
      const hStartStr =
        gpsStartTime || existingHiking?.startTime || getCurrentHHMM();
      const hEndStr = addMinutesToHHMM(hStartStr, hDurationMins);
      const pendingHikingComp = hikingCompanionInput.trim();
      const finalHikingCompanions =
        pendingHikingComp && !hikingCompanions.includes(pendingHikingComp)
          ? [...hikingCompanions, pendingHikingComp]
          : hikingCompanions;

      payload = {
        id: recordId,
        date: selectedDate,
        sport: 'hiking',
        course: hikingCourse.trim() || '하이킹 코스',
        startTime: hStartStr,
        endTime: hEndStr,
        duration: hDurationMins,
        distance: Number(hikingDistance) || 0,
        elevationGain: Number(hikingElevation) || 0,
        companions: finalHikingCompanions,
        weather: outdoorWeather,
        gpsTrack: gpsTrack.length > 1 ? gpsTrack : [],
        memo: hikingMemo.trim(),
      };
      setHikingCompanionInput('');
    }

    if (payload) {
      setWorkouts((prev) => {
        if (editingWorkoutId) {
          return prev.map((w) => (w.id === editingWorkoutId ? payload : w));
        }
        return [payload, ...prev];
      });

      if (firebaseUser) {
        try {
          await setDoc(
            doc(db, 'artifacts', appId, 'users', firebaseUser.uid, 'workouts', recordId),
            payload
          );
        } catch {
          // fallback handled
        }
      }

      setEditingWorkoutId(null);
      setWorkoutStartTime(null);
      setWorkoutElapsedSec(0);
      setIsRestRunning(false);
      setGpsStartTime(null);
      setActiveTab('calendar');
      showToast(
        editingWorkoutId
          ? '운동 기록이 클라우드에 수정되었습니다.'
          : '오늘의 운동 기록이 클라우드에 저장되었습니다!'
      );
    }
  };

  // ============================================================================
  // 통계 탭 파생 데이터
  // ============================================================================
  const periodRangeBounds = useMemo(() => {
    const [ty, tm, td] = TODAY_STR.split('-').map(Number);
    const today = new Date(ty, tm - 1, td);
    const fmt = (d) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;

    const getWeekBounds = (offsetWeeks) => {
      const dayOfWeek = today.getDay();
      const diffToMon = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
      const start = new Date(today);
      start.setDate(today.getDate() - diffToMon + offsetWeeks * 7);
      const end = new Date(start);
      end.setDate(start.getDate() + 6);
      const monthFirstDay = new Date(start.getFullYear(), start.getMonth(), 1).getDay();
      const weekNum = Math.ceil((start.getDate() + monthFirstDay) / 7);
      return {
        startStr: fmt(start),
        endStr: fmt(end),
        title: `${start.getFullYear()}년 ${start.getMonth() + 1}월 ${weekNum}주차`,
      };
    };

    const getMonthBounds = (offsetMonths) => {
      const target = new Date(ty, tm - 1 + offsetMonths, 1);
      const start = new Date(target.getFullYear(), target.getMonth(), 1);
      const end = new Date(target.getFullYear(), target.getMonth() + 1, 0);
      return {
        startStr: fmt(start),
        endStr: fmt(end),
        title: `${target.getFullYear()}년 ${target.getMonth() + 1}월`,
      };
    };

    const getYearBounds = (offsetYears) => {
      const targetYear = ty + offsetYears;
      return {
        startStr: `${targetYear}-01-01`,
        endStr: `${targetYear}-12-31`,
        title: `${targetYear}년`,
      };
    };

    if (statsPeriod === 'thisWeek') {
      const w = getWeekBounds(0);
      return { ...w, label: '이번주' };
    }
    if (statsPeriod === 'thisMonth') {
      const m = getMonthBounds(0);
      return { ...m, label: '이번달' };
    }

    if (customSubMode === 'week') {
      const w = getWeekBounds(periodOffset);
      return { ...w, label: '주차별' };
    }
    if (customSubMode === 'month') {
      const m = getMonthBounds(periodOffset);
      return { ...m, label: '월별' };
    }
    if (customSubMode === 'year') {
      const y = getYearBounds(periodOffset);
      return { ...y, label: '년별' };
    }

    const s = customStartDate || '2026-01-01';
    const e = customEndDate || TODAY_STR;
    return s <= e
      ? { startStr: s, endStr: e, label: '직접 설정', title: `${s} ~ ${e}` }
      : { startStr: e, endStr: s, label: '직접 설정', title: `${e} ~ ${s}` };
  }, [statsPeriod, customSubMode, periodOffset, customStartDate, customEndDate]);

  const periodFilteredWorkouts = useMemo(() => {
    const { startStr, endStr } = periodRangeBounds;
    return workouts
      .filter((w) => w.date >= startStr && w.date <= endStr)
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [workouts, periodRangeBounds]);

  const periodStats = useMemo(() => {
    const targetList =
      statsSport === 'all'
        ? periodFilteredWorkouts
        : periodFilteredWorkouts.filter((w) => w.sport === statsSport);
    const totalCount = targetList.length;
    const totalMinutes = targetList.reduce((acc, w) => acc + (Number(w.duration) || 0), 0);
    const activeDays = new Set(targetList.map((w) => w.date)).size;
    return { totalCount, totalMinutes, activeDays };
  }, [periodFilteredWorkouts, statsSport]);

  const displayedHistoryList = useMemo(() => {
    const list =
      statsSport === 'all'
        ? periodFilteredWorkouts
        : periodFilteredWorkouts.filter((w) => w.sport === statsSport);
    return [...list].sort((a, b) => b.date.localeCompare(a.date));
  }, [periodFilteredWorkouts, statsSport]);

  const routineVolumeHistory = useMemo(() => {
    return periodFilteredWorkouts
      .filter((w) => w.sport === 'fitness' && w.routineName === statsRoutineFilter)
      .map((w) => ({
        label: formatShortDate(w.date),
        fullDate: w.date,
        value: calcFitnessTotalVolume(w),
      }))
      .filter((d) => d.value > 0);
  }, [periodFilteredWorkouts, statsRoutineFilter]);

  const periodPerformedExercises = useMemo(() => {
    const map = new Map();
    periodFilteredWorkouts
      .filter((w) => w.sport === 'fitness')
      .forEach((w) => {
        (w.exercises || []).forEach((ex) => {
          if (ex.id && !map.has(ex.id)) {
            map.set(ex.id, {
              id: ex.id,
              name: ex.name,
              part: ex.part || '기타',
              type: ex.type || 'weight',
            });
          }
        });
      });
    return Array.from(map.values());
  }, [periodFilteredWorkouts]);

  const activeStatsExerciseId = useMemo(() => {
    if (periodPerformedExercises.length === 0) return '';
    if (periodPerformedExercises.some((e) => e.id === statsExerciseId)) {
      return statsExerciseId;
    }
    return periodPerformedExercises[0].id;
  }, [periodPerformedExercises, statsExerciseId]);

  const exerciseHistory = useMemo(() => {
    if (!activeStatsExerciseId) return [];
    const pts = [];
    periodFilteredWorkouts
      .filter((w) => w.sport === 'fitness')
      .forEach((w) => {
        const found = w.exercises?.find((e) => e.id === activeStatsExerciseId);
        if (found && found.sets && found.sets.length > 0) {
          if (found.type === 'weight') {
            const maxW = Math.max(...found.sets.map((s) => Number(s.weight) || 0));
            if (maxW > 0) {
              pts.push({ label: formatShortDate(w.date), fullDate: w.date, value: maxW });
            }
          } else {
            const totalM = found.sets.reduce((sum, s) => sum + (Number(s.minutes) || 0), 0);
            if (totalM > 0) {
              pts.push({ label: formatShortDate(w.date), fullDate: w.date, value: totalM });
            }
          }
        }
      });
    return pts;
  }, [periodFilteredWorkouts, activeStatsExerciseId]);

  const golfScoreHistory = useMemo(() => {
    return periodFilteredWorkouts
      .filter((w) => w.sport === 'golf' && w.golfType === statsGolfType && w.score)
      .map((w) => ({
        label: formatShortDate(w.date),
        fullDate: w.date,
        value: Number(w.score),
      }));
  }, [periodFilteredWorkouts, statsGolfType]);

  const hikingDistanceCumulativeHistory = useMemo(() => {
    let accDist = 0;
    return periodFilteredWorkouts
      .filter((w) => w.sport === 'hiking')
      .map((w) => {
        accDist = Number((accDist + (Number(w.distance) || 0)).toFixed(1));
        return {
          label: formatShortDate(w.date),
          fullDate: w.date,
          value: accDist,
        };
      });
  }, [periodFilteredWorkouts]);

  const hikingElevationCumulativeHistory = useMemo(() => {
    let accElev = 0;
    return periodFilteredWorkouts
      .filter((w) => w.sport === 'hiking')
      .map((w) => {
        accElev = Math.round(accElev + (Number(w.elevationGain) || 0));
        return {
          label: formatShortDate(w.date),
          fullDate: w.date,
          value: accElev,
        };
      });
  }, [periodFilteredWorkouts]);

  const handleJumpToDateRecord = (dateStr) => {
    if (!dateStr) return;
    const [y, m] = dateStr.split('-').map(Number);
    setCurrentMonth({ year: y, month: m });
    setSelectedDate(dateStr);
    setActiveTab('calendar');
    showToast(`${formatDateKorean(dateStr)} 운동 기록으로 이동했습니다.`);
  };

  // ============================================================================
  // 로그인 / 회원가입 화면 렌더링
  // ============================================================================
  if (showAuthModal) {
    return (
      <div
        className={`min-h-screen flex flex-col justify-center items-center px-4 py-8 transition-colors ${
          darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
        }`}
      >
        <div
          className={`w-full max-w-md rounded-3xl border p-6 sm:p-8 shadow-xl space-y-6 ${
            darkMode
              ? 'bg-slate-900 border-slate-800'
              : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setShowAuthModal(false)}
              className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl border transition ${
                darkMode
                  ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              기본 화면으로
            </button>

            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              className={`p-2 rounded-xl border transition ${
                darkMode
                  ? 'border-slate-700 bg-slate-800 text-amber-300'
                  : 'border-slate-200 bg-slate-50 text-slate-600'
              }`}
              title="테마 전환"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>

          <div className="text-center space-y-2">
            <div className="flex justify-center">
              <FitLogLogo size={52} />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight">FitLog</h1>
            <p className="text-xs font-semibold text-slate-400">
              오늘의 땀이 내일의 기록이 되다
            </p>
          </div>

          <div
            className={`grid grid-cols-2 p-1 rounded-xl ${
              darkMode ? 'bg-slate-800' : 'bg-slate-100'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setAuthError('');
              }}
              className={`py-2 rounded-lg text-xs font-extrabold transition ${
                authMode === 'login'
                  ? darkMode
                    ? 'bg-slate-700 text-white shadow-xs'
                    : 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              로그인
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('signup');
                setAuthError('');
              }}
              className={`py-2 rounded-lg text-xs font-extrabold transition ${
                authMode === 'signup'
                  ? darkMode
                    ? 'bg-slate-700 text-white shadow-xs'
                    : 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              회원가입
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-3.5">
            {authMode === 'signup' && (
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">
                  닉네임 (표시 이름)
                </label>
                <div className="relative">
                  <UserPlus className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder="예: 진원"
                    className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-sm font-medium focus:outline-none focus:border-blue-500 ${
                      darkMode
                        ? 'bg-slate-800 border-slate-700 text-white'
                        : 'bg-white border-slate-200 text-slate-900'
                    }`}
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">이메일</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="name@example.com"
                  className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-sm font-medium focus:outline-none focus:border-blue-500 ${
                    darkMode
                      ? 'bg-slate-800 border-slate-700 text-white'
                      : 'bg-white border-slate-200 text-slate-900'
                  }`}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">비밀번호</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="6자 이상 입력"
                  className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-sm font-medium focus:outline-none focus:border-blue-500 ${
                    darkMode
                      ? 'bg-slate-800 border-slate-700 text-white'
                      : 'bg-white border-slate-200 text-slate-900'
                  }`}
                />
              </div>
            </div>

            {authError && (
              <p className="text-xs font-bold text-rose-500 text-center">{authError}</p>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-extrabold shadow-sm transition mt-2"
            >
              {authLoading
                ? '동기화 중...'
                : authMode === 'login'
                ? '클라우드 계정 로그인'
                : '계정 생성하고 클라우드 시작'}
            </button>
          </form>

          {firebaseUser && !firebaseUser.isAnonymous && (
            <button
              type="button"
              onClick={handleSwitchToGuestDemo}
              className="w-full py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-500 hover:bg-slate-50 transition"
            >
              로그아웃 및 기본 체험 모드로 전환
            </button>
          )}

          <div
            className={`pt-4 border-t flex items-center justify-center gap-1.5 text-[11px] font-medium ${
              darkMode
                ? 'border-slate-800 text-slate-400'
                : 'border-slate-100 text-slate-500'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span>모든 기록은 암호화된 클라우드 DB에 계정별로 안전하게 보호됩니다.</span>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // 메인 앱 화면 렌더링
  // ============================================================================
  const selectedExerciseObj =
    periodPerformedExercises.find((e) => e.id === activeStatsExerciseId) ||
    EXERCISE_LIBRARY.find((e) => e.id === activeStatsExerciseId) ||
    EXERCISE_LIBRARY[0];

  const filteredExerciseLibrary = EXERCISE_LIBRARY.filter((ex) => {
    const matchPart = exercisePartFilter === '전체' || ex.part === exercisePartFilter;
    const matchSearch =
      !exerciseSearch.trim() ||
      ex.name.toLowerCase().includes(exerciseSearch.trim().toLowerCase());
    return matchPart && matchSearch;
  });

  return (
    <div
      className={`min-h-screen pb-24 transition-colors ${
        darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
      }`}
    >
      {/* 토스트 알림 */}
      {toastMsg && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-2.5 rounded-full shadow-lg border border-slate-700 flex items-center gap-2 whitespace-nowrap">
          <Check className="w-3.5 h-3.5 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* 공유 모달 */}
      {shareTargetWorkout && (
        <WorkoutShareModal
          workout={shareTargetWorkout}
          userName={currentAccountName}
          onClose={() => setShareTargetWorkout(null)}
          onShowToast={showToast}
        />
      )}

      {/* ===================================================================== */}
      {/* 상단 고정 헤더                                                          */}
      {/* ===================================================================== */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md transition-colors ${
          darkMode
            ? 'bg-slate-900/90 border-slate-800'
            : 'bg-white/90 border-slate-200'
        }`}
      >
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <FitLogLogo size={38} />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="text-lg font-extrabold tracking-tight leading-none">
                  FitLog
                </h1>
                <span
                  className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-600 border border-emerald-200/70"
                  title="클라우드 실시간 동기화 활성"
                >
                  <Cloud className="w-2.5 h-2.5" />
                  {isAuthReady && !isCloudSyncing ? '동기화됨' : '연결 중'}
                </span>
              </div>
              <p className="text-[11px] font-semibold text-slate-400 mt-1 truncate">
                오늘의 땀이 내일의 기록이 되다
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              className={`p-2 rounded-xl border transition ${
                darkMode
                  ? 'bg-slate-800 border-slate-700 text-amber-300 hover:bg-slate-700'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
              title={darkMode ? '라이트 모드로 전환' : '다크 모드로 전환'}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setShowAuthModal(true)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition ${
                darkMode
                  ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
              title="계정 로그인 / 전환"
            >
              <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[10px] font-extrabold flex items-center justify-center">
                {currentAccountName.slice(0, 1)}
              </span>
              <span>{currentAccountName}</span>
              <LogOut className="w-3 h-3 text-slate-400" />
            </button>
          </div>
        </div>
      </header>

      {/* ===================================================================== */}
      {/* 메인 콘텐츠 컨테이너                                                    */}
      {/* ===================================================================== */}
      <main className="max-w-lg mx-auto px-4 pt-4 space-y-5">
        {/* =================================================================== */}
        {/* 1. 캘린더 탭                                                         */}
        {/* =================================================================== */}
        {activeTab === 'calendar' && (
          <>
            {/* 검증된 운동선수 동기부여 명언 배너 */}
            <div
              className={`rounded-2xl border px-3.5 py-2.5 shadow-2xs flex items-start justify-between gap-2.5 transition ${
                darkMode
                  ? 'bg-slate-900 border-slate-800'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div
                onClick={() => setIsQuoteExpanded((prev) => !prev)}
                className="min-w-0 flex-1 cursor-pointer select-none"
              >
                <p
                  className={`text-xs font-bold leading-relaxed ${
                    darkMode ? 'text-slate-200' : 'text-slate-700'
                  } ${isQuoteExpanded ? 'whitespace-normal break-keep' : 'truncate'}`}
                >
                  “{ATHLETE_QUOTES[quoteIdx].text}”
                </p>
                <p className="text-[10px] font-semibold text-slate-400 mt-0.5">
                  — {ATHLETE_QUOTES[quoteIdx].author}
                </p>
              </div>
              <button
                type="button"
                onClick={handleNextQuote}
                className={`p-1.5 rounded-lg shrink-0 transition ${
                  darkMode
                    ? 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                    : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600'
                }`}
                title="다른 명언 보기"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* 월간 캘린더 카드 */}
            <section
              className={`rounded-3xl border p-4 shadow-xs ${
                darkMode
                  ? 'bg-slate-900 border-slate-800'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrevMonth}
                    className={`p-1.5 rounded-xl border ${
                      darkMode
                        ? 'border-slate-700 hover:bg-slate-800'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <h2 className="text-base font-extrabold">
                    {currentMonth.year}년 {currentMonth.month}월
                  </h2>
                  <button
                    type="button"
                    onClick={handleNextMonth}
                    className={`p-1.5 rounded-xl border ${
                      darkMode
                        ? 'border-slate-700 hover:bg-slate-800'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-2.5 text-[11px] font-bold text-slate-500">
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-blue-500" /> 헬스
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" /> 골프
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-orange-500" /> 하이킹
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-7 text-center text-[11px] font-bold text-slate-400 mb-1.5">
                <span className="text-rose-400">일</span>
                <span>월</span>
                <span>화</span>
                <span>수</span>
                <span>목</span>
                <span>금</span>
                <span className="text-blue-400">토</span>
              </div>

              <div className="grid grid-cols-7 gap-1">
                {calendarDays.map((cell, idx) => {
                  if (!cell) return <div key={`empty-${idx}`} className="h-12" />;
                  const isSelected = cell.dateStr === selectedDate;
                  const isToday = cell.dateStr === TODAY_STR;
                  const hasFitness = cell.workouts.some((w) => w.sport === 'fitness');
                  const hasGolf = cell.workouts.some((w) => w.sport === 'golf');
                  const hasHiking = cell.workouts.some((w) => w.sport === 'hiking');

                  return (
                    <button
                      key={cell.dateStr}
                      type="button"
                      onClick={() => setSelectedDate(cell.dateStr)}
                      className={`h-12 rounded-2xl flex flex-col items-center justify-center relative transition ${
                        isSelected
                          ? 'bg-blue-600 text-white font-extrabold shadow-sm'
                          : isToday
                          ? darkMode
                            ? 'bg-slate-800 text-blue-400 font-extrabold ring-1 ring-blue-500/40'
                            : 'bg-blue-50 text-blue-700 font-extrabold ring-1 ring-blue-200'
                          : darkMode
                          ? 'hover:bg-slate-800 text-slate-300 font-semibold'
                          : 'hover:bg-slate-50 text-slate-700 font-semibold'
                      }`}
                    >
                      <span className="text-xs">{cell.day}</span>
                      <div className="flex items-center gap-0.5 mt-1 h-1.5">
                        {hasFitness && (
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isSelected ? 'bg-white' : 'bg-blue-500'
                            }`}
                          />
                        )}
                        {hasGolf && (
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isSelected ? 'bg-emerald-200' : 'bg-emerald-500'
                            }`}
                          />
                        )}
                        {hasHiking && (
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isSelected ? 'bg-orange-200' : 'bg-orange-500'
                            }`}
                          />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 선택 날짜의 운동 기록 섹션 */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold">
                  {formatDateKorean(selectedDate)} 운동 기록
                </h3>
                <button
                  type="button"
                  onClick={() => handleStartNewLogForDate(selectedDate)}
                  className="inline-flex items-center gap-1 text-xs font-extrabold text-blue-600 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-full transition"
                >
                  <Plus className="w-3.5 h-3.5" /> 이 날 운동 기록하기
                </button>
              </div>

              {selectedDayWorkouts.length === 0 ? (
                <div
                  className={`rounded-3xl border border-dashed p-8 text-center space-y-2 ${
                    darkMode
                      ? 'bg-slate-900/50 border-slate-800'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <p className="text-xs font-semibold text-slate-400">
                    등록된 운동 기록이 없습니다.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleStartNewLogForDate(selectedDate)}
                    className="inline-flex items-center gap-1.5 text-xs font-extrabold text-white bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-xl transition"
                  >
                    <PlusCircle className="w-4 h-4" /> 첫 운동 기록 추가
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedDayWorkouts.map((w) => {
                    const isExpanded = !!expandedWorkoutIds[w.id];
                    const totalVol = w.sport === 'fitness' ? calcFitnessTotalVolume(w) : 0;
                    const bodyPartsSummary =
                      w.sport === 'fitness' ? getFitnessBodyPartsSummary(w) : '';

                    return (
                      <div
                        key={w.id}
                        className={`rounded-3xl border p-4 shadow-2xs space-y-3 ${
                          darkMode
                            ? 'bg-slate-900 border-slate-800'
                            : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-[11px] font-extrabold px-2.5 py-1 rounded-full ${
                              w.sport === 'fitness'
                                ? 'bg-blue-600 text-white'
                                : w.sport === 'golf'
                                ? 'bg-emerald-600 text-white'
                                : 'bg-orange-500 text-white'
                            }`}
                          >
                            {w.sport === 'fitness'
                              ? `헬스 · ${w.routineName || '자유 운동'}`
                              : w.sport === 'golf'
                              ? w.golfType === 'field'
                                ? '필드 라운딩'
                                : w.golfType === 'screen'
                                ? '스크린 골프'
                                : '골프 연습장'
                              : '하이킹'}
                          </span>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setShareTargetWorkout(w)}
                              className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-lg border transition ${
                                darkMode
                                  ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                              }`}
                            >
                              <Share2 className="w-3 h-3" /> 공유
                            </button>
                            <button
                              type="button"
                              onClick={() => handleEditWorkout(w)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition"
                              title="수정"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteWorkout(w.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                              title="삭제"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {w.sport === 'fitness' && (
                          <div className="flex flex-col items-start gap-2">
                            {w.duration > 0 && (
                              <span
                                className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-md ${
                                  darkMode
                                    ? 'bg-slate-800 text-slate-300'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                <Clock className="w-3.5 h-3.5 text-slate-400" />
                                {w.duration}분
                                {w.startTime && w.endTime
                                  ? ` (${w.startTime}~${w.endTime})`
                                  : ''}
                              </span>
                            )}

                            {totalVol > 0 && (
                              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md">
                                총 중량 {totalVol.toLocaleString()}kg
                              </span>
                            )}

                            {bodyPartsSummary && (
                              <div
                                className={`text-sm font-extrabold ${
                                  darkMode ? 'text-slate-100' : 'text-slate-800'
                                }`}
                              >
                                {bodyPartsSummary}
                              </div>
                            )}

                            <button
                              type="button"
                              onClick={() =>
                                setExpandedWorkoutIds((prev) => ({
                                  ...prev,
                                  [w.id]: !prev[w.id],
                                }))
                              }
                              className="inline-flex items-center gap-1 text-xs font-bold text-slate-400 hover:text-blue-600 pt-0.5"
                            >
                              {isExpanded ? (
                                <>
                                  <ChevronUp className="w-3.5 h-3.5" /> 세트 상세 접기
                                </>
                              ) : (
                                <>
                                  <ChevronDown className="w-3.5 h-3.5" /> 세트 상세 보기
                                </>
                              )}
                            </button>

                            {isExpanded && (
                              <div
                                className={`w-full rounded-2xl p-3 space-y-2 border text-xs ${
                                  darkMode
                                    ? 'bg-slate-800/60 border-slate-700'
                                    : 'bg-slate-50 border-slate-100'
                                }`}
                              >
                                {(w.exercises || []).map((ex) => (
                                  <div
                                    key={ex.id}
                                    className="flex items-start justify-between gap-2"
                                  >
                                    <span className="font-bold">
                                      <span className="text-blue-500 mr-1">[{ex.part}]</span>
                                      {ex.name}
                                    </span>
                                    <span className="text-slate-500 text-right">
                                      {ex.type === 'weight'
                                        ? (ex.sets || [])
                                            .map((s) => `${s.weight}kg×${s.reps}`)
                                            .join(', ')
                                        : (ex.sets || [])
                                            .map((s) => `${s.minutes}분 (${s.distance}km)`)
                                            .join(', ')}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        {w.sport === 'golf' && (
                          <div className="flex flex-col items-start gap-2">
                            <div
                              className={`text-sm font-extrabold flex items-center gap-1.5 ${
                                darkMode ? 'text-slate-100' : 'text-slate-800'
                              }`}
                            >
                              <MapPin className="w-4 h-4 text-emerald-500 shrink-0" />
                              <span>{w.venue}</span>
                            </div>

                            {w.golfType === 'field' || w.golfType === 'screen' ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md">
                                <Trophy className="w-3.5 h-3.5 text-emerald-600" />
                                {w.score}타
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md">
                                <Clock className="w-3.5 h-3.5 text-emerald-600" />
                                {w.duration || 0}분 · 볼 {w.ballsCount || 0}구
                              </span>
                            )}

                            {w.golfType === 'field' && w.weather && (
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 bg-sky-50 px-2.5 py-1 rounded-md">
                                <Sun className="w-3.5 h-3.5 text-amber-500" />
                                {w.weather.condition} {w.weather.temp}°C · 바람{' '}
                                {w.weather.wind}m/s
                              </span>
                            )}

                            {(() => {
                              const compList = Array.isArray(w.companions)
                                ? w.companions
                                : w.companions
                                ? String(w.companions)
                                    .split(',')
                                    .map((c) => c.trim())
                                    .filter(Boolean)
                                : [];
                              return compList.length > 0 ? (
                                <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-500 pt-0.5">
                                  <Users className="w-3.5 h-3.5 text-slate-400" />
                                  <span>동반자:</span>
                                  {compList.map((person, pIdx) => (
                                    <span
                                      key={pIdx}
                                      className={`px-2 py-0.5 rounded-md font-bold ${
                                        darkMode
                                          ? 'bg-slate-800 text-slate-200'
                                          : 'bg-slate-100 text-slate-700'
                                      }`}
                                    >
                                      {person}
                                    </span>
                                  ))}
                                </div>
                              ) : null;
                            })()}
                          </div>
                        )}

                        {w.sport === 'hiking' && (
                          <div className="flex flex-col items-start gap-2">
                            <div
                              className={`text-sm font-extrabold flex items-center gap-1.5 ${
                                darkMode ? 'text-slate-100' : 'text-slate-800'
                              }`}
                            >
                              <MapPin className="w-4 h-4 text-orange-500 shrink-0" />
                              <span>{w.course}</span>
                            </div>

                            {w.duration > 0 && (
                              <span
                                className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-md ${
                                  darkMode
                                    ? 'bg-slate-800 text-slate-300'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                <Clock className="w-3.5 h-3.5 text-slate-400" />
                                {w.duration}분
                                {w.startTime && w.endTime
                                  ? ` (${w.startTime}~${w.endTime})`
                                  : ''}
                              </span>
                            )}

                            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-orange-700 bg-orange-50 px-2.5 py-1 rounded-md">
                              거리 {w.distance || 0}km · 최고 고도{' '}
                              {getHikingPeakElevation(w)}m
                            </span>

                            {(() => {
                              const compList = Array.isArray(w.companions)
                                ? w.companions
                                : w.companions
                                ? String(w.companions)
                                    .split(',')
                                    .map((c) => c.trim())
                                    .filter(Boolean)
                                : [];
                              return compList.length > 0 ? (
                                <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-500 pt-0.5">
                                  <Users className="w-3.5 h-3.5 text-slate-400" />
                                  <span>동반자:</span>
                                  {compList.map((person, pIdx) => (
                                    <span
                                      key={pIdx}
                                      className={`px-2 py-0.5 rounded-md font-bold ${
                                        darkMode
                                          ? 'bg-slate-800 text-slate-200'
                                          : 'bg-slate-100 text-slate-700'
                                      }`}
                                    >
                                      {person}
                                    </span>
                                  ))}
                                </div>
                              ) : null;
                            })()}

                            {w.weather && (
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 bg-sky-50 px-2.5 py-1 rounded-md">
                                <Sun className="w-3.5 h-3.5 text-amber-500" />
                                {w.weather.condition} {w.weather.temp}°C · 바람{' '}
                                {w.weather.wind}m/s
                              </span>
                            )}

                            <div className="w-full pt-1">
                              <GpsRouteMapCanvas
                                track={w.gpsTrack}
                                height={140}
                                compact
                                darkMode={darkMode}
                              />
                            </div>

                            <HikingElevationChart
                              track={w.gpsTrack}
                              elevationGain={w.elevationGain}
                              darkCard={darkMode}
                            />
                          </div>
                        )}

                        {w.memo && (
                          <p
                            className={`text-xs pt-2 border-t ${
                              darkMode
                                ? 'border-slate-800 text-slate-400'
                                : 'border-slate-100 text-slate-500'
                            }`}
                          >
                            {w.memo}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}

        {/* =================================================================== */}
        {/* 2. 운동 기록 탭                                                      */}
        {/* =================================================================== */}
        {activeTab === 'log' && (
          <div className="space-y-4">
            <section
              className={`rounded-3xl border p-4 shadow-xs space-y-3 relative ${
                darkMode
                  ? 'bg-slate-900 border-slate-800'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold text-slate-400">기록 날짜</span>
                  <div className="text-sm font-extrabold">
                    {formatDateKorean(selectedDate)}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const [y, m] = selectedDate.split('-').map(Number);
                    setLogPickerMonth({ year: y, month: m });
                    setIsLogDatePickerOpen((prev) => !prev);
                  }}
                  className={`inline-flex items-center gap-2 text-xs font-extrabold px-3.5 py-2 rounded-xl border transition ${
                    isLogDatePickerOpen
                      ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                      : darkMode
                      ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <CalendarIcon className="w-3.5 h-3.5" />
                  <span>{selectedDate}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${
                      isLogDatePickerOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              </div>

              {isLogDatePickerOpen && (
                <div
                  className={`rounded-2xl border p-3.5 shadow-lg space-y-2.5 transition-all ${
                    darkMode
                      ? 'bg-slate-800/95 border-slate-700'
                      : 'bg-slate-50/95 border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() =>
                        setLogPickerMonth((prev) =>
                          prev.month === 1
                            ? { year: prev.year - 1, month: 12 }
                            : { year: prev.year, month: prev.month - 1 }
                        )
                      }
                      className={`p-1.5 rounded-lg border ${
                        darkMode
                          ? 'bg-slate-900 border-slate-700 text-slate-300'
                          : 'bg-white border-slate-200 text-slate-600'
                      }`}
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-xs font-extrabold">
                      {logPickerMonth.year}년 {logPickerMonth.month}월
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setLogPickerMonth((prev) =>
                          prev.month === 12
                            ? { year: prev.year + 1, month: 1 }
                            : { year: prev.year, month: prev.month + 1 }
                        )
                      }
                      className={`p-1.5 rounded-lg border ${
                        darkMode
                          ? 'bg-slate-900 border-slate-700 text-slate-300'
                          : 'bg-white border-slate-200 text-slate-600'
                      }`}
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-7 text-center text-[10px] font-bold text-slate-400">
                    <span className="text-rose-400">일</span>
                    <span>월</span>
                    <span>화</span>
                    <span>수</span>
                    <span>목</span>
                    <span>금</span>
                    <span className="text-blue-400">토</span>
                  </div>

                  <div className="grid grid-cols-7 gap-1">
                    {logPickerDays.map((cell, idx) => {
                      if (!cell) return <div key={`lp-empty-${idx}`} className="h-8" />;
                      const isSel = cell.dateStr === selectedDate;
                      const isTod = cell.dateStr === TODAY_STR;
                      return (
                        <button
                          key={cell.dateStr}
                          type="button"
                          onClick={() => {
                            setSelectedDate(cell.dateStr);
                            setIsLogDatePickerOpen(false);
                          }}
                          className={`h-8 rounded-xl text-xs font-bold transition ${
                            isSel
                              ? 'bg-blue-600 text-white font-extrabold shadow-2xs'
                              : isTod
                              ? darkMode
                                ? 'bg-slate-900 text-blue-400 ring-1 ring-blue-500/40'
                                : 'bg-white text-blue-600 ring-1 ring-blue-300'
                              : darkMode
                              ? 'hover:bg-slate-700 text-slate-200'
                              : 'hover:bg-white text-slate-700'
                          }`}
                        >
                          {cell.day}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'fitness', label: '헬스', icon: Dumbbell },
                  { id: 'golf', label: '골프', icon: Flag },
                  { id: 'hiking', label: '하이킹', icon: Mountain },
                ].map((item) => {
                  const Icon = item.icon;
                  const active = logSport === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectSportTab(item.id)}
                      className={`py-2.5 rounded-2xl border text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${
                        active
                          ? SPORT_META[item.id].activeBg
                          : darkMode
                          ? 'bg-slate-800 border-slate-700 text-slate-300'
                          : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 2-A. 헬스 기록 입력 */}
            {logSport === 'fitness' && (
              <div className="space-y-4">
                <section
                  className={`rounded-3xl border p-4 shadow-xs space-y-3 ${
                    darkMode
                      ? 'bg-slate-900 border-slate-800'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold">루틴 선택</span>
                    <div className="flex items-center gap-1.5">
                      {activeRoutineId &&
                        !['rt-full', 'rt-upper', 'rt-lower'].includes(activeRoutineId) && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCustomRoutine(activeRoutineId)}
                            className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 transition"
                            title="선택된 커스텀 루틴 삭제"
                          >
                            <Trash2 className="w-3 h-3" /> 삭제
                          </button>
                        )}
                      {activeRoutineId && isCurrentRoutineModified && (
                        <button
                          type="button"
                          onClick={handleOverwriteActiveRoutine}
                          className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white transition"
                        >
                          <BookmarkCheck className="w-3.5 h-3.5" /> 루틴 업데이트
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setIsSaveRoutineModalOpen(true)}
                        className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-600 transition"
                      >
                        <Plus className="w-3.5 h-3.5" /> 새 루틴
                      </button>
                    </div>
                  </div>

                  <div className="flex gap-1.5 overflow-x-auto pb-1">
                    {routines.map((rt) => {
                      const isSelected = activeRoutineId === rt.id;
                      return (
                        <button
                          key={rt.id}
                          type="button"
                          onClick={() => handleApplyRoutine(rt)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border shrink-0 transition flex items-center gap-1.5 ${
                            isSelected
                              ? 'bg-blue-600 text-white border-blue-600'
                              : darkMode
                              ? 'bg-slate-800 border-slate-700 text-slate-300'
                              : 'bg-slate-50 border-slate-200 text-slate-600'
                          }`}
                        >
                          <span>{rt.name}</span>
                          {isSelected && isCurrentRoutineModified && (
                            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-400 text-slate-900 font-black">
                              수정됨
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* 운동 시작 & 경과 타이머 바 */}
                  <div
                    className={`rounded-2xl p-3 border flex items-center justify-between gap-2 ${
                      workoutStartTime
                        ? darkMode
                          ? 'bg-blue-950/50 border-blue-800/80'
                          : 'bg-blue-50/80 border-blue-200'
                        : darkMode
                        ? 'bg-slate-800/70 border-slate-700'
                        : 'bg-slate-50 border-slate-200/80'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Clock
                        className={`w-4 h-4 shrink-0 ${
                          workoutStartTime ? 'text-blue-600 animate-pulse' : 'text-slate-400'
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="text-[11px] font-extrabold truncate">
                          {workoutStartTime
                            ? `진행 중 · ${formatSeconds(workoutElapsedSec)}`
                            : '운동 시작 타이머'}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {workoutStartTime
                            ? `${workoutStartTime} 시작됨`
                            : '시작 또는 세트 체크 시 측정'}
                        </div>
                      </div>
                    </div>

                    {!workoutStartTime ? (
                      <button
                        type="button"
                        onClick={() => {
                          setWorkoutStartTime(getCurrentHHMM());
                          setWorkoutElapsedSec(0);
                          showToast('헬스 운동 시간 측정을 시작합니다!');
                        }}
                        className="inline-flex items-center gap-1 text-xs font-extrabold px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-2xs shrink-0 transition"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" /> 운동 시작
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setWorkoutStartTime(null);
                          setWorkoutElapsedSec(0);
                          showToast('운동 타이머가 초기화되었습니다.');
                        }}
                        className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1.5 rounded-xl border shrink-0 transition ${
                          darkMode
                            ? 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        초기화
                      </button>
                    )}
                  </div>

                  {/* 세트 휴식 타이머 바 */}
                  <div
                    className={`rounded-2xl p-3 border flex items-center justify-between gap-2 ${
                      darkMode
                        ? 'bg-slate-800/70 border-slate-700'
                        : 'bg-slate-50 border-slate-200/80'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Timer className="w-4 h-4 text-blue-600 shrink-0" />
                      <div>
                        <div className="text-[11px] font-extrabold">
                          {isRestRunning
                            ? `휴식 남은 시간: ${formatSeconds(restRemainingSec)}`
                            : '세트 휴식 타이머'}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          체크 시 자동 카운트다운
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={restDurationSec}
                        onChange={(e) => setRestDurationSec(Number(e.target.value))}
                        className={`text-xs font-extrabold px-2.5 py-1.5 rounded-xl border ${
                          darkMode
                            ? 'bg-slate-900 border-slate-700 text-slate-200'
                            : 'bg-white border-slate-200 text-slate-700'
                        }`}
                      >
                        <option value={30}>30초</option>
                        <option value={60}>60초</option>
                        <option value={90}>90초</option>
                        <option value={120}>120초</option>
                        <option value={180}>180초</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => {
                          setRestTimerEnabled((prev) => !prev);
                          if (isRestRunning) setIsRestRunning(false);
                        }}
                        className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center ${
                          restTimerEnabled
                            ? 'bg-blue-600 justify-end'
                            : darkMode
                            ? 'bg-slate-700 justify-start'
                            : 'bg-slate-300 justify-start'
                        }`}
                        title="세트 휴식 타이머 온/오프"
                      >
                        <span className="w-5 h-5 rounded-full bg-white shadow-xs block" />
                      </button>
                    </div>
                  </div>
                </section>

                {fitnessExercises.map((ex, exIdx) => {
                  const prevStats = getPreviousExerciseStats(
                    ex.id,
                    workouts,
                    selectedDate
                  );
                  return (
                    <section
                      key={`${ex.id}-${exIdx}`}
                      className={`rounded-3xl border p-4 shadow-xs space-y-3 ${
                        darkMode
                          ? 'bg-slate-900 border-slate-800'
                          : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-md bg-blue-50 text-blue-600">
                              {ex.part}
                            </span>
                            <h4 className="text-sm font-extrabold">{ex.name}</h4>
                          </div>
                          {prevStats && (
                            <p className="text-[11px] text-slate-400 mt-1">
                              {prevStats.label}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleMoveExercise(exIdx, -1)}
                            disabled={exIdx === 0}
                            className={`p-1.5 rounded-lg border disabled:opacity-30 ${
                              darkMode
                                ? 'border-slate-700 text-slate-300'
                                : 'border-slate-200 text-slate-600'
                            }`}
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveExercise(exIdx, 1)}
                            disabled={exIdx === fitnessExercises.length - 1}
                            className={`p-1.5 rounded-lg border disabled:opacity-30 ${
                              darkMode
                                ? 'border-slate-700 text-slate-300'
                                : 'border-slate-200 text-slate-600'
                            }`}
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveExercise(exIdx)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {ex.type === 'weight' ? (
                        <div className="space-y-2">
                          <div className="grid grid-cols-12 text-center text-[11px] font-bold text-slate-400">
                            <span className="col-span-2">세트</span>
                            <span className="col-span-4">무게 (kg)</span>
                            <span className="col-span-4">횟수 (회)</span>
                            <span className="col-span-2">완료</span>
                          </div>

                          {ex.sets.map((s, sIdx) => (
                            <div
                              key={s.id}
                              className="grid grid-cols-12 items-center gap-2"
                            >
                              <button
                                type="button"
                                onClick={() => handleRemoveSet(exIdx, sIdx)}
                                className="col-span-2 text-xs font-extrabold text-slate-400 hover:text-rose-500 py-2"
                              >
                                {sIdx + 1} ×
                              </button>
                              <input
                                type="number"
                                value={s.weight}
                                onChange={(e) =>
                                  handleUpdateSetValue(
                                    exIdx,
                                    sIdx,
                                    'weight',
                                    e.target.value
                                  )
                                }
                                className={`col-span-4 py-2 rounded-xl border text-center text-sm font-extrabold ${
                                  darkMode
                                    ? 'bg-slate-800 border-slate-700 text-white'
                                    : 'bg-slate-50 border-slate-200 text-slate-900'
                                }`}
                              />
                              <input
                                type="number"
                                value={s.reps}
                                onChange={(e) =>
                                  handleUpdateSetValue(
                                    exIdx,
                                    sIdx,
                                    'reps',
                                    e.target.value
                                  )
                                }
                                className={`col-span-4 py-2 rounded-xl border text-center text-sm font-extrabold ${
                                  darkMode
                                    ? 'bg-slate-800 border-slate-700 text-white'
                                    : 'bg-slate-50 border-slate-200 text-slate-900'
                                }`}
                              />
                              <div className="col-span-2 flex justify-center">
                                <button
                                  type="button"
                                  onClick={() => handleToggleSetComplete(exIdx, sIdx)}
                                  className={`w-9 h-9 rounded-xl border flex items-center justify-center transition ${
                                    s.completed
                                      ? 'bg-blue-600 border-blue-600 text-white'
                                      : darkMode
                                      ? 'bg-slate-800 border-slate-700 text-slate-500'
                                      : 'bg-slate-50 border-slate-200 text-slate-400'
                                  }`}
                                >
                                  <Check className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          ))}

                          <button
                            type="button"
                            onClick={() => handleAddSet(exIdx)}
                            className={`w-full py-2 rounded-xl border border-dashed text-xs font-extrabold transition ${
                              darkMode
                                ? 'border-slate-700 text-slate-400 hover:bg-slate-800'
                                : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                            }`}
                          >
                            + 세트 추가
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="grid grid-cols-12 text-center text-[11px] font-bold text-slate-400">
                            <span className="col-span-5">시간 (분)</span>
                            <span className="col-span-5">거리 (km)</span>
                            <span className="col-span-2">완료</span>
                          </div>

                          {ex.sets.map((s, sIdx) => (
                            <div
                              key={s.id}
                              className="grid grid-cols-12 items-center gap-2"
                            >
                              <input
                                type="number"
                                value={s.minutes}
                                onChange={(e) =>
                                  handleUpdateSetValue(
                                    exIdx,
                                    sIdx,
                                    'minutes',
                                    e.target.value
                                  )
                                }
                                className={`col-span-5 py-2 rounded-xl border text-center text-sm font-extrabold ${
                                  darkMode
                                    ? 'bg-slate-800 border-slate-700 text-white'
                                    : 'bg-slate-50 border-slate-200 text-slate-900'
                                }`}
                              />
                              <input
                                type="number"
                                step="0.1"
                                value={s.distance}
                                onChange={(e) =>
                                  handleUpdateSetValue(
                                    exIdx,
                                    sIdx,
                                    'distance',
                                    e.target.value
                                  )
                                }
                                className={`col-span-5 py-2 rounded-xl border text-center text-sm font-extrabold ${
                                  darkMode
                                    ? 'bg-slate-800 border-slate-700 text-white'
                                    : 'bg-slate-50 border-slate-200 text-slate-900'
                                }`}
                              />
                              <div className="col-span-2 flex justify-center">
                                <button
                                  type="button"
                                  onClick={() => handleToggleSetComplete(exIdx, sIdx)}
                                  className={`w-9 h-9 rounded-xl border flex items-center justify-center transition ${
                                    s.completed
                                      ? 'bg-blue-600 border-blue-600 text-white'
                                      : darkMode
                                      ? 'bg-slate-800 border-slate-700 text-slate-500'
                                      : 'bg-slate-50 border-slate-200 text-slate-400'
                                  }`}
                                >
                                  <Check className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </section>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setIsAddExerciseOpen(true)}
                  className={`w-full py-3 rounded-2xl border border-dashed text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${
                    darkMode
                      ? 'bg-slate-900 border-slate-700 text-blue-400 hover:bg-slate-800'
                      : 'bg-white border-blue-200 text-blue-600 hover:bg-blue-50'
                  }`}
                >
                  <Plus className="w-4 h-4" /> 운동 종목 추가하기
                </button>

                <textarea
                  rows={2}
                  value={fitnessMemo}
                  onChange={(e) => setFitnessMemo(e.target.value)}
                  placeholder="오늘 헬스 컨디션이나 특이사항을 메모해 보세요."
                  className={`w-full p-3.5 rounded-2xl border text-xs font-medium ${
                    darkMode
                      ? 'bg-slate-900 border-slate-800 text-white'
                      : 'bg-white border-slate-200 text-slate-800'
                  }`}
                />
              </div>
            )}

            {/* 2-B. 골프 기록 입력 */}
            {logSport === 'golf' && (
              <div
                className={`rounded-3xl border p-4 shadow-xs space-y-4 ${
                  darkMode
                    ? 'bg-slate-900 border-slate-800'
                    : 'bg-white border-slate-200'
                }`}
              >
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'field', label: '필드' },
                    { id: 'screen', label: '스크린' },
                    { id: 'range', label: '연습장' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => handleChangeGolfType(tab.id)}
                      className={`py-2.5 rounded-xl text-xs font-extrabold border transition ${
                        golfType === tab.id
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : darkMode
                          ? 'bg-slate-800 text-slate-300 border-slate-700'
                          : 'bg-slate-50 text-slate-600 border-slate-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="relative">
                  <label className="block text-xs font-bold text-slate-500 mb-1">
                    {golfType === 'field'
                      ? '골프장 (코스명)'
                      : golfType === 'screen'
                      ? '스크린 코스명'
                      : '연습장 이름'}
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={golfVenue}
                      onFocus={() => setIsGolfVenueFocused(true)}
                      onBlur={() => setTimeout(() => setIsGolfVenueFocused(false), 180)}
                      onChange={(e) => setGolfVenue(e.target.value)}
                      placeholder={
                        golfType === 'field'
                          ? '예: 힐마루 CC, 레이크사이드...'
                          : golfType === 'screen'
                          ? '예: 스카이72, 남서울 CC...'
                          : '예: GDR 아카데미, 쇼골프...'
                      }
                      className={`w-full pl-3.5 pr-9 py-2.5 rounded-xl border text-sm font-bold focus:outline-none focus:border-emerald-500 ${
                        darkMode
                          ? 'bg-slate-800 border-slate-700 text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                    />
                    {golfVenue && (
                      <button
                        type="button"
                        onClick={() => setGolfVenue('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {isGolfVenueFocused && golfVenueSuggestions.length > 0 && (
                    <div
                      className={`absolute left-0 right-0 mt-1 z-30 rounded-2xl border shadow-lg overflow-hidden ${
                        darkMode
                          ? 'bg-slate-800 border-slate-700'
                          : 'bg-white border-slate-200'
                      }`}
                    >
                      {golfVenueSuggestions.map((item) => (
                        <button
                          key={item.name}
                          type="button"
                          onMouseDown={() => {
                            setGolfVenue(item.name);
                            setIsGolfVenueFocused(false);
                          }}
                          className={`w-full px-3.5 py-2.5 text-left text-xs flex items-center justify-between border-b last:border-b-0 ${
                            darkMode
                              ? 'border-slate-700 hover:bg-slate-700 text-slate-100'
                              : 'border-slate-100 hover:bg-emerald-50 text-slate-800'
                          }`}
                        >
                          <span className="font-extrabold">{item.name}</span>
                          <span className="text-[11px] text-slate-400">{item.region}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {recentGolfVenues.length > 0 && (
                    <div className="mt-2 space-y-1">
                      <span className="text-[10px] font-bold text-slate-400 block">
                        최근 이용 {golfType === 'field' ? '골프장' : golfType === 'screen' ? '스크린' : '연습장'}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {recentGolfVenues.slice(0, 3).map((v) => (
                          <button
                            key={v}
                            type="button"
                            onClick={() => setGolfVenue(v)}
                            className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border transition ${
                              golfVenue === v
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : darkMode
                                ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-emerald-50'
                            }`}
                          >
                            {v}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {golfType === 'field' || golfType === 'screen' ? (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-1">
                        최종 타수 (타)
                      </label>
                      <input
                        type="number"
                        value={golfScore}
                        onChange={(e) => setGolfScore(e.target.value)}
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-extrabold ${
                          darkMode
                            ? 'bg-slate-800 border-slate-700 text-white'
                            : 'bg-slate-50 border-slate-200 text-slate-900'
                        }`}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-1">
                        동반자
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={companionInput}
                          onChange={(e) => setCompanionInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              const name = companionInput.trim();
                              if (name && !golfCompanions.includes(name)) {
                                setGolfCompanions((prev) => [...prev, name]);
                              }
                              setCompanionInput('');
                            }
                          }}
                          placeholder="이름 입력 후 추가"
                          className={`flex-1 px-3.5 py-2.5 rounded-xl border text-sm font-medium ${
                            darkMode
                              ? 'bg-slate-800 border-slate-700 text-white'
                              : 'bg-slate-50 border-slate-200 text-slate-900'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const name = companionInput.trim();
                            if (name && !golfCompanions.includes(name)) {
                              setGolfCompanions((prev) => [...prev, name]);
                            }
                            setCompanionInput('');
                          }}
                          className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shrink-0 transition"
                        >
                          추가
                        </button>
                      </div>

                      {golfCompanions.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {golfCompanions.map((person) => (
                            <span
                              key={person}
                              className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-lg border ${
                                darkMode
                                  ? 'bg-slate-800 border-slate-700 text-slate-200'
                                  : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                              }`}
                            >
                              <span>{person}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  setGolfCompanions((prev) =>
                                    prev.filter((p) => p !== person)
                                  )
                                }
                                className="text-slate-400 hover:text-rose-500"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {golfType === 'field' && (
                      <div className="rounded-2xl bg-sky-50 border border-sky-100 p-3 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 font-bold text-sky-900">
                          <Sun className="w-4 h-4 text-amber-500" />
                          <span>
                            {golfVenue.trim() ? `${golfVenue.trim()} · ` : ''}
                            {outdoorWeather.condition} {outdoorWeather.temp}°C
                          </span>
                        </div>
                        <span className="font-semibold text-sky-700">
                          바람 {outdoorWeather.wind}m/s
                        </span>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-1">
                        연습 시간 (분)
                      </label>
                      <input
                        type="number"
                        value={golfDuration}
                        onChange={(e) => setGolfDuration(e.target.value)}
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-extrabold ${
                          darkMode
                            ? 'bg-slate-800 border-slate-700 text-white'
                            : 'bg-slate-50 border-slate-200 text-slate-900'
                        }`}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-1">
                        연습 볼 수 (구)
                      </label>
                      <input
                        type="number"
                        value={golfBallsCount}
                        onChange={(e) => setGolfBallsCount(e.target.value)}
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-extrabold ${
                          darkMode
                            ? 'bg-slate-800 border-slate-700 text-white'
                            : 'bg-slate-50 border-slate-200 text-slate-900'
                        }`}
                      />
                    </div>
                  </div>
                )}

                <textarea
                  rows={2}
                  value={golfMemo}
                  onChange={(e) => setGolfMemo(e.target.value)}
                  placeholder="라운딩 소감이나 연습 포인트를 기록해 보세요."
                  className={`w-full p-3 rounded-2xl border text-xs font-medium ${
                    darkMode
                      ? 'bg-slate-800 border-slate-700 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-800'
                  }`}
                />
              </div>
            )}

            {/* 2-C. 하이킹 기록 입력 + 브이월드 GPS 경로 트래킹 */}
            {logSport === 'hiking' && (
              <div className="space-y-4">
                <section
                  className={`rounded-3xl border p-4 shadow-xs space-y-3 ${
                    darkMode
                      ? 'bg-slate-900 border-slate-800'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Navigation className="w-4 h-4 text-orange-500" />
                      <span className="text-xs font-extrabold">실시간 GPS 경로 트래킹</span>
                    </div>
                    {isGpsTracking && (
                      <span className="text-xs font-extrabold text-orange-600 bg-orange-50 px-2.5 py-0.5 rounded-full animate-pulse">
                        {formatSeconds(gpsElapsedSec)} 기록 중
                      </span>
                    )}
                  </div>

                  <GpsRouteMapCanvas
                    track={gpsTrack}
                    height={165}
                    darkMode={darkMode}
                  />

                  {gpsStatusText && (
                    <p className="text-[11px] font-semibold text-slate-400">
                      {gpsStatusText}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={handleToggleGpsTracking}
                    className={`w-full py-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${
                      isGpsTracking
                        ? 'bg-rose-600 text-white'
                        : 'bg-orange-500 hover:bg-orange-600 text-white'
                    }`}
                  >
                    {isGpsTracking ? (
                      <>
                        <Square className="w-3.5 h-3.5 fill-current" /> 트래킹 종료 및 기록 반영
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" /> GPS 트래킹 시작
                      </>
                    )}
                  </button>
                </section>

                <section
                  className={`rounded-3xl border p-4 shadow-xs space-y-4 ${
                    darkMode
                      ? 'bg-slate-900 border-slate-800'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="relative">
                    <label className="block text-xs font-bold text-slate-500 mb-1">
                      등산 / 하이킹 코스명
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={hikingCourse}
                        onFocus={() => setIsHikingCourseFocused(true)}
                        onBlur={() =>
                          setTimeout(() => setIsHikingCourseFocused(false), 180)
                        }
                        onChange={(e) => setHikingCourse(e.target.value)}
                        placeholder="예: 북한산, 관악산, 남산, 오름..."
                        className={`w-full pl-3.5 pr-9 py-2.5 rounded-xl border text-sm font-bold focus:outline-none focus:border-orange-500 ${
                          darkMode
                            ? 'bg-slate-800 border-slate-700 text-white'
                            : 'bg-slate-50 border-slate-200 text-slate-900'
                        }`}
                      />
                      {hikingCourse && (
                        <button
                          type="button"
                          onClick={() => setHikingCourse('')}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {isHikingCourseFocused && hikingCourseSuggestions.length > 0 && (
                      <div
                        className={`absolute left-0 right-0 mt-1 z-30 rounded-2xl border shadow-lg overflow-hidden ${
                          darkMode
                            ? 'bg-slate-800 border-slate-700'
                            : 'bg-white border-slate-200'
                        }`}
                      >
                        {hikingCourseSuggestions.map((item) => (
                          <button
                            key={item.name}
                            type="button"
                            onMouseDown={() => {
                              setHikingCourse(item.name);
                              setHikingDistance(String(item.avgDist));
                              setHikingElevation(String(item.avgElev));
                              setIsHikingCourseFocused(false);
                            }}
                            className={`w-full px-3.5 py-2.5 text-left text-xs flex items-center justify-between border-b last:border-b-0 ${
                              darkMode
                                ? 'border-slate-700 hover:bg-slate-700 text-slate-100'
                                : 'border-slate-100 hover:bg-orange-50 text-slate-800'
                            }`}
                          >
                            <div>
                              <div className="font-extrabold">{item.name}</div>
                              <div className="text-[10px] text-slate-400">{item.region}</div>
                            </div>
                            <span className="text-[11px] font-bold text-orange-600">
                              {item.avgDist}km · +{item.avgElev}m
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {recentHikingCourses.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {recentHikingCourses.slice(0, 4).map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setHikingCourse(c)}
                            className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border ${
                              darkMode
                                ? 'bg-slate-800 border-slate-700 text-slate-300'
                                : 'bg-slate-50 border-slate-200 text-slate-600'
                            }`}
                          >
                            {c}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">
                        소요 시간 (분)
                      </label>
                      <input
                        type="number"
                        value={hikingDuration}
                        onChange={(e) => setHikingDuration(e.target.value)}
                        className={`w-full px-3 py-2.5 rounded-xl border text-sm font-extrabold ${
                          darkMode
                            ? 'bg-slate-800 border-slate-700 text-white'
                            : 'bg-slate-50 border-slate-200 text-slate-900'
                        }`}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">
                        거리 (km)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={hikingDistance}
                        onChange={(e) => setHikingDistance(e.target.value)}
                        className={`w-full px-3 py-2.5 rounded-xl border text-sm font-extrabold ${
                          darkMode
                            ? 'bg-slate-800 border-slate-700 text-white'
                            : 'bg-slate-50 border-slate-200 text-slate-900'
                        }`}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">
                        획득 고도 (m)
                      </label>
                      <input
                        type="number"
                        value={hikingElevation}
                        onChange={(e) => setHikingElevation(e.target.value)}
                        className={`w-full px-3 py-2.5 rounded-xl border text-sm font-extrabold ${
                          darkMode
                            ? 'bg-slate-800 border-slate-700 text-white'
                            : 'bg-slate-50 border-slate-200 text-slate-900'
                        }`}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1">
                      동반자
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={hikingCompanionInput}
                        onChange={(e) => setHikingCompanionInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            const name = hikingCompanionInput.trim();
                            if (name && !hikingCompanions.includes(name)) {
                              setHikingCompanions((prev) => [...prev, name]);
                            }
                            setHikingCompanionInput('');
                          }
                        }}
                        placeholder="이름 입력 후 추가"
                        className={`flex-1 px-3.5 py-2.5 rounded-xl border text-sm font-medium ${
                          darkMode
                            ? 'bg-slate-800 border-slate-700 text-white'
                            : 'bg-slate-50 border-slate-200 text-slate-900'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const name = hikingCompanionInput.trim();
                          if (name && !hikingCompanions.includes(name)) {
                            setHikingCompanions((prev) => [...prev, name]);
                          }
                          setHikingCompanionInput('');
                        }}
                        className="px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-extrabold shrink-0 transition"
                      >
                        추가
                      </button>
                    </div>

                    {hikingCompanions.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {hikingCompanions.map((person) => (
                          <span
                            key={person}
                            className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-lg border ${
                              darkMode
                                ? 'bg-slate-800 border-slate-700 text-slate-200'
                                : 'bg-orange-50 border-orange-200 text-orange-800'
                            }`}
                          >
                            <span>{person}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setHikingCompanions((prev) =>
                                  prev.filter((p) => p !== person)
                                )
                              }
                              className="text-slate-400 hover:text-rose-500"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="rounded-2xl bg-sky-50 border border-sky-100 p-3 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 font-bold text-sky-900">
                      <Sun className="w-4 h-4 text-amber-500" />
                      <span>
                        {hikingCourse.trim() ? `${hikingCourse.trim()} · ` : ''}
                        {outdoorWeather.condition} {outdoorWeather.temp}°C
                      </span>
                    </div>
                    <span className="font-semibold text-sky-700">
                      바람 {outdoorWeather.wind}m/s
                    </span>
                  </div>

                  <textarea
                    rows={2}
                    value={hikingMemo}
                    onChange={(e) => setHikingMemo(e.target.value)}
                    placeholder="코스 난이도나 풍경 메모를 남겨보세요."
                    className={`w-full p-3 rounded-2xl border text-xs font-medium ${
                      darkMode
                        ? 'bg-slate-800 border-slate-700 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-800'
                    }`}
                  />
                </section>
              </div>
            )}

            <button
              type="button"
              onClick={handleSaveWorkout}
              className={`w-full py-3.5 rounded-2xl text-white text-sm font-extrabold shadow-md transition ${
                logSport === 'golf'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : logSport === 'hiking'
                  ? 'bg-orange-500 hover:bg-orange-600'
                  : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              {editingWorkoutId ? '수정 내용 저장하기' : '운동 기록 저장하기'}
            </button>
          </div>
        )}

        {/* =================================================================== */}
        {/* 3. 통계 탭                                                           */}
        {/* =================================================================== */}
        {activeTab === 'stats' && (
          <div className="space-y-4">
            <section
              className={`rounded-3xl border p-4 shadow-xs space-y-3 ${
                darkMode
                  ? 'bg-slate-900 border-slate-800'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { id: 'all', label: '전체' },
                  { id: 'fitness', label: '헬스' },
                  { id: 'golf', label: '골프' },
                  { id: 'hiking', label: '하이킹' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatsSport(tab.id)}
                    className={`py-2 rounded-xl text-xs font-extrabold transition ${
                      statsSport === tab.id
                        ? 'bg-blue-600 text-white'
                        : darkMode
                        ? 'bg-slate-800 text-slate-300'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                {[
                  { id: 'thisWeek', label: '이번주' },
                  { id: 'thisMonth', label: '이번달' },
                  { id: 'custom', label: '기간 설정' },
                ].map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setStatsPeriod(p.id);
                      if (p.id === 'custom') setPeriodOffset(0);
                    }}
                    className={`py-2 rounded-xl text-xs font-extrabold border transition ${
                      statsPeriod === p.id
                        ? darkMode
                          ? 'bg-slate-700 border-slate-600 text-white'
                          : 'bg-slate-900 border-slate-900 text-white'
                        : darkMode
                        ? 'bg-slate-800/60 border-slate-800 text-slate-400 hover:text-slate-200'
                        : 'bg-slate-50 border-slate-200/70 text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {statsPeriod === 'custom' ? (
                <div
                  className={`p-3 rounded-2xl border space-y-2.5 ${
                    darkMode
                      ? 'bg-slate-800/70 border-slate-700'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="grid grid-cols-4 gap-1">
                    {[
                      { id: 'week', label: '주차별' },
                      { id: 'month', label: '월별' },
                      { id: 'year', label: '년별' },
                      { id: 'range', label: '직접 설정' },
                    ].map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => {
                          setCustomSubMode(sub.id);
                          setPeriodOffset(0);
                        }}
                        className={`py-1.5 rounded-lg text-[11px] font-extrabold transition ${
                          customSubMode === sub.id
                            ? 'bg-blue-600 text-white shadow-2xs'
                            : darkMode
                            ? 'text-slate-400 hover:text-slate-200'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        {sub.label}
                      </button>
                    ))}
                  </div>

                  {customSubMode !== 'range' ? (
                    <div
                      className={`flex items-center justify-between px-2 py-1.5 rounded-xl border ${
                        darkMode
                          ? 'bg-slate-900 border-slate-700'
                          : 'bg-white border-slate-200'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setPeriodOffset((prev) => prev - 1)}
                        className={`p-1.5 rounded-lg transition ${
                          darkMode ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-100 text-slate-600'
                        }`}
                        title="이전 기간"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>

                      <div className="text-center">
                        <div className="text-xs font-extrabold">{periodRangeBounds.title}</div>
                        <div className="text-[10px] font-semibold text-slate-400">
                          {periodRangeBounds.startStr} ~ {periodRangeBounds.endStr}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setPeriodOffset((prev) => prev + 1)}
                        className={`p-1.5 rounded-lg transition ${
                          darkMode ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-100 text-slate-600'
                        }`}
                        title="다음 기간"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <input
                        type="date"
                        value={customStartDate}
                        onChange={(e) => setCustomStartDate(e.target.value)}
                        className={`flex-1 min-w-0 text-xs font-bold px-2.5 py-1.5 rounded-xl border ${
                          darkMode
                            ? 'bg-slate-900 border-slate-700 text-slate-100'
                            : 'bg-white border-slate-200 text-slate-800'
                        }`}
                      />
                      <span className="text-xs font-extrabold text-slate-400">~</span>
                      <input
                        type="date"
                        value={customEndDate}
                        onChange={(e) => setCustomEndDate(e.target.value)}
                        className={`flex-1 min-w-0 text-xs font-bold px-2.5 py-1.5 rounded-xl border ${
                          darkMode
                            ? 'bg-slate-900 border-slate-700 text-slate-100'
                            : 'bg-white border-slate-200 text-slate-800'
                        }`}
                      />
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-[11px] font-semibold text-slate-400 text-right">
                  {periodRangeBounds.title} ({periodRangeBounds.startStr} ~ {periodRangeBounds.endStr})
                </div>
              )}
            </section>

            <section className="grid grid-cols-3 gap-2.5">
              <div
                className={`rounded-2xl border p-3.5 text-center ${
                  darkMode
                    ? 'bg-slate-900 border-slate-800'
                    : 'bg-white border-slate-200'
                }`}
              >
                <div className="text-[11px] font-bold text-slate-400">총 운동 횟수</div>
                <div className="text-lg font-extrabold text-blue-600 mt-0.5">
                  {periodStats.totalCount}회
                </div>
              </div>
              <div
                className={`rounded-2xl border p-3.5 text-center ${
                  darkMode
                    ? 'bg-slate-900 border-slate-800'
                    : 'bg-white border-slate-200'
                }`}
              >
                <div className="text-[11px] font-bold text-slate-400">총 운동 시간</div>
                <div className="text-lg font-extrabold text-emerald-600 mt-0.5">
                  {periodStats.totalMinutes}분
                </div>
              </div>
              <div
                className={`rounded-2xl border p-3.5 text-center ${
                  darkMode
                    ? 'bg-slate-900 border-slate-800'
                    : 'bg-white border-slate-200'
                }`}
              >
                <div className="text-[11px] font-bold text-slate-400">운동 일수</div>
                <div className="text-lg font-extrabold text-orange-500 mt-0.5">
                  {periodStats.activeDays}일
                </div>
              </div>
            </section>

            {statsSport === 'fitness' && (
              <div className="space-y-4">
                <section
                  className={`rounded-3xl border p-4 shadow-xs space-y-3 ${
                    darkMode
                      ? 'bg-slate-900 border-slate-800'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-extrabold">루틴별 총 중량 추이</h3>
                      <p className="text-[11px] text-slate-400">
                        점 또는 날짜 클릭 시 해당 일자 기록으로 이동
                      </p>
                    </div>
                    <select
                      value={statsRoutineFilter}
                      onChange={(e) => setStatsRoutineFilter(e.target.value)}
                      className={`text-xs font-extrabold px-2.5 py-1.5 rounded-xl border ${
                        darkMode
                          ? 'bg-slate-800 border-slate-700 text-slate-200'
                          : 'bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      {routines.map((rt) => (
                        <option key={rt.id} value={rt.name}>
                          {rt.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <LineTrendChart
                    data={routineVolumeHistory}
                    color="#2563EB"
                    unit="kg"
                    onPointClick={handleJumpToDateRecord}
                  />
                </section>

                <section
                  className={`rounded-3xl border p-4 shadow-xs space-y-3 ${
                    darkMode
                      ? 'bg-slate-900 border-slate-800'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-extrabold">종목별 최고 중량 / 시간</h3>
                      <p className="text-[11px] text-slate-400">
                        점 또는 날짜 클릭 시 해당 일자 기록으로 이동
                      </p>
                    </div>
                    {periodPerformedExercises.length > 0 && (
                      <select
                        value={activeStatsExerciseId}
                        onChange={(e) => setStatsExerciseId(e.target.value)}
                        className={`text-xs font-extrabold px-2.5 py-1.5 rounded-xl border ${
                          darkMode
                            ? 'bg-slate-800 border-slate-700 text-slate-200'
                            : 'bg-slate-50 border-slate-200 text-slate-700'
                        }`}
                      >
                        {periodPerformedExercises.map((ex) => (
                          <option key={ex.id} value={ex.id}>
                            {ex.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                  <LineTrendChart
                    data={exerciseHistory}
                    color="#3B82F6"
                    unit={selectedExerciseObj.type === 'weight' ? 'kg' : '분'}
                    onPointClick={handleJumpToDateRecord}
                  />
                </section>
              </div>
            )}

            {statsSport === 'golf' && (
              <section
                className={`rounded-3xl border p-4 shadow-xs space-y-3 ${
                  darkMode
                    ? 'bg-slate-900 border-slate-800'
                    : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold">
                      골프 타수 변화 추이 ({statsGolfType === 'field' ? '필드' : '스크린'})
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      점 또는 날짜 클릭 시 해당 일자 기록으로 이동
                    </p>
                  </div>

                  <div
                    className={`flex p-0.5 rounded-xl border ${
                      darkMode
                        ? 'bg-slate-800 border-slate-700'
                        : 'bg-slate-100 border-slate-200'
                    }`}
                  >
                    {[
                      { id: 'field', label: '필드' },
                      { id: 'screen', label: '스크린' },
                    ].map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setStatsGolfType(g.id)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-extrabold transition ${
                          statsGolfType === g.id
                            ? 'bg-emerald-600 text-white shadow-2xs'
                            : darkMode
                            ? 'text-slate-400 hover:text-slate-200'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        {g.label}
                      </button>
                    ))}
                  </div>
                </div>
                <LineTrendChart
                  data={golfScoreHistory}
                  color="#10B981"
                  unit="타"
                  invertY
                  onPointClick={handleJumpToDateRecord}
                />
              </section>
            )}

            {statsSport === 'hiking' && (
              <div className="space-y-4">
                <section
                  className={`rounded-3xl border p-4 shadow-xs space-y-3 ${
                    darkMode
                      ? 'bg-slate-900 border-slate-800'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <div>
                    <h3 className="text-sm font-extrabold">기간 내 누적 거리 추이</h3>
                    <p className="text-[11px] text-slate-400">
                      점 또는 날짜 클릭 시 해당 일자 기록으로 이동
                    </p>
                  </div>
                  <LineTrendChart
                    data={hikingDistanceCumulativeHistory}
                    color="#F97316"
                    unit="km"
                    onPointClick={handleJumpToDateRecord}
                  />
                </section>

                <section
                  className={`rounded-3xl border p-4 shadow-xs space-y-3 ${
                    darkMode
                      ? 'bg-slate-900 border-slate-800'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <div>
                    <h3 className="text-sm font-extrabold">기간 내 누적 고도 추이</h3>
                    <p className="text-[11px] text-slate-400">
                      점 또는 날짜 클릭 시 해당 일자 기록으로 이동
                    </p>
                  </div>
                  <LineTrendChart
                    data={hikingElevationCumulativeHistory}
                    color="#EA580C"
                    unit="m"
                    onPointClick={handleJumpToDateRecord}
                  />
                </section>
              </div>
            )}

            <section
              className={`rounded-3xl border p-4 shadow-xs space-y-3 ${
                darkMode
                  ? 'bg-slate-900 border-slate-800'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold">
                  기간 내 운동 내역 ({displayedHistoryList.length}건)
                </h3>
                <span className="text-[11px] text-slate-400">클릭 시 해당 날짜 이동</span>
              </div>

              {displayedHistoryList.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6">
                  선택한 기간에 해당하는 운동 기록이 없습니다.
                </p>
              ) : (
                <div className="space-y-2">
                  {displayedHistoryList.map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => handleJumpToDateRecord(w.date)}
                      className={`w-full p-3 rounded-2xl border text-left flex items-center justify-between gap-2 transition ${
                        darkMode
                          ? 'bg-slate-800/60 border-slate-700 hover:bg-slate-800'
                          : 'bg-slate-50 border-slate-100 hover:bg-blue-50/50'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              SPORT_META[w.sport]?.dotColor || 'bg-blue-500'
                            }`}
                          />
                          <span className="text-xs font-extrabold truncate">
                            {w.sport === 'fitness'
                              ? `헬스 · ${w.routineName || '자유 운동'}`
                              : w.sport === 'golf'
                              ? `${
                                  w.golfType === 'field'
                                    ? '필드'
                                    : w.golfType === 'screen'
                                    ? '스크린'
                                    : '연습장'
                                } · ${w.venue}`
                              : `하이킹 · ${w.course}`}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5 pl-4">
                          {formatDateKorean(w.date)}
                        </div>
                      </div>

                      <span className="text-xs font-extrabold text-slate-600 shrink-0">
                        {w.sport === 'fitness'
                          ? `${calcFitnessTotalVolume(w).toLocaleString()}kg`
                          : w.sport === 'golf'
                          ? w.golfType === 'range'
                            ? `${w.ballsCount || 0}구`
                            : `${w.score}타`
                          : `${w.distance || 0}km`}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {/* ===================================================================== */}
      {/* 운동 종목 추가 모달                                                     */}
      {/* ===================================================================== */}
      {isAddExerciseOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            className={`w-full max-w-md rounded-t-3xl sm:rounded-3xl border p-5 space-y-3.5 max-h-[86vh] flex flex-col ${
              darkMode
                ? 'bg-slate-900 border-slate-800 text-white'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between shrink-0">
              <h3 className="text-base font-extrabold">운동 종목 추가</h3>
              <button
                type="button"
                onClick={() => setIsAddExerciseOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative shrink-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={exerciseSearch}
                onChange={(e) => setExerciseSearch(e.target.value)}
                placeholder="운동 이름 검색..."
                className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-xs font-bold ${
                  darkMode
                    ? 'bg-slate-800 border-slate-700 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-900'
                }`}
              />
            </div>

            <div className="grid grid-cols-4 gap-1.5 shrink-0">
              {['전체', '가슴', '등', '어깨', '팔', '하체', '복부', '유산소'].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setExercisePartFilter(p)}
                  className={`py-2 rounded-xl text-xs font-extrabold transition ${
                    exercisePartFilter === p
                      ? 'bg-blue-600 text-white shadow-2xs'
                      : darkMode
                      ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            <div className="overflow-y-auto space-y-1.5 flex-1 min-h-[140px] pr-0.5">
              {filteredExerciseLibrary.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400">
                  검색 결과가 없습니다. 아래에서 새 운동을 직접 추가해 보세요!
                </div>
              ) : (
                filteredExerciseLibrary.map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => handleAddExercise(ex)}
                    className={`w-full p-3 rounded-2xl border text-left flex items-center justify-between transition ${
                      darkMode
                        ? 'bg-slate-800/60 border-slate-700 hover:bg-slate-800'
                        : 'bg-slate-50 border-slate-100 hover:bg-blue-50'
                    }`}
                  >
                    <div>
                      <span className="text-[11px] font-extrabold text-blue-600 mr-2">
                        {ex.part}
                      </span>
                      <span className="text-xs font-extrabold">{ex.name}</span>
                    </div>
                    <Plus className="w-4 h-4 text-blue-600" />
                  </button>
                ))
              )}
            </div>

            <div
              className={`pt-3 border-t space-y-2 shrink-0 ${
                darkMode ? 'border-slate-800' : 'border-slate-100'
              }`}
            >
              <div className="text-[11px] font-extrabold text-slate-400">
                목록에 없는 운동 직접 추가
              </div>
              <div className="flex gap-1.5">
                <select
                  value={customExPart}
                  onChange={(e) => {
                    const part = e.target.value;
                    setCustomExPart(part);
                    setCustomExType(part === '유산소' ? 'cardio' : 'weight');
                  }}
                  className={`px-2.5 py-2 rounded-xl border text-xs font-extrabold shrink-0 ${
                    darkMode
                      ? 'bg-slate-800 border-slate-700 text-slate-200'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  {['가슴', '등', '어깨', '팔', '하체', '복부', '유산소'].map((part) => (
                    <option key={part} value={part}>
                      {part}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={customExName}
                  onChange={(e) => setCustomExName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomExercise();
                    }
                  }}
                  placeholder="새 운동명 입력 (예: 덤벨 숄더 프레스)"
                  className={`flex-1 min-w-0 px-3 py-2 rounded-xl border text-xs font-bold ${
                    darkMode
                      ? 'bg-slate-800 border-slate-700 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
                />
                <button
                  type="button"
                  onClick={handleAddCustomExercise}
                  className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shrink-0 transition"
                >
                  추가
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 새 루틴 저장 모달                                                       */}
      {/* ===================================================================== */}
      {isSaveRoutineModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className={`w-full max-w-sm rounded-3xl border p-5 space-y-4 ${
              darkMode
                ? 'bg-slate-900 border-slate-800 text-white'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <h3 className="text-base font-extrabold">새 루틴으로 저장</h3>
            <input
              type="text"
              value={newRoutineTitle}
              onChange={(e) => setNewRoutineTitle(e.target.value)}
              placeholder="예: 주말 상체 집중 루틴"
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-bold ${
                darkMode
                  ? 'bg-slate-800 border-slate-700 text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-900'
              }`}
            />
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setIsSaveRoutineModalOpen(false)}
                className="py-2.5 rounded-xl border border-slate-200 text-xs font-extrabold"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleSaveCurrentAsRoutine}
                className="py-2.5 rounded-xl bg-blue-600 text-white text-xs font-extrabold"
              >
                저장하기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 하단 플로팅 휴식 타이머 & 네비게이션 바 (3탭)                             */}
      {/* ===================================================================== */}
      {isRestRunning && (
        <div className="fixed bottom-20 left-0 right-0 z-40 px-4 pointer-events-none">
          <div className="max-w-lg mx-auto pointer-events-auto rounded-2xl bg-slate-900/95 text-white border border-blue-500/40 shadow-xl px-4 py-3 flex items-center justify-between gap-3 backdrop-blur-md">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-blue-600/25 border border-blue-400/40 flex items-center justify-center shrink-0">
                <Timer className="w-4 h-4 text-blue-400 animate-pulse" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-bold text-blue-300">세트 휴식 중</div>
                <div className="text-base font-extrabold tracking-tight tabular-nums leading-tight">
                  {formatSeconds(restRemainingSec)}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setRestRemainingSec((prev) => Math.max(5, prev - 15))
                }
                className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-[11px] font-extrabold transition"
              >
                -15초
              </button>
              <button
                type="button"
                onClick={() => setRestRemainingSec((prev) => prev + 15)}
                className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-[11px] font-extrabold transition"
              >
                +15초
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsRestRunning(false);
                  setRestRemainingSec(0);
                }}
                className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-[11px] font-extrabold transition"
              >
                건너뛰기
              </button>
            </div>
          </div>
        </div>
      )}

      <nav
        className={`fixed bottom-0 left-0 right-0 z-30 border-t backdrop-blur-md transition-colors ${
          darkMode
            ? 'bg-slate-900/95 border-slate-800'
            : 'bg-white/95 border-slate-200'
        }`}
      >
        <div className="max-w-lg mx-auto grid grid-cols-3 py-2 px-4">
          {[
            { id: 'calendar', label: '캘린더', icon: CalendarIcon },
            { id: 'log', label: '운동 기록', icon: PlusCircle },
            { id: 'stats', label: '통계', icon: BarChart3 },
          ].map((nav) => {
            const Icon = nav.icon;
            const active = activeTab === nav.id;
            return (
              <button
                key={nav.id}
                type="button"
                onClick={() => setActiveTab(nav.id)}
                className={`flex flex-col items-center justify-center py-1.5 rounded-2xl transition ${
                  active
                    ? 'text-blue-600 font-extrabold'
                    : 'text-slate-400 hover:text-slate-600 font-semibold'
                }`}
              >
                <Icon className="w-5 h-5 mb-0.5" />
                <span className="text-[11px]">{nav.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}