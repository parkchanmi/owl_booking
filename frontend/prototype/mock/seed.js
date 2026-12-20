import dayjs from 'dayjs';

// 프로토타입 샘플 데이터. 이름·연락처·금액은 모두 가상이며, 날짜는 처음 연 날을 기준으로 만든다.
const DAYS = ['일', '월', '화', '수', '목', '금', '토'];
const CLOSED_DAYS_BEFORE = 28;
const OPEN_DAYS_AFTER = 21;

const at = (date) => date.format('YYYY-MM-DDT00:00:00');
const day = (date) => date.format('YYYY-MM-DD');

// 새로고침해도 같은 값이 나오도록 문자열로 고정된 비율을 만든다.
function ratio(text) {
    let hash = 2166136261;
    for (const char of text) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
    return ((hash >>> 0) % 1000) / 1000;
}

const CENTERS = [
    { id: '1', name: '강남점', bizNo: '000-00-00001', ceoName: '박지훈', bizName: 'OwlFit 강남', addr: '서울 강남구 테헤란로', addrDetail: '샘플빌딩 3층', tel: '02-0000-0001' },
    { id: '2', name: '성수점', bizNo: '000-00-00002', ceoName: '박지훈', bizName: 'OwlFit 성수', addr: '서울 성동구 성수이로', addrDetail: '샘플타워 5층', tel: '02-0000-0002' },
];

const STAFF = [
    ['admin', '박지훈', '1'], ['coach1', '이수민', '1'], ['coach2', '정하람', '1'],
    ['coach3', '윤태오', '1'], ['coach4', '서가은', '2'], ['coach5', '문재이', '2'],
];

// 회원 한 명이 일주일에 한두 번 오는 정도가 되도록 센터별 인원을 맞춘다.
const FAMILY = '강고권김남노류문박배백서손신안오유윤이임장전조최한';
const GIVEN = ['도윤', '은채', '시우', '나래', '태린', '윤호', '아름', '지안', '다온', '수현', '하준', '예린', '민재'];
const sampleNames = (count, shift) => Array.from({ length: count }, (_, i) => FAMILY[(i * 7 + shift) % FAMILY.length] + GIVEN[(i * 5 + shift) % GIVEN.length]);
const GANGNAM_NAMES = sampleNames(96, 0);
const SEONGSU_NAMES = sampleNames(30, 9);

const PROGRAMS = [
    ['1', '1', '1', '기구 필라테스 베이직', '월,수,금', '10:00', '10:50', 8],
    ['2', '1', '3', '아침 요가', '화,목', '07:30', '08:20', 12],
    ['3', '1', '3', '저녁 스피닝', '월,화,수,목,금', '19:00', '19:50', 15],
    ['4', '1', '2', '소도구 필라테스', '월,화,수,목,금', '20:00', '20:50', 8],
    ['5', '1', '2', '주말 요가', '토,일', '11:00', '12:00', 12],
    ['6', '1', '1', '1:1 PT', '화,목,토', '14:00', '14:50', 1],
    ['7', '1', '1', '매트 필라테스', '월,화,수,목,금,토,일', '18:00', '18:50', 10],
    ['8', '2', '4', '리포머 필라테스', '월,수,금,일', '18:30', '19:20', 8],
    ['9', '2', '5', '빈야사 요가', '화,목,토', '10:00', '10:50', 12],
];
const ALWAYS_FULL = '4';

const PRODUCTS = [
    ['1', '1', '그룹 수업 30회', 30, 90, 14, 420000],
    ['2', '1', '그룹 수업 10회', 10, 45, 5, 170000],
    ['3', '1', '3개월 자유 이용', null, 90, 14, 390000],
    ['4', '1', '1:1 PT 10회', 10, 60, 7, 650000],
    ['5', '2', '리포머 20회', 20, 60, 7, 360000],
    ['6', '2', '1개월 자유 이용', null, 30, 3, 150000],
];

const mail = (title, body) => `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${title}</title></head><body style="font-family:sans-serif;padding:24px;color:#211a35"><h2>${title}</h2><p>${body}</p></body></html>`;

function config(centerId, confirmMode) {
    return {
        id: centerId, centerId, confirmMode, waitlistCapacity: 5, cancleDeadlineMinutes: 180, bookingOpenDays: 14, generationStartDat: 14,
        refundCountThresholdPercent: 20, refundPeriodThresholdPercent: 20, membershipExpiryCountThreshold: 3, membershipExpiryDaysThreshold: 14,
        membershipExpiryEmailSubject: '이용권 만료 안내', membershipExpiryEmailTemplate: mail('이용권 만료가 다가옵니다', '남은 횟수와 기간을 확인해 주세요.'),
        waitlistAvailableEmailSubject: '빈자리 안내', waitlistAvailableEmailTemplate: mail('대기한 수업에 자리가 났습니다', '먼저 예약한 회원에게 자리가 확정됩니다.'),
        waitlistConfirmedEmailSubject: '예약 확정 안내', waitlistConfirmedEmailTemplate: mail('대기한 수업의 예약이 확정되었습니다', '수업 시간을 확인해 주세요.'),
        autoGenerateEnabled: true, generationDaysOfWeek: '월,화,수,목,금,토,일',
        roleLabelsJson: null, roleMenuPermissionsJson: null, roleMemberMappingsJson: null,
    };
}

export function createSeed(now = dayjs()) {
    const today = now.startOf('day');
    const members = [];
    const centerMembers = [];
    const addMember = (id, loginId, name, centerId, type = 'USER', status = '이용중') => {
        const number = String(members.length + 1).padStart(4, '0');
        members.push({ id, loginId, name, email: `${loginId}@example.com`, hp: `010-0000-${number}`, type, status: 'ACTIVE' });
        centerMembers.push({ id: `cm-${id}`, centerId, memberId: id, type, status });
    };
    addMember('m-user', 'user', '김하늘', '1');
    STAFF.forEach(([loginId, name, centerId]) => addMember(`m-${loginId}`, loginId, name, centerId, 'ADMIN'));
    centerMembers.push({ id: 'cm-admin-2', centerId: '2', memberId: 'm-admin', type: 'ADMIN', status: '이용중' });
    GANGNAM_NAMES.forEach((name, i) => addMember(`g${i + 1}`, `gangnam${i + 1}`, name, '1', 'USER', i === 7 ? '정지중' : '이용중'));
    SEONGSU_NAMES.forEach((name, i) => addMember(`s${i + 1}`, `seongsu${i + 1}`, name, '2'));

    const instructors = STAFF.slice(1).map(([loginId, name, centerId], i) => ({
        id: String(i + 1), centerId, memberId: `m-${loginId}`, name,
        hp: members.find((m) => m.id === `m-${loginId}`).hp, info: ['필라테스 경력 8년', '소도구·요가 전문', '스피닝 지도자', '리포머 전문', '빈야사 요가 지도자'][i],
    }));
    const programs = PROGRAMS.map(([id, centerId, instructorId, name, dayOfWeek, startTime, endTime, maxCapacity]) => ({
        id, centerId, instructorId, name, dayOfWeek, startTime, endTime, maxCapacity, active: true,
    }));
    const memberships = PRODUCTS.map(([id, centerId, name, useCnt, durationDays, holdDays, price]) => ({
        id, centerId, name, useCnt, durationDays, holdDays, price, status: 'ACTIVE',
    }));

    const passes = [];
    const addPass = (id, memberId, productId, startOffset, paidOffset = startOffset) => {
        const product = memberships.find((item) => item.id === productId);
        const start = today.add(startOffset, 'day');
        passes.push({
            id, memberId, centerId: product.centerId, membershipId: productId, startDat: at(start), endDat: at(start.add(product.durationDays, 'day')),
            paymentDate: day(today.add(paidOffset, 'day')), purchasePrice: product.price, uCnt: product.useCnt, hDay: product.holdDays, refunded: false,
        });
    };
    addPass('p-user-old', 'm-user', '2', -90);
    addPass('p-user', 'm-user', '1', -30);
    GANGNAM_NAMES.forEach((_, i) => addPass(`pg${i + 1}`, `g${i + 1}`, ['1', '3', '2', '3', '1', '4'][i % 6], -Math.floor(ratio(`g${i}`) * 34)));
    SEONGSU_NAMES.forEach((_, i) => addPass(`ps${i + 1}`, `s${i + 1}`, ['5', '6', '5'][i % 3], -Math.floor(ratio(`s${i}`) * 25)));

    const realPrograms = [];
    const bookings = [];
    const waitlists = [];
    const attendance = [];
    const book = (realProgramId, memberId) => bookings.push({ id: `b-${realProgramId}-${memberId}`, realProgramId, memberId });
    const wait = (realProgramId, memberId, order) => waitlists.push({ id: `w-${realProgramId}-${memberId}`, realProgramId, memberId, token: `sample-${realProgramId}-${memberId}`, order });

    let userPast = 0;
    let userFuture = 0;
    let userWaiting = false;
    for (let offset = -CLOSED_DAYS_BEFORE; offset <= OPEN_DAYS_AFTER; offset += 1) {
        const date = today.add(offset, 'day');
        programs.filter((program) => program.dayOfWeek.split(',').includes(DAYS[date.day()])).forEach((program) => {
            const id = `r${program.id}-${date.format('YYMMDD')}`;
            realPrograms.push({
                id, programId: program.id, centerId: program.centerId, programDat: at(date), programName: program.name,
                startTime: program.startTime, endTime: program.endTime, maxCapacity: program.maxCapacity, instructorId: program.instructorId,
            });
            const past = !dayjs(`${day(date)}T${program.startTime}`).isAfter(now);
            const pool = program.centerId === '1' ? GANGNAM_NAMES.map((_, i) => `g${i + 1}`) : SEONGSU_NAMES.map((_, i) => `s${i + 1}`);
            const full = program.id === ALWAYS_FULL;
            const fill = offset > 10 ? 0.15 + ratio(id) * 0.3 : 0.4 + ratio(id) * 0.45;
            let seats = full ? program.maxCapacity : Math.floor(program.maxCapacity * fill);
            if (program.maxCapacity === 1) seats = ratio(id) > 0.5 ? 1 : 0;

            const userJoins = program.id === '1' && ((past && offset >= -27 && userPast < 12) || (!past && offset > 0 && userFuture < 2));
            if (userJoins) {
                book(id, 'm-user');
                if (past) userPast += 1; else userFuture += 1;
            }
            const first = Math.floor(ratio(`${id}-first`) * pool.length);
            for (let i = 0; i < seats; i += 1) book(id, pool[(first + i) % pool.length]);

            if (past) {
                bookings.filter((row) => row.realProgramId === id).forEach((row) => {
                    // 오늘 시작한 수업은 출결을 직접 입력해 볼 수 있게 비워 둔다.
                    if (offset === 0) return;
                    const present = row.memberId === 'm-user' ? userPast !== 4 : ratio(`${id}${row.memberId}`) > 0.1;
                    attendance.push({ id: `a-${row.id}`, realProgramId: id, memberId: row.memberId, status: present ? 'PRESENT' : 'ABSENT', recordedAt: `${day(date)}T${program.endTime}:00` });
                });
            }
            if (full && !past && offset > 0 && !userWaiting) {
                userWaiting = true;
                wait(id, 'm-user', 1);
                wait(id, pool[(first + seats) % pool.length], 2);
            }
        });
    }

    // 취소 가능 시간(3시간)이 이미 지난 예약
    const soon = now.add(70, 'minute').startOf('hour').add(Math.ceil(now.add(70, 'minute').minute() / 10) * 10, 'minute');
    const soonId = 'r-soon';
    realPrograms.push({
        id: soonId, programId: null, centerId: '1', programDat: at(soon.startOf('day')), programName: '원데이 요가',
        startTime: soon.format('HH:mm'), endTime: soon.add(50, 'minute').format('HH:mm'), maxCapacity: 10, instructorId: '2',
    });
    ['m-user', 'g3', 'g9', 'g14', 'g20'].forEach((memberId) => book(soonId, memberId));

    const refundPass = passes.find((pass) => pass.id === 'pg12');
    refundPass.refunded = true;
    const refunds = [{
        id: 'refund-1', passId: refundPass.id, memberId: refundPass.memberId, centerId: '1', membershipName: memberships.find((m) => m.id === refundPass.membershipId).name,
        startDat: refundPass.startDat, endDat: refundPass.endDat, refundedAt: `${day(today.subtract(2, 'day'))}T15:20:00`,
        totalDays: 60, remainingDays: 45, totalCount: 10, remainingCount: 7, totalAmount: refundPass.purchasePrice, refundAmount: Math.floor(refundPass.purchasePrice * 0.7),
    }];
    const holds = [{ id: 'h-user', passId: 'p-user', startDat: at(today.subtract(13, 'day')), endDat: at(today.subtract(11, 'day')), hDay: 3 }];

    return {
        createdOn: day(today), session: null, nextId: 1, centers: CENTERS.map((center) => ({ ...center })), members, centerMembers, instructors,
        programs, memberships, passes, realPrograms, bookings, waitlists, attendance, refunds, holds, configs: [config('1', 'MANUAL'), config('2', 'AUTO')],
    };
}
