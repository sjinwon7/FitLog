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
  Pause,
  CheckSquare,
  Trophy,
  Flame,
  Watch,
  Heart,
  Footprints,
  Bike,
  Waves,
  Settings,
  Scale,
} from 'lucide-react';

// ============================================================================
// 1. Firebase & 지도 API 설정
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
const KAKAO_MAP_JS_KEY = '6e6b60e4f5559c386eabf74525854945';
const KAKAO_QUOTA_FALLBACK_DATE_KEY = 'fitlog_kakao_quota_fallback_kst_v1';

function getKstTodayKey() {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
  } catch {
    const kst = new Date(Date.now() + 9 * 3600 * 1000);
    return kst.toISOString().slice(0, 10);
  }
}

function isKakaoFallbackActiveToday() {
  try {
    return localStorage.getItem(KAKAO_QUOTA_FALLBACK_DATE_KEY) === getKstTodayKey();
  } catch {
    return false;
  }
}

function markKakaoFallbackForToday() {
  try {
    localStorage.setItem(KAKAO_QUOTA_FALLBACK_DATE_KEY, getKstTodayKey());
  } catch {}
}

function isCoordinateInKorea(lat, lng) {
  if (typeof lat !== 'number' || typeof lng !== 'number') return true;
  return lat >= 32.8 && lat <= 38.9 && lng >= 124.4 && lng <= 132.2;
}

// ============================================================================
// 카카오맵 Web SDK 동적 로더
// ============================================================================
let kakaoSdkLoadPromise = null;

function ensureKakaoMapSdkLoaded() {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (isKakaoFallbackActiveToday()) return Promise.resolve(false);
  if (window.kakao && window.kakao.maps && typeof window.kakao.maps.Map === 'function') {
    return Promise.resolve(true);
  }
  if (kakaoSdkLoadPromise) return kakaoSdkLoadPromise;

  kakaoSdkLoadPromise = new Promise((resolve) => {
    const finishReady = () => {
      try {
        if (window.kakao && window.kakao.maps && typeof window.kakao.maps.load === 'function') {
          window.kakao.maps.load(() => resolve(true));
        } else if (window.kakao && window.kakao.maps && typeof window.kakao.maps.Map === 'function') {
          resolve(true);
        } else {
          kakaoSdkLoadPromise = null;
          resolve(false);
        }
      } catch {
        kakaoSdkLoadPromise = null;
        resolve(false);
      }
    };

    const existingScript = document.querySelector('script[data-fitlog-kakao-sdk="true"]');
    if (existingScript) {
      if (window.kakao && window.kakao.maps) finishReady();
      else {
        existingScript.addEventListener('load', finishReady, { once: true });
        existingScript.addEventListener('error', () => {
          kakaoSdkLoadPromise = null;
          resolve(false);
        }, { once: true });
      }
      return;
    }

    const script = document.createElement('script');
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${KAKAO_MAP_JS_KEY}&autoload=false`;
    script.async = true;
    script.dataset.fitlogKakaoSdk = 'true';
    script.onload = finishReady;
    script.onerror = () => {
      kakaoSdkLoadPromise = null;
      markKakaoFallbackForToday();
      resolve(false);
    };
    document.head.appendChild(script);
  });

  return kakaoSdkLoadPromise;
}

// ============================================================================
// 한국어 단일 UI 상수 및 단위 환산 설정
// ============================================================================
const FITLOG_SETTINGS_KEY = 'fitlog_app_settings_v1';

const KO_LABELS = {
  tagline: '오늘의 땀이 내일의 기록이 되다',
  tabCalendar: '캘린더',
  tabLog: '기록하기',
  tabStats: '통계',
  today: '오늘',
  logBtn: '운동 기록',
  noRecordTitle: '이 날짜에는 아직 운동 기록이 없어요.',
  saveWorkout: '오늘의 운동 기록 저장하기',
  updateWorkout: '수정된 기록 저장하기',
  syncingWatch: '워치 건강 데이터 동기화 및 저장 중...',
  workoutDate: '운동 날짜',
  myProfile: '내 정보',
  back: '돌아가기',
  logout: '로그아웃',
  cumSummary: '나의 누적 운동 요약',
  allTime: '전체 기간 기준',
  appSettings: '앱 맞춤 설정',
  visibleSports: '표시할 운동 종목 및 순서',
  measurementUnits: '측정 단위',
  appTheme: '화면 테마',
  lightMode: '라이트',
  darkMode: '다크',
  smartWatchSync: '스마트 워치 연동',
  dataAccountMgmt: '데이터 및 계정 관리',
  resetAllData: '지금까지 올린 정보 모두 삭제',
  deleteAccount: '회원 탈퇴',
  thisWeek: '이번주',
  thisMonth: '이번달',
  selectPeriod: '기간 선택',
  allSports: '전체',
  totalSessions: '총 운동 횟수',
  totalTime: '총 운동 시간',
  activeDays: '운동 출석일',
  fitness: '헬스',
  golf: '골프',
  hiking: '하이킹',
  running: '러닝',
  cycling: '사이클',
  swimming: '수영',
};

function fmtWeight(kgVal, weightUnit = 'kg', includeUnit = true) {
  const num = Number(kgVal) || 0;
  const converted = weightUnit === 'lb' ? Math.round(num * 2.20462 * 10) / 10 : num;
  const formatted = Number.isInteger(converted) ? converted.toLocaleString() : converted.toLocaleString(undefined, { maximumFractionDigits: 1 });
  return includeUnit ? `${formatted}${weightUnit}` : formatted;
}

function fmtDist(kmVal, distUnit = 'km', includeUnit = true) {
  const num = Number(kmVal) || 0;
  const converted = distUnit === 'mi' ? Number((num * 0.621371).toFixed(2)) : Number(num.toFixed(2));
  return includeUnit ? `${converted}${distUnit}` : String(converted);
}

function fmtEle(mVal, distUnit = 'km', includeUnit = true) {
  const num = Number(mVal) || 0;
  const converted = distUnit === 'mi' ? Math.round(num * 3.28084) : Math.round(num);
  const unit = distUnit === 'mi' ? 'ft' : 'm';
  return includeUnit ? `${converted.toLocaleString()}${unit}` : String(converted);
}

function fmtSpeed(kmhVal, distUnit = 'km', includeUnit = true) {
  const num = Number(kmhVal) || 0;
  const converted = distUnit === 'mi' ? Number((num * 0.621371).toFixed(1)) : Number(num.toFixed(1));
  const unit = distUnit === 'mi' ? 'mph' : 'km/h';
  return includeUnit ? `${converted}${unit}` : String(converted);
}

function fmtWind(msVal, distUnit = 'km') {
  const num = Number(msVal) || 0;
  if (distUnit === 'mi') {
    return `${(num * 2.23694).toFixed(1)}mph`;
  }
  return `${num}m/s`;
}

// ============================================================================
// 스마트 워치 / Google Health Connect 브리지 헬퍼
// ============================================================================
const HEALTH_CONNECT_PREF_KEY = 'fitlog_health_connect_pref_v1';

function getHealthConnectBridge() {
  if (typeof window === 'undefined') return null;
  const cap = window.Capacitor;
  const plugins = cap?.Plugins || {};
  return (
    plugins.Health ||
    plugins.HealthConnect ||
    plugins.CapacitorHealth ||
    window.FitLogHealthConnect ||
    null
  );
}

function isNativeAndroidEnv() {
  if (typeof window === 'undefined') return false;
  const cap = window.Capacitor;
  if (cap && typeof cap.getPlatform === 'function') {
    return cap.getPlatform() === 'android';
  }
  if (cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform()) {
    return /Android/i.test(navigator.userAgent);
  }
  return Boolean(getHealthConnectBridge());
}

async function checkHealthConnectPermissions() {
  const bridge = getHealthConnectBridge();
  if (!bridge) return { granted: false, noPlugin: true };
  try {
    if (typeof bridge.checkPermissions === 'function') {
      const res = await bridge.checkPermissions({
        permissions: ['READ_HEART_RATE', 'READ_STEPS', 'READ_ACTIVE_CALORIES_BURNED', 'READ_TOTAL_CALORIES_BURNED'],
      });
      return { granted: Boolean(res?.granted || res?.status === 'granted'), noPlugin: false };
    }
    if (typeof bridge.isAuthorized === 'function') {
      const res = await bridge.isAuthorized({ read: ['heartRate', 'steps', 'calories', 'activeCalories'] });
      return { granted: Boolean(res?.authorized || res?.granted), noPlugin: false };
    }
  } catch {}
  return { granted: false, noPlugin: false };
}

async function requestHealthConnectPermissions() {
  const bridge = getHealthConnectBridge();
  if (!bridge) {
    return { ok: false, reason: 'no_plugin' };
  }
  try {
    if (typeof bridge.isAvailable === 'function') {
      const avail = await bridge.isAvailable();
      if (avail && avail.available === false) {
        return { ok: false, reason: 'unavailable' };
      }
    }
    if (typeof bridge.requestAuthorization === 'function') {
      const res = await bridge.requestAuthorization({
        read: ['heartRate', 'steps', 'calories', 'activeCalories'],
        write: [],
      });
      const granted = res?.granted !== false;
      return { ok: granted, reason: granted ? 'granted' : 'denied' };
    }
    if (typeof bridge.requestPermissions === 'function') {
      const res = await bridge.requestPermissions({
        permissions: ['READ_HEART_RATE', 'READ_STEPS', 'READ_ACTIVE_CALORIES_BURNED', 'READ_TOTAL_CALORIES_BURNED'],
      });
      const granted = res?.granted !== false;
      return { ok: granted, reason: granted ? 'granted' : 'denied' };
    }
    return { ok: true, reason: 'assumed' };
  } catch {
    return { ok: false, reason: 'error' };
  }
}

function dateAndTimeToIsoRange(dateStr, startTimeHHMM, durationMins) {
  const [y, m, d] = (dateStr || getLocalTodayStr()).split('-').map(Number);
  let startHour = 9;
  let startMin = 0;
  if (startTimeHHMM && startTimeHHMM.includes(':')) {
    const [hh, mm] = startTimeHHMM.split(':').map(Number);
    if (!Number.isNaN(hh)) startHour = hh;
    if (!Number.isNaN(mm)) startMin = mm;
  } else {
    const now = new Date();
    const estStart = new Date(now.getTime() - Math.max(1, Number(durationMins) || 45) * 60000);
    startHour = estStart.getHours();
    startMin = estStart.getMinutes();
  }
  const startDt = new Date(y, (m || 1) - 1, d || 1, startHour, startMin, 0);
  const durMs = Math.max(5, Number(durationMins) || 45) * 60000;
  const endDt = new Date(startDt.getTime() + durMs);
  return {
    startDate: startDt.toISOString(),
    endDate: endDt.toISOString(),
    startMs: startDt.getTime(),
    endMs: endDt.getTime(),
  };
}

async function fetchWatchMetricsForSession({ sport, dateStr, startTime, durationMins }) {
  const bridge = getHealthConnectBridge();
  if (!bridge) return null;

  const { startDate, endDate, startMs, endMs } = dateAndTimeToIsoRange(dateStr, startTime, durationMins);

  const readSamples = async (dataType) => {
    try {
      if (typeof bridge.readSamples === 'function') {
        const res = await bridge.readSamples({ dataType, startDate, endDate, limit: 2000 });
        return Array.isArray(res?.samples) ? res.samples : Array.isArray(res) ? res : [];
      }
      if (typeof bridge.queryAggregated === 'function' && (dataType === 'steps' || dataType === 'calories')) {
        const res = await bridge.queryAggregated({ dataType, startDate, endDate, bucket: 'day' });
        return Array.isArray(res?.samples) ? res.samples : Array.isArray(res) ? res : [];
      }
      if (typeof bridge.readRecords === 'function') {
        const typeMap = {
          heartRate: 'HeartRate',
          steps: 'Steps',
          calories: 'ActiveCaloriesBurned',
        };
        const res = await bridge.readRecords({ recordType: typeMap[dataType] || dataType, startTime: startDate, endTime: endDate });
        return Array.isArray(res?.records) ? res.records : Array.isArray(res) ? res : [];
      }
    } catch {}
    return [];
  };

  try {
    const needHeartRate = ['fitness', 'hiking', 'running', 'cycling', 'swimming'].includes(sport);
    const needSteps = ['hiking', 'golf', 'running'].includes(sport);
    const needCalories = ['fitness', 'golf', 'hiking', 'running', 'cycling', 'swimming'].includes(sport);

    const [hrRaw, stepsRaw, calRaw] = await Promise.all([
      needHeartRate ? readSamples('heartRate') : Promise.resolve([]),
      needSteps ? readSamples('steps') : Promise.resolve([]),
      needCalories ? readSamples('calories') : Promise.resolve([]),
    ]);

    const hrSeries = [];
    hrRaw.forEach((item) => {
      if (Array.isArray(item?.samples)) {
        item.samples.forEach((sub) => {
          const bpm = Math.round(Number(sub?.beatsPerMinute ?? sub?.value ?? 0));
          const ts = new Date(sub?.time || item?.startDate || item?.startTime || startMs).getTime();
          if (bpm >= 35 && bpm <= 230) hrSeries.push({ ts, bpm });
        });
      } else {
        const bpm = Math.round(Number(item?.beatsPerMinute ?? item?.value ?? item?.bpm ?? 0));
        const ts = new Date(item?.startDate || item?.time || item?.startTime || startMs).getTime();
        if (bpm >= 35 && bpm <= 230) hrSeries.push({ ts, bpm });
      }
    });
    hrSeries.sort((a, b) => a.ts - b.ts);

    const avgHr = hrSeries.length > 0 ? Math.round(hrSeries.reduce((acc, p) => acc + p.bpm, 0) / hrSeries.length) : null;
    const maxHr = hrSeries.length > 0 ? Math.max(...hrSeries.map((p) => p.bpm)) : null;

    let totalSteps = 0;
    const stepTimeline = [];
    stepsRaw.forEach((item) => {
      const cnt = Math.round(Number(item?.count ?? item?.value ?? item?.steps ?? 0));
      if (cnt > 0) {
        totalSteps += cnt;
        const ts = new Date(item?.endDate || item?.endTime || item?.startDate || endMs).getTime();
        stepTimeline.push({ ts, cumSteps: totalSteps });
      }
    });

    let totalCalories = 0;
    calRaw.forEach((item) => {
      const kcal = Number(item?.energy?.inKilocalories ?? item?.kilocalories ?? item?.value ?? item?.calories ?? 0);
      if (kcal > 0) totalCalories += kcal;
    });
    totalCalories = Math.round(totalCalories);

    const hasAnyMetric =
      (avgHr !== null && avgHr > 0) ||
      (maxHr !== null && maxHr > 0) ||
      (needSteps && totalSteps > 0) ||
      totalCalories > 0;

    if (!hasAnyMetric) return null;

    const isGpsOutdoor = ['hiking', 'running', 'cycling'].includes(sport);
    return {
      source: 'Smart Watch',
      ...(avgHr ? { avgHr } : {}),
      ...(maxHr ? { maxHr } : {}),
      ...(needSteps && totalSteps > 0 ? { steps: totalSteps } : {}),
      ...(totalCalories > 0 ? { calories: totalCalories } : {}),
      ...(isGpsOutdoor && hrSeries.length > 0 ? { hrSeries: hrSeries.slice(0, 360) } : {}),
      ...(isGpsOutdoor && needSteps && stepTimeline.length > 0 ? { stepTimeline: stepTimeline.slice(0, 240) } : {}),
    };
  } catch {
    return null;
  }
}

// ============================================================================
// 안드로이드 네이티브 껍데기 백그라운드 GPS 브리지 헬퍼
// ============================================================================
function getNativeBackgroundGeoBridge() {
  if (typeof window === 'undefined') return null;
  const cap = window.Capacitor;
  if (!cap || typeof cap.isNativePlatform !== 'function' || !cap.isNativePlatform()) {
    return null;
  }
  const plugins = cap.Plugins || {};
  return (
    plugins.BackgroundGeolocation ||
    plugins.BackgroundRunner ||
    window.FitLogNativeBgGeo ||
    null
  );
}

async function fetchTerrainElevationMeters(lat, lng) {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(
      `https://api.open-meteo.com/v1/elevation?latitude=${lat}&longitude=${lng}`,
      { signal: controller.signal }
    );
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    const val = Array.isArray(data?.elevation) ? data.elevation[0] : data?.elevation;
    return typeof val === 'number' && !Number.isNaN(val) ? Math.round(val) : null;
  } catch {
    return null;
  }
}

async function startNativeBackgroundGpsWatch(onLocationPoint, onStatus) {
  const bridge = getNativeBackgroundGeoBridge();
  if (!bridge) return null;

  try {
    if (typeof bridge.addWatcher === 'function') {
      const watcherId = await bridge.addWatcher(
        {
          backgroundMessage: '이동 경로를 백그라운드에서 기록 중입니다.',
          backgroundTitle: 'FitLog GPS 트래킹',
          requestPermissions: true,
          stale: false,
          distanceFilter: 3,
        },
        (position, error) => {
          if (error) {
            if (onStatus) onStatus('백그라운드 위치 권한 또는 GPS 신호를 확인해 주세요.');
            return;
          }
          if (position && position.coords) {
            const rawAlt = position.coords.altitude;
            onLocationPoint({
              lat: position.coords.latitude,
              lng: position.coords.longitude,
              ele: typeof rawAlt === 'number' && rawAlt !== 0 ? Math.round(rawAlt) : null,
              ts: position.timestamp || Date.now(),
            });
          }
        }
      );
      if (onStatus) onStatus('백그라운드 GPS 수신 중 (화면 꺼짐 지원)');
      return {
        remove: async () => {
          try {
            if (typeof bridge.removeWatcher === 'function') {
              await bridge.removeWatcher({ id: watcherId });
            }
          } catch {}
        },
      };
    }

    if (typeof bridge.startTracking === 'function') {
      await bridge.startTracking({
        title: 'FitLog GPS 트래킹',
        message: '백그라운드에서 이동 경로를 기록 중입니다.',
      });
      const handler = (ev) => {
        const coords = ev?.detail?.coords || ev?.coords;
        if (coords && typeof coords.latitude === 'number' && typeof coords.longitude === 'number') {
          const rawAlt = coords.altitude;
          onLocationPoint({
            lat: coords.latitude,
            lng: coords.longitude,
            ele: typeof rawAlt === 'number' && rawAlt !== 0 ? Math.round(rawAlt) : null,
            ts: Date.now(),
          });
        }
      };
      window.addEventListener('fitlogNativeLocation', handler);
      if (onStatus) onStatus('백그라운드 GPS 수신 중 (화면 꺼짐 지원)');
      return {
        remove: async () => {
          window.removeEventListener('fitlogNativeLocation', handler);
          try {
            if (typeof bridge.stopTracking === 'function') {
              await bridge.stopTracking();
            }
          } catch {}
        },
      };
    }
  } catch {
    if (onStatus) onStatus('백그라운드 GPS 브리지 연결 대기 중 — 포그라운드 GPS로 전환합니다.');
  }
  return null;
}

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
        d="M 140 388 L 140 150 C 140 132 154 118 172 118 L 254 118"
        stroke="#FFFFFF"
        strokeWidth="46"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M 140 272 L 208 210 L 252 250 L 368 122"
        stroke="#FFFFFF"
        strokeWidth="42"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M 318 120 L 370 120 L 370 172"
        stroke="#FFFFFF"
        strokeWidth="42"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text
        x="392"
        y="411"
        textAnchor="end"
        fontFamily="'Plus Jakarta Sans', 'Inter', sans-serif"
        fontWeight="800"
        fontSize="138"
        fill="#FFFFFF"
      >
        A
      </text>
    </svg>
  );
}

// ============================================================================
// 2. 명언 & 운동/장소 데이터베이스 (6종목 확장)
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

const ALL_SPORT_IDS = ['fitness', 'golf', 'hiking', 'running', 'cycling', 'swimming'];

const SPORT_META = {
  fitness: {
    id: 'fitness',
    label: '헬스',
    subtitle: '웨이트 · 유산소 · 루틴 & 볼륨 추적',
    dotColor: 'bg-blue-500',
    hexColor: '#2563EB',
    textColor: 'text-blue-500',
    badgeBg: 'bg-blue-50 text-blue-700 border-blue-200',
    badgeDark: 'bg-blue-950/60 text-blue-300 border-blue-800',
    activeBg: 'bg-blue-600 text-white border-blue-600',
    saveBtnCls: 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/25',
  },
  golf: {
    id: 'golf',
    label: '골프',
    subtitle: '필드 · 스크린 · 18홀 스코어 & 연습장',
    dotColor: 'bg-emerald-500',
    hexColor: '#10B981',
    textColor: 'text-emerald-500',
    badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    badgeDark: 'bg-emerald-950/60 text-emerald-300 border-emerald-800',
    activeBg: 'bg-emerald-600 text-white border-emerald-600',
    saveBtnCls: 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/25',
  },
  hiking: {
    id: 'hiking',
    label: '하이킹',
    subtitle: 'GPS 실시간 경로 · 고도 변화 & 구간 페이스',
    dotColor: 'bg-orange-500',
    hexColor: '#F97316',
    textColor: 'text-orange-500',
    badgeBg: 'bg-orange-50 text-orange-700 border-orange-200',
    badgeDark: 'bg-orange-950/60 text-orange-300 border-orange-800',
    activeBg: 'bg-orange-500 text-white border-orange-500',
    saveBtnCls: 'bg-orange-500 hover:bg-orange-600 shadow-orange-500/25',
  },
  running: {
    id: 'running',
    label: '러닝',
    subtitle: 'GPS 코스 · 거리 · 평균 페이스 & 케이던스',
    dotColor: 'bg-rose-500',
    hexColor: '#F43F5E',
    textColor: 'text-rose-500',
    badgeBg: 'bg-rose-50 text-rose-700 border-rose-200',
    badgeDark: 'bg-rose-950/60 text-rose-300 border-rose-800',
    activeBg: 'bg-rose-600 text-white border-rose-600',
    saveBtnCls: 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/25',
  },
  cycling: {
    id: 'cycling',
    label: '사이클',
    subtitle: 'GPS 라이딩 경로 · 평균 속도 & 획득 고도',
    dotColor: 'bg-indigo-500',
    hexColor: '#6366F1',
    textColor: 'text-indigo-500',
    badgeBg: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    badgeDark: 'bg-indigo-950/60 text-indigo-300 border-indigo-800',
    activeBg: 'bg-indigo-600 text-white border-indigo-600',
    saveBtnCls: 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/25',
  },
  swimming: {
    id: 'swimming',
    label: '수영',
    subtitle: '수영장 장소 · 레인 랩 거리 & 영법 기록',
    dotColor: 'bg-cyan-500',
    hexColor: '#06B6D4',
    textColor: 'text-cyan-500',
    badgeBg: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    badgeDark: 'bg-cyan-950/60 text-cyan-300 border-cyan-800',
    activeBg: 'bg-cyan-600 text-white border-cyan-600',
    saveBtnCls: 'bg-cyan-600 hover:bg-cyan-700 shadow-cyan-600/25',
  },
};

const SWIM_STROKE_OPTIONS = ['자유수영', '자유형', '평영', '배영', '접영'];

const SWIMMING_VENUE_DIRECTORY = [
  { name: '올림픽수영장', region: '서울 송파' },
  { name: '잠실실내수영장', region: '서울 송파' },
  { name: '탄천종합운동장 수영장', region: '경기 성남' },
  { name: '서초구민체육센터 수영장', region: '서울 서초' },
  { name: '마포아트센터 수영장', region: '서울 마포' },
  { name: '부천종합운동장 수영장', region: '경기 부천' },
];

const EXERCISE_LIBRARY = [
  { id: 'ex-bench', name: '벤치 프레스 (바벨)', part: '가슴', type: 'weight', tier: 1 },
  { id: 'ex-incline', name: '인클라인 덤벨 벤치프레스', part: '가슴', type: 'weight', tier: 1 },
  { id: 'ex-chestpress', name: '체스트 프레스 머신', part: '가슴', type: 'weight', tier: 1 },
  { id: 'ex-incline-machine', name: '인클라인 체스트 프레스 머신', part: '가슴', type: 'weight', tier: 1 },
  { id: 'ex-pecdeck', name: '펙덱 플라이 머신', part: '가슴', type: 'weight', tier: 1 },
  { id: 'ex-db-bench', name: '덤벨 벤치프레스', part: '가슴', type: 'weight', tier: 1 },
  { id: 'ex-cable-cross', name: '케이블 크로스오버', part: '가슴', type: 'weight', tier: 1 },
  { id: 'ex-dips', name: '딥스', part: '가슴', type: 'weight', tier: 1 },
  { id: 'ex-incline-bb', name: '인클라인 벤치프레스', part: '가슴', type: 'weight', tier: 2 },
  { id: 'ex-smith-bench', name: '스미스머신 벤치프레스', part: '가슴', type: 'weight', tier: 2 },
  { id: 'ex-smith-incline', name: '스미스머신 인클라인 벤치프레스', part: '가슴', type: 'weight', tier: 2 },
  { id: 'ex-db-fly', name: '덤벨 플라이', part: '가슴', type: 'weight', tier: 2 },
  { id: 'ex-pushup', name: '푸시업', part: '가슴', type: 'weight', tier: 2 },
  { id: 'ex-db-pullover', name: '덤벨 풀오버', part: '가슴', type: 'weight', tier: 2 },
  { id: 'ex-latpull', name: '랫풀다운', part: '등', type: 'weight', tier: 1 },
  { id: 'ex-seatedrow', name: '시티드 케이블 로우', part: '등', type: 'weight', tier: 1 },
  { id: 'ex-machine-row', name: '시티드 로우 머신', part: '등', type: 'weight', tier: 1 },
  { id: 'ex-pullup', name: '풀업', part: '등', type: 'weight', tier: 1 },
  { id: 'ex-assist-pullup', name: '어시스트 풀업 머신', part: '등', type: 'weight', tier: 1 },
  { id: 'ex-barbellrow', name: '바벨 로우', part: '등', type: 'weight', tier: 1 },
  { id: 'ex-onearm-dbrow', name: '원암 덤벨 로우', part: '등', type: 'weight', tier: 1 },
  { id: 'ex-mag-latpull', name: '맥그립 랫풀다운', part: '등', type: 'weight', tier: 1 },
  { id: 'ex-cable-arm-pulldown', name: '케이블 암 풀다운', part: '등', type: 'weight', tier: 2 },
  { id: 'ex-tbar-row-m', name: '티바 로우 머신', part: '등', type: 'weight', tier: 2 },
  { id: 'ex-high-row-m', name: '하이 로우 머신', part: '등', type: 'weight', tier: 2 },
  { id: 'ex-low-row-m', name: '로우 로우 머신', part: '등', type: 'weight', tier: 2 },
  { id: 'ex-hyperext', name: '하이퍼 익스텐션', part: '등', type: 'weight', tier: 2 },
  { id: 'ex-machine-shoulder', name: '숄더 프레스 머신', part: '어깨', type: 'weight', tier: 1 },
  { id: 'ex-db-shoulder', name: '덤벨 숄더 프레스', part: '어깨', type: 'weight', tier: 1 },
  { id: 'ex-ohp', name: '오버헤드 프레스', part: '어깨', type: 'weight', tier: 1 },
  { id: 'ex-sidelat', name: '덤벨 레터럴 레이즈', part: '어깨', type: 'weight', tier: 1 },
  { id: 'ex-machine-sidelat', name: '레터럴 레이즈 머신', part: '어깨', type: 'weight', tier: 1 },
  { id: 'ex-reardelt', name: '리어 델토이드 플라이 머신', part: '어깨', type: 'weight', tier: 1 },
  { id: 'ex-facepull', name: '페이스 풀', part: '어깨', type: 'weight', tier: 1 },
  { id: 'ex-cable-sidelat', name: '케이블 레터럴 레이즈', part: '어깨', type: 'weight', tier: 2 },
  { id: 'ex-arnold-press', name: '아놀드 덤벨 프레스', part: '어깨', type: 'weight', tier: 2 },
  { id: 'ex-db-front-raise', name: '덤벨 프론트 레이즈', part: '어깨', type: 'weight', tier: 2 },
  { id: 'ex-db-shrug', name: '덤벨 슈러그', part: '어깨', type: 'weight', tier: 2 },
  { id: 'ex-tricep', name: '케이블 푸시 다운', part: '팔', type: 'weight', tier: 1 },
  { id: 'ex-cablecurl', name: '케이블 컬', part: '팔', type: 'weight', tier: 1 },
  { id: 'ex-bicep', name: '덤벨 컬', part: '팔', type: 'weight', tier: 1 },
  { id: 'ex-hammer-curl', name: '덤벨 해머 컬', part: '팔', type: 'weight', tier: 1 },
  { id: 'ex-ezbar-curl', name: '이지바 컬', part: '팔', type: 'weight', tier: 1 },
  { id: 'ex-barbell-curl', name: '바벨 컬', part: '팔', type: 'weight', tier: 1 },
  { id: 'ex-lying-tri', name: '스컬 크러셔', part: '팔', type: 'weight', tier: 1 },
  { id: 'ex-cable-rope-pd', name: '케이블 로프 푸시 다운', part: '팔', type: 'weight', tier: 2 },
  { id: 'ex-preacher-m', name: '프리처 컬 머신', part: '팔', type: 'weight', tier: 2 },
  { id: 'ex-incline-db-curl', name: '인클라인 덤벨 컬', part: '팔', type: 'weight', tier: 2 },
  { id: 'ex-squat', name: '바벨 백스쿼트', part: '하체', type: 'weight', tier: 1 },
  { id: 'ex-legpress', name: '레그 프레스', part: '하체', type: 'weight', tier: 1 },
  { id: 'ex-legext', name: '레그 익스텐션', part: '하체', type: 'weight', tier: 1 },
  { id: 'ex-legcurl', name: '시티드 레그 컬', part: '하체', type: 'weight', tier: 1 },
  { id: 'ex-deadlift', name: '바벨 데드리프트', part: '하체', type: 'weight', tier: 1 },
  { id: 'ex-rdl', name: '루마니안 데드리프트', part: '하체', type: 'weight', tier: 1 },
  { id: 'ex-hacksquat', name: '핵 스쿼트 머신', part: '하체', type: 'weight', tier: 1 },
  { id: 'ex-hipthrust', name: '힙 쓰러스트 머신', part: '하체', type: 'weight', tier: 1 },
  { id: 'ex-laying-legcurl', name: '레그 컬 (라잉)', part: '하체', type: 'weight', tier: 2 },
  { id: 'ex-smith-squat', name: '스미스머신 스쿼트', part: '하체', type: 'weight', tier: 2 },
  { id: 'ex-hip-abd-m', name: '힙 어브덕션 머신', part: '하체', type: 'weight', tier: 2 },
  { id: 'ex-hip-add-m', name: '힙 어덕션 머신', part: '하체', type: 'weight', tier: 2 },
  { id: 'ex-lunge', name: '덤벨 런지', part: '하체', type: 'weight', tier: 2 },
  { id: 'ex-crunch', name: '크런치', part: '복부', type: 'weight', tier: 1 },
  { id: 'ex-crunch-machine', name: '복근 크런치 머신', part: '복부', type: 'weight', tier: 1 },
  { id: 'ex-plank', name: '행잉 레그 레이즈', part: '복부', type: 'weight', tier: 1 },
  { id: 'ex-leg-raise', name: '레그 레이즈', part: '복부', type: 'weight', tier: 1 },
  { id: 'ex-plank-basic', name: '플랭크', part: '복부', type: 'weight', tier: 1 },
  { id: 'ex-cable-crunch', name: '케이블 크런치', part: '복부', type: 'weight', tier: 1 },
  { id: 'ex-ab-wheel', name: '복근 롤아웃', part: '복부', type: 'weight', tier: 1 },
  { id: 'ex-treadmill', name: '트레드밀', part: '유산소', type: 'cardio', tier: 1 },
  { id: 'ex-cycle', name: '사이클', part: '유산소', type: 'cardio', tier: 1 },
  { id: 'ex-stair', name: '계단 오르기 (천국의 계단)', part: '유산소', type: 'cardio', tier: 1 },
  { id: 'ex-rowing', name: '로잉 머신', part: '유산소', type: 'cardio', tier: 1 },
  { id: 'ex-elliptical', name: '일립티컬 머신', part: '유산소', type: 'cardio', tier: 1 },
  { id: 'ex-incline-walk', name: '걷기 (인클라인)', part: '유산소', type: 'cardio', tier: 1 },
  { id: 'ex-kb-swing', name: '케틀벨 스윙', part: '전신/기타', type: 'weight', tier: 1 },
  { id: 'ex-burpee', name: '버피', part: '전신/기타', type: 'weight', tier: 1 },
  { id: 'ex-thruster', name: '쓰러스터', part: '전신/기타', type: 'weight', tier: 1 },
  { id: 'ex-farmers-walk', name: '파머스 워크', part: '전신/기타', type: 'weight', tier: 1 },
  { id: 'ex-power-clean', name: '파워 클린', part: '전신/기타', type: 'weight', tier: 2 },
  { id: 'ex-clean-jerk', name: '클린 & 저크', part: '전신/기타', type: 'weight', tier: 2 },
  { id: 'ex-snatch', name: '스내치', part: '전신/기타', type: 'weight', tier: 2 },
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
  { name: '밀리토피아 골프연습장', region: '경기 성남', type: 'range' },
  { name: '쇼골프 김포공항점', region: '서울 강서', type: 'range' },
  { name: 'GDR 아카데미 강남점', region: '서울 강남', type: 'range' },
  { name: '카카오VX 판교점', region: '경기 성남', type: 'range' },
];

const HIKING_COURSE_DIRECTORY = [
  { name: '북한산', region: '서울 강북 · 고양', lat: 37.6584, lng: 126.9780, avgDist: 4.5, avgElev: 520 },
  { name: '북악산', region: '서울 종로', lat: 37.5934, lng: 126.9765, avgDist: 3.4, avgElev: 342 },
  { name: '인왕산', region: '서울 종로 · 서대문', lat: 37.5849, lng: 126.9578, avgDist: 3.8, avgElev: 338 },
  { name: '남산', region: '서울 중구 · 용산', lat: 37.5512, lng: 126.9882, avgDist: 5.5, avgElev: 262 },
  { name: '관악산', region: '서울 관악 · 과천', lat: 37.4453, lng: 126.9642, avgDist: 5.8, avgElev: 632 },
  { name: '청계산', region: '서울 서초 · 성남', lat: 37.4223, lng: 127.0428, avgDist: 5.4, avgElev: 618 },
  { name: '도봉산', region: '서울 도봉 · 의정부', lat: 37.6989, lng: 127.0156, avgDist: 6.5, avgElev: 740 },
  { name: '수락산', region: '서울 노원 · 의정부', lat: 37.6992, lng: 127.0814, avgDist: 6.1, avgElev: 638 },
  { name: '불암산', region: '서울 노원 · 남양주', lat: 37.6634, lng: 127.0952, avgDist: 4.5, avgElev: 508 },
  { name: '아차산', region: '서울 광진 · 구리', lat: 37.5675, lng: 127.1028, avgDist: 4.2, avgElev: 295 },
  { name: '용마산', region: '서울 중랑 · 광진', lat: 37.5742, lng: 127.0938, avgDist: 4.6, avgElev: 348 },
  { name: '어린이대공원', region: '서울 광진', lat: 37.5482, lng: 127.0809, avgDist: 3.2, avgElev: 45 },
  { name: '올림픽공원', region: '서울 송파', lat: 37.5209, lng: 127.1215, avgDist: 4.8, avgElev: 85 },
  { name: '서울숲', region: '서울 성동', lat: 37.5444, lng: 127.0374, avgDist: 3.6, avgElev: 35 },
  { name: '반포한강공원', region: '서울 서초', lat: 37.5105, lng: 126.9960, avgDist: 5.2, avgElev: 30 },
  { name: '광교산', region: '경기 수원 · 용인', lat: 37.3389, lng: 127.0222, avgDist: 6.8, avgElev: 582 },
  { name: '검단산', region: '경기 하남', lat: 37.5264, lng: 127.2456, avgDist: 5.6, avgElev: 657 },
  { name: '마니산', region: '인천 강화', lat: 37.6112, lng: 126.4342, avgDist: 4.8, avgElev: 472 },
  { name: '계양산', region: '인천 계양', lat: 37.5542, lng: 126.7155, avgDist: 4.1, avgElev: 395 },
  { name: '지리산', region: '전남 구례 · 경남 산청', lat: 35.3369, lng: 127.7306, avgDist: 9.5, avgElev: 1150 },
  { name: '설악산', region: '강원 속초 · 인제', lat: 38.1194, lng: 128.4656, avgDist: 8.2, avgElev: 850 },
  { name: '오대산', region: '강원 평창 · 홍천', lat: 37.7942, lng: 128.5435, avgDist: 7.5, avgElev: 920 },
  { name: '태백산', region: '강원 태백 · 경북 봉화', lat: 37.0964, lng: 128.9167, avgDist: 8.0, avgElev: 980 },
  { name: '계룡산', region: '충남 공주 · 대전', lat: 36.3422, lng: 127.2064, avgDist: 6.5, avgElev: 720 },
  { name: '속리산', region: '충북 보은 · 경북 상주', lat: 36.5431, lng: 127.8706, avgDist: 7.2, avgElev: 810 },
  { name: '덕유산', region: '전북 무주 · 경남 거창', lat: 35.8597, lng: 127.7464, avgDist: 7.4, avgElev: 940 },
  { name: '내장산', region: '전북 정읍 · 전남 장성', lat: 35.4783, lng: 126.8894, avgDist: 6.2, avgElev: 640 },
  { name: '무등산', region: '광주 · 전남 담양', lat: 35.1342, lng: 126.9886, avgDist: 7.6, avgElev: 820 },
  { name: '팔공산', region: '대구 · 경북 영천', lat: 36.0164, lng: 128.6956, avgDist: 6.8, avgElev: 780 },
  { name: '금정산', region: '부산 금정 · 경남 양산', lat: 35.2808, lng: 129.0511, avgDist: 6.5, avgElev: 720 },
  { name: '한라산', region: '제주 제주시 · 서귀포', lat: 33.3617, lng: 126.5292, avgDist: 9.4, avgElev: 1250 },
];

const DEFAULT_PAR_18 = [4, 4, 3, 5, 4, 4, 3, 4, 5, 4, 4, 3, 5, 4, 4, 3, 4, 5];
const FITLOG_SESSION_STORAGE_KEY = 'fitlog_active_session_v4';
const FITLOG_LAST_RANGE_KEY = 'fitlog_last_golf_range_v1';
const FITLOG_AVATAR_PREF_KEY = 'fitlog_profile_avatar_v1';
const FITLOG_ENABLED_SPORTS_KEY = 'fitlog_enabled_sports_v2';

// 프로필 배지 색상 12종 (6개 × 2줄)
const AVATAR_COLOR_OPTIONS = [
  { id: 'blue', label: '블루', bgClass: 'bg-blue-600' },
  { id: 'emerald', label: '에메랄드', bgClass: 'bg-emerald-600' },
  { id: 'orange', label: '오렌지', bgClass: 'bg-orange-500' },
  { id: 'rose', label: '로즈', bgClass: 'bg-rose-600' },
  { id: 'indigo', label: '인디고', bgClass: 'bg-indigo-600' },
  { id: 'cyan', label: '시안', bgClass: 'bg-cyan-600' },
  { id: 'purple', label: '퍼플', bgClass: 'bg-purple-600' },
  { id: 'amber', label: '앰버', bgClass: 'bg-amber-500' },
  { id: 'teal', label: '틸', bgClass: 'bg-teal-600' },
  { id: 'pink', label: '핑크', bgClass: 'bg-pink-600' },
  { id: 'slate', label: '슬레이트', bgClass: 'bg-slate-600' },
  { id: 'charcoal', label: '차콜', bgClass: 'bg-zinc-800' },
];

// 운동 이모지 18종 (6개 × 3줄)
const AVATAR_EMOJI_OPTIONS = [
  '💪', '🏋️', '🏌️', '⛳', '🥾', '⛰️',
  '🏃', '👟', '🚴', '🚵', '🏊', '🌊',
  '🔥', '⚡', '🏆', '🥇', '⭐', '🎯',
];

const TIME_SLOTS = [
  { id: 'dawn', label: '새벽', hour: 5 },
  { id: 'morning', label: '오전', hour: 9 },
  { id: 'afternoon', label: '오후', hour: 14 },
  { id: 'evening', label: '저녁', hour: 19 },
];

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
  const total = (((h * 60 + m + (Number(addMins) || 0)) % (24 * 60)) + 24 * 60) % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function diffMinutesBetweenHHMM(startHHMM, endHHMM) {
  if (!startHHMM || !endHHMM || !startHHMM.includes(':') || !endHHMM.includes(':')) return null;
  const [sh, sm] = startHHMM.split(':').map(Number);
  const [eh, em] = endHHMM.split(':').map(Number);
  if ([sh, sm, eh, em].some((n) => Number.isNaN(n))) return null;
  let diff = eh * 60 + em - (sh * 60 + sm);
  if (diff <= 0) diff += 24 * 60;
  return Math.max(1, diff);
}

function formatHHMMKorean(hhmm) {
  if (!hhmm || !hhmm.includes(':')) return '-- : --';
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return '-- : --';
  const period = h < 12 ? '오전' : '오후';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${period} ${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function getActiveTimePickerAccent(timePickerTarget, logSport) {
  if (!timePickerTarget) return SPORT_META[logSport]?.hexColor || '#2563EB';
  if (timePickerTarget.scope === 'fitnessEdit') return SPORT_META.fitness.hexColor;
  if (timePickerTarget.scope === 'swim') return SPORT_META.swimming.hexColor;
  return SPORT_META[logSport]?.hexColor || SPORT_META.hiking.hexColor;
}

function VerticalWheelColumn({ items, selectedValue, onSelect, accentHex, formatItem, darkMode = false }) {
  const containerRef = useRef(null);
  const itemRefs = useRef([]);
  const isUserScrollingRef = useRef(false);
  const scrollTimeoutRef = useRef(null);

  const selectedIndex = useMemo(() => {
    const idx = items.findIndex((it) => it === selectedValue);
    return idx >= 0 ? idx : 0;
  }, [items, selectedValue]);

  useEffect(() => {
    const el = itemRefs.current[selectedIndex];
    if (el && !isUserScrollingRef.current) {
      el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }, [selectedIndex]);

  const handleScroll = () => {
    const box = containerRef.current;
    if (!box) return;
    isUserScrollingRef.current = true;
    if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);

    scrollTimeoutRef.current = setTimeout(() => {
      const boxRect = box.getBoundingClientRect();
      const centerY = boxRect.top + boxRect.height / 2;
      let bestIdx = selectedIndex;
      let bestDist = Infinity;

      itemRefs.current.forEach((node, idx) => {
        if (!node) return;
        const r = node.getBoundingClientRect();
        const itemCenter = r.top + r.height / 2;
        const dist = Math.abs(centerY - itemCenter);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = idx;
        }
      });

      const chosen = items[bestIdx];
      if (chosen !== undefined && chosen !== selectedValue) {
        onSelect(chosen);
      }
      const targetNode = itemRefs.current[bestIdx];
      if (targetNode) {
        targetNode.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
      setTimeout(() => {
        isUserScrollingRef.current = false;
      }, 120);
    }, 90);
  };

  return (
    <div className="relative h-36 overflow-hidden rounded-xl">
      <div
        style={{ borderColor: `${accentHex}55`, backgroundColor: `${accentHex}14` }}
        className="pointer-events-none absolute inset-x-1 top-1/2 -translate-y-1/2 h-9 rounded-xl border z-10"
      />
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="h-full overflow-y-auto snap-y snap-mandatory py-12 no-scrollbar"
      >
        {items.map((item, idx) => {
          const isActive = item === selectedValue;
          return (
            <button
              key={`${String(item)}-${idx}`}
              ref={(el) => {
                itemRefs.current[idx] = el;
              }}
              type="button"
              onClick={() => {
                isUserScrollingRef.current = false;
                onSelect(item);
                itemRefs.current[idx]?.scrollIntoView({ block: 'center', behavior: 'smooth' });
              }}
              style={isActive ? { color: accentHex } : undefined}
              className={`w-full h-9 snap-center flex items-center justify-center text-sm tabular-nums transition ${
                isActive
                  ? 'font-extrabold scale-105'
                  : darkMode
                  ? 'font-semibold text-slate-500 hover:text-slate-300'
                  : 'font-semibold text-slate-400 hover:text-slate-700'
              }`}
            >
              {formatItem ? formatItem(item) : item}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function getWeightedCompanionRecommendations(sportId, allWorkouts, selectedCompanions = []) {
  const isOutdoorGps = ['hiking', 'running', 'cycling'].includes(sportId);
  const matching = [...allWorkouts]
    .filter((w) => {
      if (isOutdoorGps) return ['hiking', 'running', 'cycling'].includes(w.sport);
      return w.sport === sportId;
    })
    .filter((w) => Array.isArray(w.companions) && w.companions.length > 0)
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || String(b.id).localeCompare(String(a.id)));

  if (matching.length === 0) return [];

  const latestCompanions = new Set(
    (matching[0].companions || []).map((c) => (c || '').trim()).filter(Boolean)
  );
  const scoreMap = new Map();

  matching.forEach((w) => {
    (w.companions || []).forEach((rawName) => {
      const name = (rawName || '').trim();
      if (!name) return;
      const prev = scoreMap.get(name) || { name, count: 0, score: 0, isRecent: false };
      prev.count += 1;
      prev.score += 2;
      if (latestCompanions.has(name) && !prev.isRecent) {
        prev.score += 5;
        prev.isRecent = true;
      }
      scoreMap.set(name, prev);
    });
  });

  const selectedSet = new Set((selectedCompanions || []).map((c) => (c || '').trim()));
  return Array.from(scoreMap.values())
    .filter((item) => !selectedSet.has(item.name))
    .sort((a, b) => b.score - a.score || b.count - a.count)
    .slice(0, 6);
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

function formatPacePerKm(durationMins, distanceKm, distUnit = 'km') {
  const dist = distUnit === 'mi' ? (Number(distanceKm) || 0) * 0.621371 : Number(distanceKm) || 0;
  const mins = Number(durationMins) || 0;
  if (dist <= 0.01 || mins <= 0) return `0'00"/${distUnit}`;
  const paceMin = mins / dist;
  const pM = Math.floor(paceMin);
  const pS = Math.round((paceMin - pM) * 60);
  return `${pM}'${String(pS).padStart(2, '0')}"/${distUnit}`;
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

function summarizeHoleScores(holeScores, holePars = DEFAULT_PAR_18) {
  if (!Array.isArray(holeScores) || holeScores.length !== 18) return null;
  const valid = holeScores.map((v) => Number(v) || 0);
  if (valid.every((v) => v === 0)) return null;

  const pars = Array.isArray(holePars) && holePars.length === 18
    ? holePars.map((p, idx) => ([3, 4, 5].includes(Number(p)) ? Number(p) : DEFAULT_PAR_18[idx]))
    : DEFAULT_PAR_18;

  let outSum = 0;
  let inSum = 0;
  let outParSum = 0;
  let inParSum = 0;
  let playedParSum = 0;
  let birdieOrBetter = 0;
  let parCount = 0;
  let bogeyCount = 0;
  let doubleOrWorse = 0;

  valid.forEach((strokes, idx) => {
    const holePar = pars[idx];
    if (idx < 9) outParSum += holePar;
    else inParSum += holePar;

    if (strokes <= 0) return;
    playedParSum += holePar;
    if (idx < 9) outSum += strokes;
    else inSum += strokes;

    const diff = strokes - holePar;
    if (diff <= -1) birdieOrBetter += 1;
    else if (diff === 0) parCount += 1;
    else if (diff === 1) bogeyCount += 1;
    else doubleOrWorse += 1;
  });

  const total = outSum + inSum;
  const relToPar = playedParSum > 0 ? total - playedParSum : 0;

  return {
    outSum,
    inSum,
    outParSum,
    inParSum,
    totalParSum: outParSum + inParSum,
    playedParSum,
    relToPar,
    total,
    birdieOrBetter,
    parCount,
    bogeyCount,
    doubleOrWorse,
  };
}

function formatScoreRelativeToPar(scoreVal, parTotal = 72) {
  const num = Number(scoreVal);
  if (!num || Number.isNaN(num)) return '';
  const basePar = Number(parTotal) || 72;
  const diff = num - basePar;
  if (diff === 0) return 'E (이븐파)';
  return diff > 0 ? `+${diff}` : `${diff}`;
}

function resolveGeminiApiKey() {
  if (typeof window !== 'undefined' && typeof window.__GEMINI_API_KEY__ === 'string' && !window.__GEMINI_API_KEY__.startsWith('%')) {
    return window.__GEMINI_API_KEY__.trim();
  }
  return '';
}

async function analyzeSmartScoreImageWithGemini(base64Data, mimeType, externalSignal = null) {
  const prompt = `당신은 골프 스코어카드(스마트스코어 앱 캡처, 프렌즈스크린·골프존·카카오VX 스크린 스코어카드 또는 종이 스코어카드) 분석 전문가입니다.
첨부된 이미지에서 다음 항목을 정확히 추출해 주세요:
1. venue: 골프장 또는 스크린 매장 이름 (예: 레이크사이드 CC, 골프존파크 역삼점, 프렌즈스크린)
2. outCourse: 전반 9홀 코스 이름 (예: 레이크, 동코스, 남코스 등, 없으면 빈 문자열)
3. inCourse: 후반 9홀 코스 이름 (예: 힐, 서코스, 북코스 등, 없으면 빈 문자열)
4. date: 라운드 날짜 (YYYY-MM-DD 형식, 연도가 없으면 올해 기준으로 추정, 알 수 없으면 빈 문자열)
5. holePars: 1번 홀부터 18번 홀까지의 각 홀별 기준 PAR 숫자 배열 (예: [4,4,3,5,...], 안 보이면 기본 72파 기준 배열)
6. players: 스코어카드에 기록된 모든 플레이어(1~4명) 목록 배열. 각 객체는 다음을 포함:
  - name: 플레이어 이름/닉네임 (없으면 "플레이어1" 등)
  - totalScore: 해당 플레이어의 최종 합계 타수 (숫자)
  - holeScores: 1번 홀부터 18번 홀까지 해당 플레이어의 실제 타수(strokes) 18개 숫자 배열 (파 대비 상대타수 +1/-1/0/버디/보기로 적혀있으면 PAR와 합산하여 실제 타수로 환산, 안 보이는 홀은 0)
7. holeScores: 대표 1번째 플레이어의 18홀 실제 타수 배열
8. totalScore: 대표 1번째 플레이어의 최종 합계 타수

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
          holePars: {
            type: 'ARRAY',
            items: { type: 'NUMBER' },
          },
          holeScores: {
            type: 'ARRAY',
            items: { type: 'NUMBER' },
          },
          players: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                name: { type: 'STRING' },
                totalScore: { type: 'NUMBER' },
                holeScores: {
                  type: 'ARRAY',
                  items: { type: 'NUMBER' },
                },
              },
              propertyOrdering: ['name', 'totalScore', 'holeScores'],
            },
          },
        },
        propertyOrdering: ['venue', 'outCourse', 'inCourse', 'date', 'totalScore', 'holePars', 'holeScores', 'players'],
      },
    },
  };

  const apiKey = resolveGeminiApiKey();
  const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;

  for (let attempt = 0; attempt < 2; attempt++) {
    if (externalSignal?.aborted) return { __aborted: true };
    const attemptController = new AbortController();
    const timeoutId = setTimeout(() => attemptController.abort(), 15000);
    const onExternalAbort = () => attemptController.abort();
    if (externalSignal) externalSignal.addEventListener('abort', onExternalAbort, { once: true });

    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: attemptController.signal,
      });
      clearTimeout(timeoutId);
      if (externalSignal) externalSignal.removeEventListener('abort', onExternalAbort);

      if (!response.ok) {
        if (attempt === 0 && !externalSignal?.aborted) {
          await new Promise((r) => setTimeout(r, 800));
          continue;
        }
        return null;
      }
      const result = await response.json();
      const rawText = result?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (rawText) {
        const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
        return JSON.parse(cleaned);
      }
    } catch {
      clearTimeout(timeoutId);
      if (externalSignal) externalSignal.removeEventListener('abort', onExternalAbort);
      if (externalSignal?.aborted) return { __aborted: true };
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 800));
      }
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

async function fetchRealWeatherForLocation(locationName, targetDateStr = null, timeSlot = null) {
  const slotMeta = TIME_SLOTS.find((s) => s.id === timeSlot);
  const fallback = { condition: '맑음', temp: 12, wind: 2.1, icon: 'sun', timeLabel: slotMeta?.label || '' };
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

    const mapWeatherCode = (code) => {
      const c = Number(code ?? 0);
      if (c >= 1 && c <= 3) return { condition: '구름많음', icon: 'cloud' };
      if (c >= 45 && c <= 48) return { condition: '안개', icon: 'cloud' };
      if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82)) return { condition: '비', icon: 'rain' };
      if (c >= 71 && c <= 77) return { condition: '눈', icon: 'cloud' };
      return { condition: '맑음', icon: 'sun' };
    };

    if (targetDateStr && slotMeta) {
      const hourlyUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=temperature_2m,weather_code,wind_speed_10m&wind_speed_unit=ms&timezone=Asia%2FSeoul&start_date=${targetDateStr}&end_date=${targetDateStr}`;
      const hRes = await fetch(hourlyUrl);
      if (hRes.ok) {
        const hData = await hRes.json();
        const times = hData?.hourly?.time || [];
        const targetPrefix = `${targetDateStr}T${String(slotMeta.hour).padStart(2, '0')}:`;
        const idx = times.findIndex((t) => t.startsWith(targetPrefix));
        if (idx >= 0) {
          const { condition, icon } = mapWeatherCode(hData.hourly.weather_code?.[idx]);
          return {
            condition,
            temp: Math.round(Number(hData.hourly.temperature_2m?.[idx] ?? 12)),
            wind: Number(Number(hData.hourly.wind_speed_10m?.[idx] ?? 2.0).toFixed(1)),
            icon,
            timeLabel: slotMeta.label,
          };
        }
      }
    }

    const weatherRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,wind_speed_10m&wind_speed_unit=ms&timezone=Asia%2FSeoul`);
    if (!weatherRes.ok) return fallback;
    const wData = await weatherRes.json();
    const cur = wData.current;
    if (!cur) return fallback;

    const { condition, icon } = mapWeatherCode(cur.weather_code);
    return {
      condition,
      temp: Math.round(Number(cur.temperature_2m ?? 12)),
      wind: Number(Number(cur.wind_speed_10m ?? 2.0).toFixed(1)),
      icon,
      timeLabel: slotMeta?.label || '',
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

// 스마트 워치 건강 배지 렌더링 컴포넌트 (사이클은 걸음 수 제외, 전 종목 소모 칼로리 포함)
function WatchMetricsStrip({ watchMetrics, sport, darkMode = false, onDarkCard = false }) {
  if (!watchMetrics) return null;
  const { avgHr, maxHr, steps, calories } = watchMetrics;
  const includeSteps = sport !== 'cycling';
  const showSteps = includeSteps && typeof steps === 'number' && steps > 0;
  const showCalories = typeof calories === 'number' && calories > 0;
  const showAvgHr = typeof avgHr === 'number' && avgHr > 0;
  const showMaxHr = typeof maxHr === 'number' && maxHr > 0;

  if (!showAvgHr && !showMaxHr && !showSteps && !showCalories) return null;

  const containerCls = onDarkCard
    ? 'bg-white/10 border-white/15 text-slate-100'
    : darkMode
    ? 'bg-slate-800/90 border-slate-700/80 text-slate-200'
    : 'bg-slate-50 border-slate-200/80 text-slate-700';

  return (
    <div className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 flex-wrap text-[11px] font-extrabold ${containerCls}`}>
      <span className="inline-flex items-center gap-1 text-slate-400 text-[10px]">
        <Watch className="w-3.5 h-3.5 text-sky-400" />
        스마트 워치
      </span>
      <div className="flex items-center gap-3 flex-wrap">
        {showAvgHr && (
          <span className="inline-flex items-center gap-1 text-rose-400">
            <Heart className="w-3 h-3 fill-current" /> 평균 {avgHr}bpm
          </span>
        )}
        {showMaxHr && <span className="text-rose-300">최고 {maxHr}bpm</span>}
        {showSteps && (
          <span className="inline-flex items-center gap-1 text-orange-400">
            <Footprints className="w-3 h-3" /> {steps.toLocaleString()}보
          </span>
        )}
        {showCalories && (
          <span className="inline-flex items-center gap-1 text-amber-400">
            <Flame className="w-3 h-3" /> {calories.toLocaleString()}kcal
          </span>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 4. 스코어카드 · 지도 · 고도 · 통계 · 공유 컴포넌트
// ============================================================================
function FriendsStyleScorecard({
  holeScores,
  holePars = DEFAULT_PAR_18,
  outCourse = '',
  inCourse = '',
  darkMode = false,
  editable = false,
  onChangeHole,
  onChangePar,
}) {
  const pars = Array.isArray(holePars) && holePars.length === 18
    ? holePars.map((p, idx) => ([3, 4, 5].includes(Number(p)) ? Number(p) : DEFAULT_PAR_18[idx]))
    : DEFAULT_PAR_18;
  const scores = Array.isArray(holeScores) && holeScores.length === 18 ? holeScores : Array(18).fill('');
  const summary = summarizeHoleScores(scores, pars);

  const renderHalfTable = (startIdx, title) => {
    const indices = Array.from({ length: 9 }, (_, i) => startIdx + i);
    const parSubtotal = indices.reduce((acc, idx) => acc + pars[idx], 0);
    const scoreSubtotal = indices.reduce((acc, idx) => acc + (Number(scores[idx]) || 0), 0);

    return (
      <div className={`rounded-2xl border overflow-hidden ${darkMode ? 'border-slate-700 bg-slate-900/90' : 'border-emerald-200/90 bg-white'}`}>
        <div className={`px-3 py-1.5 flex items-center justify-between text-[11px] font-extrabold ${darkMode ? 'bg-emerald-950/70 text-emerald-300 border-b border-slate-700' : 'bg-emerald-600 text-white'}`}>
          <span>{title}</span>
          <span>
            PAR {parSubtotal} {scoreSubtotal > 0 ? `· 합계 ${scoreSubtotal}타 (${formatScoreRelativeToPar(scoreSubtotal, parSubtotal)})` : ''}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-center border-collapse table-fixed">
            <thead>
              <tr className={`text-[10px] font-extrabold border-b ${darkMode ? 'bg-slate-800/90 text-slate-300 border-slate-700' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                <th className="w-11 py-1.5 text-left pl-2">HOLE</th>
                {indices.map((idx) => (
                  <th key={idx} className="py-1.5">{idx + 1}</th>
                ))}
                <th className="w-11 py-1.5 bg-emerald-500/10 text-emerald-500">계</th>
              </tr>
            </thead>
            <tbody>
              <tr className={`text-[10px] font-bold border-b ${darkMode ? 'border-slate-800 text-slate-400' : 'border-slate-100 text-slate-500'}`}>
                <td className="py-1.5 text-left pl-2 font-extrabold">PAR</td>
                {indices.map((idx) => (
                  <td key={idx} className="py-1">
                    {editable && onChangePar ? (
                      <button
                        type="button"
                        onClick={() => onChangePar(idx, pars[idx] === 3 ? 4 : pars[idx] === 4 ? 5 : 3)}
                        className={`w-6 h-5 rounded text-[10px] font-extrabold transition ${
                          pars[idx] === 3
                            ? 'bg-sky-500/15 text-sky-400'
                            : pars[idx] === 5
                            ? 'bg-amber-500/15 text-amber-400'
                            : darkMode
                            ? 'bg-slate-800 text-slate-300'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {pars[idx]}
                      </button>
                    ) : (
                      <span
                        className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-extrabold ${
                          pars[idx] === 3
                            ? 'text-sky-500'
                            : pars[idx] === 5
                            ? 'text-amber-500'
                            : ''
                        }`}
                      >
                        {pars[idx]}
                      </span>
                    )}
                  </td>
                ))}
                <td className="py-1.5 font-extrabold bg-emerald-500/10 text-emerald-500">{parSubtotal}</td>
              </tr>

              <tr className="text-xs font-extrabold">
                <td className="py-1.5 text-left pl-2 text-[10px] text-emerald-500">SCORE</td>
                {indices.map((idx) => {
                  const sc = Number(scores[idx]) || 0;
                  const diff = sc > 0 ? sc - pars[idx] : 0;
                  const badgeStyle =
                    sc <= 0
                      ? ''
                      : diff <= -2
                      ? 'bg-amber-400 text-slate-950 rounded-full'
                      : diff === -1
                      ? 'bg-sky-500 text-white rounded-full'
                      : diff === 0
                      ? 'text-emerald-500'
                      : diff === 1
                      ? 'text-orange-500'
                      : 'bg-rose-500/20 text-rose-400 rounded-md';

                  return (
                    <td key={idx} className="py-1 px-0.5">
                      {editable && onChangeHole ? (
                        <input
                          type="number"
                          min="1"
                          max="15"
                          value={scores[idx]}
                          onChange={(e) => onChangeHole(idx, e.target.value)}
                          placeholder="-"
                          className={`w-full text-center py-1 rounded-md border text-xs font-extrabold focus:outline-none focus:border-emerald-500 ${
                            darkMode
                              ? 'bg-slate-800 border-slate-700 text-slate-100'
                              : 'bg-slate-50 border-slate-200 text-slate-900'
                          }`}
                        />
                      ) : (
                        <span className={`inline-flex items-center justify-center w-6 h-6 text-xs font-extrabold ${badgeStyle}`}>
                          {sc > 0 ? sc : '-'}
                        </span>
                      )}
                    </td>
                  );
                })}
                <td className="py-1.5 font-extrabold bg-emerald-500/10 text-emerald-500">
                  {scoreSubtotal > 0 ? scoreSubtotal : '-'}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-2.5">
      {renderHalfTable(0, outCourse.trim() ? `전반 OUT · ${outCourse.trim()}` : '전반 OUT (1~9H)')}
      {renderHalfTable(9, inCourse.trim() ? `후반 IN · ${inCourse.trim()}` : '후반 IN (10~18H)')}
      {summary && (
        <div className={`flex items-center justify-between px-3 py-2 rounded-xl border text-[11px] font-extrabold ${darkMode ? 'bg-slate-800/90 border-slate-700 text-slate-200' : 'bg-emerald-50/70 border-emerald-200 text-emerald-950'}`}>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sky-500">버디+ {summary.birdieOrBetter}</span>
            <span className="text-emerald-500">파 {summary.parCount}</span>
            <span className="text-orange-500">보기 {summary.bogeyCount}</span>
            <span className="text-rose-500">더블+ {summary.doubleOrWorse}</span>
          </div>
          <span className="text-emerald-500">
            총 {summary.total}타 ({formatScoreRelativeToPar(summary.total, summary.playedParSum)})
          </span>
        </div>
      )}
    </div>
  );
}

function InteractiveMapViewport({
  points,
  hasRealTrack = false,
  userCurrentPos = null,
  mapMode,
  setMapMode,
  zoom,
  setZoom,
  onManualZoom,
  userOverrodeZoom = false,
  panOffset,
  setPanOffset,
  onResetView,
  onOpenFullscreen,
  onCloseFullscreen,
  isFullscreen = false,
  height = 165,
  compact = false,
  darkMode = false,
  forceLightMap = false,
  squareAspect = false,
  highlightIndex = null,
  accentColor = '#F97316',
}) {
  const lats = points.map((p) => p.lat);
  const lngs = points.map((p) => p.lng);
  const centerLat = (Math.min(...lats) + Math.max(...lats)) / 2;
  const centerLng = (Math.min(...lngs) + Math.max(...lngs)) / 2;
  const isKoreaRegion = isCoordinateInKorea(centerLat, centerLng);

  const [kakaoFallbackToday, setKakaoFallbackToday] = useState(() => isKakaoFallbackActiveToday());
  const [kakaoSdkReady, setKakaoSdkReady] = useState(
    () => typeof window !== 'undefined' && Boolean(window.kakao?.maps?.Map) && !isKakaoFallbackActiveToday()
  );

  const useKakaoEngine = isKoreaRegion && !kakaoFallbackToday && kakaoSdkReady;

  const kakaoContainerRef = useRef(null);
  const kakaoMapRef = useRef(null);
  const kakaoOverlaysRef = useRef([]);
  const kakaoHighlightOverlayRef = useRef(null);
  const kakaoOpenFullscreenRef = useRef(onOpenFullscreen);
  const kakaoManualZoomRef = useRef(onManualZoom);
  const kakaoSetZoomRef = useRef(setZoom);
  const kakaoSuppressZoomEventRef = useRef(false);

  useEffect(() => {
    kakaoOpenFullscreenRef.current = onOpenFullscreen;
    kakaoManualZoomRef.current = onManualZoom;
    kakaoSetZoomRef.current = setZoom;
  }, [onOpenFullscreen, onManualZoom, setZoom]);

  useEffect(() => {
    const checkDateReset = () => {
      const stillFallback = isKakaoFallbackActiveToday();
      setKakaoFallbackToday(stillFallback);
      if (!stillFallback && isKoreaRegion && !kakaoSdkReady) {
        ensureKakaoMapSdkLoaded().then((ok) => {
          if (ok) setKakaoSdkReady(true);
        });
      }
    };
    checkDateReset();
    const timer = setInterval(checkDateReset, 60000);
    window.addEventListener('focus', checkDateReset);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', checkDateReset);
    };
  }, [isKoreaRegion, kakaoSdkReady]);

  useEffect(() => {
    let mounted = true;
    if (isKoreaRegion && !kakaoFallbackToday && !kakaoSdkReady) {
      ensureKakaoMapSdkLoaded().then((ok) => {
        if (!mounted) return;
        if (ok) {
          setKakaoSdkReady(true);
        } else {
          markKakaoFallbackForToday();
          setKakaoFallbackToday(true);
        }
      });
    }
    return () => {
      mounted = false;
    };
  }, [isKoreaRegion, kakaoFallbackToday, kakaoSdkReady]);

  useEffect(() => {
    if (!useKakaoEngine || !kakaoContainerRef.current || !window.kakao?.maps?.Map) return;
    const kakao = window.kakao;

    let map = null;
    try {
      const initialLevel = Math.max(1, Math.min(13, 19 - zoom));
      map = new kakao.maps.Map(kakaoContainerRef.current, {
        center: new kakao.maps.LatLng(centerLat, centerLng),
        level: initialLevel,
        draggable: !compact,
        scrollwheel: !compact,
        disableDoubleClickZoom: compact,
      });
      kakaoMapRef.current = map;
    } catch {
      markKakaoFallbackForToday();
      setKakaoFallbackToday(true);
      return;
    }

    const handleZoomChanged = () => {
      if (kakaoSuppressZoomEventRef.current) return;
      const lvl = map.getLevel();
      const mappedZoom = Math.max(10, Math.min(18, 19 - lvl));
      kakaoManualZoomRef.current?.();
      kakaoSetZoomRef.current?.(mappedZoom);
    };
    kakao.maps.event.addListener(map, 'zoom_changed', handleZoomChanged);

    let clickHandler = null;
    if (!compact && !isFullscreen) {
      clickHandler = () => {
        kakaoOpenFullscreenRef.current?.();
      };
      kakao.maps.event.addListener(map, 'click', clickHandler);
    }

    const tileWatchTimer = setTimeout(() => {
      try {
        const container = kakaoContainerRef.current;
        if (!container) return;
        const imgs = Array.from(container.querySelectorAll('img'));
        const kakaoTileImgs = imgs.filter((img) => /daumcdn\.net|kakao\.com/.test(img.src || ''));
        if (kakaoTileImgs.length > 0) {
          const allBroken = kakaoTileImgs.every((img) => img.complete && img.naturalWidth === 0);
          if (allBroken) {
            markKakaoFallbackForToday();
            setKakaoFallbackToday(true);
          }
        }
      } catch {}
    }, 3200);

    const relayoutTimer = setTimeout(() => {
      try {
        map.relayout();
        if (hasRealTrack && points.length > 1) {
          const bounds = new kakao.maps.LatLngBounds();
          points.forEach((p) => bounds.extend(new kakao.maps.LatLng(p.lat, p.lng)));
          kakaoSuppressZoomEventRef.current = true;
          map.setBounds(bounds, 40, 40, 40, 40);
          const fittedLvl = map.getLevel();
          kakaoSetZoomRef.current?.(Math.max(10, Math.min(18, 19 - fittedLvl)));
          setTimeout(() => {
            kakaoSuppressZoomEventRef.current = false;
          }, 80);
        } else {
          map.setCenter(new kakao.maps.LatLng(centerLat, centerLng));
        }
      } catch {}
    }, 80);

    return () => {
      clearTimeout(tileWatchTimer);
      clearTimeout(relayoutTimer);
      try {
        kakao.maps.event.removeListener(map, 'zoom_changed', handleZoomChanged);
        if (clickHandler) kakao.maps.event.removeListener(map, 'click', clickHandler);
      } catch {}
      kakaoOverlaysRef.current.forEach((ov) => {
        try { ov.setMap(null); } catch {}
      });
      kakaoOverlaysRef.current = [];
      if (kakaoHighlightOverlayRef.current) {
        try { kakaoHighlightOverlayRef.current.setMap(null); } catch {}
        kakaoHighlightOverlayRef.current = null;
      }
      kakaoMapRef.current = null;
    };
  }, [useKakaoEngine, compact, isFullscreen]);

  useEffect(() => {
    const map = kakaoMapRef.current;
    if (!useKakaoEngine || !map || !window.kakao?.maps) return;
    const kakao = window.kakao;
    map.setMapTypeId(
      mapMode === 'satellite' ? kakao.maps.MapTypeId.HYBRID : kakao.maps.MapTypeId.ROADMAP
    );
  }, [useKakaoEngine, mapMode]);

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

  useEffect(() => {
    const map = kakaoMapRef.current;
    if (!useKakaoEngine || !map || !window.kakao?.maps) return;
    const kakao = window.kakao;

    kakaoOverlaysRef.current.forEach((ov) => {
      try { ov.setMap(null); } catch {}
    });
    kakaoOverlaysRef.current = [];
    const created = [];

    if (hasRealTrack && points.length > 1) {
      const fullPath = points.map((p) => new kakao.maps.LatLng(p.lat, p.lng));

      const outlinePoly = new kakao.maps.Polyline({
        path: fullPath,
        strokeWeight: isFullscreen ? 8.5 : 7.5,
        strokeColor: mapMode === 'satellite' ? '#0F172A' : '#FFFFFF',
        strokeOpacity: 0.92,
        strokeStyle: 'solid',
      });
      outlinePoly.setMap(map);
      created.push(outlinePoly);

      let cumDist = 0;
      let nextKmTarget = 1;
      for (let i = 1; i < points.length; i++) {
        const p0 = points[i - 1];
        const p1 = points[i];
        const segDistKm = haversineKm(p0, p1);
        const gapMs = typeof p0.ts === 'number' && typeof p1.ts === 'number' ? p1.ts - p0.ts : 0;
        const isGapSegment = gapMs > 120000 && segDistKm > 0.03;
        const dEle = typeof p0.ele === 'number' && typeof p1.ele === 'number' ? p1.ele - p0.ele : 0;
        const slopePct = segDistKm > 0.004 ? (dEle / (segDistKm * 1000)) * 100 : 0;

        let strokeColor = isGapSegment ? '#64748B' : '#10B981';
        if (!isGapSegment) {
          if (slopePct >= 8) strokeColor = '#EF4444';
          else if (slopePct >= 2.5) strokeColor = '#F97316';
          else if (slopePct <= -3) strokeColor = '#3B82F6';
        }

        const segPoly = new kakao.maps.Polyline({
          path: [new kakao.maps.LatLng(p0.lat, p0.lng), new kakao.maps.LatLng(p1.lat, p1.lng)],
          strokeWeight: isFullscreen ? (isGapSegment ? 3.8 : 5.2) : (isGapSegment ? 3.2 : 4.5),
          strokeColor,
          strokeOpacity: isGapSegment ? 0.78 : 1,
          strokeStyle: isGapSegment ? 'shortdash' : 'solid',
        });
        segPoly.setMap(map);
        created.push(segPoly);

        const prevCum = cumDist;
        cumDist += segDistKm;
        if (!compact) {
          while (cumDist >= nextKmTarget && nextKmTarget <= 40) {
            const ratio = segDistKm > 0 ? (nextKmTarget - prevCum) / segDistKm : 0;
            const mkLat = p0.lat + (p1.lat - p0.lat) * ratio;
            const mkLng = p0.lng + (p1.lng - p0.lng) * ratio;
            const kmOv = new kakao.maps.CustomOverlay({
              position: new kakao.maps.LatLng(mkLat, mkLng),
              content: `<div style="padding:1px 6px;border-radius:9999px;background:#0F172A;color:#FFFFFF;border:1.5px solid #FFFFFF;font-size:9px;font-weight:800;line-height:1.3;box-shadow:0 1px 3px rgba(0,0,0,0.35);">${nextKmTarget}k</div>`,
              yAnchor: 0.5,
            });
            kmOv.setMap(map);
            created.push(kmOv);
            nextKmTarget += 1;
          }
        }
      }

      if (!compact && points.some((p) => typeof p.ele === 'number' && p.ele > 0)) {
        const peakPt = points.reduce(
          (best, cur) => ((Number(cur.ele) || -999) > (Number(best.ele) || -999) ? cur : best),
          points[0]
        );
        if (peakPt && Number(peakPt.ele) > 0) {
          const peakOv = new kakao.maps.CustomOverlay({
            position: new kakao.maps.LatLng(peakPt.lat, peakPt.lng),
            content: `<div style="width:18px;height:18px;border-radius:9999px;background:${accentColor};color:#FFFFFF;border:1.8px solid #FFFFFF;font-size:9px;font-weight:900;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 4px rgba(0,0,0,0.35);">▲</div>`,
            yAnchor: 0.5,
          });
          peakOv.setMap(map);
          created.push(peakOv);
        }
      }

      const sPt = points[0];
      const ePt = points[points.length - 1];
      const startOv = new kakao.maps.CustomOverlay({
        position: new kakao.maps.LatLng(sPt.lat, sPt.lng),
        content: `<div style="width:13px;height:13px;border-radius:9999px;background:#10B981;border:2.2px solid #FFFFFF;box-shadow:0 1px 3px rgba(0,0,0,0.4);"></div>`,
        yAnchor: 0.5,
      });
      startOv.setMap(map);
      created.push(startOv);

      const endOv = new kakao.maps.CustomOverlay({
        position: new kakao.maps.LatLng(ePt.lat, ePt.lng),
        content: `<div style="width:15px;height:15px;border-radius:9999px;background:#EF4444;border:2.4px solid #FFFFFF;box-shadow:0 1px 4px rgba(0,0,0,0.45);"></div>`,
        yAnchor: 0.5,
      });
      endOv.setMap(map);
      created.push(endOv);

      if (!userOverrodeZoom) {
        try {
          const bounds = new kakao.maps.LatLngBounds();
          points.forEach((p) => bounds.extend(new kakao.maps.LatLng(p.lat, p.lng)));
          kakaoSuppressZoomEventRef.current = true;
          map.setBounds(bounds, 40, 40, 40, 40);
          const fittedLvl = map.getLevel();
          kakaoSetZoomRef.current?.(Math.max(10, Math.min(18, 19 - fittedLvl)));
          setTimeout(() => {
            kakaoSuppressZoomEventRef.current = false;
          }, 80);
        } catch {}
      }
    }

    if (userCurrentPos && typeof userCurrentPos.lat === 'number' && typeof userCurrentPos.lng === 'number') {
      const curOv = new kakao.maps.CustomOverlay({
        position: new kakao.maps.LatLng(userCurrentPos.lat, userCurrentPos.lng),
        content: `<div style="width:26px;height:26px;border-radius:9999px;background:rgba(59,130,246,0.26);display:flex;align-items:center;justify-content:center;"><div style="width:14px;height:14px;border-radius:9999px;background:#2563EB;border:2.2px solid #FFFFFF;box-shadow:0 1px 4px rgba(0,0,0,0.35);"></div></div>`,
        yAnchor: 0.5,
      });
      curOv.setMap(map);
      created.push(curOv);

      if (!hasRealTrack && !userOverrodeZoom) {
        map.setCenter(new kakao.maps.LatLng(userCurrentPos.lat, userCurrentPos.lng));
      }
    }

    kakaoOverlaysRef.current = created;
  }, [useKakaoEngine, points, hasRealTrack, userCurrentPos, mapMode, isFullscreen, compact, accentColor, userOverrodeZoom]);

  useEffect(() => {
    const map = kakaoMapRef.current;
    if (kakaoHighlightOverlayRef.current) {
      try { kakaoHighlightOverlayRef.current.setMap(null); } catch {}
      kakaoHighlightOverlayRef.current = null;
    }
    if (!useKakaoEngine || !map || !window.kakao?.maps || !hasRealTrack) return;
    if (typeof highlightIndex !== 'number' || !points[highlightIndex]) return;

    const pt = points[highlightIndex];
    const hlOv = new window.kakao.maps.CustomOverlay({
      position: new window.kakao.maps.LatLng(pt.lat, pt.lng),
      content: `<div style="width:22px;height:22px;border-radius:9999px;background:rgba(59,130,246,0.28);display:flex;align-items:center;justify-content:center;"><div style="width:13px;height:13px;border-radius:9999px;background:#2563EB;border:2px solid #FFFFFF;"></div></div>`,
      yAnchor: 0.5,
    });
    hlOv.setMap(map);
    kakaoHighlightOverlayRef.current = hlOv;
  }, [useKakaoEngine, points, hasRealTrack, highlightIndex]);

  const handleKakaoCenterReset = () => {
    const map = kakaoMapRef.current;
    if (map && window.kakao?.maps) {
      const kakao = window.kakao;
      if (hasRealTrack && points.length > 1) {
        const bounds = new kakao.maps.LatLngBounds();
        points.forEach((p) => bounds.extend(new kakao.maps.LatLng(p.lat, p.lng)));
        kakaoSuppressZoomEventRef.current = true;
        map.setBounds(bounds, 40, 40, 40, 40);
        const fittedLvl = map.getLevel();
        kakaoSetZoomRef.current?.(Math.max(10, Math.min(18, 19 - fittedLvl)));
        setTimeout(() => {
          kakaoSuppressZoomEventRef.current = false;
        }, 80);
      } else {
        map.setCenter(new kakao.maps.LatLng(centerLat, centerLng));
      }
    }
    onResetView();
  };

  const hasValidVworldKey = VWORLD_API_KEY && VWORLD_API_KEY !== 'YOUR_VWORLD_API_KEY';
  const dragStateRef = useRef({ dragging: false, startX: 0, startY: 0, origX: 0, origY: 0, moved: false });
  const pinchStateRef = useRef({ active: false, startDist: 0, startZoom: zoom, liveScale: 1 });
  const [livePinchScale, setLivePinchScale] = useState(1);
  const [isSmoothTransition, setIsSmoothTransition] = useState(false);
  const effectiveMapDark = forceLightMap ? false : darkMode;

  const triggerSmoothStep = () => {
    setIsSmoothTransition(true);
    setTimeout(() => setIsSmoothTransition(false), 240);
  };

  const viewW = isFullscreen ? 420 : 360;
  const viewH = isFullscreen ? 560 : squareAspect ? 360 : 180;
  const halfW = viewW / 2;
  const halfH = viewH / 2;

  const centerTile = latLngToTile(centerLat, centerLng, zoom);
  const centerPxInfo = latLngToPixelInTile(centerLat, centerLng, zoom);

  const shiftTilesX = Math.round(panOffset.x / 256);
  const shiftTilesY = Math.round(panOffset.y / 256);
  const tileRangeX = isFullscreen ? 3 : 2;
  const tileRangeY = isFullscreen || squareAspect ? 3 : 2;

  const tiles = [];
  if (!useKakaoEngine) {
    for (let dx = -tileRangeX - shiftTilesX; dx <= tileRangeX - shiftTilesX; dx++) {
      for (let dy = -tileRangeY - shiftTilesY; dy <= tileRangeY - shiftTilesY; dy++) {
        const tx = centerTile.x + dx;
        const ty = centerTile.y + dy;
        const left = halfW + dx * 256 - centerPxInfo.px;
        const top = halfH + dy * 256 - centerPxInfo.py;
        const vworldBaseLayer = mapMode === 'satellite' ? 'Satellite' : effectiveMapDark ? 'midnight' : 'Base';
        const vworldExt = mapMode === 'satellite' ? 'jpeg' : 'png';
        const vworldUrl = `https://api.vworld.kr/req/wmts/1.0.0/${VWORLD_API_KEY}/${vworldBaseLayer}/${zoom}/${ty}/${tx}.${vworldExt}`;
        const vworldHybridUrl = mapMode === 'satellite' ? `https://api.vworld.kr/req/wmts/1.0.0/${VWORLD_API_KEY}/Hybrid/${zoom}/${ty}/${tx}.png` : null;
        const globalUrl = mapMode === 'satellite'
          ? `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${zoom}/${ty}/${tx}`
          : `https://a.basemaps.cartocdn.com/${effectiveMapDark ? 'dark_all' : 'rastertiles/voyager'}/${zoom}/${tx}/${ty}@2x.png`;

        const useVworldPrimary = isKoreaRegion && hasValidVworldKey;

        tiles.push({
          key: `${isKoreaRegion ? 'kr' : 'gl'}-${mapMode}-${effectiveMapDark}-${zoom}-${tx}-${ty}`,
          url: useVworldPrimary ? vworldUrl : globalUrl,
          hybridUrl: useVworldPrimary ? vworldHybridUrl : null,
          fallbackUrl: globalUrl,
          left,
          top,
        });
      }
    }
  }

  const svgPoints = useMemo(() => {
    if (useKakaoEngine) return [];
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
  }, [useKakaoEngine, points, zoom, halfW, halfH, centerTile.x, centerTile.y, centerPxInfo.px, centerPxInfo.py]);

  const userCurrentSvgPt = useMemo(() => {
    if (useKakaoEngine || !userCurrentPos || typeof userCurrentPos.lat !== 'number' || typeof userCurrentPos.lng !== 'number') return null;
    const info = latLngToPixelInTile(userCurrentPos.lat, userCurrentPos.lng, zoom);
    return {
      x: halfW + (info.tileX - centerTile.x) * 256 + (info.px - centerPxInfo.px),
      y: halfH + (info.tileY - centerTile.y) * 256 + (info.py - centerPxInfo.py),
    };
  }, [useKakaoEngine, userCurrentPos, zoom, halfW, halfH, centerTile.x, centerTile.y, centerPxInfo.px, centerPxInfo.py]);

  const { slopeSegments, kmMarkers, peakMarker } = useMemo(() => {
    if (useKakaoEngine || !hasRealTrack) return { slopeSegments: [], kmMarkers: [], peakMarker: null };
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
  }, [useKakaoEngine, svgPoints, hasRealTrack]);

  const polylineStr = !useKakaoEngine && hasRealTrack ? svgPoints.map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(' ') : '';
  const startPt = !useKakaoEngine && hasRealTrack ? svgPoints[0] : null;
  const endPt = !useKakaoEngine && hasRealTrack ? svgPoints[svgPoints.length - 1] : null;
  const highlightPt =
    !useKakaoEngine && hasRealTrack && typeof highlightIndex === 'number' && svgPoints[highlightIndex] ? svgPoints[highlightIndex] : null;

  const getTouchDistance = (t1, t2) => Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);

  const handlePointerDown = (e) => {
    if (useKakaoEngine || compact) return;
    if (e.touches && e.touches.length === 2) {
      dragStateRef.current.dragging = false;
      dragStateRef.current.moved = true;
      pinchStateRef.current = {
        active: true,
        startDist: getTouchDistance(e.touches[0], e.touches[1]),
        startZoom: zoom,
        liveScale: 1,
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
    if (useKakaoEngine) return;
    if (e.touches && e.touches.length === 2 && pinchStateRef.current.active) {
      const curDist = getTouchDistance(e.touches[0], e.touches[1]);
      if (pinchStateRef.current.startDist > 0) {
        const rawScale = curDist / pinchStateRef.current.startDist;
        const clampedScale = Math.max(0.55, Math.min(1.9, rawScale));
        pinchStateRef.current.liveScale = clampedScale;
        setLivePinchScale(clampedScale);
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
    if (useKakaoEngine) return;
    if (pinchStateRef.current.active) {
      if (!e.touches || e.touches.length < 2) {
        const finalScale = pinchStateRef.current.liveScale;
        const deltaZoom = Math.round(Math.log2(finalScale));
        const nextZoom = Math.max(10, Math.min(18, pinchStateRef.current.startZoom + deltaZoom));
        pinchStateRef.current.active = false;
        setLivePinchScale(1);
        if (nextZoom !== zoom) {
          onManualZoom?.();
          triggerSmoothStep();
          setZoom(nextZoom);
        }
      }
      return;
    }
    const wasMoved = dragStateRef.current.moved;
    dragStateRef.current.dragging = false;
    if (!wasMoved && !isFullscreen && onOpenFullscreen) {
      onOpenFullscreen();
    }
  };

  const activeMapSourceBadge = useKakaoEngine
    ? '카카오맵'
    : !isKoreaRegion
    ? '글로벌 지도'
    : '국토부(백업)';

  return (
    <div
      onMouseDown={handlePointerDown}
      onMouseMove={handlePointerMove}
      onMouseUp={handlePointerUp}
      onMouseLeave={() => { dragStateRef.current.dragging = false; }}
      onTouchStart={handlePointerDown}
      onTouchMove={handlePointerMove}
      onTouchEnd={handlePointerUp}
      className={`relative w-full overflow-hidden select-none ${useKakaoEngine ? '' : 'touch-none'} ${
        isFullscreen
          ? 'h-full bg-slate-950'
          : `${squareAspect ? 'aspect-square' : ''} rounded-xl border cursor-grab active:cursor-grabbing ${
              effectiveMapDark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-slate-100'
            }`
      }`}
      style={isFullscreen || squareAspect ? undefined : { height }}
    >
      {useKakaoEngine ? (
        <div ref={kakaoContainerRef} className="w-full h-full" />
      ) : (
        <div
          className="absolute pointer-events-none"
          style={{
            width: viewW,
            height: viewH,
            left: '50%',
            top: '50%',
            transform: `translate(calc(-50% + ${panOffset.x}px), calc(-50% + ${panOffset.y}px)) scale(${livePinchScale})`,
            transition: isSmoothTransition ? 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)' : 'none',
            willChange: 'transform',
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
            {hasRealTrack && (
              <>
                <polyline fill="none" stroke={mapMode === 'satellite' || effectiveMapDark ? '#0F172A' : '#FFFFFF'} strokeWidth={isFullscreen ? '8.5' : '7.5'} strokeLinecap="round" strokeLinejoin="round" strokeOpacity="0.92" points={polylineStr} />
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
                    <circle cx={peakMarker.x} cy={peakMarker.y} r="8.5" fill={accentColor} stroke="#FFFFFF" strokeWidth="1.8" />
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
              </>
            )}

            {userCurrentSvgPt && (
              <g>
                <circle cx={userCurrentSvgPt.x} cy={userCurrentSvgPt.y} r="14" fill="#3B82F6" fillOpacity="0.26" />
                <circle cx={userCurrentSvgPt.x} cy={userCurrentSvgPt.y} r="7.5" fill="#FFFFFF" />
                <circle cx={userCurrentSvgPt.x} cy={userCurrentSvgPt.y} r="5.2" fill="#2563EB" />
              </g>
            )}
          </svg>
        </div>
      )}

      {!compact && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          style={isFullscreen ? { top: 'max(0.75rem, calc(0.5rem + env(safe-area-inset-top)))' } : undefined}
          className={`absolute ${isFullscreen ? '' : 'top-2.5'} left-2.5 z-20 flex items-center gap-1.5`}
        >
          {isFullscreen ? (
            <button type="button" onClick={onCloseFullscreen} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900/90 text-white text-xs font-extrabold shadow-md border border-slate-700 hover:bg-slate-800 transition">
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
        style={isFullscreen ? { top: 'max(0.75rem, calc(0.5rem + env(safe-area-inset-top)))' } : undefined}
        className={`absolute ${isFullscreen ? '' : 'top-2.5'} right-2.5 z-20 flex rounded-lg overflow-hidden shadow-sm border border-slate-300/80 bg-white/95 backdrop-blur-xs`}
      >
        <button type="button" onClick={() => setMapMode('base')} style={mapMode === 'base' ? { backgroundColor: accentColor } : undefined} className={`px-2.5 py-1 text-[10px] font-extrabold transition ${mapMode === 'base' ? 'text-white' : 'text-slate-700 hover:bg-slate-100'}`}>일반</button>
        <button type="button" onClick={() => setMapMode('satellite')} style={mapMode === 'satellite' ? { backgroundColor: accentColor } : undefined} className={`px-2.5 py-1 text-[10px] font-extrabold transition ${mapMode === 'satellite' ? 'text-white' : 'text-slate-700 hover:bg-slate-100'}`}>위성</button>
      </div>

      {!compact && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 z-20 flex flex-col rounded-xl overflow-hidden shadow-md border border-slate-300/80 bg-white/95 backdrop-blur-xs divide-y divide-slate-200"
        >
          <button type="button" onClick={() => { onManualZoom?.(); triggerSmoothStep(); setZoom((z) => Math.min(18, z + 1)); }} aria-label="지도 확대" className="p-2 text-slate-700 hover:bg-slate-100 active:bg-slate-200 transition">
            <ZoomIn className="w-4 h-4" />
          </button>
          <button type="button" onClick={() => { onManualZoom?.(); triggerSmoothStep(); setZoom((z) => Math.max(10, z - 1)); }} aria-label="지도 축소" className="p-2 text-slate-700 hover:bg-slate-100 active:bg-slate-200 transition">
            <ZoomOut className="w-4 h-4" />
          </button>
          <button type="button" onClick={() => { triggerSmoothStep(); useKakaoEngine ? handleKakaoCenterReset() : onResetView(); }} aria-label="내 위치·경로 중심으로 이동" style={{ color: accentColor }} className="p-2 hover:bg-slate-100 transition">
            <LocateFixed className="w-4 h-4" />
          </button>
        </div>
      )}

      {!compact && (
        <div
          style={isFullscreen ? { bottom: 'max(0.75rem, calc(0.5rem + env(safe-area-inset-bottom)))' } : undefined}
          className={`absolute ${isFullscreen ? '' : 'bottom-2.5'} left-2.5 right-2.5 z-20 flex items-center justify-between text-[10px] font-bold px-2.5 py-1.5 rounded-lg bg-slate-900/85 backdrop-blur-xs text-slate-100 shadow-xs border border-slate-700/70 pointer-events-none`}
        >
          {hasRealTrack ? (
            <span className="flex items-center gap-1.5 flex-wrap">
              <span className="w-2 h-2 rounded-full bg-rose-500 inline-block" /> 오르막
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block ml-1" /> 평지
              <span className="w-2 h-2 rounded-full bg-blue-500 inline-block ml-1" /> 내리막
            </span>
          ) : (
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-blue-500 inline-block" />
              {userCurrentPos ? '현재 내 위치 중심' : '현재 위치 탐색 중...'}
            </span>
          )}
          <span className="text-slate-300 shrink-0">{activeMapSourceBadge} · {zoom}x</span>
        </div>
      )}
    </div>
  );
}

function GpsRouteMapCanvas({
  track,
  userCurrentPos = null,
  onRequestLocate,
  height = 165,
  compact = false,
  darkMode = false,
  forceLightMap = false,
  squareAspect = false,
  highlightIndex = null,
  accentColor = '#F97316',
}) {
  const [mapMode, setMapMode] = useState('base');
  const [isFullscreen, setIsFullscreen] = useState(false);

  const hasRealTrack = Boolean(track && track.length > 1);
  const effectiveCurrentPos = useMemo(() => {
    if (track && track.length === 1) return track[0];
    return userCurrentPos;
  }, [track, userCurrentPos]);

  const points = useMemo(() => {
    if (hasRealTrack) return track;
    if (effectiveCurrentPos && typeof effectiveCurrentPos.lat === 'number' && typeof effectiveCurrentPos.lng === 'number') {
      return [effectiveCurrentPos];
    }
    return [{ lat: 37.5528, lng: 126.9812, ele: 95 }];
  }, [hasRealTrack, track, effectiveCurrentPos]);

  const calcBestFitZoom = (vpWidth, vpHeight) => {
    if (!hasRealTrack) return 15;
    const lats = points.map((p) => p.lat);
    const lngs = points.map((p) => p.lng);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const midLatRad = (((minLat + maxLat) / 2) * Math.PI) / 180;

    const dLngFrac = Math.max((maxLng - minLng) / 360, 1e-6);
    const toMercY = (lat) => {
      const r = (lat * Math.PI) / 180;
      return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2;
    };
    const dLatFrac = Math.max(Math.abs(toMercY(maxLat) - toMercY(minLat)), 1e-6 * Math.cos(midLatRad));

    const targetW = vpWidth * 0.7;
    const targetH = vpHeight * 0.7;
    const zoomX = Math.log2(targetW / (256 * dLngFrac));
    const zoomY = Math.log2(targetH / (256 * dLatFrac));
    const best = Math.floor(Math.min(zoomX, zoomY));
    return Math.max(10, Math.min(17, best));
  };

  const fitZoom = useMemo(() => {
    const vpW = 360;
    const vpH = squareAspect ? 360 : height;
    return calcBestFitZoom(vpW, vpH);
  }, [hasRealTrack, points, squareAspect, height]);

  const fullscreenFitZoom = useMemo(() => calcBestFitZoom(420, 560), [hasRealTrack, points]);

  const [zoom, setZoom] = useState(fitZoom);
  const [fullscreenZoom, setFullscreenZoom] = useState(fullscreenFitZoom);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [userOverrodeZoom, setUserOverrodeZoom] = useState(false);

  useEffect(() => {
    if (!hasRealTrack) setUserOverrodeZoom(false);
  }, [hasRealTrack]);

  useEffect(() => {
    if (!userOverrodeZoom) {
      setZoom(fitZoom);
      setFullscreenZoom(fullscreenFitZoom);
      setPanOffset({ x: 0, y: 0 });
    }
  }, [fitZoom, fullscreenFitZoom, userOverrodeZoom, effectiveCurrentPos?.lat, effectiveCurrentPos?.lng]);

  const handleResetView = () => {
    setUserOverrodeZoom(false);
    setZoom(fitZoom);
    setFullscreenZoom(fullscreenFitZoom);
    setPanOffset({ x: 0, y: 0 });
    onRequestLocate?.();
  };

  const handleOpenFullscreen = () => {
    setUserOverrodeZoom(false);
    setFullscreenZoom(fullscreenFitZoom);
    setPanOffset({ x: 0, y: 0 });
    setIsFullscreen(true);
  };

  return (
    <>
      <InteractiveMapViewport
        points={points}
        hasRealTrack={hasRealTrack}
        userCurrentPos={effectiveCurrentPos}
        mapMode={mapMode}
        setMapMode={setMapMode}
        zoom={zoom}
        setZoom={setZoom}
        onManualZoom={() => setUserOverrodeZoom(true)}
        userOverrodeZoom={userOverrodeZoom}
        panOffset={panOffset}
        setPanOffset={setPanOffset}
        onResetView={handleResetView}
        onOpenFullscreen={handleOpenFullscreen}
        height={height}
        compact={compact}
        darkMode={darkMode}
        forceLightMap={forceLightMap}
        squareAspect={squareAspect}
        highlightIndex={highlightIndex}
        accentColor={accentColor}
      />

      {isFullscreen && (
        <div
          style={{
            paddingTop: 'env(safe-area-inset-top)',
            paddingBottom: 'env(safe-area-inset-bottom)',
          }}
          className="fixed inset-0 z-50 bg-slate-950 flex flex-col"
        >
          <InteractiveMapViewport
            points={points}
            hasRealTrack={hasRealTrack}
            userCurrentPos={effectiveCurrentPos}
            mapMode={mapMode}
            setMapMode={setMapMode}
            zoom={fullscreenZoom}
            setZoom={setFullscreenZoom}
            onManualZoom={() => setUserOverrodeZoom(true)}
            userOverrodeZoom={userOverrodeZoom}
            panOffset={panOffset}
            setPanOffset={setPanOffset}
            onResetView={handleResetView}
            onCloseFullscreen={() => {
              setPanOffset({ x: 0, y: 0 });
              setIsFullscreen(false);
            }}
            isFullscreen
            darkMode={darkMode}
            forceLightMap={forceLightMap}
            highlightIndex={highlightIndex}
            accentColor={accentColor}
          />
        </div>
      )}
    </>
  );
}

function buildHikingSeries(track, elevationGain = 150, duration = 60, distance = 5.0, watchMetrics = null, allowSteps = true) {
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

  const hrSeries = Array.isArray(watchMetrics?.hrSeries) && watchMetrics.hrSeries.length > 0 ? watchMetrics.hrSeries : null;
  const stepTimeline = allowSteps && Array.isArray(watchMetrics?.stepTimeline) && watchMetrics.stepTimeline.length > 0 ? watchMetrics.stepTimeline : null;
  const totalWatchSteps = allowSteps ? Number(watchMetrics?.steps) || 0 : 0;
  const fallbackAvgHr = Number(watchMetrics?.avgHr) || null;
  const maxSeriesTime = Math.max(1, series[series.length - 1]?.elapsedMin || totalMins);

  return series.map((pt, i) => {
    let bpm = fallbackAvgHr;
    if (hrSeries) {
      if (typeof pt.ts === 'number') {
        let bestHr = hrSeries[0].bpm;
        let minDiff = Math.abs(hrSeries[0].ts - pt.ts);
        for (let h = 1; h < hrSeries.length; h++) {
          const diff = Math.abs(hrSeries[h].ts - pt.ts);
          if (diff < minDiff) {
            minDiff = diff;
            bestHr = hrSeries[h].bpm;
          }
        }
        bpm = bestHr;
      } else {
        const ratio = Math.min(1, Math.max(0, pt.elapsedMin / maxSeriesTime));
        const hIdx = Math.min(hrSeries.length - 1, Math.round(ratio * (hrSeries.length - 1)));
        bpm = hrSeries[hIdx].bpm;
      }
    }

    let cumSteps = null;
    if (allowSteps && totalWatchSteps > 0) {
      if (stepTimeline && typeof pt.ts === 'number') {
        const matched = stepTimeline.filter((st) => st.ts <= pt.ts);
        if (matched.length > 0) {
          cumSteps = Math.min(totalWatchSteps, matched[matched.length - 1].cumSteps);
        }
      }
      if (cumSteps === null) {
        const distRatio = totalDist > 0 ? Math.min(1, Math.max(0, pt.cumDist / totalDist)) : pt.elapsedMin / maxSeriesTime;
        cumSteps = Math.round(totalWatchSteps * distRatio);
      }
    }

    let speedKmh = 0;
    let slopePct = 0;
    if (i === 0) {
      const next = series[1] || pt;
      const dtH = Math.max(1 / 60, (next.elapsedMin - pt.elapsedMin) / 60);
      const dd = Math.max(0, next.cumDist - pt.cumDist);
      speedKmh = Number(Math.min(45, dd / dtH).toFixed(1));
      slopePct = dd > 0.005 ? Math.round(((next.ele - pt.ele) / (dd * 1000)) * 100) : 0;
      return { ...pt, speedKmh, slopePct, bpm, cumSteps, isGap: false };
    } else {
      const prev = series[i - 1];
      const dtMin = Math.max(0, pt.elapsedMin - prev.elapsedMin);
      const dtH = Math.max(1 / 60, dtMin / 60);
      const dd = Math.max(0, pt.cumDist - prev.cumDist);
      const isGap = hasValidTs && dtMin > 2.0 && dd > 0.03;
      speedKmh = Number(Math.min(45, dd / dtH).toFixed(1));
      slopePct = dd > 0.005 ? Math.round(((pt.ele - prev.ele) / (dd * 1000)) * 100) : 0;
      return { ...pt, speedKmh, slopePct, bpm, cumSteps, isGap };
    }
  });
}

function HikingElevationDetailModal({ workout, track, elevationGain, duration, distance, courseName, onClose, darkMode = false, distUnit = 'km' }) {
  const [timeIntervalMin, setTimeIntervalMin] = useState(10);
  const [scrubIdx, setScrubIdx] = useState(null);
  const svgRef = useRef(null);

  const effTrack = workout?.gpsTrack ?? track;
  const effEle = workout?.elevationGain ?? elevationGain ?? 150;
  const effDur = Math.max(1, Number(workout?.duration ?? duration) || 60);
  const effDist = Math.max(0.1, Number(workout?.distance ?? distance) || 5.0);
  const titleName = workout?.course || courseName || '고도 · 구간 상세 분석';
  const watchMetrics = workout?.watchMetrics || null;
  const sportId = workout?.sport || 'hiking';
  const sportMeta = SPORT_META[sportId] || SPORT_META.hiking;
  const allowSteps = sportId !== 'cycling';

  const series = useMemo(
    () => buildHikingSeries(effTrack, effEle, effDur, effDist, watchMetrics, allowSteps),
    [effTrack, effEle, effDur, effDist, watchMetrics, allowSteps]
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
    const estCalories = Number(watchMetrics?.calories) > 0
      ? Number(watchMetrics.calories)
      : Math.round(effDist * 62 + ascent * 0.45 + cleanMovingMin * 3.2);

    const hrValues = series.map((s) => Number(s.bpm) || 0).filter((v) => v > 0);
    const avgHr = Number(watchMetrics?.avgHr) > 0
      ? Number(watchMetrics.avgHr)
      : hrValues.length > 0
      ? Math.round(hrValues.reduce((a, b) => a + b, 0) / hrValues.length)
      : null;
    const maxHr = Number(watchMetrics?.maxHr) > 0
      ? Number(watchMetrics.maxHr)
      : hrValues.length > 0
      ? Math.max(...hrValues)
      : null;
    const totalSteps = allowSteps && Number(watchMetrics?.steps) > 0 ? Number(watchMetrics.steps) : null;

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
      paceLabel: `${paceM}'${String(paceS).padStart(2, '0')}"/${distUnit}`,
      estCalories,
      avgHr,
      maxHr,
      totalSteps,
    };
  }, [series, effDur, effDist, watchMetrics, allowSteps, distUnit]);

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

  const hasWatchScrubData = Boolean(activePoint && (activePoint.bpm || (allowSteps && typeof activePoint.cumSteps === 'number')));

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
      <div
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        className={`w-full max-w-xl rounded-t-3xl sm:rounded-3xl border shadow-2xl max-h-[92vh] flex flex-col overflow-hidden ${darkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'}`}
      >
        <div className={`px-5 py-3.5 border-b flex items-center justify-between shrink-0 ${darkMode ? 'border-slate-800' : 'border-slate-100'}`}>
          <div className="min-w-0">
            <span className={`text-[10px] font-extrabold uppercase tracking-wider ${sportMeta.textColor}`}>{sportMeta.label} ELEVATION & PACE ANALYSIS</span>
            <h3 className="text-base font-extrabold truncate">{titleName}</h3>
          </div>
          <button type="button" onClick={onClose} className={`p-2 rounded-xl transition ${darkMode ? 'text-slate-400 hover:bg-slate-800' : 'text-slate-400 hover:bg-slate-100'}`}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {effTrack && effTrack.length > 1 && (
            <GpsRouteMapCanvas track={effTrack} height={125} compact darkMode={darkMode} accentColor={sportMeta.hexColor} highlightIndex={typeof scrubIdx === 'number' ? scrubIdx : activePoint?.idx} />
          )}

          <div className={`rounded-2xl border p-3.5 space-y-3 ${darkMode ? 'bg-slate-800/70 border-slate-700' : 'bg-slate-50 border-slate-200/80'}`}>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <div className={`text-xs font-extrabold ${sportMeta.textColor}`}>시간 비례 고도 변화 그래프</div>
                <div className="text-[10px] text-slate-400 font-medium">
                  {allowSteps
                    ? '좌우로 드래그하면 구간 속도·고도와 해당 시점 심박수·누적 걸음 수가 표시됩니다'
                    : '좌우로 드래그하면 구간 속도·고도와 해당 시점 심박수가 표시됩니다'}
                </div>
              </div>
              <div className={`inline-flex p-0.5 rounded-xl border ${darkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}>
                {[
                  { min: 10, label: '10분' },
                  { min: 30, label: '30분' },
                  { min: 60, label: '1시간' },
                ].map((opt) => (
                  <button
                    key={opt.min}
                    type="button"
                    onClick={() => setTimeIntervalMin(opt.min)}
                    style={timeIntervalMin === opt.min ? { backgroundColor: sportMeta.hexColor } : undefined}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition ${
                      timeIntervalMin === opt.min
                        ? 'text-white'
                        : darkMode
                        ? 'text-slate-300 hover:bg-slate-800'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {activePoint && (
              <div className="space-y-1.5">
                <div className={`grid grid-cols-4 gap-1 rounded-xl px-1.5 py-2 h-14 items-center text-center border overflow-hidden ${darkMode ? 'bg-slate-900/90 border-slate-700' : 'bg-white border-slate-200'}`}>
                  <div className="min-w-0">
                    <div className="text-[10px] text-slate-400 font-bold whitespace-nowrap">경과 시간</div>
                    <div className="text-[11px] font-extrabold whitespace-nowrap tabular-nums mt-0.5">{Math.round(activePoint.elapsedMin)}분</div>
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] text-slate-400 font-bold whitespace-nowrap">해발 고도</div>
                    <div className={`text-[11px] font-extrabold whitespace-nowrap tabular-nums mt-0.5 ${sportMeta.textColor}`}>{fmtEle(activePoint.ele, distUnit)}</div>
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] text-slate-400 font-bold whitespace-nowrap">구간 속도</div>
                    <div className="text-[11px] font-extrabold text-blue-500 whitespace-nowrap tabular-nums mt-0.5">{fmtSpeed(activePoint.speedKmh, distUnit)}</div>
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] text-slate-400 font-bold whitespace-nowrap">누적·경사</div>
                    <div className="text-[11px] font-extrabold whitespace-nowrap tabular-nums mt-0.5">
                      {fmtDist(activePoint.cumDist, distUnit, false)}·{activePoint.slopePct > 0 ? `+${activePoint.slopePct}%` : `${activePoint.slopePct}%`}
                    </div>
                  </div>
                </div>

                {hasWatchScrubData && (
                  <div className={`grid ${allowSteps ? 'grid-cols-2' : 'grid-cols-1'} gap-1.5 rounded-xl px-3 py-1.5 text-center border ${darkMode ? 'bg-slate-900/90 border-rose-900/60' : 'bg-white border-rose-200/80'}`}>
                    <div className="flex items-center justify-center gap-1.5 text-xs font-extrabold text-rose-500 tabular-nums">
                      <Heart className="w-3.5 h-3.5 fill-current" />
                      <span>구간 심박수 {activePoint.bpm ? `${activePoint.bpm} bpm` : '-'}</span>
                    </div>
                    {allowSteps && (
                      <div className="flex items-center justify-center gap-1.5 text-xs font-extrabold text-orange-500 tabular-nums">
                        <Footprints className="w-3.5 h-3.5" />
                        <span>누적 걸음 {typeof activePoint.cumSteps === 'number' ? `${activePoint.cumSteps.toLocaleString()}보` : '-'}</span>
                      </div>
                    )}
                  </div>
                )}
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
                  <stop offset="0%" stopColor={sportMeta.hexColor} stopOpacity="0.38" />
                  <stop offset="100%" stopColor={sportMeta.hexColor} stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {[0, 0.5, 1].map((r, i) => {
                const y = padT + plotH - r * plotH;
                const eleLabel = Math.round(summary.minEle + r * eleRange);
                return (
                  <g key={i}>
                    <line x1={padL} y1={y} x2={W - padR} y2={y} stroke={darkMode ? '#334155' : '#E2E8F0'} strokeDasharray="3 3" strokeWidth="1" />
                    <text x={padL - 4} y={y + 3} textAnchor="end" fontSize="9" fontWeight="700" fill="#94A3B8">
                      {fmtEle(eleLabel, distUnit)}
                    </text>
                  </g>
                );
              })}

              {xTicks.map((tk, idx) => (
                <g key={idx}>
                  <line x1={tk.x} y1={padT} x2={tk.x} y2={padT + plotH} stroke={darkMode ? '#334155' : '#E2E8F0'} strokeWidth="1" />
                  <text x={tk.x} y={H - 6} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#94A3B8">
                    {tk.label}
                  </text>
                </g>
              ))}

              <polygon points={areaPath} fill="url(#detailEleFill)" />
              <polyline fill="none" stroke={sportMeta.hexColor} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" points={linePath} />

              {activePoint && (
                <g>
                  <line x1={activePoint.x} y1={padT} x2={activePoint.x} y2={padT + plotH} stroke="#3B82F6" strokeWidth="1.5" strokeDasharray="3 2" />
                  <circle cx={activePoint.x} cy={activePoint.y} r="5.5" fill="#2563EB" stroke="#FFFFFF" strokeWidth="2" />
                </g>
              )}
            </svg>
          </div>

          {(summary.avgHr || summary.maxHr || summary.totalSteps || summary.estCalories > 0) && (
            <div className={`rounded-2xl border p-3 flex items-center justify-between gap-2 flex-wrap text-xs font-extrabold ${darkMode ? 'bg-slate-800/70 border-slate-700' : 'bg-slate-50 border-slate-200/80'}`}>
              <div className="flex items-center gap-3 flex-wrap">
                {summary.avgHr && <span className="text-rose-500">평균 {summary.avgHr}bpm</span>}
                {summary.maxHr && <span className="text-rose-400">최고 {summary.maxHr}bpm</span>}
                {summary.totalSteps && <span className="text-orange-500">총 {summary.totalSteps.toLocaleString()}보</span>}
              </div>
              <span className="text-amber-500">소모 {summary.estCalories.toLocaleString()}kcal</span>
            </div>
          )}

          <div className="grid grid-cols-3 gap-2">
            <div className={`rounded-2xl border p-3 ${darkMode ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200/80'}`}>
              <div className="text-[10px] font-bold text-slate-400">전체 평균 속도</div>
              <div className="text-sm font-extrabold text-blue-500 mt-0.5">{fmtSpeed(summary.avgSpeed, distUnit)}</div>
              <div className="text-[10px] text-slate-400 mt-0.5">페이스 {summary.paceLabel}</div>
            </div>
            <div className={`rounded-2xl border p-3 ${darkMode ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200/80'}`}>
              <div className="text-[10px] font-bold text-slate-400">누적 상승 / 하강</div>
              <div className={`text-sm font-extrabold mt-0.5 ${sportMeta.textColor}`}>↑{fmtEle(summary.ascent, distUnit)} · ↓{fmtEle(summary.descent, distUnit)}</div>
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
              <span className="text-[10px] font-bold text-slate-400">이동 속도 {fmtSpeed(summary.movingSpeed, distUnit)}</span>
            </div>
            <div className="space-y-1.5">
              {timeBucketStats.map((b, i) => (
                <div key={i} className={`flex items-center justify-between text-xs px-3 py-2 rounded-xl ${darkMode ? 'bg-slate-800/80' : 'bg-slate-50'}`}>
                  <span className="font-bold text-slate-400 w-20">{b.label}</span>
                  <span className="font-extrabold">{fmtDist(b.segDist, distUnit)}</span>
                  <span className={`font-bold ${b.dEle >= 0 ? sportMeta.textColor : 'text-emerald-500'}`}>
                    {b.dEle >= 0 ? `+${fmtEle(b.dEle, distUnit)}` : `-${fmtEle(Math.abs(b.dEle), distUnit)}`}
                  </span>
                  <span className="font-extrabold text-blue-500">{fmtSpeed(b.segSpeed, distUnit)}</span>
                </div>
              ))}
            </div>
          </div>

          {kmSplits.length > 0 && (
            <div className={`rounded-2xl border p-3.5 space-y-2.5 ${darkMode ? 'bg-slate-800/40 border-slate-800' : 'bg-white border-slate-200/80'}`}>
              <h4 className="text-xs font-extrabold">1{distUnit} 단위 구간 기록표 (스플릿)</h4>
              <div className="space-y-1.5">
                {kmSplits.map((sp) => (
                  <div key={sp.km} className={`flex items-center justify-between text-xs px-3 py-2 rounded-xl ${darkMode ? 'bg-slate-800/80' : 'bg-slate-50'}`}>
                    <span className={`font-extrabold w-14 ${sportMeta.textColor}`}>{sp.km} {distUnit}</span>
                    <span className="font-bold">{sp.splitMin}분 소요</span>
                    <span className={`font-bold ${sp.dEle >= 0 ? sportMeta.textColor : 'text-emerald-500'}`}>
                      {sp.dEle >= 0 ? `↑${fmtEle(sp.dEle, distUnit)}` : `↓${fmtEle(Math.abs(sp.dEle), distUnit)}`}
                    </span>
                    <span className="font-extrabold text-blue-500">{fmtSpeed(sp.splitSpeed, distUnit)}</span>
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

function HikingElevationChart({ track, elevationGain = 150, darkCard = false, onOpenDetail, accentColor = '#F97316' }) {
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
  const gradId = `eleFillGrad-${accentColor.replace('#', '')}`;

  return (
    <div
      onClick={onOpenDetail}
      className={`w-full rounded-xl p-2.5 border transition ${onOpenDetail ? 'cursor-pointer hover:opacity-95 active:scale-[0.99]' : ''} ${
        darkCard ? 'bg-slate-800/80 border-slate-700' : 'bg-slate-50/90 border-slate-200/80'
      }`}
    >
      <div className="flex items-center justify-between text-[11px] font-bold mb-1">
        <span style={{ color: accentColor }} className="inline-flex items-center gap-1">
          고도 · 구간 추이
          {onOpenDetail && (
            <span className="text-[10px] px-1.5 py-0.2 rounded font-extrabold bg-slate-500/15">
              상세분석 ↗
            </span>
          )}
        </span>
        <span className={darkCard ? 'text-slate-400' : 'text-slate-500'}>최저 {minVal}m · 최고 {maxVal}m</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-20 overflow-visible">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accentColor} stopOpacity="0.35" />
            <stop offset="100%" stopColor={accentColor} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <line x1={padX} y1={H - padY} x2={W - padX} y2={H - padY} stroke={darkCard ? '#334155' : '#CBD5E1'} strokeWidth="1" />
        <polygon points={areaPath} fill={`url(#${gradId})`} />
        <polyline fill="none" stroke={accentColor} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" points={linePath} />
        {pts.map((p, idx) => (
          <circle key={idx} cx={p.x} cy={p.y} r={p === peakPt ? '3.8' : '2.2'} fill={accentColor} stroke={darkCard ? '#1E293B' : '#FFFFFF'} strokeWidth="1.2" />
        ))}
        <text x={peakPt.x} y={peakPt.y - 6} textAnchor="middle" fontSize="9.5" fontWeight="800" fill={accentColor}>최고 {peakPt.ele}m</text>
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

function WorkoutShareModal({ workout, userName, onClose, onShowToast, darkMode = false, weightUnit = 'kg', distUnit = 'km' }) {
  if (!workout) return null;

  const buildShareText = () => {
    const header = `[FitLog 운동 기록] ${formatDateKorean(workout.date)} · ${userName}`;
    const wm = workout.watchMetrics;
    if (workout.sport === 'fitness') {
      const vol = calcFitnessTotalVolume(workout);
      const grouped = getFitnessGroupedExercisesByPart(workout);
      const partLines = grouped.map((g) => `  - ${g.part}: ${g.names.join(', ')}`);
      const watchLine = wm && (wm.avgHr || wm.maxHr || wm.calories)
        ? `• 워치 측정: ${[wm.avgHr && `평균 ${wm.avgHr}bpm`, wm.maxHr && `최고 ${wm.maxHr}bpm`, wm.calories && `${wm.calories.toLocaleString()}kcal`].filter(Boolean).join(' · ')}`
        : null;
      return [header, `🏋️ 헬스 (${workout.routineName || '자유 운동'})`, `• 총 운동시간: ${workout.duration || 0}분`, `• 총 볼륨(중량): ${fmtWeight(vol, weightUnit)}`, watchLine, `• 운동 부위별 종목:`, ...partLines, workout.memo ? `• 메모: ${workout.memo}` : null].filter(Boolean).join('\n');
    }
    if (workout.sport === 'golf') {
      const compList = Array.isArray(workout.companions) ? workout.companions : [];
      const holeSum = summarizeHoleScores(workout.holeScores, workout.holePars);
      const parRel = formatScoreRelativeToPar(workout.score, holeSum?.playedParSum || 72);
      const courseLabel =
        workout.outCourse || workout.inCourse
          ? ` (${[workout.outCourse && `OUT ${workout.outCourse}`, workout.inCourse && `IN ${workout.inCourse}`].filter(Boolean).join(' · ')})`
          : '';
      const typeLabel =
        workout.golfType === 'field'
          ? `⛳ 필드 라운드: ${workout.venue}${courseLabel}`
          : workout.golfType === 'screen'
          ? `🖥️ 스크린 골프: ${workout.venue}${courseLabel}`
          : `🏌️ 골프 연습장: ${workout.venue}`;
      const watchLine = wm && (wm.steps || wm.calories)
        ? `• 워치 측정: ${[wm.steps && `${wm.steps.toLocaleString()}보`, wm.calories && `${wm.calories.toLocaleString()}kcal`].filter(Boolean).join(' · ')}`
        : null;
      return [
        header,
        typeLabel,
        workout.golfType === 'field' || workout.golfType === 'screen'
          ? `• 최종 스코어: ${workout.score}타 (${parRel})${holeSum ? ` · 전반 ${holeSum.outSum} / 후반 ${holeSum.inSum}` : ''}`
          : `• 연습 시간: ${workout.duration || 0}분 / 볼 ${workout.ballsCount || 0}구`,
        watchLine,
        workout.golfType === 'field' && workout.weather ? `• 날씨: ${workout.weather.condition} ${workout.weather.temp}°C (바람 ${fmtWind(workout.weather.wind, distUnit)})` : null,
        compList.length > 0 ? `• 동반자: ${compList.join(', ')}` : null,
        workout.memo ? `• 메모: ${workout.memo}` : null,
      ].filter(Boolean).join('\n');
    }
    if (workout.sport === 'hiking') {
      const peakEle = getHikingPeakElevation(workout);
      const compList = Array.isArray(workout.companions) ? workout.companions : [];
      const watchLine = wm && (wm.avgHr || wm.maxHr || wm.steps || wm.calories)
        ? `• 워치 측정: ${[wm.avgHr && `평균 ${wm.avgHr}bpm`, wm.maxHr && `최고 ${wm.maxHr}bpm`, wm.steps && `${wm.steps.toLocaleString()}보`, wm.calories && `${wm.calories.toLocaleString()}kcal`].filter(Boolean).join(' · ')}`
        : null;
      return [header, `🥾 하이킹: ${workout.course}`, `• 거리: ${fmtDist(workout.distance || 0, distUnit)} / 최고 고도: ${fmtEle(peakEle, distUnit)} / 시간: ${workout.duration || 0}분`, watchLine, compList.length > 0 ? `• 동반자: ${compList.join(', ')}` : null, workout.weather ? `• 날씨: ${workout.weather.condition} ${workout.weather.temp}°C (바람 ${fmtWind(workout.weather.wind, distUnit)})` : null, workout.memo ? `• 메모: ${workout.memo}` : null].filter(Boolean).join('\n');
    }
    if (workout.sport === 'running') {
      const pace = formatPacePerKm(workout.duration || 0, workout.distance || 0, distUnit);
      const watchLine = wm && (wm.avgHr || wm.maxHr || wm.steps || wm.calories)
        ? `• 워치 측정: ${[wm.avgHr && `평균 ${wm.avgHr}bpm`, wm.maxHr && `최고 ${wm.maxHr}bpm`, wm.steps && `${wm.steps.toLocaleString()}보`, wm.calories && `${wm.calories.toLocaleString()}kcal`].filter(Boolean).join(' · ')}`
        : null;
      return [header, `🏃 러닝: ${workout.course}`, `• 거리: ${fmtDist(workout.distance || 0, distUnit)} / 평균 페이스: ${pace} / 시간: ${workout.duration || 0}분`, watchLine, workout.memo ? `• 메모: ${workout.memo}` : null].filter(Boolean).join('\n');
    }
    if (workout.sport === 'cycling') {
      const avgSpd = (workout.duration || 0) > 0 ? fmtSpeed((Number(workout.distance) || 0) / ((Number(workout.duration) || 1) / 60), distUnit) : fmtSpeed(0, distUnit);
      const watchLine = wm && (wm.avgHr || wm.maxHr || wm.calories)
        ? `• 워치 측정: ${[wm.avgHr && `평균 ${wm.avgHr}bpm`, wm.maxHr && `최고 ${wm.maxHr}bpm`, wm.calories && `${wm.calories.toLocaleString()}kcal`].filter(Boolean).join(' · ')}`
        : null;
      return [header, `🚴 사이클: ${workout.course}`, `• 주행 거리: ${fmtDist(workout.distance || 0, distUnit)} / 평균 속도: ${avgSpd} / 시간: ${workout.duration || 0}분`, watchLine, workout.memo ? `• 메모: ${workout.memo}` : null].filter(Boolean).join('\n');
    }
    if (workout.sport === 'swimming') {
      const strokes = Array.isArray(workout.strokes) && workout.strokes.length > 0 ? workout.strokes.join(' · ') : '자유수영';
      const watchLine = wm && (wm.avgHr || wm.maxHr || wm.calories)
        ? `• 워치 측정: ${[wm.avgHr && `평균 ${wm.avgHr}bpm`, wm.maxHr && `최고 ${wm.maxHr}bpm`, wm.calories && `${wm.calories.toLocaleString()}kcal`].filter(Boolean).join(' · ')}`
        : null;
      return [header, `🏊 수영: ${workout.venue || '수영장'}`, `• 거리: ${workout.swimDistance || 0}m (${workout.poolLength || 25}m × ${workout.laps || 0}랩) / 시간: ${workout.duration || 0}분`, `• 영법: ${strokes}`, watchLine, workout.memo ? `• 메모: ${workout.memo}` : null].filter(Boolean).join('\n');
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
  const golfHoleSummary = workout.sport === 'golf' ? summarizeHoleScores(workout.holeScores, workout.holePars) : null;
  const sportMeta = SPORT_META[workout.sport] || SPORT_META.fitness;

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

            {['hiking', 'running', 'cycling'].includes(workout.sport) && (
              <>
                <div>
                  <span style={{ color: sportMeta.hexColor }} className="text-[11px] font-bold uppercase">
                    {workout.sport === 'hiking' ? 'HIKING & TREKKING' : workout.sport === 'running' ? 'OUTDOOR RUNNING' : 'CYCLING RIDE'}
                  </span>
                  <h4 className="text-xl font-extrabold mt-0.5">{workout.course}</h4>
                </div>
                <GpsRouteMapCanvas track={workout.gpsTrack} height={145} compact darkMode forceLightMap accentColor={sportMeta.hexColor} />
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <div className="bg-white/10 rounded-xl p-2.5 text-center">
                    <div className="text-[10px] text-slate-300">이동 거리</div>
                    <div style={{ color: sportMeta.hexColor }} className="text-base font-extrabold mt-0.5">{fmtDist(workout.distance || 0, distUnit)}</div>
                  </div>
                  <div className="bg-white/10 rounded-xl p-2.5 text-center">
                    <div className="text-[10px] text-slate-300">
                      {workout.sport === 'running' ? '평균 페이스' : workout.sport === 'cycling' ? '평균 속도' : '최고 고도'}
                    </div>
                    <div className="text-base font-extrabold text-amber-300 mt-0.5">
                      {workout.sport === 'running'
                        ? formatPacePerKm(workout.duration || 0, workout.distance || 0, distUnit)
                        : workout.sport === 'cycling'
                        ? fmtSpeed((Number(workout.distance) || 0) / Math.max(1 / 60, (Number(workout.duration) || 1) / 60), distUnit)
                        : fmtEle(getHikingPeakElevation(workout), distUnit)}
                    </div>
                  </div>
                  <div className="bg-white/10 rounded-xl p-2.5 text-center">
                    <div className="text-[10px] text-slate-300">소요 시간</div>
                    <div className="text-base font-extrabold text-white mt-0.5">{workout.duration || 0}분</div>
                  </div>
                </div>
                <WatchMetricsStrip watchMetrics={workout.watchMetrics} sport={workout.sport} onDarkCard />
                <HikingElevationChart track={workout.gpsTrack} elevationGain={workout.elevationGain} darkCard accentColor={sportMeta.hexColor} />
              </>
            )}

            {workout.sport === 'swimming' && (
              <>
                <div>
                  <span className="text-[11px] font-bold text-cyan-400">SWIMMING SESSION</span>
                  <h4 className="text-xl font-extrabold mt-0.5">{workout.venue || '수영장'}</h4>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="bg-white/10 rounded-xl p-2.5 text-center">
                    <div className="text-[10px] text-slate-300">총 거리</div>
                    <div className="text-base font-extrabold text-cyan-400 mt-0.5">{(workout.swimDistance || 0).toLocaleString()}m</div>
                  </div>
                  <div className="bg-white/10 rounded-xl p-2.5 text-center">
                    <div className="text-[10px] text-slate-300">레인 · 랩</div>
                    <div className="text-base font-extrabold text-white mt-0.5">{workout.poolLength || 25}m × {workout.laps || 0}</div>
                  </div>
                  <div className="bg-white/10 rounded-xl p-2.5 text-center">
                    <div className="text-[10px] text-slate-300">운동 시간</div>
                    <div className="text-base font-extrabold text-white mt-0.5">{workout.duration || 0}분</div>
                  </div>
                </div>
                <div className="bg-white/10 rounded-xl px-3 py-2 text-xs font-extrabold text-cyan-200">
                  영법: {(Array.isArray(workout.strokes) && workout.strokes.length > 0 ? workout.strokes : ['자유수영']).join(' · ')}
                </div>
                <WatchMetricsStrip watchMetrics={workout.watchMetrics} sport="swimming" onDarkCard />
              </>
            )}

            {workout.sport === 'fitness' && (
              <>
                <div><span className="text-[11px] font-bold text-blue-400">FITNESS WORKOUT</span><h4 className="text-xl font-extrabold mt-0.5">{workout.routineName || '헬스 트레이닝'}</h4></div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="bg-white/10 rounded-xl p-3"><div className="text-[11px] text-slate-300">총 운동시간</div><div className="text-lg font-extrabold mt-0.5">{workout.duration || 0}분</div></div>
                  <div className="bg-white/10 rounded-xl p-3"><div className="text-[11px] text-slate-300">총 중량(볼륨)</div><div className="text-lg font-extrabold text-blue-400 mt-0.5">{fmtWeight(calcFitnessTotalVolume(workout), weightUnit)}</div></div>
                </div>
                <WatchMetricsStrip watchMetrics={workout.watchMetrics} sport="fitness" onDarkCard />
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
                      <div className="flex items-baseline gap-2 mt-0.5">
                        <span className="text-2xl font-extrabold text-emerald-400">{workout.score}타</span>
                        <span className="text-xs font-extrabold text-emerald-200">({formatScoreRelativeToPar(workout.score, golfHoleSummary?.playedParSum || 72)})</span>
                      </div>
                    </div>
                    {golfHoleSummary && (
                      <div className="text-right text-xs text-slate-300 space-y-0.5">
                        <div>전반(OUT) <strong className="text-white">{golfHoleSummary.outSum}</strong> · 후반(IN) <strong className="text-white">{golfHoleSummary.inSum}</strong></div>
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
                <WatchMetricsStrip watchMetrics={workout.watchMetrics} sport="golf" onDarkCard />
              </>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button type="button" onClick={handleCopyShareText} className={`py-3 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${darkMode ? 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200' : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800'}`}><Copy className="w-4 h-4" />요약 텍스트 복사</button>
            <button type="button" onClick={handleNativeShare} style={{ backgroundColor: sportMeta.hexColor }} className="py-3 rounded-xl text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm transition hover:opacity-95"><Share2 className="w-4 h-4" />공유하기</button>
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
  const [appSettings, setAppSettings] = useState(() => {
    try {
      const raw = localStorage.getItem(FITLOG_SETTINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          weightUnit: parsed.weightUnit === 'lb' ? 'lb' : 'kg',
          distUnit: parsed.distUnit === 'mi' ? 'mi' : 'km',
        };
      }
    } catch {}
    return { weightUnit: 'kg', distUnit: 'km' };
  });

  useEffect(() => {
    try {
      localStorage.setItem(FITLOG_SETTINGS_KEY, JSON.stringify(appSettings));
    } catch {}
  }, [appSettings]);

  const t = KO_LABELS;
  const { weightUnit, distUnit } = appSettings;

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
  const [deleteSportTarget, setDeleteSportTarget] = useState(null);
  const [deleteSportStep, setDeleteSportStep] = useState(1);
  const [accountActionLoading, setAccountActionLoading] = useState(false);

  // 스마트 워치(Google Health Connect) 연동 설정 상태 (아이폰/웹 기본 OFF, 안드로이드 APK 기본 ON)
  const [watchSyncPref, setWatchSyncPref] = useState(() => {
    const isAndroid = isNativeAndroidEnv();
    try {
      const raw = localStorage.getItem(HEALTH_CONNECT_PREF_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          enabled: isAndroid ? Boolean(parsed.enabled) : false,
          prompted: Boolean(parsed.prompted),
        };
      }
    } catch {}
    return { enabled: isAndroid, prompted: false };
  });
  const [isWatchGuideExpanded, setIsWatchGuideExpanded] = useState(false);
  const [isSyncingWatchData, setIsSyncingWatchData] = useState(false);
  const [isCumSummaryExpanded, setIsCumSummaryExpanded] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(HEALTH_CONNECT_PREF_KEY, JSON.stringify(watchSyncPref));
    } catch {}
  }, [watchSyncPref]);

  useEffect(() => {
    if (!watchSyncPref.enabled || watchSyncPref.prompted) return;
    if (!isNativeAndroidEnv()) return;
    const timer = setTimeout(async () => {
      const chk = await checkHealthConnectPermissions();
      if (chk.granted) {
        setWatchSyncPref({ enabled: true, prompted: true });
        return;
      }
      const res = await requestHealthConnectPermissions();
      setWatchSyncPref((prev) => ({
        enabled: res.ok ? true : prev.enabled,
        prompted: true,
      }));
    }, 1200);
    return () => clearTimeout(timer);
  }, [watchSyncPref.enabled, watchSyncPref.prompted]);

  // 활성 운동 종목 및 사용자 커스텀 순서 상태
  const [enabledSports, setEnabledSports] = useState(() => {
    try {
      const raw = localStorage.getItem(FITLOG_ENABLED_SPORTS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const valid = parsed.filter((id) => ALL_SPORT_IDS.includes(id));
          if (valid.length > 0) return valid;
        }
      }
    } catch {}
    return ['fitness', 'golf', 'hiking'];
  });
  const [hasCompletedSportSetup, setHasCompletedSportSetup] = useState(() => {
    try {
      return localStorage.getItem(FITLOG_ENABLED_SPORTS_KEY) !== null;
    } catch {
      return true;
    }
  });
  const [onboardingDraftSports, setOnboardingDraftSports] = useState(['fitness', 'golf', 'hiking']);

  // 프로필 원형 배지 커스터마이징 (로그아웃/게스트 기본: 에메랄드 녹색 + ⭐)
  const DEFAULT_GUEST_AVATAR = { colorId: 'emerald', symbol: '⭐' };
  const [avatarPref, setAvatarPref] = useState(() => {
    try {
      const raw = localStorage.getItem(FITLOG_AVATAR_PREF_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return {
            colorId: parsed.colorId || 'emerald',
            symbol: typeof parsed.symbol === 'string' ? parsed.symbol : '⭐',
          };
        }
      }
    } catch {}
    return DEFAULT_GUEST_AVATAR;
  });
  const [isAvatarPickerOpen, setIsAvatarPickerOpen] = useState(false);
  const [customAvatarChar, setCustomAvatarChar] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(FITLOG_AVATAR_PREF_KEY, JSON.stringify(avatarPref));
    } catch {}
  }, [avatarPref]);

  const updateAvatarPrefAndSync = (updater) => {
    setAvatarPref((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      if (firebaseUser && !firebaseUser.isAnonymous) {
        setDoc(
          doc(db, 'artifacts', appId, 'users', firebaseUser.uid, 'settings', 'preferences'),
          { avatarPref: next, updatedAt: Date.now() },
          { merge: true }
        ).catch(() => {});
      }
      return next;
    });
  };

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

    const preventGesture = (e) => e.preventDefault();
    document.addEventListener('gesturestart', preventGesture, { passive: false });
    document.addEventListener('gesturechange', preventGesture, { passive: false });
    return () => {
      document.removeEventListener('gesturestart', preventGesture);
      document.removeEventListener('gesturechange', preventGesture);
    };
  }, []);

  useEffect(() => {
    const statusBgHex = '#0F172A';
    let themeMeta = document.querySelector('meta[name="theme-color"]');
    if (!themeMeta) {
      themeMeta = document.createElement('meta');
      themeMeta.setAttribute('name', 'theme-color');
      document.head.appendChild(themeMeta);
    }
    themeMeta.setAttribute('content', statusBgHex);
    document.documentElement.style.colorScheme = darkMode ? 'dark' : 'light';

    try {
      const cap = window.Capacitor;
      const statusBar = cap?.Plugins?.StatusBar;
      if (statusBar) {
        if (typeof statusBar.setBackgroundColor === 'function') {
          statusBar.setBackgroundColor({ color: statusBgHex }).catch(() => {});
        }
        if (typeof statusBar.setStyle === 'function') {
          statusBar.setStyle({ style: 'DARK' }).catch(() => {});
        }
      }
    } catch {}
  }, [darkMode]);

  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) await signInWithCustomToken(auth, __initial_auth_token);
        else if (!auth.currentUser) await signInAnonymously(auth);
      } catch {}
    };
    initAuth();
    return onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      if (!user || user.isAnonymous) {
        setAvatarPref(DEFAULT_GUEST_AVATAR);
      }
    });
  }, []);

  useEffect(() => {
    if (!firebaseUser) { setIsCloudSyncing(false); return; }
    const uid = firebaseUser.uid;
    setIsCloudSyncing(true);
    const workoutsCol = collection(db, 'artifacts', appId, 'users', uid, 'workouts');
    const routinesCol = collection(db, 'artifacts', appId, 'users', uid, 'routines');
    const prefsDocRef = doc(db, 'artifacts', appId, 'users', uid, 'settings', 'preferences');

    const unsubWorkouts = onSnapshot(workoutsCol, (snapshot) => {
      if (snapshot.empty) {
        setWorkouts([]);
      } else {
        const loaded = snapshot.docs.map((d) => ({ ...d.data(), id: d.id }));
        setWorkouts(loaded);
        if (localStorage.getItem(FITLOG_ENABLED_SPORTS_KEY) === null) {
          const used = ALL_SPORT_IDS.filter((sp) => loaded.some((w) => w.sport === sp));
          const initialList = used.length > 0 ? used : ['fitness', 'golf', 'hiking'];
          setEnabledSports(initialList);
          setHasCompletedSportSetup(true);
          try {
            localStorage.setItem(FITLOG_ENABLED_SPORTS_KEY, JSON.stringify(initialList));
          } catch {}
        }
      }
      setIsCloudSyncing(false);
    }, () => setIsCloudSyncing(false));

    const unsubPrefs = onSnapshot(prefsDocRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        if (Array.isArray(data.enabledSports) && data.enabledSports.length > 0) {
          const valid = data.enabledSports.filter((id) => ALL_SPORT_IDS.includes(id));
          if (valid.length > 0) {
            setEnabledSports(valid);
            setHasCompletedSportSetup(true);
            try {
              localStorage.setItem(FITLOG_ENABLED_SPORTS_KEY, JSON.stringify(valid));
            } catch {}
          }
        }
        if (firebaseUser && !firebaseUser.isAnonymous && data.avatarPref && typeof data.avatarPref === 'object') {
          setAvatarPref({
            colorId: data.avatarPref.colorId || 'blue',
            symbol: typeof data.avatarPref.symbol === 'string' ? data.avatarPref.symbol : '',
          });
        }
      }
    }, () => {});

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

    return () => { unsubWorkouts(); unsubPrefs(); unsubRoutines(); };
  }, [firebaseUser]);

  const currentAccountName = useMemo(() => {
    if (!firebaseUser || firebaseUser.isAnonymous) return '게스트';
    if (firebaseUser.displayName) return firebaseUser.displayName;
    if (firebaseUser.email) return firebaseUser.email.split('@')[0];
    return '게스트';
  }, [firebaseUser]);

  const avatarDisplaySymbol = useMemo(() => {
    if (!firebaseUser || firebaseUser.isAnonymous) return '⭐';
    const custom = (avatarPref.symbol || '').trim();
    if (custom) return custom;
    return currentAccountName.slice(0, 1);
  }, [firebaseUser, avatarPref.symbol, currentAccountName]);

  const avatarBgClass = useMemo(() => {
    if (!firebaseUser || firebaseUser.isAnonymous) return 'bg-emerald-600';
    return AVATAR_COLOR_OPTIONS.find((c) => c.id === avatarPref.colorId)?.bgClass || 'bg-blue-600';
  }, [firebaseUser, avatarPref.colorId]);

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

  // ============================================================================
  // 5-1. 세션 상태 복원 (새 세션/날짜 변경 시 오늘 날짜로 시작)
  // ============================================================================
  const savedSession = useMemo(() => {
    try {
      const raw = localStorage.getItem(FITLOG_SESSION_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed.savedOnDate && parsed.savedOnDate !== TODAY_STR) {
        return { ...parsed, selectedDate: TODAY_STR };
      }
      return parsed;
    } catch {
      return null;
    }
  }, []);

  const [activeTab, setActiveTab] = useState(() => savedSession?.activeTab || 'calendar');
  const fitnessScrollYRef = useRef(0);
  const [selectedDate, setSelectedDate] = useState(() => TODAY_STR);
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

  const handleToggleWatchConnectInProfile = async () => {
    if (!isNativeAndroidEnv()) {
      setWatchSyncPref({ enabled: false, prompted: false });
      showToast('스마트 워치 자동 연동은 안드로이드 앱(APK)에서 우선 지원 중입니다.');
      return;
    }
    if (watchSyncPref.enabled) {
      setWatchSyncPref({ enabled: false, prompted: true });
      showToast('스마트 워치 자동 연동을 껐습니다.');
      return;
    }
    const chk = await checkHealthConnectPermissions();
    if (chk.granted) {
      setWatchSyncPref({ enabled: true, prompted: true });
      showToast('스마트 워치 자동 연동을 켰습니다.');
      return;
    }
    const res = await requestHealthConnectPermissions();
    if (res.ok) {
      setWatchSyncPref({ enabled: true, prompted: true });
      showToast('스마트 워치 건강 데이터가 연결되었습니다!');
    } else if (res.reason === 'no_plugin') {
      setWatchSyncPref({ enabled: false, prompted: false });
      showToast('헬스 커넥트 권한을 허용해 주세요. 연결되지 않아 안내를 표시합니다.');
    } else {
      showToast('스마트폰 설정 또는 팝업에서 건강 데이터 읽기 권한을 허용해 주세요.');
    }
  };

  const handleGoHomeCalendar = () => {
    attemptLeaveEditMode(() => {
      setShowAuthModal(false);
      setAccountConfirmAction(null);
      setIsAvatarPickerOpen(false);
      setActiveTab('calendar');
    });
  };

  const handleOpenStatsForLifetimeSport = (spId) => {
    const sportDates = workouts
      .filter((w) => w.sport === spId)
      .map((w) => w.date)
      .filter(Boolean)
      .sort();
    const firstDate = sportDates.length > 0 ? sportDates[0] : TODAY_STR;
    setStatsSport(spId);
    setStatsPeriod('custom');
    setCustomSubMode('range');
    setCustomStartDate(firstDate);
    setCustomEndDate(TODAY_STR);
    setShowAuthModal(false);
    setActiveTab('stats');
  };

  const buildDefaultFitnessExercises = () => {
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
  };

  const [editingWorkoutId, setEditingWorkoutId] = useState(() => savedSession?.editingWorkoutId || null);
  const [logSport, setLogSport] = useState(() => savedSession?.logSport || 'fitness');
  const [activeRoutineId, setActiveRoutineId] = useState(() =>
    savedSession?.activeRoutineId !== undefined ? savedSession.activeRoutineId : INITIAL_ROUTINES[0]?.id || 'rt-full'
  );
  const [routineName, setRoutineName] = useState(() => savedSession?.routineName || INITIAL_ROUTINES[0]?.name || '전신 루틴');
  const [fitnessExercises, setFitnessExercises] = useState(() =>
    Array.isArray(savedSession?.fitnessExercises) && savedSession.fitnessExercises.length > 0
      ? savedSession.fitnessExercises
      : buildDefaultFitnessExercises()
  );
  const [fitnessMemo, setFitnessMemo] = useState(() => savedSession?.fitnessMemo || '');
  const [editFitnessDuration, setEditFitnessDuration] = useState(() => savedSession?.editFitnessDuration || '45');
  const [editFitnessStartTime, setEditFitnessStartTime] = useState(() => savedSession?.editFitnessStartTime || '');
  const [editFitnessEndTime, setEditFitnessEndTime] = useState(() => savedSession?.editFitnessEndTime || '');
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
  const [timePickerTarget, setTimePickerTarget] = useState(null); // { scope: 'fitnessEdit'|'outdoor'|'swim', field: 'start'|'end', label: string }
  const [timeTextDrafts, setTimeTextDrafts] = useState({});
  const [timeInteractionLog, setTimeInteractionLog] = useState({
    fitnessEdit: { startEdited: false, endEdited: false },
    outdoor: { startEdited: false, endEdited: false },
    swim: { startEdited: false, endEdited: false },
  });

  // 헬스 타이머
  const [workoutStartTime, setWorkoutStartTime] = useState(() => savedSession?.workoutStartTime || null);
  const [workoutStartEpochMs, setWorkoutStartEpochMs] = useState(() => savedSession?.workoutStartEpochMs || null);
  const [workoutAccumulatedSec, setWorkoutAccumulatedSec] = useState(() => Number(savedSession?.workoutAccumulatedSec) || 0);
  const [workoutElapsedSec, setWorkoutElapsedSec] = useState(() => {
    const baseAcc = Number(savedSession?.workoutAccumulatedSec) || 0;
    if (savedSession?.workoutStartEpochMs) {
      return Math.max(0, baseAcc + Math.floor((Date.now() - savedSession.workoutStartEpochMs) / 1000));
    }
    return baseAcc;
  });

  const [restTimerEnabled, setRestTimerEnabled] = useState(() => {
    try { const s = localStorage.getItem('fitlog_rest_timer_enabled'); return s !== null ? JSON.parse(s) : true; } catch { return true; }
  });
  const [restDurationSec, setRestDurationSec] = useState(() => {
    try { const p = Number(localStorage.getItem('fitlog_rest_duration_sec')); return [30, 60, 90, 120, 180].includes(p) ? p : 90; } catch { return 90; }
  });
  const [restEndEpochMs, setRestEndEpochMs] = useState(() => {
    if (savedSession?.isRestRunning && savedSession?.restEndEpochMs && savedSession.restEndEpochMs > Date.now()) {
      return savedSession.restEndEpochMs;
    }
    return null;
  });
  const [restRemainingSec, setRestRemainingSec] = useState(() => {
    if (savedSession?.isRestRunning && savedSession?.restEndEpochMs && savedSession.restEndEpochMs > Date.now()) {
      return Math.max(1, Math.ceil((savedSession.restEndEpochMs - Date.now()) / 1000));
    }
    return 0;
  });
  const [isRestRunning, setIsRestRunning] = useState(() =>
    Boolean(savedSession?.isRestRunning && savedSession?.restEndEpochMs && savedSession.restEndEpochMs > Date.now())
  );
  const [isWorkoutTimePopupOpen, setIsWorkoutTimePopupOpen] = useState(false);
  const [isRestConfigPopupOpen, setIsRestConfigPopupOpen] = useState(false);

  // 골프 상태
  const [golfType, setGolfType] = useState(() => savedSession?.golfType || 'field');
  const [golfVenue, setGolfVenue] = useState(() => savedSession?.golfVenue || '');
  const [golfOutCourse, setGolfOutCourse] = useState(() => savedSession?.golfOutCourse || '');
  const [golfInCourse, setGolfInCourse] = useState(() => savedSession?.golfInCourse || '');
  const [isCourseInputExpanded, setIsCourseInputExpanded] = useState(() => Boolean(savedSession?.golfOutCourse || savedSession?.golfInCourse));
  const [isVenueMenuOpen, setIsVenueMenuOpen] = useState(false);
  const [isGolfVenueFocused, setIsGolfVenueFocused] = useState(false);

  const getInitialRangeDefaults = () => {
    try {
      const raw = localStorage.getItem(FITLOG_LAST_RANGE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        return {
          duration: p.duration ? String(p.duration) : '60',
          ballsCount: p.ballsCount ? String(p.ballsCount) : '150',
        };
      }
    } catch {}
    return { duration: '60', ballsCount: '150' };
  };
  const [golfDuration, setGolfDuration] = useState(() => savedSession?.golfDuration || getInitialRangeDefaults().duration);
  const [golfBallsCount, setGolfBallsCount] = useState(() => savedSession?.golfBallsCount || getInitialRangeDefaults().ballsCount);
  const [golfScore, setGolfScore] = useState(() => (savedSession?.golfScore !== undefined ? savedSession.golfScore : ''));
  const [isHoleInputExpanded, setIsHoleInputExpanded] = useState(() => Boolean(savedSession?.isHoleInputExpanded));
  const [isScoreMenuOpen, setIsScoreMenuOpen] = useState(false);
  const [golfHoleScores, setGolfHoleScores] = useState(() =>
    Array.isArray(savedSession?.golfHoleScores) && savedSession.golfHoleScores.length === 18
      ? savedSession.golfHoleScores
      : Array(18).fill('')
  );
  const [golfHolePars, setGolfHolePars] = useState(() =>
    Array.isArray(savedSession?.golfHolePars) && savedSession.golfHolePars.length === 18
      ? savedSession.golfHolePars
      : [...DEFAULT_PAR_18]
  );
  const [scannedPlayers, setScannedPlayers] = useState([]);
  const [selectedScannedPlayerIdx, setSelectedScannedPlayerIdx] = useState(0);
  const [isSmartScoreScanning, setIsSmartScoreScanning] = useState(false);
  const smartScoreFileRef = useRef(null);
  const smartScoreAbortRef = useRef(null);
  const [golfCompanions, setGolfCompanions] = useState(() => (Array.isArray(savedSession?.golfCompanions) ? savedSession.golfCompanions : []));
  const [companionInput, setCompanionInput] = useState('');
  const [golfMemo, setGolfMemo] = useState(() => savedSession?.golfMemo || '');

  // 하이킹 / 러닝 / 사이클 공용 GPS 아웃도어 상태
  const [hikingCourse, setHikingCourse] = useState(() => savedSession?.hikingCourse || '');
  const [isHikingCourseFocused, setIsHikingCourseFocused] = useState(false);
  const [hikingDuration, setHikingDuration] = useState(() => savedSession?.hikingDuration || '60');
  const [hikingDistance, setHikingDistance] = useState(() => savedSession?.hikingDistance || '5.0');
  const [hikingElevation, setHikingElevation] = useState(() => savedSession?.hikingElevation || '150');
  const [hikingCompanions, setHikingCompanions] = useState(() => (Array.isArray(savedSession?.hikingCompanions) ? savedSession.hikingCompanions : []));
  const [hikingCompanionInput, setHikingCompanionInput] = useState('');
  const [hikingMemo, setHikingMemo] = useState(() => savedSession?.hikingMemo || '');
  const [outdoorStartTimeInput, setOutdoorStartTimeInput] = useState(() => savedSession?.outdoorStartTimeInput || '');
  const [outdoorEndTimeInput, setOutdoorEndTimeInput] = useState(() => savedSession?.outdoorEndTimeInput || '');
  const [isOutdoorTimeMenuOpen, setIsOutdoorTimeMenuOpen] = useState(false);
  const [isOutdoorTimeExpanded, setIsOutdoorTimeExpanded] = useState(() =>
    Boolean(savedSession?.outdoorStartTimeInput || savedSession?.outdoorEndTimeInput)
  );
  const [nearbyHikingPlaces, setNearbyHikingPlaces] = useState([]);
  const [isDetectingNearbyHiking, setIsDetectingNearbyHiking] = useState(false);
  const [currentUserGeoPos, setCurrentUserGeoPos] = useState(null);
  const hasAutoDetectedNearbyRef = useRef(false);

  const [isGpsTracking, setIsGpsTracking] = useState(() => Boolean(savedSession?.isGpsTracking));
  const [isGpsPaused, setIsGpsPaused] = useState(() => Boolean(savedSession?.isGpsPaused));
  const [gpsTrack, setGpsTrack] = useState(() => (Array.isArray(savedSession?.gpsTrack) ? savedSession.gpsTrack : []));
  const [gpsStartEpochMs, setGpsStartEpochMs] = useState(() => savedSession?.gpsStartEpochMs || null);
  const [gpsAccumulatedSec, setGpsAccumulatedSec] = useState(() => Number(savedSession?.gpsAccumulatedSec) || 0);
  const [gpsElapsedSec, setGpsElapsedSec] = useState(() => {
    const acc = Number(savedSession?.gpsAccumulatedSec) || 0;
    if (savedSession?.isGpsTracking && !savedSession?.isGpsPaused && savedSession?.gpsStartEpochMs) {
      return Math.max(0, acc + Math.floor((Date.now() - savedSession.gpsStartEpochMs) / 1000));
    }
    return acc;
  });
  const [gpsStartTime, setGpsStartTime] = useState(() => savedSession?.gpsStartTime || null);
  const [gpsStatusText, setGpsStatusText] = useState('');
  const geoWatchIdRef = useRef(null);
  const wakeLockRef = useRef(null);

  // 수영 상태
  const [swimVenue, setSwimVenue] = useState(() => savedSession?.swimVenue || '');
  const [isSwimVenueFocused, setIsSwimVenueFocused] = useState(false);
  const [swimPoolLength, setSwimPoolLength] = useState(() => savedSession?.swimPoolLength || 25);
  const [swimLaps, setSwimLaps] = useState(() => savedSession?.swimLaps || '20');
  const [swimDistance, setSwimDistance] = useState(() => savedSession?.swimDistance || '500');
  const [swimDuration, setSwimDuration] = useState(() => savedSession?.swimDuration || '45');
  const [swimStartTimeInput, setSwimStartTimeInput] = useState(() => savedSession?.swimStartTimeInput || '');
  const [swimEndTimeInput, setSwimEndTimeInput] = useState(() => savedSession?.swimEndTimeInput || '');
  const [isSwimTimeMenuOpen, setIsSwimTimeMenuOpen] = useState(false);
  const [isSwimTimeExpanded, setIsSwimTimeExpanded] = useState(() =>
    Boolean(savedSession?.swimStartTimeInput || savedSession?.swimEndTimeInput)
  );
  const [swimStrokes, setSwimStrokes] = useState(() =>
    Array.isArray(savedSession?.swimStrokes) && savedSession.swimStrokes.length > 0
      ? savedSession.swimStrokes
      : ['자유수영']
  );
  const [swimMemo, setSwimMemo] = useState(() => savedSession?.swimMemo || '');

  const [weatherTimeSlot, setWeatherTimeSlot] = useState('morning');
  const [outdoorWeather, setOutdoorWeather] = useState({ condition: '맑음', temp: 12, wind: 2.1, icon: 'sun', timeLabel: '오전' });
  const [pendingLeaveAction, setPendingLeaveAction] = useState(null);
  const editSnapshotRef = useRef(null);

  const [statsSport, setStatsSport] = useState('all');
  const [statsPeriod, setStatsPeriod] = useState('thisMonth');
  const [customSubMode, setCustomSubMode] = useState('month');
  const [periodOffset, setPeriodOffset] = useState(0);
  const [customStartDate, setCustomStartDate] = useState(() => {
    const [y, m] = TODAY_STR.split('-').map(Number);
    return `${y}-${String(m).padStart(2, '0')}-01`;
  });
  const [customEndDate, setCustomEndDate] = useState(TODAY_STR);
  const [statsRoutineFilter, setStatsRoutineFilter] = useState('전신 루틴');
  const hasUserChangedRoutineFilterRef = useRef(false);
  const [statsExerciseId, setStatsExerciseId] = useState('ex-latpull');
  const [statsExerciseMetric, setStatsExerciseMetric] = useState('maxWeight');
  const [statsGolfType, setStatsGolfType] = useState('field');

  useEffect(() => {
    if (!enabledSports.includes(logSport)) {
      setLogSport(enabledSports[0] || 'fitness');
    }
    if (enabledSports.length === 1) {
      if (statsSport !== enabledSports[0]) setStatsSport(enabledSports[0]);
    } else if (statsSport !== 'all' && !enabledSports.includes(statsSport)) {
      setStatsSport('all');
    }
  }, [enabledSports, logSport, statsSport]);

  const persistEnabledSports = async (nextSports) => {
    const valid = nextSports.filter((id) => ALL_SPORT_IDS.includes(id));
    if (valid.length === 0) return;
    setEnabledSports(valid);
    setHasCompletedSportSetup(true);
    try {
      localStorage.setItem(FITLOG_ENABLED_SPORTS_KEY, JSON.stringify(valid));
    } catch {}
    if (firebaseUser) {
      try {
        await setDoc(
          doc(db, 'artifacts', appId, 'users', firebaseUser.uid, 'settings', 'preferences'),
          { enabledSports: valid, updatedAt: Date.now() },
          { merge: true }
        );
      } catch {}
    }
  };

  const handleToggleSportInProfile = async (sportId) => {
    const isCurrentlyOn = enabledSports.includes(sportId);
    if (isCurrentlyOn && enabledSports.length <= 1) {
      showToast('최소 1개 이상의 운동 종목을 선택해야 합니다.');
      return;
    }
    const next = isCurrentlyOn
      ? enabledSports.filter((id) => id !== sportId)
      : [...enabledSports, sportId];
    await persistEnabledSports(next);
    showToast(
      isCurrentlyOn
        ? `'${SPORT_META[sportId].label}' 탭을 숨겼습니다. (기존 기록은 유지됩니다)`
        : `'${SPORT_META[sportId].label}' 종목을 활성화했습니다.`
    );
  };

  const handleMoveEnabledSportOrder = async (sportId, delta) => {
    const idx = enabledSports.indexOf(sportId);
    const nextIdx = idx + delta;
    if (idx < 0 || nextIdx < 0 || nextIdx >= enabledSports.length) return;
    const next = [...enabledSports];
    [next[idx], next[nextIdx]] = [next[nextIdx], next[idx]];
    await persistEnabledSports(next);
  };

  useEffect(() => {
    if (hasUserChangedRoutineFilterRef.current) return;
    const latestFitness = [...workouts]
      .filter((w) => w.sport === 'fitness')
      .sort((a, b) => (b.date || '').localeCompare(a.date || '') || String(b.id).localeCompare(String(a.id)))[0];
    if (latestFitness && latestFitness.routineName) {
      setStatsRoutineFilter(latestFitness.routineName);
    } else {
      setStatsRoutineFilter('전신 루틴');
    }
  }, [workouts]);

  const [isLogDatePickerOpen, setIsLogDatePickerOpen] = useState(false);
  const [logPickerMonth, setLogPickerMonth] = useState(() => {
    const [y, m] = TODAY_STR.split('-').map(Number);
    return { year: y, month: m };
  });

  useEffect(() => {
    if (showAuthModal || activeTab !== 'log' || logSport !== 'fitness') return;
    const handleScroll = () => {
      fitnessScrollYRef.current = window.scrollY || 0;
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [showAuthModal, activeTab, logSport]);

  useEffect(() => {
    const isFitnessRecordingActive =
      !showAuthModal &&
      activeTab === 'log' &&
      logSport === 'fitness' &&
      (Boolean(workoutStartTime) ||
        workoutElapsedSec > 0 ||
        Boolean(editingWorkoutId) ||
        fitnessExercises.some((ex) => (ex.sets || []).some((s) => s.completed)));

    if (isFitnessRecordingActive) {
      const savedY = fitnessScrollYRef.current;
      requestAnimationFrame(() => {
        window.scrollTo({ top: savedY, behavior: 'auto' });
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [activeTab, showAuthModal, logSport]);

  useEffect(() => {
    try {
      const stateToPersist = {
        savedOnDate: TODAY_STR,
        activeTab,
        selectedDate,
        editingWorkoutId,
        logSport,
        activeRoutineId,
        routineName,
        fitnessExercises,
        fitnessMemo,
        editFitnessDuration,
        editFitnessStartTime,
        editFitnessEndTime,
        workoutStartTime,
        workoutStartEpochMs,
        workoutAccumulatedSec,
        isRestRunning,
        restEndEpochMs,
        golfType,
        golfVenue,
        golfOutCourse,
        golfInCourse,
        golfDuration,
        golfBallsCount,
        golfScore,
        isHoleInputExpanded,
        golfHoleScores,
        golfHolePars,
        golfCompanions,
        golfMemo,
        hikingCourse,
        hikingDuration,
        hikingDistance,
        hikingElevation,
        outdoorStartTimeInput,
        outdoorEndTimeInput,
        hikingCompanions,
        hikingMemo,
        isGpsTracking,
        isGpsPaused,
        gpsTrack,
        gpsStartEpochMs,
        gpsAccumulatedSec,
        gpsStartTime,
        swimVenue,
        swimPoolLength,
        swimLaps,
        swimDistance,
        swimDuration,
        swimStartTimeInput,
        swimEndTimeInput,
        swimStrokes,
        swimMemo,
      };
      localStorage.setItem(FITLOG_SESSION_STORAGE_KEY, JSON.stringify(stateToPersist));
    } catch {}
  }, [
    activeTab, selectedDate, editingWorkoutId, logSport, activeRoutineId, routineName,
    fitnessExercises, fitnessMemo, editFitnessDuration, editFitnessStartTime, editFitnessEndTime,
    workoutStartTime, workoutStartEpochMs,
    workoutAccumulatedSec, isRestRunning, restEndEpochMs, golfType, golfVenue, golfOutCourse,
    golfInCourse, golfDuration, golfBallsCount, golfScore, isHoleInputExpanded, golfHoleScores,
    golfHolePars, golfCompanions, golfMemo, hikingCourse, hikingDuration, hikingDistance,
    hikingElevation, outdoorStartTimeInput, outdoorEndTimeInput, hikingCompanions, hikingMemo,
    isGpsTracking, isGpsPaused, gpsTrack,
    gpsStartEpochMs, gpsAccumulatedSec, gpsStartTime, swimVenue, swimPoolLength, swimLaps,
    swimDistance, swimDuration, swimStartTimeInput, swimEndTimeInput, swimStrokes, swimMemo,
  ]);

  useEffect(() => {
    try { localStorage.setItem('fitlog_rest_timer_enabled', JSON.stringify(restTimerEnabled)); } catch {}
  }, [restTimerEnabled]);

  useEffect(() => {
    try { localStorage.setItem('fitlog_rest_duration_sec', String(restDurationSec)); } catch {}
  }, [restDurationSec]);

  const triggerRestCompleteAlert = () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([220, 100, 220]);
      }
    } catch {}
    showToast('⏰ 휴식 타이머 종료! 다음 세트를 시작하세요.');
  };

  useEffect(() => {
    const syncTimers = () => {
      if (workoutStartEpochMs) {
        setWorkoutElapsedSec(Math.max(0, workoutAccumulatedSec + Math.floor((Date.now() - workoutStartEpochMs) / 1000)));
      } else {
        setWorkoutElapsedSec(Math.max(0, workoutAccumulatedSec));
      }
      if (isRestRunning && restEndEpochMs) {
        const rem = Math.ceil((restEndEpochMs - Date.now()) / 1000);
        if (rem <= 0) {
          setIsRestRunning(false);
          setRestEndEpochMs(null);
          setRestRemainingSec(0);
          triggerRestCompleteAlert();
        } else {
          setRestRemainingSec(rem);
        }
      }
    };

    syncTimers();
    const handleVis = () => {
      if (document.visibilityState === 'visible') syncTimers();
    };
    document.addEventListener('visibilitychange', handleVis);
    if (!workoutStartEpochMs && !isRestRunning) {
      return () => document.removeEventListener('visibilitychange', handleVis);
    }
    const timer = setInterval(syncTimers, 1000);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVis);
    };
  }, [workoutStartEpochMs, workoutAccumulatedSec, isRestRunning, restEndEpochMs]);

  const handleAdjustWorkoutSeconds = (deltaSec) => {
    if (workoutStartEpochMs) {
      const currentTotal = workoutAccumulatedSec + Math.floor((Date.now() - workoutStartEpochMs) / 1000);
      const nextTotal = Math.max(1, currentTotal + deltaSec);
      setWorkoutAccumulatedSec(nextTotal);
      setWorkoutStartEpochMs(Date.now());
      setWorkoutElapsedSec(nextTotal);
    } else {
      const nextTotal = Math.max(1, workoutAccumulatedSec + deltaSec);
      setWorkoutAccumulatedSec(nextTotal);
      setWorkoutElapsedSec(nextTotal);
    }
  };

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
    if (!isGpsTracking || isGpsPaused) {
      if (geoWatchIdRef.current !== null && navigator.geolocation) { navigator.geolocation.clearWatch(geoWatchIdRef.current); geoWatchIdRef.current = null; }
      if (wakeLockRef.current) { wakeLockRef.current.release().catch(() => {}); wakeLockRef.current = null; }
      return;
    }
    if ('wakeLock' in navigator) navigator.wakeLock.request('screen').then((lock) => { wakeLockRef.current = lock; }).catch(() => {});

    const syncGpsClock = () => {
      if (gpsStartEpochMs) {
        setGpsElapsedSec(Math.max(0, gpsAccumulatedSec + Math.floor((Date.now() - gpsStartEpochMs) / 1000)));
      }
    };
    syncGpsClock();

    const lastTerrainLookupRef = { ts: 0 };

    const appendTrackPoint = (rawPt) => {
      const incomingEle = typeof rawPt.ele === 'number' && rawPt.ele !== 0 ? Math.round(rawPt.ele) : null;
      setCurrentUserGeoPos((prevPos) => ({
        lat: rawPt.lat,
        lng: rawPt.lng,
        ele: incomingEle ?? prevPos?.ele ?? 100,
      }));
      setGpsTrack((prev) => {
        const prevEle = prev.length > 0 ? prev[prev.length - 1].ele : null;
        const resolvedEle = incomingEle ?? prevEle ?? 100;
        const newPt = {
          lat: rawPt.lat,
          lng: rawPt.lng,
          ele: resolvedEle,
          ts: rawPt.ts || Date.now(),
        };

        if (incomingEle === null && Date.now() - lastTerrainLookupRef.ts > 20000) {
          lastTerrainLookupRef.ts = Date.now();
          fetchTerrainElevationMeters(rawPt.lat, rawPt.lng).then((demEle) => {
            if (typeof demEle === 'number') {
              setGpsTrack((cur) => {
                if (cur.length === 0) return cur;
                const copy = [...cur];
                copy[copy.length - 1] = { ...copy[copy.length - 1], ele: demEle };
                return copy;
              });
            }
          });
        }

        if (prev.length === 0) return [newPt];
        const last = prev[prev.length - 1];
        const movedKm = haversineKm(last, newPt);
        const timeDeltaMs = (newPt.ts || Date.now()) - (last.ts || 0);
        if (movedKm < 0.003 && timeDeltaMs < 15000) return prev;
        if (movedKm < 0.002) return prev;
        const next = [...prev, newPt];
        let totalKm = 0;
        let totalGain = 0;
        for (let i = 1; i < next.length; i++) {
          totalKm += haversineKm(next[i - 1], next[i]);
          const diffEle = (next[i].ele || 0) - (next[i - 1].ele || 0);
          if (diffEle > 0) totalGain += diffEle;
        }
        const displayDist = distUnit === 'mi' ? Number((totalKm * 0.621371).toFixed(2)) : Number(totalKm.toFixed(2));
        setHikingDistance(String(displayDist));
        if (totalGain > 0) {
          const displayEle = distUnit === 'mi' ? Math.round(totalGain * 3.28084) : Math.round(totalGain);
          setHikingElevation(String(displayEle));
        }
        return next;
      });
    };

    const snapCurrentPositionNow = () => {
      if (!navigator.geolocation) return;
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const rawAlt = pos.coords.altitude;
          appendTrackPoint({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            ele: typeof rawAlt === 'number' && rawAlt !== 0 ? Math.round(rawAlt) : null,
            ts: Date.now(),
          });
        },
        () => {},
        { enableHighAccuracy: true, maximumAge: 0, timeout: 8000 }
      );
    };

    const handleGpsVis = () => {
      if (document.visibilityState === 'visible') {
        syncGpsClock();
        snapCurrentPositionNow();
      }
    };
    document.addEventListener('visibilitychange', handleGpsVis);
    const secTimer = setInterval(syncGpsClock, 1000);

    let cancelled = false;
    let nativeCleanup = null;

    const setupTrackingSource = async () => {
      snapCurrentPositionNow();

      nativeCleanup = await startNativeBackgroundGpsWatch(
        (pt) => {
          if (!cancelled) appendTrackPoint(pt);
        },
        (statusMsg) => {
          if (!cancelled) setGpsStatusText(statusMsg);
        }
      );

      if (cancelled) {
        if (nativeCleanup && typeof nativeCleanup.remove === 'function') await nativeCleanup.remove();
        return;
      }

      if (!nativeCleanup && navigator.geolocation) {
        setGpsStatusText('실제 GPS 위성 신호 수신 중...');
        geoWatchIdRef.current = navigator.geolocation.watchPosition(
          (pos) => {
            const rawAlt = pos.coords.altitude;
            appendTrackPoint({
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
              ele: typeof rawAlt === 'number' && rawAlt !== 0 ? Math.round(rawAlt) : null,
              ts: Date.now(),
            });
          },
          () => {
            setGpsStatusText('위치 권한을 허용해 주시면 경로가 자동 기록됩니다.');
          },
          { enableHighAccuracy: true, maximumAge: 2000, timeout: 10000 }
        );
      }
    };

    setupTrackingSource();

    return () => {
      cancelled = true;
      clearInterval(secTimer);
      document.removeEventListener('visibilitychange', handleGpsVis);
      if (nativeCleanup && typeof nativeCleanup.remove === 'function') {
        nativeCleanup.remove();
      }
      if (geoWatchIdRef.current !== null && navigator.geolocation) { navigator.geolocation.clearWatch(geoWatchIdRef.current); geoWatchIdRef.current = null; }
      if (wakeLockRef.current) { wakeLockRef.current.release().catch(() => {}); wakeLockRef.current = null; }
    };
  }, [isGpsTracking, isGpsPaused, gpsStartEpochMs, gpsAccumulatedSec, distUnit]);

  const detectNearbyHikingLocations = (silent = false, centerOnly = false) => {
    if (!navigator.geolocation) {
      if (!silent) showToast('이 기기에서는 위치 서비스를 지원하지 않습니다.');
      return;
    }
    if (!centerOnly) setIsDetectingNearbyHiking(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const userPos = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          ele: pos.coords.altitude ? Math.round(pos.coords.altitude) : 95,
        };
        setCurrentUserGeoPos(userPos);

        if (!centerOnly) {
          const places = await findNearbyMountainsAndParks(pos.coords.latitude, pos.coords.longitude);
          setNearbyHikingPlaces(places);
          setIsDetectingNearbyHiking(false);
          if (places.length > 0) {
            if (!hikingCourse.trim()) {
              setHikingCourse(places[0].name);
              if (places[0].avgDist) setHikingDistance(String(fmtDist(places[0].avgDist, distUnit, false)));
              if (places[0].avgElev) setHikingElevation(String(fmtEle(places[0].avgElev, distUnit, false)));
            }
            if (!silent) showToast(`현재 위치 주변 산·공원 ${places.length}곳을 찾았습니다.`);
          } else if (!silent) {
            showToast('주변 산·공원 정보를 찾지 못했습니다.');
          }
        }
      },
      () => {
        if (!centerOnly) setIsDetectingNearbyHiking(false);
        if (!silent) showToast('위치 권한을 허용해 주시면 현재 위치를 표시할 수 있습니다.');
      },
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 30000 }
    );
  };

  useEffect(() => {
    if (activeTab === 'log' && ['hiking', 'running', 'cycling'].includes(logSport) && !editingWorkoutId) {
      if (!hasAutoDetectedNearbyRef.current) {
        hasAutoDetectedNearbyRef.current = true;
        detectNearbyHikingLocations(true, false);
      } else if (!currentUserGeoPos) {
        detectNearbyHikingLocations(true, true);
      }
    }
  }, [activeTab, logSport, editingWorkoutId]);

  useEffect(() => {
    let cancelled = false;
    const loc = logSport === 'golf' ? golfVenue : hikingCourse;
    const useSlot = (logSport === 'golf' && golfType === 'field') || (['hiking', 'running', 'cycling'].includes(logSport) && !isGpsTracking);
    const timer = setTimeout(async () => {
      const w = await fetchRealWeatherForLocation(loc, useSlot ? selectedDate : null, useSlot ? weatherTimeSlot : null);
      if (!cancelled) setOutdoorWeather(w);
    }, 400);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [logSport, golfType, golfVenue, hikingCourse, selectedDate, weatherTimeSlot, isGpsTracking]);

  const recentGolfVenues = useMemo(() => {
    const list = [];
    [...workouts].filter((w) => w.sport === 'golf' && w.golfType === golfType && w.venue).sort((a, b) => b.date.localeCompare(a.date)).forEach((w) => { if (!list.includes(w.venue)) list.push(w.venue); });
    return list;
  }, [workouts, golfType]);

  const recentSwimVenues = useMemo(() => {
    const list = [];
    [...workouts].filter((w) => w.sport === 'swimming' && w.venue).sort((a, b) => b.date.localeCompare(a.date)).forEach((w) => { if (!list.includes(w.venue)) list.push(w.venue); });
    return list;
  }, [workouts]);

  const recentHikingCourses = useMemo(() => {
    const list = [];
    [...workouts].filter((w) => ['hiking', 'running', 'cycling'].includes(w.sport) && w.course).sort((a, b) => b.date.localeCompare(a.date)).forEach((w) => { if (!list.includes(w.course)) list.push(w.course); });
    return list;
  }, [workouts]);

  const golfVenueSuggestions = useMemo(() => {
    const query = golfVenue.trim().toLowerCase();
    if (!query) return [];
    const targetType = golfType === 'range' ? 'range' : 'field';
    return GOLF_VENUE_DIRECTORY.filter((item) => item.type === targetType && (item.name.toLowerCase().includes(query) || item.region.toLowerCase().includes(query))).slice(0, 6);
  }, [golfVenue, golfType]);

  const swimVenueSuggestions = useMemo(() => {
    const query = swimVenue.trim().toLowerCase();
    if (!query) return [];
    return SWIMMING_VENUE_DIRECTORY.filter((item) => item.name.toLowerCase().includes(query) || item.region.toLowerCase().includes(query)).slice(0, 6);
  }, [swimVenue]);

  const hikingCourseSuggestions = useMemo(() => {
    const query = hikingCourse.trim().toLowerCase();
    if (!query) return [];
    return HIKING_COURSE_DIRECTORY.filter((item) => item.name.toLowerCase().includes(query) || item.region.toLowerCase().includes(query)).slice(0, 6);
  }, [hikingCourse]);

  const currentHikingGhost = useMemo(
    () => (logSport === 'hiking' ? getHikingGhostComparison(hikingCourse, workouts, editingWorkoutId, selectedDate) : null),
    [logSport, hikingCourse, workouts, editingWorkoutId, selectedDate]
  );

  const currentGolfGhost = useMemo(
    () => getGolfVenueGhostComparison(golfVenue, golfType, workouts, editingWorkoutId, selectedDate),
    [golfVenue, golfType, workouts, editingWorkoutId, selectedDate]
  );

  const currentHoleSummary = useMemo(() => summarizeHoleScores(golfHoleScores, golfHolePars), [golfHoleScores, golfHolePars]);

  const golfCompanionRecommendations = useMemo(
    () => getWeightedCompanionRecommendations('golf', workouts, golfCompanions),
    [workouts, golfCompanions]
  );

  const outdoorCompanionRecommendations = useMemo(
    () => getWeightedCompanionRecommendations(logSport, workouts, hikingCompanions),
    [logSport, workouts, hikingCompanions]
  );

  const buildEditSnapshotString = (overrideSport = logSport) => {
    if (overrideSport === 'fitness') {
      return JSON.stringify({
        date: selectedDate,
        routineName,
        duration: editFitnessDuration,
        startTime: editFitnessStartTime,
        endTime: editFitnessEndTime,
        exercises: fitnessExercises,
        memo: fitnessMemo,
      });
    }
    if (overrideSport === 'golf') {
      return JSON.stringify({
        date: selectedDate,
        golfType,
        venue: golfVenue,
        outCourse: golfOutCourse,
        inCourse: golfInCourse,
        duration: golfDuration,
        ballsCount: golfBallsCount,
        score: golfScore,
        holeScores: golfHoleScores,
        holePars: golfHolePars,
        companions: golfCompanions,
        memo: golfMemo,
      });
    }
    if (['hiking', 'running', 'cycling'].includes(overrideSport)) {
      return JSON.stringify({
        date: selectedDate,
        course: hikingCourse,
        duration: hikingDuration,
        distance: hikingDistance,
        elevation: hikingElevation,
        startTime: outdoorStartTimeInput,
        endTime: outdoorEndTimeInput,
        companions: hikingCompanions,
        memo: hikingMemo,
      });
    }
    return JSON.stringify({
      date: selectedDate,
      venue: swimVenue,
      poolLength: swimPoolLength,
      laps: swimLaps,
      distance: swimDistance,
      duration: swimDuration,
      startTime: swimStartTimeInput,
      endTime: swimEndTimeInput,
      strokes: swimStrokes,
      memo: swimMemo,
    });
  };

  const hasUnsavedEditChanges = () => {
    if (!editingWorkoutId) return false;
    if (!editSnapshotRef.current) return true;
    return buildEditSnapshotString(logSport) !== editSnapshotRef.current;
  };

  const attemptLeaveEditMode = (proceedFn) => {
    if (!editingWorkoutId || !hasUnsavedEditChanges()) {
      proceedFn();
      return;
    }
    setPendingLeaveAction(() => proceedFn);
  };

  const liveHikingPaceStats = useMemo(() => {
    const inputDistVal = Number(hikingDistance) || 0;
    const distKm = distUnit === 'mi' ? inputDistVal / 0.621371 : inputDistVal;
    const hours = gpsElapsedSec / 3600;
    if (distKm <= 0.01 || gpsElapsedSec <= 5) {
      return { speedKmh: fmtSpeed(0, distUnit), paceText: `0'00"/${distUnit}` };
    }
    const speed = distKm / hours;
    return {
      speedKmh: fmtSpeed(speed, distUnit),
      paceText: formatPacePerKm(gpsElapsedSec / 60, distKm, distUnit),
    };
  }, [hikingDistance, gpsElapsedSec, distUnit]);

  const handleUpdateHoleScore = (holeIdx, val) => {
    const next = [...golfHoleScores];
    next[holeIdx] = val;
    setGolfHoleScores(next);
    const sum = summarizeHoleScores(next, golfHolePars);
    if (sum && sum.total > 0) {
      setGolfScore(String(sum.total));
    }
  };

  const handleUpdateHolePar = (holeIdx, nextPar) => {
    const next = [...golfHolePars];
    next[holeIdx] = nextPar;
    setGolfHolePars(next);
  };

  const applyScannedPlayerSelection = (idx, playersList, parsArr) => {
    const chosen = playersList[idx];
    if (!chosen) return;
    setSelectedScannedPlayerIdx(idx);

    const normalized = Array(18)
      .fill('')
      .map((_, hIdx) => (Number(chosen.holeScores?.[hIdx]) > 0 ? String(Number(chosen.holeScores[hIdx])) : ''));
    setGolfHoleScores(normalized);
    if (normalized.some((v) => v !== '')) {
      setIsHoleInputExpanded(true);
    }

    const sum = summarizeHoleScores(normalized, parsArr);
    if (sum && sum.total > 0) setGolfScore(String(sum.total));
    else if (Number(chosen.totalScore) > 0) setGolfScore(String(Number(chosen.totalScore)));

    const otherNames = playersList
      .filter((_, pIdx) => pIdx !== idx)
      .map((p) => (p.name || '').trim())
      .filter(Boolean);
    if (otherNames.length > 0) {
      setGolfCompanions(otherNames);
    }
  };

  const handleSmartScoreFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (smartScoreAbortRef.current) {
      smartScoreAbortRef.current.abort();
    }
    const controller = new AbortController();
    smartScoreAbortRef.current = controller;
    setIsSmartScoreScanning(true);
    try {
      const { base64Data, mimeType } = await optimizeImageFileForAi(file);
      if (controller.signal.aborted) return;
      const parsed = await analyzeSmartScoreImageWithGemini(base64Data, mimeType, controller.signal);
      if (controller.signal.aborted || parsed?.__aborted) return;
      if (parsed) {
        if (parsed.venue) setGolfVenue(parsed.venue);
        if (parsed.outCourse) setGolfOutCourse(parsed.outCourse);
        if (parsed.inCourse) setGolfInCourse(parsed.inCourse);
        if (parsed.outCourse || parsed.inCourse) setIsCourseInputExpanded(true);
        if (parsed.date && /^\d{4}-\d{2}-\d{2}$/.test(parsed.date)) setSelectedDate(parsed.date);

        const parsedPars = Array.isArray(parsed.holePars) && parsed.holePars.length === 18
          ? parsed.holePars.map((p, idx) => ([3, 4, 5].includes(Number(p)) ? Number(p) : DEFAULT_PAR_18[idx]))
          : [...DEFAULT_PAR_18];
        setGolfHolePars(parsedPars);

        const rawPlayers = Array.isArray(parsed.players) && parsed.players.length > 0
          ? parsed.players
          : [
              {
                name: currentAccountName,
                totalScore: Number(parsed.totalScore) || 0,
                holeScores: Array.isArray(parsed.holeScores) ? parsed.holeScores : [],
              },
            ];

        setScannedPlayers(rawPlayers);

        const myNameClean = currentAccountName.trim().toLowerCase();
        let matchedIdx = rawPlayers.findIndex((p) => {
          const pn = (p.name || '').trim().toLowerCase();
          return pn && myNameClean && myNameClean !== '게스트' && (pn === myNameClean || pn.includes(myNameClean) || myNameClean.includes(pn));
        });
        const isAutoMatched = matchedIdx >= 0;
        if (matchedIdx < 0) matchedIdx = 0;

        applyScannedPlayerSelection(matchedIdx, rawPlayers, parsedPars);

        if (rawPlayers.length > 1 && !isAutoMatched) {
          showToast(`${rawPlayers.length}명 스코어 인식 완료! 아래에서 본인 이름을 선택해 주세요.`);
        } else {
          showToast('스코어 카드를 인식해 골프장·코스·내 스코어를 채웠습니다!');
        }
      } else {
        showToast('스코어카드를 읽지 못했습니다. 선명한 사진으로 다시 시도해 주세요.');
      }
    } catch {
      if (!controller.signal.aborted) {
        showToast('스코어카드 분석 중 오류가 발생했습니다.');
      }
    } finally {
      if (smartScoreAbortRef.current === controller) {
        smartScoreAbortRef.current = null;
        setIsSmartScoreScanning(false);
      }
      if (smartScoreFileRef.current) smartScoreFileRef.current.value = '';
    }
  };

  const handleCancelSmartScoreScan = () => {
    if (smartScoreAbortRef.current) {
      smartScoreAbortRef.current.abort();
      smartScoreAbortRef.current = null;
    }
    setIsSmartScoreScanning(false);
    if (smartScoreFileRef.current) smartScoreFileRef.current.value = '';
    showToast('스코어카드 인식을 취소했습니다.');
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
    const prevSport = logSport;
    setLogSport(sport);
    if (!editingWorkoutId) {
      const isPrevOutdoor = ['hiking', 'running', 'cycling'].includes(prevSport);
      const isNextOutdoor = ['hiking', 'running', 'cycling'].includes(sport);
      if (isPrevOutdoor && isNextOutdoor && prevSport !== sport && !isGpsTracking) {
        setHikingMemo('');
        setHikingCompanions([]);
        setHikingCompanionInput('');
        setOutdoorStartTimeInput('');
        setOutdoorEndTimeInput('');
        setIsOutdoorTimeExpanded(false);
        setIsOutdoorTimeMenuOpen(false);
        setHikingDuration('60');
        setHikingDistance(distUnit === 'mi' ? '3.1' : '5.0');
        setHikingElevation(distUnit === 'mi' ? '490' : '150');
      }
      if (sport === 'golf') {
        const recent = [...workouts].filter((w) => w.sport === 'golf' && w.golfType === golfType && w.venue).sort((a, b) => b.date.localeCompare(a.date))[0];
        if (recent) setGolfVenue(recent.venue);
      } else if (isNextOutdoor) {
        const recent = [...workouts].filter((w) => w.sport === sport && w.course).sort((a, b) => b.date.localeCompare(a.date))[0];
        if (recent) setHikingCourse(recent.course);
        else setHikingCourse('');
      } else if (sport === 'swimming') {
        const recent = [...workouts].filter((w) => w.sport === 'swimming' && w.venue).sort((a, b) => b.date.localeCompare(a.date))[0];
        if (recent) setSwimVenue(recent.venue);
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
      setGpsTrack([]);
      setGpsAccumulatedSec(0);
      setGpsStartEpochMs(Date.now());
      setGpsElapsedSec(0);
      setIsGpsPaused(false);
      setGpsStartTime(getCurrentHHMM());
      setIsGpsTracking(true);
      showToast(`${SPORT_META[logSport]?.label || 'GPS'} 경로 트래킹을 시작합니다.`);
    } else {
      const totalSec = gpsStartEpochMs
        ? gpsAccumulatedSec + Math.floor((Date.now() - gpsStartEpochMs) / 1000)
        : gpsAccumulatedSec;
      setIsGpsTracking(false);
      setIsGpsPaused(false);
      setGpsStartEpochMs(null);
      setGpsAccumulatedSec(totalSec);
      setGpsElapsedSec(totalSec);
      const mins = Math.max(1, Math.round(totalSec / 60));
      setHikingDuration(String(mins));
      setGpsStatusText('');
      showToast(`트래킹이 종료되어 소요 시간(${mins}분)과 거리가 반영되었습니다.`);
    }
  };

  const handlePauseResumeGpsTracking = () => {
    if (!isGpsTracking) return;
    if (!isGpsPaused) {
      const acc = gpsStartEpochMs
        ? gpsAccumulatedSec + Math.floor((Date.now() - gpsStartEpochMs) / 1000)
        : gpsAccumulatedSec;
      setGpsAccumulatedSec(acc);
      setGpsStartEpochMs(null);
      setGpsElapsedSec(acc);
      setIsGpsPaused(true);
      setGpsStatusText('트래킹 일시정지 중...');
      showToast('트래킹을 일시정지했습니다.');
    } else {
      setGpsStartEpochMs(Date.now());
      setIsGpsPaused(false);
      setGpsStatusText('실제 GPS 위성 신호 수신 중...');
      showToast('트래킹을 다시 재개합니다.');
    }
  };

  const handleSelectSwimPoolLength = (len) => {
    setSwimPoolLength(len);
    const lapsNum = Number(swimLaps) || 0;
    if (len > 0 && lapsNum > 0) {
      setSwimDistance(String(len * lapsNum));
    }
  };

  const handleChangeSwimLaps = (val) => {
    setSwimLaps(val);
    const lapsNum = Number(val) || 0;
    if (swimPoolLength > 0 && lapsNum > 0) {
      setSwimDistance(String(swimPoolLength * lapsNum));
    }
  };

  const handleChangeSwimDistance = (val) => {
    setSwimDistance(val);
    const distNum = Number(val) || 0;
    if (swimPoolLength > 0 && distNum > 0) {
      setSwimLaps(String(Math.round(distNum / swimPoolLength)));
    }
  };

  const handleToggleSwimStroke = (stroke) => {
    setSwimStrokes((prev) => {
      const exists = prev.includes(stroke);
      if (exists && prev.length <= 1) {
        showToast('최소 1개 이상의 영법을 선택해 주세요.');
        return prev;
      }
      return exists ? prev.filter((s) => s !== stroke) : [...prev, stroke];
    });
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault(); setAuthError(''); setAuthLoading(true);
    try {
      const email = authEmail.trim(); const pw = authPassword.trim();
      if (authMode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, email, pw);
        const displayName = authName.trim() || email.split('@')[0];
        await updateProfile(cred.user, { displayName });
        setAvatarPref({ colorId: 'blue', symbol: '' });
        showToast(`${displayName}님, 클라우드 계정이 생성되었습니다!`);
      } else {
        const cred = await signInWithEmailAndPassword(auth, email, pw);
        setAvatarPref({ colorId: 'blue', symbol: '' });
        showToast(`${cred.user.displayName || email.split('@')[0]}님, 클라우드 데이터가 동기화되었습니다!`);
      }
      const [ty, tm] = TODAY_STR.split('-').map(Number);
      setSelectedDate(TODAY_STR);
      setCurrentMonth({ year: ty, month: tm });
      setAuthEmail(''); setAuthPassword(''); setAuthName(''); setShowAuthModal(false);
    } catch { setAuthError('이메일 또는 비밀번호를 확인해 주세요. (비밀번호 6자 이상)'); }
    finally { setAuthLoading(false); }
  };

  const handleSwitchToGuestDemo = async () => {
    setAuthError(''); setAuthLoading(true); setAccountConfirmAction(null);
    try {
      await signOut(auth);
      setAvatarPref(DEFAULT_GUEST_AVATAR);
      const [ty, tm] = TODAY_STR.split('-').map(Number);
      setSelectedDate(TODAY_STR);
      setCurrentMonth({ year: ty, month: tm });
      setShowAuthModal(false);
      showToast('로그아웃되었습니다.');
      signInAnonymously(auth).catch(() => {});
    } catch {
      setShowAuthModal(false);
    } finally {
      setAuthLoading(false);
    }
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

  const handleDeleteSportWorkouts = async (targetSportId) => {
    if (!firebaseUser || !targetSportId) return;
    setAccountActionLoading(true);
    setAuthError('');
    try {
      const uid = firebaseUser.uid;
      const targetIds = workouts.filter((w) => w.sport === targetSportId).map((w) => w.id);
      if (targetIds.length > 0) {
        const batch = writeBatch(db);
        targetIds.forEach((wId) => {
          batch.delete(doc(db, 'artifacts', appId, 'users', uid, 'workouts', wId));
        });
        await batch.commit();
      }
      setWorkouts((prev) => prev.filter((w) => w.sport !== targetSportId));
      setAccountConfirmAction(null);
      setDeleteSportTarget(null);
      setDeleteSportStep(1);
      showToast(`'${SPORT_META[targetSportId]?.label || targetSportId}' 기록 ${targetIds.length}건이 모두 삭제되었습니다.`);
    } catch {
      setAuthError('개별 운동 기록 삭제 중 오류가 발생했습니다.');
    } finally {
      setAccountActionLoading(false);
    }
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
      cells.push({
        day: d,
        dateStr,
        workouts: workouts.filter((w) => w.date === dateStr && enabledSports.includes(w.sport)),
      });
    }
    return cells;
  }, [currentMonth, workouts, enabledSports]);

  const selectedDayWorkouts = useMemo(() => {
    const getCreatedOrder = (w) => {
      const m = String(w.id || '').match(/^w-(\d+)/);
      return m ? Number(m[1]) : 0;
    };
    return workouts
      .filter((w) => w.date === selectedDate && enabledSports.includes(w.sport))
      .sort((a, b) => {
        const timeA = a.endTime || a.startTime || '';
        const timeB = b.endTime || b.startTime || '';
        if (timeA && timeB && timeA !== timeB) return timeB.localeCompare(timeA);
        const orderDiff = getCreatedOrder(b) - getCreatedOrder(a);
        if (orderDiff !== 0) return orderDiff;
        return String(b.id).localeCompare(String(a.id));
      });
  }, [workouts, selectedDate, enabledSports]);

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
      try { await deleteDoc(doc(db, 'artifacts', appId, 'users', firebaseUser.uid, 'routines', routineId)); } catch {}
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
    if (activeRoutineId === renameTargetRoutineId) setRoutineName(trimmed);
    setIsRenameRoutineModalOpen(false);
    setRenameTargetRoutineId(null);
    if (firebaseUser) {
      try { await setDoc(doc(db, 'artifacts', appId, 'users', firebaseUser.uid, 'routines', renameTargetRoutineId), updatedObj); } catch {}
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
    if (replaceOnNext) setNumpadTarget((prev) => (prev ? { ...prev, replaceOnNext: false } : null));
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

  const getTimePickerCurrentHHMM = () => {
    if (!timePickerTarget) return getCurrentHHMM();
    const { scope, field } = timePickerTarget;
    let raw = '';
    if (scope === 'fitnessEdit') raw = field === 'start' ? editFitnessStartTime : editFitnessEndTime;
    else if (scope === 'outdoor') raw = field === 'start' ? outdoorStartTimeInput : outdoorEndTimeInput;
    else if (scope === 'swim') raw = field === 'start' ? swimStartTimeInput : swimEndTimeInput;
    return raw && raw.includes(':') ? raw : getCurrentHHMM();
  };

  const applyTimeChangeWithPriority = (scope, field, nextHHMM) => {
    if (scope === 'fitnessEdit') {
      const nextStart = field === 'start' ? nextHHMM : editFitnessStartTime;
      const nextEnd = field === 'end' ? nextHHMM : editFitnessEndTime;
      const prevFlags = timeInteractionLog.fitnessEdit;
      const startEdited = field === 'start' ? true : prevFlags.startEdited;
      const endEdited = field === 'end' ? true : prevFlags.endEdited;
      const durNum = Math.max(1, Number(editFitnessDuration) || 45);

      if (field === 'start') {
        setEditFitnessStartTime(nextStart);
        if (nextStart && nextEnd && startEdited && endEdited) {
          const diff = diffMinutesBetweenHHMM(nextStart, nextEnd);
          if (diff) setEditFitnessDuration(String(diff));
        } else if (nextStart) {
          setEditFitnessEndTime(addMinutesToHHMM(nextStart, durNum));
        }
      } else {
        setEditFitnessEndTime(nextEnd);
        if (nextStart && nextEnd && startEdited && endEdited) {
          const diff = diffMinutesBetweenHHMM(nextStart, nextEnd);
          if (diff) setEditFitnessDuration(String(diff));
        } else if (nextEnd) {
          setEditFitnessStartTime(addMinutesToHHMM(nextEnd, -durNum));
        }
      }
      setTimeInteractionLog((prev) => ({
        ...prev,
        fitnessEdit: { startEdited, endEdited },
      }));
    } else if (scope === 'outdoor') {
      const nextStart = field === 'start' ? nextHHMM : outdoorStartTimeInput;
      const nextEnd = field === 'end' ? nextHHMM : outdoorEndTimeInput;
      const prevFlags = timeInteractionLog.outdoor;
      const startEdited = field === 'start' ? true : prevFlags.startEdited;
      const endEdited = field === 'end' ? true : prevFlags.endEdited;
      const durNum = Math.max(1, Number(hikingDuration) || 60);

      if (field === 'start') {
        setOutdoorStartTimeInput(nextStart);
        if (nextStart && nextEnd && startEdited && endEdited) {
          const diff = diffMinutesBetweenHHMM(nextStart, nextEnd);
          if (diff) setHikingDuration(String(diff));
        } else if (nextStart) {
          setOutdoorEndTimeInput(addMinutesToHHMM(nextStart, durNum));
        }
      } else {
        setOutdoorEndTimeInput(nextEnd);
        if (nextStart && nextEnd && startEdited && endEdited) {
          const diff = diffMinutesBetweenHHMM(nextStart, nextEnd);
          if (diff) setHikingDuration(String(diff));
        } else if (nextEnd) {
          setOutdoorStartTimeInput(addMinutesToHHMM(nextEnd, -durNum));
        }
      }
      setTimeInteractionLog((prev) => ({
        ...prev,
        outdoor: { startEdited, endEdited },
      }));
    } else if (scope === 'swim') {
      const nextStart = field === 'start' ? nextHHMM : swimStartTimeInput;
      const nextEnd = field === 'end' ? nextHHMM : swimEndTimeInput;
      const prevFlags = timeInteractionLog.swim;
      const startEdited = field === 'start' ? true : prevFlags.startEdited;
      const endEdited = field === 'end' ? true : prevFlags.endEdited;
      const durNum = Math.max(1, Number(swimDuration) || 45);

      if (field === 'start') {
        setSwimStartTimeInput(nextStart);
        if (nextStart && nextEnd && startEdited && endEdited) {
          const diff = diffMinutesBetweenHHMM(nextStart, nextEnd);
          if (diff) setSwimDuration(String(diff));
        } else if (nextStart) {
          setSwimEndTimeInput(addMinutesToHHMM(nextStart, durNum));
        }
      } else {
        setSwimEndTimeInput(nextEnd);
        if (nextStart && nextEnd && startEdited && endEdited) {
          const diff = diffMinutesBetweenHHMM(nextStart, nextEnd);
          if (diff) setSwimDuration(String(diff));
        } else if (nextEnd) {
          setSwimStartTimeInput(addMinutesToHHMM(nextEnd, -durNum));
        }
      }
      setTimeInteractionLog((prev) => ({
        ...prev,
        swim: { startEdited, endEdited },
      }));
    }
  };

  const applyTimePickerSelection = (nextHHMM) => {
    if (!timePickerTarget) return;
    const { scope, field } = timePickerTarget;
    setTimeTextDrafts((prev) => {
      const copy = { ...prev };
      delete copy[`${scope}-${field}`];
      return copy;
    });
    applyTimeChangeWithPriority(scope, field, nextHHMM);
  };

  const normalizeTypedTimeToHHMM = (rawInput) => {
    const digits = String(rawInput || '').replace(/\D/g, '');
    if (digits.length < 3) return null;
    let h = 0;
    let m = 0;
    if (digits.length === 3) {
      h = Number(digits.slice(0, 1));
      m = Number(digits.slice(1, 3));
    } else {
      h = Number(digits.slice(0, 2));
      m = Number(digits.slice(2, 4));
    }
    if (Number.isNaN(h) || Number.isNaN(m) || h > 23 || m > 59) return null;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };

  const applyDirectTimeValue = (scope, field, nextHHMM) => {
    applyTimeChangeWithPriority(scope, field, nextHHMM);
  };

  const renderDirectTimeInputBox = (scope, field, currentHHMM, pickerLabel, accentHex = '#2563EB') => {
    const key = `${scope}-${field}`;
    const hasDraft = Object.prototype.hasOwnProperty.call(timeTextDrafts, key);
    const displayVal = hasDraft ? timeTextDrafts[key] : currentHHMM || '';

    const commitDraft = (rawText) => {
      const trimmed = String(rawText || '').trim();
      setTimeTextDrafts((prev) => {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
      if (!trimmed) {
        applyDirectTimeValue(scope, field, '');
        return;
      }
      const parsed = normalizeTypedTimeToHHMM(trimmed);
      if (parsed) {
        applyDirectTimeValue(scope, field, parsed);
      }
    };

    return (
      <div className={`w-full h-9 min-h-[36px] rounded-xl border px-2 flex items-center justify-between gap-1 ${inputCls}`}>
        <input
          type="text"
          inputMode="numeric"
          value={displayVal}
          placeholder="09:00"
          onChange={(e) => {
            const v = e.target.value;
            setTimeTextDrafts((prev) => ({ ...prev, [key]: v }));
            const parsed = normalizeTypedTimeToHHMM(v);
            if (parsed && v.replace(/\D/g, '').length === 4) {
              applyDirectTimeValue(scope, field, parsed);
            }
          }}
          onBlur={(e) => commitDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              commitDraft(e.currentTarget.value);
              e.currentTarget.blur();
            }
          }}
          className="min-w-0 flex-1 bg-transparent text-xs font-extrabold tabular-nums focus:outline-none"
        />
        <button
          type="button"
          onClick={() => setTimePickerTarget({ scope, field, label: pickerLabel })}
          aria-label={`${pickerLabel} 선택기 열기`}
          className="p-1 rounded-lg hover:bg-slate-500/15 shrink-0 transition"
        >
          <Clock style={{ color: accentHex }} className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  };

  const handleToggleSetComplete = (exIdx, setIdx) => {
    const targetSet = fitnessExercises[exIdx]?.sets?.[setIdx];
    if (!targetSet) return;
    const willBeCompleted = !targetSet.completed;

    setFitnessExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s, si) => (si === setIdx ? { ...s, completed: willBeCompleted } : s)),
        };
      })
    );

    if (willBeCompleted) {
      if (!workoutStartTime) setWorkoutStartTime(getCurrentHHMM());
      if (!workoutStartEpochMs) setWorkoutStartEpochMs(Date.now());
      if (restTimerEnabled) {
        setRestRemainingSec(restDurationSec);
        setRestEndEpochMs(Date.now() + restDurationSec * 1000);
        setIsRestRunning(true);
      }
    }
  };

  const handleToggleAllSetsComplete = () => {
    const allCompleted =
      fitnessExercises.length > 0 &&
      fitnessExercises.every((ex) => (ex.sets || []).length > 0 && (ex.sets || []).every((s) => s.completed));
    const nextState = !allCompleted;

    setFitnessExercises((prev) =>
      prev.map((ex) => ({
        ...ex,
        sets: (ex.sets || []).map((s) => ({ ...s, completed: nextState })),
      }))
    );

    if (nextState) {
      if (!workoutStartTime) setWorkoutStartTime(getCurrentHHMM());
      if (!workoutStartEpochMs) setWorkoutStartEpochMs(Date.now());
      showToast('모든 세트를 완료 체크했습니다.');
    } else {
      showToast('모든 세트 체크를 해제했습니다.');
    }
  };

  const currentFitnessSummary = useMemo(() => {
    let totalVolume = 0;
    let totalCardioMin = 0;
    let totalSets = 0;
    let completedSets = 0;
    fitnessExercises.forEach((ex) => {
      (ex.sets || []).forEach((s) => {
        totalSets += 1;
        if (s.completed) completedSets += 1;
        if (ex.type === 'weight') {
          totalVolume += (Number(s.weight) || 0) * (Number(s.reps) || 0);
        } else {
          totalCardioMin += Number(s.minutes) || 0;
        }
      });
    });
    return { totalVolume, totalCardioMin, totalSets, completedSets };
  }, [fitnessExercises]);

  const formatSeconds = (sec) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

  const resetFitnessInputState = (targetDateStr = selectedDate) => {
    fitnessScrollYRef.current = 0;
    setWorkoutStartTime(null);
    setWorkoutStartEpochMs(null);
    setWorkoutAccumulatedSec(0);
    setWorkoutElapsedSec(0);
    setRestEndEpochMs(null);
    setRestRemainingSec(0);
    setIsRestRunning(false);
    setIsWorkoutTimePopupOpen(false);
    setIsRestConfigPopupOpen(false);

    const targetRt = routines.find((r) => r.id === activeRoutineId) || routines[0];
    if (targetRt) {
      setActiveRoutineId(targetRt.id);
      setRoutineName(targetRt.name);
      setFitnessExercises(
        targetRt.exerciseIds.map((exId) => {
          const meta = EXERCISE_LIBRARY.find((e) => e.id === exId) || EXERCISE_LIBRARY[0];
          const prevStats = getPreviousExerciseStats(exId, workouts, targetDateStr);
          return {
            ...meta,
            sets: prevStats
              ? prevStats.sets
              : meta.type === 'weight'
              ? [
                  { id: `s-${Date.now()}-${exId}-1`, weight: 40, reps: 12, completed: false },
                  { id: `s-${Date.now()}-${exId}-2`, weight: 45, reps: 10, completed: false },
                  { id: `s-${Date.now()}-${exId}-3`, weight: 45, reps: 10, completed: false },
                ]
              : [{ id: `s-${Date.now()}-${exId}-1`, minutes: 20, completed: false }],
          };
        })
      );
    } else {
      setFitnessExercises(buildDefaultFitnessExercises());
    }
    setFitnessMemo('');
    setEditFitnessDuration('45');
    setEditFitnessStartTime('');
    setEditFitnessEndTime('');
  };

  const resetGolfInputState = () => {
    if (smartScoreAbortRef.current) {
      smartScoreAbortRef.current.abort();
      smartScoreAbortRef.current = null;
    }
    setIsSmartScoreScanning(false);
    const rangeDefaults = getInitialRangeDefaults();
    setGolfVenue('');
    setGolfOutCourse('');
    setGolfInCourse('');
    setIsCourseInputExpanded(false);
    setIsVenueMenuOpen(false);
    setGolfDuration(rangeDefaults.duration);
    setGolfBallsCount(rangeDefaults.ballsCount);
    setGolfScore('');
    setGolfHoleScores(Array(18).fill(''));
    setGolfHolePars([...DEFAULT_PAR_18]);
    setScannedPlayers([]);
    setSelectedScannedPlayerIdx(0);
    setIsHoleInputExpanded(false);
    setIsScoreMenuOpen(false);
    setGolfCompanions([]);
    setCompanionInput('');
    setGolfMemo('');
  };

  const resetOutdoorInputState = () => {
    setIsGpsTracking(false);
    setIsGpsPaused(false);
    setGpsTrack([]);
    setGpsStartEpochMs(null);
    setGpsAccumulatedSec(0);
    setGpsElapsedSec(0);
    setGpsStartTime(null);
    setGpsStatusText('');
    setHikingCourse('');
    setHikingDuration('60');
    setHikingDistance(distUnit === 'mi' ? '3.1' : '5.0');
    setHikingElevation(distUnit === 'mi' ? '490' : '150');
    setOutdoorStartTimeInput('');
    setOutdoorEndTimeInput('');
    setIsOutdoorTimeMenuOpen(false);
    setIsOutdoorTimeExpanded(false);
    setHikingCompanions([]);
    setHikingCompanionInput('');
    setHikingMemo('');
  };

  const resetSwimInputState = () => {
    setSwimVenue('');
    setSwimPoolLength(25);
    setSwimLaps('20');
    setSwimDistance('500');
    setSwimDuration('45');
    setSwimStartTimeInput('');
    setSwimEndTimeInput('');
    setIsSwimTimeMenuOpen(false);
    setIsSwimTimeExpanded(false);
    setSwimStrokes(['자유수영']);
    setSwimMemo('');
  };

  const resetSportInputState = (sportId, targetDateStr = selectedDate) => {
    setEditingWorkoutId(null);
    editSnapshotRef.current = null;
    if (sportId === 'fitness') {
      resetFitnessInputState(targetDateStr);
    } else if (sportId === 'golf') {
      resetGolfInputState();
    } else if (['hiking', 'running', 'cycling'].includes(sportId)) {
      resetOutdoorInputState();
    } else if (sportId === 'swimming') {
      resetSwimInputState();
    }
  };

  const resetFreshInputStates = (targetDateStr = selectedDate) => {
    setEditingWorkoutId(null);
    editSnapshotRef.current = null;
    resetFitnessInputState(targetDateStr);
    resetGolfInputState();
    resetOutdoorInputState();
    resetSwimInputState();
  };

  const isFitnessSessionInProgress = () =>
    Boolean(workoutStartTime) ||
    workoutElapsedSec > 0 ||
    fitnessExercises.some((ex) => (ex.sets || []).some((s) => s.completed));

  const handleStartNewLogForDate = (dateStr) => {
    attemptLeaveEditMode(() => {
      setSelectedDate(dateStr);
      if (isFitnessSessionInProgress()) {
        setEditingWorkoutId(null);
        editSnapshotRef.current = null;
        resetGolfInputState();
        resetOutdoorInputState();
        resetSwimInputState();
      } else {
        resetFreshInputStates(dateStr);
      }
      setActiveTab('log');
    });
  };

  const handleEditWorkout = (workout) => {
    setEditingWorkoutId(workout.id);
    setSelectedDate(workout.date);
    setLogSport(workout.sport);
    if (workout.sport === 'fitness') {
      const nextRtName = workout.routineName || '자유 루틴';
      const nextExs = (workout.exercises || []).map((ex) => ({ ...ex, sets: (ex.sets || []).map((s) => ({ ...s })) }));
      const nextMemo = workout.memo || '';
      const nextDur = String(workout.duration || 45);
      const nextStart = workout.startTime || '';
      const nextEnd = workout.endTime || '';
      setRoutineName(nextRtName);
      const matchedRt = routines.find((r) => r.name === workout.routineName);
      setActiveRoutineId(matchedRt ? matchedRt.id : null);
      setFitnessExercises(nextExs);
      setFitnessMemo(nextMemo);
      setEditFitnessDuration(nextDur);
      setEditFitnessStartTime(nextStart);
      setEditFitnessEndTime(nextEnd);
      setTimeInteractionLog((prev) => ({
        ...prev,
        fitnessEdit: { startEdited: false, endEdited: false },
      }));
      editSnapshotRef.current = JSON.stringify({
        date: workout.date,
        routineName: nextRtName,
        duration: nextDur,
        startTime: nextStart,
        endTime: nextEnd,
        exercises: nextExs,
        memo: nextMemo,
      });
    } else if (workout.sport === 'golf') {
      const gType = workout.golfType || 'field';
      const gVen = workout.venue || '';
      const gOut = workout.outCourse || '';
      const gIn = workout.inCourse || '';
      const gDur = workout.duration ? String(workout.duration) : '60';
      const gBalls = workout.ballsCount ? String(workout.ballsCount) : '150';
      const gSc = workout.score ? String(workout.score) : '';
      const gPars = Array.isArray(workout.holePars) && workout.holePars.length === 18
        ? workout.holePars.map((p, idx) => ([3, 4, 5].includes(Number(p)) ? Number(p) : DEFAULT_PAR_18[idx]))
        : [...DEFAULT_PAR_18];
      const hasHoles = Array.isArray(workout.holeScores) && workout.holeScores.length === 18 && workout.holeScores.some((v) => Number(v) > 0);
      const gHoles = hasHoles
        ? workout.holeScores.map((v) => (Number(v) > 0 ? String(v) : ''))
        : Array(18).fill('');
      const gComps = Array.isArray(workout.companions) ? workout.companions : [];
      const gMem = workout.memo || '';

      setGolfType(gType);
      setGolfVenue(gVen);
      setGolfOutCourse(gOut);
      setGolfInCourse(gIn);
      setIsCourseInputExpanded(Boolean(gOut || gIn));
      setIsVenueMenuOpen(false);
      setGolfDuration(gDur);
      setGolfBallsCount(gBalls);
      setGolfScore(gSc);
      setScannedPlayers([]);
      setGolfHolePars(gPars);
      setGolfHoleScores(gHoles);
      setIsHoleInputExpanded(hasHoles);
      setIsScoreMenuOpen(false);
      setGolfCompanions(gComps);
      setCompanionInput('');
      setGolfMemo(gMem);
      editSnapshotRef.current = JSON.stringify({
        date: workout.date,
        golfType: gType,
        venue: gVen,
        outCourse: gOut,
        inCourse: gIn,
        duration: gDur,
        ballsCount: gBalls,
        score: gSc,
        holeScores: gHoles,
        holePars: gPars,
        companions: gComps,
        memo: gMem,
      });
    } else if (['hiking', 'running', 'cycling'].includes(workout.sport)) {
      const hCourse = workout.course || '';
      const hDur = workout.duration ? String(workout.duration) : '60';
      const rawD = Number(workout.distance) || 0;
      const rawE = Number(workout.elevationGain) || 0;
      const hDist = distUnit === 'mi' ? String(Number((rawD * 0.621371).toFixed(2))) : String(rawD || 5.0);
      const hEle = distUnit === 'mi' ? String(Math.round(rawE * 3.28084)) : String(rawE || 150);
      const hComps = Array.isArray(workout.companions) ? workout.companions : [];
      const hStart = workout.startTime || '';
      const hEnd = workout.endTime || '';
      const hMem = workout.memo || '';

      setHikingCourse(hCourse);
      setHikingDuration(hDur);
      setHikingDistance(hDist);
      setHikingElevation(hEle);
      setHikingCompanions(hComps);
      setHikingCompanionInput('');
      setGpsStartTime(workout.startTime || null);
      setOutdoorStartTimeInput(hStart);
      setOutdoorEndTimeInput(hEnd);
      setIsOutdoorTimeMenuOpen(false);
      setIsOutdoorTimeExpanded(Boolean(hStart || hEnd));
      setTimeInteractionLog((prev) => ({
        ...prev,
        outdoor: { startEdited: false, endEdited: false },
      }));
      setGpsTrack(workout.gpsTrack || []);
      setHikingMemo(hMem);
      editSnapshotRef.current = JSON.stringify({
        date: workout.date,
        course: hCourse,
        duration: hDur,
        distance: hDist,
        elevation: hEle,
        startTime: hStart,
        endTime: hEnd,
        companions: hComps,
        memo: hMem,
      });
    } else if (workout.sport === 'swimming') {
      const sVen = workout.venue || '';
      const sPool = workout.poolLength !== undefined ? Number(workout.poolLength) : 25;
      const sLaps = workout.laps ? String(workout.laps) : '20';
      const sDist = workout.swimDistance ? String(workout.swimDistance) : '500';
      const sDur = workout.duration ? String(workout.duration) : '45';
      const sStart = workout.startTime || '';
      const sEnd = workout.endTime || '';
      const sStrokes = Array.isArray(workout.strokes) && workout.strokes.length > 0 ? workout.strokes : ['자유수영'];
      const sMem = workout.memo || '';

      setSwimVenue(sVen);
      setSwimPoolLength(sPool);
      setSwimLaps(sLaps);
      setSwimDistance(sDist);
      setSwimDuration(sDur);
      setSwimStartTimeInput(sStart);
      setSwimEndTimeInput(sEnd);
      setIsSwimTimeMenuOpen(false);
      setIsSwimTimeExpanded(Boolean(sStart || sEnd));
      setTimeInteractionLog((prev) => ({
        ...prev,
        swim: { startEdited: false, endEdited: false },
      }));
      setSwimStrokes(sStrokes);
      setSwimMemo(sMem);
      editSnapshotRef.current = JSON.stringify({
        date: workout.date,
        venue: sVen,
        poolLength: sPool,
        laps: sLaps,
        distance: sDist,
        duration: sDur,
        startTime: sStart,
        endTime: sEnd,
        strokes: sStrokes,
        memo: sMem,
      });
    }
    setActiveTab('log');
  };

  const handleCancelEditing = () => {
    attemptLeaveEditMode(() => {
      const targetSport = logSport;
      if (targetSport === 'fitness' && isFitnessSessionInProgress()) {
        setEditingWorkoutId(null);
        editSnapshotRef.current = null;
      } else {
        resetSportInputState(targetSport, selectedDate);
      }
      setActiveTab('calendar');
      showToast('수정을 취소했습니다.');
    });
  };

  const handleDeleteWorkout = async (id) => {
    setWorkouts((prev) => prev.filter((w) => w.id !== id));
    if (editingWorkoutId === id) {
      resetSportInputState(logSport, selectedDate);
    }
    if (firebaseUser) { try { await deleteDoc(doc(db, 'artifacts', appId, 'users', firebaseUser.uid, 'workouts', id)); } catch {} }
    showToast('운동 기록이 삭제되었습니다.');
  };

  const handleSaveWorkout = async () => {
    const recordId = editingWorkoutId || `w-${Date.now()}`;
    const existingWorkout = editingWorkoutId ? workouts.find((w) => w.id === editingWorkoutId) : null;
    let payload = null;
    let queryStartTime = null;
    let queryDuration = 45;

    if (logSport === 'fitness') {
      const calcMins = Math.max(1, Math.round(workoutElapsedSec / 60));
      const finalDuration = editingWorkoutId
        ? Math.max(1, Number(editFitnessDuration) || existingWorkout?.duration || 1)
        : calcMins;
      const startStr = editingWorkoutId
        ? (editFitnessStartTime.trim() || existingWorkout?.startTime || getCurrentHHMM())
        : (workoutStartTime || getCurrentHHMM());
      const endStr = editingWorkoutId
        ? (editFitnessEndTime.trim() || (editFitnessStartTime.trim() ? addMinutesToHHMM(editFitnessStartTime.trim(), finalDuration) : existingWorkout?.endTime || getCurrentHHMM()))
        : getCurrentHHMM();
      queryStartTime = startStr;
      queryDuration = finalDuration;
      payload = {
        id: recordId,
        date: selectedDate,
        sport: 'fitness',
        routineName: routineName || '자유 루틴',
        startTime: startStr,
        endTime: endStr,
        duration: finalDuration,
        exercises: fitnessExercises,
        memo: fitnessMemo.trim(),
      };
    } else if (logSport === 'golf') {
      const pendingComp = companionInput.trim();
      const finalCompanions = pendingComp && !golfCompanions.includes(pendingComp) ? [...golfCompanions, pendingComp] : golfCompanions;
      const parsedHoles = golfHoleScores.map((v) => Number(v) || 0);
      const hasAnyHole = (golfType === 'field' || golfType === 'screen') && parsedHoles.some((v) => v > 0);
      const cleanOut = golfOutCourse.trim();
      const cleanIn = golfInCourse.trim();
      const rangeDur = Number(golfDuration) || 60;
      const rangeBalls = Number(golfBallsCount) || 150;

      if (golfType === 'range') {
        try {
          localStorage.setItem(FITLOG_LAST_RANGE_KEY, JSON.stringify({ duration: rangeDur, ballsCount: rangeBalls }));
        } catch {}
      }

      const defaultSlotHour = TIME_SLOTS.find((s) => s.id === weatherTimeSlot)?.hour ?? 9;
      queryStartTime = existingWorkout?.startTime || (golfType === 'field' ? `${String(defaultSlotHour).padStart(2, '0')}:00` : null);
      queryDuration = golfType === 'field' ? 240 : golfType === 'screen' ? 90 : rangeDur;

      payload = {
        id: recordId,
        date: selectedDate,
        sport: 'golf',
        golfType,
        venue: golfVenue.trim() || (golfType === 'field' ? '골프장' : golfType === 'screen' ? '스크린 골프' : '골프 연습장'),
        ...(golfType === 'range'
          ? { duration: rangeDur, ballsCount: rangeBalls }
          : {
              score: Number(golfScore) || 0,
              companions: finalCompanions,
              ...(cleanOut ? { outCourse: cleanOut } : {}),
              ...(cleanIn ? { inCourse: cleanIn } : {}),
              ...(hasAnyHole ? { holeScores: parsedHoles, holePars: golfHolePars } : {}),
              ...(golfType === 'field' ? { weather: outdoorWeather } : {}),
            }),
        memo: golfMemo.trim(),
      };
    } else if (['hiking', 'running', 'cycling'].includes(logSport)) {
      const hDurationMins = Number(hikingDuration) || 0;
      const manualStart = outdoorStartTimeInput.trim();
      const manualEnd = outdoorEndTimeInput.trim();
      const hStartStr = manualStart || gpsStartTime || existingWorkout?.startTime || getCurrentHHMM();
      const hEndStr = manualEnd || addMinutesToHHMM(hStartStr, hDurationMins);
      const pendingHikingComp = hikingCompanionInput.trim();
      const finalHikingCompanions = pendingHikingComp && !hikingCompanions.includes(pendingHikingComp) ? [...hikingCompanions, pendingHikingComp] : hikingCompanions;
      queryStartTime = hStartStr;
      queryDuration = Math.max(10, hDurationMins);
      const defaultTitle = logSport === 'running' ? '러닝' : logSport === 'cycling' ? '사이클' : '하이킹';
      const inputDistVal = Number(hikingDistance) || 0;
      const inputEleVal = Number(hikingElevation) || 0;
      const savedDistKm = distUnit === 'mi' ? Number((inputDistVal / 0.621371).toFixed(2)) : inputDistVal;
      const savedEleM = distUnit === 'mi' ? Math.round(inputEleVal / 3.28084) : inputEleVal;
      payload = {
        id: recordId,
        date: selectedDate,
        sport: logSport,
        course: hikingCourse.trim() || defaultTitle,
        startTime: hStartStr,
        endTime: hEndStr,
        duration: hDurationMins,
        distance: savedDistKm,
        elevationGain: savedEleM,
        companions: finalHikingCompanions,
        weather: outdoorWeather,
        gpsTrack: gpsTrack.length > 1 ? gpsTrack : [],
        memo: hikingMemo.trim(),
      };
    } else if (logSport === 'swimming') {
      const sDur = Number(swimDuration) || 45;
      const sStart = swimStartTimeInput.trim();
      const sEnd = swimEndTimeInput.trim() || (sStart ? addMinutesToHHMM(sStart, sDur) : '');
      queryStartTime = sStart || existingWorkout?.startTime || null;
      queryDuration = Math.max(10, sDur);
      payload = {
        id: recordId,
        date: selectedDate,
        sport: 'swimming',
        venue: swimVenue.trim() || '수영장',
        poolLength: Number(swimPoolLength) || 0,
        laps: Number(swimLaps) || 0,
        swimDistance: Number(swimDistance) || 0,
        duration: sDur,
        ...(sStart ? { startTime: sStart } : {}),
        ...(sEnd ? { endTime: sEnd } : {}),
        strokes: swimStrokes.length > 0 ? swimStrokes : ['자유수영'],
        memo: swimMemo.trim(),
      };
    }

    if (payload) {
      let syncedWatchMetrics = existingWorkout?.watchMetrics || null;
      if (watchSyncPref.enabled) {
        setIsSyncingWatchData(true);
        try {
          const freshWatch = await fetchWatchMetricsForSession({
            sport: logSport,
            dateStr: selectedDate,
            startTime: queryStartTime,
            durationMins: queryDuration,
          });
          if (freshWatch) syncedWatchMetrics = freshWatch;
        } finally {
          setIsSyncingWatchData(false);
        }
      }
      if (syncedWatchMetrics) {
        payload.watchMetrics = syncedWatchMetrics;
      }

      const savedSport = logSport;
      setWorkouts((prev) => editingWorkoutId ? prev.map((w) => (w.id === editingWorkoutId ? payload : w)) : [payload, ...prev]);
      if (firebaseUser) { try { await setDoc(doc(db, 'artifacts', appId, 'users', firebaseUser.uid, 'workouts', recordId), payload); } catch {} }
      const wasEditing = Boolean(editingWorkoutId);
      resetSportInputState(savedSport, selectedDate);
      setActiveTab('calendar');
      if (syncedWatchMetrics) {
        showToast('운동 기록과 스마트 워치 데이터가 함께 저장되었습니다!');
      } else {
        showToast(wasEditing ? '운동 기록이 수정되었습니다.' : '오늘의 운동 기록이 저장되었습니다!');
      }
    }
  };

  // ============================================================================
  // 5-2. 통계 계산 (6종목 대응)
  // ============================================================================
  const periodRangeBounds = useMemo(() => {
    const toDateStr = (dt) => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    const [ty, tm, td] = TODAY_STR.split('-').map(Number);
    const todayObj = new Date(ty, tm - 1, td);
    if (statsPeriod === 'thisWeek') {
      const diffToMon = todayObj.getDay() === 0 ? -6 : 1 - todayObj.getDay();
      const mon = new Date(ty, tm - 1, td + diffToMon);
      const sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6);
      return { startStr: toDateStr(mon), endStr: toDateStr(sun), title: t.thisWeek };
    }
    if (statsPeriod === 'thisMonth') return { startStr: toDateStr(new Date(ty, tm - 1, 1)), endStr: toDateStr(new Date(ty, tm, 0)), title: `${ty}.${String(tm).padStart(2, '0')}` };
    if (customSubMode === 'week') {
      const diffToMon = todayObj.getDay() === 0 ? -6 : 1 - todayObj.getDay();
      const mon = new Date(ty, tm - 1, td + diffToMon + periodOffset * 7);
      const sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6);
      return { startStr: toDateStr(mon), endStr: toDateStr(sun), title: `${mon.getFullYear()}.${mon.getMonth() + 1} W${Math.ceil(mon.getDate() / 7)}` };
    }
    if (customSubMode === 'month') {
      const target = new Date(ty, tm - 1 + periodOffset, 1);
      return { startStr: toDateStr(target), endStr: toDateStr(new Date(target.getFullYear(), target.getMonth() + 1, 0)), title: `${target.getFullYear()}년 ${target.getMonth() + 1}월` };
    }
    if (customSubMode === 'year') {
      const targetYear = ty + periodOffset;
      return { startStr: `${targetYear}-01-01`, endStr: `${targetYear}-12-31`, title: `${targetYear}년` };
    }
    return { startStr: customStartDate <= customEndDate ? customStartDate : customEndDate, endStr: customStartDate <= customEndDate ? customEndDate : customStartDate, title: t.selectPeriod };
  }, [statsPeriod, customSubMode, periodOffset, customStartDate, customEndDate, t.thisWeek, t.selectPeriod]);

  const periodFilteredWorkouts = useMemo(
    () => workouts.filter((w) => enabledSports.includes(w.sport) && w.date >= periodRangeBounds.startStr && w.date <= periodRangeBounds.endStr),
    [workouts, enabledSports, periodRangeBounds]
  );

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
    const counts = { fitness: 0, golf: 0, hiking: 0, running: 0, cycling: 0, swimming: 0 };
    const weekdayCounts = [0, 0, 0, 0, 0, 0, 0];
    let fitnessVolSum = 0;
    const golfScores = [];
    let hikingDistSum = 0;
    let hikingMaxEle = 0;
    let runningDistSum = 0;
    let cyclingDistSum = 0;
    let swimmingDistSum = 0;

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
      } else if (w.sport === 'running') {
        runningDistSum += Number(w.distance) || 0;
      } else if (w.sport === 'cycling') {
        cyclingDistSum += Number(w.distance) || 0;
      } else if (w.sport === 'swimming') {
        swimmingDistSum += Number(w.swimDistance) || 0;
      }
    });

    const total = enabledSports.reduce((acc, sp) => acc + (counts[sp] || 0), 0) || 1;
    const pct = {};
    enabledSports.forEach((sp) => {
      pct[sp] = Math.round(((counts[sp] || 0) / total) * 100);
    });
    const lastEnabled = enabledSports[enabledSports.length - 1];
    if (lastEnabled && total > 0 && enabledSports.reduce((acc, sp) => acc + (counts[sp] || 0), 0) > 0) {
      const othersSum = enabledSports.slice(0, -1).reduce((acc, sp) => acc + (pct[sp] || 0), 0);
      pct[lastEnabled] = Math.max(0, 100 - othersSum);
    }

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
      runningDistSum: Number(runningDistSum.toFixed(1)),
      cyclingDistSum: Number(cyclingDistSum.toFixed(1)),
      swimmingDistSum,
    };
  }, [periodFilteredWorkouts, enabledSports]);

  const fitnessAnalytics = useMemo(() => {
    const fitnessWorkouts = periodFilteredWorkouts.filter((w) => w.sport === 'fitness');
    const partMap = new Map();
    const prMap = new Map();
    let totalCompletedSets = 0;
    let totalWeightVolume = 0;

    fitnessWorkouts.forEach((w) => {
      (w.exercises || []).forEach((ex) => {
        const part = ex.part || '기타';
        if (!partMap.has(part)) partMap.set(part, { part, sets: 0, volume: 0, minutes: 0 });
        const pEntry = partMap.get(part);

        (ex.sets || []).forEach((s) => {
          if (!s.completed) return;
          pEntry.sets += 1;
          totalCompletedSets += 1;

          if (ex.type === 'weight') {
            const wt = Number(s.weight) || 0;
            const rp = Number(s.reps) || 0;
            const vol = wt * rp;
            pEntry.volume += vol;
            totalWeightVolume += vol;

            if (wt > 0) {
              const est1RM = Math.round(wt * (1 + rp / 30));
              const prev = prMap.get(ex.id);
              if (!prev || est1RM > prev.est1RM || (est1RM === prev.est1RM && wt > prev.maxWeight)) {
                prMap.set(ex.id, {
                  id: ex.id,
                  name: ex.name,
                  part,
                  maxWeight: wt,
                  bestReps: rp,
                  est1RM,
                  date: w.date,
                });
              }
            }
          } else {
            pEntry.minutes += Number(s.minutes) || 0;
          }
        });
      });
    });

    const partBreakdown = [];
    BODY_PART_ORDER.forEach((p) => {
      if (partMap.has(p)) {
        partBreakdown.push(partMap.get(p));
        partMap.delete(p);
      }
    });
    partMap.forEach((v) => partBreakdown.push(v));

    const enrichedParts = partBreakdown.map((item) => ({
      ...item,
      setPct: totalCompletedSets > 0 ? Math.round((item.sets / totalCompletedSets) * 100) : 0,
    }));

    const topPRs = Array.from(prMap.values())
      .sort((a, b) => b.est1RM - a.est1RM)
      .slice(0, 6);

    return {
      sessionCount: fitnessWorkouts.length,
      totalCompletedSets,
      totalWeightVolume,
      partBreakdown: enrichedParts,
      topPRs,
    };
  }, [periodFilteredWorkouts]);

  const statsAchievementBadges = useMemo(() => {
    const periodLabel = periodRangeBounds.title;
    const sportList = statsSport === 'all' ? periodFilteredWorkouts : periodFilteredWorkouts.filter((w) => w.sport === statsSport);

    const uniqueSortedDates = Array.from(new Set(sportList.map((w) => w.date).filter(Boolean))).sort();
    let maxStreak = uniqueSortedDates.length > 0 ? 1 : 0;
    let curStreak = uniqueSortedDates.length > 0 ? 1 : 0;
    for (let i = 1; i < uniqueSortedDates.length; i++) {
      const [y0, m0, d0] = uniqueSortedDates[i - 1].split('-').map(Number);
      const [y1, m1, d1] = uniqueSortedDates[i].split('-').map(Number);
      const diffDays = Math.round((new Date(y1, m1 - 1, d1) - new Date(y0, m0 - 1, d0)) / 86400000);
      if (diffDays === 1) {
        curStreak += 1;
        if (curStreak > maxStreak) maxStreak = curStreak;
      } else {
        curStreak = 1;
      }
    }

    if (statsSport === 'all') {
      return [
        {
          icon: 'calendar',
          title: `${periodLabel} ${uniqueSortedDates.length}일 출석`,
          sub: sportList.length > 0 ? `총 ${sportList.length}회 운동 기록 달성` : '첫 운동을 기록해 보세요',
          tone: 'slate',
        },
        {
          icon: 'flame',
          title: maxStreak >= 2 ? `${maxStreak}일 연속 운동 중` : uniqueSortedDates.length === 1 ? '1일 운동 시작!' : '연속 기록 도전',
          sub: maxStreak >= 2 ? `${periodLabel} 최고 연속 스트릭` : '연속 출석으로 배지를 채워보세요',
          tone: 'amber',
        },
      ];
    }

    if (statsSport === 'fitness') {
      const vol = fitnessAnalytics.totalWeightVolume;
      const topPr = fitnessAnalytics.topPRs[0];
      return [
        {
          icon: 'trophy',
          title: `${periodLabel} ${fmtWeight(vol, weightUnit)}`,
          sub: `${fitnessAnalytics.sessionCount}회 완료`,
          tone: 'blue',
        },
        {
          icon: 'flame',
          title: topPr ? `최고 1RM ${fmtWeight(topPr.est1RM, weightUnit)}` : `${maxStreak}일 연속 득근`,
          sub: topPr ? `${topPr.name}` : `${periodLabel} 헬스 출석 ${uniqueSortedDates.length}일`,
          tone: 'blue',
        },
      ];
    }

    if (statsSport === 'golf') {
      const rounds = sportList.filter((w) => (w.golfType === 'field' || w.golfType === 'screen') && Number(w.score) > 0);
      const ranges = sportList.filter((w) => w.golfType === 'range');
      const best = rounds.length > 0 ? Math.min(...rounds.map((r) => Number(r.score))) : null;
      const avg = rounds.length > 0 ? Number((rounds.reduce((a, b) => a + Number(b.score), 0) / rounds.length).toFixed(1)) : null;
      const totalBalls = ranges.reduce((a, b) => a + (Number(b.ballsCount) || 0), 0);
      return [
        {
          icon: 'trophy',
          title: best !== null ? `${periodLabel} 최저 ${best}타` : `${periodLabel} 연습 ${ranges.length}회`,
          sub: best !== null ? `${formatScoreRelativeToPar(best, 72)}` : `누적 ${totalBalls.toLocaleString()}구 연습`,
          tone: 'emerald',
        },
        {
          icon: 'flame',
          title: avg !== null ? `평균 ${avg}타 (${rounds.length}R)` : `${uniqueSortedDates.length}일 골프 출석`,
          sub: avg !== null ? `${periodLabel} 기준 평균 스코어` : '라운드를 기록해 보세요',
          tone: 'emerald',
        },
      ];
    }

    if (statsSport === 'running') {
      const dist = allTabDashboard.runningDistSum;
      const totMin = sportList.reduce((a, b) => a + (Number(b.duration) || 0), 0);
      return [
        {
          icon: 'trophy',
          title: `${periodLabel} 누적 ${fmtDist(dist, distUnit)}`,
          sub: `총 ${sportList.length}회 러닝 완주`,
          tone: 'rose',
        },
        {
          icon: 'flame',
          title: dist > 0 ? `평균 ${formatPacePerKm(totMin, dist, distUnit)}` : `${uniqueSortedDates.length}일 러닝 출석`,
          sub: '기간 내 평균 러닝 페이스',
          tone: 'rose',
        },
      ];
    }

    if (statsSport === 'cycling') {
      const dist = allTabDashboard.cyclingDistSum;
      const totMin = sportList.reduce((a, b) => a + (Number(b.duration) || 0), 0);
      const avgSpd = totMin > 0 ? dist / (totMin / 60) : 0;
      return [
        {
          icon: 'trophy',
          title: `${periodLabel} 누적 ${fmtDist(dist, distUnit)}`,
          sub: `총 ${sportList.length}회 라이딩`,
          tone: 'indigo',
        },
        {
          icon: 'flame',
          title: dist > 0 ? `평균 속도 ${fmtSpeed(avgSpd, distUnit)}` : `${uniqueSortedDates.length}일 라이딩 출석`,
          sub: '기간 내 평균 주행 속도',
          tone: 'indigo',
        },
      ];
    }

    if (statsSport === 'swimming') {
      const distM = allTabDashboard.swimmingDistSum;
      return [
        {
          icon: 'trophy',
          title: `${periodLabel} 누적 ${distM.toLocaleString()}m`,
          sub: `총 ${sportList.length}회 수영 세션`,
          tone: 'cyan',
        },
        {
          icon: 'flame',
          title: sportList.length > 0 ? `1회 평균 ${Math.round(distM / sportList.length).toLocaleString()}m` : `${uniqueSortedDates.length}일 수영 출석`,
          sub: '꾸준한 수중 유산소 운동',
          tone: 'cyan',
        },
      ];
    }

    const dist = allTabDashboard.hikingDistSum;
    const maxEle = allTabDashboard.hikingMaxEle;
    return [
      {
        icon: 'trophy',
        title: `${periodLabel} 누적 ${fmtDist(dist, distUnit)}`,
        sub: `총 ${sportList.length}회 산행`,
        tone: 'orange',
      },
      {
        icon: 'flame',
        title: maxEle > 0 ? `최고 고도 ${fmtEle(maxEle, distUnit)} 정복` : `${uniqueSortedDates.length}일 산행 출석`,
        sub: `${periodLabel} 내 최고 도달 고도`,
        tone: 'orange',
      },
    ];
  }, [statsSport, periodRangeBounds.title, periodFilteredWorkouts, fitnessAnalytics, allTabDashboard, weightUnit, distUnit]);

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

  const routineVolumeHistory = useMemo(() => periodFilteredWorkouts.filter((w) => w.sport === 'fitness' && (w.routineName || '자유 루틴') === statsRoutineFilter).sort((a, b) => a.date.localeCompare(b.date)).map((w) => ({ label: formatShortDate(w.date), fullDate: w.date, value: Number(fmtWeight(calcFitnessTotalVolume(w), weightUnit, false)) })), [periodFilteredWorkouts, statsRoutineFilter, weightUnit]);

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
          const rawVol = found.sets.reduce((acc, s) => acc + (s.completed ? (Number(s.weight) || 0) * (Number(s.reps) || 0) : 0), 0);
          val = Number(fmtWeight(rawVol, weightUnit, false));
        } else {
          const rawMax = Math.max(...found.sets.map((s) => Number(s.weight) || 0));
          val = Number(fmtWeight(rawMax, weightUnit, false));
        }
        list.push({ label: formatShortDate(w.date), fullDate: w.date, value: val });
      }
    });
    return list;
  }, [periodFilteredWorkouts, activeStatsExerciseId, statsExerciseMetric, weightUnit]);

  const golfScoreHistory = useMemo(() => periodFilteredWorkouts.filter((w) => w.sport === 'golf' && w.golfType === statsGolfType && Number(w.score) > 0).sort((a, b) => a.date.localeCompare(b.date)).map((w) => ({ label: formatShortDate(w.date), fullDate: w.date, value: Number(w.score) })), [periodFilteredWorkouts, statsGolfType]);

  const hikingDistanceCumulativeHistory = useMemo(() => {
    let acc = 0;
    return periodFilteredWorkouts.filter((w) => w.sport === 'hiking').sort((a, b) => a.date.localeCompare(b.date)).map((w) => { acc = Number((acc + Number(fmtDist(Number(w.distance) || 0, distUnit, false))).toFixed(1)); return { label: formatShortDate(w.date), fullDate: w.date, value: acc }; });
  }, [periodFilteredWorkouts, distUnit]);

  const hikingElevationCumulativeHistory = useMemo(() => {
    let acc = 0;
    return periodFilteredWorkouts.filter((w) => w.sport === 'hiking').sort((a, b) => a.date.localeCompare(b.date)).map((w) => { acc += Number(fmtEle(getHikingPeakElevation(w), distUnit, false)); return { label: formatShortDate(w.date), fullDate: w.date, value: acc }; });
  }, [periodFilteredWorkouts, distUnit]);

  const runningDistanceHistory = useMemo(() => {
    return periodFilteredWorkouts.filter((w) => w.sport === 'running').sort((a, b) => a.date.localeCompare(b.date)).map((w) => ({ label: formatShortDate(w.date), fullDate: w.date, value: Number(fmtDist(Number(w.distance) || 0, distUnit, false)) }));
  }, [periodFilteredWorkouts, distUnit]);

  const cyclingDistanceHistory = useMemo(() => {
    return periodFilteredWorkouts.filter((w) => w.sport === 'cycling').sort((a, b) => a.date.localeCompare(b.date)).map((w) => ({ label: formatShortDate(w.date), fullDate: w.date, value: Number(fmtDist(Number(w.distance) || 0, distUnit, false)) }));
  }, [periodFilteredWorkouts, distUnit]);

  const swimmingDistanceHistory = useMemo(() => {
    return periodFilteredWorkouts.filter((w) => w.sport === 'swimming').sort((a, b) => a.date.localeCompare(b.date)).map((w) => ({ label: formatShortDate(w.date), fullDate: w.date, value: Number(w.swimDistance) || 0 }));
  }, [periodFilteredWorkouts]);

  const displayedHistoryList = useMemo(() => periodFilteredWorkouts.filter((w) => statsSport === 'all' || w.sport === statsSport).sort((a, b) => b.date.localeCompare(a.date)), [periodFilteredWorkouts, statsSport]);

  const handleJumpToDateRecord = (dateStr) => {
    if (!dateStr) return;
    const [y, m] = dateStr.split('-').map(Number);
    setSelectedDate(dateStr); setCurrentMonth({ year: y, month: m }); setActiveTab('calendar');
  };

  const renderSportIcon = (spId, className = 'w-4 h-4') => {
    if (spId === 'fitness') return <Dumbbell className={className} />;
    if (spId === 'golf') return <Flag className={className} />;
    if (spId === 'hiking') return <Mountain className={className} />;
    if (spId === 'running') return <Footprints className={className} />;
    if (spId === 'cycling') return <Bike className={className} />;
    if (spId === 'swimming') return <Waves className={className} />;
    return <Dumbbell className={className} />;
  };

  const getSportLabel = (spId) => t[spId] || SPORT_META[spId]?.label || spId;

  const cardCls = darkMode
    ? 'bg-slate-900/95 border-slate-700/80 text-slate-100'
    : 'bg-white border-slate-200/80 text-slate-900';
  const subSurfaceCls = darkMode
    ? 'bg-slate-800/95 border-slate-700 text-slate-200'
    : 'bg-slate-50 border-slate-200 text-slate-800';
  const inputCls = darkMode
    ? 'bg-slate-800 border-slate-600/80 text-slate-100 placeholder-slate-400'
    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400';

  // ============================================================================
  // 첫 설치 시 운동 종목 선택 온보딩 화면 (2열 그리드 한눈에 선택)
  // ============================================================================
  if (!hasCompletedSportSetup) {
    const toggleDraft = (spId) => {
      setOnboardingDraftSports((prev) =>
        prev.includes(spId) ? prev.filter((id) => id !== spId) : [...prev, spId]
      );
    };

    const handleConfirmOnboarding = async () => {
      if (onboardingDraftSports.length === 0) return;
      await persistEnabledSports(onboardingDraftSports);
      showToast(`${onboardingDraftSports.map((id) => getSportLabel(id)).join(' · ')} 맞춤 화면이 설정되었습니다!`);
    };

    return (
      <div
        style={{
          paddingTop: 'max(1.5rem, env(safe-area-inset-top))',
          paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))',
        }}
        className={`min-h-screen flex flex-col justify-center max-w-xl mx-auto px-5 border-x transition-colors ${darkMode ? 'bg-slate-950 text-slate-100 border-slate-800' : 'bg-slate-50 text-slate-900 border-slate-200/70'}`}
      >
        <div className={`rounded-3xl border p-6 sm:p-7 shadow-xl space-y-5 ${cardCls}`}>
          <div className="text-center space-y-2">
            <div className="flex justify-center">
              <FitLogLogo size={54} />
            </div>
            <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-500 text-[11px] font-extrabold">
              나만의 맞춤 운동 일지
            </div>
            <h1 className="text-xl font-extrabold tracking-tight">기록하고 싶은 운동을 선택하세요</h1>
            <p className="text-xs text-slate-400 leading-relaxed">
              선택한 운동만 화면에 깔끔하게 표시됩니다.<br />
              나중에 상단 <strong className="text-slate-300">내 정보 → 앱 맞춤 설정</strong>에서 언제든 변경할 수 있어요.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {ALL_SPORT_IDS.map((spId) => {
              const meta = SPORT_META[spId];
              const selected = onboardingDraftSports.includes(spId);

              return (
                <button
                  key={spId}
                  type="button"
                  onClick={() => toggleDraft(spId)}
                  style={selected ? { borderColor: meta.hexColor } : undefined}
                  className={`rounded-2xl border-2 p-3.5 flex items-center justify-between text-left transition ${
                    selected
                      ? darkMode
                        ? 'bg-slate-800/90'
                        : 'bg-slate-50'
                      : darkMode
                      ? 'border-slate-800 bg-slate-800/40 hover:border-slate-700'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      style={selected ? { backgroundColor: meta.hexColor } : undefined}
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${selected ? 'text-white' : darkMode ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-400'}`}
                    >
                      {renderSportIcon(spId, 'w-4 h-4')}
                    </div>
                    <div className="text-sm font-extrabold truncate">{getSportLabel(spId)}</div>
                  </div>
                  <div
                    style={selected ? { backgroundColor: meta.hexColor } : undefined}
                    className={`w-5 h-5 rounded-full flex items-center justify-center border transition shrink-0 ${
                      selected
                        ? 'text-white border-transparent'
                        : darkMode
                        ? 'border-slate-600 bg-slate-900'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {selected && <Check className="w-3 h-3" />}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="space-y-2 pt-1">
            <button
              type="button"
              disabled={onboardingDraftSports.length === 0}
              onClick={handleConfirmOnboarding}
              className="w-full py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-sm font-extrabold shadow-md transition"
            >
              {onboardingDraftSports.length > 0
                ? `${onboardingDraftSports.length}가지 운동 선택하고 시작하기`
                : '최소 1가지 이상 선택해 주세요'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // 내 정보 / 설정 / 로그인 화면
  // ============================================================================
  if (showAuthModal) {
    const isLoggedInMember = firebaseUser && !firebaseUser.isAnonymous;

    const totalFitVol = workouts
      .filter((w) => w.sport === 'fitness')
      .reduce((acc, w) => acc + calcFitnessTotalVolume(w), 0);
    const golfRoundScores = workouts
      .filter((w) => w.sport === 'golf' && (w.golfType === 'field' || w.golfType === 'screen') && Number(w.score) > 0)
      .map((w) => Number(w.score));
    const bestGolfScore = golfRoundScores.length > 0 ? Math.min(...golfRoundScores) : null;
    const totalHikingDist = workouts
      .filter((w) => w.sport === 'hiking')
      .reduce((acc, w) => acc + (Number(w.distance) || 0), 0);
    const totalRunningDist = workouts
      .filter((w) => w.sport === 'running')
      .reduce((acc, w) => acc + (Number(w.distance) || 0), 0);
    const totalCyclingDist = workouts
      .filter((w) => w.sport === 'cycling')
      .reduce((acc, w) => acc + (Number(w.distance) || 0), 0);
    const totalSwimmingDist = workouts
      .filter((w) => w.sport === 'swimming')
      .reduce((acc, w) => acc + (Number(w.swimDistance) || 0), 0);

    const cumSummaryCards = enabledSports
      .map((spId) => {
        const count = workouts.filter((w) => w.sport === spId).length;
        if (spId === 'fitness') {
          return { id: spId, label: `${getSportLabel('fitness')} 볼륨`, value: fmtWeight(totalFitVol, weightUnit), sub: `${count}회 실시`, count, textCls: 'text-blue-500' };
        }
        if (spId === 'golf') {
          return { id: spId, label: `${getSportLabel('golf')} 베스트`, value: bestGolfScore !== null ? `${bestGolfScore}타` : '-', sub: `${count}회 기록`, count, textCls: 'text-emerald-500' };
        }
        if (spId === 'hiking') {
          return { id: spId, label: `${getSportLabel('hiking')} 거리`, value: fmtDist(totalHikingDist, distUnit), sub: `${count}회 산행`, count, textCls: 'text-orange-500' };
        }
        if (spId === 'running') {
          return { id: spId, label: `${getSportLabel('running')} 거리`, value: fmtDist(totalRunningDist, distUnit), sub: `${count}회 러닝`, count, textCls: 'text-rose-500' };
        }
        if (spId === 'cycling') {
          return { id: spId, label: `${getSportLabel('cycling')} 거리`, value: fmtDist(totalCyclingDist, distUnit), sub: `${count}회 라이딩`, count, textCls: 'text-indigo-500' };
        }
        return { id: spId, label: `${getSportLabel('swimming')} 거리`, value: `${totalSwimmingDist.toLocaleString()}m`, sub: `${count}회 수영`, count, textCls: 'text-cyan-500' };
      })
      .sort((a, b) => b.count - a.count || enabledSports.indexOf(a.id) - enabledSports.indexOf(b.id));

    const displayedCumCards = isCumSummaryExpanded ? cumSummaryCards : cumSummaryCards.slice(0, 3);
    const orderedAllSportIds = [...enabledSports, ...ALL_SPORT_IDS.filter((id) => !enabledSports.includes(id))];

    return (
      <div className={`min-h-screen flex flex-col max-w-xl mx-auto shadow-sm border-x transition-colors ${darkMode ? 'bg-slate-950 text-slate-100 border-slate-800' : 'bg-slate-50 text-slate-900 border-slate-200/70'}`}>
        <div className="sticky top-0 z-30">
          <div style={{ height: 'env(safe-area-inset-top)' }} className="bg-slate-900 w-full" />
          <header className={`backdrop-blur-md border-b px-4 py-3 flex items-center justify-between transition-colors ${darkMode ? 'bg-slate-900/95 border-slate-800' : 'bg-white/95 border-slate-100'}`}>
            <button
              type="button"
              onClick={() => { setShowAuthModal(false); setAccountConfirmAction(null); setResetConfirmStep(1); setDeleteAccountStep(1); setDeleteSportTarget(null); setDeleteSportStep(1); setIsAvatarPickerOpen(false); setAuthError(''); }}
              className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl border transition ${darkMode ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700' : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'}`}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {t.back}
            </button>
            <button type="button" onClick={handleGoHomeCalendar} className="flex items-center gap-2 hover:opacity-85 transition">
              <FitLogLogo size={26} />
              <span className="text-sm font-extrabold tracking-tight">{t.myProfile}</span>
            </button>
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              className={`p-2 rounded-full border transition ${darkMode ? 'border-slate-700 bg-slate-800 text-amber-300 hover:bg-slate-700' : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'}`}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </header>
        </div>

        {toastMsg && (
          <div
            style={{ top: 'max(4.5rem, calc(3.5rem + env(safe-area-inset-top)))' }}
            className={`fixed left-1/2 -translate-x-1/2 z-50 text-xs font-semibold px-4 py-2.5 rounded-full shadow-lg flex items-center gap-2 border ${darkMode ? 'bg-slate-800 text-white border-slate-700' : 'bg-slate-900 text-white border-slate-800'}`}
          >
            <Check className="w-4 h-4 text-emerald-400" />
            <span>{toastMsg}</span>
          </div>
        )}

        <main
          style={{ paddingBottom: 'max(2.5rem, calc(1.5rem + env(safe-area-inset-bottom)))' }}
          className="flex-1 px-4 pt-5 flex flex-col space-y-4"
        >
          {/* ① 최상단: 나의 프로필 카드 */}
          {isLoggedInMember ? (
            <div className={`w-full rounded-3xl border p-6 shadow-xs space-y-5 ${cardCls}`}>
              <div className="text-center space-y-3">
                <button
                  type="button"
                  onClick={() => setIsAvatarPickerOpen((prev) => !prev)}
                  aria-label="프로필 아이콘 변경"
                  className={`relative w-20 h-20 rounded-full ${avatarBgClass} text-white text-3xl font-extrabold flex items-center justify-center mx-auto shadow-md transition active:scale-95 ring-4 ${darkMode ? 'ring-slate-800' : 'ring-slate-100'}`}
                >
                  <span>{avatarDisplaySymbol}</span>
                  <span className={`absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full border flex items-center justify-center shadow-xs ${darkMode ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-600'}`}>
                    <Edit3 className="w-3 h-3" />
                  </span>
                </button>

                {isAvatarPickerOpen && (
                  <div className={`text-left rounded-2xl border p-3.5 space-y-3 mt-2 ${subSurfaceCls}`}>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold">프로필 아이콘 꾸미기</span>
                      <button type="button" onClick={() => setIsAvatarPickerOpen(false)} className="text-slate-400 hover:text-slate-200">
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold text-slate-400">배경 색상 (12종)</div>
                      <div className="grid grid-cols-6 gap-2 justify-items-center">
                        {AVATAR_COLOR_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => updateAvatarPrefAndSync((prev) => ({ ...prev, colorId: opt.id }))}
                            className={`w-7 h-7 rounded-full ${opt.bgClass} flex items-center justify-center text-white transition ${
                              avatarPref.colorId === opt.id ? 'ring-2 ring-offset-2 ring-blue-400 scale-110' : 'opacity-85 hover:opacity-100'
                            }`}
                          >
                            {avatarPref.colorId === opt.id && <Check className="w-3.5 h-3.5" />}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold text-slate-400">운동 이모지 선택 (18종)</div>
                      <div className="grid grid-cols-6 gap-1.5">
                        {AVATAR_EMOJI_OPTIONS.map((em) => (
                          <button
                            key={em}
                            type="button"
                            onClick={() => updateAvatarPrefAndSync((prev) => ({ ...prev, symbol: em }))}
                            className={`h-9 rounded-xl border text-base flex items-center justify-center transition ${
                              avatarPref.symbol === em
                                ? 'border-blue-500 bg-blue-500/15 scale-105'
                                : darkMode
                                ? 'border-slate-700 bg-slate-900 hover:bg-slate-800'
                                : 'border-slate-200 bg-white hover:bg-slate-100'
                            }`}
                          >
                            {em}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold text-slate-400">한 글자 직접 입력 (비우면 닉네임 첫 글자)</div>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          maxLength={2}
                          value={customAvatarChar}
                          onChange={(e) => setCustomAvatarChar(e.target.value)}
                          placeholder={`기본: ${currentAccountName.slice(0, 1)}`}
                          className={`min-w-0 flex-1 h-9 rounded-xl border px-3 text-xs font-extrabold ${inputCls}`}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const trimmed = customAvatarChar.trim();
                            updateAvatarPrefAndSync((prev) => ({ ...prev, symbol: trimmed ? Array.from(trimmed)[0] : '' }));
                            setCustomAvatarChar('');
                          }}
                          className="h-9 px-3 rounded-xl bg-blue-600 text-white text-xs font-extrabold whitespace-nowrap shrink-0"
                        >
                          적용
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            updateAvatarPrefAndSync((prev) => ({ ...prev, symbol: '' }));
                            setCustomAvatarChar('');
                          }}
                          className={`h-9 px-3 rounded-xl border text-xs font-extrabold whitespace-nowrap shrink-0 ${darkMode ? 'border-slate-700 text-slate-300' : 'border-slate-200 text-slate-600'}`}
                        >
                          기본
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 text-[11px] font-extrabold mb-1">
                    <ShieldCheck className="w-3.5 h-3.5" /> 클라우드 동기화 중
                  </div>
                  <h2 className="text-xl font-extrabold">{currentAccountName}님</h2>
                  <p className="text-xs font-medium text-slate-400 mt-0.5">{firebaseUser.email}</p>
                </div>
              </div>

              <div className={`grid grid-cols-2 gap-2.5 p-3.5 rounded-2xl border ${subSurfaceCls}`}>
                <div className="text-center"><div className="text-[11px] font-bold text-slate-400">저장된 운동 기록</div><div className="text-lg font-extrabold text-blue-500 mt-0.5">{workouts.length}건</div></div>
                <div className={`text-center border-l ${darkMode ? 'border-slate-700' : 'border-slate-200'}`}><div className="text-[11px] font-bold text-slate-400">보유 루틴</div><div className="text-lg font-extrabold text-emerald-500 mt-0.5">{routines.length}개</div></div>
              </div>

              <button type="button" onClick={handleSwitchToGuestDemo} disabled={authLoading} className={`w-full py-3 px-4 rounded-2xl border text-xs font-extrabold flex items-center justify-center gap-2 transition ${darkMode ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700' : 'bg-slate-100 border-slate-200 text-slate-800 hover:bg-slate-200/70'}`}><LogOut className="w-4 h-4" />{t.logout}</button>
            </div>
          ) : (
            <div className={`w-full rounded-3xl border p-6 shadow-xs space-y-5 ${cardCls}`}>
              <div className="text-center space-y-1.5">
                <div className="flex justify-center"><FitLogLogo size={46} /></div>
                <h2 className="text-xl font-extrabold tracking-tight">FitLog 클라우드 계정</h2>
                <p className="text-xs text-slate-400">로그인하면 모든 기기에서 운동 기록이 안전하게 동기화됩니다</p>
              </div>
              <div className={`grid grid-cols-2 p-1 rounded-xl ${darkMode ? 'bg-slate-800' : 'bg-slate-100'}`}>
                <button type="button" onClick={() => { setAuthMode('login'); setAuthError(''); }} className={`py-2 rounded-lg text-xs font-extrabold transition ${authMode === 'login' ? (darkMode ? 'bg-slate-700 text-white shadow-xs' : 'bg-white text-slate-900 shadow-xs') : 'text-slate-500'}`}>로그인</button>
                <button type="button" onClick={() => { setAuthMode('signup'); setAuthError(''); }} className={`py-2 rounded-lg text-xs font-extrabold transition ${authMode === 'signup' ? (darkMode ? 'bg-slate-700 text-white shadow-xs' : 'bg-white text-slate-900 shadow-xs') : 'text-slate-500'}`}>회원가입</button>
              </div>
              <form onSubmit={handleAuthSubmit} className="space-y-3">
                {authMode === 'signup' && (
                  <div className="relative">
                    <UserPlus className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input type="text" value={authName} onChange={(e) => setAuthName(e.target.value)} placeholder="닉네임 (예: 진원)" className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-sm font-medium focus:outline-none focus:border-blue-500 ${inputCls}`} />
                  </div>
                )}
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input type="email" required value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} placeholder="이메일 (name@example.com)" className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-sm font-medium focus:outline-none focus:border-blue-500 ${inputCls}`} />
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input type="password" required value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} placeholder="비밀번호 (6자 이상)" className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-sm font-medium focus:outline-none focus:border-blue-500 ${inputCls}`} />
                </div>
                {authError && <p className="text-xs font-bold text-rose-500 text-center">{authError}</p>}
                <button type="submit" disabled={authLoading} className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-extrabold shadow-sm transition">{authLoading ? '동기화 중...' : authMode === 'login' ? '클라우드 계정 로그인' : '계정 생성하고 클라우드 시작'}</button>
              </form>
            </div>
          )}

          {/* ② 두 번째: 나의 누적 운동 요약 카드 */}
          <div className={`w-full rounded-3xl border p-5 shadow-xs space-y-3 ${cardCls}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs font-extrabold">{t.cumSummary}</span>
                <span className="text-[10px] font-bold text-slate-400">{t.allTime}</span>
              </div>
              {cumSummaryCards.length > 3 ? (
                <button
                  type="button"
                  onClick={() => setIsCumSummaryExpanded((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-[11px] font-extrabold text-blue-500 hover:underline"
                >
                  {isCumSummaryExpanded ? (
                    <>접기 <ChevronUp className="w-3.5 h-3.5" /></>
                  ) : (
                    <>전체 보기 ({cumSummaryCards.length}) <ChevronDown className="w-3.5 h-3.5" /></>
                  )}
                </button>
              ) : (
                <span className="text-[10px] font-bold text-slate-400">터치 시 통계 이동</span>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {displayedCumCards.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleOpenStatsForLifetimeSport(item.id)}
                  className={`rounded-2xl border p-3 text-center transition hover:border-blue-500 active:scale-[0.98] ${subSurfaceCls}`}
                >
                  <div className={`text-[10px] font-extrabold ${item.textCls}`}>{item.label}</div>
                  <div className="text-sm font-extrabold mt-1 truncate">{item.value}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{item.sub}</div>
                </button>
              ))}
            </div>
          </div>

          {/* ③ 세 번째: 앱 맞춤 설정 통합 박스 */}
          <div className={`w-full rounded-3xl border p-5 shadow-xs space-y-4 ${cardCls}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Settings className="w-4 h-4 text-blue-500" />
                <h3 className="text-sm font-extrabold">{t.appSettings}</h3>
              </div>
              <span className="text-[11px] font-bold text-slate-400">맞춤 환경 구성</span>
            </div>

            {/* 3-1. 표시할 운동 종목 선택 및 순서 커스텀 */}
            <div className={`rounded-2xl border p-3.5 space-y-2.5 ${subSurfaceCls}`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold">{t.visibleSports}</span>
                <span className="text-[11px] font-extrabold text-blue-500">{enabledSports.length} / {ALL_SPORT_IDS.length}개 활성</span>
              </div>
              <div className="text-[10px] text-slate-400">켜진 종목의 좌우 화살표(◀ ▶)를 눌러 앱 전체 표시 순서를 바꿀 수 있습니다.</div>
              <div className="grid grid-cols-3 gap-1.5">
                {orderedAllSportIds.map((spId) => {
                  const meta = SPORT_META[spId];
                  const activeIdx = enabledSports.indexOf(spId);
                  const isOn = activeIdx >= 0;
                  return (
                    <div
                      key={spId}
                      style={isOn ? { borderColor: meta.hexColor } : undefined}
                      className={`py-2 px-1.5 rounded-xl border-2 flex flex-col items-center gap-1.5 transition ${
                        isOn
                          ? darkMode
                            ? 'bg-slate-900'
                            : 'bg-white shadow-2xs'
                          : darkMode
                          ? 'border-slate-800 bg-slate-900/50 text-slate-500'
                          : 'border-slate-200/80 bg-slate-100/60 text-slate-400'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleSportInProfile(spId)}
                        style={isOn ? { color: meta.hexColor } : undefined}
                        className="w-full flex flex-col items-center gap-1"
                      >
                        <div className="flex items-center gap-1">
                          {renderSportIcon(spId, 'w-3.5 h-3.5')}
                          <span className="text-xs font-extrabold">{getSportLabel(spId)}</span>
                        </div>
                        <span
                          style={isOn ? { backgroundColor: meta.hexColor } : undefined}
                          className={`text-[9px] font-extrabold px-2 py-0.2 rounded-full ${isOn ? 'text-white' : darkMode ? 'bg-slate-800 text-slate-500' : 'bg-slate-200 text-slate-500'}`}
                        >
                          {isOn ? `${activeIdx + 1}순위` : 'OFF'}
                        </span>
                      </button>

                      {isOn && enabledSports.length > 1 && (
                        <div className="flex items-center justify-center gap-1.5 pt-0.5 border-t border-slate-500/15 w-full">
                          <button
                            type="button"
                            disabled={activeIdx === 0}
                            onClick={() => handleMoveEnabledSportOrder(spId, -1)}
                            aria-label="앞으로 이동"
                            className="p-1 rounded-md disabled:opacity-25 hover:bg-slate-500/15 text-slate-400"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={activeIdx === enabledSports.length - 1}
                            onClick={() => handleMoveEnabledSportOrder(spId, 1)}
                            aria-label="뒤로 이동"
                            className="p-1 rounded-md disabled:opacity-25 hover:bg-slate-500/15 text-slate-400"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 3-2. 측정 단위 전환 (kg/lb · km/mi) */}
            <div className={`rounded-2xl border p-3.5 space-y-2.5 ${subSurfaceCls}`}>
              <div className="flex items-center gap-1.5">
                <Scale className="w-3.5 h-3.5 text-blue-500" />
                <span className="text-xs font-extrabold">{t.measurementUnits}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <div className="text-[10px] font-bold text-slate-400">무게 단위</div>
                  <div className={`grid grid-cols-2 p-0.5 rounded-xl border ${darkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}>
                    {['kg', 'lb'].map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => setAppSettings((prev) => ({ ...prev, weightUnit: u }))}
                        className={`py-1.5 rounded-lg text-xs font-extrabold transition ${
                          weightUnit === u ? 'bg-blue-600 text-white' : 'text-slate-400'
                        }`}
                      >
                        {u}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="text-[10px] font-bold text-slate-400">거리 · 고도 단위</div>
                  <div className={`grid grid-cols-2 p-0.5 rounded-xl border ${darkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}>
                    {[
                      { id: 'km', label: 'km / m' },
                      { id: 'mi', label: 'mi / ft' },
                    ].map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => {
                          if (u.id === distUnit) return;
                          const curDist = Number(hikingDistance) || 0;
                          const curEle = Number(hikingElevation) || 0;
                          if (u.id === 'mi') {
                            setHikingDistance(String(Number((curDist * 0.621371).toFixed(2))));
                            setHikingElevation(String(Math.round(curEle * 3.28084)));
                          } else {
                            setHikingDistance(String(Number((curDist / 0.621371).toFixed(2))));
                            setHikingElevation(String(Math.round(curEle / 3.28084)));
                          }
                          setAppSettings((prev) => ({ ...prev, distUnit: u.id }));
                        }}
                        className={`py-1.5 rounded-lg text-xs font-extrabold transition ${
                          distUnit === u.id ? 'bg-blue-600 text-white' : 'text-slate-400'
                        }`}
                      >
                        {u.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* 3-3. 화면 테마 설정 */}
            <div className={`rounded-2xl border px-3.5 py-2.5 flex items-center justify-between ${subSurfaceCls}`}>
              <div className="flex items-center gap-2">
                {darkMode ? <Moon className="w-4 h-4 text-amber-400" /> : <Sun className="w-4 h-4 text-amber-500" />}
                <span className="text-xs font-extrabold">{t.appTheme}</span>
              </div>
              <div className={`inline-flex p-0.5 rounded-xl border ${darkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}>
                <button
                  type="button"
                  onClick={() => setDarkMode(false)}
                  className={`px-3 py-1 rounded-lg text-xs font-extrabold transition ${!darkMode ? 'bg-slate-900 text-white' : 'text-slate-400'}`}
                >
                  {t.lightMode}
                </button>
                <button
                  type="button"
                  onClick={() => setDarkMode(true)}
                  className={`px-3 py-1 rounded-lg text-xs font-extrabold transition ${darkMode ? 'bg-blue-600 text-white' : 'text-slate-400'}`}
                >
                  {t.darkMode}
                </button>
              </div>
            </div>

            {/* 3-4. 스마트 워치 연동 (접이식 종목별 연동 항목 안내) */}
            <div className={`rounded-2xl border overflow-hidden ${subSurfaceCls}`}>
              <div
                onClick={() => setIsWatchGuideExpanded((prev) => !prev)}
                className="p-3.5 flex items-center justify-between gap-2 cursor-pointer select-none"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-sky-500/15 text-sky-500 flex items-center justify-center shrink-0">
                    <Watch className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold">{t.smartWatchSync}</span>
                      {isWatchGuideExpanded ? <ChevronUp className="w-3.5 h-3.5 text-slate-400" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-400" />}
                    </div>
                    <div className="text-[10px] text-slate-400">터치하면 종목별 자동 연동 항목을 확인할 수 있습니다</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleWatchConnectInProfile();
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold shrink-0 transition ${
                    watchSyncPref.enabled
                      ? 'bg-sky-600 text-white hover:bg-sky-500'
                      : darkMode
                      ? 'bg-slate-900 text-slate-300 border border-slate-700'
                      : 'bg-white text-slate-700 border border-slate-200'
                  }`}
                >
                  {watchSyncPref.enabled ? 'ON' : 'OFF'}
                </button>
              </div>

              {isWatchGuideExpanded && (
                <div className={`px-3.5 pb-3.5 pt-2 border-t text-[11px] space-y-1.5 ${darkMode ? 'border-slate-700/80 bg-slate-900/50' : 'border-slate-200/80 bg-white/70'}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-blue-500">🏋️ 헬스</span>
                    <span>평균/최고 심박수 · 소모 칼로리</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-500">⛳ 골프</span>
                    <span>총 걸음 수 · 소모 칼로리</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-orange-500">🥾 하이킹</span>
                    <span>평균/최고 심박수 · 총 걸음 수 · 소모 칼로리</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-rose-500">🏃 러닝</span>
                    <span>평균/최고 심박수 · 총 걸음 수 · 소모 칼로리</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-indigo-500">🚴 사이클</span>
                    <span>평균/최고 심박수 · 소모 칼로리</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-cyan-500">🏊 수영</span>
                    <span>평균/최고 심박수 · 소모 칼로리</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ④ 최하단: 데이터 및 계정 관리 카드 */}
          <div className={`w-full rounded-3xl border p-5 shadow-xs space-y-3 ${cardCls}`}>
            <div className="text-xs font-extrabold text-slate-400 px-0.5">{t.dataAccountMgmt}</div>

            {authError && <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-800 text-xs font-bold text-rose-400 text-center">{authError}</div>}

            {accountConfirmAction === 'deleteBySport' && (
              <div className={`p-4 rounded-2xl border space-y-3 ${subSurfaceCls}`}>
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-extrabold">개별 운동 종목별 기록 삭제</h4>
                  <button
                    type="button"
                    onClick={() => { setAccountConfirmAction(null); setDeleteSportTarget(null); setDeleteSportStep(1); }}
                    className="text-slate-400 hover:text-slate-200"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {!deleteSportTarget ? (
                  <>
                    <p className="text-[11px] text-slate-400">삭제할 운동 종목을 선택하면 해당 종목의 누적 기록만 골라서 지울 수 있습니다.</p>
                    <div className="grid grid-cols-2 gap-2">
                      {ALL_SPORT_IDS.map((spId) => {
                        const meta = SPORT_META[spId];
                        const count = workouts.filter((w) => w.sport === spId).length;
                        return (
                          <button
                            key={spId}
                            type="button"
                            disabled={count === 0}
                            onClick={() => { setDeleteSportTarget(spId); setDeleteSportStep(1); }}
                            className={`p-3 rounded-xl border text-left flex items-center justify-between transition ${
                              count === 0
                                ? 'opacity-40 cursor-not-allowed border-slate-700/40'
                                : darkMode
                                ? 'bg-slate-900 border-slate-700 hover:border-rose-500'
                                : 'bg-white border-slate-200 hover:border-rose-400'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span style={{ color: meta.hexColor }}>{renderSportIcon(spId, 'w-4 h-4')}</span>
                              <span className="text-xs font-extrabold truncate">{getSportLabel(spId)}</span>
                            </div>
                            <span className="text-[11px] font-extrabold text-slate-400 shrink-0">{count}건</span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  (() => {
                    const targetCount = workouts.filter((w) => w.sport === deleteSportTarget).length;
                    const targetLabel = getSportLabel(deleteSportTarget);
                    return (
                      <div className={`p-3.5 rounded-xl border space-y-3 ${deleteSportStep === 2 ? (darkMode ? 'bg-rose-950/50 border-rose-800' : 'bg-rose-50 border-rose-300') : (darkMode ? 'bg-amber-950/40 border-amber-800/70' : 'bg-amber-50 border-amber-200')}`}>
                        <div className="flex items-start gap-2">
                          <AlertTriangle className={`w-4 h-4 shrink-0 mt-0.5 ${deleteSportStep === 2 ? 'text-rose-500' : 'text-amber-500'}`} />
                          <div className="space-y-1">
                            {deleteSportStep === 1 ? (
                              <>
                                <h5 className={`text-xs font-extrabold ${darkMode ? 'text-amber-300' : 'text-amber-700'}`}>
                                  &apos;{targetLabel}&apos; 기록({targetCount}건)을 모두 삭제할까요? (1/2)
                                </h5>
                                <p className={`text-[11px] leading-relaxed ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                                  다른 운동 종목 기록과 루틴은 그대로 유지되며, <strong>{targetLabel} 기록만</strong> 삭제됩니다.
                                </p>
                              </>
                            ) : (
                              <>
                                <h5 className={`text-xs font-extrabold ${darkMode ? 'text-rose-300' : 'text-rose-700'}`}>
                                  마지막 확인: &apos;{targetLabel}&apos; 기록 영구 삭제 (2/2)
                                </h5>
                                <p className={`text-[11px] leading-relaxed ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                                  삭제된 <strong>{targetLabel} {targetCount}건</strong>의 기록은 복구할 수 없습니다.
                                </p>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={accountActionLoading}
                            onClick={() => { setDeleteSportTarget(null); setDeleteSportStep(1); }}
                            className={`py-2 rounded-xl border text-xs font-extrabold ${darkMode ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-700'}`}
                          >
                            뒤로
                          </button>
                          {deleteSportStep === 1 ? (
                            <button
                              type="button"
                              onClick={() => setDeleteSportStep(2)}
                              className="py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold"
                            >
                              다음 (최종 확인)
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={accountActionLoading}
                              onClick={() => handleDeleteSportWorkouts(deleteSportTarget)}
                              className="py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold"
                            >
                              {accountActionLoading ? '삭제 중...' : '예, 삭제'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })()
                )}
              </div>
            )}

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
                        <p className={`text-[11px] leading-relaxed ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>회원 탈퇴 시 <strong>계정({firebaseUser?.email})과 모든 운동 기록·루틴</strong>이 삭제됩니다.</p>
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
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => { setAuthError(''); setDeleteSportTarget(null); setDeleteSportStep(1); setAccountConfirmAction('deleteBySport'); }}
                  className={`w-full py-3 px-4 rounded-2xl border text-left flex items-center justify-between transition ${darkMode ? 'bg-slate-800/80 border-slate-700 hover:bg-slate-800 text-slate-200' : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-800'}`}
                >
                  <div className="flex items-center gap-2.5">
                    <Trash2 className="w-4 h-4 text-blue-500 shrink-0" />
                    <div>
                      <div className="text-xs font-extrabold">개별 운동 종목별 기록 삭제</div>
                      <div className="text-[10px] opacity-75">원하는 운동 종목을 선택해 해당 기록만 골라서 삭제</div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
                <button type="button" onClick={() => { setAuthError(''); setResetConfirmStep(1); setAccountConfirmAction('resetData'); }} className={`w-full py-3 px-4 rounded-2xl border text-left flex items-center justify-between transition ${darkMode ? 'bg-slate-800/80 border-slate-700 hover:bg-amber-950/30 text-amber-300' : 'bg-amber-50/60 border-amber-200/80 hover:bg-amber-50 text-amber-800'}`}>
                  <div className="flex items-center gap-2.5"><DatabaseZap className="w-4 h-4 text-amber-500 shrink-0" /><div><div className="text-xs font-extrabold">{t.resetAllData}</div><div className="text-[10px] opacity-75">계정은 유지하고 운동 기록과 커스텀 루틴만 초기화</div></div></div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!isLoggedInMember) {
                      showToast('이메일 계정으로 로그인한 회원만 탈퇴할 수 있습니다.');
                      return;
                    }
                    setAuthError('');
                    setDeleteAccountStep(1);
                    setAccountConfirmAction('deleteAccount');
                  }}
                  className={`w-full py-3 px-4 rounded-2xl border text-left flex items-center justify-between transition ${
                    isLoggedInMember
                      ? darkMode
                        ? 'bg-slate-800/80 border-slate-700 hover:bg-rose-950/30 text-rose-400'
                        : 'bg-rose-50/60 border-rose-200/80 hover:bg-rose-50 text-rose-700'
                      : darkMode
                      ? 'bg-slate-800/40 border-slate-800 text-slate-500'
                      : 'bg-slate-100/70 border-slate-200/70 text-slate-400'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <UserX className="w-4 h-4 text-rose-500 shrink-0" />
                    <div>
                      <div className="text-xs font-extrabold">{t.deleteAccount}</div>
                      <div className="text-[10px] opacity-75">
                        {isLoggedInMember ? '계정 및 모든 클라우드 데이터를 영구 삭제' : '로그인한 회원 계정 영구 삭제 (게스트 상태)'}
                      </div>
                    </div>
                  </div>
                </button>
              </div>
            )}

            <div className={`pt-3 border-t flex items-center justify-center gap-1.5 text-[11px] font-medium ${darkMode ? 'border-slate-800 text-slate-400' : 'border-slate-100 text-slate-500'}`}>
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>모든 기록은 암호화된 클라우드 DB에 계정별로 안전하게 보호됩니다.</span>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // ============================================================================
  // 메인 앱 화면 (캘린더 / 기록하기 / 통계)
  // ============================================================================
  const currentQuote = ATHLETE_QUOTES[quoteIdx % ATHLETE_QUOTES.length] || ATHLETE_QUOTES[0];
  const activeLogSportMeta = SPORT_META[logSport] || SPORT_META.fitness;
  const selectedExerciseObj = periodPerformedExercises.find((e) => e.id === activeStatsExerciseId) || null;

  const filteredExercisePool = EXERCISE_LIBRARY.filter((ex) => {
    const matchPart = exercisePartFilter === '전체' || ex.part === exercisePartFilter;
    const q = exerciseSearch.trim().toLowerCase();
    const matchQuery = !q || ex.name.toLowerCase().includes(q) || ex.part.toLowerCase().includes(q);
    return matchPart && matchQuery;
  });

  const visibleExerciseLibrary = exerciseSearch.trim() || showMoreExercises
    ? filteredExercisePool
    : filteredExercisePool.filter((ex) => ex.tier === 1);

  const hiddenTier2Count = exerciseSearch.trim() || showMoreExercises
    ? 0
    : filteredExercisePool.filter((ex) => ex.tier !== 1).length;

  return (
    <div className={`min-h-screen flex flex-col max-w-xl mx-auto shadow-sm border-x transition-colors ${darkMode ? 'bg-slate-950 text-slate-100 border-slate-800' : 'bg-slate-50 text-slate-900 border-slate-200/70'}`}>
      {/* 상단 고정 헤더 */}
      <div className="sticky top-0 z-30">
        <div style={{ height: 'env(safe-area-inset-top)' }} className="bg-slate-900 w-full" />
        <header className={`backdrop-blur-md border-b px-4 py-3 flex items-center justify-between transition-colors ${darkMode ? 'bg-slate-900/95 border-slate-800' : 'bg-white/95 border-slate-100'}`}>
          <button type="button" onClick={handleGoHomeCalendar} className="flex items-center gap-2.5 text-left hover:opacity-90 transition">
            <FitLogLogo size={36} />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-base font-extrabold tracking-tight">FitLog</span>
                <span className={`inline-flex items-center gap-0.5 text-[10px] font-extrabold px-1.5 py-0.5 rounded-full ${isCloudSyncing ? 'bg-amber-500/15 text-amber-500' : 'bg-emerald-500/15 text-emerald-500'}`}>
                  <Cloud className="w-3 h-3" />
                </span>
              </div>
              <p className="text-[11px] font-semibold text-slate-400 leading-tight">{t.tagline}</p>
            </div>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAuthModal(true)}
              className={`inline-flex items-center gap-1.5 pl-1.5 pr-3 py-1 rounded-full border text-xs font-extrabold transition ${darkMode ? 'border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700' : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'}`}
            >
              <span className={`w-6 h-6 rounded-full ${avatarBgClass} text-white text-xs flex items-center justify-center`}>
                {avatarDisplaySymbol}
              </span>
              <span className="max-w-[72px] truncate">{currentAccountName}</span>
            </button>
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label="테마 전환"
              className={`p-2 rounded-full border transition ${darkMode ? 'border-slate-700 bg-slate-800 text-amber-300 hover:bg-slate-700' : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'}`}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* 명언 배너 */}
        <div className={`border-b px-4 py-2 transition-colors ${darkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-slate-50/95 border-slate-200/70'}`}>
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setIsQuoteExpanded((prev) => !prev)}
              className="min-w-0 flex-1 text-left"
            >
              <p className={`text-[11px] font-semibold text-slate-400 ${isQuoteExpanded ? 'whitespace-normal leading-relaxed' : 'truncate'}`}>
                “{currentQuote.text}” <span className="font-extrabold text-slate-500">— {currentQuote.author}</span>
              </p>
            </button>
            <button
              type="button"
              onClick={handleNextQuote}
              aria-label="다음 명언"
              className="p-1 rounded-lg text-slate-400 hover:text-blue-500 shrink-0 transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {toastMsg && (
        <div
          style={{ top: 'max(6.2rem, calc(5.2rem + env(safe-area-inset-top)))' }}
          className={`fixed left-1/2 -translate-x-1/2 z-50 text-xs font-semibold px-4 py-2.5 rounded-full shadow-lg flex items-center gap-2 border ${darkMode ? 'bg-slate-800 text-white border-slate-700' : 'bg-slate-900 text-white border-slate-800'}`}
        >
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      {shareTargetWorkout && (
        <WorkoutShareModal
          workout={shareTargetWorkout}
          userName={currentAccountName}
          onClose={() => setShareTargetWorkout(null)}
          onShowToast={showToast}
          darkMode={darkMode}
          weightUnit={weightUnit}
          distUnit={distUnit}
        />
      )}

      {elevationDetailTarget && (
        <HikingElevationDetailModal
          workout={elevationDetailTarget}
          onClose={() => setElevationDetailTarget(null)}
          darkMode={darkMode}
          distUnit={distUnit}
        />
      )}

      <main
        style={{
          paddingBottom:
            activeTab === 'log' && logSport === 'fitness' && !editingWorkoutId
              ? 'calc(9.5rem + env(safe-area-inset-bottom))'
              : 'calc(5.5rem + env(safe-area-inset-bottom))',
        }}
        className="flex-1 px-4 pt-4 space-y-4"
      >
        {/* TAB 1: 캘린더 */}
        {activeTab === 'calendar' && (
          <>
            <section className={`rounded-2xl border p-4 shadow-xs ${cardCls}`}>
              <div className="flex items-center justify-between mb-3">
                <button type="button" onClick={handlePrevMonth} className={`p-2 rounded-xl transition ${darkMode ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-100 text-slate-600'}`}><ChevronLeft className="w-5 h-5" /></button>
                <div className="flex items-center gap-2">
                  <h2 className={`text-base font-extrabold ${darkMode ? 'text-white' : 'text-slate-800'}`}>{currentMonth.year}년 {currentMonth.month}월</h2>
                  <button type="button" onClick={() => { const [y, m] = TODAY_STR.split('-').map(Number); setCurrentMonth({ year: y, month: m }); setSelectedDate(TODAY_STR); }} className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${darkMode ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>{t.today}</button>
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
                  const sportsOnDay = enabledSports.filter((sp) => cell.workouts.some((w) => w.sport === sp));
                  return (
                    <button
                      key={cell.dateStr}
                      type="button"
                      onClick={() => setSelectedDate(cell.dateStr)}
                      className={`h-12 rounded-xl flex flex-col items-center justify-center relative transition ${
                        isSelected
                          ? 'bg-blue-600 text-white font-extrabold shadow-xs'
                          : isToday
                          ? darkMode
                            ? 'bg-blue-950/70 text-blue-300 ring-1 ring-blue-500/80 font-extrabold'
                            : 'bg-blue-50 text-blue-700 ring-1 ring-blue-400 font-extrabold'
                          : darkMode
                          ? 'hover:bg-slate-800 text-slate-300 font-medium'
                          : 'hover:bg-slate-50 text-slate-700 font-medium'
                      }`}
                    >
                      <span className="text-xs">{cell.day}</span>
                      <div className="flex items-center gap-1 mt-1 h-1.5 flex-wrap justify-center px-1">
                        {sportsOnDay.map((sp) => (
                          <span
                            key={sp}
                            className={`w-1.5 h-1.5 rounded-full ${
                              isSelected && sp === 'fitness' ? 'bg-white' : SPORT_META[sp]?.dotColor || 'bg-slate-400'
                            }`}
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className={`mt-3 pt-2.5 border-t flex items-center justify-center gap-3 flex-wrap text-[11px] font-semibold ${darkMode ? 'border-slate-800 text-slate-400' : 'border-slate-100 text-slate-500'}`}>
                {enabledSports.map((spId) => (
                  <span key={spId} className="flex items-center gap-1">
                    <span className={`w-2 h-2 rounded-full ${SPORT_META[spId].dotColor}`} /> {getSportLabel(spId)}
                  </span>
                ))}
              </div>
            </section>

            <section className="space-y-3">
              <div className="flex items-center justify-between px-0.5">
                <div>
                  <h3 className={`text-base font-extrabold ${darkMode ? 'text-white' : 'text-slate-900'}`}>{formatDateKorean(selectedDate)}</h3>
                  <p className="text-xs text-slate-400 font-medium">{selectedDayWorkouts.length > 0 ? `총 ${selectedDayWorkouts.length}건의 운동 기록이 있습니다` : '기록된 운동이 없습니다'}</p>
                </div>
                <button type="button" onClick={() => handleStartNewLogForDate(selectedDate)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition"><Plus className="w-4 h-4" />{t.logBtn}</button>
              </div>

              {selectedDayWorkouts.length === 0 ? (
                <div className={`rounded-2xl border border-dashed p-8 text-center space-y-2 ${darkMode ? 'bg-slate-900/70 border-slate-800' : 'bg-white border-slate-200'}`}>
                  <p className={`text-sm font-bold ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>{t.noRecordTitle}</p>
                  <p className="text-xs text-slate-400">
                    상단의 &apos;{t.logBtn}&apos; 버튼을 눌러 {enabledSports.map((id) => getSportLabel(id)).join(', ')} 기록을 남겨보세요.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedDayWorkouts.map((workout) => {
                    const meta = SPORT_META[workout.sport] || SPORT_META.fitness;
                    const isExpanded = !!expandedWorkoutIds[workout.id];
                    const holeSum = workout.sport === 'golf' ? summarizeHoleScores(workout.holeScores, workout.holePars) : null;
                    const hikingGhost = workout.sport === 'hiking' ? getHikingGhostComparison(workout.course, workouts, workout.id, workout.date) : null;
                    const golfGhost = workout.sport === 'golf' ? getGolfVenueGhostComparison(workout.venue, workout.golfType, workouts, workout.id, workout.date) : null;

                    return (
                      <div key={workout.id} className={`rounded-2xl border p-4 shadow-xs space-y-3 ${cardCls}`}>
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className={`text-[11px] font-extrabold px-2 py-0.5 rounded-md border ${darkMode ? meta.badgeDark : meta.badgeBg}`}>{getSportLabel(workout.sport)}</span>
                              {workout.sport === 'fitness' && <span className="text-xs font-bold text-slate-400">{workout.routineName}{getFitnessBodyPartsSummary(workout) ? ` (${getFitnessBodyPartsSummary(workout)})` : ''}</span>}
                              {workout.sport === 'golf' && <span className="text-xs font-bold text-slate-400">{workout.golfType === 'field' ? '필드 라운드' : workout.golfType === 'screen' ? '스크린 골프' : '연습장'}</span>}
                              {workout.sport === 'swimming' && Array.isArray(workout.strokes) && (
                                <span className="text-xs font-bold text-cyan-500">{workout.strokes.join(' · ')}</span>
                              )}
                            </div>

                            {workout.sport === 'fitness' && <h4 className={`text-base font-extrabold ${darkMode ? 'text-white' : 'text-slate-900'}`}>총 {workout.duration || 0}분 · 볼륨 {fmtWeight(calcFitnessTotalVolume(workout), weightUnit)}</h4>}

                            {workout.sport === 'golf' && (
                              <div>
                                <h4 className={`text-base font-extrabold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                                  {workout.venue} ·{' '}
                                  {workout.golfType === 'field' || workout.golfType === 'screen' ? (
                                    <>
                                      {workout.score}타{' '}
                                      <span className="text-xs font-extrabold text-emerald-500">
                                        ({formatScoreRelativeToPar(workout.score, holeSum?.playedParSum || 72)})
                                      </span>
                                    </>
                                  ) : (
                                    `${workout.duration || 0}분 / ${workout.ballsCount || 0}구`
                                  )}
                                  {holeSum && <span className="text-xs font-bold text-slate-400 ml-1.5">· 전반 {holeSum.outSum} / 후반 {holeSum.inSum}</span>}
                                </h4>
                                {(workout.outCourse || workout.inCourse) && (
                                  <p className="text-[11px] font-bold text-emerald-500 mt-0.5">
                                    코스: {[workout.outCourse && `전반 ${workout.outCourse}`, workout.inCourse && `후반 ${workout.inCourse}`].filter(Boolean).join(' · ')}
                                  </p>
                                )}
                              </div>
                            )}

                            {workout.sport === 'hiking' && (
                              <h4 className={`text-base font-extrabold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                                {workout.course} · {fmtDist(workout.distance || 0, distUnit)} · 최고 고도 {fmtEle(getHikingPeakElevation(workout), distUnit)}
                              </h4>
                            )}

                            {workout.sport === 'running' && (
                              <h4 className={`text-base font-extrabold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                                {workout.course} · {fmtDist(workout.distance || 0, distUnit)} · 페이스 {formatPacePerKm(workout.duration || 0, workout.distance || 0, distUnit)}
                              </h4>
                            )}

                            {workout.sport === 'cycling' && (
                              <h4 className={`text-base font-extrabold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                                {workout.course} · {fmtDist(workout.distance || 0, distUnit)} · 평균 {fmtSpeed((Number(workout.distance) || 0) / Math.max(1 / 60, (Number(workout.duration) || 1) / 60), distUnit)}
                              </h4>
                            )}

                            {workout.sport === 'swimming' && (
                              <h4 className={`text-base font-extrabold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                                {workout.venue || '수영장'} · {(workout.swimDistance || 0).toLocaleString()}m ({workout.poolLength || 25}m × {workout.laps || 0}랩) · {workout.duration || 0}분
                              </h4>
                            )}
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button type="button" onClick={() => setShareTargetWorkout(workout)} className={`p-1.5 rounded-lg transition ${darkMode ? 'text-slate-400 hover:text-emerald-400 hover:bg-slate-800' : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50'}`}><Share2 className="w-4 h-4" /></button>
                            <button type="button" onClick={() => handleEditWorkout(workout)} className={`p-1.5 rounded-lg transition ${darkMode ? 'text-slate-400 hover:text-blue-400 hover:bg-slate-800' : 'text-slate-400 hover:text-blue-600 hover:bg-blue-50'}`}><Edit3 className="w-4 h-4" /></button>
                            <button type="button" onClick={() => handleDeleteWorkout(workout.id)} className={`p-1.5 rounded-lg transition ${darkMode ? 'text-slate-400 hover:text-rose-400 hover:bg-slate-800' : 'text-slate-400 hover:text-rose-500 hover:bg-rose-50'}`}><Trash2 className="w-4 h-4" /></button>
                          </div>
                        </div>

                        <WatchMetricsStrip watchMetrics={workout.watchMetrics} sport={workout.sport} darkMode={darkMode} />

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
                              <div className="mt-2">
                                <FriendsStyleScorecard
                                  holeScores={workout.holeScores}
                                  holePars={workout.holePars}
                                  outCourse={workout.outCourse || ''}
                                  inCourse={workout.inCourse || ''}
                                  darkMode={darkMode}
                                />
                              </div>
                            )}
                          </div>
                        )}

                        {['hiking', 'running', 'cycling'].includes(workout.sport) && (
                          <div className="space-y-2.5">
                            <GpsRouteMapCanvas track={workout.gpsTrack} height={150} darkMode={darkMode} forceLightMap accentColor={meta.hexColor} />
                            <HikingElevationChart
                              track={workout.gpsTrack}
                              elevationGain={workout.elevationGain}
                              darkCard={darkMode}
                              accentColor={meta.hexColor}
                              onOpenDetail={() => setElevationDetailTarget(workout)}
                            />
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 font-medium">
                          {['fitness', 'hiking', 'running', 'cycling', 'swimming'].includes(workout.sport) && workout.startTime && workout.endTime && (
                            <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{workout.startTime} ~ {workout.endTime} ({workout.duration}분)</span>
                          )}
                          {['hiking', 'running', 'cycling', 'swimming'].includes(workout.sport) && !(workout.startTime && workout.endTime) && <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" />소요 {workout.duration}분</span>}
                          {((workout.sport === 'golf' && workout.golfType === 'field') || ['hiking', 'running', 'cycling'].includes(workout.sport)) && workout.weather && (
                            <span className="inline-flex items-center gap-1">
                              <Sun className="w-3.5 h-3.5 text-amber-500" />
                              {workout.weather.timeLabel ? `[${workout.weather.timeLabel}] ` : ''}
                              {workout.weather.condition} {workout.weather.temp}°C · 바람 {fmtWind(workout.weather.wind, distUnit)}
                            </span>
                          )}
                        </div>

                        {((workout.sport === 'golf' && (workout.golfType === 'field' || workout.golfType === 'screen')) || ['hiking', 'running', 'cycling'].includes(workout.sport)) && Array.isArray(workout.companions) && workout.companions.length > 0 && (
                          <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400"><Users className="w-3.5 h-3.5" />동반자:</span>
                            {workout.companions.map((person, pIdx) => (
                              <span key={pIdx} className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${darkMode ? meta.badgeDark : meta.badgeBg}`}>{person}</span>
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
                                          {ex.type === 'weight' ? `${si + 1}세트: ${fmtWeight(s.weight, weightUnit)} × ${s.reps}회` : `${s.minutes}분`}
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        {workout.memo && <p className={`text-xs rounded-xl px-3 py-2 border leading-relaxed ${darkMode ? 'text-slate-300 bg-slate-800/80 border-slate-700/80' : 'text-slate-600 bg-slate-50/90 border-slate-100'}`}>{workout.memo}</p>}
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
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-extrabold shrink-0 ${darkMode ? 'text-slate-200' : 'text-slate-700'}`}>{t.workoutDate}</span>
                  {enabledSports.length === 1 && (
                    <span className={`text-[11px] font-extrabold px-2 py-0.5 rounded-md border ${darkMode ? SPORT_META[enabledSports[0]].badgeDark : SPORT_META[enabledSports[0]].badgeBg}`}>
                      {getSportLabel(enabledSports[0])}
                    </span>
                  )}
                </div>
                <div className="relative">
                  <button type="button" onClick={() => { const [y, m] = selectedDate.split('-').map(Number); setLogPickerMonth({ year: y, month: m }); setIsLogDatePickerOpen((prev) => !prev); }} className={`inline-flex items-center gap-2 text-xs font-extrabold border rounded-xl px-3 py-1.5 transition ${subSurfaceCls}`}>
                    <CalendarIcon style={{ color: activeLogSportMeta.hexColor }} className="w-3.5 h-3.5" />
                    <span>{formatDateKorean(selectedDate)}</span>
                  </button>

                  {isLogDatePickerOpen && (
                    <div className={`absolute right-0 mt-2 w-72 rounded-2xl border shadow-xl p-3.5 z-40 ${cardCls}`}>
                      <div className="flex items-center justify-between mb-2">
                        <button type="button" onClick={() => setLogPickerMonth((prev) => prev.month === 1 ? { year: prev.year - 1, month: 12 } : { year: prev.year, month: prev.month - 1 })} className="p-1 rounded-lg hover:bg-slate-800/40 text-slate-400"><ChevronLeft className="w-4 h-4" /></button>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-extrabold">{logPickerMonth.year}년 {logPickerMonth.month}월</span>
                          <button
                            type="button"
                            onClick={() => {
                              const [ty, tm] = TODAY_STR.split('-').map(Number);
                              setLogPickerMonth({ year: ty, month: tm });
                              setSelectedDate(TODAY_STR);
                              setIsLogDatePickerOpen(false);
                            }}
                            className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-md ${darkMode ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                          >
                            {t.today}
                          </button>
                        </div>
                        <button type="button" onClick={() => setLogPickerMonth((prev) => prev.month === 12 ? { year: prev.year + 1, month: 1 } : { year: prev.year, month: prev.month + 1 })} className="p-1 rounded-lg hover:bg-slate-800/40 text-slate-400"><ChevronRight className="w-4 h-4" /></button>
                      </div>
                      <div className="grid grid-cols-7 text-center text-[10px] font-bold text-slate-400 pb-1">
                        <span className="text-rose-400">일</span><span>월</span><span>화</span><span>수</span><span>목</span><span>금</span><span className="text-blue-400">토</span>
                      </div>
                      <div className="grid grid-cols-7 gap-1">
                        {logPickerDays.map((cell, i) => {
                          if (!cell) return <div key={`lp-${i}`} className="h-7" />;
                          const isSel = cell.dateStr === selectedDate;
                          return <button key={cell.dateStr} type="button" onClick={() => { setSelectedDate(cell.dateStr); setIsLogDatePickerOpen(false); }} style={isSel ? { backgroundColor: activeLogSportMeta.hexColor } : undefined} className={`h-7 rounded-lg text-[11px] font-bold transition ${isSel ? 'text-white' : darkMode ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-100 text-slate-700'}`}>{cell.day}</button>;
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {enabledSports.length > 1 && (
                <div className={`grid gap-2 ${enabledSports.length <= 3 ? `grid-cols-${enabledSports.length}` : 'grid-cols-3'}`}>
                  {enabledSports.map((sp) => {
                    const m = SPORT_META[sp];
                    const active = logSport === sp;
                    return (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => {
                          if (sp === logSport) return;
                          attemptLeaveEditMode(() => {
                            if (editingWorkoutId) {
                              setEditingWorkoutId(null);
                              editSnapshotRef.current = null;
                            }
                            handleSelectSportTab(sp);
                          });
                        }}
                        className={`py-2.5 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${active ? m.activeBg : darkMode ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                      >
                        {renderSportIcon(sp, 'w-3.5 h-3.5')}
                        {getSportLabel(sp)}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 2-A. 헬스 입력 폼 */}
            {logSport === 'fitness' && (
              <div className="space-y-4">
                {editingWorkoutId && (
                  <div className={`rounded-2xl border p-4 shadow-xs space-y-3 ${cardCls}`}>
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-extrabold text-blue-500">저장된 기록 수정 중</span>
                        <p className="text-[11px] text-slate-400 mt-0.5">총 운동 시간과 시작·종료 시각을 조정할 수 있습니다</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <input
                          type="number"
                          min="1"
                          value={editFitnessDuration}
                          onChange={(e) => {
                            const val = e.target.value;
                            setEditFitnessDuration(val);
                            const mins = Number(val) || 0;
                            if (mins > 0 && editFitnessStartTime && editFitnessStartTime.includes(':')) {
                              setEditFitnessEndTime(addMinutesToHHMM(editFitnessStartTime, mins));
                            }
                          }}
                          className={`w-16 h-9 rounded-xl border text-center text-sm font-extrabold ${inputCls}`}
                        />
                        <span className="text-xs font-extrabold text-slate-400">분</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5">
                      {[
                        { label: '-5분', delta: -5 },
                        { label: '-1분', delta: -1 },
                        { label: '+1분', delta: 1 },
                        { label: '+5분', delta: 5 },
                      ].map((btn) => (
                        <button
                          key={btn.label}
                          type="button"
                          onClick={() => {
                            const nextMins = Math.max(1, (Number(editFitnessDuration) || 1) + btn.delta);
                            setEditFitnessDuration(String(nextMins));
                            if (editFitnessStartTime && editFitnessStartTime.includes(':')) {
                              setEditFitnessEndTime(addMinutesToHHMM(editFitnessStartTime, nextMins));
                            }
                          }}
                          className={`py-2 rounded-xl border text-xs font-extrabold whitespace-nowrap transition ${
                            btn.delta < 0
                              ? darkMode
                                ? 'bg-slate-800 border-slate-700 text-rose-300'
                                : 'bg-rose-50 border-rose-200 text-rose-600'
                              : darkMode
                              ? 'bg-slate-800 border-slate-700 text-blue-300'
                              : 'bg-blue-50 border-blue-200 text-blue-600'
                          }`}
                        >
                          {btn.label}
                        </button>
                      ))}
                    </div>

                    <div className={`grid grid-cols-2 gap-3 pt-2 border-t ${darkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                      <div className="min-w-0">
                        <label className="block text-[10px] font-bold text-slate-400 mb-1">시작 시간</label>
                        {renderDirectTimeInputBox('fitnessEdit', 'start', editFitnessStartTime, '헬스 시작 시간', '#2563EB')}
                      </div>
                      <div className="min-w-0">
                        <label className="block text-[10px] font-bold text-slate-400 mb-1">종료 시간</label>
                        {renderDirectTimeInputBox('fitnessEdit', 'end', editFitnessEndTime, '헬스 종료 시간', '#2563EB')}
                      </div>
                    </div>
                  </div>
                )}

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

                <div className={`rounded-2xl border px-4 py-3 flex items-center justify-between shadow-xs ${cardCls}`}>
                  <div className="flex items-center gap-2">
                    <Dumbbell className="w-4 h-4 text-blue-500" />
                    <span className="text-xs font-extrabold">전체 볼륨</span>
                    {currentFitnessSummary.totalCardioMin > 0 && (
                      <span className="text-[11px] font-bold text-emerald-500">· 유산소 {currentFitnessSummary.totalCardioMin}분</span>
                    )}
                  </div>
                  <div className="text-base font-extrabold text-blue-500">
                    {fmtWeight(currentFitnessSummary.totalVolume, weightUnit)}
                  </div>
                </div>

                <div className="space-y-3">
                  {fitnessExercises.map((ex, exIdx) => {
                    const prevInfo = getPreviousExerciseStats(ex.id, workouts, selectedDate);
                    const exVolume = ex.type === 'weight'
                      ? (ex.sets || []).reduce((acc, s) => acc + (Number(s.weight) || 0) * (Number(s.reps) || 0), 0)
                      : 0;
                    const exCardioMinutes = ex.type === 'cardio'
                      ? (ex.sets || []).reduce((acc, s) => acc + (Number(s.minutes) || 0), 0)
                      : 0;

                    return (
                      <div key={`${ex.id}-${exIdx}`} className={`rounded-2xl border p-4 shadow-xs space-y-3 ${cardCls}`}>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-extrabold text-blue-500">{exIdx + 1}</span>
                              <span className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded ${darkMode ? 'bg-blue-950/80 text-blue-300' : 'bg-blue-50 text-blue-600'}`}>{ex.part}</span>
                              <h4 className="text-sm font-extrabold">{ex.name}</h4>
                            </div>
                            <div className="flex items-center gap-2 mt-1 text-[11px] font-bold">
                              {ex.type === 'cardio' ? (
                                <span className="text-emerald-500">종목 시간 {exCardioMinutes}분</span>
                              ) : (
                                <span className="text-blue-500">종목 볼륨 {fmtWeight(exVolume, weightUnit)}</span>
                              )}
                              {prevInfo && <span className="text-slate-400">· {prevInfo.label}</span>}
                            </div>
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
                                      onClick={() => openSetNumpad(exIdx, setIdx, 'weight', `${ex.name} · ${setIdx + 1}세트 무게`, weightUnit, 2.5, 0)}
                                      className={`min-w-0 flex-1 h-9 flex items-center justify-end border rounded-xl px-2.5 transition touch-manipulation ${
                                        isWeightActive
                                          ? 'border-blue-500 bg-blue-500/10'
                                          : inputCls
                                      }`}
                                    >
                                      <span className="text-xs font-extrabold truncate">{fmtWeight(s.weight, weightUnit, false)}</span>
                                      <span className="text-[11px] font-bold text-slate-400 ml-1 shrink-0">{weightUnit}</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => openSetNumpad(exIdx, setIdx, 'reps', `${ex.name} · ${setIdx + 1}세트 횟수`, '회', 1, 1)}
                                      className={`min-w-0 flex-1 h-9 flex items-center justify-end border rounded-xl px-2.5 transition touch-manipulation ${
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
                                    className={`min-w-0 flex-1 h-9 flex items-center justify-end border rounded-xl px-3 transition touch-manipulation ${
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
                                  style={{ touchAction: 'manipulation' }}
                                  className={`w-9 h-9 rounded-xl flex items-center justify-center border active:scale-95 shrink-0 select-none ${
                                    s.completed
                                      ? 'bg-blue-600 border-blue-600 text-white'
                                      : darkMode
                                      ? 'bg-slate-800 border-slate-600 text-slate-400'
                                      : 'bg-white border-slate-200 text-slate-300'
                                  }`}
                                >
                                  <Check className="w-4 h-4 pointer-events-none" />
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

                {fitnessExercises.length > 0 && (
                  <button
                    type="button"
                    onClick={handleToggleAllSetsComplete}
                    className={`w-full py-3 rounded-2xl border text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${
                      currentFitnessSummary.totalSets > 0 && currentFitnessSummary.completedSets === currentFitnessSummary.totalSets
                        ? darkMode
                          ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                          : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200/70'
                        : darkMode
                        ? 'bg-blue-950/50 border-blue-800 text-blue-300 hover:bg-blue-900/50'
                        : 'bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100'
                    }`}
                  >
                    <CheckSquare className="w-4 h-4" />
                    {currentFitnessSummary.totalSets > 0 && currentFitnessSummary.completedSets === currentFitnessSummary.totalSets
                      ? `모든 세트 체크 해제 (${currentFitnessSummary.completedSets}/${currentFitnessSummary.totalSets})`
                      : `모든 세트 한 번에 완료 체크 (${currentFitnessSummary.completedSets}/${currentFitnessSummary.totalSets})`}
                  </button>
                )}
              </div>
            )}

            {/* 2-B. 골프 입력 폼 */}
            {logSport === 'golf' && (
              <div className={`rounded-2xl border p-4 shadow-xs space-y-4 ${cardCls}`}>
                <div className="grid grid-cols-3 gap-2">
                  {[{ id: 'field', label: '필드 라운드' }, { id: 'screen', label: '스크린 골프' }, { id: 'range', label: '골프 연습장' }].map((tItem) => (
                    <button key={tItem.id} type="button" onClick={() => handleChangeGolfType(tItem.id)} className={`py-2 rounded-xl border text-xs font-extrabold transition ${golfType === tItem.id ? 'bg-emerald-600 text-white border-emerald-600' : darkMode ? 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'}`}>{tItem.label}</button>
                  ))}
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
                          ? '예: 밀리토피아, 쇼골프 김포공항점'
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
                      <input
                        type="text"
                        value={golfOutCourse}
                        onChange={(e) => setGolfOutCourse(e.target.value)}
                        placeholder="예: 레이크, 동코스"
                        className={`w-full rounded-xl border px-3 py-2 text-xs font-bold focus:outline-none focus:border-emerald-500 ${inputCls}`}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">후반 코스명</label>
                      <input
                        type="text"
                        value={golfInCourse}
                        onChange={(e) => setGolfInCourse(e.target.value)}
                        placeholder="예: 힐, 서코스"
                        className={`w-full rounded-xl border px-3 py-2 text-xs font-bold focus:outline-none focus:border-emerald-500 ${inputCls}`}
                      />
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
                  <div className={`rounded-xl border px-3.5 py-2.5 space-y-2.5 ${darkMode ? 'bg-emerald-950/40 border-emerald-800/70' : 'bg-emerald-50/70 border-emerald-200/80'}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {outdoorWeather.icon === 'rain' ? <CloudRain className="w-4 h-4 text-blue-400" /> : <Sun className="w-4 h-4 text-amber-500" />}
                        <div>
                          <div className={`text-[11px] font-extrabold ${darkMode ? 'text-emerald-200' : 'text-emerald-900'}`}>{golfVenue.trim() || '필드 기준 날씨'}</div>
                          <div className={`text-[11px] font-semibold ${darkMode ? 'text-emerald-300' : 'text-emerald-700'}`}>{outdoorWeather.condition} · 기온 {outdoorWeather.temp}°C</div>
                        </div>
                      </div>
                      <div className={`inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-lg border ${darkMode ? 'bg-slate-900 text-emerald-300 border-emerald-800' : 'bg-white/80 text-emerald-800 border-emerald-200/70'}`}>
                        <Wind className="w-3.5 h-3.5 text-emerald-500" />풍속 {fmtWind(outdoorWeather.wind, distUnit)}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-emerald-500/15">
                      <span className="text-[10px] font-bold text-slate-400">라운드 시간대</span>
                      <div className="grid grid-cols-4 gap-1">
                        {TIME_SLOTS.map((slot) => (
                          <button
                            key={slot.id}
                            type="button"
                            onClick={() => setWeatherTimeSlot(slot.id)}
                            className={`px-2 py-1 rounded-lg text-[10px] font-extrabold transition ${
                              weatherTimeSlot === slot.id
                                ? 'bg-emerald-600 text-white'
                                : darkMode
                                ? 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                                : 'bg-white text-slate-600 hover:bg-emerald-100/60'
                            }`}
                          >
                            {slot.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {(golfType === 'field' || golfType === 'screen') && (
                  <div className="space-y-2.5">
                    <input ref={smartScoreFileRef} type="file" accept="image/*" onChange={handleSmartScoreFileUpload} className="hidden" />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isSmartScoreScanning}
                        onClick={() => smartScoreFileRef.current?.click()}
                        className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-extrabold transition ${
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

                      {isSmartScoreScanning && (
                        <button
                          type="button"
                          onClick={handleCancelSmartScoreScan}
                          className={`px-3.5 py-2.5 rounded-xl border text-xs font-extrabold shrink-0 transition ${
                            darkMode
                              ? 'bg-slate-800 border-slate-700 text-rose-400 hover:bg-slate-700'
                              : 'bg-rose-50 border-rose-200 text-rose-600 hover:bg-rose-100'
                          }`}
                        >
                          인식 취소
                        </button>
                      )}
                    </div>

                    {scannedPlayers.length > 1 && (
                      <div className={`rounded-xl border p-3 space-y-2 ${darkMode ? 'bg-slate-800/90 border-emerald-700/70' : 'bg-emerald-50/70 border-emerald-300'}`}>
                        <div className="flex items-center justify-between text-[11px] font-extrabold text-emerald-500">
                          <span>동반자 포함 {scannedPlayers.length}명 인식됨 · 내 스코어를 선택하세요</span>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {scannedPlayers.map((pl, idx) => {
                            const active = selectedScannedPlayerIdx === idx;
                            return (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => applyScannedPlayerSelection(idx, scannedPlayers, golfHolePars)}
                                className={`px-3 py-2 rounded-xl border text-xs font-extrabold flex items-center justify-between transition ${
                                  active
                                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                                    : darkMode
                                    ? 'bg-slate-900 text-slate-200 border-slate-700 hover:border-emerald-600'
                                    : 'bg-white text-slate-800 border-slate-200 hover:border-emerald-400'
                                }`}
                              >
                                <span className="truncate">{pl.name || `플레이어 ${idx + 1}`}</span>
                                <span className="ml-1.5 shrink-0">{pl.totalScore ? `${pl.totalScore}타` : ''}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {golfType === 'field' || golfType === 'screen' ? (
                  <>
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <label className={`block text-xs font-extrabold ${darkMode ? 'text-slate-200' : 'text-slate-700'}`}>최종 스코어 (타수)</label>
                        {Number(golfScore) > 0 && (
                          <span className="text-xs font-extrabold text-emerald-500">
                            파 대비 {formatScoreRelativeToPar(golfScore, currentHoleSummary?.playedParSum || 72)}
                          </span>
                        )}
                      </div>
                      <div className="relative flex items-center">
                        <input
                          type="number"
                          value={golfScore}
                          onChange={(e) => setGolfScore(e.target.value)}
                          placeholder="스코어 입력 (예: 88)"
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
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 px-0.5">
                            <span>PAR 숫자를 누르면 파 3 · 4 · 5를 변경할 수 있습니다</span>
                            <button
                              type="button"
                              onClick={() => {
                                setGolfHoleScores(Array(18).fill(''));
                                setGolfHolePars([...DEFAULT_PAR_18]);
                              }}
                              className="text-rose-400 hover:underline"
                            >
                              초기화
                            </button>
                          </div>
                          <FriendsStyleScorecard
                            holeScores={golfHoleScores}
                            holePars={golfHolePars}
                            outCourse={golfOutCourse}
                            inCourse={golfInCourse}
                            darkMode={darkMode}
                            editable
                            onChangeHole={handleUpdateHoleScore}
                            onChangePar={handleUpdateHolePar}
                          />
                        </div>
                      )}
                    </div>

                    <div>
                      <label className={`block text-xs font-extrabold mb-1.5 ${darkMode ? 'text-slate-200' : 'text-slate-700'}`}>함께 친 동반자</label>
                      <div className="flex gap-2">
                        <input type="text" value={companionInput} onChange={(e) => setCompanionInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); const val = companionInput.trim(); if (val && !golfCompanions.includes(val)) setGolfCompanions([...golfCompanions, val]); setCompanionInput(''); } }} placeholder="이름 입력 후 추가" className={`flex-1 rounded-xl border px-3 py-2 text-xs font-bold focus:outline-none focus:border-emerald-500 ${inputCls}`} />
                        <button type="button" onClick={() => { const val = companionInput.trim(); if (val && !golfCompanions.includes(val)) setGolfCompanions([...golfCompanions, val]); setCompanionInput(''); }} className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-extrabold">추가</button>
                      </div>
                      {golfCompanionRecommendations.length > 0 && (
                        <div className="mt-2 space-y-1">
                          <div className="text-[10px] font-bold text-slate-400">추천 동반자 (직전·자주 함께한 순)</div>
                          <div className="flex flex-wrap gap-1.5">
                            {golfCompanionRecommendations.map((rec) => (
                              <button
                                key={rec.name}
                                type="button"
                                onClick={() => setGolfCompanions([...golfCompanions, rec.name])}
                                className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full border transition ${
                                  darkMode
                                    ? 'bg-slate-800 border-slate-700 text-emerald-300 hover:border-emerald-600'
                                    : 'bg-emerald-50/60 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                                }`}
                              >
                                <Plus className="w-3 h-3" />
                                <span>{rec.name}</span>
                                <span className="text-[9px] opacity-75">
                                  {rec.isRecent ? '직전' : `${rec.count}회`}
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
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

            {/* 2-C. 하이킹 · 러닝 · 사이클 공용 GPS 아웃도어 입력 폼 */}
            {['hiking', 'running', 'cycling'].includes(logSport) && (
              <div className="space-y-4">
                <div className="bg-slate-900 text-white rounded-2xl p-4 border border-slate-800 shadow-xs space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span style={{ color: activeLogSportMeta.hexColor }} className="text-[11px] font-bold">
                        {getSportLabel(logSport)} GPS 실시간 트래킹
                      </span>
                      <div className="text-2xl font-extrabold tracking-tight mt-0.5">{formatSeconds(gpsElapsedSec)}</div>
                      {gpsStatusText && <p className="text-[11px] text-slate-400 mt-0.5">{gpsStatusText}</p>}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {isGpsTracking && (
                        <button
                          type="button"
                          onClick={handlePauseResumeGpsTracking}
                          className={`inline-flex items-center gap-1 px-3 py-2.5 rounded-xl text-xs font-extrabold transition ${
                            isGpsPaused
                              ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                              : 'bg-slate-700 hover:bg-slate-600 text-amber-300'
                          }`}
                        >
                          {isGpsPaused ? <><Play className="w-3.5 h-3.5 fill-current" /> 재개</> : <><Pause className="w-3.5 h-3.5" /> 일시정지</>}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleToggleGpsTracking}
                        style={!isGpsTracking ? { backgroundColor: activeLogSportMeta.hexColor } : undefined}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-extrabold transition ${isGpsTracking ? 'bg-rose-600 hover:bg-rose-500' : 'hover:opacity-90'}`}
                      >
                        {isGpsTracking ? <><Square className="w-3.5 h-3.5 fill-current" /> 트래킹 종료</> : <><Navigation className="w-3.5 h-3.5" /> 트래킹 시작</>}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800 text-center">
                    <div className="bg-slate-800/80 rounded-xl py-2 px-2">
                      <div className="text-[10px] font-bold text-slate-400">이동 거리</div>
                      <div style={{ color: activeLogSportMeta.hexColor }} className="text-xs font-extrabold mt-0.5">{Number(hikingDistance) || 0}{distUnit}</div>
                    </div>
                    <div className="bg-slate-800/80 rounded-xl py-2 px-2">
                      <div className="text-[10px] font-bold text-slate-400">평균 속도</div>
                      <div className="text-xs font-extrabold text-blue-400 mt-0.5">{liveHikingPaceStats.speedKmh}</div>
                    </div>
                    <div className="bg-slate-800/80 rounded-xl py-2 px-2">
                      <div className="text-[10px] font-bold text-slate-400">평균 페이스</div>
                      <div className="text-xs font-extrabold text-emerald-400 mt-0.5">{liveHikingPaceStats.paceText}</div>
                    </div>
                  </div>

                  <GpsRouteMapCanvas
                    track={gpsTrack}
                    userCurrentPos={currentUserGeoPos}
                    onRequestLocate={() => detectNearbyHikingLocations(false, true)}
                    darkMode={darkMode}
                    forceLightMap
                    squareAspect
                    accentColor={activeLogSportMeta.hexColor}
                  />
                </div>

                <div className={`rounded-2xl border p-4 shadow-xs space-y-4 ${cardCls}`}>
                  <div className="relative">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className={`block text-xs font-extrabold ${darkMode ? 'text-slate-200' : 'text-slate-700'}`}>
                        {logSport === 'running' ? '러닝 코스 / 공원 이름' : logSport === 'cycling' ? '라이딩 코스 / 경로명' : '산 / 공원 이름'}
                      </label>
                      <button
                        type="button"
                        disabled={isDetectingNearbyHiking}
                        onClick={() => detectNearbyHikingLocations(false, false)}
                        style={{ color: activeLogSportMeta.hexColor, borderColor: activeLogSportMeta.hexColor }}
                        className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-lg border transition bg-slate-500/5"
                      >
                        <MapPin className={`w-3 h-3 ${isDetectingNearbyHiking ? 'animate-bounce' : ''}`} />
                        {isDetectingNearbyHiking ? '위치 탐색 중...' : '주변 코스 찾기'}
                      </button>
                    </div>

                    <input
                      type="text"
                      value={hikingCourse}
                      onFocus={() => setIsHikingCourseFocused(true)}
                      onBlur={() => setTimeout(() => setIsHikingCourseFocused(false), 180)}
                      onChange={(e) => setHikingCourse(e.target.value)}
                      placeholder={
                        logSport === 'running'
                          ? '예: 반포한강공원, 올림픽공원, 석촌호수'
                          : logSport === 'cycling'
                          ? '예: 한강 자전거길, 팔당댐 왕복, 남산 업힐'
                          : '예: 북한산, 아차산, 관악산'
                      }
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-xs font-bold focus:outline-none ${inputCls}`}
                    />

                    {isHikingCourseFocused && hikingCourseSuggestions.length > 0 && (
                      <div className={`absolute left-0 right-0 mt-1 rounded-xl border shadow-lg z-20 overflow-hidden ${cardCls}`}>
                        {hikingCourseSuggestions.map((item, idx) => (
                          <button key={idx} type="button" onClick={() => { setHikingCourse(item.name); setHikingDistance(String(fmtDist(item.avgDist, distUnit, false))); setHikingElevation(String(fmtEle(item.avgElev, distUnit, false))); setIsHikingCourseFocused(false); }} className={`w-full px-3.5 py-2 text-left text-xs flex items-center justify-between border-b last:border-0 ${darkMode ? 'border-slate-800 hover:bg-slate-800' : 'border-slate-50 hover:bg-slate-100'}`}>
                            <span className="font-bold">{item.name}</span>
                            <span className="text-[11px] text-slate-400">{item.region} · {fmtDist(item.avgDist, distUnit)}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {nearbyHikingPlaces.length > 0 && (
                      <div className="mt-2.5 space-y-1.5">
                        <div style={{ color: activeLogSportMeta.hexColor }} className="text-[10px] font-extrabold flex items-center gap-1">
                          <MapPin className="w-3 h-3" /> 내 주변 가까운 코스 (GPS 추천)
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
                                  if (place.avgDist) setHikingDistance(String(fmtDist(place.avgDist, distUnit, false)));
                                  if (place.avgElev) setHikingElevation(String(fmtEle(place.avgElev, distUnit, false)));
                                }}
                                style={isSelected ? { backgroundColor: activeLogSportMeta.hexColor, borderColor: activeLogSportMeta.hexColor } : undefined}
                                className={`text-[11px] font-extrabold px-2.5 py-1 rounded-full border transition ${
                                  isSelected
                                    ? 'text-white shadow-xs'
                                    : darkMode
                                    ? 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
                                    : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200/70'
                                }`}
                              >
                                {place.name} · {fmtDist(place.distKm, distUnit)}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {recentHikingCourses.filter((c) => !nearbyHikingPlaces.some((p) => p.name === c)).length > 0 && (
                      <div className="mt-2 space-y-1">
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
                        <span>직전 소요: <strong>{currentHikingGhost.lastDuration}분</strong> ({fmtSpeed(currentHikingGhost.lastSpeed, distUnit)})</span>
                        <span className="text-orange-500">코스 최고: <strong>{currentHikingGhost.bestDuration}분</strong></span>
                      </div>
                    </div>
                  )}

                  <div className={`rounded-xl border px-3.5 py-2.5 space-y-2.5 ${subSurfaceCls}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {outdoorWeather.icon === 'rain' ? <CloudRain className="w-4 h-4 text-blue-400" /> : <Sun className="w-4 h-4 text-amber-500" />}
                        <div>
                          <div className="text-[11px] font-extrabold">{hikingCourse.trim() || '코스 기준 날씨'}</div>
                          <div className="text-[11px] font-semibold text-slate-400">{outdoorWeather.condition} · 기온 {outdoorWeather.temp}°C</div>
                        </div>
                      </div>
                      <div className={`inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-lg border ${cardCls}`}>
                        <Wind style={{ color: activeLogSportMeta.hexColor }} className="w-3.5 h-3.5" />풍속 {fmtWind(outdoorWeather.wind, distUnit)}
                      </div>
                    </div>

                    {!isGpsTracking && (
                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-500/15">
                        <span className="text-[10px] font-bold text-slate-400">운동 시간대</span>
                        <div className="grid grid-cols-4 gap-1">
                          {TIME_SLOTS.map((slot) => (
                            <button
                              key={slot.id}
                              type="button"
                              onClick={() => setWeatherTimeSlot(slot.id)}
                              style={weatherTimeSlot === slot.id ? { backgroundColor: activeLogSportMeta.hexColor } : undefined}
                              className={`px-2 py-1 rounded-lg text-[10px] font-extrabold transition ${
                                weatherTimeSlot === slot.id
                                  ? 'text-white'
                                  : darkMode
                                  ? 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                                  : 'bg-white text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              {slot.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className={`block text-[11px] font-extrabold mb-1 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>이동 거리 ({distUnit})</label>
                      <input type="number" step="0.1" value={hikingDistance} onChange={(e) => setHikingDistance(e.target.value)} className={`w-full rounded-xl border px-3 py-2 text-xs font-extrabold ${inputCls}`} />
                    </div>
                    <div>
                      <label className={`block text-[11px] font-extrabold mb-1 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                        {logSport === 'cycling' ? `획득 고도 (${distUnit === 'mi' ? 'ft' : 'm'})` : `최고 고도 (${distUnit === 'mi' ? 'ft' : 'm'})`}
                      </label>
                      <input type="number" value={hikingElevation} onChange={(e) => setHikingElevation(e.target.value)} className={`w-full rounded-xl border px-3 py-2 text-xs font-extrabold ${inputCls}`} />
                    </div>
                    <div className="relative">
                      <label className={`block text-[11px] font-extrabold mb-1 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>소요 시간 (분)</label>
                      <div className="relative flex items-center">
                        <input
                          type="number"
                          value={hikingDuration}
                          onChange={(e) => {
                            const nextDurStr = e.target.value;
                            setHikingDuration(nextDurStr);
                            const durNum = Number(nextDurStr) || 0;
                            if (durNum > 0 && outdoorStartTimeInput && outdoorStartTimeInput.includes(':')) {
                              setOutdoorEndTimeInput(addMinutesToHHMM(outdoorStartTimeInput, durNum));
                            }
                          }}
                          className={`w-full rounded-xl border pl-3 pr-8 py-2 text-xs font-extrabold ${inputCls}`}
                        />
                        <button
                          type="button"
                          onClick={() => setIsOutdoorTimeMenuOpen((prev) => !prev)}
                          aria-label="시작·종료 시간 입력 옵션"
                          style={isOutdoorTimeExpanded || isOutdoorTimeMenuOpen ? { color: activeLogSportMeta.hexColor } : undefined}
                          className="absolute right-1 p-1 rounded-lg text-slate-400 hover:bg-slate-500/10 transition"
                        >
                          <MoreVertical className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {isOutdoorTimeMenuOpen && (
                        <div className={`absolute right-0 mt-1 w-40 rounded-xl border shadow-xl py-1 z-30 ${cardCls}`}>
                          <button
                            type="button"
                            onClick={() => {
                              setIsOutdoorTimeExpanded((prev) => !prev);
                              setIsOutdoorTimeMenuOpen(false);
                            }}
                            className={`w-full px-3 py-2 text-left text-xs font-extrabold flex items-center justify-between transition ${
                              darkMode ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-50 text-slate-700'
                            }`}
                          >
                            <span>{isOutdoorTimeExpanded ? '시작·종료 시간 닫기' : '시작·종료 시간'}</span>
                            {isOutdoorTimeExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {isOutdoorTimeExpanded && (
                    <div className={`rounded-xl border p-3 space-y-2.5 ${subSurfaceCls}`}>
                      <div className="flex items-center justify-between gap-2">
                        <span style={{ color: activeLogSportMeta.hexColor }} className="text-xs font-extrabold whitespace-nowrap">시간 변경</span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {[
                            {
                              label: '지금 시작',
                              apply: () => {
                                const dur = Math.max(1, Number(hikingDuration) || 60);
                                const nowStr = getCurrentHHMM();
                                setOutdoorStartTimeInput(nowStr);
                                setOutdoorEndTimeInput(addMinutesToHHMM(nowStr, dur));
                              },
                            },
                            {
                              label: '지금 종료',
                              apply: () => {
                                const dur = Math.max(1, Number(hikingDuration) || 60);
                                const nowStr = getCurrentHHMM();
                                const startStr = addMinutesToHHMM(nowStr, -dur);
                                setOutdoorStartTimeInput(startStr);
                                setOutdoorEndTimeInput(nowStr);
                              },
                            },
                          ].map((preset) => (
                            <button
                              key={preset.label}
                              type="button"
                              onClick={preset.apply}
                              className={`px-2.5 py-1 rounded-lg border text-[11px] font-extrabold whitespace-nowrap transition ${
                                darkMode
                                  ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
                                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              {preset.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="min-w-0">
                          <label className="block text-[10px] font-bold text-slate-400 mb-1">시작 시간</label>
                          {renderDirectTimeInputBox('outdoor', 'start', outdoorStartTimeInput, `${getSportLabel(logSport)} 시작 시간`, activeLogSportMeta.hexColor)}
                        </div>
                        <div className="min-w-0">
                          <label className="block text-[10px] font-bold text-slate-400 mb-1">종료 시간</label>
                          {renderDirectTimeInputBox('outdoor', 'end', outdoorEndTimeInput, `${getSportLabel(logSport)} 종료 시간`, activeLogSportMeta.hexColor)}
                        </div>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className={`block text-xs font-extrabold mb-1.5 ${darkMode ? 'text-slate-200' : 'text-slate-700'}`}>함께한 동반자</label>
                    <div className="flex gap-2">
                      <input type="text" value={hikingCompanionInput} onChange={(e) => setHikingCompanionInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); const val = hikingCompanionInput.trim(); if (val && !hikingCompanions.includes(val)) setHikingCompanions([...hikingCompanions, val]); setHikingCompanionInput(''); } }} placeholder="이름 입력 후 추가" className={`flex-1 rounded-xl border px-3 py-2 text-xs font-bold ${inputCls}`} />
                      <button type="button" style={{ backgroundColor: activeLogSportMeta.hexColor }} onClick={() => { const val = hikingCompanionInput.trim(); if (val && !hikingCompanions.includes(val)) setHikingCompanions([...hikingCompanions, val]); setHikingCompanionInput(''); }} className="px-3.5 py-2 rounded-xl text-white text-xs font-extrabold">추가</button>
                    </div>
                    {outdoorCompanionRecommendations.length > 0 && (
                      <div className="mt-2 space-y-1">
                        <div className="text-[10px] font-bold text-slate-400">추천 동반자 (직전·자주 함께한 순)</div>
                        <div className="flex flex-wrap gap-1.5">
                          {outdoorCompanionRecommendations.map((rec) => (
                            <button
                              key={rec.name}
                              type="button"
                              onClick={() => setHikingCompanions([...hikingCompanions, rec.name])}
                              style={{ borderColor: `${activeLogSportMeta.hexColor}55`, color: activeLogSportMeta.hexColor }}
                              className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full border transition ${
                                darkMode ? 'bg-slate-800 hover:bg-slate-700' : 'bg-slate-50 hover:bg-slate-100'
                              }`}
                            >
                              <Plus className="w-3 h-3" />
                              <span>{rec.name}</span>
                              <span className="text-[9px] opacity-75">
                                {rec.isRecent ? '직전' : `${rec.count}회`}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    {hikingCompanions.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {hikingCompanions.map((c, idx) => (
                          <span key={idx} className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full border ${darkMode ? activeLogSportMeta.badgeDark : activeLogSportMeta.badgeBg}`}>{c}<button type="button" onClick={() => setHikingCompanions(hikingCompanions.filter((_, i) => i !== idx))}><X className="w-3 h-3" /></button></span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className={`block text-xs font-extrabold mb-1.5 ${darkMode ? 'text-slate-200' : 'text-slate-700'}`}>활동 메모</label>
                    <textarea rows={2} value={hikingMemo} onChange={(e) => setHikingMemo(e.target.value)} placeholder="코스 컨디션, 페이스, 풍경 등을 자유롭게 기록해 보세요." className={`w-full rounded-xl border px-3 py-2 text-xs font-medium ${inputCls}`} />
                  </div>
                </div>
              </div>
            )}

            {/* 2-D. 수영 입력 폼 */}
            {logSport === 'swimming' && (
              <div className={`rounded-2xl border p-4 shadow-xs space-y-4 ${cardCls}`}>
                <div className="relative">
                  <label className={`block text-xs font-extrabold mb-1.5 ${darkMode ? 'text-slate-200' : 'text-slate-700'}`}>
                    수영장 / 장소 이름
                  </label>
                  <input
                    type="text"
                    value={swimVenue}
                    onFocus={() => setIsSwimVenueFocused(true)}
                    onBlur={() => setTimeout(() => setIsSwimVenueFocused(false), 180)}
                    onChange={(e) => setSwimVenue(e.target.value)}
                    placeholder="예: 올림픽수영장, 구민체육센터, 호텔 수영장"
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-xs font-bold focus:outline-none focus:border-cyan-500 ${inputCls}`}
                  />

                  {isSwimVenueFocused && swimVenueSuggestions.length > 0 && (
                    <div className={`absolute left-0 right-0 mt-1 rounded-xl border shadow-lg z-20 overflow-hidden ${cardCls}`}>
                      {swimVenueSuggestions.map((item, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => { setSwimVenue(item.name); setIsSwimVenueFocused(false); }}
                          className={`w-full px-3.5 py-2 text-left text-xs flex items-center justify-between border-b last:border-0 ${darkMode ? 'border-slate-800 hover:bg-slate-800' : 'border-slate-50 hover:bg-cyan-50'}`}
                        >
                          <span className="font-bold">{item.name}</span>
                          <span className="text-[11px] text-slate-400">{item.region}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {recentSwimVenues.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {recentSwimVenues.slice(0, 4).map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => setSwimVenue(v)}
                          className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${darkMode ? 'bg-cyan-950/60 text-cyan-300 border-cyan-800' : 'bg-cyan-50 text-cyan-700 border-cyan-200/80'}`}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className={`block text-xs font-extrabold ${darkMode ? 'text-slate-200' : 'text-slate-700'}`}>
                    수영장 길이 (레인 기준)
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { len: 25, label: '25m 레인' },
                      { len: 50, label: '50m 레인' },
                      { len: 0, label: '직접 거리 입력' },
                    ].map((opt) => (
                      <button
                        key={opt.len}
                        type="button"
                        onClick={() => handleSelectSwimPoolLength(opt.len)}
                        className={`py-2 rounded-xl border text-xs font-extrabold transition ${
                          swimPoolLength === opt.len
                            ? 'bg-cyan-600 text-white border-cyan-600'
                            : darkMode
                            ? 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className={`block text-[11px] font-extrabold mb-1 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>바퀴 수 (랩)</label>
                    <input
                      type="number"
                      value={swimLaps}
                      onChange={(e) => handleChangeSwimLaps(e.target.value)}
                      placeholder="20"
                      className={`w-full rounded-xl border px-3 py-2 text-xs font-extrabold ${inputCls}`}
                    />
                  </div>
                  <div>
                    <label className={`block text-[11px] font-extrabold mb-1 text-cyan-500`}>총 거리 (m)</label>
                    <input
                      type="number"
                      step="25"
                      value={swimDistance}
                      onChange={(e) => handleChangeSwimDistance(e.target.value)}
                      placeholder="500"
                      className={`w-full rounded-xl border px-3 py-2 text-xs font-extrabold border-cyan-500/50 ${inputCls}`}
                    />
                  </div>
                  <div className="relative">
                    <label className={`block text-[11px] font-extrabold mb-1 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>운동 시간 (분)</label>
                    <div className="relative flex items-center">
                      <input
                        type="number"
                        value={swimDuration}
                        onChange={(e) => {
                          const nextDurStr = e.target.value;
                          setSwimDuration(nextDurStr);
                          const durNum = Number(nextDurStr) || 0;
                          if (durNum > 0 && swimStartTimeInput && swimStartTimeInput.includes(':')) {
                            setSwimEndTimeInput(addMinutesToHHMM(swimStartTimeInput, durNum));
                          }
                        }}
                        placeholder="45"
                        className={`w-full rounded-xl border pl-3 pr-8 py-2 text-xs font-extrabold ${inputCls}`}
                      />
                      <button
                        type="button"
                        onClick={() => setIsSwimTimeMenuOpen((prev) => !prev)}
                        aria-label="수영 시작·종료 시간 옵션"
                        className={`absolute right-1 p-1 rounded-lg transition ${
                          isSwimTimeExpanded || isSwimTimeMenuOpen ? 'text-cyan-500' : 'text-slate-400 hover:bg-slate-500/10'
                        }`}
                      >
                        <MoreVertical className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {isSwimTimeMenuOpen && (
                      <div className={`absolute right-0 mt-1 w-40 rounded-xl border shadow-xl py-1 z-30 ${cardCls}`}>
                        <button
                          type="button"
                          onClick={() => {
                            setIsSwimTimeExpanded((prev) => !prev);
                            setIsSwimTimeMenuOpen(false);
                          }}
                          className={`w-full px-3 py-2 text-left text-xs font-extrabold flex items-center justify-between transition ${
                            darkMode ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          <span>{isSwimTimeExpanded ? '시작·종료 시간 닫기' : '시작·종료 시간'}</span>
                          {isSwimTimeExpanded ? <ChevronUp className="w-3.5 h-3.5 text-cyan-500" /> : <ChevronDown className="w-3.5 h-3.5 text-cyan-500" />}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {isSwimTimeExpanded && (
                  <div className={`rounded-xl border p-3 space-y-2.5 ${subSurfaceCls}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-cyan-500 whitespace-nowrap">시간 변경</span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {[
                          {
                            label: '지금 시작',
                            apply: () => {
                              const dur = Math.max(1, Number(swimDuration) || 45);
                              const nowStr = getCurrentHHMM();
                              setSwimStartTimeInput(nowStr);
                              setSwimEndTimeInput(addMinutesToHHMM(nowStr, dur));
                            },
                          },
                          {
                            label: '지금 종료',
                            apply: () => {
                              const dur = Math.max(1, Number(swimDuration) || 45);
                              const nowStr = getCurrentHHMM();
                              setSwimStartTimeInput(addMinutesToHHMM(nowStr, -dur));
                              setSwimEndTimeInput(nowStr);
                            },
                          },
                        ].map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={preset.apply}
                            className={`px-2.5 py-1 rounded-lg border text-[11px] font-extrabold whitespace-nowrap transition ${
                              darkMode
                                ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="min-w-0">
                        <label className="block text-[10px] font-bold text-slate-400 mb-1">시작 시간</label>
                        {renderDirectTimeInputBox('swim', 'start', swimStartTimeInput, '수영 시작 시간', '#06B6D4')}
                      </div>
                      <div className="min-w-0">
                        <label className="block text-[10px] font-bold text-slate-400 mb-1">종료 시간</label>
                        {renderDirectTimeInputBox('swim', 'end', swimEndTimeInput, '수영 종료 시간', '#06B6D4')}
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className={`block text-xs font-extrabold ${darkMode ? 'text-slate-200' : 'text-slate-700'}`}>영법 선택 (복수 선택 가능)</label>
                    <span className="text-[11px] font-bold text-cyan-500">{swimStrokes.join(' · ')}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {SWIM_STROKE_OPTIONS.map((stroke) => {
                      const active = swimStrokes.includes(stroke);
                      return (
                        <button
                          key={stroke}
                          type="button"
                          onClick={() => handleToggleSwimStroke(stroke)}
                          className={`px-3 py-2 rounded-xl border text-xs font-extrabold transition ${
                            active
                              ? 'bg-cyan-600 text-white border-cyan-600 shadow-2xs'
                              : darkMode
                              ? 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {stroke}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className={`block text-xs font-extrabold mb-1.5 ${darkMode ? 'text-slate-200' : 'text-slate-700'}`}>수영 메모</label>
                  <textarea
                    rows={2}
                    value={swimMemo}
                    onChange={(e) => setSwimMemo(e.target.value)}
                    placeholder="인터벌 훈련, 킥판 연습, 호흡 감각 등을 기록해 보세요."
                    className={`w-full rounded-xl border px-3 py-2 text-xs font-medium ${inputCls}`}
                  />
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={isSyncingWatchData}
              onClick={handleSaveWorkout}
              className={`w-full py-3.5 rounded-2xl text-white text-sm font-extrabold shadow-md transition disabled:opacity-60 ${activeLogSportMeta.saveBtnCls}`}
            >
              {isSyncingWatchData
                ? t.syncingWatch
                : editingWorkoutId
                ? t.updateWorkout
                : t.saveWorkout}
            </button>

            {editingWorkoutId && (
              <div className="text-center pt-0.5">
                <button
                  type="button"
                  onClick={handleCancelEditing}
                  className="text-[11px] font-semibold text-slate-400 hover:text-slate-300 underline underline-offset-4 transition"
                >
                  수정 취소
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: 통계 */}
        {activeTab === 'stats' && (
          <div className="space-y-4">
            <div className={`rounded-2xl border p-4 shadow-xs space-y-3 ${cardCls}`}>
              <div className="grid grid-cols-3 gap-1.5">
                {[{ id: 'thisWeek', label: t.thisWeek }, { id: 'thisMonth', label: t.thisMonth }, { id: 'custom', label: t.selectPeriod }].map((p) => (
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

              {enabledSports.length > 1 && (
                <div className="grid grid-cols-4 gap-1.5 pt-1">
                  {[
                    {
                      id: 'all',
                      label: t.allSports,
                      activeCls: darkMode
                        ? 'bg-slate-100 text-slate-900 border-slate-100'
                        : 'bg-slate-900 text-white border-slate-900',
                    },
                    ...enabledSports.map((spId) => ({
                      id: spId,
                      label: getSportLabel(spId),
                      activeCls: SPORT_META[spId].activeBg,
                    })),
                  ].map((sp) => (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => setStatsSport(sp.id)}
                      className={`py-2 px-1 rounded-xl border text-xs font-extrabold text-center truncate transition ${
                        statsSport === sp.id
                          ? sp.activeCls
                          : darkMode
                          ? 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {sp.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {statsAchievementBadges.length > 0 && (
              <div className="grid grid-cols-2 gap-2.5">
                {statsAchievementBadges.map((b, idx) => {
                  const toneIconCls =
                    b.tone === 'blue'
                      ? 'bg-blue-500/15 text-blue-500'
                      : b.tone === 'emerald'
                      ? 'bg-emerald-500/15 text-emerald-500'
                      : b.tone === 'orange'
                      ? 'bg-orange-500/15 text-orange-500'
                      : b.tone === 'rose'
                      ? 'bg-rose-500/15 text-rose-500'
                      : b.tone === 'indigo'
                      ? 'bg-indigo-500/15 text-indigo-500'
                      : b.tone === 'cyan'
                      ? 'bg-cyan-500/15 text-cyan-500'
                      : b.tone === 'amber'
                      ? 'bg-amber-500/15 text-amber-500'
                      : 'bg-slate-500/15 text-slate-400';

                  return (
                    <div key={idx} className={`rounded-2xl border p-3 flex items-start gap-2.5 shadow-xs ${cardCls}`}>
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${toneIconCls}`}>
                        {b.icon === 'flame' ? <Flame className="w-4 h-4" /> : b.icon === 'calendar' ? <CalendarIcon className="w-4 h-4" /> : <Trophy className="w-4 h-4" />}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold truncate">{b.title}</div>
                        <div className="text-[10px] font-medium text-slate-400 mt-0.5 leading-snug">{b.sub}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-3 gap-2.5">
              <div className={`rounded-2xl border p-3.5 text-center shadow-xs ${cardCls}`}><div className="text-[11px] font-bold text-slate-400">{t.totalSessions}</div><div className="text-xl font-extrabold mt-1">{periodStats.totalCount}회</div></div>
              <div className={`rounded-2xl border p-3.5 text-center shadow-xs ${cardCls}`}><div className="text-[11px] font-bold text-slate-400">{t.totalTime}</div><div className="text-xl font-extrabold text-blue-500 mt-1">{periodStats.totalMinutes}분</div></div>
              <div className={`rounded-2xl border p-3.5 text-center shadow-xs ${cardCls}`}><div className="text-[11px] font-bold text-slate-400">{t.activeDays}</div><div className="text-xl font-extrabold text-emerald-500 mt-1">{periodStats.activeDays}일</div></div>
            </div>

            {statsSport === 'all' && enabledSports.length > 1 && (
              <div className="space-y-4">
                <div className={`rounded-2xl border p-4 shadow-xs space-y-3.5 ${cardCls}`}>
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-extrabold">종목별 운동 균형 (밸런스)</h4>
                    <span className="text-[11px] font-bold text-slate-400">총 {periodStats.totalCount}회 기준</span>
                  </div>

                  {periodStats.totalCount > 0 ? (
                    <>
                      <div className="w-full h-3.5 rounded-full overflow-hidden flex bg-slate-800/30">
                        {enabledSports.map((spId) =>
                          (allTabDashboard.counts[spId] || 0) > 0 ? (
                            <div
                              key={spId}
                              style={{ width: `${allTabDashboard.pct[spId] || 0}%` }}
                              className={`${SPORT_META[spId].dotColor} h-full transition-all`}
                            />
                          ) : null
                        )}
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-center">
                        {enabledSports.map((spId) => (
                          <div key={spId} className={`rounded-xl p-2 border ${subSurfaceCls}`}>
                            <div className={`flex items-center justify-center gap-1 text-[11px] font-bold ${SPORT_META[spId].textColor}`}>
                              <span className={`w-2 h-2 rounded-full ${SPORT_META[spId].dotColor}`} /> {getSportLabel(spId)}
                            </div>
                            <div className="text-xs font-extrabold mt-0.5">{allTabDashboard.counts[spId] || 0}회 ({allTabDashboard.pct[spId] || 0}%)</div>
                          </div>
                        ))}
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

                  {enabledSports.map((spId) => {
                    const meta = SPORT_META[spId];
                    let summarySub = '기간 내 기록 없음';
                    if (spId === 'fitness' && allTabDashboard.counts.fitness > 0) {
                      summarySub = `${allTabDashboard.counts.fitness}회 실시 · 총 ${fmtWeight(allTabDashboard.fitnessVolSum, weightUnit)}`;
                    } else if (spId === 'golf') {
                      if (allTabDashboard.golfAvg !== null) summarySub = `평균 ${allTabDashboard.golfAvg}타 · 베스트 ${allTabDashboard.golfBest}타`;
                      else if (allTabDashboard.counts.golf > 0) summarySub = `연습장 ${allTabDashboard.counts.golf}회 실시`;
                    } else if (spId === 'hiking' && allTabDashboard.counts.hiking > 0) {
                      summarySub = `총 ${fmtDist(allTabDashboard.hikingDistSum, distUnit)} · 최고 고도 ${fmtEle(allTabDashboard.hikingMaxEle, distUnit)}`;
                    } else if (spId === 'running' && allTabDashboard.counts.running > 0) {
                      summarySub = `${allTabDashboard.counts.running}회 실시 · 누적 ${fmtDist(allTabDashboard.runningDistSum, distUnit)}`;
                    } else if (spId === 'cycling' && allTabDashboard.counts.cycling > 0) {
                      summarySub = `${allTabDashboard.counts.cycling}회 실시 · 누적 ${fmtDist(allTabDashboard.cyclingDistSum, distUnit)}`;
                    } else if (spId === 'swimming' && allTabDashboard.counts.swimming > 0) {
                      summarySub = `${allTabDashboard.counts.swimming}회 실시 · 누적 ${allTabDashboard.swimmingDistSum.toLocaleString()}m`;
                    }

                    return (
                      <button
                        key={spId}
                        type="button"
                        onClick={() => setStatsSport(spId)}
                        className={`w-full rounded-2xl border p-3.5 flex items-center justify-between text-left transition ${cardCls}`}
                      >
                        <div className="flex items-center gap-3">
                          <div style={{ backgroundColor: `${meta.hexColor}20`, color: meta.hexColor }} className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0">
                            {renderSportIcon(spId, 'w-4 h-4')}
                          </div>
                          <div>
                            <div className="text-xs font-extrabold">{getSportLabel(spId)} 성과 요약</div>
                            <div className="text-[11px] text-slate-400 mt-0.5">{summarySub}</div>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400" />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 헬스 개별 탭 */}
            {statsSport === 'fitness' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2.5">
                  <div className={`rounded-2xl border p-3.5 shadow-xs ${cardCls}`}>
                    <div className="text-[11px] font-bold text-slate-400">기간 내 총 리프팅 볼륨</div>
                    <div className="text-lg font-extrabold text-blue-500 mt-1">
                      {fmtWeight(fitnessAnalytics.totalWeightVolume, weightUnit)}
                    </div>
                    <div className="text-[10px] font-medium text-slate-400 mt-0.5">
                      {fitnessAnalytics.sessionCount > 0
                        ? `1회 평균 ${fmtWeight(Math.round(fitnessAnalytics.totalWeightVolume / fitnessAnalytics.sessionCount), weightUnit)}`
                        : '기록 없음'}
                    </div>
                  </div>
                  <div className={`rounded-2xl border p-3.5 shadow-xs ${cardCls}`}>
                    <div className="text-[11px] font-bold text-slate-400">총 완료 세트 수</div>
                    <div className="text-lg font-extrabold mt-1">
                      {fitnessAnalytics.totalCompletedSets}세트
                    </div>
                    <div className="text-[10px] font-medium text-slate-400 mt-0.5">
                      {fitnessAnalytics.sessionCount > 0
                        ? `세션당 평균 ${(fitnessAnalytics.totalCompletedSets / fitnessAnalytics.sessionCount).toFixed(1)}세트`
                        : '기록 없음'}
                    </div>
                  </div>
                </div>

                {fitnessAnalytics.partBreakdown.length > 0 && (
                  <div className={`rounded-2xl border p-4 shadow-xs space-y-3 ${cardCls}`}>
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-extrabold">부위별 운동 비중 (세트 · 볼륨)</h4>
                      <span className="text-[11px] font-bold text-slate-400">기간 내 누적 기준</span>
                    </div>
                    <div className="space-y-2.5">
                      {fitnessAnalytics.partBreakdown.map((item) => (
                        <div key={item.part} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <div className="flex items-center gap-1.5">
                              <span className="font-extrabold">{item.part}</span>
                              <span className="text-[11px] font-bold text-slate-400">
                                {item.sets}세트 ({item.setPct}%)
                              </span>
                            </div>
                            <span className="text-[11px] font-extrabold text-blue-500">
                              {item.volume > 0 ? fmtWeight(item.volume, weightUnit) : `${item.minutes}분`}
                            </span>
                          </div>
                          <div className={`w-full h-2 rounded-full overflow-hidden ${darkMode ? 'bg-slate-800' : 'bg-slate-100'}`}>
                            <div
                              style={{ width: `${Math.max(6, item.setPct)}%` }}
                              className="h-full bg-blue-600 rounded-full transition-all"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {fitnessAnalytics.topPRs.length > 0 && (
                  <div className={`rounded-2xl border p-4 shadow-xs space-y-3 ${cardCls}`}>
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-extrabold">종목별 최고 중량 & 추정 1RM (PR)</h4>
                      <span className="text-[11px] font-bold text-blue-500">Epley 1RM 기준</span>
                    </div>
                    <div className="space-y-2">
                      {fitnessAnalytics.topPRs.map((pr) => (
                        <button
                          key={pr.id}
                          type="button"
                          onClick={() => {
                            setStatsExerciseId(pr.id);
                            setStatsExerciseMetric('maxWeight');
                          }}
                          className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-left transition ${subSurfaceCls} hover:border-blue-500`}
                        >
                          <div className="min-w-0 pr-2">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] font-extrabold text-blue-500">[{pr.part}]</span>
                              <span className="text-xs font-extrabold truncate">{pr.name}</span>
                            </div>
                            <div className="text-[10px] text-slate-400 mt-0.5">
                              최고 세트: {fmtWeight(pr.maxWeight, weightUnit)} × {pr.bestReps}회 ({formatShortDate(pr.date)})
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-[10px] font-bold text-slate-400">추정 1RM</div>
                            <div className="text-xs font-extrabold text-blue-500">{fmtWeight(pr.est1RM, weightUnit)}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className={`rounded-2xl border p-4 shadow-xs space-y-4 ${cardCls}`}>
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-extrabold">루틴별 총 볼륨(중량) 추이</h4>
                    <select
                      value={statsRoutineFilter}
                      onChange={(e) => {
                        hasUserChangedRoutineFilterRef.current = true;
                        setStatsRoutineFilter(e.target.value);
                      }}
                      className={`text-xs font-bold rounded-lg border px-2.5 py-1 ${inputCls}`}
                    >
                      {routines.map((rt) => <option key={rt.id} value={rt.name}>{rt.name}</option>)}
                    </select>
                  </div>
                  <LineTrendChart data={routineVolumeHistory} color="#2563EB" unit={weightUnit} darkMode={darkMode} onPointClick={handleJumpToDateRecord} />

                  <div className={`pt-3 border-t space-y-3 ${darkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <h4 className="text-xs font-extrabold">종목별 성장 추이</h4>
                      <div className="flex items-center gap-1.5">
                        {selectedExerciseObj?.type !== 'cardio' && (
                          <div className={`inline-flex p-0.5 rounded-lg border text-[10px] font-extrabold ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-100 border-slate-200'}`}>
                            <button
                              type="button"
                              onClick={() => setStatsExerciseMetric('maxWeight')}
                              className={`px-2 py-0.5 rounded-md transition ${statsExerciseMetric === 'maxWeight' ? 'bg-blue-600 text-white' : 'text-slate-400'}`}
                            >
                              최고중량
                            </button>
                            <button
                              type="button"
                              onClick={() => setStatsExerciseMetric('volume')}
                              className={`px-2 py-0.5 rounded-md transition ${statsExerciseMetric === 'volume' ? 'bg-blue-600 text-white' : 'text-slate-400'}`}
                            >
                              총볼륨
                            </button>
                          </div>
                        )}
                        {periodPerformedExercises.length > 0 && (
                          <select value={activeStatsExerciseId} onChange={(e) => setStatsExerciseId(e.target.value)} className={`text-xs font-bold rounded-lg border px-2 py-1 max-w-[140px] ${inputCls}`}>
                            {periodPerformedExercises.map((ex) => (
                              <option key={ex.id} value={ex.id}>{ex.name}</option>
                            ))}
                          </select>
                        )}
                      </div>
                    </div>
                    {periodPerformedExercises.length > 0 ? (
                      <LineTrendChart
                        data={exerciseHistory}
                        color="#3B82F6"
                        unit={selectedExerciseObj?.type === 'cardio' ? '분' : weightUnit}
                        darkMode={darkMode}
                        onPointClick={handleJumpToDateRecord}
                      />
                    ) : (
                      <div className={`py-8 text-center text-xs rounded-xl border border-dashed ${darkMode ? 'text-slate-400 bg-slate-800/40 border-slate-700' : 'text-slate-400 bg-slate-50 border-slate-200'}`}>
                        선택한 기간에 기록된 헬스 종목이 없습니다.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 골프 개별 탭 */}
            {statsSport === 'golf' && (
              <div className="space-y-4">
                <div className={`rounded-2xl border p-4 shadow-xs space-y-3 ${cardCls}`}>
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-extrabold">골프 스코어 추이</h4>
                    <div className="flex gap-1">
                      {[{ id: 'field', label: '필드' }, { id: 'screen', label: '스크린' }].map((tItem) => (
                        <button key={tItem.id} type="button" onClick={() => setStatsGolfType(tItem.id)} className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${statsGolfType === tItem.id ? 'bg-emerald-600 text-white' : darkMode ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-600'}`}>{tItem.label}</button>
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
                            <span className="text-emerald-500 font-extrabold">라베 {yr.bestScore}타 ({formatScoreRelativeToPar(yr.bestScore, 72)})</span>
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

            {/* 하이킹 개별 탭 */}
            {statsSport === 'hiking' && (
              <div className={`rounded-2xl border p-4 shadow-xs space-y-4 ${cardCls}`}>
                <h4 className="text-xs font-extrabold">하이킹 누적 이동 거리 ({distUnit})</h4>
                <LineTrendChart data={hikingDistanceCumulativeHistory} color="#F97316" unit={distUnit} darkMode={darkMode} onPointClick={handleJumpToDateRecord} />
                <div className={`pt-3 border-t space-y-3 ${darkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                  <h4 className="text-xs font-extrabold">하이킹 누적 최고 고도 합계 ({distUnit === 'mi' ? 'ft' : 'm'})</h4>
                  <LineTrendChart data={hikingElevationCumulativeHistory} color="#EA580C" unit={distUnit === 'mi' ? 'ft' : 'm'} darkMode={darkMode} onPointClick={handleJumpToDateRecord} />
                </div>
              </div>
            )}

            {/* 러닝 개별 탭 */}
            {statsSport === 'running' && (
              <div className={`rounded-2xl border p-4 shadow-xs space-y-3 ${cardCls}`}>
                <h4 className="text-xs font-extrabold text-rose-500">러닝 세션별 거리 추이 ({distUnit})</h4>
                <LineTrendChart data={runningDistanceHistory} color="#F43F5E" unit={distUnit} darkMode={darkMode} onPointClick={handleJumpToDateRecord} />
              </div>
            )}

            {/* 사이클 개별 탭 */}
            {statsSport === 'cycling' && (
              <div className={`rounded-2xl border p-4 shadow-xs space-y-3 ${cardCls}`}>
                <h4 className="text-xs font-extrabold text-indigo-500">사이클 주행 거리 추이 ({distUnit})</h4>
                <LineTrendChart data={cyclingDistanceHistory} color="#6366F1" unit={distUnit} darkMode={darkMode} onPointClick={handleJumpToDateRecord} />
              </div>
            )}

            {/* 수영 개별 탭 */}
            {statsSport === 'swimming' && (
              <div className={`rounded-2xl border p-4 shadow-xs space-y-3 ${cardCls}`}>
                <h4 className="text-xs font-extrabold text-cyan-500">수영 세션별 거리 추이 (m)</h4>
                <LineTrendChart data={swimmingDistanceHistory} color="#06B6D4" unit="m" darkMode={darkMode} onPointClick={handleJumpToDateRecord} />
              </div>
            )}

            <div className="space-y-2">
              <h4 className={`text-xs font-extrabold px-0.5 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>기간 내 운동 기록 ({displayedHistoryList.length}건)</h4>
              {displayedHistoryList.map((w) => {
                const m = SPORT_META[w.sport] || SPORT_META.fitness;
                const titleText =
                  w.sport === 'fitness'
                    ? w.routineName
                    : w.sport === 'golf' || w.sport === 'swimming'
                    ? w.venue
                    : w.course;
                return (
                  <button key={w.id} type="button" onClick={() => handleJumpToDateRecord(w.date)} className={`w-full rounded-xl border p-3 flex items-center justify-between text-left transition ${darkMode ? 'bg-slate-900 border-slate-800 hover:border-blue-700' : 'bg-white border-slate-200/80 hover:border-blue-300'}`}>
                    <div className="flex items-center gap-2.5">
                      <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded border ${darkMode ? m.badgeDark : m.badgeBg}`}>{getSportLabel(w.sport)}</span>
                      <div>
                        <div className="text-xs font-extrabold">{titleText}</div>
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

      {/* 운동 종목 추가 모달 */}
      {isAddExerciseOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
            className={`w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 max-h-[88vh] flex flex-col space-y-3 border ${cardCls}`}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold">운동 종목 추가</h3>
                <p className="text-[11px] text-slate-400 font-medium">주요 기구·프리웨이트 우선 · 검색 시 전체 조회</p>
              </div>
              <button type="button" onClick={() => setIsAddExerciseOpen(false)} className={`p-1.5 rounded-lg ${darkMode ? 'text-slate-400 hover:bg-slate-800' : 'text-slate-400 hover:bg-slate-100'}`}><X className="w-5 h-5" /></button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={exerciseSearch}
                onChange={(e) => setExerciseSearch(e.target.value)}
                placeholder="운동 이름 검색 (예: 펙덱, 클린, 케이블...)"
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
                      className="w-full py-2 mt-1 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 text-slate-400 hover:text-slate-300"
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
              style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
              className={`w-full max-w-xl rounded-t-3xl border-t p-4 shadow-2xl space-y-3 ${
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

      {/* 모던 커스텀 시간 선택 바텀시트 (오전/오후 · 시 · 분) */}
      {timePickerTarget && (() => {
        const curHHMM = getTimePickerCurrentHHMM();
        const [rawH, rawM] = curHHMM.split(':').map(Number);
        const isPM = rawH >= 12;
        const h12 = rawH % 12 === 0 ? 12 : rawH % 12;
        const minuteVal = Number.isNaN(rawM) ? 0 : rawM;
        const pickerAccent = getActiveTimePickerAccent(timePickerTarget, logSport);

        const hour12List = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
        const minuteList = Array.from({ length: 60 }, (_, idx) => idx);

        const updateParts = (nextIsPM, nextH12, nextMin) => {
          const base24 = nextH12 === 12 ? (nextIsPM ? 12 : 0) : nextIsPM ? nextH12 + 12 : nextH12;
          const formatted = `${String(base24).padStart(2, '0')}:${String(nextMin).padStart(2, '0')}`;
          applyTimePickerSelection(formatted);
        };

        return (
          <div onClick={() => setTimePickerTarget(null)} className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[1px] flex items-end justify-center">
            <div
              onClick={(e) => e.stopPropagation()}
              style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
              className={`w-full max-w-xl rounded-t-3xl border-t p-5 shadow-2xl space-y-4 ${
                darkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] font-bold text-slate-400">{timePickerTarget.label}</div>
                  <div style={{ color: pickerAccent }} className="text-xl font-extrabold tracking-tight mt-0.5 tabular-nums">
                    {formatHHMMKorean(curHHMM)} <span className="text-xs font-bold text-slate-400">({curHHMM})</span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => applyTimePickerSelection(getCurrentHHMM())}
                    className={`px-3 py-2 rounded-xl border text-xs font-extrabold ${subSurfaceCls}`}
                  >
                    현재 시각
                  </button>
                  <button
                    type="button"
                    onClick={() => setTimePickerTarget(null)}
                    style={{ backgroundColor: pickerAccent }}
                    className="px-4 py-2 rounded-xl text-white text-xs font-extrabold shadow-xs"
                  >
                    완료
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className={`rounded-2xl border p-2 ${subSurfaceCls}`}>
                  <div className="text-[10px] font-bold text-slate-400 text-center pb-1">구분</div>
                  <VerticalWheelColumn
                    items={['AM', 'PM']}
                    selectedValue={isPM ? 'PM' : 'AM'}
                    onSelect={(val) => updateParts(val === 'PM', h12, minuteVal)}
                    accentHex={pickerAccent}
                    formatItem={(v) => (v === 'AM' ? '오전' : '오후')}
                    darkMode={darkMode}
                  />
                </div>

                <div className={`rounded-2xl border p-2 ${subSurfaceCls}`}>
                  <div className="text-[10px] font-bold text-slate-400 text-center pb-1">시</div>
                  <VerticalWheelColumn
                    items={hour12List}
                    selectedValue={h12}
                    onSelect={(val) => updateParts(isPM, val, minuteVal)}
                    accentHex={pickerAccent}
                    formatItem={(v) => `${String(v).padStart(2, '0')}시`}
                    darkMode={darkMode}
                  />
                </div>

                <div className={`rounded-2xl border p-2 ${subSurfaceCls}`}>
                  <div className="text-[10px] font-bold text-slate-400 text-center pb-1">분</div>
                  <VerticalWheelColumn
                    items={minuteList}
                    selectedValue={minuteVal}
                    onSelect={(val) => updateParts(isPM, h12, val)}
                    accentHex={pickerAccent}
                    formatItem={(v) => `${String(v).padStart(2, '0')}분`}
                    darkMode={darkMode}
                  />
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* 헬스 하단 고정 바 */}
      {activeTab === 'log' && logSport === 'fitness' && !editingWorkoutId && (
        <div
          style={{ bottom: 'calc(4.15rem + env(safe-area-inset-bottom))' }}
          className="fixed left-1/2 -translate-x-1/2 w-full max-w-xl px-4 z-40"
        >
          {isWorkoutTimePopupOpen && (
            <div className={`mb-2 rounded-2xl border p-3.5 shadow-2xl space-y-2.5 ${cardCls}`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-blue-500">운동 시간 조절 ({formatSeconds(workoutElapsedSec)})</span>
                <button type="button" onClick={() => setIsWorkoutTimePopupOpen(false)} className="text-slate-400 hover:text-slate-200"><X className="w-4 h-4" /></button>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { label: '-5분', sec: -300 },
                  { label: '-1분', sec: -60 },
                  { label: '+1분', sec: 60 },
                  { label: '+5분', sec: 300 },
                ].map((btn) => (
                  <button
                    key={btn.label}
                    type="button"
                    onClick={() => handleAdjustWorkoutSeconds(btn.sec)}
                    className={`py-2 rounded-xl border text-xs font-extrabold transition ${
                      btn.sec < 0
                        ? darkMode ? 'bg-slate-800 border-slate-700 text-rose-300 hover:bg-slate-700' : 'bg-rose-50 border-rose-200 text-rose-600 hover:bg-rose-100'
                        : darkMode ? 'bg-slate-800 border-slate-700 text-blue-300 hover:bg-slate-700' : 'bg-blue-50 border-blue-200 text-blue-600 hover:bg-blue-100'
                    }`}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {isRestConfigPopupOpen && (
            <div className={`mb-2 rounded-2xl border p-3.5 shadow-2xl space-y-2.5 ${cardCls}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Timer className="w-4 h-4 text-blue-500" />
                  <span className="text-xs font-extrabold">휴식 타이머 설정</span>
                  <button
                    type="button"
                    onClick={() => {
                      setRestTimerEnabled((prev) => {
                        const next = !prev;
                        if (!next) { setIsRestRunning(false); setRestEndEpochMs(null); }
                        return next;
                      });
                    }}
                    className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full transition ${
                      restTimerEnabled ? 'bg-blue-600 text-white' : 'bg-slate-700 text-slate-400'
                    }`}
                  >
                    {restTimerEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>
                <button type="button" onClick={() => setIsRestConfigPopupOpen(false)} className="text-slate-400 hover:text-slate-200"><X className="w-4 h-4" /></button>
              </div>

              <div className="grid grid-cols-5 gap-1.5">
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
                    className={`py-1.5 rounded-xl text-[11px] font-extrabold border transition ${
                      restDurationSec === sec
                        ? 'bg-blue-600 text-white border-blue-600'
                        : darkMode
                        ? 'bg-slate-800 border-slate-700 text-slate-300'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    {sec >= 60 ? `${sec / 60}분` : `${sec}초`}
                  </button>
                ))}
              </div>

              {isRestRunning && (
                <button
                  type="button"
                  onClick={() => { setIsRestRunning(false); setRestEndEpochMs(null); setRestRemainingSec(0); }}
                  className="w-full py-1.5 rounded-xl bg-slate-700 text-white text-[11px] font-extrabold"
                >
                  현재 휴식 타이머 건너뛰기
                </button>
              )}
            </div>
          )}

          {!workoutStartTime && workoutElapsedSec === 0 ? (
            <div className={`rounded-2xl border p-2 shadow-xl backdrop-blur-md grid grid-cols-3 gap-2 ${darkMode ? 'bg-slate-900/95 border-slate-700' : 'bg-white/95 border-slate-200'}`}>
              <button
                type="button"
                onClick={() => { setShowMoreExercises(false); setExerciseSearch(''); setIsAddExerciseOpen(true); }}
                className={`col-span-1 py-3 rounded-xl text-xs font-extrabold transition ${
                  darkMode ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                운동 추가
              </button>
              <button
                type="button"
                onClick={() => {
                  setWorkoutStartTime(getCurrentHHMM());
                  setWorkoutStartEpochMs(Date.now());
                  showToast('운동을 시작합니다!');
                }}
                className="col-span-2 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-extrabold shadow-sm transition"
              >
                운동 시작
              </button>
            </div>
          ) : (
            <div className={`rounded-2xl border p-2 shadow-xl backdrop-blur-md grid grid-cols-12 gap-2 items-center ${darkMode ? 'bg-slate-900/95 border-slate-700' : 'bg-white/95 border-slate-200'}`}>
              <button
                type="button"
                onClick={() => {
                  setIsRestConfigPopupOpen((prev) => !prev);
                  setIsWorkoutTimePopupOpen(false);
                }}
                className={`col-span-4 py-2 px-1.5 rounded-xl text-center transition ${
                  isRestConfigPopupOpen
                    ? 'bg-blue-600/15 ring-1 ring-blue-500'
                    : darkMode
                    ? 'bg-slate-800/90 hover:bg-slate-800'
                    : 'bg-slate-100 hover:bg-slate-200/70'
                }`}
              >
                <div className={`text-sm font-extrabold leading-tight ${isRestRunning ? 'text-blue-500' : restTimerEnabled ? 'text-blue-400' : 'text-slate-400'}`}>
                  {isRestRunning ? formatSeconds(restRemainingSec) : restTimerEnabled ? 'ON' : 'OFF'}
                </div>
                <div className="text-[10px] font-bold text-slate-400 mt-0.5">휴식 타이머</div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsWorkoutTimePopupOpen((prev) => !prev);
                  setIsRestConfigPopupOpen(false);
                }}
                className={`col-span-4 py-2 px-1.5 rounded-xl text-center transition ${
                  isWorkoutTimePopupOpen
                    ? 'bg-blue-600/15 ring-1 ring-blue-500'
                    : darkMode
                    ? 'bg-slate-800/90 hover:bg-slate-800'
                    : 'bg-slate-100 hover:bg-slate-200/70'
                }`}
              >
                <div className={`text-sm font-extrabold leading-tight ${darkMode ? 'text-slate-100' : 'text-slate-800'}`}>
                  {formatSeconds(workoutElapsedSec)}
                </div>
                <div className="text-[10px] font-bold text-slate-400 mt-0.5">운동 시간</div>
              </button>

              <button
                type="button"
                disabled={isSyncingWatchData}
                onClick={handleSaveWorkout}
                className="col-span-4 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-xs font-extrabold shadow-sm transition"
              >
                {isSyncingWatchData ? '동기화 중...' : '운동 완료'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* 수정 중 이탈 확인 모달 */}
      {pendingLeaveAction && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className={`w-full max-w-xs rounded-2xl p-5 shadow-xl space-y-4 border ${cardCls}`}>
            <div className="space-y-1.5">
              <h3 className="text-sm font-extrabold">수정 중인 기록이 있습니다</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                저장하지 않고 이동하면 수정한 내용이 사라집니다. 계속 이동할까요?
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPendingLeaveAction(null)}
                className={`py-2.5 rounded-xl text-xs font-bold ${darkMode ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'}`}
              >
                계속 수정
              </button>
              <button
                type="button"
                onClick={() => {
                  const action = pendingLeaveAction;
                  setPendingLeaveAction(null);
                  setEditingWorkoutId(null);
                  editSnapshotRef.current = null;
                  action();
                }}
                className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold"
              >
                저장 안 하고 이동
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 하단 탭 내비게이션 */}
      <nav
        style={{ paddingBottom: 'max(0.65rem, env(safe-area-inset-bottom))' }}
        className={`fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-xl backdrop-blur-md border-t px-6 pt-2 flex items-center justify-around z-30 ${darkMode ? 'bg-slate-900/95 border-slate-800' : 'bg-white/95 border-slate-200/80'}`}
      >
        {[
          { id: 'calendar', label: t.tabCalendar, icon: CalendarIcon },
          { id: 'log', label: t.tabLog, icon: PlusCircle },
          { id: 'stats', label: t.tabStats, icon: BarChart3 },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                if (tab.id === activeTab) return;
                attemptLeaveEditMode(() => setActiveTab(tab.id));
              }}
              className={`flex flex-col items-center gap-1 py-1 px-4 rounded-xl transition ${active ? 'text-blue-500 font-extrabold' : 'text-slate-400 font-semibold hover:text-slate-300'}`}
            >
              <Icon className={`w-5 h-5 ${active ? 'stroke-[2.5]' : ''}`} />
              <span className="text-[11px]">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
