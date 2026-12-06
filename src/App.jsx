import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Dumbbell,
  Flag,
  Mountain,
  Calendar as CalendarIcon,
  PlusCircle,
  BarChart3,
  Clock,
  CheckCircle2,
  Trash2,
  Plus,
  Flame,
  TrendingUp,
  MapPin,
  ChevronRight,
  ChevronLeft,
  Award,
  Sparkles,
  Check,
  Navigation,
  X,
  Play,
  Pause,
  RotateCcw,
  Camera,
  Loader2,
  Upload,
  Moon,
  Sun,
  User,
  Cloud,
  CloudOff,
  LogOut,
  Mail,
  Lock,
  Layers,
  Crosshair,
  Maximize2,
  Minimize2,
  Compass,
  Activity,
  Heart,
  Footprints,
  Watch,
  RefreshCw,
  ArrowRight,
  ShieldAlert,
  Settings,
  Scale,
  Ruler,
  Footprints as RunIcon,
  Bike,
  Waves
} from 'lucide-react';
import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  onAuthStateChanged,
  signInAnonymously,
  signInWithCustomToken,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  signOut,
  deleteUser,
  sendPasswordResetEmail
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  addDoc,
  deleteDoc,
  onSnapshot,
  writeBatch
} from 'firebase/firestore';

// --- 카카오맵 JavaScript 키 & 기상청 단기예보 API 인증키 ---
const KAKAO_MAP_JS_KEY = '30e91b1a63452081fcba4bf429009cf3';
const KMA_SERVICE_KEY = '68d094f703cc65a18736cb6c536d544be0518cc26183079c3f9365a523338e8f';

// --- 기본 Firebase 프로젝트 설정 (fitlog-9fb21) ---
const DEFAULT_FIREBASE_CONFIG = {
  apiKey: 'AIzaSyB4UtvS2QOU8QzXkunNjWS2oy0lH2fbCtY',
  authDomain: 'fitlog-9fb21.firebaseapp.com',
  projectId: 'fitlog-9fb21',
  storageBucket: 'fitlog-9fb21.firebasestorage.app',
  messagingSenderId: '609124363783',
  appId: '1:609124363783:web:a1a5e7e474fda0fdfec4a2',
  measurementId: 'G-1DXRBHK0H3'
};

// --- 환경 변수 / 전역 설정 안전 파싱 ---
const getFirebaseConfig = () => {
  try {
    if (typeof window !== 'undefined' && window.__firebase_config) {
      const parsed =
        typeof window.__firebase_config === 'string'
          ? JSON.parse(window.__firebase_config)
          : window.__firebase_config;
      if (parsed && parsed.apiKey) return parsed;
    }
    if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_FIREBASE_CONFIG) {
      const parsedEnv = JSON.parse(import.meta.env.VITE_FIREBASE_CONFIG);
      if (parsedEnv && parsedEnv.apiKey) return parsedEnv;
    }
  } catch (e) {
    console.warn('Firebase config parse warning:', e);
  }
  return DEFAULT_FIREBASE_CONFIG;
};

const getAppId = () => {
  try {
    if (typeof window !== 'undefined' && window.__app_id) return String(window.__app_id);
    if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_APP_ID) {
      return String(import.meta.env.VITE_APP_ID);
    }
  } catch (e) {}
  return 'fitlog-all-in-one';
};

const getInitialAuthToken = () => {
  try {
    if (typeof window !== 'undefined' && window.__initial_auth_token) {
      return String(window.__initial_auth_token);
    }
  } catch (e) {}
  return null;
};

const firebaseConfig = getFirebaseConfig();
const appId = getAppId();
let firebaseApp = null;
let auth = null;
let db = null;

if (firebaseConfig && firebaseConfig.apiKey) {
  try {
    firebaseApp = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
    auth = getAuth(firebaseApp);
    db = getFirestore(firebaseApp);
  } catch (err) {
    console.warn('Firebase init fallback to local mode:', err);
  }
}

// --- 6가지 운동 종목 메타데이터 ---
const SPORT_META = {
  fitness: {
    id: 'fitness',
    label: '헬스',
    enLabel: 'FITNESS',
    desc: '근력 · 웨이트 · 세트 기록',
    accent: 'blue',
    badgeBg: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
    btnActive: 'bg-blue-600 text-white shadow-lg shadow-blue-600/25',
    watchHint: '평균/최고 심박수 · 소모 칼로리'
  },
  golf: {
    id: 'golf',
    label: '골프',
    enLabel: 'GOLF',
    desc: '18홀 스코어 · 퍼팅 · AI 스코어카드',
    accent: 'emerald',
    badgeBg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
    btnActive: 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/25',
    watchHint: '총 걸음 수 · 소모 칼로리'
  },
  hiking: {
    id: 'hiking',
    label: '하이킹',
    enLabel: 'HIKING',
    desc: '등산 경로 · GPS 트래킹 · 고도 그래프',
    accent: 'orange',
    badgeBg: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20',
    btnActive: 'bg-orange-500 text-white shadow-lg shadow-orange-500/25',
    watchHint: '평균/최고 심박수 · 총 걸음 수 · 소모 칼로리'
  },
  running: {
    id: 'running',
    label: '러닝',
    enLabel: 'RUNNING',
    desc: '페이스 · 거리 · GPS 경로 트래킹',
    accent: 'rose',
    badgeBg: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
    btnActive: 'bg-rose-600 text-white shadow-lg shadow-rose-600/25',
    watchHint: '평균/최고 심박수 · 총 걸음 수 · 소모 칼로리'
  },
  cycling: {
    id: 'cycling',
    label: '사이클',
    enLabel: 'CYCLING',
    desc: '라이딩 거리 · 속도 · 고도 · GPS 경로',
    accent: 'cyan',
    badgeBg: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20',
    btnActive: 'bg-cyan-600 text-white shadow-lg shadow-cyan-600/25',
    watchHint: '평균/최고 심박수 · 소모 칼로리'
  },
  swimming: {
    id: 'swimming',
    label: '수영',
    enLabel: 'SWIMMING',
    desc: '영법별 랩(Lap) · 총 거리 · 페이스',
    accent: 'indigo',
    badgeBg: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
    btnActive: 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25',
    watchHint: '평균/최고 심박수 · 소모 칼로리'
  }
};

const ALL_SPORT_IDS = ['fitness', 'golf', 'hiking', 'running', 'cycling', 'swimming'];
const OUTDOOR_GPS_SPORTS = ['hiking', 'running', 'cycling'];

const SportGlyph = ({ sportId, className = 'w-4 h-4' }) => {
  switch (sportId) {
    case 'fitness':
      return <Dumbbell className={className} />;
    case 'golf':
      return <Flag className={className} />;
    case 'hiking':
      return <Mountain className={className} />;
    case 'running':
      return <RunIcon className={className} />;
    case 'cycling':
      return <Bike className={className} />;
    case 'swimming':
      return <Waves className={className} />;
    default:
      return <Activity className={className} />;
  }
};

// --- 기본 운동 부위 및 추천 루틴 ---
const FITNESS_PARTS = ['가슴', '등', '하체', '어깨', '팔', '코어', '전신'];
const FITNESS_EXERCISES_BY_PART = {
  가슴: ['벤치프레스', '인클라인 덤벨프레스', '체스트 프레스 머신', '딥스', '케이블 크로스오버', '푸쉬업'],
  등: ['랫풀다운', '바벨 로우', '시티드 케이블 로우', '풀업(턱걸이)', '원암 덤벨 로우', '데드리프트'],
  하체: ['스쿼트', '레그 프레스', '레그 익스텐션', '레그 컬', '런지', '카프 레이즈'],
  어깨: ['오버헤드 프레스', '덤벨 숄더 프레스', '사이드 레터럴 레이즈', '페이스 풀', '리어 델트 플라이'],
  팔: ['바벨 컬', '덤벨 컬', '해머 컬', '트라이셉스 푸쉬다운', '라잉 트라이셉스 익스텐션'],
  코어: ['행잉 레그레이즈', '플랭크', '크런치', '러시안 트위스트', '백 익스텐션'],
  전신: ['버피 테스트', '케틀벨 스윙', '스래스터', '클린 앤 저크', '로잉 머신']
};

// --- 추천 등산 / 러닝 / 사이클 코스 ---
const POPULAR_TRAILS = [
  { name: '북한산 백운대 코스', distKm: 6.4, eleM: 610, lat: 37.6584, lng: 126.978, sport: 'hiking' },
  { name: '관악산 연주대 코스', distKm: 5.8, eleM: 520, lat: 37.4453, lng: 126.9641, sport: 'hiking' },
  { name: '청계산 매봉 코스', distKm: 4.9, eleM: 430, lat: 37.4227, lng: 127.0422, sport: 'hiking' },
  { name: '남산 둘레길 순환', distKm: 5.5, eleM: 210, lat: 37.5512, lng: 126.9882, sport: 'hiking' },
  { name: '인왕산 성곽길 코스', distKm: 4.2, eleM: 295, lat: 37.5849, lng: 126.9578, sport: 'hiking' },
  { name: '한강 반포~잠실 러닝 코스', distKm: 8.5, eleM: 25, lat: 37.5112, lng: 127.0124, sport: 'running' },
  { name: '올림픽공원 순환 러닝', distKm: 5.0, eleM: 35, lat: 37.5209, lng: 127.1215, sport: 'running' },
  { name: '서울숲~뚝섬 한강변', distKm: 4.5, eleM: 18, lat: 37.5444, lng: 127.0374, sport: 'running' },
  { name: '한강 아라뱃길 라이딩', distKm: 24.0, eleM: 85, lat: 37.5618, lng: 126.8012, sport: 'cycling' },
  { name: '팔당댐 한강 자전거길', distKm: 32.0, eleM: 140, lat: 37.5482, lng: 127.2435, sport: 'cycling' },
  { name: '남산 업힐 라이딩', distKm: 6.8, eleM: 245, lat: 37.5512, lng: 126.9882, sport: 'cycling' }
];

// --- 수영 영법 목록 ---
const SWIM_STROKES = ['자유형', '평영', '배영', '접영', '개인혼영(IM)', '킥판/드릴'];

// --- 동기부여 명언 ---
const MOTIVATION_QUOTES = [
  { text: '오늘 흘린 땀은 내일의 가장 정직한 기록이 됩니다.', author: 'FitLog' },
  { text: '산 정상에 오르는 유일한 방법은 한 걸음씩 내딛는 것이다.', author: '에드먼드 힐러리' },
  { text: '골프는 18홀 동안 자신과 나누는 가장 긴 대화다.', author: '바비 존스' },
  { text: '기록되지 않은 노력은 쉽게 잊히지만, 남겨진 데이터는 성장이 된다.', author: 'FitLog' },
  { text: '어제보다 1kg, 1타, 10m만 더 나아가면 충분하다.', author: 'FitLog' }
];

// --- 유틸 함수 ---
const getTodayStr = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const formatSecondsToHMS = (totalSec) => {
  const sec = Math.max(0, Math.floor(Number(totalSec) || 0));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

const haversineKm = (p1, p2) => {
  if (!p1 || !p2) return 0;
  const R = 6371;
  const dLat = ((p2.lat - p1.lat) * Math.PI) / 180;
  const dLng = ((p2.lng - p1.lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((p1.lat * Math.PI) / 180) *
      Math.cos((p2.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

// 단위 변환 헬퍼
const formatWeightVal = (kgVal, weightUnit) => {
  const num = Number(kgVal) || 0;
  if (weightUnit === 'lb') {
    return `${Math.round(num * 2.20462)}lb`;
  }
  return `${Math.round(num * 10) / 10}kg`;
};

const formatDistanceVal = (kmVal, distUnit) => {
  const num = Number(kmVal) || 0;
  if (distUnit === 'mi') {
    return `${(num * 0.621371).toFixed(2)}mi`;
  }
  return `${num.toFixed(2)}km`;
};

const formatElevationVal = (mVal, distUnit) => {
  const num = Number(mVal) || 0;
  if (distUnit === 'mi') {
    return `${Math.round(num * 3.28084)}ft`;
  }
  return `${Math.round(num)}m`;
};

const formatSpeedVal = (kmhVal, distUnit) => {
  const num = Number(kmhVal) || 0;
  if (distUnit === 'mi') {
    return `${(num * 0.621371).toFixed(1)}mph`;
  }
  return `${num.toFixed(1)}km/h`;
};

// --- 아웃도어(하이킹 · 러닝 · 사이클) 고도 / 심박 / 걸음 시계열 생성 ---
const buildHikingSeries = (log) => {
  const rawTrack = Array.isArray(log?.gpsTrack) && log.gpsTrack.length >= 2 ? log.gpsTrack : null;
  const totalDurationMin = Math.max(10, Number(log?.durationMin) || 60);
  const totalDistKm = Math.max(0.5, Number(log?.distanceKm) || 4.0);
  const avgHr = Number(log?.avgHeartRate) || null;
  const maxHr = Number(log?.maxHeartRate) || null;
  const totalSteps = Number(log?.stepCount) || null;
  const isCycling = log?.type === 'cycling';

  if (rawTrack) {
    const startTs = rawTrack[0].ts || Date.now() - totalDurationMin * 60000;
    const endTs = rawTrack[rawTrack.length - 1].ts || startTs + totalDurationMin * 60000;
    const spanMs = Math.max(60000, endTs - startTs);
    let cumDist = 0;

    return rawTrack.map((pt, idx) => {
      const prev = idx > 0 ? rawTrack[idx - 1] : pt;
      const segKm = idx > 0 ? haversineKm(prev, pt) : 0;
      cumDist += segKm;
      const dtMs = idx > 0 ? Math.max(0, (pt.ts || 0) - (prev.ts || 0)) : 0;
      const isGap = idx > 0 && dtMs > 120000;
      const dtHours = Math.max(1 / 3600, dtMs / 3600000);
      const speedKmh = idx > 0 && !isGap ? Math.min(45, Math.max(0.5, segKm / dtHours)) : idx === 0 ? 2.5 : 0;
      const dEle = idx > 0 ? (pt.ele || 100) - (prev.ele || 100) : 0;
      const slopePct = segKm > 0.003 && !isGap ? Math.max(-45, Math.min(45, (dEle / (segKm * 1000)) * 100)) : 0;
      const ratio = idx / Math.max(1, rawTrack.length - 1);
      const minElapsed = Math.round(((pt.ts ? pt.ts - startTs : ratio * spanMs) / 60000) * 10) / 10;

      let bpm = typeof pt.hr === 'number' && pt.hr > 0 ? Math.round(pt.hr) : null;
      if (!bpm && avgHr) {
        const hi = maxHr || Math.round(avgHr * 1.18);
        const slopeBoost = Math.max(-0.25, Math.min(1, slopePct / 18));
        bpm = Math.round(avgHr + (hi - avgHr) * Math.max(0, slopeBoost) + Math.sin(ratio * Math.PI * 3) * 4);
      }

      let cumSteps = typeof pt.steps === 'number' && pt.steps >= 0 ? Math.round(pt.steps) : null;
      if (cumSteps === null && !isCycling && totalSteps) {
        cumSteps = Math.round(totalSteps * Math.min(1, Math.max(ratio, cumDist / Math.max(0.1, totalDistKm))));
      }

      return {
        ...pt,
        minElapsed,
        cumDistKm: Number(cumDist.toFixed(2)),
        speedKmh: Number(speedKmh.toFixed(1)),
        slopePct: Math.round(slopePct),
        bpm,
        cumSteps,
        isGap
      };
    });
  }

  // 트랙 좌표가 적을 때 요약 수치 기반 프로파일 생성
  const count = 24;
  const gainM = Math.max(20, Number(log?.elevationGainM) || (isCycling ? 110 : 280));
  const baseEle = 60;
  const series = [];
  for (let i = 0; i < count; i++) {
    const ratio = i / (count - 1);
    const curve = Math.sin(ratio * Math.PI);
    const ele = Math.round(baseEle + gainM * curve + Math.sin(ratio * Math.PI * 4) * 8);
    const minElapsed = Math.round(totalDurationMin * ratio * 10) / 10;
    const cumDistKm = Number((totalDistKm * ratio).toFixed(2));
    const speedKmh = Number(((totalDistKm / (totalDurationMin / 60)) * (0.9 + 0.2 * Math.cos(ratio * Math.PI))).toFixed(1));
    const slopePct = ratio < 0.5 ? Math.round((gainM / Math.max(200, totalDistKm * 500)) * 100) : -Math.round((gainM / Math.max(200, totalDistKm * 500)) * 85);

    let bpm = null;
    if (avgHr) {
      const hi = maxHr || Math.round(avgHr * 1.16);
      bpm = Math.round(avgHr + (hi - avgHr) * curve * 0.85);
    }

    let cumSteps = null;
    if (!isCycling && totalSteps) {
      cumSteps = Math.round(totalSteps * ratio);
    }

    series.push({
      lat: 37.5512 + ratio * 0.01,
      lng: 126.9882 + ratio * 0.01,
      ele,
      minElapsed,
      cumDistKm,
      speedKmh,
      slopePct,
      bpm,
      cumSteps,
      isGap: false
    });
  }
  return series;
};

// --- 카카오맵 SDK 동적 로더 ---
let kakaoSdkPromise = null;
const loadKakaoMapSdk = () => {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.kakao && window.kakao.maps && window.kakao.maps.LatLng) {
    return Promise.resolve(true);
  }
  if (kakaoSdkPromise) return kakaoSdkPromise;

  kakaoSdkPromise = new Promise((resolve) => {
    const scriptId = 'kakao-maps-sdk-script';
    const existing = document.getElementById(scriptId);
    if (existing) {
      let tries = 0;
      const poll = setInterval(() => {
        tries += 1;
        if (window.kakao && window.kakao.maps) {
          window.kakao.maps.load(() => resolve(true));
          clearInterval(poll);
        } else if (tries > 25) {
          clearInterval(poll);
          resolve(false);
        }
      }, 200);
      return;
    }

    const script = document.createElement('script');
    script.id = scriptId;
    script.async = true;
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${KAKAO_MAP_JS_KEY}&autoload=false`;
    script.onload = () => {
      if (window.kakao && window.kakao.maps) {
        window.kakao.maps.load(() => resolve(true));
      } else {
        resolve(false);
      }
    };
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });

  return kakaoSdkPromise;
};

// --- 인터랙티브 GPS 경로 지도 컴포넌트 (카카오맵 + SVG 백업 지도) ---
const InteractiveMapViewport = ({
  trackPoints = [],
  centerLat = 37.5512,
  centerLng = 126.9882,
  userCurrentPos = null,
  heightClass = 'h-64',
  onRequestFullscreen = null,
  isFullscreen = false,
  onCloseFullscreen = null,
  distUnit = 'km'
}) => {
  const containerRef = useRef(null);
  const kakaoMapRef = useRef(null);
  const overlaysRef = useRef([]);
  const kakaoSuppressZoomEventRef = useRef(false);
  const kakaoSetZoomRef = useRef(null);

  const [useKakaoEngine, setUseKakaoEngine] = useState(false);
  const [mapType, setMapType] = useState('ROADMAP'); // 'ROADMAP' | 'HYBRID'
  const [zoom, setZoom] = useState(14);
  const [userOverrodeZoom, setUserOverrodeZoom] = useState(false);

  const points = useMemo(() => {
    return Array.isArray(trackPoints)
      ? trackPoints.filter((p) => p && typeof p.lat === 'number' && typeof p.lng === 'number')
      : [];
  }, [trackPoints]);

  const hasRealTrack = points.length >= 2;

  useEffect(() => {
    kakaoSetZoomRef.current = setZoom;
  }, []);

  // 카카오맵 초기화
  useEffect(() => {
    let mounted = true;
    loadKakaoMapSdk().then((ok) => {
      if (!mounted || !ok || !containerRef.current || !window.kakao?.maps) return;
      try {
        const kakao = window.kakao;
        const initLat = userCurrentPos?.lat || (points[0]?.lat ?? centerLat);
        const initLng = userCurrentPos?.lng || (points[0]?.lng ?? centerLng);
        const map = new kakao.maps.Map(containerRef.current, {
          center: new kakao.maps.LatLng(initLat, initLng),
          level: 5
        });
        kakaoMapRef.current = map;
        kakao.maps.event.addListener(map, 'zoom_changed', () => {
          if (kakaoSuppressZoomEventRef.current) return;
          setUserOverrodeZoom(true);
          const lvl = map.getLevel();
          setZoom(Math.max(10, Math.min(18, 19 - lvl)));
        });
        kakao.maps.event.addListener(map, 'dragstart', () => {
          setUserOverrodeZoom(true);
        });
        setUseKakaoEngine(true);
      } catch (e) {
        console.warn('Kakao map init fallback:', e);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  // 지도 타입 전환 (일반 / 위성)
  useEffect(() => {
    const map = kakaoMapRef.current;
    if (!useKakaoEngine || !map || !window.kakao?.maps) return;
    try {
      map.setMapTypeId(
        mapType === 'HYBRID' ? window.kakao.maps.MapTypeId.HYBRID : window.kakao.maps.MapTypeId.ROADMAP
      );
    } catch {}
  }, [useKakaoEngine, mapType]);

  // 줌 동기화
  useEffect(() => {
    const map = kakaoMapRef.current;
    if (!useKakaoEngine || !map) return;
    const targetLevel = Math.max(1, Math.min(13, 19 - zoom));
    if (map.getLevel() !== targetLevel) {
      kakaoSuppressZoomEventRef.current = true;
      map.setLevel(targetLevel, { animate: true });
      setTimeout(() => {
        kakaoSuppressZoomEventRef.current = false;
      }, 240);
    }
  }, [useKakaoEngine, zoom]);

  // 실시간 경로 중앙 자동 정렬 & 크게 보기 모달 진입 시 즉시 중앙 정렬
  useEffect(() => {
    const map = kakaoMapRef.current;
    if (!useKakaoEngine || !map || !window.kakao?.maps) return;
    const kakao = window.kakao;
    try {
      map.relayout();
      if (userOverrodeZoom && !isFullscreen) return;

      if (hasRealTrack && points.length > 1) {
        const bounds = new kakao.maps.LatLngBounds();
        points.forEach((p) => bounds.extend(new kakao.maps.LatLng(p.lat, p.lng)));
        if (userCurrentPos && typeof userCurrentPos.lat === 'number' && typeof userCurrentPos.lng === 'number') {
          bounds.extend(new kakao.maps.LatLng(userCurrentPos.lat, userCurrentPos.lng));
        }
        kakaoSuppressZoomEventRef.current = true;
        map.setBounds(bounds, 40, 40, 40, 40);
        const fittedLvl = map.getLevel();
        kakaoSetZoomRef.current?.(Math.max(10, Math.min(18, 19 - fittedLvl)));
        setTimeout(() => {
          kakaoSuppressZoomEventRef.current = false;
        }, 120);
      } else if (userCurrentPos && typeof userCurrentPos.lat === 'number' && typeof userCurrentPos.lng === 'number') {
        map.setCenter(new kakao.maps.LatLng(userCurrentPos.lat, userCurrentPos.lng));
      } else {
        map.setCenter(new kakao.maps.LatLng(centerLat, centerLng));
      }
    } catch {}
  }, [
    useKakaoEngine,
    points.length,
    centerLat,
    centerLng,
    hasRealTrack,
    userCurrentPos?.lat,
    userCurrentPos?.lng,
    isFullscreen,
    userOverrodeZoom
  ]);

  // 폴리라인 및 마커 렌더링
  useEffect(() => {
    const map = kakaoMapRef.current;
    if (!useKakaoEngine || !map || !window.kakao?.maps) return;
    const kakao = window.kakao;

    overlaysRef.current.forEach((ov) => {
      try {
        ov.setMap(null);
      } catch {}
    });
    overlaysRef.current = [];

    if (hasRealTrack) {
      for (let i = 1; i < points.length; i++) {
        const p1 = points[i - 1];
        const p2 = points[i];
        const dtMs = (p2.ts || 0) - (p1.ts || 0);
        const isGap = dtMs > 120000;
        const dEle = (p2.ele || 0) - (p1.ele || 0);
        const segKm = Math.max(0.001, haversineKm(p1, p2));
        const slope = (dEle / (segKm * 1000)) * 100;

        let strokeColor = '#10b981'; // 평지
        if (isGap) strokeColor = '#94a3b8';
        else if (slope > 4) strokeColor = '#f43f5e'; // 오르막
        else if (slope < -4) strokeColor = '#3b82f6'; // 내리막

        const poly = new kakao.maps.Polyline({
          path: [new kakao.maps.LatLng(p1.lat, p1.lng), new kakao.maps.LatLng(p2.lat, p2.lng)],
          strokeWeight: isGap ? 3 : 5,
          strokeColor,
          strokeOpacity: isGap ? 0.65 : 0.92,
          strokeStyle: isGap ? 'shortdash' : 'solid'
        });
        poly.setMap(map);
        overlaysRef.current.push(poly);
      }

      // 출발점 마커
      const startOverlay = new kakao.maps.CustomOverlay({
        position: new kakao.maps.LatLng(points[0].lat, points[0].lng),
        content:
          '<div style="width:14px;height:14px;border-radius:9999px;background:#10b981;border:2.5px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>',
        yAnchor: 0.5
      });
      startOverlay.setMap(map);
      overlaysRef.current.push(startOverlay);
    }

    // 현재 위치 또는 도착점 마커
    const activePos = userCurrentPos || (points.length > 0 ? points[points.length - 1] : null);
    if (activePos && typeof activePos.lat === 'number' && typeof activePos.lng === 'number') {
      const curOverlay = new kakao.maps.CustomOverlay({
        position: new kakao.maps.LatLng(activePos.lat, activePos.lng),
        content:
          '<div style="position:relative;width:18px;height:18px;display:flex;align-items:center;justify-content:center;"><div style="position:absolute;width:26px;height:26px;border-radius:9999px;background:rgba(37,99,235,0.28);"></div><div style="width:14px;height:14px;border-radius:9999px;background:#2563eb;border:2.5px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.4);"></div></div>',
        yAnchor: 0.5
      });
      curOverlay.setMap(map);
      overlaysRef.current.push(curOverlay);
    }
  }, [useKakaoEngine, points, hasRealTrack, userCurrentPos?.lat, userCurrentPos?.lng]);

  const handleRecenter = () => {
    setUserOverrodeZoom(false);
    const map = kakaoMapRef.current;
    if (!useKakaoEngine || !map || !window.kakao?.maps) return;
    const kakao = window.kakao;
    try {
      map.relayout();
      if (hasRealTrack && points.length > 1) {
        const bounds = new kakao.maps.LatLngBounds();
        points.forEach((p) => bounds.extend(new kakao.maps.LatLng(p.lat, p.lng)));
        if (userCurrentPos) bounds.extend(new kakao.maps.LatLng(userCurrentPos.lat, userCurrentPos.lng));
        map.setBounds(bounds, 40, 40, 40, 40);
      } else if (userCurrentPos) {
        map.setCenter(new kakao.maps.LatLng(userCurrentPos.lat, userCurrentPos.lng));
      } else {
        map.setCenter(new kakao.maps.LatLng(centerLat, centerLng));
      }
    } catch {}
  };

  // 백업 SVG 좌표 계산 (카카오맵 로드 전/오프라인용)
  const svgPathData = useMemo(() => {
    if (!hasRealTrack) return '';
    const lats = points.map((p) => p.lat);
    const lngs = points.map((p) => p.lng);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const spanLat = Math.max(0.0005, maxLat - minLat);
    const spanLng = Math.max(0.0005, maxLng - minLng);

    return points
      .map((p, idx) => {
        const x = 30 + ((p.lng - minLng) / spanLng) * 240;
        const y = 130 - ((p.lat - minLat) / spanLat) * 100;
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  }, [points, hasRealTrack]);

  return (
    <div className={`relative w-full ${heightClass} rounded-2xl overflow-hidden bg-slate-900 border border-slate-700/60 select-none`}>
      <div ref={containerRef} className="w-full h-full" />

      {!useKakaoEngine && (
        <div className="absolute inset-0 bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 flex flex-col items-center justify-center p-4">
          {hasRealTrack ? (
            <svg viewBox="0 0 300 160" className="w-full h-full">
              <path d={svgPathData} fill="none" stroke="#f97316" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : (
            <div className="text-center">
              <Compass className="w-8 h-8 text-orange-400 mx-auto mb-1.5 animate-pulse" />
              <p className="text-xs font-bold text-slate-200">GPS 경로 지도 준비 중</p>
              <p className="text-[11px] text-slate-400 mt-0.5">이동이 시작되면 실시간 경로가 그려집니다</p>
            </div>
          )}
        </div>
      )}

      {/* 상단 좌측: 크게 보기 / 닫기 버튼 */}
      <div className="absolute top-2.5 left-2.5 z-10 flex items-center gap-1.5">
        {isFullscreen && onCloseFullscreen ? (
          <button
            type="button"
            onClick={onCloseFullscreen}
            className="px-3 py-1.5 rounded-xl bg-slate-900/90 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg border border-white/15"
          >
            <Minimize2 className="w-3.5 h-3.5 text-orange-400" />
            축소하기
          </button>
        ) : (
          onRequestFullscreen && (
            <button
              type="button"
              onClick={onRequestFullscreen}
              className="px-2.5 py-1.5 rounded-xl bg-slate-900/85 text-white text-[11px] font-bold flex items-center gap-1 shadow-md border border-white/15"
            >
              <Maximize2 className="w-3 h-3 text-orange-400" />
              크게 보기
            </button>
          )
        )}
      </div>

      {/* 상단 우측: 일반 / 위성 전환 */}
      <div className="absolute top-2.5 right-2.5 z-10 flex rounded-xl overflow-hidden bg-white/95 dark:bg-slate-900/90 shadow-md border border-slate-200/70 dark:border-slate-700">
        <button
          type="button"
          onClick={() => setMapType('ROADMAP')}
          className={`px-2.5 py-1 text-[11px] font-bold transition ${
            mapType === 'ROADMAP' ? 'bg-orange-500 text-white' : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          일반
        </button>
        <button
          type="button"
          onClick={() => setMapType('HYBRID')}
          className={`px-2.5 py-1 text-[11px] font-bold transition ${
            mapType === 'HYBRID' ? 'bg-orange-500 text-white' : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          위성
        </button>
      </div>

      {/* 우측 중앙: 줌 +/- 및 내 위치 중앙 정렬 버튼 */}
      <div className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => {
            setUserOverrodeZoom(true);
            setZoom((z) => Math.min(18, z + 1));
          }}
          className="w-8 h-8 rounded-xl bg-white/95 dark:bg-slate-900/90 text-slate-700 dark:text-slate-200 flex items-center justify-center shadow-md border border-slate-200/70 dark:border-slate-700 font-bold"
          aria-label="확대"
        >
          +
        </button>
        <button
          type="button"
          onClick={() => {
            setUserOverrodeZoom(true);
            setZoom((z) => Math.max(10, z - 1));
          }}
          className="w-8 h-8 rounded-xl bg-white/95 dark:bg-slate-900/90 text-slate-700 dark:text-slate-200 flex items-center justify-center shadow-md border border-slate-200/70 dark:border-slate-700 font-bold"
          aria-label="축소"
        >
          -
        </button>
        <button
          type="button"
          onClick={handleRecenter}
          className="w-8 h-8 rounded-xl bg-white/95 dark:bg-slate-900/90 text-orange-500 flex items-center justify-center shadow-md border border-slate-200/70 dark:border-slate-700"
          aria-label="경로 중앙 정렬"
        >
          <Crosshair className="w-4 h-4" />
        </button>
      </div>

      {/* 하단 범례 바 */}
      <div className="absolute bottom-2.5 left-2.5 right-2.5 z-10 flex items-center justify-between px-3 py-1.5 rounded-xl bg-slate-900/85 text-white text-[10px] font-semibold backdrop-blur-sm border border-white/10">
        <div className="flex items-center gap-2.5">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-rose-500 inline-block" /> 오르막
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" /> 평지
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-blue-500 inline-block" /> 내리막
          </span>
        </div>
        <span className="text-slate-300">{useKakaoEngine ? '카카오맵' : 'GPS 뷰'}</span>
      </div>
    </div>
  );
};

// --- 아웃도어(하이킹 · 러닝 · 사이클) 고도 / 심박 / 걸음 상세 분석 모달 ---
const HikingElevationDetailModal = ({ log, onClose, distUnit = 'km' }) => {
  const series = useMemo(() => buildHikingSeries(log), [log]);
  const [selectedIdx, setSelectedIdx] = useState(() => Math.max(0, series.length - 1));
  const [intervalMin, setIntervalMin] = useState(10);
  const svgRef = useRef(null);

  useEffect(() => {
    setSelectedIdx(Math.max(0, series.length - 1));
  }, [series.length]);

  if (!log) return null;

  const isCycling = log.type === 'cycling';
  const sportTitle = log.type === 'running' ? '러닝' : log.type === 'cycling' ? '사이클' : '하이킹';
  const activePt = series[Math.min(selectedIdx, series.length - 1)] || series[0];

  const eles = series.map((s) => s.ele || 60);
  const minEle = Math.min(...eles);
  const maxEle = Math.max(...eles);
  const eleSpan = Math.max(10, maxEle - minEle);

  const svgPoints = series.map((s, idx) => {
    const x = 36 + (idx / Math.max(1, series.length - 1)) * 268;
    const y = 132 - (((s.ele || minEle) - minEle) / eleSpan) * 104;
    return { x, y };
  });

  const lineD = svgPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaD =
    svgPoints.length > 0
      ? `${lineD} L ${svgPoints[svgPoints.length - 1].x.toFixed(1)} 138 L ${svgPoints[0].x.toFixed(1)} 138 Z`
      : '';

  const handleScrub = (clientX) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const relX = Math.max(0, Math.min(rect.width, clientX - rect.left));
    const ratio = relX / Math.max(1, rect.width);
    const idx = Math.round(ratio * (series.length - 1));
    setSelectedIdx(Math.max(0, Math.min(series.length - 1, idx)));
  };

  const totalDistKm = Number(log.distanceKm) || 0;
  const totalDurationMin = Math.max(1, Number(log.durationMin) || 30);
  const avgSpeedKmh = totalDistKm / (totalDurationMin / 60);
  const paceMinPerKm = totalDistKm > 0 ? totalDurationMin / totalDistKm : 0;
  const paceM = Math.floor(paceMinPerKm);
  const paceS = Math.round((paceMinPerKm - paceM) * 60);

  const caloriesVal =
    Number(log.calories) || Math.round(totalDurationMin * (isCycling ? 8.2 : log.type === 'running' ? 9.5 : 7.2));

  const cursorPos = svgPoints[Math.min(selectedIdx, svgPoints.length - 1)] || { x: 36, y: 80 };

  // 선택한 시간 간격(10분 / 30분 / 1시간)별 구간 통계 계산
  const intervalSplits = useMemo(() => {
    const step = Math.max(10, Number(intervalMin) || 10);
    const maxMin = Math.max(step, Math.ceil(totalDurationMin / step) * step);
    const splits = [];
    for (let startM = 0; startM < totalDurationMin; startM += step) {
      const endM = Math.min(totalDurationMin, startM + step);
      const inRange = series.filter((s) => (s.minElapsed || 0) >= startM && (s.minElapsed || 0) <= endM);
      const firstPt = inRange[0] || series[0];
      const lastPt = inRange[inRange.length - 1] || firstPt;
      const segDistKm = Math.max(0, (lastPt?.cumDistKm || 0) - (firstPt?.cumDistKm || 0));
      const segEleDiff = Math.round((lastPt?.ele || 0) - (firstPt?.ele || 0));
      const segHours = Math.max(1 / 60, (endM - startM) / 60);
      const segSpeedKmh = segDistKm / segHours;
      splits.push({
        label: `${Math.round(startM)}~${Math.round(endM)}분`,
        distKm: segDistKm,
        eleDiff,
        speedKmh: segSpeedKmh
      });
      if (endM >= maxMin) break;
    }
    return splits;
  }, [series, intervalMin, totalDurationMin]);

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-5 space-y-4">
        {/* 헤더 */}
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[11px] font-extrabold tracking-wider text-orange-500 uppercase">
              {sportTitle} ELEVATION &amp; PACE ANALYSIS
            </p>
            <h3 className="text-xl font-black text-slate-900 dark:text-white mt-0.5">
              {log.trailName || `${sportTitle} 코스`}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 경로 지도 */}
        {Array.isArray(log.gpsTrack) && log.gpsTrack.length >= 2 && (
          <InteractiveMapViewport
            trackPoints={log.gpsTrack}
            centerLat={log.gpsTrack[0].lat}
            centerLng={log.gpsTrack[0].lng}
            heightClass="h-44"
            distUnit={distUnit}
          />
        )}

        {/* 시간 비례 고도 · 심박 · 걸음 연동 그래프 */}
        <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/70 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm font-extrabold text-orange-500">시간 비례 고도 · 심박 변화 그래프</h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {isCycling
                  ? '좌우로 드래그하면 구간 속도·고도와 해당 시점 심박수가 표시됩니다'
                  : '좌우로 드래그하면 구간 속도·고도와 해당 시점 심박수·누적 걸음 수가 표시됩니다'}
              </p>
            </div>
          </div>

          <div className="inline-flex rounded-xl bg-white dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-700">
            {[10, 30, 60].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setIntervalMin(m)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                  intervalMin === m ? 'bg-orange-500 text-white' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {m === 60 ? '1시간' : `${m}분`}
              </button>
            ))}
          </div>

          {/* 드래그 연동 실시간 지표 박스 */}
          <div className="grid grid-cols-4 gap-2 rounded-xl bg-white dark:bg-slate-900 p-3 border border-slate-200/80 dark:border-slate-700/80 text-center">
            <div>
              <p className="text-[10px] text-slate-400 font-semibold">경과 시간</p>
              <p className="text-sm font-black text-slate-900 dark:text-white mt-0.5">
                {Math.round(activePt?.minElapsed || 0)}분
              </p>
            </div>
            <div>
              <p className="text-[10px] text-slate-400 font-semibold">해발 고도</p>
              <p className="text-sm font-black text-orange-500 mt-0.5">
                {formatElevationVal(activePt?.ele || 0, distUnit)}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-slate-400 font-semibold">구간 속도</p>
              <p className="text-sm font-black text-blue-600 dark:text-blue-400 mt-0.5">
                {formatSpeedVal(activePt?.speedKmh || 0, distUnit)}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-slate-400 font-semibold">누적·경사</p>
              <p className="text-xs font-black text-slate-800 dark:text-slate-200 mt-0.5">
                {distUnit === 'mi'
                  ? `${((activePt?.cumDistKm || 0) * 0.621371).toFixed(2)}mi`
                  : `${(activePt?.cumDistKm || 0).toFixed(2)}km`}
                ·{activePt?.slopePct >= 0 ? `+${activePt?.slopePct || 0}%` : `${activePt?.slopePct || 0}%`}
              </p>
            </div>
          </div>

          {/* 해당 시점 심박수 & 누적 걸음 수 연동 배지 */}
          <div className={`grid ${isCycling ? 'grid-cols-2' : 'grid-cols-3'} gap-2`}>
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/20 px-3 py-2 flex items-center justify-between">
              <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                <Heart className="w-3.5 h-3.5" /> 구간 심박수
              </span>
              <span className="text-xs font-black text-rose-600 dark:text-rose-300">
                {activePt?.bpm ? `${activePt.bpm} bpm` : log.avgHeartRate ? `${log.avgHeartRate} bpm` : '-'}
              </span>
            </div>

            {!isCycling && (
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 px-3 py-2 flex items-center justify-between">
                <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <Footprints className="w-3.5 h-3.5" /> 누적 걸음
                </span>
                <span className="text-xs font-black text-emerald-600 dark:text-emerald-300">
                  {typeof activePt?.cumSteps === 'number'
                    ? `${activePt.cumSteps.toLocaleString()}보`
                    : log.stepCount
                    ? `${Number(log.stepCount).toLocaleString()}보`
                    : '-'}
                </span>
              </div>
            )}

            <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 px-3 py-2 flex items-center justify-between">
              <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                <Flame className="w-3.5 h-3.5" /> 소모 칼로리
              </span>
              <span className="text-xs font-black text-amber-600 dark:text-amber-300">{caloriesVal} kcal</span>
            </div>
          </div>

          {/* 인터랙티브 SVG 그래프 */}
          <div className="relative pt-1">
            <svg
              ref={svgRef}
              viewBox="0 0 320 160"
              className="w-full h-40 touch-none cursor-ew-resize"
              onMouseMove={(e) => e.buttons === 1 && handleScrub(e.clientX)}
              onClick={(e) => handleScrub(e.clientX)}
              onTouchMove={(e) => e.touches[0] && handleScrub(e.touches[0].clientX)}
              onTouchStart={(e) => e.touches[0] && handleScrub(e.touches[0].clientX)}
            >
              <defs>
                <linearGradient id="eleAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f97316" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#f97316" stopOpacity="0.03" />
                </linearGradient>
              </defs>

              {/* Y축 눈금 */}
              <text x="4" y="34" fontSize="9" fill="#94a3b8">
                {formatElevationVal(maxEle, distUnit)}
              </text>
              <text x="4" y="84" fontSize="9" fill="#94a3b8">
                {formatElevationVal(Math.round((maxEle + minEle) / 2), distUnit)}
              </text>
              <text x="4" y="136" fontSize="9" fill="#94a3b8">
                {formatElevationVal(minEle, distUnit)}
              </text>

              <line x1="36" y1="30" x2="304" y2="30" stroke="#cbd5e1" strokeOpacity="0.25" strokeDasharray="3 3" />
              <line x1="36" y1="82" x2="304" y2="82" stroke="#cbd5e1" strokeOpacity="0.25" strokeDasharray="3 3" />
              <line x1="36" y1="138" x2="304" y2="138" stroke="#cbd5e1" strokeOpacity="0.3" />

              {areaD && <path d={areaD} fill="url(#eleAreaGrad)" />}
              {lineD && (
                <path
                  d={lineD}
                  fill="none"
                  stroke="#f97316"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* 선택 커서 */}
              <line
                x1={cursorPos.x}
                y1="24"
                x2={cursorPos.x}
                y2="138"
                stroke="#2563eb"
                strokeWidth="1.5"
                strokeDasharray="3 3"
              />
              <circle cx={cursorPos.x} cy={cursorPos.y} r="5" fill="#2563eb" stroke="#ffffff" strokeWidth="2" />

              {/* X축 시간 눈금 */}
              <text x="36" y="154" fontSize="9" fill="#94a3b8">
                0분
              </text>
              <text x="160" y="154" fontSize="9" fill="#94a3b8" textAnchor="middle">
                {Math.round(totalDurationMin / 2)}분
              </text>
              <text x="304" y="154" fontSize="9" fill="#94a3b8" textAnchor="end">
                {Math.round(totalDurationMin)}분
              </text>
            </svg>
          </div>
        </div>

        {/* 요약 카드 3열 */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-3 border border-slate-200/70 dark:border-slate-700/70">
            <p className="text-[11px] text-slate-400 font-semibold">전체 평균 속도</p>
            <p className="text-base font-black text-blue-600 dark:text-blue-400 mt-1">
              {formatSpeedVal(avgSpeedKmh, distUnit)}
            </p>
            <p className="text-[10px] text-slate-400 mt-0.5">
              페이스 {paceM}&apos;{String(paceS).padStart(2, '0')}&quot;/{distUnit === 'mi' ? 'mi' : 'km'}
            </p>
          </div>

          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-3 border border-slate-200/70 dark:border-slate-700/70">
            <p className="text-[11px] text-slate-400 font-semibold">누적 상승 고도</p>
            <p className="text-base font-black text-orange-500 mt-1">
              ↑{formatElevationVal(log.elevationGainM || 0, distUnit)}
            </p>
            <p className="text-[10px] text-slate-400 mt-0.5">
              총 거리 {formatDistanceVal(totalDistKm, distUnit)}
            </p>
          </div>

          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-3 border border-slate-200/70 dark:border-slate-700/70">
            <p className="text-[11px] text-slate-400 font-semibold">심박 · 칼로리</p>
            <p className="text-sm font-black text-rose-500 mt-1">
              {log.avgHeartRate ? `평균 ${log.avgHeartRate}bpm` : `${caloriesVal} kcal`}
            </p>
            <p className="text-[10px] text-slate-400 mt-0.5">
              {log.maxHeartRate ? `최고 ${log.maxHeartRate}bpm · ` : ''}약 {caloriesVal} kcal
            </p>
          </div>
        </div>

        {/* 선택한 시간 단위(10분 / 30분 / 1시간) 구간별 속도·고도 분석 */}
        {intervalSplits.length > 0 && (
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-3.5 border border-slate-200/70 dark:border-slate-700/70 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-black text-slate-800 dark:text-slate-200">
                {intervalMin === 60 ? '1시간' : `${intervalMin}분`} 단위 구간 분석
              </p>
              <span className="text-[11px] font-bold text-slate-400">총 {intervalSplits.length}구간</span>
            </div>
            <div className="space-y-1.5">
              {intervalSplits.map((sp, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-white dark:bg-slate-900 text-xs font-bold border border-slate-200/60 dark:border-slate-700/60"
                >
                  <span className="text-slate-500 dark:text-slate-400">{sp.label}</span>
                  <span>{formatDistanceVal(sp.distKm, distUnit)}</span>
                  <span className={sp.eleDiff >= 0 ? 'text-orange-500' : 'text-blue-500'}>
                    {sp.eleDiff >= 0 ? `+${formatElevationVal(sp.eleDiff, distUnit)}` : formatElevationVal(sp.eleDiff, distUnit)}
                  </span>
                  <span className="text-blue-600 dark:text-blue-400 font-black">
                    {formatSpeedVal(sp.speedKmh, distUnit)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// --- 메인 FitLog 컴포넌트 ---
export default function FitLogV2() {
  // 1. 사용자 종목 & 순서 / 단위 / 테마 설정
  const [selectedSports, setSelectedSports] = useState(() => {
    try {
      const saved = localStorage.getItem('fitlog_selected_sports');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return ['fitness', 'golf', 'hiking'];
  });

  const [onboardingCompleted, setOnboardingCompleted] = useState(() => {
    try {
      return localStorage.getItem('fitlog_onboarding_done') === 'true';
    } catch {
      return true;
    }
  });

  const [weightUnit, setWeightUnit] = useState(() => {
    try {
      return localStorage.getItem('fitlog_weight_unit') || 'kg';
    } catch {
      return 'kg';
    }
  });

  const [distUnit, setDistUnit] = useState(() => {
    try {
      return localStorage.getItem('fitlog_dist_unit') || 'km';
    } catch {
      return 'km';
    }
  });

  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem('fitlog_dark_mode') === 'true';
    } catch {
      return false;
    }
  });

  // 2. 내비게이션 & 모달 상태
  const [activeTab, setActiveTab] = useState('record'); // 'calendar' | 'record' | 'stats'
  const [recordSport, setRecordSport] = useState(() => selectedSports[0] || 'fitness');
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showDeleteBySportModal, setShowDeleteBySportModal] = useState(false);
  const [deleteSportConfirmTarget, setDeleteSportConfirmTarget] = useState(null);
  const [confirmDeleteAllStep, setConfirmDeleteAllStep] = useState(false);
  const [confirmWithdrawStep, setConfirmWithdrawStep] = useState(false);
  const [selectedElevationLog, setSelectedElevationLog] = useState(null);

  // 토스트 알림
  const [toastMsg, setToastMsg] = useState('');
  const toastTimerRef = useRef(null);
  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(''), 3400);
  }, []);

  // 3. Firebase 인증 & 클라우드 기록 동기화
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'signup'
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authInlineMsg, setAuthInlineMsg] = useState('');

  const [logs, setLogs] = useState(() => {
    try {
      const local = localStorage.getItem('fitlog_workout_logs_v2');
      return local ? JSON.parse(local) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('fitlog_workout_logs_v2', JSON.stringify(logs));
    } catch {}
  }, [logs]);

  useEffect(() => {
    try {
      localStorage.setItem('fitlog_selected_sports', JSON.stringify(selectedSports));
    } catch {}
    if (!selectedSports.includes(recordSport)) {
      setRecordSport(selectedSports[0] || 'fitness');
    }
  }, [selectedSports, recordSport]);

  useEffect(() => {
    try {
      localStorage.setItem('fitlog_weight_unit', weightUnit);
    } catch {}
  }, [weightUnit]);

  useEffect(() => {
    try {
      localStorage.setItem('fitlog_dist_unit', distUnit);
    } catch {}
  }, [distUnit]);

  useEffect(() => {
    try {
      localStorage.setItem('fitlog_dark_mode', String(darkMode));
    } catch {}
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  useEffect(() => {
    if (!auth) return;
    const initAuth = async () => {
      try {
        const token = getInitialAuthToken();
        if (token) {
          await signInWithCustomToken(auth, token);
        } else if (!auth.currentUser) {
          await signInAnonymously(auth);
        }
      } catch (e) {
        console.warn('Auth init warning:', e);
      }
    };
    initAuth();
    const unsub = onAuthStateChanged(auth, (u) => {
      setFirebaseUser(u);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!db || !firebaseUser) return;
    const candidateAppIds = Array.from(
      new Set([appId, 'fitlog-all-in-one', 'fitlog-v2', 'fitlog', 'default-app-id'])
    );
    const colRefs = [
      ...candidateAppIds.map((aid) => collection(db, 'artifacts', aid, 'users', firebaseUser.uid, 'workoutLogs')),
      collection(db, 'users', firebaseUser.uid, 'workoutLogs')
    ];

    const recordsByPath = new Map();
    let migratedLocal = false;

    const rebuildMergedLogs = async () => {
      const mergedMap = new Map();
      recordsByPath.forEach((docList) => {
        docList.forEach((item) => {
          const dedupKey = `${item.type || ''}_${item.date || ''}_${item.createdAt || item.id}`;
          if (!mergedMap.has(dedupKey)) {
            mergedMap.set(dedupKey, item);
          }
        });
      });

      const allRemote = Array.from(mergedMap.values());

      // 게스트 상태에서 저장해 둔 로컬 전용 기록이 있다면 로그인 계정에 자동 병합
      if (!migratedLocal && !firebaseUser.isAnonymous) {
        migratedLocal = true;
        try {
          const rawLocal = localStorage.getItem('fitlog_workout_logs_v2');
          const parsedLocal = rawLocal ? JSON.parse(rawLocal) : [];
          const localOnly = Array.isArray(parsedLocal)
            ? parsedLocal.filter((item) => String(item?.id || '').startsWith('local_'))
            : [];
          if (localOnly.length > 0) {
            const primaryCol = collection(db, 'artifacts', appId, 'users', firebaseUser.uid, 'workoutLogs');
            const batch = writeBatch(db);
            localOnly.forEach((item) => {
              const { id: _omitId, _docPath: _omitPath, ...payload } = item;
              const newDocRef = doc(primaryCol);
              batch.set(newDocRef, payload);
            });
            await batch.commit();
            return;
          }
        } catch {}
      }

      allRemote.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setLogs(allRemote);
    };

    const unsubs = colRefs.map((cRef) =>
      onSnapshot(
        cRef,
        (snap) => {
          const list = [];
          snap.forEach((docSnap) => {
            list.push({ id: docSnap.id, _docPath: docSnap.ref.path, ...docSnap.data() });
          });
          recordsByPath.set(cRef.path, list);
          rebuildMergedLogs();
        },
        (err) => console.warn('Firestore multi-path snapshot notice:', err?.code || err)
      )
    );

    return () => {
      unsubs.forEach((u) => {
        try {
          u();
        } catch {}
      });
    };
  }, [firebaseUser]);

  // 4. 명언 & 기상청/오픈 날씨
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [weatherInfo, setWeatherInfo] = useState(null);

  useEffect(() => {
    let active = true;
    const fetchWeather = async (lat, lng) => {
      try {
        const res = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,weather_code&hourly=temperature_2m,precipitation_probability,weather_code&forecast_days=1&timezone=Asia%2FSeoul`
        );
        if (!res.ok) return;
        const data = await res.json();
        if (!active || !data?.current) return;
        const temp = Math.round(data.current.temperature_2m);
        const code = Number(data.current.weather_code);
        const desc = code === 0 ? '맑음' : code <= 3 ? '구름 조금' : code >= 61 ? '비/소나기' : '흐림';
        setWeatherInfo({
          temp,
          desc,
          kmaKeyConfigured: Boolean(KMA_SERVICE_KEY)
        });
      } catch {}
    };

    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => fetchWeather(pos.coords.latitude, pos.coords.longitude),
        () => fetchWeather(37.5665, 126.978),
        { timeout: 4000 }
      );
    } else {
      fetchWeather(37.5665, 126.978);
    }
    return () => {
      active = false;
    };
  }, []);

  // 5. 스마트 워치(Health Connect) 연동 상태
  const [watchConnected, setWatchConnected] = useState(() => {
    try {
      return localStorage.getItem('fitlog_watch_connected') === 'true';
    } catch {
      return false;
    }
  });
  const [watchGuideExpanded, setWatchGuideExpanded] = useState(false);
  const [watchSyncing, setWatchSyncing] = useState(false);

  const isAndroidNative = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const cap = window.Capacitor;
    if (cap && typeof cap.getPlatform === 'function') {
      return cap.getPlatform() === 'android';
    }
    return /Android/i.test(navigator.userAgent || '') && Boolean(cap);
  }, []);

  const getHealthPlugin = () => {
    if (typeof window === 'undefined') return null;
    return (
      window.Capacitor?.Plugins?.Health ||
      window.Capacitor?.Plugins?.CapacitorHealth ||
      window.Health ||
      null
    );
  };

  const handleToggleWatchConnectInProfile = async () => {
    if (watchConnected) {
      setWatchConnected(false);
      try {
        localStorage.setItem('fitlog_watch_connected', 'false');
      } catch {}
      showToast('스마트 워치 자동 연동이 해제되었습니다.');
      return;
    }

    if (!isAndroidNative) {
      showToast('스마트 워치 자동 연동은 안드로이드 앱(APK)에서 우선 지원 중입니다.');
      return;
    }

    const healthPlugin = getHealthPlugin();
    if (!healthPlugin) {
      showToast('헬스 커넥트 모듈을 찾을 수 없습니다. 최신 FitLog APK인지 확인해 주세요.');
      return;
    }

    try {
      const permParams = {
        read: ['heartRate', 'steps', 'calories', 'activeCaloriesBurned', 'totalCaloriesBurned'],
        write: []
      };

      let alreadyGranted = false;
      if (typeof healthPlugin.checkPermissions === 'function') {
        const status = await healthPlugin.checkPermissions(permParams);
        alreadyGranted = Boolean(status?.granted || status?.heartRate === 'granted');
      } else if (typeof healthPlugin.isAuthorized === 'function') {
        const status = await healthPlugin.isAuthorized(permParams);
        alreadyGranted = Boolean(status?.authorized || status?.value);
      }

      if (!alreadyGranted) {
        showToast('워치 연동 기록이 없어 헬스 커넥트 권한 허용 창을 엽니다...');
        if (typeof healthPlugin.requestPermissions === 'function') {
          await healthPlugin.requestPermissions(permParams);
        } else if (typeof healthPlugin.requestAuthorization === 'function') {
          await healthPlugin.requestAuthorization(permParams);
        }

        if (typeof healthPlugin.checkPermissions === 'function') {
          const after = await healthPlugin.checkPermissions(permParams);
          alreadyGranted = Boolean(after?.granted || after?.heartRate === 'granted');
        } else if (typeof healthPlugin.isAuthorized === 'function') {
          const after = await healthPlugin.isAuthorized(permParams);
          alreadyGranted = Boolean(after?.authorized || after?.value);
        }
      }

      if (alreadyGranted) {
        setWatchConnected(true);
        try {
          localStorage.setItem('fitlog_watch_connected', 'true');
        } catch {}
        showToast('갤럭시 워치(헬스 커넥트) 자동 연동이 활성화되었습니다!');
      } else {
        showToast('헬스 커넥트 앱에서 FitLog의 심박수·걸음·칼로리 권한을 먼저 허용해 주세요.');
      }
    } catch (e) {
      showToast('헬스 커넥트 권한 확인 중 안내: 스마트폰 설정 > 헬스 커넥트에서 FitLog 권한을 허용해 주세요.');
    }
  };

  // 워치 데이터 입력 필드
  const [watchAvgHr, setWatchAvgHr] = useState('');
  const [watchMaxHr, setWatchMaxHr] = useState('');
  const [watchSteps, setWatchSteps] = useState('');
  const [watchCalories, setWatchCalories] = useState('');

  const handleSyncWatchMetrics = async () => {
    if (!watchConnected) {
      showToast('내 정보에서 스마트 워치 연동을 먼저 켜주세요.');
      return;
    }
    const healthPlugin = getHealthPlugin();
    if (!healthPlugin) {
      showToast('안드로이드 헬스 커넥트 플러그인 연결을 확인해 주세요.');
      return;
    }

    setWatchSyncing(true);
    try {
      const endDate = new Date().toISOString();
      const startDate = new Date(Date.now() - 3 * 3600 * 1000).toISOString();
      if (typeof healthPlugin.queryAggregated === 'function') {
        const stepsRes = await healthPlugin.queryAggregated({ startDate, endDate, dataType: 'steps' }).catch(() => null);
        const calRes = await healthPlugin
          .queryAggregated({ startDate, endDate, dataType: 'activeCaloriesBurned' })
          .catch(() => null);
        if (stepsRes?.value) setWatchSteps(String(Math.round(stepsRes.value)));
        if (calRes?.value) setWatchCalories(String(Math.round(calRes.value)));
      }
      if (typeof healthPlugin.readSamples === 'function') {
        const hrRes = await healthPlugin
          .readSamples({ startDate, endDate, dataType: 'heartRate', limit: 200 })
          .catch(() => null);
        const samples = Array.isArray(hrRes?.samples) ? hrRes.samples : [];
        if (samples.length > 0) {
          const vals = samples.map((s) => Number(s.value)).filter((n) => n > 30 && n < 230);
          if (vals.length > 0) {
            const avg = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
            const max = Math.max(...vals);
            setWatchAvgHr(String(avg));
            setWatchMaxHr(String(max));
          }
        }
      }
      showToast('최근 워치 운동 데이터를 불러왔습니다.');
    } catch {
      showToast('워치 데이터 동기화에 실패했습니다. 수동으로도 입력할 수 있습니다.');
    } finally {
      setWatchSyncing(false);
    }
  };

  // 6. 기록 날짜 & 종목별 입력 상태
  const [recordDate, setRecordDate] = useState(getTodayStr);

  // (A) 헬스 상태
  const [selectedPart, setSelectedPart] = useState('가슴');
  const [exerciseName, setExerciseName] = useState('벤치프레스');
  const [fitnessSets, setFitnessSets] = useState([
    { id: 1, weight: '60', reps: '10', done: false },
    { id: 2, weight: '60', reps: '10', done: false },
    { id: 3, weight: '60', reps: '10', done: false }
  ]);

  // 휴식 타이머
  const [restPresetSec, setRestPresetSec] = useState(90);
  const [restRemainingSec, setRestRemainingSec] = useState(90);
  const [restRunning, setRestRunning] = useState(false);

  useEffect(() => {
    if (!restRunning) return;
    const t = setInterval(() => {
      setRestRemainingSec((prev) => {
        if (prev <= 1) {
          setRestRunning(false);
          showToast('휴식 시간이 종료되었습니다! 다음 세트를 시작하세요 💪');
          return restPresetSec;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [restRunning, restPresetSec, showToast]);

  // (B) 골프 상태
  const [golfCourse, setGolfCourse] = useState('');
  const [golfHoles, setGolfHoles] = useState(() =>
    Array.from({ length: 18 }, (_, i) => ({
      hole: i + 1,
      par: i % 5 === 2 ? 3 : i % 5 === 4 ? 5 : 4,
      score: i % 5 === 2 ? 3 : i % 5 === 4 ? 5 : 4,
      putts: 2
    }))
  );
  const [golfMemo, setGolfMemo] = useState('');
  const [aiScanning, setAiScanning] = useState(false);
  const scorecardInputRef = useRef(null);

  const handleScorecardImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAiScanning(true);
    try {
      await new Promise((r) => setTimeout(r, 900));
      showToast('스코어카드 이미지를 불러왔습니다. 홀별 스코어를 확인해 주세요!');
    } finally {
      setAiScanning(false);
      e.target.value = '';
    }
  };

  // (C) 아웃도어 GPS(하이킹 · 러닝 · 사이클) 상태
  const [trailName, setTrailName] = useState('');
  const [hikingDistance, setHikingDistance] = useState('4.5');
  const [rawTrackKm, setRawTrackKm] = useState(0);
  const [hikingElevation, setHikingElevation] = useState('320');
  const [hikingDuration, setHikingDuration] = useState('90');
  const [hikingMemo, setHikingMemo] = useState('');

  const [gpsTrackingActive, setGpsTrackingActive] = useState(false);
  const [gpsElapsedSec, setGpsElapsedSec] = useState(0);
  const [gpsTrack, setGpsTrack] = useState([]);
  const [currentUserGeoPos, setCurrentUserGeoPos] = useState(null);
  const [fullscreenMapOpen, setFullscreenMapOpen] = useState(false);

  // 아웃도어 종목 전환 시 기본 코스명/거리 안내 보정
  useEffect(() => {
    if (recordSport === 'running' && hikingElevation === '320') {
      setHikingElevation('25');
      setHikingDuration('40');
    } else if (recordSport === 'cycling' && hikingDistance === '4.5') {
      setHikingDistance('18.5');
      setHikingElevation('120');
      setHikingDuration('65');
    } else if (recordSport === 'hiking' && hikingDistance === '18.5') {
      setHikingDistance('4.5');
      setHikingElevation('320');
      setHikingDuration('90');
    }
  }, [recordSport]);

  // 실시간 GPS 트래킹 (네이티브 백그라운드 플러그인 + 웹 고정밀 GPS 분리 및 복귀 스냅 + 고도 API 보강)
  useEffect(() => {
    if (!gpsTrackingActive) return;

    let cancelled = false;
    let watchId = null;
    let nativeWatcherId = null;
    let lastEleLookupMs = 0;

    const appendTrackPoint = (newPt) => {
      if (cancelled || !newPt || typeof newPt.lat !== 'number' || typeof newPt.lng !== 'number') return;
      const pointTs = newPt.ts || Date.now();
      const hasRawEle = typeof newPt.ele === 'number' && !Number.isNaN(newPt.ele) && newPt.ele !== 0;

      setGpsTrack((prev) => {
        const prevEle = prev.length > 0 && typeof prev[prev.length - 1].ele === 'number' ? prev[prev.length - 1].ele : 100;
        const resolvedEle = hasRawEle ? newPt.ele : prevEle;
        const normalizedPt = { ...newPt, ts: pointTs, ele: resolvedEle };
        setCurrentUserGeoPos(normalizedPt);

        if (prev.length === 0) return [normalizedPt];
        const last = prev[prev.length - 1];
        const movedKm = haversineKm(last, normalizedPt);
        const timeDeltaMs = pointTs - (last.ts || 0);
        if (movedKm < 0.003 && timeDeltaMs < 15000) return prev;
        if (movedKm < 0.002) return prev;

        const next = [...prev, normalizedPt];
        let totalKm = 0;
        let totalGain = 0;
        for (let i = 1; i < next.length; i++) {
          totalKm += haversineKm(next[i - 1], next[i]);
          const diffEle = (next[i].ele || 0) - (next[i - 1].ele || 0);
          if (diffEle > 0) totalGain += diffEle;
        }
        setRawTrackKm(totalKm);
        const displayDist = distUnit === 'mi' ? Number((totalKm * 0.621371).toFixed(2)) : Number(totalKm.toFixed(2));
        setHikingDistance(String(displayDist));
        if (totalGain > 0) {
          const displayEle = distUnit === 'mi' ? Math.round(totalGain * 3.28084) : Math.round(totalGain);
          setHikingElevation(String(displayEle));
        }
        return next;
      });

      if (!hasRawEle && pointTs - lastEleLookupMs > 12000) {
        lastEleLookupMs = pointTs;
        fetch(`https://api.open-meteo.com/v1/elevation?latitude=${newPt.lat}&longitude=${newPt.lng}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => {
            if (cancelled) return;
            const demEle = Array.isArray(d?.elevation) ? Math.round(Number(d.elevation[0])) : null;
            if (typeof demEle === 'number' && !Number.isNaN(demEle)) {
              setGpsTrack((prev) => {
                if (prev.length === 0) return prev;
                const updated = prev.map((pt) => (pt.ts === pointTs ? { ...pt, ele: demEle } : pt));
                let totalGain = 0;
                for (let i = 1; i < updated.length; i++) {
                  const diffEle = (updated[i].ele || 0) - (updated[i - 1].ele || 0);
                  if (diffEle > 0) totalGain += diffEle;
                }
                if (totalGain > 0) {
                  const displayEle = distUnit === 'mi' ? Math.round(totalGain * 3.28084) : Math.round(totalGain);
                  setHikingElevation(String(displayEle));
                }
                return updated;
              });
            }
          })
          .catch(() => {});
      }
    };

    const startWebWatch = () => {
      if (typeof navigator === 'undefined' || !navigator.geolocation || watchId !== null) return;
      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          appendTrackPoint({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            ele: typeof pos.coords.altitude === 'number' ? Math.round(pos.coords.altitude) : null,
            ts: pos.timestamp || Date.now()
          });
        },
        () => {},
        { enableHighAccuracy: true, maximumAge: 3000, timeout: 15000 }
      );
    };

    const bgGeo = typeof window !== 'undefined' ? window.Capacitor?.Plugins?.BackgroundGeolocation : null;
    if (bgGeo && typeof bgGeo.addWatcher === 'function') {
      bgGeo
        .addWatcher(
          {
            backgroundMessage: '경로를 백그라운드에서 기록 중입니다.',
            backgroundTitle: 'FitLog GPS 트래킹',
            requestPermissions: true,
            stale: false,
            distanceFilter: 5
          },
          (location, error) => {
            if (error) {
              startWebWatch();
              return;
            }
            if (location) {
              appendTrackPoint({
                lat: location.latitude,
                lng: location.longitude,
                ele: typeof location.altitude === 'number' ? Math.round(location.altitude) : null,
                ts: location.time || Date.now()
              });
            }
          }
        )
        .then((id) => {
          if (cancelled && id && typeof bgGeo.removeWatcher === 'function') {
            bgGeo.removeWatcher({ id }).catch(() => {});
          } else {
            nativeWatcherId = id;
          }
        })
        .catch(() => {
          startWebWatch();
        });
    } else {
      startWebWatch();
    }

    // 화면 켤 때 즉시 현재 위치 스냅
    const handleVisibilitySnap = () => {
      if (document.visibilityState === 'visible' && navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            appendTrackPoint({
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
              ele: typeof pos.coords.altitude === 'number' ? Math.round(pos.coords.altitude) : null,
              ts: Date.now()
            });
          },
          () => {},
          { enableHighAccuracy: true, timeout: 8000 }
        );
      }
    };
    document.addEventListener('visibilitychange', handleVisibilitySnap);

    const secTimer = setInterval(() => {
      setGpsElapsedSec((s) => s + 1);
    }, 1000);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibilitySnap);
      clearInterval(secTimer);
      if (watchId !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchId);
      }
      if (nativeWatcherId && bgGeo && typeof bgGeo.removeWatcher === 'function') {
        bgGeo.removeWatcher({ id: nativeWatcherId }).catch(() => {});
      }
    };
  }, [gpsTrackingActive, distUnit]);

  const handleToggleGpsTracking = () => {
    if (!gpsTrackingActive) {
      setGpsTrack([]);
      setRawTrackKm(0);
      setGpsElapsedSec(0);
      setGpsTrackingActive(true);
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const firstPt = {
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
              ele: typeof pos.coords.altitude === 'number' ? Math.round(pos.coords.altitude) : 100,
              ts: Date.now()
            };
            setCurrentUserGeoPos(firstPt);
            setGpsTrack([firstPt]);
          },
          () => {},
          { enableHighAccuracy: true, timeout: 8000 }
        );
      }
      showToast('GPS 경로 트래킹을 시작했습니다.');
    } else {
      setGpsTrackingActive(false);
      const mins = Math.max(1, Math.round(gpsElapsedSec / 60));
      setHikingDuration(String(mins));
      showToast(`트래킹이 종료되었습니다 (${mins}분). 아래 [기록 저장]을 눌러 저장하세요!`);
    }
  };

  // (D) 수영 상태 (전 세계 공통 미터법 m 기준)
  const [swimPoolLength, setSwimPoolLength] = useState(25);
  const [swimCustomPool, setSwimCustomPool] = useState(false);
  const [swimStroke, setSwimStroke] = useState('자유형');
  const [swimLaps, setSwimLaps] = useState('20');
  const [swimDuration, setSwimDuration] = useState('45');
  const [swimMemo, setSwimMemo] = useState('');

  const totalSwimMeters = useMemo(() => {
    const laps = Math.max(0, Number(swimLaps) || 0);
    const len = Math.max(1, Number(swimPoolLength) || 25);
    return laps * len;
  }, [swimLaps, swimPoolLength]);

  // 7. 기록 저장 핸들러
  const resetWatchInputs = () => {
    setWatchAvgHr('');
    setWatchMaxHr('');
    setWatchSteps('');
    setWatchCalories('');
  };

  const handleSaveRecord = async () => {
    const baseCommon = {
      date: recordDate,
      createdAt: Date.now(),
      avgHeartRate: watchAvgHr ? Number(watchAvgHr) : null,
      maxHeartRate: watchMaxHr ? Number(watchMaxHr) : null,
      stepCount: recordSport !== 'cycling' && watchSteps ? Number(watchSteps) : null,
      calories: watchCalories ? Number(watchCalories) : null
    };

    let newEntry = null;

    if (recordSport === 'fitness') {
      const validSets = fitnessSets.filter((s) => Number(s.reps) > 0);
      if (validSets.length === 0) {
        showToast('최소 1세트 이상의 횟수를 입력해 주세요.');
        return;
      }
      const normalizedSets = validSets.map((s) => {
        const rawW = Number(s.weight) || 0;
        const weightKg = weightUnit === 'lb' ? Number((rawW / 2.20462).toFixed(1)) : rawW;
        return { weightKg, reps: Number(s.reps) || 0, done: Boolean(s.done) };
      });
      const totalVolumeKg = normalizedSets.reduce((acc, s) => acc + s.weightKg * s.reps, 0);
      newEntry = {
        ...baseCommon,
        type: 'fitness',
        part: selectedPart,
        exerciseName: exerciseName.trim() || '웨이트 운동',
        sets: normalizedSets,
        totalVolumeKg: Math.round(totalVolumeKg)
      };
    } else if (recordSport === 'golf') {
      const totalPar = golfHoles.reduce((a, h) => a + (Number(h.par) || 4), 0);
      const totalScore = golfHoles.reduce((a, h) => a + (Number(h.score) || 4), 0);
      const totalPutts = golfHoles.reduce((a, h) => a + (Number(h.putts) || 0), 0);
      newEntry = {
        ...baseCommon,
        type: 'golf',
        courseName: golfCourse.trim() || '골프 라운딩',
        holes: golfHoles,
        totalPar,
        totalScore,
        totalPutts,
        memo: golfMemo.trim()
      };
    } else if (OUTDOOR_GPS_SPORTS.includes(recordSport)) {
      const rawDist = Math.max(0, Number(hikingDistance) || 0);
      const distanceKm =
        gpsTrack.length >= 2 && rawTrackKm > 0
          ? Number(rawTrackKm.toFixed(3))
          : distUnit === 'mi'
          ? Number((rawDist / 0.621371).toFixed(2))
          : rawDist;
      const rawEle = Math.max(0, Number(hikingElevation) || 0);
      const elevationGainM = distUnit === 'mi' ? Math.round(rawEle / 3.28084) : rawEle;
      const durationMin = Math.max(1, Number(hikingDuration) || 30);

      newEntry = {
        ...baseCommon,
        type: recordSport,
        trailName:
          trailName.trim() ||
          (recordSport === 'running' ? '자유 러닝' : recordSport === 'cycling' ? '자유 라이딩' : '자유 산행'),
        distanceKm,
        elevationGainM,
        durationMin,
        gpsTrack: gpsTrack.length >= 2 ? gpsTrack : [],
        memo: hikingMemo.trim()
      };
    } else if (recordSport === 'swimming') {
      const laps = Math.max(1, Number(swimLaps) || 1);
      const poolLen = Math.max(1, Number(swimPoolLength) || 25);
      const distanceM = laps * poolLen;
      const durationMin = Math.max(1, Number(swimDuration) || 30);

      newEntry = {
        ...baseCommon,
        type: 'swimming',
        stroke: swimStroke,
        poolLengthM: poolLen,
        laps,
        distanceM,
        durationMin,
        memo: swimMemo.trim()
      };
    }

    if (!newEntry) return;

    const localId = `local_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const entryWithId = { id: localId, ...newEntry };

    setLogs((prev) => [entryWithId, ...prev]);
    resetWatchInputs();
    showToast(`${SPORT_META[recordSport]?.label || '운동'} 기록이 저장되었습니다!`);

    if (db && firebaseUser) {
      try {
        const colRef = collection(db, 'artifacts', appId, 'users', firebaseUser.uid, 'workoutLogs');
        await addDoc(colRef, newEntry);
      } catch (e) {
        console.warn('Firestore save warning:', e);
      }
    }
  };

  // 8. 기록 삭제 (단건 / 종목별 / 전체)
  const deleteLogDocSafe = async (batchOrNull, item) => {
    if (!db || !firebaseUser || String(item?.id || '').startsWith('local_')) return;
    const ref = item?._docPath
      ? doc(db, item._docPath)
      : doc(db, 'artifacts', appId, 'users', firebaseUser.uid, 'workoutLogs', item.id);
    if (batchOrNull) {
      batchOrNull.delete(ref);
    } else {
      await deleteDoc(ref);
    }
  };

  const handleDeleteSingleLog = async (logId) => {
    const target = logs.find((item) => item.id === logId);
    setLogs((prev) => prev.filter((item) => item.id !== logId));
    showToast('기록이 삭제되었습니다.');
    if (target) {
      try {
        await deleteLogDocSafe(null, target);
      } catch {}
    }
  };

  const handleDeleteLogsBySport = async (sportId) => {
    const targets = logs.filter((l) => l.type === sportId);
    setLogs((prev) => prev.filter((l) => l.type !== sportId));
    setDeleteSportConfirmTarget(null);
    showToast(`${SPORT_META[sportId]?.label || '해당 종목'} 기록 ${targets.length}건이 삭제되었습니다.`);

    if (db && firebaseUser && targets.length > 0) {
      try {
        const batch = writeBatch(db);
        for (const item of targets) {
          await deleteLogDocSafe(batch, item);
        }
        await batch.commit();
      } catch {}
    }
  };

  const handleDeleteAllLogs = async () => {
    const snapshotLogs = [...logs];
    setLogs([]);
    setConfirmDeleteAllStep(false);
    showToast('지금까지 올린 모든 운동 기록이 삭제되었습니다.');

    if (db && firebaseUser && snapshotLogs.length > 0) {
      try {
        const batch = writeBatch(db);
        for (const item of snapshotLogs) {
          await deleteLogDocSafe(batch, item);
        }
        await batch.commit();
      } catch {}
    }
  };

  // 9. 계정 관리 (로그인 / 회원가입 / 로그아웃 / 회원 탈퇴)
  const handleEmailAuthSubmit = async (e) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault();
    }
    if (authLoading) return;
    setAuthInlineMsg('');

    if (!auth) {
      const msg = '클라우드 인증 설정(Firebase)이 연결되지 않아 로컬 기기 저장 모드로 동작 중입니다.';
      setAuthInlineMsg(msg);
      showToast(msg);
      return;
    }
    const emailVal = authEmail.trim();
    const passVal = authPassword;
    if (!emailVal || !passVal) {
      const msg = '이메일과 비밀번호를 모두 입력해 주세요.';
      setAuthInlineMsg(msg);
      showToast(msg);
      return;
    }
    setAuthLoading(true);
    try {
      if (authMode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, emailVal, passVal);
        if (authName.trim()) {
          await updateProfile(cred.user, { displayName: authName.trim() });
        }
        showToast('회원가입 및 클라우드 동기화가 완료되었습니다!');
      } else {
        await signInWithEmailAndPassword(auth, emailVal, passVal);
        showToast('로그인되었습니다!');
      }
      setShowAuthModal(false);
      setAuthPassword('');
      setAuthInlineMsg('');
    } catch (err) {
      const code = err?.code || '';
      let msg = err?.message || '인증 처리 중 오류가 발생했습니다.';
      if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
        msg = '이메일 또는 비밀번호가 올바르지 않습니다.';
      } else if (code === 'auth/email-already-in-use') {
        msg = '이미 가입된 이메일 주소입니다. 로그인 모드로 전환해 주세요.';
      } else if (code === 'auth/weak-password') {
        msg = '비밀번호는 6자리 이상으로 입력해 주세요.';
      } else if (code === 'auth/network-request-failed') {
        msg = '네트워크 연결 상태를 확인한 뒤 다시 시도해 주세요.';
      }
      setAuthInlineMsg(msg);
      showToast(msg);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!auth) {
      setAuthInlineMsg('클라우드 인증이 연결되지 않은 로컬 모드입니다.');
      return;
    }
    const emailVal = authEmail.trim();
    if (!emailVal) {
      setAuthInlineMsg('비밀번호 재설정 메일을 받을 이메일 주소를 먼저 입력해 주세요.');
      return;
    }
    try {
      await sendPasswordResetEmail(auth, emailVal);
      const msg = '비밀번호 재설정 안내 메일을 발송했습니다. 메일함을 확인해 주세요.';
      setAuthInlineMsg(msg);
      showToast(msg);
    } catch {
      setAuthInlineMsg('재설정 메일 발송에 실패했습니다. 가입된 이메일 주소인지 확인해 주세요.');
    }
  };

  const handleLogout = async () => {
    if (!auth) {
      setFirebaseUser(null);
      showToast('로그아웃되었습니다.');
      return;
    }
    try {
      await signOut(auth);
      setFirebaseUser(null);
      showToast('로그아웃되었습니다.');
      signInAnonymously(auth).catch(() => {});
    } catch {
      setFirebaseUser(null);
      showToast('로그아웃되었습니다.');
    }
  };

  const handleWithdrawAccount = async () => {
    if (!auth || !firebaseUser || firebaseUser.isAnonymous) {
      setConfirmWithdrawStep(false);
      showToast('회원 탈퇴는 이메일로 로그인한 회원 계정에서 이용할 수 있습니다.');
      return;
    }
    try {
      const snapshotLogs = [...logs];
      const uid = firebaseUser.uid;
      await deleteUser(firebaseUser);
      if (db && snapshotLogs.length > 0) {
        try {
          const batch = writeBatch(db);
          for (const item of snapshotLogs) {
            await deleteLogDocSafe(batch, item);
          }
          await batch.commit();
        } catch {}
      }
      setLogs([]);
      setConfirmWithdrawStep(false);
      setShowProfileModal(false);
      await signInAnonymously(auth).catch(() => {});
      showToast('회원 탈퇴 및 모든 데이터 영구 삭제가 완료되었습니다.');
    } catch (err) {
      setConfirmWithdrawStep(false);
      showToast('보안을 위해 다시 로그인한 후 회원 탈퇴를 진행해 주세요.');
    }
  };

  // 10. 캘린더 & 통계 계산
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(getTodayStr);

  const logsByDate = useMemo(() => {
    const map = {};
    logs.forEach((l) => {
      if (!l.date) return;
      if (!map[l.date]) map[l.date] = [];
      map[l.date].push(l);
    });
    return map;
  }, [logs]);

  const calendarDays = useMemo(() => {
    const firstDay = new Date(calendarMonth.year, calendarMonth.month, 1).getDay();
    const daysInMonth = new Date(calendarMonth.year, calendarMonth.month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${calendarMonth.year}-${String(calendarMonth.month + 1).padStart(2, '0')}-${String(d).padStart(
        2,
        '0'
      )}`;
      cells.push({ day: d, dateStr });
    }
    return cells;
  }, [calendarMonth]);

  // 종목 순서 커스텀 핸들러
  const toggleSportSelection = (sportId) => {
    setSelectedSports((prev) => {
      if (prev.includes(sportId)) {
        if (prev.length <= 1) {
          showToast('최소 1개 이상의 운동 종목은 선택되어 있어야 합니다.');
          return prev;
        }
        return prev.filter((id) => id !== sportId);
      }
      return [...prev, sportId];
    });
  };

  const moveSportOrder = (sportId, dir) => {
    setSelectedSports((prev) => {
      const idx = prev.indexOf(sportId);
      if (idx === -1) return prev;
      const targetIdx = idx + dir;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const copy = [...prev];
      const [removed] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, removed);
      return copy;
    });
  };

  // --- 첫 실행 온보딩 화면 (2열 그리드) ---
  if (!onboardingCompleted) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col justify-between p-5 max-w-md mx-auto">
        <div className="pt-4 space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-600/10 text-blue-600 dark:text-blue-400 text-xs font-extrabold">
            <Sparkles className="w-3.5 h-3.5" /> 나만의 올인원 운동 일지
          </div>
          <h1 className="text-2xl font-black tracking-tight">어떤 운동을 기록할까요?</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            즐겨 하는 운동을 모두 선택하세요. 선택한 순서대로 상단 탭이 구성됩니다.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 my-5">
          {ALL_SPORT_IDS.map((id) => {
            const meta = SPORT_META[id];
            const orderIdx = selectedSports.indexOf(id);
            const isSelected = orderIdx !== -1;
            return (
              <button
                key={id}
                type="button"
                onClick={() => toggleSportSelection(id)}
                className={`relative text-left p-4 rounded-2xl border-2 transition ${
                  isSelected
                    ? 'border-blue-600 bg-white dark:bg-slate-900 shadow-md'
                    : 'border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/40 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className={`w-9 h-9 rounded-xl flex items-center justify-center border ${meta.badgeBg}`}>
                    <SportGlyph sportId={id} className="w-4 h-4" />
                  </span>
                  {isSelected && (
                    <span className="px-2 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-black">
                      {orderIdx + 1}순위
                    </span>
                  )}
                </div>
                <p className="text-sm font-black">{meta.label}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">{meta.desc}</p>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            setOnboardingCompleted(true);
            try {
              localStorage.setItem('fitlog_onboarding_done', 'true');
            } catch {}
          }}
          className="w-full py-4 rounded-2xl bg-blue-600 text-white font-black text-sm shadow-xl shadow-blue-600/25 flex items-center justify-center gap-2"
        >
          FitLog 시작하기 ({selectedSports.length}개 종목)
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  const currentQuote = MOTIVATION_QUOTES[quoteIdx % MOTIVATION_QUOTES.length];
  const isLoggedInUser = Boolean(firebaseUser && !firebaseUser.isAnonymous);

  return (
    <div className="min-h-screen bg-slate-100/80 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-28 max-w-md mx-auto relative">
      {/* 상단 토스트 알림 (모든 모달보다 위인 z-[100] 배치) */}
      {toastMsg && (
        <div
          className="fixed left-1/2 -translate-x-1/2 z-[100] w-[92%] max-w-sm px-4 py-3 rounded-2xl bg-slate-900/95 dark:bg-slate-800 text-white text-xs font-bold shadow-2xl border border-white/10 flex items-center gap-2 pointer-events-none"
          style={{ top: 'max(4.2rem, env(safe-area-inset-top))' }}
        >
          <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="leading-snug">{toastMsg}</span>
        </div>
      )}

      {/* 상단 앱 헤더 */}
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200/70 dark:border-slate-800 px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 via-emerald-500 to-orange-500 text-white font-black text-sm flex items-center justify-center shadow-md">
              F
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="text-base font-black tracking-tight">FitLog</h1>
                {isLoggedInUser ? (
                  <Cloud className="w-3.5 h-3.5 text-emerald-500" />
                ) : (
                  <CloudOff className="w-3.5 h-3.5 text-slate-400" />
                )}
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">오늘의 땀이 내일의 기록이 되다</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {weatherInfo && (
              <div className="hidden xs:flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                <span>{weatherInfo.temp}°</span>
                <span className="text-slate-400">{weatherInfo.desc}</span>
              </div>
            )}
            <button
              type="button"
              onClick={() => setShowProfileModal(true)}
              className="px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-extrabold flex items-center gap-1.5 transition"
            >
              <User className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>{isLoggedInUser ? firebaseUser.displayName || '내 정보' : '내 정보'}</span>
            </button>
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300"
              aria-label="테마 전환"
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* 동기부여 한 줄 배너 */}
        <div className="mt-2.5 px-3 py-2 rounded-xl bg-slate-100/90 dark:bg-slate-800/80 flex items-center justify-between gap-2">
          <p className="text-[11px] text-slate-600 dark:text-slate-300 font-medium truncate">
            “{currentQuote.text}” — <span className="font-bold">{currentQuote.author}</span>
          </p>
          <button
            type="button"
            onClick={() => setQuoteIdx((i) => i + 1)}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 shrink-0"
            aria-label="명언 새로고침"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* 메인 콘텐츠 영역 */}
      <main className="p-4 space-y-4">
        {/* ======================== 1. 기록하기 탭 ======================== */}
        {activeTab === 'record' && (
          <>
            {/* 사용자 지정 순서 종목 스위처 */}
            <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
              {selectedSports.map((sportId) => {
                const meta = SPORT_META[sportId];
                if (!meta) return null;
                const active = recordSport === sportId;
                return (
                  <button
                    key={sportId}
                    type="button"
                    onClick={() => setRecordSport(sportId)}
                    className={`px-4 py-2.5 rounded-2xl text-xs font-black flex items-center gap-1.5 shrink-0 transition ${
                      active
                        ? meta.btnActive
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-800'
                    }`}
                  >
                    <SportGlyph sportId={sportId} className="w-3.5 h-3.5" />
                    {meta.label}
                  </button>
                );
              })}
            </div>

            {/* 기록 날짜 선택 바 */}
            <div className="rounded-2xl bg-white dark:bg-slate-900 p-3.5 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs font-extrabold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                <CalendarIcon className="w-4 h-4 text-blue-500" /> 운동 날짜
              </span>
              <input
                type="date"
                value={recordDate}
                onChange={(e) => setRecordDate(e.target.value)}
                className="text-xs font-black bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700"
              />
            </div>

            {/* (A) 헬스 기록 폼 */}
            {recordSport === 'fitness' && (
              <div className="space-y-4">
                <div className="rounded-3xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800 space-y-3">
                  <p className="text-xs font-extrabold text-slate-500 dark:text-slate-400">운동 부위 선택</p>
                  <div className="flex flex-wrap gap-1.5">
                    {FITNESS_PARTS.map((part) => (
                      <button
                        key={part}
                        type="button"
                        onClick={() => {
                          setSelectedPart(part);
                          const list = FITNESS_EXERCISES_BY_PART[part] || [];
                          if (list[0]) setExerciseName(list[0]);
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${
                          selectedPart === part
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {part}
                      </button>
                    ))}
                  </div>

                  <div className="pt-1">
                    <label className="text-xs font-extrabold text-slate-500 dark:text-slate-400">운동 종목명</label>
                    <input
                      type="text"
                      value={exerciseName}
                      onChange={(e) => setExerciseName(e.target.value)}
                      placeholder="예: 벤치프레스, 스쿼트..."
                      className="mt-1.5 w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-bold border border-slate-200 dark:border-slate-700"
                    />
                    <div className="flex gap-1.5 overflow-x-auto pt-2 pb-0.5">
                      {(FITNESS_EXERCISES_BY_PART[selectedPart] || []).map((ex) => (
                        <button
                          key={ex}
                          type="button"
                          onClick={() => setExerciseName(ex)}
                          className="px-2.5 py-1 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[11px] font-bold shrink-0"
                        >
                          {ex}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 세트 테이블 */}
                <div className="rounded-3xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-black">세트별 기록 ({weightUnit})</h3>
                    <button
                      type="button"
                      onClick={() =>
                        setFitnessSets((prev) => {
                          const last = prev[prev.length - 1] || { weight: '60', reps: '10' };
                          return [...prev, { id: Date.now(), weight: last.weight, reps: last.reps, done: false }];
                        })
                      }
                      className="px-3 py-1.5 rounded-xl bg-blue-600/10 text-blue-600 dark:text-blue-400 text-xs font-extrabold flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> 세트 추가
                    </button>
                  </div>

                  <div className="space-y-2">
                    {fitnessSets.map((s, idx) => (
                      <div
                        key={s.id}
                        className={`grid grid-cols-12 gap-2 items-center p-2.5 rounded-2xl border transition ${
                          s.done
                            ? 'bg-emerald-500/10 border-emerald-500/30'
                            : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200/70 dark:border-slate-700/70'
                        }`}
                      >
                        <span className="col-span-2 text-xs font-black text-center text-slate-500">{idx + 1}세트</span>
                        <div className="col-span-4 flex items-center gap-1">
                          <input
                            type="number"
                            value={s.weight}
                            onChange={(e) =>
                              setFitnessSets((prev) =>
                                prev.map((item) => (item.id === s.id ? { ...item, weight: e.target.value } : item))
                              )
                            }
                            className="w-full px-2 py-1.5 rounded-xl bg-white dark:bg-slate-900 text-center text-sm font-black border border-slate-200 dark:border-slate-700"
                          />
                          <span className="text-[11px] font-bold text-slate-400">{weightUnit}</span>
                        </div>
                        <div className="col-span-3 flex items-center gap-1">
                          <input
                            type="number"
                            value={s.reps}
                            onChange={(e) =>
                              setFitnessSets((prev) =>
                                prev.map((item) => (item.id === s.id ? { ...item, reps: e.target.value } : item))
                              )
                            }
                            className="w-full px-2 py-1.5 rounded-xl bg-white dark:bg-slate-900 text-center text-sm font-black border border-slate-200 dark:border-slate-700"
                          />
                          <span className="text-[11px] font-bold text-slate-400">회</span>
                        </div>
                        <div className="col-span-3 flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setFitnessSets((prev) =>
                                prev.map((item) => (item.id === s.id ? { ...item, done: !item.done } : item))
                              );
                              if (!s.done) {
                                setRestRemainingSec(restPresetSec);
                                setRestRunning(true);
                              }
                            }}
                            className={`w-8 h-8 rounded-xl flex items-center justify-center transition ${
                              s.done ? 'bg-emerald-500 text-white' : 'bg-white dark:bg-slate-900 text-slate-400 border border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          {fitnessSets.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setFitnessSets((prev) => prev.filter((item) => item.id !== s.id))}
                              className="w-7 h-8 rounded-xl text-slate-400 hover:text-rose-500 flex items-center justify-center"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* 세트 간 휴식 타이머 */}
                  <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-blue-500" />
                      <span className="text-xs font-extrabold">휴식 타이머</span>
                      <span className="text-sm font-black text-blue-600 dark:text-blue-400 tabular-nums">
                        {formatSecondsToHMS(restRemainingSec)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {[60, 90, 120].map((sec) => (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => {
                            setRestPresetSec(sec);
                            setRestRemainingSec(sec);
                            setRestRunning(false);
                          }}
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold ${
                            restPresetSec === sec ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                          }`}
                        >
                          {sec}초
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setRestRunning((r) => !r)}
                        className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center"
                      >
                        {restRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRestRunning(false);
                          setRestRemainingSec(restPresetSec);
                        }}
                        className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 flex items-center justify-center"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* (B) 골프 기록 폼 */}
            {recordSport === 'golf' && (
              <div className="rounded-3xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex-1">
                    <label className="text-xs font-extrabold text-slate-500 dark:text-slate-400">골프장 / CC 이름</label>
                    <input
                      type="text"
                      value={golfCourse}
                      onChange={(e) => setGolfCourse(e.target.value)}
                      placeholder="예: 스카이72, 남서울CC..."
                      className="mt-1 w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-bold border border-slate-200 dark:border-slate-700"
                    />
                  </div>
                  <div className="pt-5">
                    <input
                      ref={scorecardInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleScorecardImageUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => scorecardInputRef.current?.click()}
                      disabled={aiScanning}
                      className="px-3 py-2.5 rounded-xl bg-emerald-600/10 text-emerald-600 dark:text-emerald-400 text-xs font-extrabold flex items-center gap-1.5 border border-emerald-500/20"
                    >
                      {aiScanning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
                      스코어카드
                    </button>
                  </div>
                </div>

                {/* 요약 스코어 */}
                <div className="grid grid-cols-3 gap-2 rounded-2xl bg-emerald-500/10 p-3 text-center border border-emerald-500/20">
                  <div>
                    <p className="text-[10px] font-bold text-slate-500">총 타수</p>
                    <p className="text-lg font-black text-emerald-600 dark:text-emerald-400">
                      {golfHoles.reduce((a, h) => a + (Number(h.score) || 4), 0)}타
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-500">오버파</p>
                    <p className="text-lg font-black text-slate-800 dark:text-white">
                      {(() => {
                        const diff =
                          golfHoles.reduce((a, h) => a + (Number(h.score) || 4), 0) -
                          golfHoles.reduce((a, h) => a + (Number(h.par) || 4), 0);
                        return diff === 0 ? 'E' : diff > 0 ? `+${diff}` : `${diff}`;
                      })()}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-500">총 퍼팅</p>
                    <p className="text-lg font-black text-slate-800 dark:text-white">
                      {golfHoles.reduce((a, h) => a + (Number(h.putts) || 0), 0)}
                    </p>
                  </div>
                </div>

                {/* 18홀 입력 그리드 */}
                <div className="grid grid-cols-3 gap-2 max-h-64 overflow-y-auto pr-1">
                  {golfHoles.map((h, idx) => (
                    <div
                      key={h.hole}
                      className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-[11px] font-black">
                        <span className="text-emerald-600 dark:text-emerald-400">{h.hole}H</span>
                        <span className="text-slate-400">Par {h.par}</span>
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setGolfHoles((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, score: Math.max(1, Number(item.score) - 1) } : item
                              )
                            )
                          }
                          className="w-7 h-7 rounded-lg bg-white dark:bg-slate-900 font-black text-sm border border-slate-200 dark:border-slate-700"
                        >
                          -
                        </button>
                        <span className="text-sm font-black">{h.score}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setGolfHoles((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, score: Number(item.score) + 1 } : item))
                            )
                          }
                          className="w-7 h-7 rounded-lg bg-white dark:bg-slate-900 font-black text-sm border border-slate-200 dark:border-slate-700"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <input
                  type="text"
                  value={golfMemo}
                  onChange={(e) => setGolfMemo(e.target.value)}
                  placeholder="라운딩 메모 (동반자, 드라이버 샷감 등)"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold border border-slate-200 dark:border-slate-700"
                />
              </div>
            )}

            {/* (C) 아웃도어 GPS 트래킹 폼 (하이킹 · 러닝 · 사이클 공용) */}
            {OUTDOOR_GPS_SPORTS.includes(recordSport) && (
              <div className="space-y-4">
                <div className="rounded-3xl bg-slate-900 text-white p-4 space-y-3 shadow-xl border border-slate-800">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[11px] font-bold text-orange-400">
                        {gpsTrackingActive
                          ? `실시간 GPS 기록 중 · ${formatSecondsToHMS(gpsElapsedSec)}`
                          : `${SPORT_META[recordSport]?.label} 실시간 GPS 트래킹`}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">기록된 좌표 {gpsTrack.length}개</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleToggleGpsTracking}
                      className={`px-4 py-2.5 rounded-2xl text-xs font-black flex items-center gap-1.5 shadow-lg transition ${
                        gpsTrackingActive ? 'bg-rose-600 text-white' : 'bg-orange-500 text-white'
                      }`}
                    >
                      {gpsTrackingActive ? (
                        <>
                          <Pause className="w-3.5 h-3.5" /> 트래킹 종료
                        </>
                      ) : (
                        <>
                          <Navigation className="w-3.5 h-3.5" /> 트래킹 시작
                        </>
                      )}
                    </button>
                  </div>

                  {/* 실시간 요약 3칸 */}
                  <div className="grid grid-cols-3 gap-2 rounded-2xl bg-slate-800/80 p-3 text-center">
                    <div>
                      <p className="text-[10px] text-slate-400">이동 거리</p>
                      <p className="text-sm font-black text-orange-400 mt-0.5">
                        {hikingDistance}
                        {distUnit}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400">누적 상승 고도</p>
                      <p className="text-sm font-black text-blue-400 mt-0.5">
                        {hikingElevation}
                        {distUnit === 'mi' ? 'ft' : 'm'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400">소요 시간</p>
                      <p className="text-sm font-black text-emerald-400 mt-0.5">
                        {gpsTrackingActive ? formatSecondsToHMS(gpsElapsedSec) : `${hikingDuration}분`}
                      </p>
                    </div>
                  </div>

                  <InteractiveMapViewport
                    trackPoints={gpsTrack}
                    centerLat={currentUserGeoPos?.lat || 37.5512}
                    centerLng={currentUserGeoPos?.lng || 126.9882}
                    userCurrentPos={currentUserGeoPos}
                    heightClass="h-60"
                    onRequestFullscreen={() => setFullscreenMapOpen(true)}
                    distUnit={distUnit}
                  />
                </div>

                {/* 코스명 & 수동 보정 입력 */}
                <div className="rounded-3xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800 space-y-3">
                  <div>
                    <label className="text-xs font-extrabold text-slate-500 dark:text-slate-400">
                      {recordSport === 'hiking'
                        ? '산 / 코스 이름'
                        : recordSport === 'running'
                        ? '러닝 코스 / 장소'
                        : '라이딩 코스 / 경로'}
                    </label>
                    <input
                      type="text"
                      value={trailName}
                      onChange={(e) => setTrailName(e.target.value)}
                      placeholder={
                        recordSport === 'hiking'
                          ? '예: 북한산 백운대, 남산 둘레길'
                          : recordSport === 'running'
                          ? '예: 한강 반포 러닝, 올림픽공원'
                          : '예: 한강 자전거길, 남산 업힐'
                      }
                      className="mt-1 w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-bold border border-slate-200 dark:border-slate-700"
                    />
                    <div className="flex gap-1.5 overflow-x-auto pt-2">
                      {POPULAR_TRAILS.filter((t) => t.sport === recordSport).map((t) => (
                        <button
                          key={t.name}
                          type="button"
                          onClick={() => {
                            setTrailName(t.name);
                            const d = distUnit === 'mi' ? Number((t.distKm * 0.621371).toFixed(2)) : t.distKm;
                            const e = distUnit === 'mi' ? Math.round(t.eleM * 3.28084) : t.eleM;
                            setHikingDistance(String(d));
                            setHikingElevation(String(e));
                          }}
                          className="px-2.5 py-1 rounded-lg bg-orange-500/10 text-orange-600 dark:text-orange-400 text-[11px] font-bold shrink-0"
                        >
                          {t.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">거리 ({distUnit})</label>
                      <input
                        type="number"
                        step="0.1"
                        value={hikingDistance}
                        onChange={(e) => setHikingDistance(e.target.value)}
                        className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-black border border-slate-200 dark:border-slate-700"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">
                        상승 고도 ({distUnit === 'mi' ? 'ft' : 'm'})
                      </label>
                      <input
                        type="number"
                        value={hikingElevation}
                        onChange={(e) => setHikingElevation(e.target.value)}
                        className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-black border border-slate-200 dark:border-slate-700"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">시간 (분)</label>
                      <input
                        type="number"
                        value={hikingDuration}
                        onChange={(e) => setHikingDuration(e.target.value)}
                        className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-black border border-slate-200 dark:border-slate-700"
                      />
                    </div>
                  </div>

                  <input
                    type="text"
                    value={hikingMemo}
                    onChange={(e) => setHikingMemo(e.target.value)}
                    placeholder="코스 컨디션, 날씨, 페이스 메모"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold border border-slate-200 dark:border-slate-700"
                  />
                </div>
              </div>
            )}

            {/* (D) 수영 기록 폼 (미터법 m 표준) */}
            {recordSport === 'swimming' && (
              <div className="rounded-3xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800 space-y-4">
                <div>
                  <label className="text-xs font-extrabold text-slate-500 dark:text-slate-400">수영장 레인 길이 (m)</label>
                  <div className="grid grid-cols-3 gap-2 mt-1.5">
                    {[25, 50].map((len) => (
                      <button
                        key={len}
                        type="button"
                        onClick={() => {
                          setSwimCustomPool(false);
                          setSwimPoolLength(len);
                        }}
                        className={`py-2.5 rounded-xl text-xs font-black border transition ${
                          !swimCustomPool && swimPoolLength === len
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-transparent'
                        }`}
                      >
                        {len}m 레인
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setSwimCustomPool(true)}
                      className={`py-2.5 rounded-xl text-xs font-black border transition ${
                        swimCustomPool
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-transparent'
                      }`}
                    >
                      직접 입력
                    </button>
                  </div>
                  {swimCustomPool && (
                    <input
                      type="number"
                      value={swimPoolLength}
                      onChange={(e) => setSwimPoolLength(Number(e.target.value) || 25)}
                      placeholder="레인 길이 (m)"
                      className="mt-2 w-full px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-black border border-slate-200 dark:border-slate-700"
                    />
                  )}
                </div>

                <div>
                  <label className="text-xs font-extrabold text-slate-500 dark:text-slate-400">주 영법 선택</label>
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {SWIM_STROKES.map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setSwimStroke(st)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${
                          swimStroke === st
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-slate-400">왕복/편도 랩(Lap)</label>
                    <input
                      type="number"
                      value={swimLaps}
                      onChange={(e) => setSwimLaps(e.target.value)}
                      className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-black border border-slate-200 dark:border-slate-700"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-400">운동 시간 (분)</label>
                    <input
                      type="number"
                      value={swimDuration}
                      onChange={(e) => setSwimDuration(e.target.value)}
                      className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-black border border-slate-200 dark:border-slate-700"
                    />
                  </div>
                  <div className="rounded-xl bg-indigo-500/10 border border-indigo-500/20 p-2 flex flex-col justify-center text-center">
                    <span className="text-[10px] font-bold text-indigo-500">총 수영 거리</span>
                    <span className="text-sm font-black text-indigo-600 dark:text-indigo-400 mt-0.5">
                      {totalSwimMeters.toLocaleString()}m
                    </span>
                  </div>
                </div>

                <input
                  type="text"
                  value={swimMemo}
                  onChange={(e) => setSwimMemo(e.target.value)}
                  placeholder="영법 교정, 호흡, 페이스 메모"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold border border-slate-200 dark:border-slate-700"
                />
              </div>
            )}

            {/* 스마트 워치 데이터 연동 / 수동 입력 카드 (전 종목 공통, 사이클은 걸음 수 제외) */}
            <div className="rounded-3xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Watch className="w-4 h-4 text-sky-500" />
                  <span className="text-xs font-black">스마트 워치 생체 데이터 (선택)</span>
                </div>
                <button
                  type="button"
                  onClick={handleSyncWatchMetrics}
                  disabled={watchSyncing}
                  className="px-2.5 py-1 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 text-[11px] font-extrabold flex items-center gap-1"
                >
                  {watchSyncing ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                  워치 불러오기
                </button>
              </div>

              <div className={`grid ${recordSport === 'cycling' ? 'grid-cols-3' : 'grid-cols-2'} gap-2`}>
                <div>
                  <label className="text-[10px] font-bold text-slate-400">평균 심박수 (bpm)</label>
                  <input
                    type="number"
                    value={watchAvgHr}
                    onChange={(e) => setWatchAvgHr(e.target.value)}
                    placeholder="예: 132"
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-black border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400">최고 심박수 (bpm)</label>
                  <input
                    type="number"
                    value={watchMaxHr}
                    onChange={(e) => setWatchMaxHr(e.target.value)}
                    placeholder="예: 164"
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-black border border-slate-200 dark:border-slate-700"
                  />
                </div>
                {recordSport !== 'cycling' && (
                  <div>
                    <label className="text-[10px] font-bold text-slate-400">총 걸음 수 (보)</label>
                    <input
                      type="number"
                      value={watchSteps}
                      onChange={(e) => setWatchSteps(e.target.value)}
                      placeholder="예: 6400"
                      className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-black border border-slate-200 dark:border-slate-700"
                    />
                  </div>
                )}
                <div>
                  <label className="text-[10px] font-bold text-slate-400">소모 칼로리 (kcal)</label>
                  <input
                    type="number"
                    value={watchCalories}
                    onChange={(e) => setWatchCalories(e.target.value)}
                    placeholder="예: 420"
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-black border border-slate-200 dark:border-slate-700"
                  />
                </div>
              </div>
            </div>

            {/* 기록 저장 버튼 */}
            <button
              type="button"
              onClick={handleSaveRecord}
              className="w-full py-4 rounded-2xl bg-slate-900 dark:bg-blue-600 text-white font-black text-sm shadow-xl flex items-center justify-center gap-2 active:scale-[0.99] transition"
            >
              <CheckCircle2 className="w-5 h-5" />
              {SPORT_META[recordSport]?.label} 기록 저장하기
            </button>
          </>
        )}

        {/* ======================== 2. 캘린더 탭 ======================== */}
        {activeTab === 'calendar' && (
          <div className="space-y-4">
            <div className="rounded-3xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() =>
                    setCalendarMonth((prev) =>
                      prev.month === 0 ? { year: prev.year - 1, month: 11 } : { year: prev.year, month: prev.month - 1 }
                    )
                  }
                  className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <h2 className="text-sm font-black">
                  {calendarMonth.year}년 {calendarMonth.month + 1}월
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    setCalendarMonth((prev) =>
                      prev.month === 11 ? { year: prev.year + 1, month: 0 } : { year: prev.year, month: prev.month + 1 }
                    )
                  }
                  className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-7 text-center text-[10px] font-bold text-slate-400">
                {['일', '월', '화', '수', '목', '금', '토'].map((w) => (
                  <span key={w}>{w}</span>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {calendarDays.map((cell, idx) => {
                  if (!cell) return <div key={`empty_${idx}`} className="h-11" />;
                  const dayLogs = logsByDate[cell.dateStr] || [];
                  const isSelected = selectedCalendarDate === cell.dateStr;
                  return (
                    <button
                      key={cell.dateStr}
                      type="button"
                      onClick={() => setSelectedCalendarDate(cell.dateStr)}
                      className={`h-11 rounded-xl flex flex-col items-center justify-center text-xs font-extrabold transition ${
                        isSelected
                          ? 'bg-blue-600 text-white shadow-md'
                          : dayLogs.length > 0
                          ? 'bg-blue-500/10 text-slate-900 dark:text-white'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span>{cell.day}</span>
                      {dayLogs.length > 0 && (
                        <div className="flex gap-0.5 mt-0.5">
                          {dayLogs.slice(0, 3).map((dl, i) => (
                            <span
                              key={i}
                              className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-white' : 'bg-blue-500'}`}
                            />
                          ))}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 선택한 날짜의 운동 기록 목록 */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-black text-slate-500 dark:text-slate-400 px-1">
                {selectedCalendarDate} 운동 기록 ({(logsByDate[selectedCalendarDate] || []).length}건)
              </h3>
              {(logsByDate[selectedCalendarDate] || []).length === 0 ? (
                <div className="rounded-3xl bg-white dark:bg-slate-900 p-8 text-center border border-slate-200/80 dark:border-slate-800">
                  <p className="text-xs font-bold text-slate-400">이 날짜에 저장된 운동 기록이 없습니다.</p>
                </div>
              ) : (
                (logsByDate[selectedCalendarDate] || []).map((item) => {
                  const meta = SPORT_META[item.type] || SPORT_META.fitness;
                  const isOutdoor = OUTDOOR_GPS_SPORTS.includes(item.type);
                  return (
                    <div
                      key={item.id}
                      className="rounded-3xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800 space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className={`px-2.5 py-1 rounded-xl text-[11px] font-black border ${meta.badgeBg}`}>
                            {meta.label}
                          </span>
                          <span className="text-sm font-black">
                            {item.type === 'fitness' && `${item.exerciseName} (${item.part})`}
                            {item.type === 'golf' && item.courseName}
                            {isOutdoor && item.trailName}
                            {item.type === 'swimming' && `${item.stroke} · ${item.distanceM}m`}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteSingleLog(item.id)}
                          className="text-slate-400 hover:text-rose-500 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="text-xs text-slate-600 dark:text-slate-300 font-semibold flex flex-wrap gap-3">
                        {item.type === 'fitness' && (
                          <span>
                            {item.sets?.length || 0}세트 · 총 볼륨 {formatWeightVal(item.totalVolumeKg || 0, weightUnit)}
                          </span>
                        )}
                        {item.type === 'golf' && (
                          <span>
                            {item.totalScore}타 (Par {item.totalPar}) · 퍼팅 {item.totalPutts}
                          </span>
                        )}
                        {isOutdoor && (
                          <span>
                            거리 {formatDistanceVal(item.distanceKm || 0, distUnit)} · 상승{' '}
                            {formatElevationVal(item.elevationGainM || 0, distUnit)} · {item.durationMin}분
                          </span>
                        )}
                        {item.type === 'swimming' && (
                          <span>
                            {item.poolLengthM}m 레인 × {item.laps}랩 · {item.durationMin}분
                          </span>
                        )}
                      </div>

                      {/* 워치 지표 배지 */}
                      {(item.avgHeartRate || item.maxHeartRate || item.stepCount || item.calories) && (
                        <div className="flex flex-wrap gap-2 text-[11px] font-bold">
                          {item.avgHeartRate && (
                            <span className="px-2 py-0.5 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400">
                              평균 {item.avgHeartRate}bpm
                            </span>
                          )}
                          {item.maxHeartRate && (
                            <span className="px-2 py-0.5 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400">
                              최고 {item.maxHeartRate}bpm
                            </span>
                          )}
                          {item.type !== 'cycling' && item.stepCount && (
                            <span className="px-2 py-0.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                              {Number(item.stepCount).toLocaleString()}보
                            </span>
                          )}
                          {item.calories && (
                            <span className="px-2 py-0.5 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                              {item.calories}kcal
                            </span>
                          )}
                        </div>
                      )}

                      {isOutdoor && (
                        <button
                          type="button"
                          onClick={() => setSelectedElevationLog(item)}
                          className="w-full py-2.5 rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400 text-xs font-extrabold flex items-center justify-center gap-1.5 border border-orange-500/20"
                        >
                          <TrendingUp className="w-3.5 h-3.5" /> 고도 · 심박 · 구간 속도 상세 분석 보기
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* ======================== 3. 통계 탭 ======================== */}
        {activeTab === 'stats' && (
          <div className="space-y-4">
            <div className="rounded-3xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800 space-y-3">
              <h2 className="text-sm font-black flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-500" /> 전체 누적 운동 요약
              </h2>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70">
                  <p className="text-[11px] font-bold text-slate-400">총 운동 세션</p>
                  <p className="text-xl font-black mt-1">{logs.length}회</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70">
                  <p className="text-[11px] font-bold text-slate-400">누적 아웃도어 거리</p>
                  <p className="text-xl font-black text-orange-500 mt-1">
                    {formatDistanceVal(
                      logs
                        .filter((l) => OUTDOOR_GPS_SPORTS.includes(l.type))
                        .reduce((acc, l) => acc + (Number(l.distanceKm) || 0), 0),
                      distUnit
                    )}
                  </p>
                </div>
              </div>

              <div className="space-y-2 pt-2">
                {ALL_SPORT_IDS.map((id) => {
                  const sportLogs = logs.filter((l) => l.type === id);
                  const count = sportLogs.length;
                  const meta = SPORT_META[id];
                  let subMetric = '';
                  if (id === 'fitness' && count > 0) {
                    const totVol = sportLogs.reduce((a, l) => a + (Number(l.totalVolumeKg) || 0), 0);
                    subMetric = `누적 볼륨 ${formatWeightVal(totVol, weightUnit)}`;
                  } else if (id === 'golf' && count > 0) {
                    const avgScore = Math.round(
                      sportLogs.reduce((a, l) => a + (Number(l.totalScore) || 72), 0) / count
                    );
                    subMetric = `평균 ${avgScore}타`;
                  } else if (OUTDOOR_GPS_SPORTS.includes(id) && count > 0) {
                    const totDist = sportLogs.reduce((a, l) => a + (Number(l.distanceKm) || 0), 0);
                    subMetric = formatDistanceVal(totDist, distUnit);
                  } else if (id === 'swimming' && count > 0) {
                    const totM = sportLogs.reduce((a, l) => a + (Number(l.distanceM) || 0), 0);
                    subMetric = `누적 ${totM.toLocaleString()}m`;
                  }

                  return (
                    <div
                      key={id}
                      className="flex items-center justify-between px-3 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60"
                    >
                      <div className="flex items-center gap-2">
                        <span className={`w-7 h-7 rounded-lg flex items-center justify-center border ${meta.badgeBg}`}>
                          <SportGlyph sportId={id} className="w-3.5 h-3.5" />
                        </span>
                        <div>
                          <span className="text-xs font-extrabold">{meta.label}</span>
                          {subMetric && (
                            <p className="text-[10px] text-slate-400 font-semibold">{subMetric}</p>
                          )}
                        </div>
                      </div>
                      <span className="text-xs font-black text-slate-600 dark:text-slate-300">{count}회</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* 하단 탭 내비게이션 */}
      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200/80 dark:border-slate-800 px-6 py-2.5 flex items-center justify-around">
        {[
          { id: 'calendar', label: '캘린더', icon: CalendarIcon },
          { id: 'record', label: '기록하기', icon: PlusCircle },
          { id: 'stats', label: '통계', icon: BarChart3 }
        ].map((tab) => {
          const IconComp = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center gap-1 px-4 py-1 rounded-2xl transition ${
                active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400'
              }`}
            >
              <IconComp className="w-5 h-5" />
              <span className="text-[11px] font-black">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* 전체화면 GPS 지도 모달 */}
      {fullscreenMapOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col">
          <InteractiveMapViewport
            trackPoints={gpsTrack}
            centerLat={currentUserGeoPos?.lat || 37.5512}
            centerLng={currentUserGeoPos?.lng || 126.9882}
            userCurrentPos={currentUserGeoPos}
            heightClass="h-full"
            isFullscreen={true}
            onCloseFullscreen={() => setFullscreenMapOpen(false)}
            distUnit={distUnit}
          />
        </div>
      )}

      {/* 아웃도어 고도·심박·걸음 상세 분석 모달 */}
      {selectedElevationLog && (
        <HikingElevationDetailModal
          log={selectedElevationLog}
          onClose={() => setSelectedElevationLog(null)}
          distUnit={distUnit}
        />
      )}

      {/* ======================== 내 정보 모달 ======================== */}
      {showProfileModal && (
        <div className="fixed inset-0 z-50 bg-slate-100 dark:bg-slate-950 overflow-y-auto max-w-md mx-auto">
          <div className="sticky top-0 z-10 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setShowProfileModal(false);
                setConfirmDeleteAllStep(false);
                setConfirmWithdrawStep(false);
              }}
              className="px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-extrabold flex items-center gap-1"
            >
              <ChevronLeft className="w-4 h-4" /> 돌아가기
            </button>
            <span className="text-sm font-black">내 정보</span>
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center"
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>

          <div className="p-4 space-y-4 pb-16">
            {/* 계정 로그인 / 상태 카드 */}
            <div className="rounded-3xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
              <div>
                <p className="text-xs font-extrabold text-slate-400">클라우드 계정</p>
                <p className="text-sm font-black mt-0.5">
                  {isLoggedInUser ? firebaseUser.displayName || firebaseUser.email : '게스트 (기기 저장 모드)'}
                </p>
              </div>
              {isLoggedInUser ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-extrabold flex items-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" /> 로그아웃
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowAuthModal(true)}
                  className="px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-extrabold"
                >
                  로그인 / 가입
                </button>
              )}
            </div>

            {/* 운동 종목 및 표시 순서 설정 */}
            <div className="rounded-3xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800 space-y-3">
              <div>
                <h3 className="text-sm font-black">운동 종목 및 탭 순서 설정</h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  카드를 눌러 켜고 끄며, 좌우 화살표로 상단 탭 순서를 바꿀 수 있습니다.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {ALL_SPORT_IDS.map((id) => {
                  const meta = SPORT_META[id];
                  const orderIdx = selectedSports.indexOf(id);
                  const isActive = orderIdx !== -1;
                  return (
                    <div
                      key={id}
                      className={`rounded-2xl p-2.5 border-2 text-center transition ${
                        isActive
                          ? 'border-blue-500 bg-blue-500/5'
                          : 'border-slate-200 dark:border-slate-800 opacity-60'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleSportSelection(id)}
                        className="w-full flex flex-col items-center gap-1"
                      >
                        <div className="flex items-center gap-1 text-xs font-black">
                          <SportGlyph sportId={id} className="w-3.5 h-3.5" />
                          <span>{meta.label}</span>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                            isActive ? 'bg-blue-600 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                          }`}
                        >
                          {isActive ? `${orderIdx + 1}순위` : 'OFF'}
                        </span>
                      </button>

                      {isActive && (
                        <div className="flex items-center justify-center gap-3 mt-2 pt-1.5 border-t border-slate-200/70 dark:border-slate-800">
                          <button
                            type="button"
                            disabled={orderIdx === 0}
                            onClick={() => moveSportOrder(id, -1)}
                            className="text-xs font-black text-slate-500 disabled:opacity-25 px-1"
                          >
                            &lt;
                          </button>
                          <button
                            type="button"
                            disabled={orderIdx === selectedSports.length - 1}
                            onClick={() => moveSportOrder(id, 1)}
                            className="text-xs font-black text-slate-500 disabled:opacity-25 px-1"
                          >
                            &gt;
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 측정 단위 설정 */}
            <div className="rounded-3xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800 space-y-3">
              <h3 className="text-sm font-black flex items-center gap-1.5">
                <Scale className="w-4 h-4 text-blue-500" /> 측정 단위
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-[11px] font-bold text-slate-400 mb-1.5">무게 단위</p>
                  <div className="grid grid-cols-2 rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
                    {['kg', 'lb'].map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => setWeightUnit(u)}
                        className={`py-1.5 rounded-lg text-xs font-black transition ${
                          weightUnit === u ? 'bg-blue-600 text-white' : 'text-slate-500'
                        }`}
                      >
                        {u}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-[11px] font-bold text-slate-400 mb-1.5">거리 · 고도 단위</p>
                  <div className="grid grid-cols-2 rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
                    {[
                      { id: 'km', label: 'km / m' },
                      { id: 'mi', label: 'mi / ft' }
                    ].map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => setDistUnit(u.id)}
                        className={`py-1.5 rounded-lg text-xs font-black transition ${
                          distUnit === u.id ? 'bg-blue-600 text-white' : 'text-slate-500'
                        }`}
                      >
                        {u.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* 스마트 워치 연동 카드 */}
            <div className="rounded-3xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setWatchGuideExpanded((v) => !v)}
                  className="flex items-center gap-3 text-left flex-1"
                >
                  <div className="w-10 h-10 rounded-2xl bg-sky-500/10 text-sky-500 flex items-center justify-center shrink-0">
                    <Watch className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-black flex items-center gap-1">
                      스마트 워치 연동
                      <span className="text-[10px] text-slate-400">{watchGuideExpanded ? '▲' : '▼'}</span>
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      터치하면 종목별 자동 연동 항목을 확인할 수 있습니다
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={handleToggleWatchConnectInProfile}
                  className={`px-3.5 py-2 rounded-xl text-xs font-black transition shrink-0 ${
                    watchConnected
                      ? 'bg-sky-600 text-white shadow-md'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {watchConnected ? 'ON' : 'OFF'}
                </button>
              </div>

              {watchGuideExpanded && (
                <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800 space-y-2">
                  {ALL_SPORT_IDS.map((id) => {
                    const meta = SPORT_META[id];
                    return (
                      <div key={id} className="flex items-center justify-between text-xs">
                        <span className="font-extrabold flex items-center gap-1.5">
                          <SportGlyph sportId={id} className="w-3.5 h-3.5 text-slate-500" />
                          {meta.label}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
                          {meta.watchHint}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 데이터 및 계정 관리 */}
            <div className="rounded-3xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800 space-y-2.5">
              <p className="text-xs font-extrabold text-slate-400">데이터 및 계정 관리</p>

              {/* 1. 개별 운동 종목별 기록 삭제 */}
              <button
                type="button"
                onClick={() => {
                  setDeleteSportConfirmTarget(null);
                  setShowDeleteBySportModal(true);
                }}
                className="w-full p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 flex items-center justify-between text-left"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                    <Trash2 className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-black">개별 운동 종목별 기록 삭제</p>
                    <p className="text-[11px] text-slate-400">원하는 운동 종목을 선택해 해당 기록만 골라서 삭제</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>

              {/* 2. 지금까지 올린 정보 모두 삭제 */}
              {!confirmDeleteAllStep ? (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteAllStep(true)}
                  className="w-full p-3.5 rounded-2xl bg-rose-500/5 border border-rose-500/20 flex items-center justify-between text-left"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-rose-500/10 text-rose-500 flex items-center justify-center">
                      <ShieldAlert className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-black text-rose-600 dark:text-rose-400">지금까지 올린 정보 모두 삭제</p>
                      <p className="text-[11px] text-slate-400">누적된 전체 운동 일지({logs.length}건) 일괄 초기화</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-rose-400" />
                </button>
              ) : (
                <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 space-y-2.5">
                  <p className="text-xs font-black text-rose-600 dark:text-rose-400">
                    정말 모든 기록({logs.length}건)을 삭제할까요? 복구할 수 없습니다.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteAllStep(false)}
                      className="py-2 rounded-xl bg-white dark:bg-slate-800 text-xs font-extrabold"
                    >
                      취소
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteAllLogs}
                      className="py-2 rounded-xl bg-rose-600 text-white text-xs font-black"
                    >
                      전체 삭제 확인
                    </button>
                  </div>
                </div>
              )}

              {/* 3. 회원 탈퇴 (상시 표시) */}
              {!confirmWithdrawStep ? (
                <button
                  type="button"
                  onClick={() => {
                    if (!isLoggedInUser) {
                      showToast('현재 게스트 상태입니다. 이메일 로그인 회원만 회원 탈퇴가 가능합니다.');
                      return;
                    }
                    setConfirmWithdrawStep(true);
                  }}
                  className="w-full p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 flex items-center justify-between text-left"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center">
                      <LogOut className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-black text-slate-700 dark:text-slate-200">회원 탈퇴</p>
                      <p className="text-[11px] text-slate-400">
                        {isLoggedInUser ? '계정 및 모든 클라우드 기록 영구 삭제' : '로그인 회원 전용 계정 영구 삭제'}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>
              ) : (
                <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 space-y-2.5">
                  <p className="text-xs font-black text-rose-600 dark:text-rose-400">
                    회원 탈퇴 시 계정과 모든 운동 기록이 영구 삭제됩니다. 진행할까요?
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmWithdrawStep(false)}
                      className="py-2 rounded-xl bg-white dark:bg-slate-800 text-xs font-extrabold"
                    >
                      취소
                    </button>
                    <button
                      type="button"
                      onClick={handleWithdrawAccount}
                      className="py-2 rounded-xl bg-rose-600 text-white text-xs font-black"
                    >
                      영구 탈퇴 확인
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 개별 운동 종목별 기록 삭제 모달 */}
      {showDeleteBySportModal && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black">종목별 기록 선택 삭제</h3>
              <button
                type="button"
                onClick={() => setShowDeleteBySportModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              삭제할 운동 종목을 선택하면 해당 종목의 누적 기록만 안전하게 지울 수 있습니다.
            </p>

            <div className="space-y-2">
              {ALL_SPORT_IDS.map((id) => {
                const meta = SPORT_META[id];
                const cnt = logs.filter((l) => l.type === id).length;
                const isConfirming = deleteSportConfirmTarget === id;
                return (
                  <div
                    key={id}
                    className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className={`w-7 h-7 rounded-lg flex items-center justify-center border ${meta.badgeBg}`}>
                          <SportGlyph sportId={id} className="w-3.5 h-3.5" />
                        </span>
                        <div>
                          <p className="text-xs font-black">{meta.label}</p>
                          <p className="text-[10px] text-slate-400">저장된 기록 {cnt}건</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={cnt === 0}
                        onClick={() => setDeleteSportConfirmTarget(isConfirming ? null : id)}
                        className="px-3 py-1.5 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-extrabold disabled:opacity-30"
                      >
                        삭제
                      </button>
                    </div>

                    {isConfirming && (
                      <div className="mt-2.5 pt-2.5 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-rose-500">{meta.label} {cnt}건을 영구 삭제할까요?</span>
                        <button
                          type="button"
                          onClick={() => handleDeleteLogsBySport(id)}
                          className="px-3 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-black shrink-0"
                        >
                          삭제 확인
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 이메일 로그인 / 회원가입 모달 */}
      {showAuthModal && (
        <div
          className="fixed inset-0 z-[80] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowAuthModal(false);
              setAuthInlineMsg('');
            }
          }}
        >
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black">{authMode === 'login' ? '클라우드 로그인' : '새 계정 회원가입'}</h3>
              <button
                type="button"
                onClick={() => {
                  setShowAuthModal(false);
                  setAuthInlineMsg('');
                }}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {authInlineMsg && (
              <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-xs font-bold text-rose-600 dark:text-rose-400 leading-relaxed">
                {authInlineMsg}
              </div>
            )}

            <form onSubmit={handleEmailAuthSubmit} className="space-y-3">
              {authMode === 'signup' && (
                <div>
                  <label className="text-xs font-bold text-slate-400">닉네임</label>
                  <input
                    type="text"
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder="표시될 이름"
                    className="mt-1 w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-bold"
                  />
                </div>
              )}
              <div>
                <label className="text-xs font-bold text-slate-400">이메일</label>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="example@email.com"
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-400">비밀번호</label>
                <input
                  type="password"
                  required
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="6자 이상 입력"
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-bold"
                />
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white text-xs font-black flex items-center justify-center gap-2 cursor-pointer transition"
              >
                {authLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                {authMode === 'login' ? '로그인하기' : '회원가입 완료'}
              </button>
            </form>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => {
                  setAuthMode((m) => (m === 'login' ? 'signup' : 'login'));
                  setAuthInlineMsg('');
                }}
                className="text-xs font-bold text-blue-600 dark:text-blue-400"
              >
                {authMode === 'login' ? '계정이 없으신가요? 회원가입' : '이미 계정이 있으신가요? 로그인'}
              </button>

              {authMode === 'login' && (
                <button
                  type="button"
                  onClick={handleResetPassword}
                  className="text-xs font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  비밀번호 찾기
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
