import dayjs from 'dayjs';

const STORAGE_KEY = 'owl_admin_news_posts_v1';
const UPDATE_EVENT = 'owl_news_updated';

export function getTodayDate() {
  return dayjs().format('YYYY-MM-DD');
}

export function formatDot(dateStr) {
  if (!dateStr) return '-';
  return String(dateStr).slice(0, 10).replace(/-/g, '.');
}

export function getDaysUntil(targetDate, baseDate = getTodayDate()) {
  if (!targetDate) return null;
  const target = dayjs(targetDate).startOf('day');
  const base = dayjs(baseDate).startOf('day');
  if (!target.isValid() || !base.isValid()) return null;
  return target.diff(base, 'day');
}

export function getNewsStatus(post, referenceDate = getTodayDate()) {
  if (!post?.isPublished) return 'draft';
  if (post.endsOn && post.endsOn < referenceDate) return 'ended';
  return 'published';
}

export function getStatusLabel(post, status = getNewsStatus(post)) {
  if (status === 'draft') return '임시 저장';
  if (status === 'ended') return '종료';
  return '게시중';
}

function buildSeedPosts(centers = []) {
  const today = dayjs();
  const fmt = (d) => d.format('YYYY-MM-DD');

  const primaryCenter = centers[0] || { id: null, name: 'OWL 센터' };
  const gangnamCenter = centers.find((c) => c.name?.includes('강남')) || centers[1] || { id: null, name: '강남 시그니처점' };
  const seochoCenter = centers.find((c) => c.name?.includes('서초')) || centers[2] || { id: null, name: '서초역점' };
  const yeoksamCenter = centers.find((c) => c.name?.includes('역삼')) || centers[3] || { id: null, name: '역삼 테헤란점' };

  const primaryName = primaryCenter.name || 'OWL 센터';

  const list = [
    {
      id: 'notice-1',
      centerId: primaryCenter.id ?? null,
      centerName: primaryName,
      kind: 'notice',
      title: '스튜디오A 환기 공조 시스템 정기 점검 안내',
      branchInfo: `${primaryName} · 스튜디오A`,
      footnote: '',
      isPinned: true,
      isPublished: true,
      startsOn: fmt(today.subtract(2, 'day')),
      endsOn: fmt(today.add(10, 'day')),
      body: [
        '회원 여러분의 쾌적하고 안전한 운동 환경을 위해 스튜디오A의 환기 및 공조 시스템 정기 살균 세척 작업이 진행됩니다. 점검 시간 동안 해당 스튜디오의 모든 수업 및 자유 이용이 일시 제한되오니 예약 시 참고 부탁드립니다.',
        '점검 장소: 스튜디오A 전 구역',
        `점검 일시: ${today.add(4, 'day').format('YYYY년 M월 D일')} 10:00 ~ 13:00 (총 3시간)`,
        '영향 범위: 스튜디오A 내 기구 필라테스 및 소도구 수업 전체 일시 중단',
        '대체 공간: 스튜디오B 및 개인 스트레칭 존 정상 이용 가능',
      ].join('\n'),
      supportContact: true,
      capacity: null,
      enrolledCount: 0,
      benefits: [],
      howToJoin: '',
      cautions: [
        '점검 시간 전후 30분 동안 환기팬 작동으로 인한 소음이 발생할 수 있습니다.',
        '기존 예약 회원분들께는 개별 안내 문자 및 대체 클래스 예약 우선권이 부여되었습니다.',
        '안전사고 예방을 위해 점검 요원의 지시에 적극 협조해 주시기 바랍니다.',
      ].join('\n'),
      isPromotion: false,
      imageUrl: '',
      createdAt: today.subtract(2, 'day').toISOString(),
      updatedAt: today.subtract(2, 'day').toISOString(),
    },
    {
      id: 'event-1',
      centerId: primaryCenter.id ?? null,
      centerName: primaryName,
      kind: 'event',
      title: '가을맞이 리프레시 빈야사 & 사운드 배스 오픈',
      branchInfo: `${primaryName} · 스튜디오A`,
      footnote: '한 ID당 각 프로그램 1회 참여 가능',
      isPinned: false,
      isPublished: true,
      startsOn: fmt(today.subtract(3, 'day')),
      endsOn: fmt(today.add(9, 'day')),
      body: '가을 시즌을 맞아 새롭게 오픈하는 빈야사 요가와 사운드 배스 클래스입니다. 깊은 호흡과 싱잉볼 힐링 세션으로 하루의 피로를 풀어보세요.',
      supportContact: false,
      capacity: 15,
      enrolledCount: 6,
      benefits: [
        '사운드 배스 힐링 싱잉볼 1회 무료 체험',
        '프리미엄 요가 매트 & 타월 증정',
        '동반 1인 50% 할인 쿠폰',
      ],
      howToJoin: [
        '마이페이지 상단 [새 예약하기]에서 "가을맞이 리프레시 빈야사" 클래스를 선택합니다.',
        '원하는 날짜와 시간을 선택 후 참여 신청 버튼을 클릭하여 예약을 확정합니다.',
        '수업 당일 인포데스크에서 모바일 예약 바코드 확인 후 혜택 웰컴 패키지를 수령합니다.',
      ].join('\n'),
      cautions: [
        '선착순 정원 마감 시 조기 종료될 수 있으며, 취소는 수업 시작 24시간 전까지만 가능합니다.',
        '제공되는 사은품은 현금이나 다른 이용권으로 교환 및 환불이 불가합니다.',
        '상세 문의는 센터 데스크 또는 고객센터 1:1 채팅 문의를 이용해 주세요.',
      ].join('\n'),
      isPromotion: false,
      imageUrl: '',
      createdAt: today.subtract(3, 'day').toISOString(),
      updatedAt: today.subtract(3, 'day').toISOString(),
    },
    {
      id: 'event-2',
      centerId: primaryCenter.id ?? null,
      centerName: primaryName,
      kind: 'event',
      title: '친구 초대 리워드 — 2회 추가 횟수 즉시 적립',
      branchInfo: `${primaryName} · 전 구역`,
      footnote: '한 ID당 각 프로그램 1회 참여 가능 (최대 5명까지 초대 리워드 중복 적용)',
      isPinned: false,
      isPublished: true,
      startsOn: fmt(today.subtract(10, 'day')),
      endsOn: null,
      body: '소중한 지인과 함께 건강해지는 즐거움! 친구를 초대하고 두 분 모두 풍성한 리워드 혜택을 받아보세요.',
      supportContact: false,
      capacity: null,
      enrolledCount: 12,
      benefits: [
        '추천인 2회 무료 세션 즉시 적립',
        '신규 가입 친구 10% 웰컴 할인 쿠폰',
        '스튜디오 카페 음료 교환권 2매',
      ],
      howToJoin: [
        '친구에게 마이페이지 내 내 추천 코드 또는 링크를 복사하여 공유합니다.',
        '친구가 해당 링크를 통해 가입 후 첫 이용권을 구매합니다.',
        '구매 완료 즉시 두 분 모두에게 리워드 혜택이 자동으로 지급됩니다.',
      ].join('\n'),
      cautions: [
        '부정한 방법으로 초대한 경우 적립된 세션 및 쿠폰이 회수될 수 있습니다.',
        '지급된 무료 세션의 유효기간은 적립일로부터 60일입니다.',
      ].join('\n'),
      isPromotion: true,
      imageUrl: 'https://images.unsplash.com/photo-1545205597-3d9d02c29597?auto=format&fit=crop&w=600&q=80',
      createdAt: today.subtract(10, 'day').toISOString(),
      updatedAt: today.subtract(10, 'day').toISOString(),
    },
    {
      id: 'notice-draft-1',
      centerId: primaryCenter.id ?? null,
      centerName: primaryName,
      kind: 'notice',
      title: '겨울 시즌 주말 오전 시간표 개편 사전 안내 (초안)',
      branchInfo: `${primaryName} · 전체 스튜디오`,
      footnote: '',
      isPinned: false,
      isPublished: false,
      startsOn: fmt(today.add(3, 'day')),
      endsOn: null,
      body: [
        '겨울 시즌 회원 수요를 반영하여 주말 오전 클래스 시간표가 일부 개편될 예정입니다.',
        '적용 예정일: 다음 달 1일부터',
        '주요 변경: 토요일 09:00 리포머 필라테스 증설 및 일요일 11:00 스피닝 인터벌 신규 개설',
      ].join('\n'),
      supportContact: true,
      capacity: null,
      enrolledCount: 0,
      benefits: [],
      howToJoin: '',
      cautions: '확정 시간표는 최종 검수 후 회원 앱에 공지될 예정입니다.',
      isPromotion: false,
      imageUrl: '',
      createdAt: today.subtract(1, 'day').toISOString(),
      updatedAt: today.subtract(1, 'day').toISOString(),
    },
    {
      id: 'event-ended-1',
      centerId: primaryCenter.id ?? null,
      centerName: primaryName,
      kind: 'event',
      title: '얼리버드 3개월 정기권 15% 특별 할인 프로모션',
      branchInfo: `${primaryName} · 인포데스크`,
      footnote: '기존 할인 쿠폰과 중복 적용 불가',
      isPinned: false,
      isPublished: true,
      startsOn: fmt(today.subtract(35, 'day')),
      endsOn: fmt(today.subtract(5, 'day')),
      body: '선착순 30명 한정으로 진행된 얼리버드 3개월 정기권 특별 할인 프로모션입니다.',
      supportContact: false,
      capacity: 30,
      enrolledCount: 30,
      benefits: ['3개월 정기권 15% 즉시 할인', '인바디 정밀 체성분 분석 2회 무료'],
      howToJoin: '센터 인포데스크 방문 또는 앱 이용권 메뉴에서 얼리버드 상품 결제',
      cautions: '행사 기간 종료로 인해 신규 신청이 마감되었습니다.',
      isPromotion: false,
      imageUrl: '',
      createdAt: today.subtract(35, 'day').toISOString(),
      updatedAt: today.subtract(5, 'day').toISOString(),
    },
  ];

  // 다른 지점이 존재할 경우, 지점 전환 시 필터링 확인용 샘플 소식도 함께 구성
  if (gangnamCenter && gangnamCenter.name !== primaryName) {
    list.push(
      {
        id: 'notice-gangnam-1',
        centerId: gangnamCenter.id ?? null,
        centerName: gangnamCenter.name,
        kind: 'notice',
        title: '강남 시그니처점 발렛 파킹 이용 시간 변경 안내',
        branchInfo: `${gangnamCenter.name} · 지하 주차장`,
        footnote: '최대 2시간 무료 주차 지원',
        isPinned: true,
        isPublished: true,
        startsOn: fmt(today.subtract(1, 'day')),
        endsOn: null,
        body: [
          '강남 시그니처점 주차 혼잡 완화를 위해 평일 저녁 시간대 발렛 파킹 운영 시간이 연장됩니다.',
          '운영 시간: 평일 07:00 ~ 22:00 / 주말 09:00 ~ 19:00',
          '이용 방법: 수업 출석 체크 시 데스크에서 차량번호 4자리 등록',
        ].join('\n'),
        supportContact: true,
        capacity: null,
        enrolledCount: 0,
        benefits: [],
        howToJoin: '',
        cautions: '출차 10분 전 데스크에서 주차 정산을 완료해 주세요.',
        isPromotion: false,
        imageUrl: '',
        createdAt: today.subtract(1, 'day').toISOString(),
        updatedAt: today.subtract(1, 'day').toISOString(),
      },
      {
        id: 'event-gangnam-1',
        centerId: gangnamCenter.id ?? null,
        centerName: gangnamCenter.name,
        kind: 'event',
        title: '강남점 신규 기구 필라테스 오픈 기념 1:1 체험 특가',
        branchInfo: `${gangnamCenter.name} · 스튜디오B`,
        footnote: '신규 및 기존 회원 1인 1회 한정',
        isPinned: false,
        isPublished: true,
        startsOn: fmt(today.subtract(2, 'day')),
        endsOn: fmt(today.add(14, 'day')),
        body: '최신형 리포머와 캐딜락 기구 입고 기념으로 1:1 프라이빗 체험 세션을 특별가로 제공합니다.',
        supportContact: false,
        capacity: 20,
        enrolledCount: 8,
        benefits: ['1:1 기구 필라테스 체험권 50% 할인', '체형 분석 리포트 무료 제공'],
        howToJoin: [
          '예약 메뉴에서 강남 시그니처점 스튜디오B 체험 세션을 선택합니다.',
          '희망 강사님과 시간대를 선택하여 예약을 완료합니다.',
        ].join('\n'),
        cautions: '예약 변경 및 취소는 수업 시작 24시간 전까지 가능합니다.',
        isPromotion: false,
        imageUrl: '',
        createdAt: today.subtract(2, 'day').toISOString(),
        updatedAt: today.subtract(2, 'day').toISOString(),
      }
    );
  }

  if (seochoCenter && seochoCenter.name !== primaryName && seochoCenter.name !== gangnamCenter?.name) {
    list.push({
      id: 'notice-seocho-1',
      centerId: seochoCenter.id ?? null,
      centerName: seochoCenter.name,
      kind: 'notice',
      title: '서초역점 라커룸 리뉴얼 및 개인 물품 이동 안내',
      branchInfo: `${seochoCenter.name} · 라커룸`,
      footnote: '',
      isPinned: true,
      isPublished: true,
      startsOn: fmt(today.subtract(1, 'day')),
      endsOn: fmt(today.add(7, 'day')),
      body: [
        '보다 쾌적한 탈의 공간을 위해 서초역점 라커룸 바닥 및 조명 교체 작업이 진행됩니다.',
        '작업 기간: 이번 주 일요일 20:00 ~ 23:00',
        '안내 사항: 개인 라커 이용 회원님께서는 작업 전 소지품을 임시 보관함으로 이동해 주세요.',
      ].join('\n'),
      supportContact: true,
      capacity: null,
      enrolledCount: 0,
      benefits: [],
      howToJoin: '',
      cautions: '미이동 물품은 데스크에서 안전하게 보관 후 개별 연락드립니다.',
      isPromotion: false,
      imageUrl: '',
      createdAt: today.subtract(1, 'day').toISOString(),
      updatedAt: today.subtract(1, 'day').toISOString(),
    });
  }

  if (yeoksamCenter && yeoksamCenter.name !== primaryName && yeoksamCenter.name !== gangnamCenter?.name && yeoksamCenter.name !== seochoCenter?.name) {
    list.push({
      id: 'event-yeoksam-1',
      centerId: yeoksamCenter.id ?? null,
      centerName: yeoksamCenter.name,
      kind: 'event',
      title: '역삼 테헤란점 직장인 점심 30분 퀵 필라테스 챌린지',
      branchInfo: `${yeoksamCenter.name} · 스튜디오A`,
      footnote: '평일 12:10 ~ 12:40 한정 클래스',
      isPinned: false,
      isPublished: true,
      startsOn: fmt(today),
      endsOn: fmt(today.add(20, 'day')),
      body: '바쁜 테헤란로 직장인을 위한 점심시간 30분 집중 코어 챌린지! 4주 출석 달성 시 추가 이용권을 드립니다.',
      supportContact: false,
      capacity: 12,
      enrolledCount: 4,
      benefits: ['4주 개근 시 정규 수업 2회권 증정', '운동 후 프로틴 쉐이크 1잔 무료'],
      howToJoin: [
        '수업 예약에서 [점심 30분 퀵 필라테스] 클래스를 선택합니다.',
        '주 2회 이상 꾸준히 출석하여 스탬프를 적립합니다.',
      ].join('\n'),
      cautions: '지각 5분 이상 시 챌린지 출석 인정에서 제외될 수 있습니다.',
      isPromotion: false,
      imageUrl: '',
      createdAt: today.toISOString(),
      updatedAt: today.toISOString(),
    });
  }

  return list;
}

function readStoredPosts(centers = []) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        // 센터 목록이 로드된 경우 centerId가 비어있거나 이전 DB UUID와 불일치하는 시드 항목을 centerName으로 자동 동기화
        if (centers.length > 0) {
          let changed = false;
          const synced = parsed.map((p) => {
            if (!p.centerName) return p;
            const matched = centers.find((c) => c.name === p.centerName);
            if (matched && p.centerId !== matched.id) {
              changed = true;
              return { ...p, centerId: matched.id };
            }
            return p;
          });
          if (changed) {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(synced));
          }
          return synced;
        }
        return parsed;
      }
    }
  } catch {
    // fallback to seed
  }

  const seeded = buildSeedPosts(centers);
  writeStoredPosts(seeded, false);
  return seeded;
}

function writeStoredPosts(posts, emit = true) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
    if (emit) {
      window.dispatchEvent(new CustomEvent(UPDATE_EVENT));
    }
  } catch {
    // ignore quota errors
  }
}

function sortPosts(posts) {
  return [...posts].sort((a, b) => {
    const pinDiff = Number(Boolean(b.isPinned && b.kind === 'notice')) - Number(Boolean(a.isPinned && a.kind === 'notice'));
    if (pinDiff !== 0) return pinDiff;
    const startDiff = (b.startsOn || '').localeCompare(a.startsOn || '');
    if (startDiff !== 0) return startDiff;
    return (b.createdAt || '').localeCompare(a.createdAt || '');
  });
}

export function doesPostMatchCenter(post, center) {
  if (!center) return true;
  if (post.centerId && center.id && String(post.centerId) === String(center.id)) return true;
  if (post.centerName && center.name && post.centerName === center.name) return true;
  // 지점 지정이 전혀 없는 공용 소식인 경우 표시
  if (!post.centerId && !post.centerName) return true;
  return false;
}

export async function fetchNewsPosts(centers = []) {
  return sortPosts(readStoredPosts(centers));
}

export async function createNewsPost(input) {
  const posts = readStoredPosts();
  const nowIso = new Date().toISOString();
  const newPost = {
    id: `news-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    centerId: input.centerId ?? null,
    centerName: input.centerName ?? '',
    kind: input.kind || 'notice',
    title: input.title || '',
    branchInfo: input.branchInfo || '',
    footnote: input.footnote || '',
    isPinned: Boolean(input.isPinned),
    isPublished: Boolean(input.isPublished),
    startsOn: input.startsOn || getTodayDate(),
    endsOn: input.endsOn || null,
    body: input.body || '',
    supportContact: Boolean(input.supportContact),
    capacity: input.capacity ?? null,
    enrolledCount: 0,
    benefits: Array.isArray(input.benefits) ? input.benefits : [],
    howToJoin: input.howToJoin || '',
    cautions: input.cautions || '',
    isPromotion: Boolean(input.isPromotion),
    imageUrl: input.imageUrl || '',
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  const next = sortPosts([newPost, ...posts]);
  writeStoredPosts(next);
  return newPost;
}

export async function updateNewsPost(id, patch) {
  const posts = readStoredPosts();
  const nowIso = new Date().toISOString();
  let updated = null;
  const next = posts.map((p) => {
    if (p.id !== id) return p;
    updated = { ...p, ...patch, updatedAt: nowIso };
    return updated;
  });
  if (!updated) {
    throw new Error('수정할 소식을 찾을 수 없습니다.');
  }
  writeStoredPosts(sortPosts(next));
  return updated;
}

export async function deleteNewsPost(id) {
  const posts = readStoredPosts();
  const next = posts.filter((p) => p.id !== id);
  writeStoredPosts(next);
  return true;
}

export async function enrollNewsEvent(id) {
  const posts = readStoredPosts();
  let target = posts.find((p) => p.id === id);
  if (!target) throw new Error('이벤트를 찾을 수 없습니다.');
  if (target.capacity !== null && target.enrolledCount >= target.capacity) {
    throw new Error('선착순 모집이 마감된 이벤트입니다.');
  }
  const nextCount = (target.enrolledCount || 0) + 1;
  return updateNewsPost(id, { enrolledCount: nextCount });
}

export function subscribeNewsUpdates(callback) {
  const handleCustom = () => callback();
  const handleStorage = (e) => {
    if (!e.key || e.key === STORAGE_KEY) {
      callback();
    }
  };
  window.addEventListener(UPDATE_EVENT, handleCustom);
  window.addEventListener('storage', handleStorage);
  return () => {
    window.removeEventListener(UPDATE_EVENT, handleCustom);
    window.removeEventListener('storage', handleStorage);
  };
}
