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
  deleteUser,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  collection,
  writeBatch,
  getDocs,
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
  Sun,
  CloudRain,
  Wind,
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
  AlertTriangle,
  UserX,
  DatabaseZap,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
  LocateFixed,
  Camera,
  Sparkles,
  Award,
  TrendingUp,
  MoreVertical,
  MapPin,
} from 'lucide-react';

// ============================================================================
// 1. Firebase & V-World 설정
// ============================================================================
const firebaseConfig = {
  apiKey: 'AIzaSyB4UtvS2QOU8QzXkunNjWS2oy0lH2fbCtY',
  authDomain: 'fitlog-9fb21.firebaseapp.com',
  projectId: 'fitlog-9fb21',
  storageBucket: 'fitlog-9fb21.firebasestorage.app',
  messagingSenderId: '609124363783',
  appId: '1:609124363783:web:a1a5e7e474fda0fdfec4a2',
  measurementId: 'G-1DXRBHK0H3',
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'fitlog-prod';
const VWORLD_API_KEY = '57E64035-2E59-4055-9104-41427D710B73';

function FitLogLogo({ size = 36 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" fill="none" className="shrink-0">
      <defs>
        <linearGradient id="fitlogGrad" x1="0" y1="0" x2="512" y2="512" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1D4ED8" />
          <stop offset="52%" stopColor="#059669" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="140" fill="url(#fitlogGrad)" />
      <path
        d="M 152 386 L 152 158 C 152 140 166 126 184 126 L 266 126"
        stroke="#FFFFFF"
        strokeWidth="48"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M 152 276 L 222 214 L 266 254 L 382 128"
        stroke="#FFFFFF"
        strokeWidth="44"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M 332 126 L 384 126 L 384 178"
        stroke="#FFFFFF"
        strokeWidth="44"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// ============================================================================
// 2. 명언 & 380여 종 3단계 운동 데이터베이스 (tier 1: 기본, tier 2: 더보기 인기순, tier 3: 검색전용)
// ============================================================================
const ATHLETE_QUOTES = [
  { text: '나는 9,000번 이상 슛을 놓쳤고, 300번 가까이 졌다. 내가 성공한 이유는 계속 실패했기 때문이다.', author: '마이클 조던' },
  { text: '어제보다 나아지려는 집착이 평범함과 위대함을 가른다.', author: '코비 브라이언트' },
  { text: '오늘의 땀방울은 내일의 자신감이 된다.', author: '손흥민' },
  { text: '무슨 생각을 해, 그냥 하는 거지.', author: '김연아' },
  { text: '가장 어려운 점은 연습하기로 마음먹는 것이고, 그다음은 매일 반복하는 것이다.', author: '타이거 우즈' },
  { text: '한계는 두려움처럼 종종 환상에 불과하다.', author: '마이클 조던' },
  { text: '몸이 안 된다고 말할 때, 정신이 "한 번 더"라고 말하게 하라.', author: '아놀드 슈워제네거' },
  { text: '승리는 가장 끈기 있는 사람에게 돌아간다.', author: '라파엘 나달' },
  { text: '산 정상에 오르는 유일한 방법은 한 걸음씩 내딛는 것이다.', author: '에드먼드 힐러리' },
  { text: '골프는 내일의 샷을 위해 오늘의 실수를 잊는 운동이다.', author: '벤 호건' },
  { text: '땀은 절대 배신하지 않는다.', author: '박지성' },
  { text: '꾸준함은 평범한 사람을 비범하게 만드는 가장 강력한 무기다.', author: '알렉스 퍼거슨' },
];

function getLocalTodayStr() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

const TODAY_STR = getLocalTodayStr();

const BODY_PART_ORDER = ['가슴', '등', '어깨', '팔', '하체', '복부', '유산소', '전신/기타'];
const BODY_PART_TABS = ['전체', ...BODY_PART_ORDER];

const SPORT_META = {
  fitness: {
    id: 'fitness',
    label: '헬스',
    dotColor: 'bg-blue-500',
    badgeBg: 'bg-blue-50 text-blue-700 border-blue-200',
    badgeDark: 'bg-blue-950/60 text-blue-300 border-blue-800',
    activeBg: 'bg-blue-600 text-white border-blue-600',
  },
  golf: {
    id: 'golf',
    label: '골프',
    dotColor: 'bg-emerald-500',
    badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    badgeDark: 'bg-emerald-950/60 text-emerald-300 border-emerald-800',
    activeBg: 'bg-emerald-600 text-white border-emerald-600',
  },
  hiking: {
    id: 'hiking',
    label: '하이킹',
    dotColor: 'bg-orange-500',
    badgeBg: 'bg-orange-50 text-orange-700 border-orange-200',
    badgeDark: 'bg-orange-950/60 text-orange-300 border-orange-800',
    activeBg: 'bg-orange-500 text-white border-orange-500',
  },
};

const EXERCISE_LIBRARY = [
  // ===================== 가슴 (Tier 1: 핵심 8종) =====================
  { id: 'ex-bench', name: '벤치 프레스 (바벨)', part: '가슴', type: 'weight', tier: 1 },
  { id: 'ex-incline', name: '인클라인 덤벨 벤치프레스', part: '가슴', type: 'weight', tier: 1 },
  { id: 'ex-chestpress', name: '체스트 프레스 머신', part: '가슴', type: 'weight', tier: 1 },
  { id: 'ex-incline-machine', name: '인클라인 체스트 프레스 머신', part: '가슴', type: 'weight', tier: 1 },
  { id: 'ex-pecdeck', name: '펙덱 플라이 머신', part: '가슴', type: 'weight', tier: 1 },
  { id: 'ex-db-bench', name: '덤벨 벤치프레스', part: '가슴', type: 'weight', tier: 1 },
  { id: 'ex-cable-cross', name: '케이블 크로스오버', part: '가슴', type: 'weight', tier: 1 },
  { id: 'ex-dips', name: '딥스', part: '가슴', type: 'weight', tier: 1 },
  // 가슴 (Tier 2: 더 보기 인기순)
  { id: 'ex-incline-bb', name: '인클라인 벤치프레스', part: '가슴', type: 'weight', tier: 2 },
  { id: 'ex-smith-bench', name: '스미스머신 벤치프레스', part: '가슴', type: 'weight', tier: 2 },
  { id: 'ex-smith-incline', name: '스미스머신 인클라인 벤치프레스', part: '가슴', type: 'weight', tier: 2 },
  { id: 'ex-standing-cable-fly', name: '스탠딩 케이블 플라이', part: '가슴', type: 'weight', tier: 2 },
  { id: 'ex-incline-cable-fly', name: '인클라인 케이블 플라이', part: '가슴', type: 'weight', tier: 2 },
  { id: 'ex-db-fly', name: '덤벨 플라이', part: '가슴', type: 'weight', tier: 2 },
  { id: 'ex-incline-db-fly', name: '인클라인 덤벨 플라이', part: '가슴', type: 'weight', tier: 2 },
  { id: 'ex-assist-dips', name: '어시스트 딥스 머신', part: '가슴', type: 'weight', tier: 2 },
  { id: 'ex-seated-dips', name: '시티드 딥스 머신', part: '가슴', type: 'weight', tier: 2 },
  { id: 'ex-decline-chest-m', name: '디클라인 체스트 프레스 머신', part: '가슴', type: 'weight', tier: 2 },
  { id: 'ex-pushup', name: '푸시업', part: '가슴', type: 'weight', tier: 2 },
  { id: 'ex-weighted-dips', name: '중량 딥스', part: '가슴', type: 'weight', tier: 2 },
  { id: 'ex-db-pullover', name: '덤벨 풀오버', part: '가슴', type: 'weight', tier: 2 },
  // 가슴 (Tier 3: 검색 전용 DB)
  { id: 'ex-bench-m', name: '벤치프레스 머신', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-chest-fly-m', name: '체스트 플라이 머신', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-incline-fly-m', name: '인클라인 플라이 머신', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-iso-incline-m', name: '아이소 레터럴 인클라인 프레스 머신', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-hammer-bench', name: '해머 벤치프레스', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-lowpulley-fly', name: '로우풀리 케이블 플라이', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-seated-cable-fly', name: '시티드 케이블 플라이', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-lying-cable-fly', name: '라잉 케이블 플라이', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-onearm-cable-fly', name: '원암 케이블 플라이', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-decline-bb', name: '디클라인 벤치프레스', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-decline-db', name: '디클라인 덤벨 벤치프레스', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-decline-smith', name: '스미스머신 디클라인 벤치프레스', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-decline-db-fly', name: '디클라인 덤벨 플라이', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-inner-chest-m', name: '이너 체스트 프레스 머신', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-standing-chest-m', name: '스탠딩 체스트 프레스 머신', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-onearm-chest-m', name: '원암 체스트 프레스 머신', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-onearm-inc-m', name: '원암 인클라인 체스트 프레스 머신', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-standing-multi-fly', name: '스탠딩 멀티 플라이트 머신', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-spoto-bench', name: '스포토 벤치프레스', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-pause-bench', name: '정지 벤치프레스', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-revgrip-bench', name: '리버스그립 벤치프레스', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-feetup-bench', name: '핏업 벤치프레스', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-bb-floor-press', name: '바벨 플로어 프레스', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-cable-bench', name: '케이블 벤치프레스', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-standing-cable-chest', name: '스탠딩 케이블 체스트 프레스', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-onearm-cable-chest', name: '원암 케이블 체스트 프레스', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-onearm-db-bench', name: '원암 덤벨 벤치프레스', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-alt-db-bench', name: '얼터네이팅 덤벨 벤치프레스', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-inc-db-twist', name: '인클라인 덤벨 트위스트 프레스', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-db-squeeze', name: '덤벨 스퀴즈 프레스', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-db-svend', name: '덤벨 스벤드 프레스', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-inc-db-pullover', name: '인클라인 덤벨 풀오버', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-lying-cable-pullover', name: '라잉 케이블 풀오버', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-incline-pushup', name: '인클라인 푸시업', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-decline-pushup', name: '디클라인 푸시업', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-knee-pushup', name: '무릎 푸시업', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-close-pushup', name: '클로즈그립 푸시업', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-wide-pushup', name: '와이드 푸시업', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-weighted-pushup', name: '중량 푸시업', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-clap-pushup', name: '클랩 푸시업', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-hindu-pushup', name: '힌두 푸시업', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-archer-pushup', name: '아처 푸시업', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-shouldertap-pushup', name: '숄더 탭 푸시업', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-onearm-pushup', name: '원암 푸시업', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-wall-pushup', name: '월 푸시업', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-bear-pushup', name: '베어 푸시업', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-handrelease-pushup', name: '핸드 릴리즈 푸시업', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-knuckle-pushup', name: '너클 푸시업', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-pushup-plus', name: '푸시업 플러스', part: '가슴', type: 'weight', tier: 3 },
  { id: 'ex-kb-pushup', name: '케틀벨 푸시업', part: '가슴', type: 'weight', tier: 3 },

  // ===================== 등 (Tier 1: 핵심 8종) =====================
  { id: 'ex-latpull', name: '랫풀다운', part: '등', type: 'weight', tier: 1 },
  { id: 'ex-seatedrow', name: '시티드 케이블 로우', part: '등', type: 'weight', tier: 1 },
  { id: 'ex-machine-row', name: '시티드 로우 머신', part: '등', type: 'weight', tier: 1 },
  { id: 'ex-pullup', name: '풀업', part: '등', type: 'weight', tier: 1 },
  { id: 'ex-assist-pullup', name: '어시스트 풀업 머신', part: '등', type: 'weight', tier: 1 },
  { id: 'ex-barbellrow', name: '바벨 로우', part: '등', type: 'weight', tier: 1 },
  { id: 'ex-onearm-dbrow', name: '원암 덤벨 로우', part: '등', type: 'weight', tier: 1 },
  { id: 'ex-mag-latpull', name: '맥그립 랫풀다운', part: '등', type: 'weight', tier: 1 },
  // 등 (Tier 2: 더 보기 인기순)
  { id: 'ex-cable-arm-pulldown', name: '케이블 암 풀다운', part: '등', type: 'weight', tier: 2 },
  { id: 'ex-tbar-row-m', name: '티바 로우 머신', part: '등', type: 'weight', tier: 2 },
  { id: 'ex-chest-sup-tbar', name: '체스트 서포티드 티바 로우', part: '등', type: 'weight', tier: 2 },
  { id: 'ex-high-row-m', name: '하이 로우 머신', part: '등', type: 'weight', tier: 2 },
  { id: 'ex-low-row-m', name: '로우 로우 머신', part: '등', type: 'weight', tier: 2 },
  { id: 'ex-mid-row-m', name: '미드 로우 머신', part: '등', type: 'weight', tier: 2 },
  { id: 'ex-lat-wide-pulldown', name: '레터럴 와이드 풀다운', part: '등', type: 'weight', tier: 2 },
  { id: 'ex-front-pulldown-m', name: '프론트 풀다운 머신', part: '등', type: 'weight', tier: 2 },
  { id: 'ex-parallel-latpull', name: '패러럴그립 랫풀다운', part: '등', type: 'weight', tier: 2 },
  { id: 'ex-undergrip-latpull', name: '언더그립 랫풀다운', part: '등', type: 'weight', tier: 2 },
  { id: 'ex-closegrip-latpull', name: '클로즈그립 랫풀다운', part: '등', type: 'weight', tier: 2 },
  { id: 'ex-weighted-pullup', name: '중량 풀업', part: '등', type: 'weight', tier: 2 },
  { id: 'ex-chinup', name: '친업', part: '등', type: 'weight', tier: 2 },
  { id: 'ex-db-row', name: '덤벨 로우', part: '등', type: 'weight', tier: 2 },
  { id: 'ex-db-incline-row', name: '덤벨 인클라인 로우', part: '등', type: 'weight', tier: 2 },
  { id: 'ex-hyperext', name: '하이퍼 익스텐션', part: '등', type: 'weight', tier: 2 },
  { id: 'ex-back-ext-m', name: '백 익스텐션 머신', part: '등', type: 'weight', tier: 2 },
  // 등 (Tier 3: 검색 전용 DB)
  { id: 'ex-pendlay-row', name: '펜들레이 로우', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-bb-incline-row', name: '바벨 인클라인 로우', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-goodmorning', name: '굿모닝 엑서사이즈', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-weighted-chinup', name: '중량 친업', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-inverted-row', name: '인버티드 로우', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-bb-pullover', name: '바벨 풀오버', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-weighted-hyperext', name: '중량 하이퍼 익스텐션', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-back-ext', name: '백 익스텐션', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-smith-row', name: '스미스머신 로우', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-pause-bb-row', name: '정지 바벨 로우', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-floor-seated-row', name: '플로어 시티드 케이블 로우', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-undergrip-bb-row', name: '언더그립 바벨 로우', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-lying-bb-row', name: '라잉 바벨 로우', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-btn-pulldown', name: '비하인드 넥 풀다운', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-onearm-cable-pd', name: '원암 케이블 풀다운', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-onearm-latwide-pd', name: '원암 레터럴 와이드 풀다운', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-onearm-lowlow-m', name: '원암 로우 로우 머신', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-undergrip-highrow-m', name: '언더그립 하이 로우 머신', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-onearm-highrow-m', name: '원암 하이 로우 머신', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-onearm-seated-cable', name: '원암 시티드 케이블 로우', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-rackpull', name: '랙풀', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-smith-rackpull', name: '스미스머신 랙풀', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-parallel-pullup', name: '패러럴그립 풀업', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-parallel-w-pullup', name: '패러럴그립 중량 풀업', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-onearm-pullup', name: '원암 풀업', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-onearm-cable-lat', name: '원암 케이블 랫풀다운', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-standing-cable-row', name: '스탠딩 케이블 로우', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-trapbar-row', name: '트랩바 로우', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-dy-row-m', name: 'DY 로우 머신', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-onearm-kb-row', name: '원암 케틀벨 로우', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-highpulley-row', name: '하이풀리 케이블 로우', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-highpulley-1a-row', name: '하이풀리 원암 케이블 로우', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-lowpulley-1a-row', name: '로우풀리 원암 케이블 로우', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-lowpulley-rope-row', name: '로우풀리 케이블 로프 로우', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-cable-pullover', name: '케이블 풀오버', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-pullover-m', name: '풀오버 머신', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-linear-row-m', name: '리니어 로우 머신', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-wide-seated-cable', name: '와이드그립 시티드 케이블 로우', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-jumping-pullup', name: '점핑 풀업', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-deadhang', name: '데드행', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-renegade-row', name: '레니게이드 로우', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-pushup-renegade', name: '푸시업 레니게이드 로우', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-onearm-seated-m', name: '원암 시티드 로우 머신', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-undergrip-smith-row', name: '언더그립 스미스머신 로우', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-archer-pullup', name: '아처 풀업', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-lsit-pullup', name: 'L 싯 풀업', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-lying-db-row', name: '라잉 덤벨 로우', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-meadows-row', name: '메도우스 로우', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-landmine-row', name: '랜드마인 로우', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-onearm-landmine-row', name: '원암 랜드마인 로우', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-front-lever', name: '프론트 레버', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-rev-elbow-pushup', name: '리버스 엘보우 푸시업', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-ug-db-inc-row', name: '언더그립 덤벨 인클라인 로우', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-ug-front-pd-m', name: '언더그립 프론트 풀다운 머신', part: '등', type: 'weight', tier: 3 },
  { id: 'ex-kb-incline-row', name: '케틀벨 인클라인 로우', part: '등', type: 'weight', tier: 3 },

  // ===================== 어깨 (Tier 1: 핵심 7종) =====================
  { id: 'ex-machine-shoulder', name: '숄더 프레스 머신', part: '어깨', type: 'weight', tier: 1 },
  { id: 'ex-db-shoulder', name: '덤벨 숄더 프레스', part: '어깨', type: 'weight', tier: 1 },
  { id: 'ex-ohp', name: '오버헤드 프레스', part: '어깨', type: 'weight', tier: 1 },
  { id: 'ex-sidelat', name: '덤벨 레터럴 레이즈', part: '어깨', type: 'weight', tier: 1 },
  { id: 'ex-machine-sidelat', name: '레터럴 레이즈 머신', part: '어깨', type: 'weight', tier: 1 },
  { id: 'ex-reardelt', name: '리어 델토이드 플라이 머신', part: '어깨', type: 'weight', tier: 1 },
  { id: 'ex-facepull', name: '페이스 풀', part: '어깨', type: 'weight', tier: 1 },
  // 어깨 (Tier 2: 더 보기 인기순)
  { id: 'ex-seated-db-lat', name: '시티드 덤벨 레터럴 레이즈', part: '어깨', type: 'weight', tier: 2 },
  { id: 'ex-cable-sidelat', name: '케이블 레터럴 레이즈', part: '어깨', type: 'weight', tier: 2 },
  { id: 'ex-smith-ohp', name: '스미스머신 오버헤드 프레스', part: '어깨', type: 'weight', tier: 2 },
  { id: 'ex-arnold-press', name: '아놀드 덤벨 프레스', part: '어깨', type: 'weight', tier: 2 },
  { id: 'ex-bentover-lat', name: '벤트오버 덤벨 레터럴 레이즈', part: '어깨', type: 'weight', tier: 2 },
  { id: 'ex-cable-rev-fly', name: '케이블 리버스 플라이', part: '어깨', type: 'weight', tier: 2 },
  { id: 'ex-db-front-raise', name: '덤벨 프론트 레이즈', part: '어깨', type: 'weight', tier: 2 },
  { id: 'ex-db-shrug', name: '덤벨 슈러그', part: '어깨', type: 'weight', tier: 2 },
  { id: 'ex-bb-shrug', name: '바벨 슈러그', part: '어깨', type: 'weight', tier: 2 },
  { id: 'ex-seated-db-shoulder', name: '시티드 덤벨 숄더 프레스', part: '어깨', type: 'weight', tier: 2 },
  { id: 'ex-onearm-cable-lat', name: '원암 케이블 레터럴 레이즈', part: '어깨', type: 'weight', tier: 2 },
  { id: 'ex-ez-upright-row', name: '이지바 업라이트 로우', part: '어깨', type: 'weight', tier: 2 },
  // 어깨 (Tier 3: 검색 전용 DB)
  { id: 'ex-btn-press', name: '비하인드 넥 프레스', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-handstand', name: '핸드스탠드', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-hspu', name: '핸드스탠드 푸시업', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-bb-upright-row', name: '바벨 업라이트 로우', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-db-upright-row', name: '덤벨 업라이트 로우', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-push-press', name: '푸시 프레스', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-cable-front-raise', name: '케이블 프론트 레이즈', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-smith-shrug', name: '스미스머신 슈러그', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-bb-front-raise', name: '바벨 프론트 레이즈', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-ez-front-raise', name: '이지바 프론트 레이즈', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-seated-db-rear', name: '시티드 덤벨 리어 레터럴 레이즈', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-pike-pushup', name: '파이크 푸시업', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-seated-bb-shoulder', name: '시티드 바벨 숄더 프레스', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-plate-shoulder', name: '플레이트 숄더 프레스', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-y-raise', name: 'Y 레이즈', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-db-y-raise', name: '덤벨 Y 레이즈', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-shrug-m', name: '슈러그 머신', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-cable-shrug', name: '케이블 슈러그', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-cable-int-rot', name: '케이블 인터널 로테이션', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-cable-ext-rot', name: '케이블 익스터널 로테이션', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-landmine-press', name: '랜드마인 프레스', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-1a-landmine-press', name: '원암 랜드마인 프레스', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-bo-cable-lat', name: '벤트오버 케이블 레터럴 레이즈', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-cable-upright', name: '케이블 업라이트 로우', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-1a-db-lat', name: '원암 덤벨 레터럴 레이즈', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-db-inc-rear-lat', name: '덤벨 인클라인 리어 레터럴 레이즈', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-kb-shoulder', name: '케틀벨 숄더 프레스', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-1a-kb-shoulder', name: '원암 케틀벨 숄더 프레스', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-1a-db-inc-lat', name: '원암 덤벨 인클라인 레터럴 레이즈', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-inc-db-shoulder', name: '인클라인 덤벨 숄더 프레스', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-bo-lat-m', name: '벤트오버 레터럴 레이즈 머신', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-standing-sh-m', name: '스탠딩 숄더 프레스 머신', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-sidelying-rear', name: '사이드 라잉 리어 레이즈', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-sidelying-lat', name: '사이드 라잉 레터럴 레이즈', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-inc-bb-front', name: '인클라인 바벨 프론트 레이즈', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-inc-ez-front', name: '인클라인 이지바 프론트 레이즈', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-inc-db-front', name: '인클라인 덤벨 프론트 레이즈', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-bb-inc-front', name: '바벨 인클라인 프론트 레이즈', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-ez-inc-front', name: '이지바 인클라인 프론트 레이즈', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-db-inc-front', name: '덤벨 인클라인 프론트 레이즈', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-plate-front-rot', name: '플레이트 프론트 로테이션 레이즈', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-smith-upright', name: '스미스머신 업라이트 로우', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-smith-btn-press', name: '스미스머신 비하인드 넥 프레스', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-standing-lat-m', name: '스탠딩 레터럴 레이즈 머신', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-trapbar-ohp', name: '트랩바 오버헤드 프레스', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-pseudo-planche', name: '수도 플란체 푸시업', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-1a-facepull', name: '원암 페이스 풀', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-bb-inc-reardelt', name: '바벨 인클라인 리어 델트 로우', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-seated-cable-rear', name: '시티드 케이블 리어 레터럴 레이즈', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-cable-rear-lat', name: '케이블 리어 레터럴 레이즈', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-neck-curl', name: '넥 컬', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-plate-front', name: '플레이트 프론트 레이즈', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-1a-reardelt-m', name: '원암 리어 델토이드 플라이 머신', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-kelso-shrug', name: '켈소 슈러그', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-neck-ext', name: '넥 익스텐션', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-t-raise', name: 'T 레이즈', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-planche', name: '플란체', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-tuck-planche', name: '턱 플란체', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-1a-db-shoulder', name: '원암 덤벨 숄더 프레스', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-1a-cable-front', name: '원암 케이블 프론트 레이즈', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-kb-halo', name: '케틀벨 헤일로', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-1a-db-front', name: '원암 덤벨 프론트 레이즈', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-1a-cable-revfly', name: '원암 케이블 리버스 플라이', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-cable-y-raise', name: '케이블 Y 레이즈', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-db-ext-rot', name: '덤벨 익스터널 로테이션', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-db-lu-raise', name: '덤벨 루 레이즈', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-kb-bottomup', name: '케틀벨 바텀업 프레스', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-scaption', name: '스캡션', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-std-cable-rearrow', name: '스탠딩 케이블 리어 델트 로우', part: '어깨', type: 'weight', tier: 3 },
  { id: 'ex-kb-bent-press', name: '케틀벨 벤트 프레스', part: '어깨', type: 'weight', tier: 3 },

  // ===================== 팔 (Tier 1: 핵심 7종) =====================
  { id: 'ex-tricep', name: '케이블 푸시 다운', part: '팔', type: 'weight', tier: 1 },
  { id: 'ex-cablecurl', name: '케이블 컬', part: '팔', type: 'weight', tier: 1 },
  { id: 'ex-bicep', name: '덤벨 컬', part: '팔', type: 'weight', tier: 1 },
  { id: 'ex-hammer-curl', name: '덤벨 해머 컬', part: '팔', type: 'weight', tier: 1 },
  { id: 'ex-ezbar-curl', name: '이지바 컬', part: '팔', type: 'weight', tier: 1 },
  { id: 'ex-barbell-curl', name: '바벨 컬', part: '팔', type: 'weight', tier: 1 },
  { id: 'ex-lying-tri', name: '스컬 크러셔', part: '팔', type: 'weight', tier: 1 },
  // 팔 (Tier 2: 더 보기 인기순)
  { id: 'ex-cable-rope-pd', name: '케이블 로프 푸시 다운', part: '팔', type: 'weight', tier: 2 },
  { id: 'ex-cable-oh-tri', name: '케이블 오버헤드 트라이셉 익스텐션', part: '팔', type: 'weight', tier: 2 },
  { id: 'ex-preacher-m', name: '프리처 컬 머신', part: '팔', type: 'weight', tier: 2 },
  { id: 'ex-ez-preacher', name: '이지바 프리처 컬', part: '팔', type: 'weight', tier: 2 },
  { id: 'ex-incline-db-curl', name: '인클라인 덤벨 컬', part: '팔', type: 'weight', tier: 2 },
  { id: 'ex-db-tri-ext', name: '덤벨 트라이셉 익스텐션', part: '팔', type: 'weight', tier: 2 },
  { id: 'ex-tri-ext-m', name: '트라이셉 익스텐션 머신', part: '팔', type: 'weight', tier: 2 },
  { id: 'ex-tri-press-m', name: '트라이셉 프레스 머신', part: '팔', type: 'weight', tier: 2 },
  { id: 'ex-arm-curl-m', name: '암 컬 머신', part: '팔', type: 'weight', tier: 2 },
  { id: 'ex-bicep-curl-m', name: '바이셉 컬 머신', part: '팔', type: 'weight', tier: 2 },
  { id: 'ex-cable-hammer', name: '케이블 해머 컬', part: '팔', type: 'weight', tier: 2 },
  { id: 'ex-db-kickback', name: '덤벨 킥백', part: '팔', type: 'weight', tier: 2 },
  { id: 'ex-bench-dips', name: '벤치 딥스', part: '팔', type: 'weight', tier: 2 },
  // 팔 (Tier 3: 검색 전용 DB)
  { id: 'ex-closegrip-bench', name: '클로즈그립 벤치프레스', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-seated-db-tri', name: '시티드 덤벨 트라이셉 익스텐션', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-cable-tri-ext', name: '케이블 트라이셉 익스텐션', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-bb-wrist-curl', name: '바벨 리스트 컬', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-ez-wrist-curl', name: '이지바 리스트 컬', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-db-wrist-curl', name: '덤벨 리스트 컬', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-bb-lying-tri', name: '바벨 라잉 트라이셉 익스텐션', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-db-preacher', name: '덤벨 프리처 컬', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-bb-preacher', name: '바벨 프리처 컬', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-cable-lying-tri', name: '케이블 라잉 트라이셉 익스텐션', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-rev-bb-wrist', name: '리버스 바벨 리스트 컬', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-rev-db-wrist', name: '리버스 덤벨 리스트 컬', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-wrist-roller', name: '리스트 롤러', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-rev-bb-curl', name: '리버스 바벨 컬', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-hand-gripper', name: '악력기', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-conc-curl', name: '컨센트레이션 컬', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-bb-jm-press', name: '바벨 JM 프레스', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-smith-jm-press', name: '스미스머신 JM 프레스', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-rev-ez-curl', name: '리버스 이지바 컬', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-revgrip-pushup', name: '리버스그립 푸시업', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-ez-tri-ext', name: '이지바 트라이셉 익스텐션', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-cg-smith-bench', name: '클로즈그립 스미스머신 벤치프레스', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-ez-btb-wrist', name: '이지바 비하인드 백 리스트 컬', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-1a-db-wrist', name: '원암 덤벨 리스트 컬', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-db-lying-tri', name: '덤벨 라잉 트라이셉 익스텐션', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-ez-lying-tri', name: '이지바 라잉 트라이셉 익스텐션', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-inc-db-hammer', name: '인클라인 덤벨 해머 컬', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-db-skull', name: '덤벨 스컬 크러셔', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-seated-bb-tri', name: '시티드 바벨 트라이셉 익스텐션', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-btb-wrist', name: '비하인드 백 리스트 컬', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-1a-db-curl', name: '원암 덤벨 컬', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-1a-db-hammer', name: '원암 덤벨 해머 컬', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-rev-ez-wrist', name: '리버스 이지바 리스트 컬', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-db-wrist-sup', name: '덤벨 리스트 수피네이션', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-db-wrist-rad', name: '덤벨 리스트 라디얼 플렉션', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-cable-stretch-curl', name: '케이블 스트레치 컬', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-cable-cross-tri', name: '케이블 크로스 트라이셉 익스텐션', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-db-spider-curl', name: '덤벨 스파이더 컬', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-ez-spider-curl', name: '이지바 스파이더 컬', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-cable-ez-pd', name: '케이블 이지바 푸시 다운', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-rev-db-curl', name: '리버스 덤벨 컬', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-seated-db-hammer', name: '시티드 덤벨 해머 컬', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-seated-db-curl', name: '시티드 덤벨 컬', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-db-preacher-hm', name: '덤벨 프리처 해머 컬', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-db-inc-kickback', name: '덤벨 인클라인 킥백', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-bb-spider-curl', name: '바벨 스파이더 컬', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-1a-db-tri', name: '원암 덤벨 트라이셉 익스텐션', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-1a-cable-kick', name: '원암 케이블 트라이셉 킥백', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-1a-cable-pd', name: '원암 케이블 푸시 다운', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-zottman-curl', name: '조트맨 컬', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-crossbody-hammer', name: '크로스 바디 해머 컬', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-1a-cable-ohtri', name: '원암 케이블 오버헤드 트라이셉 익스텐션', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-floor-dips', name: '플로어 딥스', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-db-tate-press', name: '덤벨 테이트 프레스', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-rev-cable-pd', name: '리버스그립 케이블 푸시 다운', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-oh-cable-curl', name: '오버헤드 케이블 컬', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-cable-preacher', name: '케이블 프리처 컬', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-1a-cable-curl', name: '원암 케이블 컬', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-db-drag-curl', name: '덤벨 드래그 컬', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-cable-drag-curl', name: '케이블 드래그 컬', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-bb-drag-curl', name: '바벨 드래그 컬', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-1a-preacher-m', name: '원암 프리처 컬 머신', part: '팔', type: 'weight', tier: 3 },
  { id: 'ex-rev-bb-spider', name: '리버스 바벨 스파이더 컬', part: '팔', type: 'weight', tier: 3 },

  // ===================== 하체 (Tier 1: 핵심 8종) =====================
  { id: 'ex-squat', name: '바벨 백스쿼트', part: '하체', type: 'weight', tier: 1 },
  { id: 'ex-legpress', name: '레그 프레스', part: '하체', type: 'weight', tier: 1 },
  { id: 'ex-legext', name: '레그 익스텐션', part: '하체', type: 'weight', tier: 1 },
  { id: 'ex-legcurl', name: '시티드 레그 컬', part: '하체', type: 'weight', tier: 1 },
  { id: 'ex-deadlift', name: '바벨 데드리프트', part: '하체', type: 'weight', tier: 1 },
  { id: 'ex-rdl', name: '루마니안 데드리프트', part: '하체', type: 'weight', tier: 1 },
  { id: 'ex-hacksquat', name: '핵 스쿼트 머신', part: '하체', type: 'weight', tier: 1 },
  { id: 'ex-hipthrust', name: '힙 쓰러스트 머신', part: '하체', type: 'weight', tier: 1 },
  // 하체 (Tier 2: 더 보기 인기순)
  { id: 'ex-laying-legcurl', name: '레그 컬 (라잉)', part: '하체', type: 'weight', tier: 2 },
  { id: 'ex-smith-squat', name: '스미스머신 스쿼트', part: '하체', type: 'weight', tier: 2 },
  { id: 'ex-v-squat', name: '브이 스쿼트', part: '하체', type: 'weight', tier: 2 },
  { id: 'ex-hip-abd-m', name: '힙 어브덕션 머신', part: '하체', type: 'weight', tier: 2 },
  { id: 'ex-hip-add-m', name: '힙 어덕션 머신', part: '하체', type: 'weight', tier: 2 },
  { id: 'ex-lunge', name: '덤벨 런지', part: '하체', type: 'weight', tier: 2 },
  { id: 'ex-db-bulgarian', name: '덤벨 불가리안 스플릿 스쿼트', part: '하체', type: 'weight', tier: 2 },
  { id: 'ex-db-goblet', name: '덤벨 고블릿 스쿼트', part: '하체', type: 'weight', tier: 2 },
  { id: 'ex-bb-hipthrust', name: '바벨 힙 쓰러스트', part: '하체', type: 'weight', tier: 2 },
  { id: 'ex-standing-calf-m', name: '스탠딩 카프 레이즈 머신', part: '하체', type: 'weight', tier: 2 },
  { id: 'ex-seated-calf-m', name: '시티드 카프 레이즈 머신', part: '하체', type: 'weight', tier: 2 },
  { id: 'ex-front-squat', name: '프론트 스쿼트', part: '하체', type: 'weight', tier: 2 },
  { id: 'ex-sumo-dead', name: '스모 데드리프트', part: '하체', type: 'weight', tier: 2 },
  { id: 'ex-glute-kick-m', name: '글루트 킥백 머신', part: '하체', type: 'weight', tier: 2 },
  { id: 'ex-pendulum-squat', name: '펜듈럼 스쿼트 머신', part: '하체', type: 'weight', tier: 2 },
  // 하체 (Tier 3: 검색 전용 DB)
  { id: 'ex-zercher-squat', name: '저처 스쿼트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-bb-bulgarian', name: '바벨 불가리안 스플릿 스쿼트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-db-split-squat', name: '덤벨 스플릿 스쿼트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-bw-split-squat', name: '맨몸 스플릿 스쿼트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-air-squat', name: '에어 스쿼트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-jump-squat', name: '점프 스쿼트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-kb-goblet', name: '케틀벨 고블릿 스쿼트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-bw-lunge', name: '런지', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-stepup', name: '스텝업', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-weighted-stepup', name: '중량 스텝업', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-bw-hipthrust', name: '힙 쓰러스트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-bb-oh-squat', name: '바벨 오버헤드 스쿼트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-rev-vsquat', name: '리버스 브이 스쿼트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-pause-backsquat', name: '정지 백스쿼트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-trapbar-dead', name: '트랩바 데드리프트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-smith-split', name: '스미스머신 스플릿 스쿼트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-smith-dead', name: '스미스머신 데드리프트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-cable-hip-abd', name: '케이블 힙 어브덕션', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-pause-dead', name: '정지 데드리프트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-pause-sumo', name: '정지 스모 데드리프트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-bb-box-squat', name: '바벨 박스 스쿼트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-bb-front-lunge', name: '바벨 프론트 랙 런지', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-bb-jump-squat', name: '바벨 점프 스쿼트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-bb-lunge', name: '바벨 런지', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-bb-lat-lunge', name: '바벨 레터럴 런지', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-bb-split-squat', name: '바벨 스플릿 스쿼트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-bb-standing-calf', name: '바벨 스탠딩 카프 레이즈', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-stiff-dead', name: '스티프 레그 데드리프트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-bw-oh-squat', name: '맨몸 오버헤드 스쿼트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-db-sumo-squat', name: '덤벨 스모 스쿼트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-db-leg-curl', name: '덤벨 레그 컬', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-db-squat', name: '덤벨 스쿼트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-bb-hack-squat', name: '바벨 핵 스쿼트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-bw-calf-raise', name: '맨몸 카프 레이즈', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-glute-bridge', name: '글루트 브릿지', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-db-rdl', name: '덤벨 루마니안 데드리프트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-lying-hip-abd', name: '라잉 힙 어브덕션', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-1leg-glute-br', name: '원레그 글루트 브릿지', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-pistol-box-sq', name: '피스톨 박스 스쿼트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-sidelying-clam', name: '사이드 라잉 클램', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-bw-1leg-dead', name: '맨몸 원레그 데드리프트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-bb-1leg-dead', name: '바벨 원레그 데드리프트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-db-1leg-dead', name: '덤벨 원레그 데드리프트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-kb-dead', name: '케틀벨 데드리프트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-kb-sumo-dead', name: '케틀벨 스모 데드리프트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-db-sumo-dead', name: '덤벨 스모 데드리프트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-db-stiff-dead', name: '덤벨 스티프 레그 데드리프트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-db-lat-lunge', name: '덤벨 레터럴 런지', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-kb-lat-lunge', name: '케틀벨 레터럴 런지', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-bw-lat-lunge', name: '맨몸 레터럴 런지', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-1leg-ext', name: '원레그 익스텐션', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-1leg-curl', name: '원레그 컬', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-1leg-press', name: '원레그 프레스', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-horiz-legpress', name: '수평 레그 프레스', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-horiz-1legpress', name: '수평 원레그 프레스', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-seated-1legcurl', name: '시티드 원레그 컬', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-nordic-ham', name: '노르딕 햄스트링 컬', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-bb-sumo-squat', name: '바벨 스모 스쿼트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-kb-sumo-squat', name: '케틀벨 스모 스쿼트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-sumo-air-squat', name: '스모 에어 스쿼트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-pistol-squat', name: '피스톨 스쿼트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-donkey-kick', name: '덩키 킥', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-cable-kickback', name: '케이블 킥백', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-deficit-dead', name: '데피싯 데드리프트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-lunge-twist', name: '런지 트위스트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-kb-lunge-twist', name: '케틀벨 런지 트위스트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-cable-pullthru', name: '케이블 풀 스루', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-monster-glute', name: '몬스터 글루트 머신', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-linear-hacksquat', name: '리니어 핵 스쿼트 머신', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-smith-calf', name: '스미스머신 카프 레이즈', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-db-standing-calf', name: '덤벨 스탠딩 카프 레이즈', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-bb-back-lunge', name: '바벨 백워드 런지', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-kb-back-lunge', name: '케틀벨 백워드 런지', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-bw-back-lunge', name: '맨몸 백워드 런지', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-standing-ham-m', name: '스탠딩 햄스트링 컬 머신', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-ghr', name: '글루트 햄 레이즈', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-smith-bulgarian', name: '스미스머신 불가리안 스플릿 스쿼트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-belt-squat', name: '벨트 스쿼트 머신', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-safetybar-squat', name: '세이프티바 스쿼트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-smith-hipthrust', name: '스미스머신 힙 쓰러스트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-donkey-calf', name: '덩키 카프 레이즈', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-trapbar-squat', name: '트랩바 스쿼트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-db-front-squat', name: '덤벨 프론트 스쿼트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-bosu-1leg-dead', name: '보수볼 원레그 데드리프트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-bosu-db-1leg', name: '보수볼 덤벨 원레그 데드리프트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-leverage-squat', name: '레버리지 스쿼트 머신', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-fire-hydrant', name: '파이어 하이드런트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-wide-air-squat', name: '와이드 에어 스쿼트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-standing-hip-abd', name: '스탠딩 힙 어브덕션', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-rotary-calf-m', name: '로터리 카프 머신', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-kb-1leg-dead', name: '케틀벨 원레그 데드리프트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-sissy-squat', name: '시시 스쿼트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-weighted-sissy', name: '중량 시시 스쿼트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-smith-hacksquat', name: '스미스머신 핵 스쿼트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-db-walk-lunge', name: '덤벨 워킹 런지', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-db-deadlift', name: '덤벨 데드리프트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-bw-walk-lunge', name: '맨몸 워킹 런지', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-jump-lunge', name: '점프 런지', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-wall-sit', name: '월 싯', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-legpress-calf', name: '레그 프레스 카프 레이즈', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-rev-hacksquat', name: '리버스 핵 스쿼트 머신', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-db-hipthrust', name: '덤벨 힙 쓰러스트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-bw-1leg-calf', name: '맨몸 원레그 카프 레이즈', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-bw-bulgarian', name: '맨몸 불가리안 스플릿 스쿼트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-smith-lunge', name: '스미스머신 런지', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-curtsy-lunge', name: '커트시 런지', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-bb-1leg-hipth', name: '바벨 원레그 힙 쓰러스트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-kb-front-squat', name: '케틀벨 프론트 스쿼트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-cable-hip-add', name: '케이블 힙 어덕션', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-rev-hyper-m', name: '리버스 하이퍼 머신', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-bb-walk-lunge', name: '바벨 워킹 런지', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-db-lat-stepup', name: '덤벨 레터럴 스텝업', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-tibialis-raise', name: '티비알리스 레이즈', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-sled-push', name: '슬레드 푸시', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-landmine-squat', name: '랜드마인 스쿼트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-box-squat', name: '박스 스쿼트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-sled-drag', name: '슬레드 드래그', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-bb-bstance-rdl', name: '바벨 B 스탠스 루마니안 데드리프트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-sm-bstance-rdl', name: '스미스머신 B 스탠스 루마니안 데드리프트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-db-bstance-rdl', name: '덤벨 B 스탠스 루마니안 데드리프트', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-db-1leg-calf', name: '덤벨 원레그 카프 레이즈', part: '하체', type: 'weight', tier: 3 },
  { id: 'ex-squat-press-m', name: '스쿼트 프레스 머신', part: '하체', type: 'weight', tier: 3 },

  // ===================== 복부 (Tier 1: 핵심 7종) =====================
  { id: 'ex-crunch', name: '크런치', part: '복부', type: 'weight', tier: 1 },
  { id: 'ex-crunch-machine', name: '복근 크런치 머신', part: '복부', type: 'weight', tier: 1 },
  { id: 'ex-plank', name: '행잉 레그 레이즈', part: '복부', type: 'weight', tier: 1 },
  { id: 'ex-leg-raise', name: '레그 레이즈', part: '복부', type: 'weight', tier: 1 },
  { id: 'ex-plank-basic', name: '플랭크', part: '복부', type: 'weight', tier: 1 },
  { id: 'ex-cable-crunch', name: '케이블 크런치', part: '복부', type: 'weight', tier: 1 },
  { id: 'ex-ab-wheel', name: '복근 롤아웃', part: '복부', type: 'weight', tier: 1 },
  // 복부 (Tier 2: 더 보기 인기순)
  { id: 'ex-hanging-knee', name: '행잉 니 레이즈', part: '복부', type: 'weight', tier: 2 },
  { id: 'ex-captains-chair', name: '캡틴스 체어 니 레이즈', part: '복부', type: 'weight', tier: 2 },
  { id: 'ex-situp', name: '싯업', part: '복부', type: 'weight', tier: 2 },
  { id: 'ex-russian-twist', name: '러시안 트위스트', part: '복부', type: 'weight', tier: 2 },
  { id: 'ex-bicycle-crunch', name: '바이시클 크런치', part: '복부', type: 'weight', tier: 2 },
  { id: 'ex-torso-rotation', name: '토르소 로테이션 머신', part: '복부', type: 'weight', tier: 2 },
  { id: 'ex-decline-crunch', name: '디클라인 크런치', part: '복부', type: 'weight', tier: 2 },
  { id: 'ex-decline-situp', name: '디클라인 싯업', part: '복부', type: 'weight', tier: 2 },
  { id: 'ex-side-plank', name: '사이드 플랭크', part: '복부', type: 'weight', tier: 2 },
  { id: 'ex-toes-to-bar', name: '토즈 투 바', part: '복부', type: 'weight', tier: 2 },
  { id: 'ex-ab-coaster', name: '복근 코스터 머신', part: '복부', type: 'weight', tier: 2 },
  // 복부 (Tier 3: 검색 전용 DB)
  { id: 'ex-v-up', name: '브이 업', part: '복부', type: 'weight', tier: 3 },
  { id: 'ex-heel-touch', name: '힐 터치', part: '복부', type: 'weight', tier: 3 },
  { id: 'ex-hollow-rock', name: '할로우 락', part: '복부', type: 'weight', tier: 3 },
  { id: 'ex-hollow-pos', name: '할로우 포지션', part: '복부', type: 'weight', tier: 3 },
  { id: 'ex-db-side-bend', name: '덤벨 사이드 벤드', part: '복부', type: 'weight', tier: 3 },
  { id: 'ex-shoulder-tap', name: '숄더 탭', part: '복부', type: 'weight', tier: 3 },
  { id: 'ex-w-hanging-knee', name: '중량 행잉 니 레이즈', part: '복부', type: 'weight', tier: 3 },
  { id: 'ex-pilates-jack', name: '필라테스 잭나이프', part: '복부', type: 'weight', tier: 3 },
  { id: 'ex-rev-crunch', name: '리버스 크런치', part: '복부', type: 'weight', tier: 3 },
  { id: 'ex-45-side-bend', name: '45도 사이드 벤드', part: '복부', type: 'weight', tier: 3 },
  { id: 'ex-rkc-plank', name: 'RKC 플랭크', part: '복부', type: 'weight', tier: 3 },
  { id: 'ex-cable-side-bend', name: '케이블 사이드 벤드', part: '복부', type: 'weight', tier: 3 },
  { id: 'ex-w-decline-crunch', name: '중량 디클라인 크런치', part: '복부', type: 'weight', tier: 3 },
  { id: 'ex-dec-rev-crunch', name: '디클라인 리버스 크런치', part: '복부', type: 'weight', tier: 3 },
  { id: 'ex-w-decline-situp', name: '중량 디클라인 싯업', part: '복부', type: 'weight', tier: 3 },
  { id: 'ex-side-crunch', name: '사이드 크런치', part: '복부', type: 'weight', tier: 3 },
  { id: 'ex-cable-twist', name: '케이블 트위스트', part: '복부', type: 'weight', tier: 3 },
  { id: 'ex-abd-hipthrust', name: '업도미널 힙 쓰러스트', part: '복부', type: 'weight', tier: 3 },
  { id: 'ex-w-abd-hipth', name: '중량 업도미널 힙 쓰러스트', part: '복부', type: 'weight', tier: 3 },
  { id: 'ex-seated-kneeup', name: '시티드 니업', part: '복부', type: 'weight', tier: 3 },
  { id: 'ex-plank-twist', name: '플랭크 트위스트', part: '복부', type: 'weight', tier: 3 },
  { id: 'ex-deadbug', name: '데드버그', part: '복부', type: 'weight', tier: 3 },
  { id: 'ex-bird-dog', name: '버드독', part: '복부', type: 'weight', tier: 3 },
  { id: 'ex-cat-cow', name: '캣 카우 스트레치', part: '복부', type: 'weight', tier: 3 },
  { id: 'ex-dragon-flag', name: '드래곤 플래그', part: '복부', type: 'weight', tier: 3 },
  { id: 'ex-pallof-press', name: '케이블 팔로프 프레스', part: '복부', type: 'weight', tier: 3 },
  { id: 'ex-kb-windmill', name: '케틀벨 윈드밀', part: '복부', type: 'weight', tier: 3 },
  { id: 'ex-landmine-rot', name: '랜드마인 로테이션', part: '복부', type: 'weight', tier: 3 },
  { id: 'ex-crossbody-crunch', name: '크로스 바디 크런치', part: '복부', type: 'weight', tier: 3 },
  { id: 'ex-rev-plank', name: '리버스 플랭크', part: '복부', type: 'weight', tier: 3 },
  { id: 'ex-plank-jack', name: '플랭크 잭', part: '복부', type: 'weight', tier: 3 },
  { id: 'ex-flutter-kick', name: '플러터 킥', part: '복부', type: 'weight', tier: 3 },
  { id: 'ex-db-russian-twist', name: '덤벨 러시안 트위스트', part: '복부', type: 'weight', tier: 3 },
  { id: 'ex-v-sit', name: '브이 싯', part: '복부', type: 'weight', tier: 3 },
  { id: 'ex-kb-side-bend', name: '케틀벨 사이드 벤드', part: '복부', type: 'weight', tier: 3 },
  { id: 'ex-legraise-hiplift', name: '레그 레이즈 힙 리프트', part: '복부', type: 'weight', tier: 3 },
  { id: 'ex-knee-side-plank', name: '무릎 사이드 플랭크', part: '복부', type: 'weight', tier: 3 },
  { id: 'ex-gymball-plank', name: '짐볼 플랭크', part: '복부', type: 'weight', tier: 3 },

  // ===================== 유산소 (Tier 1: 핵심 6종) =====================
  { id: 'ex-treadmill', name: '트레드밀', part: '유산소', type: 'cardio', tier: 1 },
  { id: 'ex-cycle', name: '사이클', part: '유산소', type: 'cardio', tier: 1 },
  { id: 'ex-stair', name: '계단 오르기 (천국의 계단)', part: '유산소', type: 'cardio', tier: 1 },
  { id: 'ex-rowing', name: '로잉 머신', part: '유산소', type: 'cardio', tier: 1 },
  { id: 'ex-elliptical', name: '일립티컬 머신', part: '유산소', type: 'cardio', tier: 1 },
  { id: 'ex-incline-walk', name: '걷기 (인클라인)', part: '유산소', type: 'cardio', tier: 1 },
  // 유산소 (Tier 2: 더 보기 인기순)
  { id: 'ex-assault-bike', name: '어썰트 바이크', part: '유산소', type: 'cardio', tier: 2 },
  { id: 'ex-stepmill', name: '스텝밀', part: '유산소', type: 'cardio', tier: 2 },
  { id: 'ex-running', name: '달리기', part: '유산소', type: 'cardio', tier: 2 },
  { id: 'ex-jumprope', name: '줄넘기', part: '유산소', type: 'cardio', tier: 2 },
  { id: 'ex-ski-erg', name: '스키 머신', part: '유산소', type: 'cardio', tier: 2 },
  // 유산소 (Tier 3: 검색 전용 DB)
  { id: 'ex-double-under', name: '이단 뛰기', part: '유산소', type: 'cardio', tier: 3 },
  { id: 'ex-highknee-skip', name: '하이니 스킵', part: '유산소', type: 'cardio', tier: 3 },
  { id: 'ex-swimming', name: '수영', part: '유산소', type: 'cardio', tier: 3 },
  { id: 'ex-step-machine', name: '스텝 머신', part: '유산소', type: 'cardio', tier: 3 },
  { id: 'ex-curved-treadmill', name: '무동력 트레드밀', part: '유산소', type: 'cardio', tier: 3 },
  { id: 'ex-hulahoop', name: '훌라후프', part: '유산소', type: 'cardio', tier: 3 },

  // ===================== 전신/기타 (역도 통합 · Tier 1: 핵심 6종) =====================
  { id: 'ex-kb-swing', name: '케틀벨 스윙', part: '전신/기타', type: 'weight', tier: 1 },
  { id: 'ex-burpee', name: '버피', part: '전신/기타', type: 'weight', tier: 1 },
  { id: 'ex-thruster', name: '쓰러스터', part: '전신/기타', type: 'weight', tier: 1 },
  { id: 'ex-farmers-walk', name: '파머스 워크', part: '전신/기타', type: 'weight', tier: 1 },
  { id: 'ex-battle-rope', name: '배틀링 로프', part: '전신/기타', type: 'weight', tier: 1 },
  { id: 'ex-box-jump', name: '박스 점프', part: '전신/기타', type: 'weight', tier: 1 },
  // 전신/기타 (Tier 2: 더 보기 인기순 — 역도 핵심 포함)
  { id: 'ex-power-clean', name: '파워 클린', part: '전신/기타', type: 'weight', tier: 2 },
  { id: 'ex-clean-jerk', name: '클린 & 저크', part: '전신/기타', type: 'weight', tier: 2 },
  { id: 'ex-snatch', name: '스내치', part: '전신/기타', type: 'weight', tier: 2 },
  { id: 'ex-wallball-shot', name: '월볼 샷', part: '전신/기타', type: 'weight', tier: 2 },
  { id: 'ex-mountain-climber', name: '마운틴 클라이머', part: '전신/기타', type: 'weight', tier: 2 },
  { id: 'ex-db-thruster', name: '덤벨 쓰러스터', part: '전신/기타', type: 'weight', tier: 2 },
  { id: 'ex-devil-press', name: '데빌 프레스', part: '전신/기타', type: 'weight', tier: 2 },
  { id: 'ex-turkish-getup', name: '터키쉬 겟업', part: '전신/기타', type: 'weight', tier: 2 },
  { id: 'ex-bar-muscleup', name: '바 머슬업', part: '전신/기타', type: 'weight', tier: 2 },
  // 전신/기타 (Tier 3: 검색 전용 DB)
  { id: 'ex-clean', name: '클린', part: '전신/기타', type: 'weight', tier: 3 },
  { id: 'ex-jerk', name: '저크', part: '전신/기타', type: 'weight', tier: 3 },
  { id: 'ex-power-snatch', name: '파워 스내치', part: '전신/기타', type: 'weight', tier: 3 },
  { id: 'ex-hang-clean', name: '행 클린', part: '전신/기타', type: 'weight', tier: 3 },
  { id: 'ex-hang-snatch', name: '행 스내치', part: '전신/기타', type: 'weight', tier: 3 },
  { id: 'ex-clean-highpull', name: '클린 하이풀', part: '전신/기타', type: 'weight', tier: 3 },
  { id: 'ex-snatch-highpull', name: '스내치 하이풀', part: '전신/기타', type: 'weight', tier: 3 },
  { id: 'ex-snatch-balance', name: '스내치 밸런스', part: '전신/기타', type: 'weight', tier: 3 },
  { id: 'ex-db-snatch', name: '덤벨 스내치', part: '전신/기타', type: 'weight', tier: 3 },
  { id: 'ex-kb-snatch', name: '케틀벨 스내치', part: '전신/기타', type: 'weight', tier: 3 },
  { id: 'ex-kb-clean', name: '케틀벨 클린', part: '전신/기타', type: 'weight', tier: 3 },
  { id: 'ex-kb-clean-jerk', name: '케틀벨 클린 & 저크', part: '전신/기타', type: 'weight', tier: 3 },
  { id: 'ex-sumo-dl-highpull', name: '스모 데드리프트 하이풀', part: '전신/기타', type: 'weight', tier: 3 },
  { id: 'ex-kb-sumo-highpull', name: '케틀벨 스모 하이풀', part: '전신/기타', type: 'weight', tier: 3 },
  { id: 'ex-jumping-jack', name: '점핑 잭', part: '전신/기타', type: 'weight', tier: 3 },
  { id: 'ex-ring-muscleup', name: '링 머슬업', part: '전신/기타', type: 'weight', tier: 3 },
  { id: 'ex-db-burpee', name: '덤벨 버피', part: '전신/기타', type: 'weight', tier: 3 },
  { id: 'ex-inchworm', name: '인치웜', part: '전신/기타', type: 'weight', tier: 3 },
  { id: 'ex-stand-bridge', name: '스탠드 투 스탠드 브릿지', part: '전신/기타', type: 'weight', tier: 3 },
  { id: 'ex-full-back-bridge', name: '풀 백 브릿지', part: '전신/기타', type: 'weight', tier: 3 },
  { id: 'ex-yoga', name: '요가', part: '전신/기타', type: 'weight', tier: 3 },
  { id: 'ex-kickboxing', name: '킥복싱', part: '전신/기타', type: 'weight', tier: 3 },
  { id: 'ex-tyson-pushup', name: '타이슨 푸시업', part: '전신/기타', type: 'weight', tier: 3 },
  { id: 'ex-1a-kb-swing', name: '원암 케틀벨 스윙', part: '전신/기타', type: 'weight', tier: 3 },
];

const INITIAL_ROUTINES = [
  { id: 'rt-full', name: '전신 루틴', exerciseIds: ['ex-cycle', 'ex-legpress', 'ex-latpull', 'ex-chestpress', 'ex-crunch', 'ex-treadmill'] },
  { id: 'rt-upper', name: '상체 루틴', exerciseIds: ['ex-cycle', 'ex-latpull', 'ex-seatedrow', 'ex-chestpress', 'ex-tricep', 'ex-cablecurl', 'ex-crunch-machine', 'ex-treadmill'] },
  { id: 'rt-lower', name: '하체 루틴', exerciseIds: ['ex-cycle', 'ex-legpress', 'ex-legext', 'ex-legcurl', 'ex-crunch-machine', 'ex-treadmill'] },
];

const GOLF_VENUE_DIRECTORY = [
  { name: '힐마루 CC', region: '경남 창녕', type: 'field' },
  { name: '포천 힐마루 CC', region: '경기 포천', type: 'field' },
  { name: '레이크사이드 CC', region: '경기 용인', type: 'field' },
  { name: '남서울 CC', region: '경기 성남', type: 'field' },
  { name: '안성베네스트 GC', region: '경기 안성', type: 'field' },
  { name: '가평베네스트 GC', region: '경기 가평', type: 'field' },
  { name: '스카이72 골프앤리조트', region: '인천 중구', type: 'field' },
  { name: '웰링턴 CC', region: '경기 이천', type: 'field' },
  { name: '중문 CC', region: '제주 서귀포', type: 'field' },
  { name: '핀크스 GC', region: '제주 서귀포', type: 'field' },
  { name: 'GDR 아카데미 강남점', region: '서울 강남', type: 'range' },
  { name: '골프존파크 역삼점', region: '서울 강남', type: 'range' },
  { name: '쇼골프 김포공항점', region: '서울 강서', type: 'range' },
  { name: '카카오VX 판교점', region: '경기 성남', type: 'range' },
];

const HIKING_COURSE_DIRECTORY = [
  { name: '북한산', region: '서울 강북 · 고양', lat: 37.6584, lng: 126.9780, avgDist: 4.5, avgElev: 520 },
  { name: '북악산', region: '서울 종로', lat: 37.5934, lng: 126.9765, avgDist: 3.4, avgElev: 342 },
  { name: '인왕산', region: '서울 종로 · 서대문', lat: 37.5849, lng: 126.9578, avgDist: 3.8, avgElev: 338 },
  { name: '안산 (서대문)', region: '서울 서대문', lat: 37.5736, lng: 126.9442, avgDist: 3.6, avgElev: 296 },
  { name: '남산', region: '서울 중구 · 용산', lat: 37.5512, lng: 126.9882, avgDist: 5.5, avgElev: 262 },
  { name: '관악산', region: '서울 관악 · 과천', lat: 37.4453, lng: 126.9642, avgDist: 5.8, avgElev: 632 },
  { name: '청계산', region: '서울 서초 · 성남', lat: 37.4223, lng: 127.0428, avgDist: 5.4, avgElev: 618 },
  { name: '우면산', region: '서울 서초', lat: 37.4712, lng: 127.0085, avgDist: 4.1, avgElev: 293 },
  { name: '구룡산', region: '서울 강남 · 서초', lat: 37.4638, lng: 127.0642, avgDist: 4.3, avgElev: 306 },
  { name: '대모산', region: '서울 강남', lat: 37.4742, lng: 127.0815, avgDist: 4.5, avgElev: 293 },
  { name: '도봉산', region: '서울 도봉 · 의정부', lat: 37.6989, lng: 127.0156, avgDist: 6.5, avgElev: 740 },
  { name: '수락산', region: '서울 노원 · 의정부', lat: 37.6992, lng: 127.0814, avgDist: 6.1, avgElev: 638 },
  { name: '불암산', region: '서울 노원 · 남양주', lat: 37.6634, lng: 127.0952, avgDist: 4.5, avgElev: 508 },
  { name: '아차산', region: '서울 광진 · 구리', lat: 37.5675, lng: 127.1028, avgDist: 4.2, avgElev: 295 },
  { name: '용마산', region: '서울 중랑 · 광진', lat: 37.5742, lng: 127.0938, avgDist: 4.6, avgElev: 348 },
  { name: '봉화산 (중랑)', region: '서울 중랑', lat: 37.6085, lng: 127.0882, avgDist: 3.2, avgElev: 160 },
  { name: '배봉산', region: '서울 동대문', lat: 37.5812, lng: 127.0638, avgDist: 2.8, avgElev: 108 },
  { name: '응봉산', region: '서울 성동', lat: 37.5478, lng: 127.0305, avgDist: 2.5, avgElev: 95 },
  { name: '매봉산 (옥수)', region: '서울 성동 · 용산', lat: 37.5432, lng: 127.0118, avgDist: 3.1, avgElev: 173 },
  { name: '일자산', region: '서울 강동', lat: 37.5355, lng: 127.1528, avgDist: 3.9, avgElev: 155 },
  { name: '개화산', region: '서울 강서', lat: 37.5805, lng: 126.8065, avgDist: 3.4, avgElev: 128 },
  { name: '어린이대공원', region: '서울 광진', lat: 37.5482, lng: 127.0809, avgDist: 3.2, avgElev: 45 },
  { name: '뚝섬한강공원', region: '서울 광진', lat: 37.5295, lng: 127.0695, avgDist: 4.5, avgElev: 25 },
  { name: '광나루한강공원', region: '서울 강동 · 광진', lat: 37.5472, lng: 127.1205, avgDist: 4.8, avgElev: 25 },
  { name: '올림픽공원', region: '서울 송파', lat: 37.5209, lng: 127.1215, avgDist: 4.8, avgElev: 85 },
  { name: '석촌호수 공원', region: '서울 송파', lat: 37.5085, lng: 127.1045, avgDist: 2.6, avgElev: 25 },
  { name: '서울숲', region: '서울 성동', lat: 37.5444, lng: 127.0374, avgDist: 3.6, avgElev: 35 },
  { name: '반포한강공원', region: '서울 서초', lat: 37.5105, lng: 126.9960, avgDist: 5.2, avgElev: 30 },
  { name: '여의도한강공원', region: '서울 영등포', lat: 37.5285, lng: 126.9345, avgDist: 5.0, avgElev: 25 },
  { name: '월드컵공원 (하늘공원)', region: '서울 마포', lat: 37.5682, lng: 126.8855, avgDist: 4.6, avgElev: 98 },
  { name: '북서울꿈의숲', region: '서울 강북', lat: 37.6205, lng: 127.0412, avgDist: 3.4, avgElev: 139 },
  { name: '보라매공원', region: '서울 동작', lat: 37.4925, lng: 126.9185, avgDist: 3.0, avgElev: 40 },
  { name: '양재시민의숲', region: '서울 서초', lat: 37.4715, lng: 127.0355, avgDist: 3.5, avgElev: 35 },
  { name: '광교산', region: '경기 수원 · 용인', lat: 37.3389, lng: 127.0222, avgDist: 6.8, avgElev: 582 },
  { name: '검단산', region: '경기 하남', lat: 37.5264, lng: 127.2456, avgDist: 5.6, avgElev: 657 },
  { name: '예봉산', region: '경기 남양주', lat: 37.5612, lng: 127.2692, avgDist: 5.8, avgElev: 683 },
  { name: '천마산', region: '경기 남양주', lat: 37.6808, lng: 127.2725, avgDist: 6.4, avgElev: 812 },
  { name: '운길산', region: '경기 남양주', lat: 37.5835, lng: 127.3025, avgDist: 5.2, avgElev: 610 },
  { name: '축령산', region: '경기 남양주 · 가평', lat: 37.7615, lng: 127.3112, avgDist: 6.8, avgElev: 886 },
  { name: '유명산', region: '경기 가평 · 양평', lat: 37.5752, lng: 127.4865, avgDist: 6.5, avgElev: 862 },
  { name: '용문산', region: '경기 양평', lat: 37.5625, lng: 127.5472, avgDist: 8.2, avgElev: 1157 },
  { name: '명지산', region: '경기 가평', lat: 37.9405, lng: 127.4312, avgDist: 8.5, avgElev: 1267 },
  { name: '화악산', region: '경기 가평 · 강원 화천', lat: 37.9972, lng: 127.5125, avgDist: 9.0, avgElev: 1468 },
  { name: '소요산', region: '경기 동두천', lat: 37.9452, lng: 127.0815, avgDist: 5.4, avgElev: 587 },
  { name: '감악산', region: '경기 파주 · 양주', lat: 37.9422, lng: 126.9685, avgDist: 5.8, avgElev: 675 },
  { name: '수리산', region: '경기 안양 · 군포', lat: 37.3685, lng: 126.9125, avgDist: 6.2, avgElev: 489 },
  { name: '모락산', region: '경기 의왕', lat: 37.3622, lng: 126.9765, avgDist: 4.2, avgElev: 385 },
  { name: '바라산', region: '경기 의왕 · 용인', lat: 37.3825, lng: 127.0315, avgDist: 4.8, avgElev: 428 },
  { name: '남한산성 (청량산)', region: '경기 광주 · 성남', lat: 37.4792, lng: 127.1812, avgDist: 5.5, avgElev: 497 },
  { name: '분당 중앙공원', region: '경기 성남', lat: 37.3765, lng: 127.1255, avgDist: 3.4, avgElev: 65 },
  { name: '일산 호수공원', region: '경기 고양', lat: 37.6562, lng: 126.7665, avgDist: 4.8, avgElev: 30 },
  { name: '광교 호수공원', region: '경기 수원', lat: 37.2835, lng: 127.0655, avgDist: 4.5, avgElev: 45 },
  { name: '마니산', region: '인천 강화', lat: 37.6112, lng: 126.4342, avgDist: 4.8, avgElev: 472 },
  { name: '계양산', region: '인천 계양', lat: 37.5542, lng: 126.7155, avgDist: 4.1, avgElev: 395 },
  { name: '문학산', region: '인천 미추홀 · 연수', lat: 37.4345, lng: 126.6812, avgDist: 3.8, avgElev: 217 },
  { name: '송도 센트럴파크', region: '인천 연수', lat: 37.3925, lng: 126.6385, avgDist: 3.6, avgElev: 20 },
  { name: '설악산', region: '강원 속초 · 인제', lat: 38.1194, lng: 128.4656, avgDist: 8.2, avgElev: 850 },
  { name: '오대산', region: '강원 평창 · 홍천', lat: 37.7942, lng: 128.5435, avgDist: 7.5, avgElev: 920 },
  { name: '치악산', region: '강원 원주 · 횡성', lat: 37.3652, lng: 128.0558, avgDist: 7.8, avgElev: 1288 },
  { name: '태백산', region: '강원 태백 · 경북 봉화', lat: 37.0964, lng: 128.9167, avgDist: 8.0, avgElev: 980 },
  { name: '가리왕산', region: '강원 정선 · 평창', lat: 37.4615, lng: 128.5625, avgDist: 8.4, avgElev: 1561 },
  { name: '계룡산', region: '충남 공주 · 대전', lat: 36.3422, lng: 127.2064, avgDist: 6.5, avgElev: 720 },
  { name: '속리산', region: '충북 보은 · 경북 상주', lat: 36.5431, lng: 127.8706, avgDist: 7.2, avgElev: 810 },
  { name: '월악산', region: '충북 제천 · 충주', lat: 36.8855, lng: 128.1055, avgDist: 6.8, avgElev: 1097 },
  { name: '소백산', region: '충북 단양 · 경북 영주', lat: 36.9575, lng: 128.4845, avgDist: 8.6, avgElev: 1439 },
  { name: '칠갑산', region: '충남 청양', lat: 36.4125, lng: 126.8835, avgDist: 5.4, avgElev: 561 },
  { name: '덕유산', region: '전북 무주 · 경남 거창', lat: 35.8597, lng: 127.7464, avgDist: 7.4, avgElev: 940 },
  { name: '내장산', region: '전북 정읍 · 전남 장성', lat: 35.4783, lng: 126.8894, avgDist: 6.2, avgElev: 640 },
  { name: '마이산', region: '전북 진안', lat: 35.7645, lng: 127.4125, avgDist: 4.6, avgElev: 686 },
  { name: '모악산', region: '전북 전주 · 김제', lat: 35.7292, lng: 127.0842, avgDist: 5.8, avgElev: 793 },
  { name: '무등산', region: '광주 · 전남 담양', lat: 35.1342, lng: 126.9886, avgDist: 7.6, avgElev: 820 },
  { name: '월출산', region: '전남 영암 · 강진', lat: 34.7665, lng: 126.7042, avgDist: 5.9, avgElev: 809 },
  { name: '두륜산', region: '전남 해남', lat: 34.4742, lng: 126.6365, avgDist: 5.5, avgElev: 703 },
  { name: '조계산', region: '전남 순천', lat: 34.9942, lng: 127.3115, avgDist: 6.4, avgElev: 884 },
  { name: '지리산', region: '전남 구례 · 경남 산청', lat: 35.3369, lng: 127.7306, avgDist: 9.5, avgElev: 1150 },
  { name: '팔공산', region: '대구 · 경북 영천', lat: 36.0164, lng: 128.6956, avgDist: 6.8, avgElev: 780 },
  { name: '앞산 (대구)', region: '대구 남구', lat: 35.8225, lng: 128.5785, avgDist: 4.8, avgElev: 658 },
  { name: '주왕산', region: '경북 청송', lat: 36.3955, lng: 129.1625, avgDist: 6.2, avgElev: 721 },
  { name: '금오산', region: '경북 구미 · 칠곡', lat: 36.0915, lng: 128.3012, avgDist: 5.6, avgElev: 976 },
  { name: '가야산', region: '경남 합천 · 경북 성주', lat: 35.8228, lng: 128.1185, avgDist: 7.1, avgElev: 1430 },
  { name: '황매산', region: '경남 합천 · 산청', lat: 35.4965, lng: 127.9742, avgDist: 5.4, avgElev: 1113 },
  { name: '금정산', region: '부산 금정 · 경남 양산', lat: 35.2808, lng: 129.0511, avgDist: 6.5, avgElev: 720 },
  { name: '장산 (해운대)', region: '부산 해운대', lat: 35.1892, lng: 129.1465, avgDist: 5.2, avgElev: 634 },
  { name: '가지산', region: '울산 울주 · 경남 밀양', lat: 35.6215, lng: 129.0035, avgDist: 7.4, avgElev: 1241 },
  { name: '한라산', region: '제주 제주시 · 서귀포', lat: 33.3617, lng: 126.5292, avgDist: 9.4, avgElev: 1250 },
  { name: '성산일출봉', region: '제주 서귀포', lat: 33.4585, lng: 126.9425, avgDist: 2.2, avgElev: 182 },
  { name: '새별오름', region: '제주 제주시 애월', lat: 33.3662, lng: 126.3575, avgDist: 2.0, avgElev: 519 },
  { name: '사려니숲길', region: '제주 제주시 조천', lat: 33.4075, lng: 126.6425, avgDist: 6.5, avgElev: 550 },
];

const DEFAULT_PAR_18 = [4, 4, 3, 5, 4, 4, 3, 4, 5, 4, 4, 3, 5, 4, 4, 3, 4, 5];

// ============================================================================
// 3. 유틸리티 함수
// ============================================================================
function getCurrentHHMM() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

function addMinutesToHHMM(hhmm, addMins) {
  if (!hhmm || !hhmm.includes(':')) return getCurrentHHMM();
  const [h, m] = hhmm.split(':').map(Number);
  const total = (h * 60 + m + (Number(addMins) || 0)) % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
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
        if (s.completed) total += (Number(s.weight) || 0) * (Number(s.reps) || 0);
      });
    }
  });
  return total;
}

function getFitnessBodyPartsSummary(workout) {
  if (!workout || workout.sport !== 'fitness' || !workout.exercises) return '';
  const present = new Set(workout.exercises.map((ex) => ex.part).filter(Boolean));
  const sorted = BODY_PART_ORDER.filter((p) => present.has(p));
  present.forEach((p) => { if (!sorted.includes(p)) sorted.push(p); });
  return sorted.join(', ');
}

function getFitnessGroupedExercisesByPart(workout) {
  if (!workout || workout.sport !== 'fitness' || !workout.exercises) return [];
  const map = new Map();
  workout.exercises.forEach((ex) => {
    const part = ex.part || '기타';
    if (!map.has(part)) map.set(part, []);
    map.get(part).push(ex.name);
  });
  const result = [];
  BODY_PART_ORDER.forEach((p) => { if (map.has(p)) { result.push({ part: p, names: map.get(p) }); map.delete(p); } });
  map.forEach((names, part) => result.push({ part, names }));
  return result;
}

function getHikingPeakElevation(workout) {
  if (!workout) return 0;
  if (workout.gpsTrack && workout.gpsTrack.length > 0 && workout.gpsTrack.some((p) => typeof p.ele === 'number')) {
    return Math.round(Math.max(...workout.gpsTrack.map((p) => Number(p.ele) || 0)));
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
        found.sets.forEach((s) => { if ((Number(s.weight) || 0) > (Number(bestSet.weight) || 0)) bestSet = s; });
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
          label: `이전 기록: ${s.minutes}분`,
          sets: [{ id: `init-${Date.now()}-0`, minutes: s.minutes, completed: false }],
        };
      }
    }
  }
  return null;
}

function getHikingGhostComparison(courseName, allWorkouts, excludeId = null, currentDate = TODAY_STR) {
  const cleanName = (courseName || '').trim().toLowerCase();
  if (!cleanName) return null;

  const matches = allWorkouts
    .filter(
      (w) =>
        w.sport === 'hiking' &&
        w.id !== excludeId &&
        w.date <= currentDate &&
        (w.course || '').trim().toLowerCase() === cleanName
    )
    .sort((a, b) => b.date.localeCompare(a.date));

  if (matches.length === 0) return null;
  const last = matches[0];
  const best = matches.reduce((b, cur) => ((Number(cur.duration) || 9999) < (Number(b.duration) || 9999) ? cur : b), matches[0]);
  const lastSpeed = last.duration > 0 ? Number(((Number(last.distance) || 0) / (Number(last.duration) / 60)).toFixed(1)) : 0;

  return {
    visitCount: matches.length,
    lastDate: last.date,
    lastDuration: Number(last.duration) || 0,
    lastDistance: Number(last.distance) || 0,
    lastSpeed,
    bestDuration: Number(best.duration) || 0,
    bestDate: best.date,
  };
}

function getGolfVenueGhostComparison(venueName, golfType, allWorkouts, excludeId = null, currentDate = TODAY_STR) {
  const cleanName = (venueName || '').trim().toLowerCase();
  if (!cleanName || golfType === 'range') return null;

  const matches = allWorkouts
    .filter(
      (w) =>
        w.sport === 'golf' &&
        w.golfType === golfType &&
        w.id !== excludeId &&
        w.date <= currentDate &&
        (w.venue || '').trim().toLowerCase() === cleanName &&
        Number(w.score) > 0
    )
    .sort((a, b) => b.date.localeCompare(a.date));

  if (matches.length === 0) return null;
  const last = matches[0];
  const scores = matches.map((m) => Number(m.score));
  const bestScore = Math.min(...scores);
  const avgScore = Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1));

  return {
    visitCount: matches.length,
    lastDate: last.date,
    lastScore: Number(last.score),
    bestScore,
    avgScore,
  };
}

function summarizeHoleScores(holeScores) {
  if (!Array.isArray(holeScores) || holeScores.length !== 18) return null;
  const valid = holeScores.map((v) => Number(v) || 0);
  if (valid.every((v) => v === 0)) return null;

  let outSum = 0;
  let inSum = 0;
  let birdieOrBetter = 0;
  let parCount = 0;
  let bogeyCount = 0;
  let doubleOrWorse = 0;

  valid.forEach((strokes, idx) => {
    if (strokes <= 0) return;
    if (idx < 9) outSum += strokes;
    else inSum += strokes;

    const diff = strokes - DEFAULT_PAR_18[idx];
    if (diff <= -1) birdieOrBetter += 1;
    else if (diff === 0) parCount += 1;
    else if (diff === 1) bogeyCount += 1;
    else doubleOrWorse += 1;
  });

  return {
    outSum,
    inSum,
    total: outSum + inSum,
    birdieOrBetter,
    parCount,
    bogeyCount,
    doubleOrWorse,
  };
}

function resolveGeminiApiKey() {
  if (typeof window !== 'undefined' && typeof window.__GEMINI_API_KEY__ === 'string' && !window.__GEMINI_API_KEY__.startsWith('%')) {
    return window.__GEMINI_API_KEY__.trim();
  }
  return '';
}

async function analyzeSmartScoreImageWithGemini(base64Data, mimeType) {
  const prompt = `당신은 골프 스코어카드(스마트스코어 앱 캡처, 골프존/카카오VX 스크린 스코어카드 또는 인쇄된 종이 스코어카드) 분석 전문가입니다.
첨부된 이미지에서 다음 항목을 정확히 추출해 주세요:
1. venue: 골프장 또는 스크린 매장 이름 (예: 레이크사이드 CC, 골프존파크 역삼점)
2. outCourse: 전반 9홀 코스 이름 (예: 레이크, 동코스, 남코스 등, 없으면 빈 문자열)
3. inCourse: 후반 9홀 코스 이름 (예: 힐, 서코스, 북코스 등, 없으면 빈 문자열)
4. date: 라운드 날짜 (YYYY-MM-DD 형식, 연도가 없으면 올해 기준으로 추정, 알 수 없으면 빈 문자열)
5. holeScores: 1번 홀부터 18번 홀까지의 각 홀별 실제 타수(strokes) 숫자 배열 (파 기준 상대타수인 +1/-1/0/버디/보기로 적혀있으면 PAR와 합산하여 실제 타수로 환산, 안 보이는 홀은 0)
6. totalScore: 최종 합계 타수 (숫자)

반드시 유효한 JSON 객체만 응답해 주세요.`;

  const payload = {
    contents: [
      {
        role: 'user',
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType: mimeType || 'image/jpeg',
              data: base64Data,
            },
          },
        ],
      },
    ],
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'OBJECT',
        properties: {
          venue: { type: 'STRING' },
          outCourse: { type: 'STRING' },
          inCourse: { type: 'STRING' },
          date: { type: 'STRING' },
          totalScore: { type: 'NUMBER' },
          holeScores: {
            type: 'ARRAY',
            items: { type: 'NUMBER' },
          },
        },
        propertyOrdering: ['venue', 'outCourse', 'inCourse', 'date', 'totalScore', 'holeScores'],
      },
    },
  };

  const apiKey = resolveGeminiApiKey();
  const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        await new Promise((r) => setTimeout(r, 1000 * Math.pow(2, attempt)));
        continue;
      }
      const result = await response.json();
      const rawText = result?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (rawText) {
        const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
        return JSON.parse(cleaned);
      }
    } catch {
      await new Promise((r) => setTimeout(r, 1000 * Math.pow(2, attempt)));
    }
  }
  return null;
}

function optimizeImageFileForAi(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 1600;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
        const commaIdx = dataUrl.indexOf(',');
        resolve({
          base64Data: commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl,
          mimeType: 'image/jpeg',
        });
      };
      img.onerror = reject;
      img.src = String(reader.result || '');
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function fetchRealWeatherForLocation(locationName) {
  const fallback = { condition: '맑음', temp: 12, wind: 2.1, icon: 'sun' };
  try {
    let lat = 37.5665;
    let lon = 126.978;
    const cleanQuery = (locationName || '').replace(/(CC|GC|골프클럽|골프장|코스|둘레길|등산로)/gi, '').trim();
    if (cleanQuery) {
      const geoRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleanQuery)}&count=1&language=ko&format=json`);
      if (geoRes.ok) {
        const geoData = await geoRes.json();
        if (geoData.results && geoData.results.length > 0) {
          lat = geoData.results[0].latitude;
          lon = geoData.results[0].longitude;
        }
      }
    }
    const weatherRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,wind_speed_10m&wind_speed_unit=ms&timezone=Asia%2FSeoul`);
    if (!weatherRes.ok) return fallback;
    const wData = await weatherRes.json();
    const cur = wData.current;
    if (!cur) return fallback;

    const code = Number(cur.weather_code ?? 0);
    let condition = '맑음';
    let icon = 'sun';
    if (code >= 1 && code <= 3) { condition = '구름많음'; icon = 'cloud'; }
    else if (code >= 45 && code <= 48) { condition = '안개'; icon = 'cloud'; }
    else if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) { condition = '비'; icon = 'rain'; }
    else if (code >= 71 && code <= 77) { condition = '눈'; icon = 'cloud'; }

    return {
      condition,
      temp: Math.round(Number(cur.temperature_2m ?? 12)),
      wind: Number(Number(cur.wind_speed_10m ?? 2.0).toFixed(1)),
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
  const a = Math.sin(dLat / 2) ** 2 + Math.cos((p1.lat * Math.PI) / 180) * Math.cos((p2.lat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

async function findNearbyMountainsAndParks(lat, lng) {
  const userPt = { lat, lng };
  const mergedMap = new Map();

  const dbWithDist = HIKING_COURSE_DIRECTORY.filter((item) => typeof item.lat === 'number' && typeof item.lng === 'number')
    .map((item) => ({
      name: item.name,
      region: item.region,
      distKm: Number(haversineKm(userPt, { lat: item.lat, lng: item.lng }).toFixed(1)),
      avgDist: item.avgDist,
      avgElev: item.avgElev,
      source: 'db',
    }))
    .sort((a, b) => a.distKm - b.distKm);

  dbWithDist.slice(0, 6).forEach((item) => {
    mergedMap.set(item.name, item);
  });

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const query = `[out:json][timeout:4];(node["natural"="peak"]["name"](around:5000,${lat},${lng});way["leisure"="park"]["name"](around:4000,${lat},${lng});relation["leisure"="park"]["name"](around:4000,${lat},${lng}););out center 15;`;
    const res = await fetch(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`, {
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      (data.elements || []).forEach((el) => {
        const rawName = (el.tags?.['name:ko'] || el.tags?.name || '').trim();
        const elLat = el.lat ?? el.center?.lat;
        const elLng = el.lon ?? el.center?.lon;
        if (!rawName || typeof elLat !== 'number' || typeof elLng !== 'number') return;
        if (/(어린이공원|소공원|놀이터|쌈지공원|쉼터)/.test(rawName)) return;

        const distKm = Number(haversineKm(userPt, { lat: elLat, lng: elLng }).toFixed(1));
        const isPeak = el.tags?.natural === 'peak';
        const existingKey = Array.from(mergedMap.keys()).find(
          (k) => k === rawName || rawName.includes(k) || k.includes(rawName)
        );
        if (existingKey) {
          const prev = mergedMap.get(existingKey);
          if (distKm < prev.distKm) {
            mergedMap.set(existingKey, { ...prev, distKm });
          }
        } else {
          mergedMap.set(rawName, {
            name: rawName,
            region: isPeak ? '주변 산봉우리' : '주변 공원·산책로',
            distKm,
            avgDist: isPeak ? 4.5 : 3.5,
            avgElev: Number(el.tags?.ele) || (isPeak ? 280 : 45),
            source: 'live',
          });
        }
      });
    }
  } catch {}

  return Array.from(mergedMap.values())
    .sort((a, b) => a.distKm - b.distKm)
    .slice(0, 5);
}

function latLngToTile(lat, lng, zoom) {
  const n = Math.pow(2, zoom);
  const x = Math.floor(((lng + 180) / 360) * n);
  const latRad = (lat * Math.PI) / 180;
  const y = Math.floor(((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n);
  return { x, y };
}

function latLngToPixelInTile(lat, lng, zoom) {
  const n = Math.pow(2, zoom);
  const xExact = ((lng + 180) / 360) * n;
  const latRad = (lat * Math.PI) / 180;
  const yExact = ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
  return {
    tileX: Math.floor(xExact),
    tileY: Math.floor(yExact),
    px: (xExact - Math.floor(xExact)) * 256,
    py: (yExact - Math.floor(yExact)) * 256,
  };
}

// ============================================================================
// 4. 지도 · 고도 · 통계 · 공유 컴포넌트
// ============================================================================
function InteractiveMapViewport({
  points,
  mapMode,
  setMapMode,
  zoom,
  setZoom,
  onManualZoom,
  panOffset,
  setPanOffset,
  onResetView,
  onOpenFullscreen,
  onCloseFullscreen,
  isFullscreen = false,
  height = 165,
  compact = false,
  darkMode = false,
  highlightIndex = null,
}) {
  const hasValidVworldKey = VWORLD_API_KEY && VWORLD_API_KEY !== 'YOUR_VWORLD_API_KEY';
  const dragStateRef = useRef({ dragging: false, startX: 0, startY: 0, origX: 0, origY: 0, moved: false });
  const pinchStateRef = useRef({ active: false, startDist: 0, startZoom: zoom });

  const lats = points.map((p) => p.lat);
  const lngs = points.map((p) => p.lng);
  const centerLat = (Math.min(...lats) + Math.max(...lats)) / 2;
  const centerLng = (Math.min(...lngs) + Math.max(...lngs)) / 2;

  const viewW = isFullscreen ? 420 : 360;
  const viewH = isFullscreen ? 560 : 180;
  const halfW = viewW / 2;
  const halfH = viewH / 2;

  const centerTile = latLngToTile(centerLat, centerLng, zoom);
  const centerPxInfo = latLngToPixelInTile(centerLat, centerLng, zoom);

  const shiftTilesX = Math.round(panOffset.x / 256);
  const shiftTilesY = Math.round(panOffset.y / 256);
  const tileRangeX = isFullscreen ? 3 : 2;
  const tileRangeY = isFullscreen ? 3 : 2;

  const tiles = [];
  for (let dx = -tileRangeX - shiftTilesX; dx <= tileRangeX - shiftTilesX; dx++) {
    for (let dy = -tileRangeY - shiftTilesY; dy <= tileRangeY - shiftTilesY; dy++) {
      const tx = centerTile.x + dx;
      const ty = centerTile.y + dy;
      const left = halfW + dx * 256 - centerPxInfo.px;
      const top = halfH + dy * 256 - centerPxInfo.py;
      const vworldBaseLayer = mapMode === 'satellite' ? 'Satellite' : darkMode ? 'midnight' : 'Base';
      const vworldExt = mapMode === 'satellite' ? 'jpeg' : 'png';
      const vworldUrl = `https://api.vworld.kr/req/wmts/1.0.0/${VWORLD_API_KEY}/${vworldBaseLayer}/${zoom}/${ty}/${tx}.${vworldExt}`;
      const vworldHybridUrl = mapMode === 'satellite' ? `https://api.vworld.kr/req/wmts/1.0.0/${VWORLD_API_KEY}/Hybrid/${zoom}/${ty}/${tx}.png` : null;
      const fallbackUrl = mapMode === 'satellite'
        ? `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${zoom}/${ty}/${tx}`
        : `https://a.basemaps.cartocdn.com/${darkMode ? 'dark_all' : 'rastertiles/voyager'}/${zoom}/${tx}/${ty}@2x.png`;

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

  const svgPoints = useMemo(() => {
    return points.map((p, idx) => {
      const info = latLngToPixelInTile(p.lat, p.lng, zoom);
      return {
        x: halfW + (info.tileX - centerTile.x) * 256 + (info.px - centerPxInfo.px),
        y: halfH + (info.tileY - centerTile.y) * 256 + (info.py - centerPxInfo.py),
        ele: typeof p.ele === 'number' ? p.ele : null,
        lat: p.lat,
        lng: p.lng,
        idx,
      };
    });
  }, [points, zoom, halfW, halfH, centerTile.x, centerTile.y, centerPxInfo.px, centerPxInfo.py]);

  const { slopeSegments, kmMarkers, peakMarker } = useMemo(() => {
    const segs = [];
    const markers = [];
    let cumDist = 0;
    let nextKmTarget = 1;

    for (let i = 1; i < svgPoints.length; i++) {
      const p0 = svgPoints[i - 1];
      const p1 = svgPoints[i];
      const segDistKm = haversineKm(p0, p1);
      const dEle = p0.ele !== null && p1.ele !== null ? p1.ele - p0.ele : 0;
      const slopePct = segDistKm > 0.004 ? (dEle / (segDistKm * 1000)) * 100 : 0;

      let strokeColor = '#10B981';
      if (slopePct >= 8) strokeColor = '#EF4444';
      else if (slopePct >= 2.5) strokeColor = '#F97316';
      else if (slopePct <= -3) strokeColor = '#3B82F6';

      segs.push({ x1: p0.x, y1: p0.y, x2: p1.x, y2: p1.y, color: strokeColor });

      const prevCum = cumDist;
      cumDist += segDistKm;
      while (cumDist >= nextKmTarget && nextKmTarget <= 40) {
        const ratio = segDistKm > 0 ? (nextKmTarget - prevCum) / segDistKm : 0;
        markers.push({
          km: nextKmTarget,
          x: p0.x + (p1.x - p0.x) * ratio,
          y: p0.y + (p1.y - p0.y) * ratio,
        });
        nextKmTarget += 1;
      }
    }

    let peak = null;
    if (svgPoints.some((p) => p.ele !== null)) {
      peak = svgPoints.reduce((best, cur) => ((cur.ele ?? -999) > (best.ele ?? -999) ? cur : best), svgPoints[0]);
    }

    return { slopeSegments: segs, kmMarkers: markers, peakMarker: peak };
  }, [svgPoints]);

  const polylineStr = svgPoints.map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(' ');
  const startPt = svgPoints[0];
  const endPt = svgPoints[svgPoints.length - 1];
  const highlightPt =
    typeof highlightIndex === 'number' && svgPoints[highlightIndex] ? svgPoints[highlightIndex] : null;

  const getTouchDistance = (t1, t2) => Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);

  const handlePointerDown = (e) => {
    if (compact) return;
    if (e.touches && e.touches.length === 2) {
      dragStateRef.current.dragging = false;
      dragStateRef.current.moved = true;
      pinchStateRef.current = {
        active: true,
        startDist: getTouchDistance(e.touches[0], e.touches[1]),
        startZoom: zoom,
      };
      return;
    }
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    dragStateRef.current = {
      dragging: true,
      startX: clientX,
      startY: clientY,
      origX: panOffset.x,
      origY: panOffset.y,
      moved: false,
    };
  };

  const handlePointerMove = (e) => {
    if (e.touches && e.touches.length === 2 && pinchStateRef.current.active) {
      const curDist = getTouchDistance(e.touches[0], e.touches[1]);
      if (pinchStateRef.current.startDist > 0) {
        const scale = curDist / pinchStateRef.current.startDist;
        const deltaZoom = Math.round(Math.log2(scale));
        const nextZoom = Math.max(10, Math.min(18, pinchStateRef.current.startZoom + deltaZoom));
        if (nextZoom !== zoom) {
          onManualZoom?.();
          setZoom(nextZoom);
        }
      }
      return;
    }
    if (!dragStateRef.current.dragging) return;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const dx = clientX - dragStateRef.current.startX;
    const dy = clientY - dragStateRef.current.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      dragStateRef.current.moved = true;
    }
    setPanOffset({
      x: dragStateRef.current.origX + dx,
      y: dragStateRef.current.origY + dy,
    });
  };

  const handlePointerUp = (e) => {
    if (pinchStateRef.current.active) {
      if (!e.touches || e.touches.length < 2) {
        pinchStateRef.current.active = false;
      }
      return;
    }
    const wasMoved = dragStateRef.current.moved;
    dragStateRef.current.dragging = false;
    if (!wasMoved && !isFullscreen && onOpenFullscreen) {
      onOpenFullscreen();
    }
  };

  return (
    <div
      onMouseDown={handlePointerDown}
      onMouseMove={handlePointerMove}
      onMouseUp={handlePointerUp}
      onMouseLeave={() => { dragStateRef.current.dragging = false; }}
      onTouchStart={handlePointerDown}
      onTouchMove={handlePointerMove}
      onTouchEnd={handlePointerUp}
      className={`relative w-full overflow-hidden select-none touch-none ${
        isFullscreen
          ? 'h-full bg-slate-950'
          : `rounded-xl border cursor-grab active:cursor-grabbing ${darkMode ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-slate-900'}`
      }`}
      style={isFullscreen ? undefined : { height }}
    >
      <div
        className="absolute pointer-events-none"
        style={{
          width: viewW,
          height: viewH,
          left: '50%',
          top: '50%',
          transform: `translate(calc(-50% + ${panOffset.x}px), calc(-50% + ${panOffset.y}px))`,
        }}
      >
        {tiles.map((t) => (
          <React.Fragment key={t.key}>
            <img
              src={t.url}
              alt=""
              onError={(e) => {
                if (e.currentTarget.src !== t.fallbackUrl) e.currentTarget.src = t.fallbackUrl;
                else e.currentTarget.style.display = 'none';
              }}
              style={{ position: 'absolute', left: t.left, top: t.top, width: 256, height: 256, maxWidth: 'none' }}
            />
            {t.hybridUrl && (
              <img src={t.hybridUrl} alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} style={{ position: 'absolute', left: t.left, top: t.top, width: 256, height: 256, maxWidth: 'none' }} />
            )}
          </React.Fragment>
        ))}

        <svg
          width={viewW}
          height={viewH}
          viewBox={`0 0 ${viewW} ${viewH}`}
          className="absolute inset-0 z-10 pointer-events-none overflow-visible"
        >
          <polyline fill="none" stroke={mapMode === 'satellite' || darkMode ? '#0F172A' : '#FFFFFF'} strokeWidth={isFullscreen ? '8.5' : '7.5'} strokeLinecap="round" strokeLinejoin="round" strokeOpacity="0.92" points={polylineStr} />
          {slopeSegments.map((seg, idx) => (
            <line key={idx} x1={seg.x1} y1={seg.y1} x2={seg.x2} y2={seg.y2} stroke={seg.color} strokeWidth={isFullscreen ? '5.2' : '4.5'} strokeLinecap="round" />
          ))}

          {!compact &&
            kmMarkers.map((mk) => (
              <g key={`km-${mk.km}`}>
                <rect x={mk.x - 13} y={mk.y - 8} width="26" height="16" rx="8" fill="#0F172A" stroke="#FFFFFF" strokeWidth="1.4" />
                <text x={mk.x} y={mk.y + 3} textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#FFFFFF">
                  {mk.km}k
                </text>
              </g>
            ))}

          {!compact && peakMarker && peakMarker.ele > 0 && (
            <g>
              <circle cx={peakMarker.x} cy={peakMarker.y} r="8.5" fill="#F97316" stroke="#FFFFFF" strokeWidth="1.8" />
              <text x={peakMarker.x} y={peakMarker.y + 3} textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#FFFFFF">
                ▲
              </text>
            </g>
          )}

          {startPt && <g><circle cx={startPt.x} cy={startPt.y} r="6.5" fill="#FFFFFF" /><circle cx={startPt.x} cy={startPt.y} r="4.5" fill="#10B981" /></g>}
          {endPt && <g><circle cx={endPt.x} cy={endPt.y} r="7.5" fill="#FFFFFF" /><circle cx={endPt.x} cy={endPt.y} r="5" fill="#EF4444" /></g>}
          {highlightPt && (
            <g>
              <circle cx={highlightPt.x} cy={highlightPt.y} r="11" fill="#3B82F6" fillOpacity="0.28" />
              <circle cx={highlightPt.x} cy={highlightPt.y} r="6.5" fill="#FFFFFF" />
              <circle cx={highlightPt.x} cy={highlightPt.y} r="4.5" fill="#2563EB" />
            </g>
          )}
        </svg>
      </div>

      {!compact && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          className="absolute top-2.5 left-2.5 z-20 flex items-center gap-1.5"
        >
          {isFullscreen ? (
            <button type="button" onClick={onCloseFullscreen} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/90 text-white text-xs font-extrabold shadow-md border border-slate-700 hover:bg-slate-800 transition">
              <Minimize2 className="w-3.5 h-3.5 text-orange-400" />
              닫기
            </button>
          ) : (
            <button type="button" onClick={onOpenFullscreen} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900/85 text-white text-[10px] font-extrabold shadow-sm border border-slate-700/80 hover:bg-slate-800 transition">
              <Maximize2 className="w-3 h-3 text-orange-400" />
              크게 보기
            </button>
          )}
        </div>
      )}

      <div
        onMouseDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        className="absolute top-2.5 right-2.5 z-20 flex rounded-lg overflow-hidden shadow-sm border border-slate-300/80 bg-white/95 backdrop-blur-xs"
      >
        <button type="button" onClick={() => setMapMode('base')} className={`px-2.5 py-1 text-[10px] font-extrabold transition ${mapMode === 'base' ? 'bg-orange-500 text-white' : 'text-slate-700 hover:bg-slate-100'}`}>일반</button>
        <button type="button" onClick={() => setMapMode('satellite')} className={`px-2.5 py-1 text-[10px] font-extrabold transition ${mapMode === 'satellite' ? 'bg-orange-500 text-white' : 'text-slate-700 hover:bg-slate-100'}`}>위성</button>
      </div>

      {!compact && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 z-20 flex flex-col rounded-xl overflow-hidden shadow-md border border-slate-300/80 bg-white/95 backdrop-blur-xs divide-y divide-slate-200"
        >
          <button type="button" onClick={() => { onManualZoom?.(); setZoom((z) => Math.min(18, z + 1)); }} aria-label="지도 확대" className="p-2 text-slate-700 hover:bg-slate-100 active:bg-slate-200 transition">
            <ZoomIn className="w-4 h-4" />
          </button>
          <button type="button" onClick={() => { onManualZoom?.(); setZoom((z) => Math.max(10, z - 1)); }} aria-label="지도 축소" className="p-2 text-slate-700 hover:bg-slate-100 active:bg-slate-200 transition">
            <ZoomOut className="w-4 h-4" />
          </button>
          <button type="button" onClick={onResetView} aria-label="경로 중심으로 이동" className="p-2 text-orange-600 hover:bg-orange-50 active:bg-orange-100 transition">
            <LocateFixed className="w-4 h-4" />
          </button>
        </div>
      )}

      {!compact && (
        <div className="absolute bottom-2.5 left-2.5 right-2.5 z-20 flex items-center justify-between text-[10px] font-bold px-2.5 py-1.5 rounded-lg bg-slate-900/85 backdrop-blur-xs text-slate-100 shadow-xs border border-slate-700/70 pointer-events-none">
          <span className="flex items-center gap-1.5 flex-wrap">
            <span className="w-2 h-2 rounded-full bg-rose-500 inline-block" /> 오르막
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block ml-1" /> 평지
            <span className="w-2 h-2 rounded-full bg-blue-500 inline-block ml-1" /> 내리막
          </span>
          <span className="text-slate-300 shrink-0">배율 {zoom}x</span>
        </div>
      )}
    </div>
  );
}

function GpsRouteMapCanvas({ track, height = 165, compact = false, darkMode = false, highlightIndex = null }) {
  const [mapMode, setMapMode] = useState('base');
  const [isFullscreen, setIsFullscreen] = useState(false);

  const points = useMemo(
    () =>
      track && track.length > 1
        ? track
        : [
            { lat: 37.5528, lng: 126.9812, ele: 95 },
            { lat: 37.5542, lng: 126.9845, ele: 145 },
            { lat: 37.5521, lng: 126.9888, ele: 215 },
            { lat: 37.5495, lng: 126.9918, ele: 180 },
            { lat: 37.5504, lng: 126.9862, ele: 120 },
          ],
    [track]
  );

  const fitZoom = useMemo(() => {
    const lats = points.map((p) => p.lat);
    const lngs = points.map((p) => p.lng);
    const span = Math.max(Math.max(...lats) - Math.min(...lats), Math.max(...lngs) - Math.min(...lngs), 0.0025);
    if (span > 0.16) return 10;
    if (span > 0.08) return 11;
    if (span > 0.04) return 12;
    if (span > 0.02) return 13;
    if (span > 0.009) return 14;
    if (span > 0.004) return 15;
    return 16;
  }, [points]);

  const [zoom, setZoom] = useState(fitZoom);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [userOverrodeZoom, setUserOverrodeZoom] = useState(false);

  useEffect(() => {
    if (!track || track.length <= 1) {
      setUserOverrodeZoom(false);
    }
  }, [track]);

  useEffect(() => {
    if (!userOverrodeZoom) {
      setZoom(fitZoom);
      setPanOffset({ x: 0, y: 0 });
    }
  }, [fitZoom, userOverrodeZoom]);

  const handleResetView = () => {
    setUserOverrodeZoom(false);
    setZoom(fitZoom);
    setPanOffset({ x: 0, y: 0 });
  };

  return (
    <>
      <InteractiveMapViewport
        points={points}
        mapMode={mapMode}
        setMapMode={setMapMode}
        zoom={zoom}
        setZoom={setZoom}
        onManualZoom={() => setUserOverrodeZoom(true)}
        panOffset={panOffset}
        setPanOffset={setPanOffset}
        onResetView={handleResetView}
        onOpenFullscreen={() => setIsFullscreen(true)}
        height={height}
        compact={compact}
        darkMode={darkMode}
        highlightIndex={highlightIndex}
      />

      {isFullscreen && (
        <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col">
          <InteractiveMapViewport
            points={points}
            mapMode={mapMode}
            setMapMode={setMapMode}
            zoom={zoom}
            setZoom={setZoom}
            onManualZoom={() => setUserOverrodeZoom(true)}
            panOffset={panOffset}
            setPanOffset={setPanOffset}
            onResetView={handleResetView}
            onCloseFullscreen={() => setIsFullscreen(false)}
            isFullscreen
            darkMode={darkMode}
            highlightIndex={highlightIndex}
          />
        </div>
      )}
    </>
  );
}

function buildHikingSeries(track, elevationGain = 150, duration = 60, distance = 5.0) {
  const totalMins = Math.max(1, Number(duration) || 60);
  const totalDist = Math.max(0.1, Number(distance) || 5.0);

  let rawPts = [];
  if (track && track.length >= 2 && track.some((p) => typeof p.ele === 'number')) {
    rawPts = track.map((p) => ({
      lat: p.lat,
      lng: p.lng,
      ele: Math.round(Number(p.ele) || 80),
      ts: p.ts || null,
    }));
  } else {
    const base = 60;
    const peak = base + Math.max(Number(elevationGain) || 120, 40);
    const ratios = [0, 0.28, 0.62, 0.92, 1.0, 0.72, 0.42, 0.12];
    rawPts = ratios.map((r, i) => ({
      lat: 37.55 + i * 0.0012,
      lng: 126.98 + i * 0.0015,
      ele: Math.round(base + (peak - base) * r),
      ts: null,
    }));
  }

  const hasValidTs =
    rawPts.length >= 2 &&
    rawPts.every((p) => typeof p.ts === 'number') &&
    rawPts[rawPts.length - 1].ts > rawPts[0].ts;

  const rawDists = [0];
  for (let i = 1; i < rawPts.length; i++) {
    const d = haversineKm(rawPts[i - 1], rawPts[i]);
    rawDists.push(rawDists[i - 1] + d);
  }
  const geoTotal = rawDists[rawDists.length - 1];

  const series = rawPts.map((pt, i) => {
    const cumDist =
      geoTotal > 0.02
        ? Number(((rawDists[i] / geoTotal) * totalDist).toFixed(3))
        : Number(((i / Math.max(1, rawPts.length - 1)) * totalDist).toFixed(3));

    let elapsedMin = 0;
    if (hasValidTs) {
      elapsedMin = (pt.ts - rawPts[0].ts) / 60000;
    } else if (i > 0) {
      const prev = rawPts[i - 1];
      const segDist = Math.max(0.02, cumDist - (i === 1 ? 0 : (geoTotal > 0.02 ? (rawDists[i - 1] / geoTotal) * totalDist : ((i - 1) / Math.max(1, rawPts.length - 1)) * totalDist)));
      const dEle = pt.ele - prev.ele;
      const slopeWeight = dEle > 0 ? 1 + Math.min(1.6, (dEle / (segDist * 1000)) * 6) : 0.85;
      pt._weight = segDist * slopeWeight;
    }
    return { ...pt, idx: i, cumDist, elapsedMin };
  });

  if (!hasValidTs) {
    const sumW = series.reduce((acc, s, idx) => acc + (idx === 0 ? 0 : s._weight || 1), 0) || 1;
    let accMin = 0;
    for (let i = 1; i < series.length; i++) {
      accMin += ((series[i]._weight || 1) / sumW) * totalMins;
      series[i].elapsedMin = accMin;
    }
  }

  return series.map((pt, i) => {
    if (i === 0) {
      const next = series[1] || pt;
      const dtH = Math.max(1 / 60, (next.elapsedMin - pt.elapsedMin) / 60);
      const dd = Math.max(0, next.cumDist - pt.cumDist);
      const speedKmh = Number(Math.min(15, dd / dtH).toFixed(1));
      const slopePct = dd > 0.005 ? Math.round(((next.ele - pt.ele) / (dd * 1000)) * 100) : 0;
      return { ...pt, speedKmh, slopePct };
    }
    const prev = series[i - 1];
    const dtH = Math.max(1 / 60, (pt.elapsedMin - prev.elapsedMin) / 60);
    const dd = Math.max(0, pt.cumDist - prev.cumDist);
    const speedKmh = Number(Math.min(15, dd / dtH).toFixed(1));
    const slopePct = dd > 0.005 ? Math.round(((pt.ele - prev.ele) / (dd * 1000)) * 100) : 0;
    return { ...pt, speedKmh, slopePct };
  });
}

function HikingElevationDetailModal({ workout, track, elevationGain, duration, distance, courseName, onClose, darkMode = false }) {
  const [timeIntervalMin, setTimeIntervalMin] = useState(10);
  const [scrubIdx, setScrubIdx] = useState(null);
  const svgRef = useRef(null);

  const effTrack = workout?.gpsTrack ?? track;
  const effEle = workout?.elevationGain ?? elevationGain ?? 150;
  const effDur = Math.max(1, Number(workout?.duration ?? duration) || 60);
  const effDist = Math.max(0.1, Number(workout?.distance ?? distance) || 5.0);
  const titleName = workout?.course || courseName || '하이킹 상세 고도 분석';

  const series = useMemo(
    () => buildHikingSeries(effTrack, effEle, effDur, effDist),
    [effTrack, effEle, effDur, effDist]
  );

  const summary = useMemo(() => {
    let ascent = 0;
    let descent = 0;
    let maxSlope = 0;
    let movingMin = 0;

    for (let i = 1; i < series.length; i++) {
      const dEle = series[i].ele - series[i - 1].ele;
      if (dEle > 0) ascent += dEle;
      else descent += Math.abs(dEle);
      if (series[i].slopePct > maxSlope) maxSlope = series[i].slopePct;

      const dt = Math.max(0, series[i].elapsedMin - series[i - 1].elapsedMin);
      if (series[i].speedKmh >= 0.8) movingMin += dt;
    }

    const totalMin = Math.max(1, series[series.length - 1]?.elapsedMin || effDur);
    const cleanMovingMin = Math.max(1, Math.min(totalMin, Math.round(movingMin || totalMin * 0.85)));
    const restMin = Math.max(0, Math.round(totalMin) - cleanMovingMin);
    const avgSpeed = Number((effDist / (totalMin / 60)).toFixed(1));
    const movingSpeed = Number((effDist / (cleanMovingMin / 60)).toFixed(1));
    const paceMinPerKm = effDist > 0 ? totalMin / effDist : 0;
    const paceM = Math.floor(paceMinPerKm);
    const paceS = Math.round((paceMinPerKm - paceM) * 60);
    const estCalories = Math.round(effDist * 62 + ascent * 0.45 + cleanMovingMin * 3.2);

    return {
      minEle: Math.min(...series.map((s) => s.ele)),
      maxEle: Math.max(...series.map((s) => s.ele)),
      ascent: Math.round(ascent),
      descent: Math.round(descent),
      maxSlope: Math.min(65, maxSlope),
      totalMin: Math.round(totalMin),
      movingMin: cleanMovingMin,
      restMin,
      avgSpeed,
      movingSpeed,
      paceLabel: `${paceM}'${String(paceS).padStart(2, '0')}"/km`,
      estCalories,
    };
  }, [series, effDur, effDist]);

  const timeBucketStats = useMemo(() => {
    const totalMin = summary.totalMin;
    const bucketCount = Math.max(1, Math.ceil(totalMin / timeIntervalMin));
    const buckets = [];

    const interpAtTime = (tMin) => {
      if (tMin <= 0) return series[0];
      const last = series[series.length - 1];
      if (tMin >= last.elapsedMin) return last;
      for (let i = 1; i < series.length; i++) {
        if (series[i].elapsedMin >= tMin) {
          const p0 = series[i - 1];
          const p1 = series[i];
          const span = p1.elapsedMin - p0.elapsedMin || 1;
          const r = (tMin - p0.elapsedMin) / span;
          return {
            cumDist: p0.cumDist + (p1.cumDist - p0.cumDist) * r,
            ele: Math.round(p0.ele + (p1.ele - p0.ele) * r),
          };
        }
      }
      return last;
    };

    for (let b = 0; b < bucketCount; b++) {
      const startM = b * timeIntervalMin;
      const endM = Math.min(totalMin, (b + 1) * timeIntervalMin);
      const durM = Math.max(1, endM - startM);
      const s0 = interpAtTime(startM);
      const s1 = interpAtTime(endM);
      const segDist = Math.max(0, Number((s1.cumDist - s0.cumDist).toFixed(2)));
      const segSpeed = Number((segDist / (durM / 60)).toFixed(1));
      const dEle = s1.ele - s0.ele;
      buckets.push({ label: `${startM}~${endM}분`, durM, segDist, segSpeed, dEle });
    }
    return buckets;
  }, [series, summary.totalMin, timeIntervalMin]);

  const kmSplits = useMemo(() => {
    const totalKm = Math.floor(effDist);
    if (totalKm < 1) return [];
    const splits = [];
    const interpAtDist = (targetKm) => {
      if (targetKm <= 0) return series[0];
      const last = series[series.length - 1];
      if (targetKm >= last.cumDist) return last;
      for (let i = 1; i < series.length; i++) {
        if (series[i].cumDist >= targetKm) {
          const p0 = series[i - 1];
          const p1 = series[i];
          const span = p1.cumDist - p0.cumDist || 0.001;
          const r = (targetKm - p0.cumDist) / span;
          return {
            elapsedMin: p0.elapsedMin + (p1.elapsedMin - p0.elapsedMin) * r,
            ele: Math.round(p0.ele + (p1.ele - p0.ele) * r),
          };
        }
      }
      return last;
    };

    for (let k = 1; k <= totalKm; k++) {
      const pStart = interpAtDist(k - 1);
      const pEnd = interpAtDist(k);
      const splitMin = Math.max(1, Math.round(pEnd.elapsedMin - pStart.elapsedMin));
      const splitSpeed = Number((1 / (splitMin / 60)).toFixed(1));
      const dEle = pEnd.ele - pStart.ele;
      splits.push({ km: k, splitMin, splitSpeed, dEle });
    }
    return splits;
  }, [series, effDist]);

  const W = 340;
  const H = 148;
  const padL = 32;
  const padR = 14;
  const padT = 20;
  const padB = 26;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const maxTime = Math.max(1, series[series.length - 1]?.elapsedMin || effDur);
  const eleRange = summary.maxEle - summary.minEle || 1;

  const chartPts = series.map((s) => ({
    ...s,
    x: padL + (s.elapsedMin / maxTime) * plotW,
    y: padT + plotH - ((s.ele - summary.minEle) / eleRange) * plotH,
  }));

  const linePath = chartPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${chartPts[0].x.toFixed(1)},${padT + plotH} ${linePath} ${chartPts[chartPts.length - 1].x.toFixed(1)},${padT + plotH}`;

  const xTicks = [];
  for (let t = 0; t <= maxTime; t += timeIntervalMin) {
    xTicks.push({
      min: t,
      x: padL + (t / maxTime) * plotW,
      label: timeIntervalMin === 60 ? `${t / 60}시간` : `${t}분`,
    });
  }

  const activePoint =
    typeof scrubIdx === 'number' && chartPts[scrubIdx]
      ? chartPts[scrubIdx]
      : chartPts.reduce((best, cur) => (cur.ele > best.ele ? cur : best), chartPts[0]);

  const handleScrub = (clientX) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const relX = ((clientX - rect.left) / rect.width) * W;
    let nearest = 0;
    let bestDiff = Infinity;
    chartPts.forEach((p, idx) => {
      const diff = Math.abs(p.x - relX);
      if (diff < bestDiff) {
        bestDiff = diff;
        nearest = idx;
      }
    });
    setScrubIdx(nearest);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className={`w-full max-w-xl rounded-t-3xl sm:rounded-3xl border shadow-2xl max-h-[92vh] flex flex-col overflow-hidden ${darkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'}`}>
        <div className={`px-5 py-3.5 border-b flex items-center justify-between shrink-0 ${darkMode ? 'border-slate-800' : 'border-slate-100'}`}>
          <div className="min-w-0">
            <span className="text-[10px] font-extrabold text-orange-500 uppercase tracking-wider">ELEVATION & PACE ANALYSIS</span>
            <h3 className="text-base font-extrabold truncate">{titleName}</h3>
          </div>
          <button type="button" onClick={onClose} className={`p-2 rounded-xl transition ${darkMode ? 'text-slate-400 hover:bg-slate-800' : 'text-slate-400 hover:bg-slate-100'}`}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {effTrack && effTrack.length > 1 && (
            <GpsRouteMapCanvas track={effTrack} height={125} compact darkMode={darkMode} highlightIndex={typeof scrubIdx === 'number' ? scrubIdx : activePoint?.idx} />
          )}

          <div className={`rounded-2xl border p-3.5 space-y-3 ${darkMode ? 'bg-slate-800/70 border-slate-700' : 'bg-orange-50/40 border-orange-200/80'}`}>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <div className="text-xs font-extrabold text-orange-500">시간 비례 고도 변화 그래프</div>
                <div className="text-[10px] text-slate-400 font-medium">그래프를 좌우로 문지르면 구간별 속도와 고도가 표시됩니다</div>
              </div>
              <div className={`inline-flex p-0.5 rounded-xl border ${darkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-orange-200'}`}>
                {[
                  { min: 10, label: '10분' },
                  { min: 30, label: '30분' },
                  { min: 60, label: '1시간' },
                ].map((opt) => (
                  <button
                    key={opt.min}
                    type="button"
                    onClick={() => setTimeIntervalMin(opt.min)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition ${
                      timeIntervalMin === opt.min
                        ? 'bg-orange-500 text-white'
                        : darkMode
                        ? 'text-slate-300 hover:bg-slate-800'
                        : 'text-slate-600 hover:bg-orange-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {activePoint && (
              <div className={`grid grid-cols-4 gap-1.5 rounded-xl p-2 text-center border ${darkMode ? 'bg-slate-900/90 border-slate-700' : 'bg-white border-orange-100'}`}>
                <div>
                  <div className="text-[10px] text-slate-400 font-bold">경과 시간</div>
                  <div className="text-xs font-extrabold">{Math.round(activePoint.elapsedMin)}분</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 font-bold">해발 고도</div>
                  <div className="text-xs font-extrabold text-orange-500">{activePoint.ele}m</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 font-bold">구간 속도</div>
                  <div className="text-xs font-extrabold text-blue-500">{activePoint.speedKmh}km/h</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 font-bold">누적 거리 / 경사</div>
                  <div className="text-xs font-extrabold">
                    {activePoint.cumDist.toFixed(1)}km · {activePoint.slopePct > 0 ? `+${activePoint.slopePct}%` : `${activePoint.slopePct}%`}
                  </div>
                </div>
              </div>
            )}

            <svg
              ref={svgRef}
              viewBox={`0 0 ${W} ${H}`}
              onMouseMove={(e) => e.buttons === 1 && handleScrub(e.clientX)}
              onMouseDown={(e) => handleScrub(e.clientX)}
              onTouchStart={(e) => e.touches[0] && handleScrub(e.touches[0].clientX)}
              onTouchMove={(e) => e.touches[0] && handleScrub(e.touches[0].clientX)}
              className="w-full h-40 overflow-visible cursor-crosshair touch-none select-none"
            >
              <defs>
                <linearGradient id="detailEleFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#F97316" stopOpacity="0.38" />
                  <stop offset="100%" stopColor="#F97316" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {[0, 0.5, 1].map((r, i) => {
                const y = padT + plotH - r * plotH;
                const eleLabel = Math.round(summary.minEle + r * eleRange);
                return (
                  <g key={i}>
                    <line x1={padL} y1={y} x2={W - padR} y2={y} stroke={darkMode ? '#334155' : '#FED7AA'} strokeDasharray="3 3" strokeWidth="1" />
                    <text x={padL - 4} y={y + 3} textAnchor="end" fontSize="9" fontWeight="700" fill="#94A3B8">
                      {eleLabel}m
                    </text>
                  </g>
                );
              })}

              {xTicks.map((tk, idx) => (
                <g key={idx}>
                  <line x1={tk.x} y1={padT} x2={tk.x} y2={padT + plotH} stroke={darkMode ? '#334155' : '#FFEDD5'} strokeWidth="1" />
                  <text x={tk.x} y={H - 6} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#94A3B8">
                    {tk.label}
                  </text>
                </g>
              ))}

              <polygon points={areaPath} fill="url(#detailEleFill)" />
              <polyline fill="none" stroke="#F97316" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" points={linePath} />

              {activePoint && (
                <g>
                  <line x1={activePoint.x} y1={padT} x2={activePoint.x} y2={padT + plotH} stroke="#3B82F6" strokeWidth="1.5" strokeDasharray="3 2" />
                  <circle cx={activePoint.x} cy={activePoint.y} r="5.5" fill="#2563EB" stroke="#FFFFFF" strokeWidth="2" />
                </g>
              )}
            </svg>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className={`rounded-2xl border p-3 ${darkMode ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200/80'}`}>
              <div className="text-[10px] font-bold text-slate-400">전체 평균 속도</div>
              <div className="text-sm font-extrabold text-blue-500 mt-0.5">{summary.avgSpeed} km/h</div>
              <div className="text-[10px] text-slate-400 mt-0.5">페이스 {summary.paceLabel}</div>
            </div>
            <div className={`rounded-2xl border p-3 ${darkMode ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200/80'}`}>
              <div className="text-[10px] font-bold text-slate-400">누적 상승 / 하강</div>
              <div className="text-sm font-extrabold text-orange-500 mt-0.5">↑{summary.ascent}m · ↓{summary.descent}m</div>
              <div className="text-[10px] text-slate-400 mt-0.5">최대 경사 {summary.maxSlope}%</div>
            </div>
            <div className={`rounded-2xl border p-3 ${darkMode ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200/80'}`}>
              <div className="text-[10px] font-bold text-slate-400">이동 / 휴식 · 칼로리</div>
              <div className="text-sm font-extrabold text-emerald-500 mt-0.5">{summary.movingMin}분 / {summary.restMin}분</div>
              <div className="text-[10px] text-slate-400 mt-0.5">약 {summary.estCalories.toLocaleString()} kcal</div>
            </div>
          </div>

          <div className={`rounded-2xl border p-3.5 space-y-2.5 ${darkMode ? 'bg-slate-800/40 border-slate-800' : 'bg-white border-slate-200/80'}`}>
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-extrabold">{timeIntervalMin === 60 ? '1시간' : `${timeIntervalMin}분`} 단위 구간 속도 분석</h4>
              <span className="text-[10px] font-bold text-slate-400">이동 속도 {summary.movingSpeed} km/h</span>
            </div>
            <div className="space-y-1.5">
              {timeBucketStats.map((b, i) => (
                <div key={i} className={`flex items-center justify-between text-xs px-3 py-2 rounded-xl ${darkMode ? 'bg-slate-800/80' : 'bg-slate-50'}`}>
                  <span className="font-bold text-slate-400 w-20">{b.label}</span>
                  <span className="font-extrabold">{b.segDist} km</span>
                  <span className={`font-bold ${b.dEle >= 0 ? 'text-orange-500' : 'text-emerald-500'}`}>
                    {b.dEle >= 0 ? `+${b.dEle}m` : `${b.dEle}m`}
                  </span>
                  <span className="font-extrabold text-blue-500">{b.segSpeed} km/h</span>
                </div>
              ))}
            </div>
          </div>

          {kmSplits.length > 0 && (
            <div className={`rounded-2xl border p-3.5 space-y-2.5 ${darkMode ? 'bg-slate-800/40 border-slate-800' : 'bg-white border-slate-200/80'}`}>
              <h4 className="text-xs font-extrabold">1km 단위 구간 기록표 (스플릿)</h4>
              <div className="space-y-1.5">
                {kmSplits.map((sp) => (
                  <div key={sp.km} className={`flex items-center justify-between text-xs px-3 py-2 rounded-xl ${darkMode ? 'bg-slate-800/80' : 'bg-slate-50'}`}>
                    <span className="font-extrabold text-orange-500 w-14">{sp.km} km</span>
                    <span className="font-bold">{sp.splitMin}분 소요</span>
                    <span className={`font-bold ${sp.dEle >= 0 ? 'text-orange-500' : 'text-emerald-500'}`}>
                      {sp.dEle >= 0 ? `↑${sp.dEle}m` : `↓${Math.abs(sp.dEle)}m`}
                    </span>
                    <span className="font-extrabold text-blue-500">{sp.splitSpeed} km/h</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function HikingElevationChart({ track, elevationGain = 150, darkCard = false, onOpenDetail }) {
  const elevations = useMemo(() => {
    if (track && track.length >= 2 && track.some((p) => typeof p.ele === 'number')) {
      return track.map((p, i) => ({ idx: i, ele: Math.round(p.ele ?? 100) }));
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

  const pts = elevations.map((d, i) => ({
    x: elevations.length === 1 ? W / 2 : padX + (i / (elevations.length - 1)) * (W - padX * 2),
    y: H - padY - ((d.ele - minVal) / range) * (H - padY * 2),
    ele: d.ele,
  }));

  const linePath = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${pts[0].x.toFixed(1)},${H - padY} ${linePath} ${pts[pts.length - 1].x.toFixed(1)},${H - padY}`;
  const peakPt = pts.reduce((best, cur) => (cur.ele > best.ele ? cur : best), pts[0]);

  return (
    <div
      onClick={onOpenDetail}
      className={`w-full rounded-xl p-2.5 border transition ${onOpenDetail ? 'cursor-pointer hover:border-orange-400 active:scale-[0.99]' : ''} ${
        darkCard ? 'bg-slate-800/80 border-slate-700' : 'bg-orange-50/50 border-orange-100'
      }`}
    >
      <div className="flex items-center justify-between text-[11px] font-bold mb-1">
        <span className={`inline-flex items-center gap-1 ${darkCard ? 'text-orange-300' : 'text-orange-700'}`}>
          고도 변화 추이
          {onOpenDetail && (
            <span className={`text-[10px] px-1.5 py-0.2 rounded font-extrabold ${darkCard ? 'bg-orange-500/20 text-orange-300' : 'bg-orange-100 text-orange-700'}`}>
              상세분석 ↗
            </span>
          )}
        </span>
        <span className={darkCard ? 'text-slate-400' : 'text-slate-500'}>최저 {minVal}m · 최고 {maxVal}m</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-20 overflow-visible">
        <defs>
          <linearGradient id="eleFillGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F97316" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#F97316" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <line x1={padX} y1={H - padY} x2={W - padX} y2={H - padY} stroke={darkCard ? '#334155' : '#FED7AA'} strokeWidth="1" />
        <polygon points={areaPath} fill="url(#eleFillGrad)" />
        <polyline fill="none" stroke="#F97316" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" points={linePath} />
        {pts.map((p, idx) => (
          <circle key={idx} cx={p.x} cy={p.y} r={p === peakPt ? '3.8' : '2.2'} fill={p === peakPt ? '#EA580C' : '#FB923C'} stroke={darkCard ? '#1E293B' : '#FFFFFF'} strokeWidth="1.2" />
        ))}
        <text x={peakPt.x} y={peakPt.y - 6} textAnchor="middle" fontSize="9.5" fontWeight="800" fill={darkCard ? '#FDBA74' : '#C2410C'}>최고 {peakPt.ele}m</text>
      </svg>
    </div>
  );
}

function LineTrendChart({ data, color = '#2563EB', unit = '', invertY = false, darkMode = false, onPointClick }) {
  if (!data || data.length === 0) {
    return (
      <div className={`py-10 text-center text-xs rounded-xl border border-dashed ${darkMode ? 'text-slate-400 bg-slate-800/40 border-slate-700' : 'text-slate-400 bg-slate-50 border-slate-200'}`}>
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
    const x = data.length === 1 ? width / 2 : padX + (idx / (data.length - 1)) * (width - padX * 2);
    const ratio = (d.value - minVal) / (maxVal - minVal || 1);
    const y = invertY ? padTop + ratio * (height - padTop - padBottom) : height - padBottom - ratio * (height - padTop - padBottom);
    return { ...d, x, y };
  });

  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPoints = `${points[0].x},${height - padBottom} ${polylinePoints} ${points[points.length - 1].x},${height - padBottom}`;

  return (
    <div className="w-full overflow-hidden">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-44 overflow-visible">
        <defs>
          <linearGradient id={`grad-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.25" />
            <stop offset="100%" stopColor={color} stopOpacity="0.0" />
          </linearGradient>
        </defs>
        {[0, 0.5, 1].map((t, i) => {
          const gy = padTop + t * (height - padTop - padBottom);
          return <line key={i} x1={padX} y1={gy} x2={width - padX} y2={gy} stroke={darkMode ? '#334155' : '#E2E8F0'} strokeDasharray="3 3" strokeWidth="1" />;
        })}
        {points.length > 1 && <polygon points={areaPoints} fill={`url(#grad-${color.replace('#', '')})`} />}
        {points.length > 1 && <polyline fill="none" stroke={color} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" points={polylinePoints} />}
        {points.map((p, idx) => (
          <g key={idx} onClick={() => onPointClick && p.fullDate && onPointClick(p.fullDate)} className={onPointClick && p.fullDate ? 'cursor-pointer' : ''}>
            <circle cx={p.x} cy={p.y} r="14" fill="transparent" />
            <circle cx={p.x} cy={p.y} r="4.8" fill={darkMode ? '#0F172A' : '#FFFFFF'} stroke={color} strokeWidth="2.8" />
            <text x={p.x} y={p.y - 9} textAnchor="middle" fontSize="10.5" fontWeight="700" fill={darkMode ? '#F1F5F9' : '#1E293B'}>{p.value.toLocaleString()}{unit}</text>
            <text x={p.x} y={height - 8} textAnchor="middle" fontSize="10.5" fontWeight="600" fill={onPointClick && p.fullDate ? color : darkMode ? '#94A3B8' : '#64748B'} textDecoration={onPointClick && p.fullDate ? 'underline' : 'none'}>{p.label}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}

function WorkoutShareModal({ workout, userName, onClose, onShowToast, darkMode = false }) {
  if (!workout) return null;

  const buildShareText = () => {
    const header = `[FitLog 운동 기록] ${formatDateKorean(workout.date)} · ${userName}`;
    if (workout.sport === 'fitness') {
      const vol = calcFitnessTotalVolume(workout);
      const grouped = getFitnessGroupedExercisesByPart(workout);
      const partLines = grouped.map((g) => `  - ${g.part}: ${g.names.join(', ')}`);
      return [header, `🏋️ 헬스 (${workout.routineName || '자유 운동'})`, `• 총 운동시간: ${workout.duration || 0}분`, `• 총 볼륨(중량): ${vol.toLocaleString()}kg`, `• 운동 부위별 종목:`, ...partLines, workout.memo ? `• 메모: ${workout.memo}` : null].filter(Boolean).join('\n');
    }
    if (workout.sport === 'golf') {
      const compList = Array.isArray(workout.companions) ? workout.companions : [];
      const holeSum = summarizeHoleScores(workout.holeScores);
      const courseLabel =
        workout.outCourse || workout.inCourse
          ? ` (${[workout.outCourse && `전반 ${workout.outCourse}`, workout.inCourse && `후반 ${workout.inCourse}`].filter(Boolean).join(' · ')})`
          : '';
      const typeLabel =
        workout.golfType === 'field'
          ? `⛳ 필드 라운드: ${workout.venue}${courseLabel}`
          : workout.golfType === 'screen'
          ? `🖥️ 스크린 골프: ${workout.venue}${courseLabel}`
          : `🏌️ 골프 연습장: ${workout.venue}`;
      return [
        header,
        typeLabel,
        workout.golfType === 'field' || workout.golfType === 'screen'
          ? `• 최종 스코어: ${workout.score}타${holeSum ? ` (전반 ${holeSum.outSum} / 후반 ${holeSum.inSum})` : ''}`
          : `• 연습 시간: ${workout.duration || 0}분 / 볼 ${workout.ballsCount || 0}구`,
        workout.golfType === 'field' && workout.weather ? `• 날씨: ${workout.weather.condition} ${workout.weather.temp}°C (바람 ${workout.weather.wind}m/s)` : null,
        compList.length > 0 ? `• 동반자: ${compList.join(', ')}` : null,
        workout.memo ? `• 메모: ${workout.memo}` : null,
      ].filter(Boolean).join('\n');
    }
    if (workout.sport === 'hiking') {
      const peakEle = getHikingPeakElevation(workout);
      const compList = Array.isArray(workout.companions) ? workout.companions : [];
      return [header, `🥾 하이킹: ${workout.course}`, `• 거리: ${workout.distance || 0}km / 최고 고도: ${peakEle}m / 시간: ${workout.duration || 0}분`, compList.length > 0 ? `• 동반자: ${compList.join(', ')}` : null, workout.weather ? `• 날씨: ${workout.weather.condition} ${workout.weather.temp}°C (바람 ${workout.weather.wind}m/s)` : null, workout.memo ? `• 메모: ${workout.memo}` : null].filter(Boolean).join('\n');
    }
    return header;
  };

  const handleCopyShareText = () => {
    const textarea = document.createElement('textarea');
    textarea.value = buildShareText();
    document.body.appendChild(textarea);
    textarea.select();
    try { document.execCommand('copy'); onShowToast('공유용 운동 요약 텍스트가 복사되었습니다!'); } catch { onShowToast('복사에 실패했습니다.'); }
    document.body.removeChild(textarea);
  };

  const handleNativeShare = async () => {
    const text = buildShareText();
    if (navigator.share) { try { await navigator.share({ title: 'FitLog 운동 기록 공유', text }); } catch {} }
    else handleCopyShareText();
  };

  const groupedParts = workout.sport === 'fitness' ? getFitnessGroupedExercisesByPart(workout) : [];
  const golfHoleSummary = workout.sport === 'golf' ? summarizeHoleScores(workout.holeScores) : null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className={`w-full max-w-md rounded-3xl shadow-2xl border overflow-hidden max-h-[92vh] flex flex-col ${darkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'}`}>
        <div className={`px-5 py-4 border-b flex items-center justify-between shrink-0 ${darkMode ? 'border-slate-800' : 'border-slate-100'}`}>
          <div className="flex items-center gap-2">
            <Share2 className="w-4 h-4 text-blue-500" />
            <h3 className="text-base font-extrabold">운동 기록 공유 카드</h3>
          </div>
          <button type="button" onClick={onClose} className={`p-1.5 rounded-lg ${darkMode ? 'text-slate-400 hover:bg-slate-800' : 'text-slate-400 hover:bg-slate-100'}`}><X className="w-5 h-5" /></button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white p-5 shadow-lg border border-slate-700/80 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2"><FitLogLogo size={26} /><span className="text-xs font-extrabold text-slate-200">FitLog</span></div>
              <span className="text-[11px] font-semibold text-slate-400">{formatDateKorean(workout.date)} · {userName}</span>
            </div>

            {workout.sport === 'hiking' && (
              <>
                <div><span className="text-[11px] font-bold text-orange-400">HIKING & TREKKING</span><h4 className="text-xl font-extrabold mt-0.5">{workout.course}</h4></div>
                <GpsRouteMapCanvas track={workout.gpsTrack} height={145} compact darkMode />
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <div className="bg-white/10 rounded-xl p-2.5 text-center"><div className="text-[10px] text-slate-300">이동 거리</div><div className="text-base font-extrabold text-orange-400 mt-0.5">{workout.distance || 0}km</div></div>
                  <div className="bg-white/10 rounded-xl p-2.5 text-center"><div className="text-[10px] text-slate-300">최고 고도</div><div className="text-base font-extrabold text-amber-300 mt-0.5">{getHikingPeakElevation(workout)}m</div></div>
                  <div className="bg-white/10 rounded-xl p-2.5 text-center"><div className="text-[10px] text-slate-300">소요 시간</div><div className="text-base font-extrabold text-white mt-0.5">{workout.duration || 0}분</div></div>
                </div>
                <HikingElevationChart track={workout.gpsTrack} elevationGain={workout.elevationGain} darkCard />
              </>
            )}

            {workout.sport === 'fitness' && (
              <>
                <div><span className="text-[11px] font-bold text-blue-400">FITNESS WORKOUT</span><h4 className="text-xl font-extrabold mt-0.5">{workout.routineName || '헬스 트레이닝'}</h4></div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="bg-white/10 rounded-xl p-3"><div className="text-[11px] text-slate-300">총 운동시간</div><div className="text-lg font-extrabold mt-0.5">{workout.duration || 0}분</div></div>
                  <div className="bg-white/10 rounded-xl p-3"><div className="text-[11px] text-slate-300">총 중량(볼륨)</div><div className="text-lg font-extrabold text-blue-400 mt-0.5">{calcFitnessTotalVolume(workout).toLocaleString()}kg</div></div>
                </div>
                <div className="bg-white/5 rounded-xl p-3 space-y-1.5">
                  <div className="text-[11px] font-bold text-slate-400 mb-1">부위별 완료 운동</div>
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
                  <span className="text-[11px] font-bold text-emerald-400">{workout.golfType === 'field' ? 'FIELD ROUND' : workout.golfType === 'screen' ? 'SCREEN GOLF' : 'DRIVING RANGE'}</span>
                  <h4 className="text-xl font-extrabold mt-0.5">{workout.venue}</h4>
                  {(workout.outCourse || workout.inCourse) && (
                    <p className="text-xs font-bold text-emerald-300 mt-0.5">
                      코스: {[workout.outCourse && `전반 ${workout.outCourse}`, workout.inCourse && `후반 ${workout.inCourse}`].filter(Boolean).join(' · ')}
                    </p>
                  )}
                </div>
                {workout.golfType === 'field' || workout.golfType === 'screen' ? (
                  <div className="bg-white/10 rounded-xl p-3.5 flex items-center justify-between">
                    <div>
                      <div className="text-[11px] text-slate-300">최종 스코어</div>
                      <div className="text-2xl font-extrabold text-emerald-400 mt-0.5">{workout.score}타</div>
                    </div>
                    {golfHoleSummary && (
                      <div className="text-right text-xs text-slate-300 space-y-0.5">
                        <div>전반 <strong className="text-white">{golfHoleSummary.outSum}</strong> · 후반 <strong className="text-white">{golfHoleSummary.inSum}</strong></div>
                        <div className="text-[11px] text-emerald-300">버디 {golfHoleSummary.birdieOrBetter} · 파 {golfHoleSummary.parCount} · 보기 {golfHoleSummary.bogeyCount}</div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="bg-white/10 rounded-xl p-3"><div className="text-[11px] text-slate-300">연습 시간</div><div className="text-xl font-extrabold mt-0.5">{workout.duration || 0}분</div></div>
                    <div className="bg-white/10 rounded-xl p-3"><div className="text-[11px] text-slate-300">연습 볼 수</div><div className="text-xl font-extrabold text-emerald-400 mt-0.5">{workout.ballsCount || 0}구</div></div>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button type="button" onClick={handleCopyShareText} className={`py-3 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${darkMode ? 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200' : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800'}`}><Copy className="w-4 h-4" />요약 텍스트 복사</button>
            <button type="button" onClick={handleNativeShare} className="py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm transition"><Share2 className="w-4 h-4" />공유하기</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 5. 메인 애플리케이션
// ============================================================================
export default function App() {
  const [darkMode, setDarkMode] = useState(false);

  const [firebaseUser, setFirebaseUser] = useState(null);
  const [isCloudSyncing, setIsCloudSyncing] = useState(true);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [accountConfirmAction, setAccountConfirmAction] = useState(null);
  const [resetConfirmStep, setResetConfirmStep] = useState(1);
  const [deleteAccountStep, setDeleteAccountStep] = useState(1);
  const [accountActionLoading, setAccountActionLoading] = useState(false);

  const [workouts, setWorkouts] = useState([]);
  const [routines, setRoutines] = useState(INITIAL_ROUTINES);
  const seededUidRef = useRef(null);

  useEffect(() => {
    let meta = document.querySelector('meta[name="viewport"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'viewport');
      document.head.appendChild(meta);
    }
    meta.setAttribute(
      'content',
      'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover'
    );

    const preventGesture = (e) => {
      e.preventDefault();
    };
    document.addEventListener('gesturestart', preventGesture, { passive: false });
    document.addEventListener('gesturechange', preventGesture, { passive: false });
    return () => {
      document.removeEventListener('gesturestart', preventGesture);
      document.removeEventListener('gesturechange', preventGesture);
    };
  }, []);

  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) await signInWithCustomToken(auth, __initial_auth_token);
        else if (!auth.currentUser) await signInAnonymously(auth);
      } catch {}
    };
    initAuth();
    return onAuthStateChanged(auth, (user) => setFirebaseUser(user));
  }, []);

  useEffect(() => {
    if (!firebaseUser) { setIsCloudSyncing(false); return; }
    const uid = firebaseUser.uid;
    setIsCloudSyncing(true);
    const workoutsCol = collection(db, 'artifacts', appId, 'users', uid, 'workouts');
    const routinesCol = collection(db, 'artifacts', appId, 'users', uid, 'routines');

    const unsubWorkouts = onSnapshot(workoutsCol, (snapshot) => {
      if (snapshot.empty) {
        setWorkouts([]);
      } else {
        setWorkouts(snapshot.docs.map((d) => ({ ...d.data(), id: d.id })));
      }
      setIsCloudSyncing(false);
    }, () => setIsCloudSyncing(false));

    const unsubRoutines = onSnapshot(routinesCol, async (snapshot) => {
      if (snapshot.empty) {
        if (seededUidRef.current !== `${uid}-rt`) {
          seededUidRef.current = `${uid}-rt`;
          try {
            const batch = writeBatch(db);
            INITIAL_ROUTINES.forEach((r) => batch.set(doc(routinesCol, r.id), r));
            await batch.commit();
          } catch { setRoutines(INITIAL_ROUTINES); }
        }
      } else {
        const list = snapshot.docs.map((d) => ({ ...d.data(), id: d.id }));
        const order = { 'rt-full': 1, 'rt-upper': 2, 'rt-lower': 3 };
        list.sort((a, b) => (order[a.id] || 99) - (order[b.id] || 99));
        setRoutines(list);
      }
    }, () => {});

    return () => { unsubWorkouts(); unsubRoutines(); };
  }, [firebaseUser]);

  const currentAccountName = useMemo(() => {
    if (!firebaseUser) return '게스트';
    if (firebaseUser.displayName) return firebaseUser.displayName;
    if (firebaseUser.email) return firebaseUser.email.split('@')[0];
    return '게스트';
  }, [firebaseUser]);

  const [quoteIdx, setQuoteIdx] = useState(() => Math.floor(Math.random() * ATHLETE_QUOTES.length));
  const [isQuoteExpanded, setIsQuoteExpanded] = useState(false);

  const handleNextQuote = () => {
    setQuoteIdx((prev) => {
      if (ATHLETE_QUOTES.length <= 1) return 0;
      let next = Math.floor(Math.random() * ATHLETE_QUOTES.length);
      if (next === prev) next = (prev + 1) % ATHLETE_QUOTES.length;
      return next;
    });
  };

  const [activeTab, setActiveTab] = useState('calendar');
  const [selectedDate, setSelectedDate] = useState(TODAY_STR);
  const [currentMonth, setCurrentMonth] = useState(() => {
    const [y, m] = TODAY_STR.split('-').map(Number);
    return { year: y, month: m };
  });
  const [expandedWorkoutIds, setExpandedWorkoutIds] = useState({});
  const [toastMsg, setToastMsg] = useState('');
  const [shareTargetWorkout, setShareTargetWorkout] = useState(null);
  const [elevationDetailTarget, setElevationDetailTarget] = useState(null);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 2800);
  };

  const [editingWorkoutId, setEditingWorkoutId] = useState(null);
  const [logSport, setLogSport] = useState('fitness');
  const [activeRoutineId, setActiveRoutineId] = useState(() => INITIAL_ROUTINES[0]?.id || 'rt-full');
  const [routineName, setRoutineName] = useState(() => INITIAL_ROUTINES[0]?.name || '전신 루틴');
  const [fitnessExercises, setFitnessExercises] = useState(() => {
    const defaultRt = INITIAL_ROUTINES[0];
    return defaultRt.exerciseIds.map((exId) => {
      const meta = EXERCISE_LIBRARY.find((e) => e.id === exId) || EXERCISE_LIBRARY[0];
      return {
        ...meta,
        sets: meta.type === 'weight'
          ? [
              { id: `s-${exId}-1`, weight: 40, reps: 12, completed: false },
              { id: `s-${exId}-2`, weight: 45, reps: 10, completed: false },
              { id: `s-${exId}-3`, weight: 45, reps: 10, completed: false },
            ]
          : [{ id: `s-${exId}-1`, minutes: 20, completed: false }],
      };
    });
  });
  const [fitnessMemo, setFitnessMemo] = useState('');
  const [isAddExerciseOpen, setIsAddExerciseOpen] = useState(false);
  const [exercisePartFilter, setExercisePartFilter] = useState('전체');
  const [exerciseSearch, setExerciseSearch] = useState('');
  const [showMoreExercises, setShowMoreExercises] = useState(false);
  const [customExName, setCustomExName] = useState('');
  const [customExPart, setCustomExPart] = useState('가슴');
  const [customExType, setCustomExType] = useState('weight');
  const [isSaveRoutineModalOpen, setIsSaveRoutineModalOpen] = useState(false);
  const [newRoutineTitle, setNewRoutineTitle] = useState('');
  const [isRenameRoutineModalOpen, setIsRenameRoutineModalOpen] = useState(false);
  const [renameTargetRoutineId, setRenameTargetRoutineId] = useState(null);
  const [renameRoutineTitle, setRenameRoutineTitle] = useState('');
  const [openRoutineMenuId, setOpenRoutineMenuId] = useState(null);
  const [numpadTarget, setNumpadTarget] = useState(null);

  const [workoutStartTime, setWorkoutStartTime] = useState(null);
  const [workoutStartEpochMs, setWorkoutStartEpochMs] = useState(null);
  const [workoutElapsedBaseSec, setWorkoutElapsedBaseSec] = useState(0);
  const [workoutElapsedSec, setWorkoutElapsedSec] = useState(0);
  const [restTimerEnabled, setRestTimerEnabled] = useState(() => {
    try { const s = localStorage.getItem('fitlog_rest_timer_enabled'); return s !== null ? JSON.parse(s) : true; } catch { return true; }
  });
  const [restDurationSec, setRestDurationSec] = useState(() => {
    try { const p = Number(localStorage.getItem('fitlog_rest_duration_sec')); return [30, 60, 90, 120, 180].includes(p) ? p : 90; } catch { return 90; }
  });
  const [restEndEpochMs, setRestEndEpochMs] = useState(null);
  const [restRemainingSec, setRestRemainingSec] = useState(0);
  const [isRestRunning, setIsRestRunning] = useState(false);

  // 골프 상태
  const [golfType, setGolfType] = useState('field');
  const [golfVenue, setGolfVenue] = useState('');
  const [golfOutCourse, setGolfOutCourse] = useState('');
  const [golfInCourse, setGolfInCourse] = useState('');
  const [isCourseInputExpanded, setIsCourseInputExpanded] = useState(false);
  const [isVenueMenuOpen, setIsVenueMenuOpen] = useState(false);
  const [isGolfVenueFocused, setIsGolfVenueFocused] = useState(false);
  const [golfDuration, setGolfDuration] = useState('60');
  const [golfBallsCount, setGolfBallsCount] = useState('150');
  const [golfScore, setGolfScore] = useState('90');
  const [isHoleInputExpanded, setIsHoleInputExpanded] = useState(false);
  const [isScoreMenuOpen, setIsScoreMenuOpen] = useState(false);
  const [golfHoleScores, setGolfHoleScores] = useState(() => Array(18).fill(''));
  const [isSmartScoreScanning, setIsSmartScoreScanning] = useState(false);
  const smartScoreFileRef = useRef(null);
  const [golfCompanions, setGolfCompanions] = useState([]);
  const [companionInput, setCompanionInput] = useState('');
  const [golfMemo, setGolfMemo] = useState('');

  // 하이킹 상태 + GPS 주변 산·공원 자동 감지 추천
  const [hikingCourse, setHikingCourse] = useState('');
  const [isHikingCourseFocused, setIsHikingCourseFocused] = useState(false);
  const [nearbyHikingPlaces, setNearbyHikingPlaces] = useState([]);
  const [isDetectingNearbyHiking, setIsDetectingNearbyHiking] = useState(false);
  const [hikingDuration, setHikingDuration] = useState('80');
  const [hikingDistance, setHikingDistance] = useState('5.5');
  const [hikingElevation, setHikingElevation] = useState('220');
  const [hikingCompanions, setHikingCompanions] = useState([]);
  const [hikingCompanionInput, setHikingCompanionInput] = useState('');
  const [hikingMemo, setHikingMemo] = useState('');

  const [isGpsTracking, setIsGpsTracking] = useState(false);
  const [gpsTrack, setGpsTrack] = useState([]);
  const [gpsElapsedSec, setGpsElapsedSec] = useState(0);
  const [gpsStartEpochMs, setGpsStartEpochMs] = useState(null);
  const [gpsStartTime, setGpsStartTime] = useState(null);
  const [gpsStatusText, setGpsStatusText] = useState('');
  const geoWatchIdRef = useRef(null);
  const wakeLockRef = useRef(null);

  const [outdoorWeather, setOutdoorWeather] = useState({ condition: '맑음', temp: 12, wind: 2.1, icon: 'sun' });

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
  const [statsExerciseMetric, setStatsExerciseMetric] = useState('maxWeight'); // 'maxWeight' | 'volume'
  const [statsGolfType, setStatsGolfType] = useState('field');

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
      cells.push({ day: d, dateStr: `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}` });
    }
    return cells;
  }, [logPickerMonth]);

  useEffect(() => {
    if (!workoutStartEpochMs && !isRestRunning) return;
    const syncTimers = () => {
      const now = Date.now();
      if (workoutStartEpochMs) {
        setWorkoutElapsedSec(workoutElapsedBaseSec + Math.max(0, Math.floor((now - workoutStartEpochMs) / 1000)));
      }
      if (isRestRunning && restEndEpochMs) {
        const rem = Math.ceil((restEndEpochMs - now) / 1000);
        if (rem <= 0) {
          setIsRestRunning(false);
          setRestEndEpochMs(null);
          setRestRemainingSec(0);
        } else {
          setRestRemainingSec(rem);
        }
      }
    };
    syncTimers();
    const timer = setInterval(syncTimers, 1000);
    document.addEventListener('visibilitychange', syncTimers);
    window.addEventListener('focus', syncTimers);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', syncTimers);
      window.removeEventListener('focus', syncTimers);
    };
  }, [workoutStartEpochMs, workoutElapsedBaseSec, isRestRunning, restEndEpochMs]);

  useEffect(() => {
    if (!isGpsTracking) {
      if (geoWatchIdRef.current !== null && navigator.geolocation) { navigator.geolocation.clearWatch(geoWatchIdRef.current); geoWatchIdRef.current = null; }
      if (wakeLockRef.current) { wakeLockRef.current.release().catch(() => {}); wakeLockRef.current = null; }
      return;
    }

    const requestWakeLock = () => {
      if ('wakeLock' in navigator && document.visibilityState === 'visible') {
        navigator.wakeLock.request('screen').then((lock) => { wakeLockRef.current = lock; }).catch(() => {});
      }
    };
    requestWakeLock();

    const syncGpsElapsed = () => {
      if (gpsStartEpochMs) {
        const elapsed = Math.max(0, Math.floor((Date.now() - gpsStartEpochMs) / 1000));
        setGpsElapsedSec(elapsed);
        if (elapsed >= 60) {
          setHikingDuration(String(Math.max(1, Math.round(elapsed / 60))));
        }
      }
    };
    const handleVisibility = () => {
      syncGpsElapsed();
      requestWakeLock();
    };

    syncGpsElapsed();
    const secTimer = setInterval(syncGpsElapsed, 1000);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', syncGpsElapsed);

    if (navigator.geolocation) {
      setGpsStatusText('실제 GPS 위성 신호 수신 중...');
      geoWatchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          syncGpsElapsed();
          const newPt = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            ele: pos.coords.altitude ? Math.round(pos.coords.altitude) : 100,
            ts: Date.now(),
          };
          setGpsTrack((prev) => {
            if (prev.length === 0) return [newPt];
            const last = prev[prev.length - 1];
            if (haversineKm(last, newPt) < 0.003) return prev;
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
        () => setGpsStatusText('위치 권한을 허용해 주시면 경로가 자동 기록됩니다.'),
        { enableHighAccuracy: true, maximumAge: 2000, timeout: 10000 }
      );
    }
    return () => {
      clearInterval(secTimer);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', syncGpsElapsed);
      if (geoWatchIdRef.current !== null && navigator.geolocation) { navigator.geolocation.clearWatch(geoWatchIdRef.current); geoWatchIdRef.current = null; }
      if (wakeLockRef.current) { wakeLockRef.current.release().catch(() => {}); wakeLockRef.current = null; }
    };
  }, [isGpsTracking, gpsStartEpochMs]);

  useEffect(() => {
    let cancelled = false;
    const loc = logSport === 'golf' ? golfVenue : hikingCourse;
    const timer = setTimeout(async () => {
      const w = await fetchRealWeatherForLocation(loc);
      if (!cancelled) setOutdoorWeather(w);
    }, 450);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [logSport, golfVenue, hikingCourse, selectedDate]);

  const recentGolfVenues = useMemo(() => {
    const list = [];
    [...workouts].filter((w) => w.sport === 'golf' && w.golfType === golfType && w.venue).sort((a, b) => b.date.localeCompare(a.date)).forEach((w) => { if (!list.includes(w.venue)) list.push(w.venue); });
    return list;
  }, [workouts, golfType]);

  const recentHikingCourses = useMemo(() => {
    const list = [];
    [...workouts].filter((w) => w.sport === 'hiking' && w.course).sort((a, b) => b.date.localeCompare(a.date)).forEach((w) => { if (!list.includes(w.course)) list.push(w.course); });
    return list;
  }, [workouts]);

  const detectNearbyHikingLocations = (autoFillIfEmpty = false, silent = false) => {
    if (!navigator.geolocation) {
      if (!silent) showToast('이 기기에서는 GPS 위치 감지를 지원하지 않습니다.');
      return;
    }
    setIsDetectingNearbyHiking(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const places = await findNearbyMountainsAndParks(pos.coords.latitude, pos.coords.longitude);
        setNearbyHikingPlaces(places);
        setIsDetectingNearbyHiking(false);
        if (places.length > 0) {
          const top = places[0];
          if (autoFillIfEmpty) {
            setHikingCourse((prev) => {
              if (!prev.trim()) {
                if (top.avgDist) setHikingDistance(String(top.avgDist));
                if (top.avgElev) setHikingElevation(String(top.avgElev));
                return top.name;
              }
              return prev;
            });
          } else if (!silent) {
            setHikingCourse(top.name);
            if (top.avgDist) setHikingDistance(String(top.avgDist));
            if (top.avgElev) setHikingElevation(String(top.avgElev));
            showToast(`현재 위치에서 가장 가까운 '${top.name}' (${top.distKm}km)이 선택되었습니다.`);
          }
        }
      },
      () => {
        setIsDetectingNearbyHiking(false);
        if (!silent) showToast('위치 권한이 꺼져 있어 최근 방문 코스를 표시합니다.');
      },
      { enableHighAccuracy: true, timeout: 7000, maximumAge: 60000 }
    );
  };

  const golfVenueSuggestions = useMemo(() => {
    const query = golfVenue.trim().toLowerCase();
    if (!query) return [];
    const targetType = golfType === 'range' ? 'range' : 'field';
    return GOLF_VENUE_DIRECTORY.filter((item) => (golfType === 'screen' ? true : item.type === targetType) && (item.name.toLowerCase().includes(query) || item.region.toLowerCase().includes(query))).slice(0, 6);
  }, [golfVenue, golfType]);

  const hikingCourseSuggestions = useMemo(() => {
    const query = hikingCourse.trim().toLowerCase();
    if (!query) return [];
    return HIKING_COURSE_DIRECTORY.filter((item) => item.name.toLowerCase().includes(query) || item.region.toLowerCase().includes(query)).slice(0, 6);
  }, [hikingCourse]);

  const currentHikingGhost = useMemo(
    () => getHikingGhostComparison(hikingCourse, workouts, editingWorkoutId, selectedDate),
    [hikingCourse, workouts, editingWorkoutId, selectedDate]
  );

  const currentGolfGhost = useMemo(
    () => getGolfVenueGhostComparison(golfVenue, golfType, workouts, editingWorkoutId, selectedDate),
    [golfVenue, golfType, workouts, editingWorkoutId, selectedDate]
  );

  const currentHoleSummary = useMemo(() => summarizeHoleScores(golfHoleScores), [golfHoleScores]);

  const handleUpdateHoleScore = (holeIdx, val) => {
    const next = [...golfHoleScores];
    next[holeIdx] = val;
    setGolfHoleScores(next);
    const sum = summarizeHoleScores(next);
    if (sum && sum.total > 0) {
      setGolfScore(String(sum.total));
    }
  };

  const handleSmartScoreFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsSmartScoreScanning(true);
    try {
      const { base64Data, mimeType } = await optimizeImageFileForAi(file);
      const parsed = await analyzeSmartScoreImageWithGemini(base64Data, mimeType);

      if (parsed) {
        if (parsed.venue) setGolfVenue(parsed.venue);
        if (parsed.outCourse || parsed.inCourse) {
          setGolfOutCourse(parsed.outCourse || '');
          setGolfInCourse(parsed.inCourse || '');
          setIsCourseInputExpanded(true);
        }
        if (parsed.date && /^\d{4}-\d{2}-\d{2}$/.test(parsed.date)) setSelectedDate(parsed.date);

        if (Array.isArray(parsed.holeScores) && parsed.holeScores.length >= 9) {
          const normalized = Array(18)
            .fill('')
            .map((_, idx) => (Number(parsed.holeScores[idx]) > 0 ? String(Number(parsed.holeScores[idx])) : ''));
          setGolfHoleScores(normalized);
          if (normalized.some((v) => v !== '')) {
            setIsHoleInputExpanded(true);
          }
          const sum = summarizeHoleScores(normalized);
          if (sum && sum.total > 0) setGolfScore(String(sum.total));
          else if (Number(parsed.totalScore) > 0) setGolfScore(String(Number(parsed.totalScore)));
        } else if (Number(parsed.totalScore) > 0) {
          setGolfScore(String(Number(parsed.totalScore)));
        }
        showToast('스코어 카드를 인식해 골프장·코스·스코어를 채웠습니다!');
      } else {
        showToast('스코어카드를 읽지 못했습니다. 글자가 선명한 사진으로 다시 시도해 주세요.');
      }
    } catch {
      showToast('스코어카드 분석 중 오류가 발생했습니다.');
    } finally {
      setIsSmartScoreScanning(false);
      if (smartScoreFileRef.current) smartScoreFileRef.current.value = '';
    }
  };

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
        const recent = [...workouts].filter((w) => w.sport === 'golf' && w.golfType === golfType && w.venue).sort((a, b) => b.date.localeCompare(a.date))[0];
        if (recent) setGolfVenue(recent.venue);
      } else if (sport === 'hiking') {
        if (nearbyHikingPlaces.length > 0) {
          const top = nearbyHikingPlaces[0];
          setHikingCourse(top.name);
          if (top.avgDist) setHikingDistance(String(top.avgDist));
          if (top.avgElev) setHikingElevation(String(top.avgElev));
        } else {
          const recent = [...workouts].filter((w) => w.sport === 'hiking' && w.course).sort((a, b) => b.date.localeCompare(a.date))[0];
          if (recent && !hikingCourse.trim()) setHikingCourse(recent.course);
          detectNearbyHikingLocations(false, true);
        }
      }
    }
  };

  const handleChangeGolfType = (nextType) => {
    setGolfType(nextType);
    if (!editingWorkoutId) {
      const recent = [...workouts].filter((w) => w.sport === 'golf' && w.golfType === nextType && w.venue).sort((a, b) => b.date.localeCompare(a.date))[0];
      setGolfVenue(recent ? recent.venue : '');
    }
  };

  const handleToggleGpsTracking = () => {
    if (!isGpsTracking) {
      const now = Date.now();
      setGpsTrack([]); setGpsElapsedSec(0); setGpsStartEpochMs(now); setGpsStartTime(getCurrentHHMM()); setIsGpsTracking(true);
      detectNearbyHikingLocations(true, true);
      showToast('GPS 하이킹 경로 트래킹을 시작합니다.');
    } else {
      const finalSec = gpsStartEpochMs ? Math.max(0, Math.floor((Date.now() - gpsStartEpochMs) / 1000)) : gpsElapsedSec;
      setIsGpsTracking(false);
      setGpsStartEpochMs(null);
      const mins = Math.max(1, Math.round(finalSec / 60));
      setHikingDuration(String(mins)); setGpsStatusText('');
      showToast(`트래킹이 종료되어 소요 시간(${mins}분)과 거리가 반영되었습니다.`);
    }
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault(); setAuthError(''); setAuthLoading(true);
    try {
      const email = authEmail.trim(); const pw = authPassword.trim();
      if (authMode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, email, pw);
        const displayName = authName.trim() || email.split('@')[0];
        await updateProfile(cred.user, { displayName });
        showToast(`${displayName}님, 클라우드 계정이 생성되었습니다!`);
      } else {
        const cred = await signInWithEmailAndPassword(auth, email, pw);
        showToast(`${cred.user.displayName || email.split('@')[0]}님, 클라우드 데이터가 동기화되었습니다!`);
      }
      setAuthEmail(''); setAuthPassword(''); setAuthName(''); setShowAuthModal(false);
    } catch { setAuthError('이메일 또는 비밀번호를 확인해 주세요. (비밀번호 6자 이상)'); }
    finally { setAuthLoading(false); }
  };

  const handleSwitchToGuestDemo = async () => {
    setAuthError(''); setAuthLoading(true); setAccountConfirmAction(null);
    try { await signOut(auth); await signInAnonymously(auth); setShowAuthModal(false); showToast('로그아웃되었습니다.'); }
    catch { setShowAuthModal(false); }
    finally { setAuthLoading(false); }
  };

  const handleResetAllCloudData = async () => {
    if (!firebaseUser) return;
    setAccountActionLoading(true); setAuthError('');
    try {
      const uid = firebaseUser.uid;
      const workoutsCol = collection(db, 'artifacts', appId, 'users', uid, 'workouts');
      const routinesCol = collection(db, 'artifacts', appId, 'users', uid, 'routines');
      const [wSnap, rSnap] = await Promise.all([getDocs(workoutsCol), getDocs(routinesCol)]);
      const batch = writeBatch(db);
      wSnap.forEach((d) => batch.delete(d.ref)); rSnap.forEach((d) => batch.delete(d.ref));
      await batch.commit();
      const restoreBatch = writeBatch(db);
      INITIAL_ROUTINES.forEach((rt) => restoreBatch.set(doc(routinesCol, rt.id), rt));
      await restoreBatch.commit();
      setWorkouts([]); setRoutines(INITIAL_ROUTINES); setAccountConfirmAction(null); setResetConfirmStep(1); setShowAuthModal(false);
      showToast('지금까지 올린 모든 운동 기록과 커스텀 루틴이 삭제되었습니다.');
    } catch { setAuthError('데이터 삭제 중 오류가 발생했습니다.'); }
    finally { setAccountActionLoading(false); }
  };

  const handleDeleteUserAccount = async () => {
    if (!firebaseUser || firebaseUser.isAnonymous) return;
    setAccountActionLoading(true); setAuthError('');
    try {
      const uid = firebaseUser.uid;
      const workoutsCol = collection(db, 'artifacts', appId, 'users', uid, 'workouts');
      const routinesCol = collection(db, 'artifacts', appId, 'users', uid, 'routines');
      const [wSnap, rSnap] = await Promise.all([getDocs(workoutsCol), getDocs(routinesCol)]);
      const batch = writeBatch(db);
      wSnap.forEach((d) => batch.delete(d.ref)); rSnap.forEach((d) => batch.delete(d.ref));
      await batch.commit();
      await deleteUser(firebaseUser); await signInAnonymously(auth);
      setAccountConfirmAction(null); setDeleteAccountStep(1); setShowAuthModal(false);
      showToast('회원 탈퇴가 완료되었습니다.');
    } catch (err) {
      if (err?.code === 'auth/requires-recent-login') setAuthError('보안을 위해 재로그인이 필요합니다. 로그아웃 후 다시 로그인한 뒤 회원 탈퇴를 진행해 주세요.');
      else setAuthError('회원 탈퇴 처리 중 오류가 발생했습니다.');
      setAccountConfirmAction(null);
      setDeleteAccountStep(1);
    } finally { setAccountActionLoading(false); }
  };

  const handlePrevMonth = () => setCurrentMonth((prev) => prev.month === 1 ? { year: prev.year - 1, month: 12 } : { year: prev.year, month: prev.month - 1 });
  const handleNextMonth = () => setCurrentMonth((prev) => prev.month === 12 ? { year: prev.year + 1, month: 1 } : { year: prev.year, month: prev.month + 1 });

  const calendarDays = useMemo(() => {
    const { year, month } = currentMonth;
    const firstDayOfWeek = new Date(year, month - 1, 1).getDay();
    const daysInMonth = new Date(year, month, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, dateStr, workouts: workouts.filter((w) => w.date === dateStr) });
    }
    return cells;
  }, [currentMonth, workouts]);

  const selectedDayWorkouts = useMemo(() => {
    const sportOrder = { golf: 1, hiking: 2, fitness: 3 };
    return workouts.filter((w) => w.date === selectedDate).sort((a, b) => (sportOrder[a.sport] || 99) - (sportOrder[b.sport] || 99));
  }, [workouts, selectedDate]);

  const handleApplyRoutine = (routine) => {
    setActiveRoutineId(routine.id); setRoutineName(routine.name);
    setFitnessExercises(routine.exerciseIds.map((exId) => {
      const meta = EXERCISE_LIBRARY.find((e) => e.id === exId) || EXERCISE_LIBRARY[0];
      const prevStats = getPreviousExerciseStats(exId, workouts, selectedDate);
      return {
        ...meta,
        sets: prevStats ? prevStats.sets : meta.type === 'weight'
          ? [{ id: `s-${exId}-1`, weight: 40, reps: 12, completed: false }, { id: `s-${exId}-2`, weight: 45, reps: 10, completed: false }, { id: `s-${exId}-3`, weight: 45, reps: 10, completed: false }]
          : [{ id: `s-${exId}-1`, minutes: 20, completed: false }],
      };
    }));
    showToast(`'${routine.name}' 구성을 불러왔습니다.`);
  };

  const handleOverwriteActiveRoutine = async () => {
    if (!activeRoutineId) return;
    const updatedObj = { id: activeRoutineId, name: routineName, exerciseIds: fitnessExercises.map((e) => e.id) };
    setRoutines((prev) => prev.map((r) => (r.id === activeRoutineId ? updatedObj : r)));
    if (firebaseUser) { try { await setDoc(doc(db, 'artifacts', appId, 'users', firebaseUser.uid, 'routines', activeRoutineId), updatedObj); } catch {} }
    showToast(`'${routineName}' 기본 구성이 업데이트되었습니다!`);
  };

  const handleSaveCurrentAsRoutine = async () => {
    const trimmed = newRoutineTitle.trim();
    if (!trimmed) return;
    const newId = `rt-${Date.now()}`;
    const newRt = { id: newId, name: trimmed, exerciseIds: fitnessExercises.map((e) => e.id) };
    setRoutines((prev) => [...prev, newRt]); setActiveRoutineId(newId); setRoutineName(trimmed); setNewRoutineTitle(''); setIsSaveRoutineModalOpen(false);
    if (firebaseUser) { try { await setDoc(doc(db, 'artifacts', appId, 'users', firebaseUser.uid, 'routines', newId), newRt); } catch {} }
    showToast(`새 루틴 '${trimmed}'이 저장되었습니다.`);
  };

  const handleDeleteCustomRoutine = async (routineId) => {
    const target = routines.find((r) => r.id === routineId);
    const nextList = routines.filter((r) => r.id !== routineId);
    setRoutines(nextList);
    if (activeRoutineId === routineId) {
      if (nextList.length > 0) handleApplyRoutine(nextList[0]);
      else {
        setActiveRoutineId(null);
        setRoutineName('자유 루틴');
      }
    }
    if (firebaseUser) {
      try {
        await deleteDoc(doc(db, 'artifacts', appId, 'users', firebaseUser.uid, 'routines', routineId));
      } catch {}
    }
    showToast(`'${target?.name || '루틴'}'이 삭제되었습니다.`);
  };

  const handleOpenRenameRoutine = (targetRt) => {
    if (!targetRt) return;
    setOpenRoutineMenuId(null);
    setRenameTargetRoutineId(targetRt.id);
    setRenameRoutineTitle(targetRt.name);
    setIsRenameRoutineModalOpen(true);
  };

  const handleConfirmRenameRoutine = async () => {
    const trimmed = renameRoutineTitle.trim();
    if (!trimmed || !renameTargetRoutineId) return;
    const target = routines.find((r) => r.id === renameTargetRoutineId);
    if (!target) return;
    const updatedObj = { ...target, name: trimmed };
    setRoutines((prev) => prev.map((r) => (r.id === renameTargetRoutineId ? updatedObj : r)));
    if (activeRoutineId === renameTargetRoutineId) {
      setRoutineName(trimmed);
    }
    setIsRenameRoutineModalOpen(false);
    setRenameTargetRoutineId(null);
    if (firebaseUser) {
      try {
        await setDoc(doc(db, 'artifacts', appId, 'users', firebaseUser.uid, 'routines', renameTargetRoutineId), updatedObj);
      } catch {}
    }
    showToast(`루틴 이름이 '${trimmed}'(으)로 변경되었습니다.`);
  };

  const handleRestoreDefaultRoutines = async () => {
    setRoutines(INITIAL_ROUTINES);
    handleApplyRoutine(INITIAL_ROUTINES[0]);
    if (firebaseUser) {
      try {
        const routinesCol = collection(db, 'artifacts', appId, 'users', firebaseUser.uid, 'routines');
        const batch = writeBatch(db);
        INITIAL_ROUTINES.forEach((rt) => batch.set(doc(routinesCol, rt.id), rt));
        await batch.commit();
      } catch {}
    }
    showToast('기본 루틴 3종이 복원되었습니다.');
  };

  const handleAddExercise = (exMeta) => {
    const prevStats = getPreviousExerciseStats(exMeta.id, workouts, selectedDate);
    setFitnessExercises((prev) => [...prev, {
      ...exMeta,
      sets: prevStats ? prevStats.sets : exMeta.type === 'weight'
        ? [{ id: `s-${Date.now()}-1`, weight: 30, reps: 12, completed: false }, { id: `s-${Date.now()}-2`, weight: 35, reps: 10, completed: false }, { id: `s-${Date.now()}-3`, weight: 35, reps: 10, completed: false }]
        : [{ id: `s-${Date.now()}-1`, minutes: 20, completed: false }],
    }]);
    setIsAddExerciseOpen(false);
  };

  const handleAddCustomExercise = () => {
    const trimmed = customExName.trim();
    if (!trimmed) return;
    handleAddExercise({ id: `ex-custom-${Date.now()}`, name: trimmed, part: customExPart, type: customExPart === '유산소' || customExType === 'cardio' ? 'cardio' : 'weight' });
    setCustomExName('');
    showToast(`'${trimmed}' 종목이 추가되었습니다.`);
  };

  const handleMoveExercise = (idx, dir) => {
    setFitnessExercises((prev) => {
      const next = [...prev]; const targetIdx = idx + dir;
      if (targetIdx < 0 || targetIdx >= next.length) return prev;
      [next[idx], next[targetIdx]] = [next[targetIdx], next[idx]];
      return next;
    });
  };

  const handleRemoveExercise = (idx) => setFitnessExercises((prev) => prev.filter((_, i) => i !== idx));

  const handleAddSet = (exIdx) => {
    setFitnessExercises((prev) => prev.map((ex, i) => {
      if (i !== exIdx) return ex;
      const lastSet = ex.sets[ex.sets.length - 1];
      const nextSet = ex.type === 'weight'
        ? { id: `s-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, weight: lastSet ? lastSet.weight : 40, reps: lastSet ? lastSet.reps : 10, completed: false }
        : { id: `s-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, minutes: lastSet ? lastSet.minutes : 20, completed: false };
      return { ...ex, sets: [...ex.sets, nextSet] };
    }));
  };

  const handleRemoveSet = (exIdx, setIdx) => setFitnessExercises((prev) => prev.map((ex, i) => (i !== exIdx || ex.sets.length <= 1) ? ex : { ...ex, sets: ex.sets.filter((_, si) => si !== setIdx) }));
  const handleUpdateSetValue = (exIdx, setIdx, field, val) => setFitnessExercises((prev) => prev.map((ex, i) => i !== exIdx ? ex : { ...ex, sets: ex.sets.map((s, si) => si === setIdx ? { ...s, [field]: val } : s) }));
  const handleStepSetValue = (exIdx, setIdx, field, delta, min = 0) => {
    setFitnessExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s, si) => {
            if (si !== setIdx) return s;
            const current = Number(s[field]) || 0;
            const nextVal = Math.max(min, Number((current + delta).toFixed(1)));
            return { ...s, [field]: nextVal };
          }),
        };
      })
    );
  };

  const openSetNumpad = (exIdx, setIdx, field, label, unit, step, min) => {
    setNumpadTarget({ exIdx, setIdx, field, label, unit, step, min, replaceOnNext: true });
  };

  const handleNumpadDigit = (digit) => {
    if (!numpadTarget) return;
    const { exIdx, setIdx, field, replaceOnNext } = numpadTarget;
    const currentSet = fitnessExercises[exIdx]?.sets?.[setIdx];
    if (!currentSet) return;
    const curStr = String(currentSet[field] ?? '');

    let nextStr = '';
    if (digit === '.') {
      if (replaceOnNext) nextStr = '0.';
      else if (curStr.includes('.')) return;
      else nextStr = `${curStr || '0'}.`;
    } else {
      if (replaceOnNext || curStr === '0') nextStr = digit;
      else if (curStr.length >= 5) return;
      else nextStr = curStr + digit;
    }

    handleUpdateSetValue(exIdx, setIdx, field, nextStr);
    if (replaceOnNext) {
      setNumpadTarget((prev) => (prev ? { ...prev, replaceOnNext: false } : null));
    }
  };

  const handleNumpadBackspace = () => {
    if (!numpadTarget) return;
    const { exIdx, setIdx, field } = numpadTarget;
    const currentSet = fitnessExercises[exIdx]?.sets?.[setIdx];
    if (!currentSet) return;
    const curStr = String(currentSet[field] ?? '');
    const nextStr = curStr.length <= 1 ? '0' : curStr.slice(0, -1);
    handleUpdateSetValue(exIdx, setIdx, field, nextStr);
    setNumpadTarget((prev) => (prev ? { ...prev, replaceOnNext: false } : null));
  };

  const handleToggleSetComplete = (exIdx, setIdx) => {
    setFitnessExercises((prev) => prev.map((ex, i) => {
      if (i !== exIdx) return ex;
      return {
        ...ex,
        sets: ex.sets.map((s, si) => {
          if (si !== setIdx) return s;
          const nextDone = !s.completed;
          if (nextDone) {
            if (!workoutStartTime) setWorkoutStartTime(getCurrentHHMM());
            if (!workoutStartEpochMs) setWorkoutStartEpochMs(Date.now());
            if (restTimerEnabled) {
              setRestRemainingSec(restDurationSec);
              setRestEndEpochMs(Date.now() + restDurationSec * 1000);
              setIsRestRunning(true);
            }
          }
          return { ...s, completed: nextDone };
        }),
      };
    }));
  };

  const formatSeconds = (sec) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

  const handleStartNewLogForDate = (dateStr) => {
    setSelectedDate(dateStr); setEditingWorkoutId(null);
    setWorkoutStartTime(null); setWorkoutStartEpochMs(null); setWorkoutElapsedBaseSec(0); setWorkoutElapsedSec(0);
    setIsRestRunning(false); setRestEndEpochMs(null);
    setIsGpsTracking(false); setGpsTrack([]); setGpsStartTime(null); setGpsStartEpochMs(null); setGpsElapsedSec(0);
    setFitnessExercises((prev) =>
      prev.map((ex) => ({
        ...ex,
        sets: (ex.sets || []).map((s) => ({ ...s, completed: false })),
      }))
    );
    setFitnessMemo(''); setGolfMemo(''); setGolfOutCourse(''); setGolfInCourse('');
    setIsCourseInputExpanded(false); setIsVenueMenuOpen(false);
    setGolfHoleScores(Array(18).fill('')); setIsHoleInputExpanded(false); setIsScoreMenuOpen(false);
    setHikingCourse(''); setHikingCompanions([]); setHikingCompanionInput(''); setHikingMemo('');
    setActiveTab('log');
    if (logSport === 'hiking') {
      detectNearbyHikingLocations(true, true);
    }
  };

  const handleEditWorkout = (workout) => {
    setEditingWorkoutId(workout.id); setSelectedDate(workout.date); setLogSport(workout.sport);
    if (workout.sport === 'fitness') {
      setRoutineName(workout.routineName || '자유 루틴');
      const matchedRt = routines.find((r) => r.name === workout.routineName);
      setActiveRoutineId(matchedRt ? matchedRt.id : null);
      setFitnessExercises((workout.exercises || []).map((ex) => ({ ...ex, sets: (ex.sets || []).map((s) => ({ ...s })) })));
      setFitnessMemo(workout.memo || '');
    } else if (workout.sport === 'golf') {
      setGolfType(workout.golfType || 'field'); setGolfVenue(workout.venue || '');
      setGolfOutCourse(workout.outCourse || '');
      setGolfInCourse(workout.inCourse || '');
      setIsCourseInputExpanded(Boolean(workout.outCourse || workout.inCourse));
      setIsVenueMenuOpen(false);
      setGolfDuration(workout.duration ? String(workout.duration) : '60');
      setGolfBallsCount(workout.ballsCount ? String(workout.ballsCount) : '150');
      setGolfScore(workout.score ? String(workout.score) : '90');
      if (Array.isArray(workout.holeScores) && workout.holeScores.length === 18 && workout.holeScores.some((v) => Number(v) > 0)) {
        setGolfHoleScores(workout.holeScores.map((v) => (Number(v) > 0 ? String(v) : '')));
        setIsHoleInputExpanded(true);
      } else {
        setGolfHoleScores(Array(18).fill(''));
        setIsHoleInputExpanded(false);
      }
      setIsScoreMenuOpen(false);
      setGolfCompanions(Array.isArray(workout.companions) ? workout.companions : []);
      setCompanionInput(''); setGolfMemo(workout.memo || '');
    } else if (workout.sport === 'hiking') {
      setHikingCourse(workout.course || '');
      setHikingDuration(workout.duration ? String(workout.duration) : '80');
      setHikingDistance(workout.distance ? String(workout.distance) : '5.5');
      setHikingElevation(workout.elevationGain !== undefined ? String(workout.elevationGain) : '220');
      setHikingCompanions(Array.isArray(workout.companions) ? workout.companions : []);
      setHikingCompanionInput(''); setGpsStartTime(workout.startTime || null);
      setGpsTrack(workout.gpsTrack || []); setHikingMemo(workout.memo || '');
    }
    setActiveTab('log');
  };

  const handleDeleteWorkout = async (id) => {
    setWorkouts((prev) => prev.filter((w) => w.id !== id));
    if (firebaseUser) { try { await deleteDoc(doc(db, 'artifacts', appId, 'users', firebaseUser.uid, 'workouts', id)); } catch {} }
    showToast('운동 기록이 삭제되었습니다.');
  };

  const handleSaveWorkout = async () => {
    const recordId = editingWorkoutId || `w-${Date.now()}`;
    let payload = null;
    let didAutoUpdateRoutine = false;

    if (logSport === 'fitness') {
      const startStr = workoutStartTime || getCurrentHHMM();
      const endStr = getCurrentHHMM();
      const liveElapsedSec = workoutStartEpochMs
        ? workoutElapsedBaseSec + Math.max(0, Math.floor((Date.now() - workoutStartEpochMs) / 1000))
        : workoutElapsedSec;
      const calcMins = Math.max(1, Math.round(liveElapsedSec / 60));
      const existing = editingWorkoutId ? workouts.find((w) => w.id === editingWorkoutId) : null;
      payload = { id: recordId, date: selectedDate, sport: 'fitness', routineName: routineName || '자유 루틴', startTime: existing?.startTime || startStr, endTime: existing?.endTime || endStr, duration: existing?.duration || calcMins, exercises: fitnessExercises, memo: fitnessMemo.trim() };

      // 종목 구성·순서가 변경되어 있으면 별도 버튼을 누르지 않아도 해당 루틴에 자동 동기화
      if (activeRoutineId && isCurrentRoutineModified) {
        const updatedRoutineObj = {
          id: activeRoutineId,
          name: routineName,
          exerciseIds: fitnessExercises.map((e) => e.id),
        };
        setRoutines((prev) => prev.map((r) => (r.id === activeRoutineId ? updatedRoutineObj : r)));
        if (firebaseUser) {
          try {
            await setDoc(doc(db, 'artifacts', appId, 'users', firebaseUser.uid, 'routines', activeRoutineId), updatedRoutineObj);
          } catch {}
        }
        didAutoUpdateRoutine = true;
      }

      // 저장 완료 후 다음 기록 시 이전 체크박스가 남아있지 않도록 완료 상태 초기화
      setFitnessExercises((prev) =>
        prev.map((ex) => ({
          ...ex,
          sets: (ex.sets || []).map((s) => ({ ...s, completed: false })),
        }))
      );
    } else if (logSport === 'golf') {
      const pendingComp = companionInput.trim();
      const finalCompanions = pendingComp && !golfCompanions.includes(pendingComp) ? [...golfCompanions, pendingComp] : golfCompanions;
      const parsedHoles = golfHoleScores.map((v) => Number(v) || 0);
      const hasAnyHole = (golfType === 'field' || golfType === 'screen') && parsedHoles.some((v) => v > 0);
      const cleanOut = golfOutCourse.trim();
      const cleanIn = golfInCourse.trim();
      payload = {
        id: recordId, date: selectedDate, sport: 'golf', golfType,
        venue: golfVenue.trim() || (golfType === 'field' ? '골프장' : golfType === 'screen' ? '스크린 골프' : '골프 연습장'),
        ...(golfType === 'range'
          ? { duration: Number(golfDuration) || 60, ballsCount: Number(golfBallsCount) || 0 }
          : {
              score: Number(golfScore) || 90,
              companions: finalCompanions,
              ...(cleanOut ? { outCourse: cleanOut } : {}),
              ...(cleanIn ? { inCourse: cleanIn } : {}),
              ...(hasAnyHole ? { holeScores: parsedHoles } : {}),
              ...(golfType === 'field' ? { weather: outdoorWeather } : {}),
            }),
        memo: golfMemo.trim(),
      };
      setCompanionInput('');
    } else if (logSport === 'hiking') {
      const finalGpsSec = isGpsTracking && gpsStartEpochMs
        ? Math.max(0, Math.floor((Date.now() - gpsStartEpochMs) / 1000))
        : gpsElapsedSec;
      setIsGpsTracking(false);
      setGpsStartEpochMs(null);
      const hDurationMins = isGpsTracking && finalGpsSec >= 60
        ? Math.max(1, Math.round(finalGpsSec / 60))
        : (Number(hikingDuration) || 0);
      const existingHiking = editingWorkoutId ? workouts.find((w) => w.id === editingWorkoutId) : null;
      const hStartStr = gpsStartTime || existingHiking?.startTime || getCurrentHHMM();
      const hEndStr = addMinutesToHHMM(hStartStr, hDurationMins);
      const pendingHikingComp = hikingCompanionInput.trim();
      const finalHikingCompanions = pendingHikingComp && !hikingCompanions.includes(pendingHikingComp) ? [...hikingCompanions, pendingHikingComp] : hikingCompanions;
      payload = { id: recordId, date: selectedDate, sport: 'hiking', course: hikingCourse.trim() || '하이킹', startTime: hStartStr, endTime: hEndStr, duration: hDurationMins, distance: Number(hikingDistance) || 0, elevationGain: Number(hikingElevation) || 0, companions: finalHikingCompanions, weather: outdoorWeather, gpsTrack: gpsTrack.length > 1 ? gpsTrack : [], memo: hikingMemo.trim() };
      setHikingCompanionInput('');
    }

    if (payload) {
      setWorkouts((prev) => editingWorkoutId ? prev.map((w) => (w.id === editingWorkoutId ? payload : w)) : [payload, ...prev]);
      if (firebaseUser) { try { await setDoc(doc(db, 'artifacts', appId, 'users', firebaseUser.uid, 'workouts', recordId), payload); } catch {} }
      setEditingWorkoutId(null); setWorkoutStartTime(null); setWorkoutStartEpochMs(null); setWorkoutElapsedBaseSec(0); setWorkoutElapsedSec(0); setIsRestRunning(false); setRestEndEpochMs(null); setGpsStartTime(null);
      setActiveTab('calendar');
      if (editingWorkoutId) {
        showToast(didAutoUpdateRoutine ? `기록이 수정되고 '${routineName}' 구성도 자동 업데이트되었습니다.` : '운동 기록이 수정되었습니다.');
      } else {
        showToast(didAutoUpdateRoutine ? `기록 저장 및 '${routineName}' 구성이 자동 업데이트되었습니다!` : '오늘의 운동 기록이 저장되었습니다!');
      }
    }
  };

  // 통계 계산
  const periodRangeBounds = useMemo(() => {
    const toDateStr = (dt) => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    const [ty, tm, td] = TODAY_STR.split('-').map(Number);
    const todayObj = new Date(ty, tm - 1, td);
    if (statsPeriod === 'thisWeek') {
      const diffToMon = todayObj.getDay() === 0 ? -6 : 1 - todayObj.getDay();
      const mon = new Date(ty, tm - 1, td + diffToMon);
      const sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6);
      return { startStr: toDateStr(mon), endStr: toDateStr(sun), title: '이번주' };
    }
    if (statsPeriod === 'thisMonth') return { startStr: toDateStr(new Date(ty, tm - 1, 1)), endStr: toDateStr(new Date(ty, tm, 0)), title: `${ty}년 ${tm}월` };
    if (customSubMode === 'week') {
      const diffToMon = todayObj.getDay() === 0 ? -6 : 1 - todayObj.getDay();
      const mon = new Date(ty, tm - 1, td + diffToMon + periodOffset * 7);
      const sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6);
      return { startStr: toDateStr(mon), endStr: toDateStr(sun), title: `${mon.getFullYear()}년 ${mon.getMonth() + 1}월 ${Math.ceil(mon.getDate() / 7)}주차` };
    }
    if (customSubMode === 'month') {
      const target = new Date(ty, tm - 1 + periodOffset, 1);
      return { startStr: toDateStr(target), endStr: toDateStr(new Date(target.getFullYear(), target.getMonth() + 1, 0)), title: `${target.getFullYear()}년 ${target.getMonth() + 1}월` };
    }
    if (customSubMode === 'year') {
      const targetYear = ty + periodOffset;
      return { startStr: `${targetYear}-01-01`, endStr: `${targetYear}-12-31`, title: `${targetYear}년` };
    }
    return { startStr: customStartDate <= customEndDate ? customStartDate : customEndDate, endStr: customStartDate <= customEndDate ? customEndDate : customStartDate, title: '직접 설정' };
  }, [statsPeriod, customSubMode, periodOffset, customStartDate, customEndDate]);

  const periodFilteredWorkouts = useMemo(() => workouts.filter((w) => w.date >= periodRangeBounds.startStr && w.date <= periodRangeBounds.endStr), [workouts, periodRangeBounds]);

  const periodStats = useMemo(() => {
    const list = statsSport === 'all' ? periodFilteredWorkouts : periodFilteredWorkouts.filter((w) => w.sport === statsSport);
    let totalMinutes = 0; const uniqueDates = new Set();
    list.forEach((w) => {
      uniqueDates.add(w.date);
      if (w.duration) totalMinutes += Number(w.duration) || 0;
      else if (w.sport === 'golf' && (w.golfType === 'field' || w.golfType === 'screen')) totalMinutes += w.golfType === 'field' ? 240 : 90;
    });
    return { totalCount: list.length, totalMinutes, activeDays: uniqueDates.size };
  }, [periodFilteredWorkouts, statsSport]);

  const allTabDashboard = useMemo(() => {
    const counts = { fitness: 0, golf: 0, hiking: 0 };
    const weekdayCounts = [0, 0, 0, 0, 0, 0, 0];
    let fitnessVolSum = 0;
    const golfScores = [];
    let hikingDistSum = 0;
    let hikingMaxEle = 0;

    periodFilteredWorkouts.forEach((w) => {
      if (counts[w.sport] !== undefined) counts[w.sport] += 1;
      const [y, m, d] = (w.date || '').split('-').map(Number);
      if (y && m && d) {
        const dow = new Date(y, m - 1, d).getDay();
        weekdayCounts[dow] += 1;
      }
      if (w.sport === 'fitness') {
        fitnessVolSum += calcFitnessTotalVolume(w);
      } else if (w.sport === 'golf' && (w.golfType === 'field' || w.golfType === 'screen') && Number(w.score) > 0) {
        golfScores.push(Number(w.score));
      } else if (w.sport === 'hiking') {
        hikingDistSum += Number(w.distance) || 0;
        const pk = getHikingPeakElevation(w);
        if (pk > hikingMaxEle) hikingMaxEle = pk;
      }
    });

    const total = counts.fitness + counts.golf + counts.hiking || 1;
    const pct = {
      fitness: Math.round((counts.fitness / total) * 100),
      golf: Math.round((counts.golf / total) * 100),
      hiking: Math.max(0, 100 - Math.round((counts.fitness / total) * 100) - Math.round((counts.golf / total) * 100)),
    };

    const orderedWeekdays = [
      { label: '월', count: weekdayCounts[1] },
      { label: '화', count: weekdayCounts[2] },
      { label: '수', count: weekdayCounts[3] },
      { label: '목', count: weekdayCounts[4] },
      { label: '금', count: weekdayCounts[5] },
      { label: '토', count: weekdayCounts[6] },
      { label: '일', count: weekdayCounts[0] },
    ];
    const maxDow = Math.max(1, ...orderedWeekdays.map((d) => d.count));

    return {
      counts,
      pct,
      orderedWeekdays,
      maxDow,
      fitnessVolSum,
      golfAvg: golfScores.length > 0 ? Number((golfScores.reduce((a, b) => a + b, 0) / golfScores.length).toFixed(1)) : null,
      golfBest: golfScores.length > 0 ? Math.min(...golfScores) : null,
      hikingDistSum: Number(hikingDistSum.toFixed(1)),
      hikingMaxEle,
    };
  }, [periodFilteredWorkouts]);

  const golfYearlySummary = useMemo(() => {
    const yearMap = new Map();
    workouts
      .filter((w) => w.sport === 'golf' && w.golfType === statsGolfType && Number(w.score) > 0)
      .forEach((w) => {
        const yr = (w.date || '').slice(0, 4);
        if (!yr) return;
        if (!yearMap.has(yr)) yearMap.set(yr, []);
        yearMap.get(yr).push(Number(w.score));
      });

    return Array.from(yearMap.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([year, scores]) => ({
        year,
        rounds: scores.length,
        bestScore: Math.min(...scores),
        avgScore: Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1)),
      }));
  }, [workouts, statsGolfType]);

  const routineVolumeHistory = useMemo(() => periodFilteredWorkouts.filter((w) => w.sport === 'fitness' && (w.routineName || '자유 루틴') === statsRoutineFilter).sort((a, b) => a.date.localeCompare(b.date)).map((w) => ({ label: formatShortDate(w.date), fullDate: w.date, value: calcFitnessTotalVolume(w) })), [periodFilteredWorkouts, statsRoutineFilter]);

  const periodPerformedExercises = useMemo(() => {
    const map = new Map();
    periodFilteredWorkouts.filter((w) => w.sport === 'fitness').forEach((w) => (w.exercises || []).forEach((ex) => { if (!map.has(ex.id)) map.set(ex.id, { id: ex.id, name: ex.name, type: ex.type }); }));
    return Array.from(map.values());
  }, [periodFilteredWorkouts]);

  const activeStatsExerciseId = useMemo(() => periodPerformedExercises.some((e) => e.id === statsExerciseId) ? statsExerciseId : periodPerformedExercises[0]?.id || statsExerciseId, [periodPerformedExercises, statsExerciseId]);

  const exerciseHistory = useMemo(() => {
    const list = [];
    periodFilteredWorkouts.filter((w) => w.sport === 'fitness').sort((a, b) => a.date.localeCompare(b.date)).forEach((w) => {
      const found = w.exercises?.find((ex) => ex.id === activeStatsExerciseId);
      if (found && found.sets?.length > 0) {
        let val = 0;
        if (found.type === 'cardio') {
          val = found.sets.reduce((acc, s) => acc + (Number(s.minutes) || 0), 0);
        } else if (statsExerciseMetric === 'volume') {
          val = found.sets.reduce((acc, s) => acc + (Number(s.weight) || 0) * (Number(s.reps) || 0), 0);
        } else {
          val = Math.max(...found.sets.map((s) => Number(s.weight) || 0));
        }
        list.push({ label: formatShortDate(w.date), fullDate: w.date, value: val });
      }
    });
    return list;
  }, [periodFilteredWorkouts, activeStatsExerciseId, statsExerciseMetric]);

  const fitnessAnalytics = useMemo(() => {
    const fitnessList = periodFilteredWorkouts.filter((w) => w.sport === 'fitness');
    const partMap = new Map();
    const prMap = new Map();
    let totalWeightVolume = 0;
    let totalCompletedSets = 0;

    fitnessList.forEach((w) => {
      (w.exercises || []).forEach((ex) => {
        const part = ex.part || '전신/기타';
        const sets = Array.isArray(ex.sets) ? ex.sets : [];
        const activeSets = sets.some((s) => s.completed) ? sets.filter((s) => s.completed) : sets;
        if (activeSets.length === 0) return;

        if (!partMap.has(part)) {
          partMap.set(part, { part, sets: 0, volume: 0, minutes: 0 });
        }
        const pEntry = partMap.get(part);
        pEntry.sets += activeSets.length;
        totalCompletedSets += activeSets.length;

        if (ex.type === 'weight') {
          let sessionBestWeight = 0;
          let sessionBestReps = 0;
          let sessionBest1RM = 0;
          activeSets.forEach((s) => {
            const wt = Number(s.weight) || 0;
            const rp = Number(s.reps) || 0;
            const vol = wt * rp;
            pEntry.volume += vol;
            totalWeightVolume += vol;
            const est1RM = rp <= 1 ? wt : Math.round(wt * (1 + rp / 30));
            if (wt > sessionBestWeight || (wt === sessionBestWeight && rp > sessionBestReps)) {
              sessionBestWeight = wt;
              sessionBestReps = rp;
            }
            if (est1RM > sessionBest1RM) sessionBest1RM = est1RM;
          });

          if (sessionBestWeight > 0) {
            const prev = prMap.get(ex.id);
            if (
              !prev ||
              sessionBestWeight > prev.maxWeight ||
              (sessionBestWeight === prev.maxWeight && sessionBestReps > prev.bestReps)
            ) {
              prMap.set(ex.id, {
                id: ex.id,
                name: ex.name,
                part,
                maxWeight: sessionBestWeight,
                bestReps: sessionBestReps,
                est1RM: Math.max(prev?.est1RM || 0, sessionBest1RM),
                date: w.date,
              });
            } else if (sessionBest1RM > prev.est1RM) {
              prMap.set(ex.id, { ...prev, est1RM: sessionBest1RM });
            }
          }
        } else {
          activeSets.forEach((s) => {
            pEntry.minutes += Number(s.minutes) || 0;
          });
        }
      });
    });

    const partBreakdown = BODY_PART_ORDER.filter((p) => partMap.has(p)).map((p) => {
      const item = partMap.get(p);
      const setPct = totalCompletedSets > 0 ? Math.round((item.sets / totalCompletedSets) * 100) : 0;
      const volPct = totalWeightVolume > 0 ? Math.round((item.volume / totalWeightVolume) * 100) : 0;
      return { ...item, setPct, volPct };
    });

    const topPRs = Array.from(prMap.values())
      .sort((a, b) => b.est1RM - a.est1RM || b.maxWeight - a.maxWeight)
      .slice(0, 6);

    return {
      sessionCount: fitnessList.length,
      totalWeightVolume,
      totalCompletedSets,
      partBreakdown,
      topPRs,
    };
  }, [periodFilteredWorkouts]);

  const golfScoreHistory = useMemo(() => periodFilteredWorkouts.filter((w) => w.sport === 'golf' && w.golfType === statsGolfType).sort((a, b) => a.date.localeCompare(b.date)).map((w) => ({ label: formatShortDate(w.date), fullDate: w.date, value: Number(w.score) || 90 })), [periodFilteredWorkouts, statsGolfType]);

  const hikingDistanceCumulativeHistory = useMemo(() => {
    let acc = 0;
    return periodFilteredWorkouts.filter((w) => w.sport === 'hiking').sort((a, b) => a.date.localeCompare(b.date)).map((w) => { acc = Number((acc + (Number(w.distance) || 0)).toFixed(1)); return { label: formatShortDate(w.date), fullDate: w.date, value: acc }; });
  }, [periodFilteredWorkouts]);

  const hikingElevationCumulativeHistory = useMemo(() => {
    let acc = 0;
    return periodFilteredWorkouts.filter((w) => w.sport === 'hiking').sort((a, b) => a.date.localeCompare(b.date)).map((w) => { acc += getHikingPeakElevation(w); return { label: formatShortDate(w.date), fullDate: w.date, value: acc }; });
  }, [periodFilteredWorkouts]);

  const displayedHistoryList = useMemo(() => periodFilteredWorkouts.filter((w) => statsSport === 'all' || w.sport === statsSport).sort((a, b) => b.date.localeCompare(a.date)), [periodFilteredWorkouts, statsSport]);

  const handleJumpToDateRecord = (dateStr) => {
    if (!dateStr) return;
    const [y, m] = dateStr.split('-').map(Number);
    setSelectedDate(dateStr); setCurrentMonth({ year: y, month: m }); setActiveTab('calendar');
  };

  // ============================================================================
  // 3단계 운동 종목 필터링 계산 (1: 핵심 기본, 2: 더 보기 인기순, 3: 검색 전용 DB)
  // ============================================================================
  const { visibleExerciseLibrary, hiddenTier2Count } = useMemo(() => {
    const query = exerciseSearch.trim().toLowerCase();
    const partMatched = EXERCISE_LIBRARY.filter(
      (ex) => exercisePartFilter === '전체' || ex.part === exercisePartFilter
    );

    if (query) {
      return {
        visibleExerciseLibrary: partMatched.filter((ex) =>
          ex.name.toLowerCase().includes(query)
        ),
        hiddenTier2Count: 0,
      };
    }

    const tier1 = partMatched.filter((ex) => ex.tier === 1);
    const tier2 = partMatched.filter((ex) => ex.tier === 2);

    if (showMoreExercises) {
      return {
        visibleExerciseLibrary: [...tier1, ...tier2],
        hiddenTier2Count: 0,
      };
    }

    return {
      visibleExerciseLibrary: tier1,
      hiddenTier2Count: tier2.length,
    };
  }, [exercisePartFilter, exerciseSearch, showMoreExercises]);

  const cardCls = darkMode
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200/80 text-slate-900';
  const subSurfaceCls = darkMode
    ? 'bg-slate-800/80 border-slate-700 text-slate-200'
    : 'bg-slate-50 border-slate-200 text-slate-800';
  const inputCls = darkMode
    ? 'bg-slate-800 border-slate-700 text-slate-100 placeholder-slate-500'
    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400';

  // ============================================================================
  // 내 정보 / 로그인 / 회원가입 화면
  // ============================================================================
  if (showAuthModal) {
    const isLoggedInMember = firebaseUser && !firebaseUser.isAnonymous;
    return (
      <div className={`min-h-screen flex flex-col max-w-xl mx-auto shadow-sm border-x transition-colors ${darkMode ? 'bg-slate-950 text-slate-100 border-slate-800' : 'bg-slate-50 text-slate-900 border-slate-200/70'}`}>
        <header className={`sticky top-0 z-30 backdrop-blur-md border-b px-4 py-3 flex items-center justify-between transition-colors ${darkMode ? 'bg-slate-900/95 border-slate-800' : 'bg-white/95 border-slate-100'}`}>
          <button
            type="button"
            onClick={() => { setShowAuthModal(false); setAccountConfirmAction(null); setResetConfirmStep(1); setDeleteAccountStep(1); setAuthError(''); }}
            className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl border transition ${darkMode ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700' : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'}`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            돌아가기
          </button>
          <div className="flex items-center gap-2">
            <FitLogLogo size={26} />
            <span className="text-sm font-extrabold tracking-tight">FitLog</span>
          </div>
          <button
            type="button"
            onClick={() => setDarkMode((prev) => !prev)}
            className={`p-2 rounded-full border transition ${darkMode ? 'border-slate-700 bg-slate-800 text-amber-300 hover:bg-slate-700' : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'}`}
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </header>

        <main className="flex-1 px-4 py-6 flex flex-col justify-center">
          <div className={`w-full rounded-3xl border p-6 sm:p-8 shadow-xs space-y-6 ${cardCls}`}>
            {isLoggedInMember ? (
              <div className="space-y-5">
                <div className="text-center space-y-2">
                  <div className="w-16 h-16 rounded-full bg-blue-600 text-white text-2xl font-extrabold flex items-center justify-center mx-auto shadow-md">{currentAccountName.slice(0, 1)}</div>
                  <div>
                    <span className={`inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full border mb-1 ${darkMode ? 'bg-emerald-950/60 text-emerald-300 border-emerald-800' : 'bg-emerald-50 text-emerald-600 border-emerald-200'}`}><Cloud className="w-3 h-3" /> 내 정보 · 클라우드 동기화 중</span>
                    <h2 className="text-xl font-extrabold">{currentAccountName}님</h2>
                    <p className="text-xs font-medium text-slate-400 mt-0.5">{firebaseUser.email}</p>
                  </div>
                </div>

                <div className={`grid grid-cols-2 gap-2.5 p-3.5 rounded-2xl border ${subSurfaceCls}`}>
                  <div className="text-center"><div className="text-[11px] font-bold text-slate-400">저장된 운동 기록</div><div className="text-lg font-extrabold text-blue-500 mt-0.5">{workouts.length}건</div></div>
                  <div className={`text-center border-l ${darkMode ? 'border-slate-700' : 'border-slate-200'}`}><div className="text-[11px] font-bold text-slate-400">보유 루틴</div><div className="text-lg font-extrabold text-emerald-500 mt-0.5">{routines.length}개</div></div>
                </div>

                {authError && <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-800 text-xs font-bold text-rose-400 text-center">{authError}</div>}

                {accountConfirmAction === 'resetData' && (
                  <div className={`p-4 rounded-2xl border space-y-3 ${resetConfirmStep === 2 ? (darkMode ? 'bg-rose-950/50 border-rose-800' : 'bg-rose-50 border-rose-300') : (darkMode ? 'bg-amber-950/40 border-amber-800/70' : 'bg-amber-50 border-amber-200')}`}>
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className={`w-5 h-5 shrink-0 mt-0.5 ${resetConfirmStep === 2 ? 'text-rose-500' : 'text-amber-500'}`} />
                      <div className="space-y-1">
                        {resetConfirmStep === 1 ? (
                          <>
                            <h4 className={`text-xs font-extrabold ${darkMode ? 'text-amber-300' : 'text-amber-700'}`}>지금까지 올린 정보를 모두 삭제할까요? (1/2)</h4>
                            <p className={`text-[11px] leading-relaxed ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>계정은 유지되지만 저장한 <strong>모든 운동 기록({workouts.length}건)과 커스텀 루틴</strong>이 삭제됩니다.</p>
                          </>
                        ) : (
                          <>
                            <h4 className={`text-xs font-extrabold ${darkMode ? 'text-rose-300' : 'text-rose-700'}`}>마지막 확인: 정말 영구 삭제할까요? (2/2)</h4>
                            <p className={`text-[11px] leading-relaxed ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>삭제된 <strong>{workouts.length}건의 운동 기록과 루틴</strong>은 어떠한 경우에도 복구할 수 없습니다.</p>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button type="button" disabled={accountActionLoading} onClick={() => { setAccountConfirmAction(null); setResetConfirmStep(1); }} className={`py-2.5 rounded-xl border text-xs font-extrabold ${darkMode ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-700'}`}>취소</button>
                      {resetConfirmStep === 1 ? (
                        <button type="button" onClick={() => setResetConfirmStep(2)} className="py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold">다음 (최종 확인)</button>
                      ) : (
                        <button type="button" disabled={accountActionLoading} onClick={handleResetAllCloudData} className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold">{accountActionLoading ? '삭제 중...' : '예, 영구 삭제'}</button>
                      )}
                    </div>
                  </div>
                )}

                {accountConfirmAction === 'deleteAccount' && (
                  <div className={`p-4 rounded-2xl border space-y-3 ${deleteAccountStep === 2 ? (darkMode ? 'bg-rose-950/60 border-rose-700' : 'bg-rose-100/80 border-rose-400') : (darkMode ? 'bg-rose-950/40 border-rose-800/70' : 'bg-rose-50 border-rose-200')}`}>
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        {deleteAccountStep === 1 ? (
                          <>
                            <h4 className={`text-xs font-extrabold ${darkMode ? 'text-rose-300' : 'text-rose-700'}`}>정말 회원 탈퇴를 진행할까요? (1/2)</h4>
                            <p className={`text-[11px] leading-relaxed ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>회원 탈퇴 시 <strong>계정({firebaseUser.email})과 모든 운동 기록·루틴</strong>이 삭제됩니다.</p>
                          </>
                        ) : (
                          <>
                            <h4 className={`text-xs font-extrabold ${darkMode ? 'text-rose-200' : 'text-rose-800'}`}>마지막 확인: 계정을 영구 삭제할까요? (2/2)</h4>
                            <p className={`text-[11px] leading-relaxed ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>탈퇴가 완료되면 <strong>계정과 저장된 모든 데이터가 즉시 영구 소멸</strong>되며 절대 복구할 수 없습니다.</p>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button type="button" disabled={accountActionLoading} onClick={() => { setAccountConfirmAction(null); setDeleteAccountStep(1); }} className={`py-2.5 rounded-xl border text-xs font-extrabold ${darkMode ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-700'}`}>취소</button>
                      {deleteAccountStep === 1 ? (
                        <button type="button" onClick={() => setDeleteAccountStep(2)} className="py-2.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-extrabold">다음 (최종 확인)</button>
                      ) : (
                        <button type="button" disabled={accountActionLoading} onClick={handleDeleteUserAccount} className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold">{accountActionLoading ? '탈퇴 처리 중...' : '예, 영구 탈퇴'}</button>
                      )}
                    </div>
                  </div>
                )}

                {!accountConfirmAction && (
                  <div className="space-y-2.5">
                    <button type="button" onClick={handleSwitchToGuestDemo} disabled={authLoading} className={`w-full py-3 px-4 rounded-2xl border text-xs font-extrabold flex items-center justify-center gap-2 transition ${darkMode ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700' : 'bg-slate-100 border-slate-200 text-slate-800 hover:bg-slate-200/70'}`}><LogOut className="w-4 h-4" />로그아웃</button>
                    <div className={`pt-3 mt-2 border-t space-y-2 ${darkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                      <div className="text-[11px] font-bold text-slate-400 px-1">데이터 및 계정 관리</div>
                      <button type="button" onClick={() => { setAuthError(''); setResetConfirmStep(1); setAccountConfirmAction('resetData'); }} className={`w-full py-3 px-4 rounded-2xl border text-left flex items-center justify-between transition ${darkMode ? 'bg-slate-800/60 border-slate-700 hover:bg-amber-950/30 text-amber-300' : 'bg-amber-50/60 border-amber-200/80 hover:bg-amber-50 text-amber-800'}`}>
                        <div className="flex items-center gap-2.5"><DatabaseZap className="w-4 h-4 text-amber-500 shrink-0" /><div><div className="text-xs font-extrabold">지금까지 올린 정보 모두 삭제</div><div className="text-[10px] opacity-75">계정은 유지하고 운동 기록과 커스텀 루틴만 초기화</div></div></div>
                      </button>
                      <button type="button" onClick={() => { setAuthError(''); setDeleteAccountStep(1); setAccountConfirmAction('deleteAccount'); }} className={`w-full py-3 px-4 rounded-2xl border text-left flex items-center justify-between transition ${darkMode ? 'bg-slate-800/60 border-slate-700 hover:bg-rose-950/30 text-rose-400' : 'bg-rose-50/60 border-rose-200/80 hover:bg-rose-50 text-rose-700'}`}>
                        <div className="flex items-center gap-2.5"><UserX className="w-4 h-4 text-rose-500 shrink-0" /><div><div className="text-xs font-extrabold">회원 탈퇴</div><div className="text-[10px] opacity-75">계정 및 모든 클라우드 데이터를 영구 삭제</div></div></div>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="text-center space-y-2">
                  <div className="flex justify-center"><FitLogLogo size={52} /></div>
                  <h1 className="text-2xl font-extrabold tracking-tight">FitLog</h1>
                  <p className="text-xs font-semibold text-slate-400">오늘의 땀이 내일의 기록이 되다</p>
                </div>
                <div className={`grid grid-cols-2 p-1 rounded-xl ${darkMode ? 'bg-slate-800' : 'bg-slate-100'}`}>
                  <button type="button" onClick={() => { setAuthMode('login'); setAuthError(''); }} className={`py-2 rounded-lg text-xs font-extrabold transition ${authMode === 'login' ? (darkMode ? 'bg-slate-700 text-white shadow-xs' : 'bg-white text-slate-900 shadow-xs') : 'text-slate-500'}`}>로그인</button>
                  <button type="button" onClick={() => { setAuthMode('signup'); setAuthError(''); }} className={`py-2 rounded-lg text-xs font-extrabold transition ${authMode === 'signup' ? (darkMode ? 'bg-slate-700 text-white shadow-xs' : 'bg-white text-slate-900 shadow-xs') : 'text-slate-500'}`}>회원가입</button>
                </div>
                <form onSubmit={handleAuthSubmit} className="space-y-3.5">
                  {authMode === 'signup' && (
                    <div>
                      <label className="block text-xs font-bold text-slate-400 mb-1">닉네임</label>
                      <div className="relative">
                        <UserPlus className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input type="text" value={authName} onChange={(e) => setAuthName(e.target.value)} placeholder="예: 진원" className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-sm font-medium focus:outline-none focus:border-blue-500 ${inputCls}`} />
                      </div>
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">이메일</label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input type="email" required value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} placeholder="name@example.com" className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-sm font-medium focus:outline-none focus:border-blue-500 ${inputCls}`} />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">비밀번호</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input type="password" required value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} placeholder="6자 이상 입력" className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-sm font-medium focus:outline-none focus:border-blue-500 ${inputCls}`} />
                    </div>
                  </div>
                  {authError && <p className="text-xs font-bold text-rose-500 text-center">{authError}</p>}
                  <button type="submit" disabled={authLoading} className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-extrabold shadow-sm transition mt-2">{authLoading ? '동기화 중...' : authMode === 'login' ? '클라우드 계정 로그인' : '계정 생성하고 클라우드 시작'}</button>
                </form>
              </>
            )}

            <div className={`pt-4 border-t flex items-center justify-center gap-1.5 text-[11px] font-medium ${darkMode ? 'border-slate-800 text-slate-400' : 'border-slate-100 text-slate-500'}`}>
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>모든 기록은 암호화된 클라우드 DB에 계정별로 안전하게 보호됩니다.</span>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // ============================================================================
  // 메인 앱 화면 렌더링
  // ============================================================================
  const selectedExerciseObj = periodPerformedExercises.find((e) => e.id === activeStatsExerciseId) || EXERCISE_LIBRARY.find((e) => e.id === activeStatsExerciseId) || EXERCISE_LIBRARY[0];
  const restProgressPct = restDurationSec > 0 ? Math.max(0, Math.min(100, (restRemainingSec / restDurationSec) * 100)) : 0;

  return (
    <div className={`min-h-screen flex flex-col max-w-xl mx-auto shadow-sm border-x transition-colors ${darkMode ? 'bg-slate-950 text-slate-100 border-slate-800' : 'bg-slate-50 text-slate-900 border-slate-200/70'}`}>
      {/* 상단 브랜드 헤더 */}
      <header className={`sticky top-0 z-30 backdrop-blur-md border-b px-4 pt-3 pb-2.5 transition-colors ${darkMode ? 'bg-slate-900/95 border-slate-800' : 'bg-white/95 border-slate-100'}`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <FitLogLogo size={36} />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className={`text-lg font-extrabold tracking-tight leading-none ${darkMode ? 'text-white' : 'text-slate-900'}`}>FitLog</h1>
                <span className={`inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full ${isCloudSyncing ? (darkMode ? 'bg-amber-950/60 text-amber-300' : 'bg-amber-50 text-amber-600') : (darkMode ? 'bg-emerald-950/60 text-emerald-300' : 'bg-emerald-50 text-emerald-600')}`}>
                  <Cloud className="w-2.5 h-2.5" />{isCloudSyncing ? '동기화 중' : '클라우드'}
                </span>
              </div>
              <p className="text-[11px] font-semibold text-slate-400 mt-1 truncate">오늘의 땀이 내일의 기록이 되다</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button type="button" onClick={() => { setAccountConfirmAction(null); setAuthError(''); setShowAuthModal(true); }} className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border text-xs font-bold transition ${darkMode ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700' : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'}`}>
              <span className="w-4 h-4 rounded-full bg-blue-600 text-white text-[10px] font-extrabold flex items-center justify-center">{currentAccountName.slice(0, 1)}</span>
              <span className="max-w-[68px] truncate">{currentAccountName}</span>
            </button>
            <button type="button" onClick={() => setDarkMode((prev) => !prev)} className={`p-2 rounded-full border transition ${darkMode ? 'border-slate-700 bg-slate-800 text-amber-300 hover:bg-slate-700' : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'}`}>
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div onClick={() => setIsQuoteExpanded((prev) => !prev)} className={`mt-2.5 rounded-xl border px-3 py-2 cursor-pointer transition select-none ${darkMode ? 'bg-slate-800/80 border-slate-700/80 hover:bg-slate-800' : 'bg-gradient-to-r from-slate-50 to-blue-50/40 border-slate-200/80 hover:border-slate-300'}`}>
          <div className="flex items-center justify-between gap-2">
            <p className={`text-[11px] font-medium leading-relaxed ${isQuoteExpanded ? '' : 'truncate'} ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>
              “{ATHLETE_QUOTES[quoteIdx].text}”
              <span className={`ml-1.5 font-extrabold ${darkMode ? 'text-blue-400' : 'text-slate-500'}`}>— {ATHLETE_QUOTES[quoteIdx].author}</span>
            </p>
            <button type="button" onClick={(e) => { e.stopPropagation(); handleNextQuote(); }} className={`p-1 rounded-lg shrink-0 transition ${darkMode ? 'text-slate-400 hover:bg-slate-700 hover:text-white' : 'text-slate-400 hover:bg-white hover:text-slate-700'}`}><RefreshCw className="w-3 h-3" /></button>
          </div>
        </div>
      </header>

      {toastMsg && (
        <div className={`fixed top-20 left-1/2 -translate-x-1/2 z-50 text-xs font-semibold px-4 py-2.5 rounded-full shadow-lg flex items-center gap-2 border ${darkMode ? 'bg-slate-800 text-white border-slate-700' : 'bg-slate-900 text-white border-slate-800'}`}>
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      {shareTargetWorkout && <WorkoutShareModal workout={shareTargetWorkout} userName={currentAccountName} onClose={() => setShareTargetWorkout(null)} onShowToast={showToast} darkMode={darkMode} />}

      {elevationDetailTarget && (
        <HikingElevationDetailModal
          workout={elevationDetailTarget}
          onClose={() => setElevationDetailTarget(null)}
          darkMode={darkMode}
        />
      )}

      {/* 본문 영역 */}
      <main className="flex-1 px-4 pt-4 pb-36 space-y-5">
        {/* TAB 1: 캘린더 */}
        {activeTab === 'calendar' && (
          <>
            <section className={`rounded-2xl border p-4 shadow-xs ${cardCls}`}>
              <div className="flex items-center justify-between mb-3">
                <button type="button" onClick={handlePrevMonth} className={`p-2 rounded-xl transition ${darkMode ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-100 text-slate-600'}`}><ChevronLeft className="w-5 h-5" /></button>
                <div className="flex items-center gap-2">
                  <h2 className={`text-base font-extrabold ${darkMode ? 'text-white' : 'text-slate-800'}`}>{currentMonth.year}년 {currentMonth.month}월</h2>
                  <button type="button" onClick={() => { const [y, m] = TODAY_STR.split('-').map(Number); setCurrentMonth({ year: y, month: m }); setSelectedDate(TODAY_STR); }} className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${darkMode ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>오늘</button>
                </div>
                <button type="button" onClick={handleNextMonth} className={`p-2 rounded-xl transition ${darkMode ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-100 text-slate-600'}`}><ChevronRight className="w-5 h-5" /></button>
              </div>

              <div className="grid grid-cols-7 text-center text-[11px] font-bold text-slate-400 pb-2">
                <span className="text-rose-400">일</span><span>월</span><span>화</span><span>수</span><span>목</span><span>금</span><span className="text-blue-400">토</span>
              </div>

              <div className="grid grid-cols-7 gap-y-1">
                {calendarDays.map((cell, idx) => {
                  if (!cell) return <div key={`empty-${idx}`} className="h-12" />;
                  const isSelected = cell.dateStr === selectedDate;
                  const isToday = cell.dateStr === TODAY_STR;
                  const sportsOnDay = [...new Set(cell.workouts.map((w) => w.sport))];
                  return (
                    <button
                      key={cell.dateStr}
                      type="button"
                      onClick={() => setSelectedDate(cell.dateStr)}
                      className={`h-12 rounded-xl flex flex-col items-center justify-center relative transition ${
                        isSelected
                          ? darkMode ? 'bg-blue-600 text-white font-bold shadow-xs' : 'bg-slate-900 text-white font-bold shadow-xs'
                          : isToday
                          ? darkMode ? 'bg-blue-950/60 text-blue-300 font-bold' : 'bg-blue-50/80 text-blue-700 font-bold'
                          : darkMode ? 'hover:bg-slate-800 text-slate-300 font-medium' : 'hover:bg-slate-50 text-slate-700 font-medium'
                      }`}
                    >
                      <span className="text-xs">{cell.day}</span>
                      <div className="flex items-center gap-1 mt-1 h-1.5">
                        {sportsOnDay.map((sp) => <span key={sp} className={`w-1.5 h-1.5 rounded-full ${SPORT_META[sp]?.dotColor || 'bg-slate-400'}`} />)}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className={`mt-3 pt-2.5 border-t flex items-center justify-center gap-4 text-[11px] font-semibold ${darkMode ? 'border-slate-800 text-slate-400' : 'border-slate-100 text-slate-500'}`}>
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-500" /> 헬스</span>
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500" /> 골프</span>
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-orange-500" /> 하이킹</span>
              </div>
            </section>

            <section className="space-y-3">
              <div className="flex items-center justify-between px-0.5">
                <div>
                  <h3 className={`text-base font-extrabold ${darkMode ? 'text-white' : 'text-slate-900'}`}>{formatDateKorean(selectedDate)}</h3>
                  <p className="text-xs text-slate-400 font-medium">{selectedDayWorkouts.length > 0 ? `총 ${selectedDayWorkouts.length}건의 운동 기록이 있습니다` : '기록된 운동이 없습니다'}</p>
                </div>
                <button type="button" onClick={() => handleStartNewLogForDate(selectedDate)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition"><Plus className="w-4 h-4" />운동 기록</button>
              </div>

              {selectedDayWorkouts.length === 0 ? (
                <div className={`rounded-2xl border border-dashed p-8 text-center space-y-2 ${darkMode ? 'bg-slate-900/60 border-slate-800' : 'bg-white border-slate-200'}`}>
                  <p className={`text-sm font-bold ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>이 날짜에는 아직 운동 기록이 없어요.</p>
                  <p className="text-xs text-slate-400">상단의 &apos;운동 기록&apos; 버튼을 눌러 헬스, 골프, 하이킹을 기록해 보세요.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedDayWorkouts.map((workout) => {
                    const meta = SPORT_META[workout.sport];
                    const isExpanded = !!expandedWorkoutIds[workout.id];
                    const holeSum = workout.sport === 'golf' ? summarizeHoleScores(workout.holeScores) : null;
                    const hikingGhost = workout.sport === 'hiking' ? getHikingGhostComparison(workout.course, workouts, workout.id, workout.date) : null;
                    const golfGhost = workout.sport === 'golf' ? getGolfVenueGhostComparison(workout.venue, workout.golfType, workouts, workout.id, workout.date) : null;

                    return (
                      <div key={workout.id} className={`rounded-2xl border p-4 shadow-xs space-y-3 ${cardCls}`}>
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className={`text-[11px] font-extrabold px-2 py-0.5 rounded-md border ${darkMode ? meta.badgeDark : meta.badgeBg}`}>{meta.label}</span>
                              {workout.sport === 'fitness' && <span className="text-xs font-bold text-slate-400">{workout.routineName}{getFitnessBodyPartsSummary(workout) ? ` (${getFitnessBodyPartsSummary(workout)})` : ''}</span>}
                              {workout.sport === 'golf' && <span className="text-xs font-bold text-slate-400">{workout.golfType === 'field' ? '필드 라운드' : workout.golfType === 'screen' ? '스크린 골프' : '연습장'}</span>}
                            </div>
                            {workout.sport === 'fitness' && <h4 className={`text-base font-extrabold ${darkMode ? 'text-white' : 'text-slate-900'}`}>총 {workout.duration || 0}분 · 볼륨 {calcFitnessTotalVolume(workout).toLocaleString()}kg</h4>}
                            {workout.sport === 'golf' && (
                              <div>
                                <h4 className={`text-base font-extrabold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                                  {workout.venue} · {workout.golfType === 'field' || workout.golfType === 'screen' ? `${workout.score}타` : `${workout.duration || 0}분 / ${workout.ballsCount || 0}구`}
                                  {holeSum && <span className="text-xs font-bold text-emerald-500 ml-1.5">(전반 {holeSum.outSum} / 후반 {holeSum.inSum})</span>}
                                </h4>
                                {(workout.outCourse || workout.inCourse) && (
                                  <p className="text-[11px] font-bold text-emerald-500 mt-0.5">
                                    코스: {[workout.outCourse && `전반 ${workout.outCourse}`, workout.inCourse && `후반 ${workout.inCourse}`].filter(Boolean).join(' · ')}
                                  </p>
                                )}
                              </div>
                            )}
                            {workout.sport === 'hiking' && <h4 className={`text-base font-extrabold ${darkMode ? 'text-white' : 'text-slate-900'}`}>{workout.course} · {workout.distance || 0}km · 최고 고도 {getHikingPeakElevation(workout)}m</h4>}
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button type="button" onClick={() => setShareTargetWorkout(workout)} className={`p-1.5 rounded-lg transition ${darkMode ? 'text-slate-400 hover:text-emerald-400 hover:bg-slate-800' : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50'}`}><Share2 className="w-4 h-4" /></button>
                            <button type="button" onClick={() => handleEditWorkout(workout)} className={`p-1.5 rounded-lg transition ${darkMode ? 'text-slate-400 hover:text-blue-400 hover:bg-slate-800' : 'text-slate-400 hover:text-blue-600 hover:bg-blue-50'}`}><Edit3 className="w-4 h-4" /></button>
                            <button type="button" onClick={() => handleDeleteWorkout(workout.id)} className={`p-1.5 rounded-lg transition ${darkMode ? 'text-slate-400 hover:text-rose-400 hover:bg-slate-800' : 'text-slate-400 hover:text-rose-500 hover:bg-rose-50'}`}><Trash2 className="w-4 h-4" /></button>
                          </div>
                        </div>

                        {workout.sport === 'hiking' && hikingGhost && (
                          <div className={`rounded-xl px-3 py-2 border text-[11px] font-bold flex items-center justify-between ${darkMode ? 'bg-orange-950/30 border-orange-800/70 text-orange-200' : 'bg-orange-50/70 border-orange-200/80 text-orange-900'}`}>
                            <span>
                              이전 방문({formatShortDate(hikingGhost.lastDate)}) 대비{' '}
                              {Number(workout.duration) - hikingGhost.lastDuration === 0
                                ? '동일 소요 시간'
                                : Number(workout.duration) < hikingGhost.lastDuration
                                ? `${hikingGhost.lastDuration - Number(workout.duration)}분 단축`
                                : `${Number(workout.duration) - hikingGhost.lastDuration}분 더 소요`}
                            </span>
                            <span className="text-orange-500">코스 최고 {hikingGhost.bestDuration}분</span>
                          </div>
                        )}

                        {workout.sport === 'golf' && golfGhost && (
                          <div className={`rounded-xl px-3 py-2 border text-[11px] font-bold flex items-center justify-between ${darkMode ? 'bg-emerald-950/30 border-emerald-800/70 text-emerald-200' : 'bg-emerald-50/70 border-emerald-200/80 text-emerald-900'}`}>
                            <span>
                              직전({formatShortDate(golfGhost.lastDate)} · {golfGhost.lastScore}타) 대비{' '}
                              {Number(workout.score) === golfGhost.lastScore
                                ? '동타'
                                : Number(workout.score) < golfGhost.lastScore
                                ? `${golfGhost.lastScore - Number(workout.score)}타 향상`
                                : `+${Number(workout.score) - golfGhost.lastScore}타`}
                            </span>
                            <span className="text-emerald-500">구장 베스트 {golfGhost.bestScore}타</span>
                          </div>
                        )}

                        {workout.sport === 'golf' && holeSum && (
                          <div className="pt-0.5">
                            <button
                              type="button"
                              onClick={() => setExpandedWorkoutIds((prev) => ({ ...prev, [workout.id]: !prev[workout.id] }))}
                              className="inline-flex items-center gap-1 text-xs font-bold text-emerald-500 hover:text-emerald-400"
                            >
                              {isExpanded ? <>18홀 스코어카드 접기 <ChevronUp className="w-3.5 h-3.5" /></> : <>18홀 스코어카드 보기 (버디 {holeSum.birdieOrBetter} · 파 {holeSum.parCount}) <ChevronDown className="w-3.5 h-3.5" /></>}
                            </button>
                            {isExpanded && (
                              <div className={`mt-2 rounded-xl p-2.5 border space-y-2 text-[11px] ${subSurfaceCls}`}>
                                <div className="grid grid-cols-9 gap-1 text-center">
                                  {workout.holeScores.slice(0, 9).map((sc, idx) => (
                                    <div key={idx} className={`rounded p-1 border ${darkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}>
                                      <div className="text-[9px] text-slate-400">{idx + 1}H</div>
                                      <div className="font-extrabold">{sc || '-'}</div>
                                    </div>
                                  ))}
                                </div>
                                <div className="grid grid-cols-9 gap-1 text-center">
                                  {workout.holeScores.slice(9, 18).map((sc, idx) => (
                                    <div key={idx + 9} className={`rounded p-1 border ${darkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}>
                                      <div className="text-[9px] text-slate-400">{idx + 10}H</div>
                                      <div className="font-extrabold">{sc || '-'}</div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {workout.sport === 'hiking' && (
                          <div className="space-y-2.5">
                            <GpsRouteMapCanvas track={workout.gpsTrack} height={150} darkMode={darkMode} />
                            <HikingElevationChart
                              track={workout.gpsTrack}
                              elevationGain={workout.elevationGain}
                              darkCard={darkMode}
                              onOpenDetail={() => setElevationDetailTarget(workout)}
                            />
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 font-medium">
                          {(workout.sport === 'fitness' || workout.sport === 'hiking') && workout.startTime && workout.endTime && (
                            <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{workout.startTime} ~ {workout.endTime} ({workout.duration}분)</span>
                          )}
                          {workout.sport === 'hiking' && !workout.startTime && <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" />소요 {workout.duration}분</span>}
                          {((workout.sport === 'golf' && workout.golfType === 'field') || workout.sport === 'hiking') && workout.weather && (
                            <span className="inline-flex items-center gap-1"><Sun className="w-3.5 h-3.5 text-amber-500" />{workout.weather.condition} {workout.weather.temp}°C · 바람 {workout.weather.wind}m/s</span>
                          )}
                        </div>

                        {((workout.sport === 'golf' && (workout.golfType === 'field' || workout.golfType === 'screen')) || workout.sport === 'hiking') && Array.isArray(workout.companions) && workout.companions.length > 0 && (
                          <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400"><Users className="w-3.5 h-3.5" />동반자:</span>
                            {workout.companions.map((person, pIdx) => (
                              <span key={pIdx} className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${workout.sport === 'hiking' ? (darkMode ? 'bg-orange-950/60 text-orange-300 border-orange-800' : 'bg-orange-50 text-orange-700 border-orange-200/80') : (darkMode ? 'bg-emerald-950/60 text-emerald-300 border-emerald-800' : 'bg-emerald-50 text-emerald-700 border-emerald-200/80')}`}>{person}</span>
                            ))}
                          </div>
                        )}

                        {workout.sport === 'fitness' && workout.exercises && (
                          <div className="pt-1">
                            <button type="button" onClick={() => setExpandedWorkoutIds((prev) => ({ ...prev, [workout.id]: !prev[workout.id] }))} className="inline-flex items-center gap-1 text-xs font-bold text-blue-500 hover:text-blue-400">
                              {isExpanded ? <>세부 세트 접기 <ChevronUp className="w-3.5 h-3.5" /></> : <>세부 세트 보기 ({workout.exercises.length}종목) <ChevronDown className="w-3.5 h-3.5" /></>}
                            </button>
                            {isExpanded && (
                              <div className={`mt-2.5 space-y-2 rounded-xl p-3 border ${subSurfaceCls}`}>
                                {workout.exercises.map((ex, i) => (
                                  <div key={i} className="text-xs">
                                    <div className={`font-bold ${darkMode ? 'text-slate-100' : 'text-slate-800'}`}>{ex.name} <span className="text-[11px] font-medium text-slate-400">({ex.part})</span></div>
                                    <div className="flex flex-wrap gap-1.5 mt-1">
                                      {ex.sets.map((s, si) => (
                                        <span key={si} className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${darkMode ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600'}`}>
                                          {ex.type === 'weight' ? `${si + 1}세트: ${s.weight}kg × ${s.reps}회` : `${s.minutes}분`}
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        {workout.memo && <p className={`text-xs rounded-xl px-3 py-2 border leading-relaxed ${darkMode ? 'text-slate-300 bg-slate-800/70 border-slate-700/80' : 'text-slate-600 bg-slate-50/90 border-slate-100'}`}>{workout.memo}</p>}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}

        {/* TAB 2: 기록하기 */}
        {activeTab === 'log' && (
          <div className="space-y-4">
            <div className={`rounded-2xl border p-3.5 shadow-xs space-y-3 ${cardCls}`}>
              <div className="flex items-center justify-between gap-2">
                <span className={`text-xs font-extrabold shrink-0 ${darkMode ? 'text-slate-200' : 'text-slate-700'}`}>운동 날짜</span>
                <div className="relative">
                  <button type="button" onClick={() => { const [y, m] = selectedDate.split('-').map(Number); setLogPickerMonth({ year: y, month: m }); setIsLogDatePickerOpen((prev) => !prev); }} className={`inline-flex items-center gap-2 text-xs font-extrabold border rounded-xl px-3 py-1.5 transition ${subSurfaceCls}`}>
                    <CalendarIcon className="w-3.5 h-3.5 text-blue-500" />
                    <span>{formatDateKorean(selectedDate)}</span>
                  </button>

                  {isLogDatePickerOpen && (
                    <div className={`absolute right-0 mt-2 w-72 rounded-2xl border shadow-xl p-3.5 z-40 ${cardCls}`}>
                      <div className="flex items-center justify-between mb-2">
                        <button type="button" onClick={() => setLogPickerMonth((prev) => prev.month === 1 ? { year: prev.year - 1, month: 12 } : { year: prev.year, month: prev.month - 1 })} className="p-1 rounded-lg hover:bg-slate-800/40 text-slate-400"><ChevronLeft className="w-4 h-4" /></button>
                        <span className="text-xs font-extrabold">{logPickerMonth.year}년 {logPickerMonth.month}월</span>
                        <button type="button" onClick={() => setLogPickerMonth((prev) => prev.month === 12 ? { year: prev.year + 1, month: 1 } : { year: prev.year, month: prev.month + 1 })} className="p-1 rounded-lg hover:bg-slate-800/40 text-slate-400"><ChevronRight className="w-4 h-4" /></button>
                      </div>
                      <div className="grid grid-cols-7 text-center text-[10px] font-bold text-slate-400 pb-1">
                        <span className="text-rose-400">일</span><span>월</span><span>화</span><span>수</span><span>목</span><span>금</span><span className="text-blue-400">토</span>
                      </div>
                      <div className="grid grid-cols-7 gap-1">
                        {logPickerDays.map((cell, i) => {
                          if (!cell) return <div key={`lp-${i}`} className="h-7" />;
                          const isSel = cell.dateStr === selectedDate;
                          return <button key={cell.dateStr} type="button" onClick={() => { setSelectedDate(cell.dateStr); setIsLogDatePickerOpen(false); }} className={`h-7 rounded-lg text-[11px] font-bold transition ${isSel ? 'bg-blue-600 text-white' : darkMode ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-100 text-slate-700'}`}>{cell.day}</button>;
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {['fitness', 'golf', 'hiking'].map((sp) => {
                  const m = SPORT_META[sp];
                  const active = logSport === sp;
                  return (
                    <button key={sp} type="button" onClick={() => handleSelectSportTab(sp)} className={`py-2.5 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${active ? m.activeBg : darkMode ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                      {sp === 'fitness' && <Dumbbell className="w-3.5 h-3.5" />}
                      {sp === 'golf' && <Flag className="w-3.5 h-3.5" />}
                      {sp === 'hiking' && <Mountain className="w-3.5 h-3.5" />}
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2-A. 헬스 입력 폼 */}
            {logSport === 'fitness' && (
              <div className="space-y-4">
                <div className="bg-slate-900 text-white rounded-2xl p-4 border border-slate-800 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-bold text-slate-400">총 운동 시간</span>
                      <div className="text-2xl font-extrabold tracking-tight mt-0.5">{formatSeconds(workoutElapsedSec)}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      {!workoutStartEpochMs ? (
                        <button
                          type="button"
                          onClick={() => {
                            if (!workoutStartTime) setWorkoutStartTime(getCurrentHHMM());
                            setWorkoutStartEpochMs(Date.now());
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-extrabold transition"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" /> 운동 시작
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setWorkoutElapsedBaseSec((prev) => prev + Math.max(0, Math.floor((Date.now() - workoutStartEpochMs) / 1000)));
                            setWorkoutStartEpochMs(null);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-xs font-extrabold transition"
                        >
                          <Square className="w-3.5 h-3.5 fill-current" /> 일시정지
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-slate-800 flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <Timer className="w-4 h-4 text-blue-400" />
                      <span className="text-xs font-bold text-slate-300">세트 후 휴식 타이머</span>
                      <button type="button" onClick={() => setRestTimerEnabled((prev) => !prev)} className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full transition ${restTimerEnabled ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400'}`}>{restTimerEnabled ? 'ON' : 'OFF'}</button>
                    </div>

                    {restTimerEnabled && (
                      <div className="flex items-center gap-1">
                        {[30, 60, 90, 120, 180].map((sec) => (
                          <button
                            key={sec}
                            type="button"
                            onClick={() => {
                              setRestDurationSec(sec);
                              if (isRestRunning) {
                                setRestRemainingSec(sec);
                                setRestEndEpochMs(Date.now() + sec * 1000);
                              }
                            }}
                            className={`text-[10px] font-bold px-2 py-1 rounded-lg transition ${restDurationSec === sec ? 'bg-blue-500 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                          >
                            {sec >= 60 ? `${sec / 60}분` : `${sec}초`}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* 루틴 선택 */}
                <div className={`rounded-2xl border p-4 shadow-xs space-y-3 ${cardCls}`}>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className={`text-xs font-extrabold ${darkMode ? 'text-slate-200' : 'text-slate-700'}`}>루틴 불러오기</span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {isCurrentRoutineModified && activeRoutineId && (
                        <button type="button" onClick={handleOverwriteActiveRoutine} className={`inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-lg border transition ${darkMode ? 'bg-amber-950/60 text-amber-300 border-amber-800' : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'}`}><BookmarkCheck className="w-3.5 h-3.5" /> 기본 구성 덮어쓰기</button>
                      )}
                      <button type="button" onClick={() => setIsSaveRoutineModalOpen(true)} className={`inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-lg transition ${darkMode ? 'bg-blue-950/60 text-blue-300 hover:bg-blue-900/60' : 'bg-blue-50 text-blue-600 hover:bg-blue-100'}`}><Plus className="w-3 h-3" /> 새 루틴 저장</button>
                    </div>
                  </div>

                  {routines.length === 0 ? (
                    <div className="flex items-center justify-between gap-2 py-1">
                      <span className="text-xs text-slate-400">저장된 루틴이 없습니다.</span>
                      <button type="button" onClick={handleRestoreDefaultRoutines} className="text-xs font-extrabold text-blue-500 hover:underline">기본 루틴 복원</button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {routines.map((rt) => {
                        const active = activeRoutineId === rt.id;
                        const menuOpen = openRoutineMenuId === rt.id;
                        return (
                          <div key={rt.id} className="relative">
                            <div
                              onClick={() => {
                                handleApplyRoutine(rt);
                                setOpenRoutineMenuId(null);
                              }}
                              className={`cursor-pointer select-none inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1.5 rounded-xl border text-xs font-bold transition ${
                                active
                                  ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                                  : darkMode
                                  ? 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              <span>{rt.name}</span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOpenRoutineMenuId((prev) => (prev === rt.id ? null : rt.id));
                                }}
                                aria-label="루틴 관리"
                                className={`p-0.5 rounded-md transition ${
                                  active
                                    ? 'text-blue-100 hover:bg-blue-500 hover:text-white'
                                    : darkMode
                                    ? 'text-slate-400 hover:bg-slate-600 hover:text-white'
                                    : 'text-slate-400 hover:bg-slate-200 hover:text-slate-700'
                                }`}
                              >
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                                  <circle cx="12" cy="5" r="2.2" />
                                  <circle cx="12" cy="12" r="2.2" />
                                  <circle cx="12" cy="19" r="2.2" />
                                </svg>
                              </button>
                            </div>

                            {menuOpen && (
                              <div
                                onClick={(e) => e.stopPropagation()}
                                className={`absolute left-0 mt-1.5 w-28 rounded-xl border shadow-lg z-30 py-1 text-xs font-bold ${cardCls}`}
                              >
                                <button
                                  type="button"
                                  onClick={() => handleOpenRenameRoutine(rt)}
                                  className={`w-full px-3 py-2 text-left flex items-center gap-1.5 transition ${
                                    darkMode ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-50 text-slate-700'
                                  }`}
                                >
                                  <Edit3 className="w-3.5 h-3.5 text-blue-500" />
                                  이름 수정
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenRoutineMenuId(null);
                                    handleDeleteCustomRoutine(rt.id);
                                  }}
                                  className={`w-full px-3 py-2 text-left flex items-center gap-1.5 text-rose-500 transition ${
                                    darkMode ? 'hover:bg-slate-800' : 'hover:bg-rose-50'
                                  }`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  삭제
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 운동 종목 리스트 */}
                <div className="space-y-3">
                  {fitnessExercises.map((ex, exIdx) => {
                    const prevInfo = getPreviousExerciseStats(ex.id, workouts, selectedDate);
                    return (
                      <div key={`${ex.id}-${exIdx}`} className={`rounded-2xl border p-4 shadow-xs space-y-3 ${cardCls}`}>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded ${darkMode ? 'bg-blue-950/80 text-blue-300' : 'bg-blue-50 text-blue-600'}`}>{ex.part}</span>
                              <h4 className="text-sm font-extrabold">{ex.name}</h4>
                            </div>
                            {prevInfo && <p className="text-[11px] font-semibold text-slate-400 mt-0.5">{prevInfo.label}</p>}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button type="button" onClick={() => handleMoveExercise(exIdx, -1)} disabled={exIdx === 0} className={`p-1 rounded-lg disabled:opacity-30 ${darkMode ? 'text-slate-400 hover:bg-slate-800' : 'text-slate-400 hover:bg-slate-100'}`}><ArrowUp className="w-3.5 h-3.5" /></button>
                            <button type="button" onClick={() => handleMoveExercise(exIdx, 1)} disabled={exIdx === fitnessExercises.length - 1} className={`p-1 rounded-lg disabled:opacity-30 ${darkMode ? 'text-slate-400 hover:bg-slate-800' : 'text-slate-400 hover:bg-slate-100'}`}><ArrowDown className="w-3.5 h-3.5" /></button>
                            <button type="button" onClick={() => handleRemoveExercise(exIdx)} className={`p-1 rounded-lg ${darkMode ? 'text-slate-400 hover:text-rose-400 hover:bg-slate-800' : 'text-slate-400 hover:text-rose-500 hover:bg-rose-50'}`}><Trash2 className="w-3.5 h-3.5" /></button>
                          </div>
                        </div>

                        <div className="space-y-2">
                          {ex.sets.map((s, setIdx) => {
                            const isWeightActive = numpadTarget?.exIdx === exIdx && numpadTarget?.setIdx === setIdx && numpadTarget?.field === 'weight';
                            const isRepsActive = numpadTarget?.exIdx === exIdx && numpadTarget?.setIdx === setIdx && numpadTarget?.field === 'reps';
                            const isMinsActive = numpadTarget?.exIdx === exIdx && numpadTarget?.setIdx === setIdx && numpadTarget?.field === 'minutes';
                            return (
                              <div key={s.id} className="flex items-center gap-1.5 w-full">
                                <span className="w-5 text-center text-xs font-extrabold text-slate-400 shrink-0">{setIdx + 1}</span>
                                {ex.type === 'weight' ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => openSetNumpad(exIdx, setIdx, 'weight', `${ex.name} · ${setIdx + 1}세트 무게`, 'kg', 2.5, 0)}
                                      className={`min-w-0 flex-1 h-9 flex items-center justify-end border rounded-xl px-2.5 transition ${
                                        isWeightActive
                                          ? 'border-blue-500 bg-blue-500/10'
                                          : inputCls
                                      }`}
                                    >
                                      <span className="text-xs font-extrabold truncate">{s.weight}</span>
                                      <span className="text-[11px] font-bold text-slate-400 ml-1 shrink-0">kg</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => openSetNumpad(exIdx, setIdx, 'reps', `${ex.name} · ${setIdx + 1}세트 횟수`, '회', 1, 1)}
                                      className={`min-w-0 flex-1 h-9 flex items-center justify-end border rounded-xl px-2.5 transition ${
                                        isRepsActive
                                          ? 'border-blue-500 bg-blue-500/10'
                                          : inputCls
                                      }`}
                                    >
                                      <span className="text-xs font-extrabold truncate">{s.reps}</span>
                                      <span className="text-[11px] font-bold text-slate-400 ml-1 shrink-0">회</span>
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => openSetNumpad(exIdx, setIdx, 'minutes', `${ex.name} · 운동 시간`, '분', 5, 1)}
                                    className={`min-w-0 flex-1 h-9 flex items-center justify-end border rounded-xl px-3 transition ${
                                      isMinsActive
                                        ? 'border-blue-500 bg-blue-500/10'
                                        : inputCls
                                    }`}
                                  >
                                    <span className="text-xs font-extrabold truncate">{s.minutes}</span>
                                    <span className="text-[11px] font-bold text-slate-400 ml-1 shrink-0">분</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleToggleSetComplete(exIdx, setIdx)}
                                  className={`w-8 h-9 rounded-xl flex items-center justify-center border transition shrink-0 ${
                                    s.completed
                                      ? 'bg-blue-600 border-blue-600 text-white'
                                      : darkMode
                                      ? 'bg-slate-800 border-slate-700 text-slate-400 hover:border-blue-500'
                                      : 'bg-white border-slate-200 text-slate-300 hover:border-blue-400'
                                  }`}
                                >
                                  <Check className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  disabled={ex.sets.length <= 1}
                                  onClick={() => handleRemoveSet(exIdx, setIdx)}
                                  className={`w-6 h-9 flex items-center justify-center shrink-0 transition ${
                                    ex.sets.length <= 1
                                      ? 'opacity-25 cursor-default text-slate-400'
                                      : 'text-slate-400 hover:text-rose-500'
                                  }`}
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            );
                          })}
                        </div>

                        <button type="button" onClick={() => handleAddSet(exIdx)} className={`w-full py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition ${darkMode ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-50 hover:bg-slate-100 text-slate-600'}`}><Plus className="w-3.5 h-3.5" /> 세트 추가</button>
                      </div>
                    );
                  })}

                  <button type="button" onClick={() => { setShowMoreExercises(false); setExerciseSearch(''); setIsAddExerciseOpen(true); }} className={`w-full py-3.5 rounded-2xl border-2 border-dashed text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${darkMode ? 'border-blue-800 bg-blue-950/30 hover:bg-blue-950/50 text-blue-300' : 'border-blue-200 bg-blue-50/40 hover:bg-blue-50 text-blue-600'}`}><PlusCircle className="w-4 h-4" /> 운동 종목 추가하기</button>
                </div>

                <div className={`rounded-2xl border p-4 shadow-xs space-y-2 ${cardCls}`}>
                  <label className={`text-xs font-extrabold ${darkMode ? 'text-slate-200' : 'text-slate-700'}`}>오늘의 운동 메모</label>
                  <textarea rows={2} value={fitnessMemo} onChange={(e) => setFitnessMemo(e.target.value)} placeholder="컨디션, 자극 부위, 다음 목표 등을 자유롭게 적어보세요." className={`w-full rounded-xl border px-3 py-2 text-xs font-medium focus:outline-none focus:border-blue-500 ${inputCls}`} />
                </div>
              </div>
            )}

            {/* 2-B. 골프 입력 폼 */}
            {logSport === 'golf' && (
              <div className={`rounded-2xl border p-4 shadow-xs space-y-4 ${cardCls}`}>
                <div>
                  <label className={`block text-xs font-extrabold mb-2 ${darkMode ? 'text-slate-200' : 'text-slate-700'}`}>골프 유형</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[{ id: 'field', label: '필드 라운드' }, { id: 'screen', label: '스크린 골프' }, { id: 'range', label: '골프 연습장' }].map((t) => (
                      <button key={t.id} type="button" onClick={() => handleChangeGolfType(t.id)} className={`py-2 rounded-xl border text-xs font-extrabold transition ${golfType === t.id ? 'bg-emerald-600 text-white border-emerald-600' : darkMode ? 'bg-slate-800 text-slate-300 border-slate-700' : 'bg-slate-50 text-slate-600 border-slate-200'}`}>{t.label}</button>
                    ))}
                  </div>
                </div>

                <div className="relative">
                  <label className={`block text-xs font-extrabold mb-1.5 ${darkMode ? 'text-slate-200' : 'text-slate-700'}`}>
                    {golfType === 'range' ? '연습장 이름' : '골프장 이름'}
                  </label>
                  <div className="relative flex items-center">
                    <input
                      type="text"
                      value={golfVenue}
                      onFocus={() => setIsGolfVenueFocused(true)}
                      onBlur={() => setTimeout(() => setIsGolfVenueFocused(false), 180)}
                      onChange={(e) => setGolfVenue(e.target.value)}
                      placeholder={
                        golfType === 'range'
                          ? '예: GDR 아카데미 강남점, 쇼골프'
                          : golfType === 'screen'
                          ? '예: 골프존파크 역삼점, 카카오VX'
                          : '예: 레이크사이드 CC, 남서울 CC'
                      }
                      className={`w-full rounded-xl border pl-3.5 ${golfType === 'field' || golfType === 'screen' ? 'pr-11' : 'pr-3.5'} py-2.5 text-xs font-bold focus:outline-none focus:border-emerald-500 ${inputCls}`}
                    />

                    {(golfType === 'field' || golfType === 'screen') && (
                      <div className="absolute right-1.5">
                        <button
                          type="button"
                          onClick={() => setIsVenueMenuOpen((prev) => !prev)}
                          aria-label="코스명 입력 옵션"
                          className={`p-1.5 rounded-lg transition ${
                            isCourseInputExpanded || isVenueMenuOpen
                              ? 'text-emerald-500 bg-emerald-500/10'
                              : 'text-slate-400 hover:bg-slate-500/10'
                          }`}
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>

                        {isVenueMenuOpen && (
                          <div className={`absolute right-0 mt-1 w-40 rounded-xl border shadow-xl py-1 z-30 ${cardCls}`}>
                            <button
                              type="button"
                              onClick={() => {
                                setIsCourseInputExpanded((prev) => !prev);
                                setIsVenueMenuOpen(false);
                              }}
                              className={`w-full px-3 py-2 text-left text-xs font-extrabold flex items-center justify-between transition ${
                                darkMode ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-50 text-slate-700'
                              }`}
                            >
                              <span>{isCourseInputExpanded ? '코스명 입력 닫기' : '전반·후반 코스명'}</span>
                              {isCourseInputExpanded ? <ChevronUp className="w-3.5 h-3.5 text-emerald-500" /> : <ChevronDown className="w-3.5 h-3.5 text-emerald-500" />}
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {isGolfVenueFocused && golfVenueSuggestions.length > 0 && (
                    <div className={`absolute left-0 right-0 mt-1 rounded-xl border shadow-lg z-20 overflow-hidden ${cardCls}`}>
                      {golfVenueSuggestions.map((item, idx) => (
                        <button key={idx} type="button" onClick={() => { setGolfVenue(item.name); setIsGolfVenueFocused(false); }} className={`w-full px-3.5 py-2 text-left text-xs flex items-center justify-between border-b last:border-0 ${darkMode ? 'border-slate-800 hover:bg-slate-800' : 'border-slate-50 hover:bg-emerald-50'}`}>
                          <span className="font-bold">{item.name}</span>
                          <span className="text-[11px] text-slate-400">{item.region}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  {recentGolfVenues.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {recentGolfVenues.slice(0, 4).map((v) => (
                        <button key={v} type="button" onClick={() => setGolfVenue(v)} className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${darkMode ? 'bg-emerald-950/60 text-emerald-300 border-emerald-800' : 'bg-emerald-50 text-emerald-700 border-emerald-200/80'}`}>{v}</button>
                      ))}
                    </div>
                  )}
                </div>

                {(golfType === 'field' || golfType === 'screen') && isCourseInputExpanded && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">전반 코스명</label>
                      <input type="text" value={golfOutCourse} onChange={(e) => setGolfOutCourse(e.target.value)} placeholder="예: 레이크, 동코스" className={`w-full rounded-xl border px-3 py-2 text-xs font-bold focus:outline-none focus:border-emerald-500 ${inputCls}`} />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">후반 코스명</label>
                      <input type="text" value={golfInCourse} onChange={(e) => setGolfInCourse(e.target.value)} placeholder="예: 힐, 서코스" className={`w-full rounded-xl border px-3 py-2 text-xs font-bold focus:outline-none focus:border-emerald-500 ${inputCls}`} />
                    </div>
                  </div>
                )}

                {currentGolfGhost && (
                  <div className={`rounded-xl border px-3.5 py-2.5 text-xs space-y-1 ${darkMode ? 'bg-slate-800/80 border-emerald-800/60' : 'bg-emerald-50/40 border-emerald-200'}`}>
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-emerald-500 inline-flex items-center gap-1">
                        <Award className="w-3.5 h-3.5" /> 이 구장 과거 기록 ({currentGolfGhost.visitCount}회 방문)
                      </span>
                      <span className="text-[11px] font-bold text-slate-400">최근 {formatShortDate(currentGolfGhost.lastDate)}</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span>직전 라운드: <strong>{currentGolfGhost.lastScore}타</strong></span>
                      <span>구장 평균: <strong>{currentGolfGhost.avgScore}타</strong></span>
                      <span className="text-emerald-500">베스트: <strong>{currentGolfGhost.bestScore}타</strong></span>
                    </div>
                  </div>
                )}

                {golfType === 'field' && (
                  <div className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between ${darkMode ? 'bg-emerald-950/40 border-emerald-800/70' : 'bg-emerald-50/70 border-emerald-200/80'}`}>
                    <div className="flex items-center gap-2">
                      {outdoorWeather.icon === 'rain' ? <CloudRain className="w-4 h-4 text-blue-400" /> : <Sun className="w-4 h-4 text-amber-500" />}
                      <div>
                        <div className={`text-[11px] font-extrabold ${darkMode ? 'text-emerald-200' : 'text-emerald-900'}`}>{golfVenue.trim() || '필드 기준 날씨'}</div>
                        <div className={`text-[11px] font-semibold ${darkMode ? 'text-emerald-300' : 'text-emerald-700'}`}>{outdoorWeather.condition} · 기온 {outdoorWeather.temp}°C</div>
                      </div>
                    </div>
                    <div className={`inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-lg border ${darkMode ? 'bg-slate-900 text-emerald-300 border-emerald-800' : 'bg-white/80 text-emerald-800 border-emerald-200/70'}`}>
                      <Wind className="w-3.5 h-3.5 text-emerald-500" />풍속 {outdoorWeather.wind}m/s
                    </div>
                  </div>
                )}

                {(golfType === 'field' || golfType === 'screen') && (
                  <div>
                    <input ref={smartScoreFileRef} type="file" accept="image/*" onChange={handleSmartScoreFileUpload} className="hidden" />
                    <button
                      type="button"
                      disabled={isSmartScoreScanning}
                      onClick={() => smartScoreFileRef.current?.click()}
                      className={`w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-extrabold transition ${
                        darkMode
                          ? 'bg-emerald-950/60 border-emerald-700 text-emerald-300 hover:bg-emerald-900/60'
                          : 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                      }`}
                    >
                      {isSmartScoreScanning ? (
                        <>
                          <Sparkles className="w-3.5 h-3.5 animate-spin" /> AI 스코어카드 인식 중...
                        </>
                      ) : (
                        <>
                          <Camera className="w-3.5 h-3.5" /> 스코어 카드 AI인식
                        </>
                      )}
                    </button>
                  </div>
                )}

                {golfType === 'field' || golfType === 'screen' ? (
                  <>
                    <div className="space-y-2.5">
                      <label className={`block text-xs font-extrabold ${darkMode ? 'text-slate-200' : 'text-slate-700'}`}>최종 스코어 (타수)</label>
                      <div className="relative flex items-center">
                        <input
                          type="number"
                          value={golfScore}
                          onChange={(e) => setGolfScore(e.target.value)}
                          className={`w-full rounded-xl border pl-3.5 pr-11 py-2.5 text-sm font-extrabold focus:outline-none focus:border-emerald-500 ${inputCls}`}
                        />
                        <div className="absolute right-1.5">
                          <button
                            type="button"
                            onClick={() => setIsScoreMenuOpen((prev) => !prev)}
                            aria-label="스코어 옵션"
                            className={`p-1.5 rounded-lg transition ${
                              isHoleInputExpanded || isScoreMenuOpen
                                ? 'text-emerald-500 bg-emerald-500/10'
                                : 'text-slate-400 hover:bg-slate-500/10'
                            }`}
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>

                          {isScoreMenuOpen && (
                            <div className={`absolute right-0 mt-1 w-40 rounded-xl border shadow-xl py-1 z-30 ${cardCls}`}>
                              <button
                                type="button"
                                onClick={() => {
                                  setIsHoleInputExpanded((prev) => !prev);
                                  setIsScoreMenuOpen(false);
                                }}
                                className={`w-full px-3 py-2 text-left text-xs font-extrabold flex items-center justify-between transition ${
                                  darkMode ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-50 text-slate-700'
                                }`}
                              >
                                <span>{isHoleInputExpanded ? '홀별 상세 입력 닫기' : '홀별 상세 입력'}</span>
                                {isHoleInputExpanded ? <ChevronUp className="w-3.5 h-3.5 text-emerald-500" /> : <ChevronDown className="w-3.5 h-3.5 text-emerald-500" />}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {isHoleInputExpanded && (
                        <div className={`rounded-2xl border p-3.5 space-y-2.5 ${darkMode ? 'bg-slate-800/50 border-slate-700' : 'bg-slate-50/80 border-slate-200/80'}`}>
                          <div className="flex items-center justify-between text-[11px] font-bold">
                            <span className="text-slate-400">
                              {golfOutCourse.trim() ? `전반 (${golfOutCourse.trim()})` : '전반 (1~9H)'} · {golfInCourse.trim() ? `후반 (${golfInCourse.trim()})` : '후반 (10~18H)'}
                            </span>
                            {currentHoleSummary && (
                              <span className="text-emerald-500">
                                전반 {currentHoleSummary.outSum} + 후반 {currentHoleSummary.inSum} = {currentHoleSummary.total}타
                              </span>
                            )}
                          </div>

                          <div className="grid grid-cols-9 gap-1">
                            {Array.from({ length: 9 }).map((_, idx) => (
                              <div key={idx} className="text-center">
                                <div className="text-[9px] font-bold text-slate-400 mb-0.5">{idx + 1}H</div>
                                <input type="number" min="1" max="15" value={golfHoleScores[idx]} onChange={(e) => handleUpdateHoleScore(idx, e.target.value)} placeholder={String(DEFAULT_PAR_18[idx])} className={`w-full text-center py-1.5 rounded-lg border text-xs font-extrabold ${inputCls}`} />
                              </div>
                            ))}
                          </div>

                          <div className="grid grid-cols-9 gap-1">
                            {Array.from({ length: 9 }).map((_, idx) => {
                              const hIdx = idx + 9;
                              return (
                                <div key={hIdx} className="text-center">
                                  <div className="text-[9px] font-bold text-slate-400 mb-0.5">{hIdx + 1}H</div>
                                  <input type="number" min="1" max="15" value={golfHoleScores[hIdx]} onChange={(e) => handleUpdateHoleScore(hIdx, e.target.value)} placeholder={String(DEFAULT_PAR_18[hIdx])} className={`w-full text-center py-1.5 rounded-lg border text-xs font-extrabold ${inputCls}`} />
                                </div>
                              );
                            })}
                          </div>

                          {currentHoleSummary && (
                            <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 pt-0.5">
                              <span>버디 이상 {currentHoleSummary.birdieOrBetter} · 파 {currentHoleSummary.parCount} · 보기 {currentHoleSummary.bogeyCount} · 더블+ {currentHoleSummary.doubleOrWorse}</span>
                              <button type="button" onClick={() => setGolfHoleScores(Array(18).fill(''))} className="text-rose-400 hover:underline">초기화</button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div>
                      <label className={`block text-xs font-extrabold mb-1.5 ${darkMode ? 'text-slate-200' : 'text-slate-700'}`}>함께 친 동반자</label>
                      <div className="flex gap-2">
                        <input type="text" value={companionInput} onChange={(e) => setCompanionInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); const val = companionInput.trim(); if (val && !golfCompanions.includes(val)) setGolfCompanions([...golfCompanions, val]); setCompanionInput(''); } }} placeholder="이름 입력 후 추가" className={`flex-1 rounded-xl border px-3 py-2 text-xs font-bold focus:outline-none focus:border-emerald-500 ${inputCls}`} />
                        <button type="button" onClick={() => { const val = companionInput.trim(); if (val && !golfCompanions.includes(val)) setGolfCompanions([...golfCompanions, val]); setCompanionInput(''); }} className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-extrabold">추가</button>
                      </div>
                      {golfCompanions.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {golfCompanions.map((c, idx) => (
                            <span key={idx} className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full border ${darkMode ? 'bg-emerald-950/60 text-emerald-300 border-emerald-800' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>{c}<button type="button" onClick={() => setGolfCompanions(golfCompanions.filter((_, i) => i !== idx))}><X className="w-3 h-3" /></button></span>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <div><label className={`block text-xs font-extrabold mb-1.5 ${darkMode ? 'text-slate-200' : 'text-slate-700'}`}>연습 시간 (분)</label><input type="number" value={golfDuration} onChange={(e) => setGolfDuration(e.target.value)} className={`w-full rounded-xl border px-3 py-2.5 text-xs font-extrabold ${inputCls}`} /></div>
                    <div><label className={`block text-xs font-extrabold mb-1.5 ${darkMode ? 'text-slate-200' : 'text-slate-700'}`}>연습 볼 수 (구)</label><input type="number" value={golfBallsCount} onChange={(e) => setGolfBallsCount(e.target.value)} className={`w-full rounded-xl border px-3 py-2.5 text-xs font-extrabold ${inputCls}`} /></div>
                  </div>
                )}

                <div>
                  <label className={`block text-xs font-extrabold mb-1.5 ${darkMode ? 'text-slate-200' : 'text-slate-700'}`}>라운드 · 연습 메모</label>
                  <textarea rows={2} value={golfMemo} onChange={(e) => setGolfMemo(e.target.value)} placeholder="드라이버, 아이언 감각이나 복기할 포인트를 기록해 보세요." className={`w-full rounded-xl border px-3 py-2 text-xs font-medium ${inputCls}`} />
                </div>
              </div>
            )}

            {/* 2-C. 하이킹 입력 폼 */}
            {logSport === 'hiking' && (
              <div className="space-y-4">
                <div className="bg-slate-900 text-white rounded-2xl p-4 border border-slate-800 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-bold text-orange-400">GPS 실시간 경로 트래킹</span>
                      <div className="text-2xl font-extrabold tracking-tight mt-0.5">{formatSeconds(gpsElapsedSec)}</div>
                      {gpsStatusText && <p className="text-[11px] text-slate-400 mt-0.5">{gpsStatusText}</p>}
                    </div>
                    <button type="button" onClick={handleToggleGpsTracking} className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-extrabold transition ${isGpsTracking ? 'bg-rose-600 hover:bg-rose-500' : 'bg-orange-500 hover:bg-orange-400'}`}>
                      {isGpsTracking ? <><Square className="w-3.5 h-3.5 fill-current" /> 트래킹 종료</> : <><Navigation className="w-3.5 h-3.5" /> 트래킹 시작</>}
                    </button>
                  </div>
                  <GpsRouteMapCanvas track={gpsTrack} height={140} darkMode />
                </div>

                <div className={`rounded-2xl border p-4 shadow-xs space-y-4 ${cardCls}`}>
                  <div className="relative">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className={`block text-xs font-extrabold ${darkMode ? 'text-slate-200' : 'text-slate-700'}`}>산 / 공원 이름</label>
                      <button
                        type="button"
                        disabled={isDetectingNearbyHiking}
                        onClick={() => detectNearbyHikingLocations(false, false)}
                        className={`inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-lg border transition ${
                          darkMode
                            ? 'bg-orange-950/60 border-orange-800 text-orange-300 hover:bg-orange-900/60'
                            : 'bg-orange-50 border-orange-200 text-orange-700 hover:bg-orange-100'
                        }`}
                      >
                        <MapPin className={`w-3 h-3 ${isDetectingNearbyHiking ? 'animate-bounce' : ''}`} />
                        {isDetectingNearbyHiking ? '위치 탐색 중...' : '내 주변 산·공원 찾기'}
                      </button>
                    </div>

                    <input type="text" value={hikingCourse} onFocus={() => setIsHikingCourseFocused(true)} onBlur={() => setTimeout(() => setIsHikingCourseFocused(false), 180)} onChange={(e) => setHikingCourse(e.target.value)} placeholder="예: 북한산, 아차산, 어린이대공원, 올림픽공원" className={`w-full rounded-xl border px-3.5 py-2.5 text-xs font-bold focus:outline-none focus:border-orange-500 ${inputCls}`} />

                    {isHikingCourseFocused && hikingCourseSuggestions.length > 0 && (
                      <div className={`absolute left-0 right-0 mt-1 rounded-xl border shadow-lg z-20 overflow-hidden ${cardCls}`}>
                        {hikingCourseSuggestions.map((item, idx) => (
                          <button key={idx} type="button" onClick={() => { setHikingCourse(item.name); setHikingDistance(String(item.avgDist)); setHikingElevation(String(item.avgElev)); setIsHikingCourseFocused(false); }} className={`w-full px-3.5 py-2 text-left text-xs flex items-center justify-between border-b last:border-0 ${darkMode ? 'border-slate-800 hover:bg-slate-800' : 'border-slate-50 hover:bg-orange-50'}`}>
                            <span className="font-bold">{item.name}</span>
                            <span className="text-[11px] text-slate-400">{item.region} · {item.avgDist}km</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {nearbyHikingPlaces.length > 0 && (
                      <div className="mt-2.5 space-y-1.5">
                        <div className="text-[10px] font-extrabold text-orange-500 flex items-center gap-1">
                          <MapPin className="w-3 h-3" /> 내 주변 가까운 산 · 공원 (GPS 추천)
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {nearbyHikingPlaces.map((place) => {
                            const isSelected = hikingCourse.trim() === place.name;
                            return (
                              <button
                                key={`near-${place.name}`}
                                type="button"
                                onClick={() => {
                                  setHikingCourse(place.name);
                                  if (place.avgDist) setHikingDistance(String(place.avgDist));
                                  if (place.avgElev) setHikingElevation(String(place.avgElev));
                                }}
                                className={`text-[11px] font-extrabold px-2.5 py-1 rounded-full border transition ${
                                  isSelected
                                    ? 'bg-orange-500 text-white border-orange-500 shadow-xs'
                                    : darkMode
                                    ? 'bg-orange-950/70 text-orange-200 border-orange-700/80 hover:bg-orange-900/70'
                                    : 'bg-orange-100/80 text-orange-800 border-orange-300 hover:bg-orange-200/70'
                                }`}
                              >
                                {place.name} · {place.distKm}km
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {recentHikingCourses.filter((c) => !nearbyHikingPlaces.some((p) => p.name === c)).length > 0 && (
                      <div className="mt-2 space-y-1">
                        {nearbyHikingPlaces.length > 0 && (
                          <div className="text-[10px] font-bold text-slate-400">최근 방문한 곳</div>
                        )}
                        <div className="flex flex-wrap gap-1.5">
                          {recentHikingCourses
                            .filter((c) => !nearbyHikingPlaces.some((p) => p.name === c))
                            .slice(0, 4)
                            .map((c) => (
                              <button
                                key={`recent-${c}`}
                                type="button"
                                onClick={() => setHikingCourse(c)}
                                className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${
                                  darkMode
                                    ? 'bg-slate-800 text-slate-300 border-slate-700'
                                    : 'bg-slate-100 text-slate-600 border-slate-200'
                                }`}
                              >
                                {c}
                              </button>
                            ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {currentHikingGhost && (
                    <div className={`rounded-xl border px-3.5 py-2.5 text-xs space-y-1 ${darkMode ? 'bg-slate-800/80 border-orange-800/60' : 'bg-orange-50/50 border-orange-200'}`}>
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-orange-500 inline-flex items-center gap-1">
                          <TrendingUp className="w-3.5 h-3.5" /> 이 코스 과거 기록 ({currentHikingGhost.visitCount}회 완주)
                        </span>
                        <span className="text-[11px] font-bold text-slate-400">최근 {formatShortDate(currentHikingGhost.lastDate)}</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <span>직전 소요: <strong>{currentHikingGhost.lastDuration}분</strong> ({currentHikingGhost.lastSpeed}km/h)</span>
                        <span className="text-orange-500">코스 최고: <strong>{currentHikingGhost.bestDuration}분</strong></span>
                      </div>
                    </div>
                  )}

                  <div className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between ${darkMode ? 'bg-orange-950/40 border-orange-800/70' : 'bg-orange-50/70 border-orange-200/80'}`}>
                    <div className="flex items-center gap-2">
                      {outdoorWeather.icon === 'rain' ? <CloudRain className="w-4 h-4 text-blue-400" /> : <Sun className="w-4 h-4 text-amber-500" />}
                      <div>
                        <div className={`text-[11px] font-extrabold ${darkMode ? 'text-orange-200' : 'text-orange-900'}`}>{hikingCourse.trim() || '산행 기준 날씨'}</div>
                        <div className={`text-[11px] font-semibold ${darkMode ? 'text-orange-300' : 'text-orange-700'}`}>{outdoorWeather.condition} · 기온 {outdoorWeather.temp}°C</div>
                      </div>
                    </div>
                    <div className={`inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-lg border ${darkMode ? 'bg-slate-900 text-orange-300 border-orange-800' : 'bg-white/80 text-orange-800 border-orange-200/70'}`}>
                      <Wind className="w-3.5 h-3.5 text-orange-500" />풍속 {outdoorWeather.wind}m/s
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div><label className={`block text-[11px] font-extrabold mb-1 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>이동 거리 (km)</label><input type="number" step="0.1" value={hikingDistance} onChange={(e) => setHikingDistance(e.target.value)} className={`w-full rounded-xl border px-3 py-2 text-xs font-extrabold ${inputCls}`} /></div>
                    <div><label className={`block text-[11px] font-extrabold mb-1 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>최고 고도 (m)</label><input type="number" value={hikingElevation} onChange={(e) => setHikingElevation(e.target.value)} className={`w-full rounded-xl border px-3 py-2 text-xs font-extrabold ${inputCls}`} /></div>
                    <div><label className={`block text-[11px] font-extrabold mb-1 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>소요 시간 (분)</label><input type="number" value={hikingDuration} onChange={(e) => setHikingDuration(e.target.value)} className={`w-full rounded-xl border px-3 py-2 text-xs font-extrabold ${inputCls}`} /></div>
                  </div>

                  <div>
                    <label className={`block text-xs font-extrabold mb-1.5 ${darkMode ? 'text-slate-200' : 'text-slate-700'}`}>함께 오른 동반자</label>
                    <div className="flex gap-2">
                      <input type="text" value={hikingCompanionInput} onChange={(e) => setHikingCompanionInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); const val = hikingCompanionInput.trim(); if (val && !hikingCompanions.includes(val)) setHikingCompanions([...hikingCompanions, val]); setHikingCompanionInput(''); } }} placeholder="이름 입력 후 추가" className={`flex-1 rounded-xl border px-3 py-2 text-xs font-bold ${inputCls}`} />
                      <button type="button" onClick={() => { const val = hikingCompanionInput.trim(); if (val && !hikingCompanions.includes(val)) setHikingCompanions([...hikingCompanions, val]); setHikingCompanionInput(''); }} className="px-3.5 py-2 rounded-xl bg-orange-500 text-white text-xs font-extrabold">추가</button>
                    </div>
                    {hikingCompanions.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {hikingCompanions.map((c, idx) => (
                          <span key={idx} className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full border ${darkMode ? 'bg-orange-950/60 text-orange-300 border-orange-800' : 'bg-orange-50 text-orange-700 border-orange-200'}`}>{c}<button type="button" onClick={() => setHikingCompanions(hikingCompanions.filter((_, i) => i !== idx))}><X className="w-3 h-3" /></button></span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className={`block text-xs font-extrabold mb-1.5 ${darkMode ? 'text-slate-200' : 'text-slate-700'}`}>산행 메모</label>
                    <textarea rows={2} value={hikingMemo} onChange={(e) => setHikingMemo(e.target.value)} placeholder="등산로 상태, 정상 풍경, 컨디션 등을 기록해 보세요." className={`w-full rounded-xl border px-3 py-2 text-xs font-medium ${inputCls}`} />
                  </div>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleSaveWorkout}
              className={`w-full py-3.5 rounded-2xl text-white text-sm font-extrabold shadow-md transition ${
                logSport === 'fitness'
                  ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/25'
                  : logSport === 'golf'
                  ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/25'
                  : 'bg-orange-500 hover:bg-orange-600 shadow-orange-500/25'
              }`}
            >
              {editingWorkoutId ? '수정된 기록 저장하기' : '오늘의 운동 기록 저장하기'}
            </button>
          </div>
        )}

        {/* TAB 3: 통계 */}
        {activeTab === 'stats' && (
          <div className="space-y-4">
            <div className={`rounded-2xl border p-4 shadow-xs space-y-3 ${cardCls}`}>
              <div className="grid grid-cols-3 gap-1.5">
                {[{ id: 'thisWeek', label: '이번주' }, { id: 'thisMonth', label: '이번달' }, { id: 'custom', label: '기간 선택' }].map((p) => (
                  <button key={p.id} type="button" onClick={() => { setStatsPeriod(p.id); setPeriodOffset(0); }} className={`py-2 rounded-xl text-xs font-extrabold transition ${statsPeriod === p.id ? (darkMode ? 'bg-blue-600 text-white' : 'bg-slate-900 text-white') : (darkMode ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200')}`}>{p.label}</button>
                ))}
              </div>

              {statsPeriod === 'custom' && (
                <div className={`pt-2 border-t space-y-2.5 ${darkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                  <div className="grid grid-cols-4 gap-1">
                    {[{ id: 'week', label: '주별' }, { id: 'month', label: '월별' }, { id: 'year', label: '연별' }, { id: 'range', label: '직접 설정' }].map((m) => (
                      <button key={m.id} type="button" onClick={() => { setCustomSubMode(m.id); setPeriodOffset(0); }} className={`py-1.5 rounded-lg text-[11px] font-bold transition ${customSubMode === m.id ? 'bg-blue-600 text-white' : darkMode ? 'bg-slate-800 text-slate-400' : 'bg-slate-50 text-slate-600'}`}>{m.label}</button>
                    ))}
                  </div>
                  {customSubMode !== 'range' ? (
                    <div className={`flex items-center justify-between rounded-xl px-3 py-2 border ${subSurfaceCls}`}>
                      <button type="button" onClick={() => setPeriodOffset((prev) => prev - 1)} className="p-1 text-slate-400 hover:text-blue-400"><ChevronLeft className="w-4 h-4" /></button>
                      <span className="text-xs font-extrabold">{periodRangeBounds.title}</span>
                      <button type="button" onClick={() => setPeriodOffset((prev) => prev + 1)} className="p-1 text-slate-400 hover:text-blue-400"><ChevronRight className="w-4 h-4" /></button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <input type="date" value={customStartDate} onChange={(e) => setCustomStartDate(e.target.value)} className={`rounded-xl border px-2.5 py-1.5 text-xs font-bold ${inputCls}`} />
                      <input type="date" value={customEndDate} onChange={(e) => setCustomEndDate(e.target.value)} className={`rounded-xl border px-2.5 py-1.5 text-xs font-bold ${inputCls}`} />
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-4 gap-1.5 pt-1">
                {[{ id: 'all', label: '전체' }, { id: 'fitness', label: '헬스' }, { id: 'golf', label: '골프' }, { id: 'hiking', label: '하이킹' }].map((sp) => (
                  <button key={sp.id} type="button" onClick={() => setStatsSport(sp.id)} className={`py-1.5 rounded-xl border text-xs font-extrabold transition ${statsSport === sp.id ? 'bg-blue-600 text-white border-blue-600' : darkMode ? 'bg-slate-800 text-slate-300 border-slate-700' : 'bg-white text-slate-600 border-slate-200'}`}>{sp.label}</button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className={`rounded-2xl border p-3.5 text-center shadow-xs ${cardCls}`}><div className="text-[11px] font-bold text-slate-400">총 운동 횟수</div><div className="text-xl font-extrabold mt-1">{periodStats.totalCount}회</div></div>
              <div className={`rounded-2xl border p-3.5 text-center shadow-xs ${cardCls}`}><div className="text-[11px] font-bold text-slate-400">총 운동 시간</div><div className="text-xl font-extrabold text-blue-500 mt-1">{periodStats.totalMinutes}분</div></div>
              <div className={`rounded-2xl border p-3.5 text-center shadow-xs ${cardCls}`}><div className="text-[11px] font-bold text-slate-400">운동 출석일</div><div className="text-xl font-extrabold text-emerald-500 mt-1">{periodStats.activeDays}일</div></div>
            </div>

            {statsSport === 'all' && (
              <div className="space-y-4">
                <div className={`rounded-2xl border p-4 shadow-xs space-y-3.5 ${cardCls}`}>
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-extrabold">종목별 운동 균형 (밸런스)</h4>
                    <span className="text-[11px] font-bold text-slate-400">총 {periodStats.totalCount}회 기준</span>
                  </div>

                  {periodStats.totalCount > 0 ? (
                    <>
                      <div className="w-full h-3.5 rounded-full overflow-hidden flex bg-slate-800/30">
                        {allTabDashboard.counts.fitness > 0 && (
                          <div style={{ width: `${allTabDashboard.pct.fitness}%` }} className="bg-blue-500 h-full transition-all" />
                        )}
                        {allTabDashboard.counts.golf > 0 && (
                          <div style={{ width: `${allTabDashboard.pct.golf}%` }} className="bg-emerald-500 h-full transition-all" />
                        )}
                        {allTabDashboard.counts.hiking > 0 && (
                          <div style={{ width: `${allTabDashboard.pct.hiking}%` }} className="bg-orange-500 h-full transition-all" />
                        )}
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className={`rounded-xl p-2 border ${subSurfaceCls}`}>
                          <div className="flex items-center justify-center gap-1 text-[11px] font-bold text-blue-500">
                            <span className="w-2 h-2 rounded-full bg-blue-500" /> 헬스
                          </div>
                          <div className="text-xs font-extrabold mt-0.5">{allTabDashboard.counts.fitness}회 ({allTabDashboard.pct.fitness}%)</div>
                        </div>
                        <div className={`rounded-xl p-2 border ${subSurfaceCls}`}>
                          <div className="flex items-center justify-center gap-1 text-[11px] font-bold text-emerald-500">
                            <span className="w-2 h-2 rounded-full bg-emerald-500" /> 골프
                          </div>
                          <div className="text-xs font-extrabold mt-0.5">{allTabDashboard.counts.golf}회 ({allTabDashboard.pct.golf}%)</div>
                        </div>
                        <div className={`rounded-xl p-2 border ${subSurfaceCls}`}>
                          <div className="flex items-center justify-center gap-1 text-[11px] font-bold text-orange-500">
                            <span className="w-2 h-2 rounded-full bg-orange-500" /> 하이킹
                          </div>
                          <div className="text-xs font-extrabold mt-0.5">{allTabDashboard.counts.hiking}회 ({allTabDashboard.pct.hiking}%)</div>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="py-6 text-center text-xs text-slate-400">선택한 기간에 운동 기록이 없습니다.</div>
                  )}
                </div>

                <div className={`rounded-2xl border p-4 shadow-xs space-y-3 ${cardCls}`}>
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-extrabold">요일별 운동 리듬</h4>
                    <span className="text-[11px] font-bold text-slate-400">가장 활발한 요일 분석</span>
                  </div>
                  <div className="grid grid-cols-7 gap-2 items-end h-24 pt-2">
                    {allTabDashboard.orderedWeekdays.map((d) => {
                      const heightPct = d.count === 0 ? 8 : Math.max(20, Math.round((d.count / allTabDashboard.maxDow) * 100));
                      return (
                        <div key={d.label} className="flex flex-col items-center gap-1.5 h-full justify-end">
                          <span className="text-[10px] font-extrabold text-slate-400">{d.count > 0 ? `${d.count}` : ''}</span>
                          <div className="w-full flex-1 flex items-end justify-center">
                            <div
                              style={{ height: `${heightPct}%` }}
                              className={`w-full max-w-[24px] rounded-t-lg transition-all ${
                                d.count > 0 ? 'bg-blue-500' : darkMode ? 'bg-slate-800' : 'bg-slate-100'
                              }`}
                            />
                          </div>
                          <span className="text-[11px] font-bold text-slate-400">{d.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className={`text-xs font-extrabold px-0.5 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>종목별 핵심 성과 요약 (터치 시 상세 분석)</h4>

                  <button
                    type="button"
                    onClick={() => setStatsSport('fitness')}
                    className={`w-full rounded-2xl border p-3.5 flex items-center justify-between text-left transition ${cardCls} hover:border-blue-500`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-blue-500/15 text-blue-500 flex items-center justify-center shrink-0">
                        <Dumbbell className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-extrabold">헬스 누적 볼륨</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {allTabDashboard.counts.fitness > 0
                            ? `${allTabDashboard.counts.fitness}회 실시 · 총 ${allTabDashboard.fitnessVolSum.toLocaleString()}kg 들어올림`
                            : '기간 내 기록 없음'}
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setStatsSport('golf')}
                    className={`w-full rounded-2xl border p-3.5 flex items-center justify-between text-left transition ${cardCls} hover:border-emerald-500`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                        <Flag className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-extrabold">골프 스코어 요약</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {allTabDashboard.golfAvg !== null
                            ? `평균 ${allTabDashboard.golfAvg}타 · 베스트 ${allTabDashboard.golfBest}타`
                            : allTabDashboard.counts.golf > 0
                            ? `연습장 ${allTabDashboard.counts.golf}회 실시`
                            : '기간 내 기록 없음'}
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setStatsSport('hiking')}
                    className={`w-full rounded-2xl border p-3.5 flex items-center justify-between text-left transition ${cardCls} hover:border-orange-500`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-orange-500/15 text-orange-500 flex items-center justify-center shrink-0">
                        <Mountain className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-extrabold">하이킹 누적 거리 · 고도</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {allTabDashboard.counts.hiking > 0
                            ? `총 ${allTabDashboard.hikingDistSum}km 이동 · 최고 고도 ${allTabDashboard.hikingMaxEle}m`
                            : '기간 내 기록 없음'}
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </button>
                </div>
              </div>
            )}

            {statsSport === 'fitness' && (
              <div className="space-y-4">
                {/* 1. 부위별 볼륨 비중 & 세트 수 분포 */}
                <div className={`rounded-2xl border p-4 shadow-xs space-y-3.5 ${cardCls}`}>
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-extrabold">부위별 볼륨 · 세트 수 분포</h4>
                      <p className="text-[11px] text-slate-400 mt-0.5">상체 · 하체 · 코어 훈련 밸런스</p>
                    </div>
                    <span className="text-[11px] font-extrabold text-blue-500">
                      총 {fitnessAnalytics.totalCompletedSets}세트 · {fitnessAnalytics.totalWeightVolume.toLocaleString()}kg
                    </span>
                  </div>

                  {fitnessAnalytics.partBreakdown.length > 0 ? (
                    <div className="space-y-2.5">
                      {fitnessAnalytics.partBreakdown.map((item) => {
                        const barPct =
                          fitnessAnalytics.totalWeightVolume > 0 && item.volume > 0
                            ? Math.max(8, item.volPct)
                            : Math.max(8, item.setPct);
                        return (
                          <div key={item.part} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <div className="flex items-center gap-1.5">
                                <span className="font-extrabold">{item.part}</span>
                                <span className="text-[11px] font-bold text-slate-400">{item.sets}세트 ({item.setPct}%)</span>
                              </div>
                              <span className="text-xs font-extrabold text-blue-500">
                                {item.volume > 0 ? `${item.volume.toLocaleString()}kg (${item.volPct}%)` : `${item.minutes}분`}
                              </span>
                            </div>
                            <div className={`w-full h-2 rounded-full overflow-hidden ${darkMode ? 'bg-slate-800' : 'bg-slate-100'}`}>
                              <div
                                style={{ width: `${barPct}%` }}
                                className={`h-full rounded-full transition-all ${
                                  item.part === '유산소' ? 'bg-emerald-500' : 'bg-blue-500'
                                }`}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className={`py-6 text-center text-xs rounded-xl border border-dashed ${darkMode ? 'text-slate-400 bg-slate-800/40 border-slate-700' : 'text-slate-400 bg-slate-50 border-slate-200'}`}>
                      선택한 기간에 기록된 부위별 데이터가 없습니다.
                    </div>
                  )}
                </div>

                {/* 2. 주요 종목별 개인 최고 기록(PR) & 추정 1RM 요약 보드 */}
                <div className={`rounded-2xl border p-4 shadow-xs space-y-3 ${cardCls}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Award className="w-4 h-4 text-amber-500" />
                      <h4 className="text-xs font-extrabold">주요 종목 최고 기록(PR) & 추정 1RM</h4>
                    </div>
                    <span className="text-[10px] font-bold text-slate-400">Epley 공식 추정</span>
                  </div>

                  {fitnessAnalytics.topPRs.length > 0 ? (
                    <div className="grid grid-cols-2 gap-2">
                      {fitnessAnalytics.topPRs.map((pr) => (
                        <button
                          key={pr.id}
                          type="button"
                          onClick={() => setStatsExerciseId(pr.id)}
                          className={`rounded-xl border p-3 text-left transition ${
                            activeStatsExerciseId === pr.id
                              ? darkMode
                                ? 'bg-blue-950/50 border-blue-600'
                                : 'bg-blue-50/70 border-blue-400'
                              : subSurfaceCls
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[10px] font-extrabold text-blue-500">{pr.part}</span>
                            <span className="text-[10px] font-bold text-slate-400">{formatShortDate(pr.date)}</span>
                          </div>
                          <div className="text-xs font-extrabold truncate mt-0.5">{pr.name}</div>
                          <div className="flex items-baseline justify-between mt-1.5 pt-1.5 border-t border-slate-500/15">
                            <span className="text-xs font-extrabold">
                              {pr.maxWeight}kg <span className="text-[10px] font-bold text-slate-400">× {pr.bestReps}회</span>
                            </span>
                            <span className="text-[11px] font-extrabold text-amber-500">1RM {pr.est1RM}kg</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className={`py-6 text-center text-xs rounded-xl border border-dashed ${darkMode ? 'text-slate-400 bg-slate-800/40 border-slate-700' : 'text-slate-400 bg-slate-50 border-slate-200'}`}>
                      중량 운동 기록이 쌓이면 종목별 PR과 1RM이 자동 계산됩니다.
                    </div>
                  )}
                </div>

                {/* 3. 루틴별 볼륨 추이 & 종목별 상세 추이 그래프 (최고 중량 / 총 볼륨 전환) */}
                <div className={`rounded-2xl border p-4 shadow-xs space-y-4 ${cardCls}`}>
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-extrabold">루틴별 총 볼륨(중량) 추이</h4>
                    <select value={statsRoutineFilter} onChange={(e) => setStatsRoutineFilter(e.target.value)} className={`text-xs font-bold rounded-lg border px-2.5 py-1 ${inputCls}`}>
                      {routines.map((rt) => <option key={rt.id} value={rt.name}>{rt.name}</option>)}
                    </select>
                  </div>
                  <LineTrendChart data={routineVolumeHistory} color="#2563EB" unit="kg" darkMode={darkMode} onPointClick={handleJumpToDateRecord} />

                  <div className={`pt-3 border-t space-y-3 ${darkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <h4 className="text-xs font-extrabold">
                        {selectedExerciseObj?.type === 'cardio'
                          ? '종목별 운동 시간 추이'
                          : statsExerciseMetric === 'volume'
                          ? '종목별 총 볼륨 추이'
                          : '종목별 최고 중량 추이'}
                      </h4>
                      <div className="flex items-center gap-1.5">
                        {selectedExerciseObj?.type !== 'cardio' && periodPerformedExercises.length > 0 && (
                          <div className={`inline-flex p-0.5 rounded-lg border ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-100 border-slate-200'}`}>
                            {[
                              { id: 'maxWeight', label: '최고 중량' },
                              { id: 'volume', label: '총 볼륨' },
                            ].map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => setStatsExerciseMetric(opt.id)}
                                className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold transition ${
                                  statsExerciseMetric === opt.id
                                    ? 'bg-blue-600 text-white'
                                    : 'text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        )}
                        {periodPerformedExercises.length > 0 && (
                          <select value={activeStatsExerciseId} onChange={(e) => setStatsExerciseId(e.target.value)} className={`text-xs font-bold rounded-lg border px-2.5 py-1 max-w-[145px] ${inputCls}`}>
                            {periodPerformedExercises.map((ex) => (
                              <option key={ex.id} value={ex.id}>{ex.name}</option>
                            ))}
                          </select>
                        )}
                      </div>
                    </div>
                    {periodPerformedExercises.length > 0 ? (
                      <LineTrendChart data={exerciseHistory} color="#3B82F6" unit={selectedExerciseObj?.type === 'cardio' ? '분' : 'kg'} darkMode={darkMode} onPointClick={handleJumpToDateRecord} />
                    ) : (
                      <div className={`py-8 text-center text-xs rounded-xl border border-dashed ${darkMode ? 'text-slate-400 bg-slate-800/40 border-slate-700' : 'text-slate-400 bg-slate-50 border-slate-200'}`}>
                        선택한 기간에 기록된 헬스 종목이 없습니다.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {statsSport === 'golf' && (
              <div className="space-y-4">
                <div className={`rounded-2xl border p-4 shadow-xs space-y-3 ${cardCls}`}>
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-extrabold">골프 스코어 추이</h4>
                    <div className="flex gap-1">
                      {[{ id: 'field', label: '필드' }, { id: 'screen', label: '스크린' }].map((t) => (
                        <button key={t.id} type="button" onClick={() => setStatsGolfType(t.id)} className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${statsGolfType === t.id ? 'bg-emerald-600 text-white' : darkMode ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-600'}`}>{t.label}</button>
                      ))}
                    </div>
                  </div>
                  <LineTrendChart data={golfScoreHistory} color="#10B981" unit="타" invertY darkMode={darkMode} onPointClick={handleJumpToDateRecord} />
                </div>

                <div className={`rounded-2xl border p-4 shadow-xs space-y-3 ${cardCls}`}>
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-extrabold">연도별 라베(최고 기록) & 평균 스코어</h4>
                    <span className="text-[11px] font-bold text-emerald-500">{statsGolfType === 'field' ? '필드 기준' : '스크린 기준'}</span>
                  </div>
                  {golfYearlySummary.length > 0 ? (
                    <div className="space-y-2">
                      {golfYearlySummary.map((yr) => (
                        <div key={yr.year} className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border ${subSurfaceCls}`}>
                          <div>
                            <span className="text-xs font-extrabold">{yr.year}년</span>
                            <span className="text-[11px] text-slate-400 ml-2">총 {yr.rounds}라운드</span>
                          </div>
                          <div className="flex items-center gap-4 text-xs">
                            <span>평균 <strong>{yr.avgScore}타</strong></span>
                            <span className="text-emerald-500 font-extrabold">라베 {yr.bestScore}타</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-6 text-center text-xs text-slate-400">저장된 라운드 기록이 없습니다.</div>
                  )}
                </div>
              </div>
            )}

            {statsSport === 'hiking' && (
              <div className={`rounded-2xl border p-4 shadow-xs space-y-4 ${cardCls}`}>
                <h4 className="text-xs font-extrabold">하이킹 누적 이동 거리 (km)</h4>
                <LineTrendChart data={hikingDistanceCumulativeHistory} color="#F97316" unit="km" darkMode={darkMode} onPointClick={handleJumpToDateRecord} />
                <div className={`pt-3 border-t space-y-3 ${darkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                  <h4 className="text-xs font-extrabold">하이킹 누적 최고 고도 합계 (m)</h4>
                  <LineTrendChart data={hikingElevationCumulativeHistory} color="#EA580C" unit="m" darkMode={darkMode} onPointClick={handleJumpToDateRecord} />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <h4 className={`text-xs font-extrabold px-0.5 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>기간 내 운동 기록 ({displayedHistoryList.length}건)</h4>
              {displayedHistoryList.map((w) => {
                const m = SPORT_META[w.sport];
                return (
                  <button key={w.id} type="button" onClick={() => handleJumpToDateRecord(w.date)} className={`w-full rounded-xl border p-3 flex items-center justify-between text-left transition ${darkMode ? 'bg-slate-900 border-slate-800 hover:border-blue-700' : 'bg-white border-slate-200/80 hover:border-blue-300'}`}>
                    <div className="flex items-center gap-2.5">
                      <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded border ${darkMode ? m.badgeDark : m.badgeBg}`}>{m.label}</span>
                      <div>
                        <div className="text-xs font-extrabold">{w.sport === 'fitness' ? w.routineName : w.sport === 'golf' ? w.venue : w.course}</div>
                        <div className="text-[11px] text-slate-400">{formatDateKorean(w.date)}</div>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* 운동 종목 추가 모달 (380여 종 3단계 노출: 핵심 기본 + 더 보기 인기순 + 전체 검색 DB) */}
      {isAddExerciseOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className={`w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 max-h-[88vh] flex flex-col space-y-3 border ${cardCls}`}>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold">운동 종목 추가</h3>
                <p className="text-[11px] text-slate-400 font-medium">주요 기구·프리웨이트 우선 · 검색 시 전체 380여 종 조회</p>
              </div>
              <button type="button" onClick={() => setIsAddExerciseOpen(false)} className={`p-1.5 rounded-lg ${darkMode ? 'text-slate-400 hover:bg-slate-800' : 'text-slate-400 hover:bg-slate-100'}`}><X className="w-5 h-5" /></button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={exerciseSearch}
                onChange={(e) => setExerciseSearch(e.target.value)}
                placeholder="운동 이름 검색 (예: 펙덱, 클린, 케이블, 시시 스쿼트...)"
                className={`w-full pl-9 pr-8 py-2.5 rounded-xl border text-xs font-bold focus:outline-none focus:border-blue-500 ${inputCls}`}
              />
              {exerciseSearch && (
                <button
                  type="button"
                  onClick={() => setExerciseSearch('')}
                  aria-label="검색어 지우기"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5 shrink-0">
              {BODY_PART_TABS.map((pt) => (
                <button
                  key={pt}
                  type="button"
                  onClick={() => {
                    setExercisePartFilter(pt);
                    setShowMoreExercises(false);
                  }}
                  className={`py-1.5 px-2 rounded-xl text-xs font-bold text-center whitespace-nowrap transition ${
                    exercisePartFilter === pt
                      ? 'bg-blue-600 text-white'
                      : darkMode
                      ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  {pt}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
              {visibleExerciseLibrary.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400 space-y-1">
                  <p className="font-bold">일치하는 운동 종목이 없습니다.</p>
                  <p>아래 &apos;직접 새 종목 입력하기&apos;로 바로 추가할 수 있어요.</p>
                </div>
              ) : (
                <>
                  {visibleExerciseLibrary.map((ex) => (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => handleAddExercise(ex)}
                      className={`w-full p-3 rounded-xl border text-left flex items-center justify-between transition ${
                        darkMode ? 'border-slate-800 hover:bg-slate-800' : 'border-slate-100 hover:bg-blue-50'
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <span className="text-[10px] font-extrabold text-blue-500 mr-1.5">[{ex.part}]</span>
                        <span className="text-xs font-bold">{ex.name}</span>
                      </div>
                      <Plus className="w-4 h-4 text-blue-500 shrink-0" />
                    </button>
                  ))}

                  {!exerciseSearch.trim() && hiddenTier2Count > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowMoreExercises(true)}
                      className={`w-full py-2.5 mt-1 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1 transition ${
                        darkMode
                          ? 'border-slate-700 bg-slate-800/80 text-blue-300 hover:bg-slate-800'
                          : 'border-blue-200 bg-blue-50/60 text-blue-600 hover:bg-blue-50'
                      }`}
                    >
                      <ChevronDown className="w-3.5 h-3.5" /> 자주 하는 운동 더 보기 (+{hiddenTier2Count}개)
                    </button>
                  )}

                  {!exerciseSearch.trim() && showMoreExercises && (
                    <button
                      type="button"
                      onClick={() => setShowMoreExercises(false)}
                      className={`w-full py-2 mt-1 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 text-slate-400 hover:text-slate-300`}
                    >
                      <ChevronUp className="w-3.5 h-3.5" /> 기본 추천 운동만 보기
                    </button>
                  )}
                </>
              )}
            </div>

            <div className={`pt-2.5 border-t space-y-2 shrink-0 ${darkMode ? 'border-slate-800' : 'border-slate-100'}`}>
              <div className="text-[11px] font-extrabold text-slate-400">직접 새 종목 입력하기</div>
              <div className="flex items-center gap-1.5">
                <select value={customExPart} onChange={(e) => setCustomExPart(e.target.value)} className={`rounded-xl border px-2 py-2 text-xs font-bold shrink-0 ${inputCls}`}>
                  {BODY_PART_ORDER.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
                <input type="text" value={customExName} onChange={(e) => setCustomExName(e.target.value)} placeholder="새 운동 이름" className={`min-w-0 flex-1 rounded-xl border px-3 py-2 text-xs font-bold ${inputCls}`} />
                <button type="button" onClick={handleAddCustomExercise} className="px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-extrabold whitespace-nowrap shrink-0">추가</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 새 루틴 저장 모달 */}
      {isSaveRoutineModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className={`w-full max-w-xs rounded-2xl p-5 shadow-xl space-y-4 border ${cardCls}`}>
            <h3 className="text-sm font-extrabold">새 루틴으로 저장</h3>
            <input type="text" value={newRoutineTitle} onChange={(e) => setNewRoutineTitle(e.target.value)} placeholder="예: 주말 등·이두 루틴" className={`w-full rounded-xl border px-3 py-2.5 text-xs font-bold ${inputCls}`} />
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setIsSaveRoutineModalOpen(false)} className={`py-2.5 rounded-xl text-xs font-bold ${darkMode ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'}`}>취소</button>
              <button type="button" onClick={handleSaveCurrentAsRoutine} className="py-2.5 rounded-xl bg-blue-600 text-white text-xs font-extrabold">저장</button>
            </div>
          </div>
        </div>
      )}

      {/* 루틴 이름 수정 모달 */}
      {isRenameRoutineModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className={`w-full max-w-xs rounded-2xl p-5 shadow-xl space-y-4 border ${cardCls}`}>
            <h3 className="text-sm font-extrabold">루틴 이름 변경</h3>
            <input
              type="text"
              value={renameRoutineTitle}
              onChange={(e) => setRenameRoutineTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleConfirmRenameRoutine();
                }
              }}
              placeholder="새 루틴 이름 입력"
              className={`w-full rounded-xl border px-3 py-2.5 text-xs font-bold ${inputCls}`}
            />
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setIsRenameRoutineModalOpen(false)} className={`py-2.5 rounded-xl text-xs font-bold ${darkMode ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'}`}>취소</button>
              <button type="button" onClick={handleConfirmRenameRoutine} className="py-2.5 rounded-xl bg-blue-600 text-white text-xs font-extrabold">변경</button>
            </div>
          </div>
        </div>
      )}

      {/* 전용 숫자 키패드 시트 */}
      {numpadTarget && (() => {
        const targetSet = fitnessExercises[numpadTarget.exIdx]?.sets?.[numpadTarget.setIdx];
        const currentVal = targetSet ? targetSet[numpadTarget.field] : 0;
        return (
          <div onClick={() => setNumpadTarget(null)} className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[1px] flex items-end justify-center">
            <div
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-xl rounded-t-3xl border-t p-4 pb-6 shadow-2xl space-y-3 ${
                darkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-slate-400 truncate">{numpadTarget.label}</div>
                  <div className="text-2xl font-extrabold text-blue-500 tracking-tight mt-0.5">
                    {currentVal}
                    <span className="text-sm font-bold text-slate-400 ml-1">{numpadTarget.unit}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleStepSetValue(numpadTarget.exIdx, numpadTarget.setIdx, numpadTarget.field, -numpadTarget.step, numpadTarget.min)}
                    className={`px-3 py-2 rounded-xl border text-xs font-extrabold ${
                      darkMode ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-slate-100 border-slate-200 text-slate-700'
                    }`}
                  >
                    -{numpadTarget.step}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStepSetValue(numpadTarget.exIdx, numpadTarget.setIdx, numpadTarget.field, numpadTarget.step, numpadTarget.min)}
                    className={`px-3 py-2 rounded-xl border text-xs font-extrabold ${
                      darkMode ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-slate-100 border-slate-200 text-slate-700'
                    }`}
                  >
                    +{numpadTarget.step}
                  </button>
                  <button
                    type="button"
                    onClick={() => setNumpadTarget(null)}
                    className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-extrabold"
                  >
                    완료
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'del'].map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => (key === 'del' ? handleNumpadBackspace() : handleNumpadDigit(key))}
                    className={`h-11 rounded-xl text-base font-extrabold flex items-center justify-center transition active:scale-95 ${
                      key === 'del'
                        ? darkMode
                          ? 'bg-slate-800 text-rose-400 hover:bg-slate-700'
                          : 'bg-slate-100 text-rose-500 hover:bg-slate-200'
                        : darkMode
                        ? 'bg-slate-800/90 text-white hover:bg-slate-700'
                        : 'bg-slate-50 text-slate-900 border border-slate-200/80 hover:bg-slate-100'
                    }`}
                  >
                    {key === 'del' ? '⌫' : key}
                  </button>
                ))}
              </div>
            </div>
          </div>
        );
      })()}

      {/* 헬스 하단 플로팅 휴식 타이머 바 */}
      {activeTab === 'log' && logSport === 'fitness' && isRestRunning && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-md z-40 rounded-2xl bg-slate-900/95 text-white p-3.5 shadow-2xl border border-blue-500/40 backdrop-blur-md space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center shrink-0">
                <Timer className="w-5 h-5 text-white animate-pulse" />
              </div>
              <div>
                <div className="text-[10px] font-bold text-blue-300">세트 간 휴식 타이머</div>
                <div className="text-lg font-extrabold leading-tight tracking-tight">
                  {formatSeconds(restRemainingSec)}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setRestRemainingSec((prev) => Math.max(5, prev - 15));
                  setRestEndEpochMs((prev) => (prev ? Math.max(Date.now() + 5000, prev - 15000) : null));
                }}
                className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-extrabold text-slate-200 transition"
              >
                -15초
              </button>
              <button
                type="button"
                onClick={() => {
                  setRestRemainingSec((prev) => prev + 15);
                  setRestEndEpochMs((prev) => (prev ? prev + 15000 : Date.now() + 15000));
                }}
                className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-extrabold text-slate-200 transition"
              >
                +15초
              </button>
              <button
                type="button"
                onClick={() => { setIsRestRunning(false); setRestEndEpochMs(null); }}
                className="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-[11px] font-extrabold text-white transition"
              >
                건너뛰기
              </button>
            </div>
          </div>

          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-500 transition-all duration-500 rounded-full"
              style={{ width: `${restProgressPct}%` }}
            />
          </div>
        </div>
      )}

      {/* 하단 탭 내비게이션 */}
      <nav className={`fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-xl backdrop-blur-md border-t px-6 py-2 flex items-center justify-around z-30 ${darkMode ? 'bg-slate-900/95 border-slate-800' : 'bg-white/95 border-slate-200/80'}`}>
        {[
          { id: 'calendar', label: '캘린더', icon: CalendarIcon },
          { id: 'log', label: '기록하기', icon: PlusCircle },
          { id: 'stats', label: '통계', icon: BarChart3 },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button key={tab.id} type="button" onClick={() => setActiveTab(tab.id)} className={`flex flex-col items-center gap-1 py-1 px-4 rounded-xl transition ${active ? 'text-blue-500 font-extrabold' : 'text-slate-400 font-semibold hover:text-slate-300'}`}>
              <Icon className={`w-5 h-5 ${active ? 'stroke-[2.5]' : ''}`} />
              <span className="text-[11px]">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
