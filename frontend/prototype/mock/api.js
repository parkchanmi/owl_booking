import dayjs from 'dayjs';
import { createSeed } from './seed.js';

// 서버 대신 브라우저 안에서 /api 요청에 응답한다. 데이터는 이 탭의 sessionStorage에만 남는다.
const STORAGE_KEY = 'owlfit-prototype-v1';
const DAYS = ['일', '월', '화', '수', '목', '금', '토'];

class ApiError extends Error {
    constructor(status, message) { super(message); this.status = status; }
}
const fail = (status, message) => { throw new ApiError(status, message); };

export function createApi({ storage, now = () => dayjs() } = {}) {
    let db = null;
    const save = () => { try { storage?.setItem(STORAGE_KEY, JSON.stringify(db)); } catch { /* 저장 공간이 없으면 메모리만 사용 */ } };
    const load = () => {
        if (!db) {
            try { db = JSON.parse(storage?.getItem(STORAGE_KEY) ?? 'null'); } catch { db = null; }
        }
        const today = now().format('YYYY-MM-DD');
        if (!db || db.createdOn !== today) {
            const session = db?.session ?? null;
            db = createSeed(now());
            db.session = db.members.some((m) => m.id === session) ? session : null;
            save();
        }
        return db;
    };
    const reset = () => { const session = load().session; db = createSeed(now()); db.session = session; save(); };
    const newId = (prefix) => { const id = `${prefix}-new${db.nextId}`; db.nextId += 1; return id; };
    const one = (table, id) => db[table].find((row) => String(row.id) === String(id));
    const need = (table, id, message = '정보를 찾을 수 없습니다.') => one(table, id) ?? fail(404, message);
    const drop = (table, test) => { db[table] = db[table].filter((row) => !test(row)); };

    /* 조회용 형태 */
    const center = (id) => one('centers', id) ?? null;
    const publicMember = (id) => one('members', id) ?? null;
    const startOf = (rp) => dayjs(`${rp.programDat.slice(0, 10)}T${rp.startTime}`);
    const bookingsOf = (rpId) => db.bookings.filter((row) => row.realProgramId === rpId);
    const waitsOf = (rpId) => db.waitlists.filter((row) => row.realProgramId === rpId).sort((a, b) => a.order - b.order);
    const configOf = (centerId) => db.configs.find((row) => row.centerId === String(centerId)) ?? fail(404, '센터 설정을 찾을 수 없습니다.');
    const isAdmin = (memberId) => db.centerMembers.some((row) => row.memberId === memberId && row.type === 'ADMIN');

    const instructorView = (row) => row && { id: row.id, name: row.name, hp: row.hp, info: row.info, member: publicMember(row.memberId), center: center(row.centerId) };
    const programView = (row) => ({ ...row, center: center(row.centerId), instructor: instructorView(one('instructors', row.instructorId)) ?? null });
    const productView = (row) => ({ ...row, center: center(row.centerId) });
    const configView = (row) => ({ ...row, center: center(row.centerId) });
    const centerMemberView = (row) => ({ id: row.id, type: row.type, status: row.status, center: center(row.centerId), member: publicMember(row.memberId) });
    const realProgramView = (rp) => {
        const instructor = one('instructors', rp.instructorId);
        return {
            id: rp.id, programDat: rp.programDat, center: { id: rp.centerId, name: center(rp.centerId)?.name },
            program: { id: rp.programId ?? rp.id, name: rp.programName, startTime: rp.startTime, endTime: rp.endTime, maxCapacity: rp.maxCapacity, instructor: instructor ? { id: instructor.id, name: instructor.name } : null },
            bookingCount: bookingsOf(rp.id).length, waitlistCount: waitsOf(rp.id).length, waitlistCapacity: configOf(rp.centerId).waitlistCapacity,
        };
    };
    const personView = (row, status) => {
        const member = publicMember(row.memberId);
        return { id: row.id, memberName: member?.name, memberHp: member?.hp, memberLoginId: member?.loginId, status };
    };
    const detailView = (rp) => {
        const instructor = one('instructors', rp.instructorId);
        const setting = configOf(rp.centerId);
        const booked = bookingsOf(rp.id);
        const waiting = waitsOf(rp.id);
        return {
            id: rp.id, programName: rp.programName, instructorId: rp.instructorId, instructorName: instructor?.name ?? null, programDat: rp.programDat,
            startTime: rp.startTime, endTime: rp.endTime, maxCapacity: rp.maxCapacity, bookingCount: booked.length, waitlistCount: waiting.length,
            waitlistCapacity: setting.waitlistCapacity, cancleDeadlineMinutes: setting.cancleDeadlineMinutes, confirmMode: setting.confirmMode,
            hasAttendance: db.attendance.some((row) => row.realProgramId === rp.id),
            bookings: [...booked.map((row) => personView(row, '예약')), ...waiting.map((row) => personView(row, '대기'))],
        };
    };
    const classFields = (rp) => ({
        realProgramId: rp.id, centerId: rp.centerId, centerName: center(rp.centerId)?.name, programName: rp.programName,
        instructorName: one('instructors', rp.instructorId)?.name ?? null, programDat: rp.programDat, startTime: rp.startTime, endTime: rp.endTime,
    });
    const mineView = (row, waitlist) => ({ id: row.id, waitlist, ...classFields(one('realPrograms', row.realProgramId)) });

    /* 이용권 */
    const usedCount = (pass) => {
        const used = new Set();
        [...db.bookings, ...db.attendance].filter((row) => row.memberId === pass.memberId).forEach((row) => {
            const rp = one('realPrograms', row.realProgramId);
            if (rp && rp.centerId === pass.centerId && rp.programDat >= pass.startDat && rp.programDat <= pass.endDat) used.add(rp.id);
        });
        return used.size;
    };
    const passView = (pass) => {
        const used = usedCount(pass);
        const held = db.holds.filter((row) => row.passId === pass.id).reduce((sum, row) => sum + row.hDay, 0);
        return {
            id: pass.id, startDat: pass.startDat, endDat: pass.endDat, paymentDate: pass.paymentDate, purchasePrice: pass.purchasePrice, uCnt: pass.uCnt, hDay: pass.hDay,
            actualUsedCount: used, remainingCount: pass.uCnt == null ? null : Math.max(0, pass.uCnt - used), actualHoldDays: held, remainingHoldDays: Math.max(0, (pass.hDay ?? 0) - held),
            center: center(pass.centerId), member: publicMember(pass.memberId), membership: productView(one('memberships', pass.membershipId)),
        };
    };
    const passesOf = (memberId) => db.passes.filter((pass) => pass.memberId === memberId && !pass.refunded).map(passView);
    const holdView = (row) => ({ id: row.id, startDat: row.startDat, endDat: row.endDat, hDay: row.hDay, mm: passView(one('passes', row.passId)) });
    const refundPreview = (pass) => {
        const view = passView(pass);
        const setting = configOf(pass.centerId);
        const today = now().startOf('day');
        const totalDays = dayjs(pass.endDat).diff(pass.startDat, 'day') + 1;
        const from = today.isAfter(pass.startDat) ? today : dayjs(pass.startDat);
        const remainingDays = Math.max(0, dayjs(pass.endDat).diff(from, 'day') + 1);
        const period = remainingDays / totalDays * 100;
        const count = pass.uCnt ? view.remainingCount / pass.uCnt * 100 : null;
        return {
            membershipName: view.membership.name, totalDays, remainingDays, remainingPeriodPercent: period, totalCount: pass.uCnt, remainingCount: view.remainingCount, remainingCountPercent: count,
            totalAmount: pass.purchasePrice, refundAmount: Math.floor(pass.purchasePrice * Math.min(period, count ?? 100) / 100),
            periodThresholdPercent: setting.refundPeriodThresholdPercent, countThresholdPercent: setting.refundCountThresholdPercent,
            refundable: period > setting.refundPeriodThresholdPercent && (count === null || count > setting.refundCountThresholdPercent),
        };
    };
    const checkHold = (pass, startDat, endDat, exceptId) => {
        if (!startDat || !endDat || endDat < startDat) fail(400, '일시정지 기간을 확인해 주세요.');
        if (startDat < pass.startDat || endDat > pass.endDat) fail(400, '이용권 기간 안에서 선택해 주세요.');
        const days = dayjs(endDat).diff(startDat, 'day') + 1;
        const others = db.holds.filter((row) => row.passId === pass.id && row.id !== exceptId);
        if (others.some((row) => startDat <= row.endDat && endDat >= row.startDat)) fail(409, '이미 등록한 일시정지 기간과 겹칩니다.');
        if (days + others.reduce((sum, row) => sum + row.hDay, 0) > (pass.hDay ?? 0)) fail(400, '남은 일시정지 일수를 초과했습니다.');
        return days;
    };
    const checkPassPeriod = (memberId, startDat, endDat, exceptId) => {
        if (endDat < startDat) fail(400, '이용권 기간을 확인해 주세요.');
        if (db.passes.some((row) => row.memberId === memberId && row.id !== exceptId && !row.refunded && startDat <= row.endDat && endDat >= row.startDat)) fail(409, '이용 기간이 겹치는 이용권이 있습니다.');
    };

    /* 예약과 대기 */
    const notStarted = (rp) => { if (!startOf(rp).isAfter(now())) fail(409, '이미 시작한 수업입니다.'); };
    const addBooking = (rp, memberId) => { const row = { id: newId('b'), realProgramId: rp.id, memberId }; db.bookings.push(row); return row; };
    const promoteIfAuto = (rp) => {
        if (configOf(rp.centerId).confirmMode !== 'AUTO' || !startOf(rp).isAfter(now())) return;
        while (bookingsOf(rp.id).length < rp.maxCapacity && waitsOf(rp.id).length) {
            const [next] = waitsOf(rp.id);
            drop('waitlists', (row) => row.id === next.id);
            addBooking(rp, next.memberId);
        }
    };
    const confirmWait = (wait) => {
        const rp = need('realPrograms', wait.realProgramId);
        notStarted(rp);
        if (bookingsOf(rp.id).length >= rp.maxCapacity) fail(409, '남은 자리가 없습니다.');
        drop('waitlists', (row) => row.id === wait.id);
        return addBooking(rp, wait.memberId);
    };
    const waitLinkView = (wait) => {
        const rp = need('realPrograms', wait.realProgramId);
        return { waitlistId: wait.id, ...classFields(rp), maxCapacity: rp.maxCapacity, bookingCount: bookingsOf(rp.id).length };
    };
    const history = (memberId, centerId) => {
        const rows = new Map();
        db.bookings.filter((row) => row.memberId === memberId).forEach((row) => rows.set(row.realProgramId, { id: row.id, bookingId: row.id, bookingStatus: 'BOOKED', attendanceStatus: null, recordedAt: null }));
        db.attendance.filter((row) => row.memberId === memberId).forEach((row) => rows.set(row.realProgramId, { bookingId: null, bookingStatus: null, ...rows.get(row.realProgramId), id: row.id, attendanceStatus: row.status, recordedAt: row.recordedAt }));
        return [...rows].map(([rpId, row]) => ({ ...row, ...classFields(one('realPrograms', rpId)) }))
            .filter((row) => !centerId || row.centerId === centerId)
            .sort((a, b) => `${b.programDat}${b.startTime}`.localeCompare(`${a.programDat}${a.startTime}`));
    };
    const attendanceList = (rpId) => bookingsOf(rpId).map((row) => {
        const member = publicMember(row.memberId);
        const record = db.attendance.find((item) => item.realProgramId === rpId && item.memberId === row.memberId);
        return { memberId: row.memberId, memberName: member?.name, memberHp: member?.hp, memberLoginId: member?.loginId, bookingStatus: '예약', attendanceStatus: record?.status ?? null, attendanceId: record?.id ?? null };
    });
    const generate = (centerId, startDate, endDate) => {
        let count = 0;
        for (let date = dayjs(startDate); !date.isAfter(endDate, 'day'); date = date.add(1, 'day')) {
            db.programs.filter((row) => row.active && row.centerId === String(centerId) && (row.dayOfWeek ?? '').split(',').includes(DAYS[date.day()])).forEach((row) => {
                const programDat = date.format('YYYY-MM-DDT00:00:00');
                if (db.realPrograms.some((rp) => rp.programId === row.id && rp.programDat === programDat && rp.startTime === row.startTime)) return;
                db.realPrograms.push({ id: newId('r'), programId: row.id, centerId: row.centerId, programDat, programName: row.name, startTime: row.startTime, endTime: row.endTime, maxCapacity: row.maxCapacity, instructorId: row.instructorId });
                count += 1;
            });
        }
        return count;
    };
    const addMember = ({ loginId, name, email, hp }, type) => {
        if (!loginId || !name) fail(400, '아이디와 이름을 입력해 주세요.');
        if (db.members.some((row) => row.loginId === loginId)) fail(409, '이미 사용 중인 아이디입니다.');
        const member = { id: newId('m'), loginId, name, email, hp, type, status: 'ACTIVE' };
        db.members.push(member);
        return member;
    };
    const programInput = (body, previous = {}) => ({
        ...previous, name: body.name ?? previous.name, dayOfWeek: body.dayOfWeek ?? previous.dayOfWeek ?? '',
        startTime: (body.startTime ?? previous.startTime)?.slice(0, 5), endTime: (body.endTime ?? previous.endTime)?.slice(0, 5),
        maxCapacity: body.maxCapacity ?? previous.maxCapacity, active: body.active ?? (body.status == null ? previous.active ?? true : body.status === 1),
        centerId: String(body.center?.id ?? body.centerId ?? previous.centerId ?? '1'),
        instructorId: String(body.instructor?.id ?? body.instructorId ?? previous.instructorId ?? ''),
    });
    const instructorInput = (body, previous = {}) => ({
        ...previous, name: body.name ?? previous.name, hp: body.hp ?? previous.hp, info: body.info ?? previous.info,
        memberId: body.member?.id ?? previous.memberId, centerId: String(body.center?.id ?? previous.centerId),
    });
    const update = (table, id, next) => { const row = need(table, id); Object.assign(row, next(row), { id: row.id }); return row; };

    /* 요청 목록: [메서드, 경로, 접근 범위, 처리] */
    const routes = [];
    const on = (method, path, access, handler) => {
        const keys = [];
        const pattern = new RegExp(`^${path.replace(/:(\w+)/g, (_, key) => { keys.push(key); return '([^/]+)'; })}$`);
        routes.push({ method, pattern, keys, access, handler });
    };
    const sessionView = (id) => ({ ...publicMember(id), typeCode: isAdmin(id) ? 1 : 2, hasAdminCenter: isAdmin(id) });

    on('GET', '/api/member/info', 'member', ({ me }) => sessionView(me));
    on('POST', '/api/member/login', 'all', ({ body }) => {
        const member = db.members.find((row) => row.loginId === body.loginId?.trim());
        if (!member || isAdmin(member.id) !== (body.loginType === 'ADMIN')) fail(401, '아이디, 비밀번호 또는 회원 구분이 일치하지 않습니다.');
        db.session = member.id;
        return sessionView(member.id);
    });
    on('POST', '/api/member/oauth/kakao', 'all', () => { db.session = 'm-user'; return sessionView('m-user'); });
    on('POST', '/api/member/logout', 'all', () => { db.session = null; return {}; });
    on('POST', '/api/member/join', 'all', ({ body }) => addMember(body, 'USER'));
    on('POST', '/api/mail/authenticate', 'all', () => ({}));
    on('POST', '/api/mail/verify', 'all', () => '이메일 인증이 완료되었습니다.');
    on('GET', '/api/member/memberships', 'member', ({ me }) => passesOf(me));
    on('GET', '/api/member/attendance', 'member', ({ me }) => history(me));
    on('GET', '/api/member/holds', 'member', ({ me }) => db.holds.filter((row) => one('passes', row.passId)?.memberId === me).map(holdView));
    on('POST', '/api/member/holds', 'member', ({ me, body }) => {
        const pass = need('passes', body.mmId);
        if (pass.memberId !== me) fail(403, '본인의 이용권만 일시정지할 수 있습니다.');
        const row = { id: newId('h'), passId: pass.id, startDat: body.startDat, endDat: body.endDat, hDay: checkHold(pass, body.startDat, body.endDat) };
        db.holds.push(row);
        return holdView(row);
    });
    on('PUT', '/api/member/contact', 'member', ({ me, body }) => update('members', me, () => ({ email: body.email, hp: body.hp })));
    on('GET', '/api/member/memberships/:id/refund-preview', 'member', ({ me, params }) => {
        const pass = need('passes', params.id);
        if (pass.memberId !== me) fail(403, '본인의 이용권만 확인할 수 있습니다.');
        return refundPreview(pass);
    });
    on('GET', '/api/member', 'admin', () => db.members);
    on('GET', '/api/member/search', 'admin', ({ query }) => {
        const text = (query.get('keyword') ?? '').trim().toLowerCase();
        const type = query.get('type');
        return db.members.filter((row) => (!type || row.type === type) && [row.name, row.loginId, row.hp, row.email].some((value) => value?.toLowerCase().includes(text)));
    });
    on('GET', '/api/member/:id', 'admin', ({ params }) => need('members', params.id));
    on('PUT', '/api/member/:id/contact', 'admin', ({ params, body }) => update('members', params.id, () => ({ email: body.email, hp: body.hp })));

    on('GET', '/api/centers', 'all', () => db.centers);
    on('GET', '/api/centers/:id/reservation-policy', 'all', ({ params }) => {
        const { cancleDeadlineMinutes, waitlistCapacity, refundCountThresholdPercent, refundPeriodThresholdPercent, confirmMode } = configOf(params.id);
        return { cancleDeadlineMinutes, waitlistCapacity, refundCountThresholdPercent, refundPeriodThresholdPercent, confirmMode };
    });
    on('GET', '/api/realprograms', 'member', () => db.realPrograms.map(realProgramView));
    on('POST', '/api/realprograms/generate', 'admin', ({ body }) => ({ generatedCount: generate(body.centerId, body.startDate, body.endDate) }));
    on('GET', '/api/realprograms/:id', 'member', ({ params }) => realProgramView(need('realPrograms', params.id)));
    on('GET', '/api/realprograms/:id/detail', 'admin', ({ params }) => detailView(need('realPrograms', params.id)));
    on('PUT', '/api/realprograms/:id', 'admin', ({ params, body }) => {
        const rp = need('realPrograms', params.id);
        if (body.maxCapacity != null && body.maxCapacity < bookingsOf(rp.id).length) fail(409, '정원은 현재 예약 인원보다 적을 수 없습니다.');
        Object.assign(rp, {
            programDat: body.programDat ?? rp.programDat, startTime: body.startTime ?? rp.startTime, endTime: body.endTime ?? rp.endTime,
            maxCapacity: body.maxCapacity ?? rp.maxCapacity, instructorId: body.instructor?.id ?? rp.instructorId,
        });
        promoteIfAuto(rp);
        return detailView(rp);
    });
    on('DELETE', '/api/realprograms/:id', 'admin', ({ params }) => {
        if (bookingsOf(params.id).length) fail(409, '예약한 회원이 있어 삭제할 수 없습니다.');
        drop('realPrograms', (row) => row.id === params.id);
        drop('waitlists', (row) => row.realProgramId === params.id);
    });

    on('GET', '/api/bookings/mine', 'member', ({ me }) => db.bookings.filter((row) => row.memberId === me).map((row) => mineView(row, false)));
    on('POST', '/api/bookings', 'member', ({ me, body }) => {
        const rp = need('realPrograms', body.realProgramId, '수업을 찾을 수 없습니다.');
        notStarted(rp);
        if (bookingsOf(rp.id).some((row) => row.memberId === me)) fail(409, '이미 예약한 수업입니다.');
        if (waitsOf(rp.id).some((row) => row.memberId === me)) fail(409, '이미 대기 신청한 수업입니다.');
        if (bookingsOf(rp.id).length >= rp.maxCapacity) fail(409, '정원이 마감되었습니다.');
        if (waitsOf(rp.id).length) fail(409, '먼저 대기한 회원이 있어 예약할 수 없습니다.');
        return mineView(addBooking(rp, me), false);
    });
    on('DELETE', '/api/bookings/:id', 'member', ({ me, params }) => {
        const row = need('bookings', params.id, '예약을 찾을 수 없습니다.');
        const rp = need('realPrograms', row.realProgramId);
        // 관리자 취소는 기획한 동작이다. 현재 서버는 본인 예약만 취소하도록 제한한다.
        if (!isAdmin(me)) {
            if (row.memberId !== me) fail(403, '본인의 예약만 취소할 수 있습니다.');
            const minutes = configOf(rp.centerId).cancleDeadlineMinutes;
            if (now().isAfter(startOf(rp).subtract(minutes, 'minute'))) fail(409, `취소 가능 시간이 지났습니다. 수업 시작 ${minutes}분 전까지 취소할 수 있습니다.`);
        }
        drop('bookings', (item) => item.id === row.id);
        promoteIfAuto(rp);
    });
    on('GET', '/api/waitlists/mine', 'member', ({ me }) => db.waitlists.filter((row) => row.memberId === me).map((row) => mineView(row, true)));
    const byToken = (query) => db.waitlists.find((row) => row.token === query.get('token')) ?? fail(404, '이미 처리되었거나 올바르지 않은 예약 링크입니다.');
    on('GET', '/api/waitlists/reservation', 'all', ({ query }) => waitLinkView(byToken(query)));
    on('POST', '/api/waitlists/reservation', 'all', ({ query }) => {
        const wait = byToken(query);
        const view = waitLinkView(wait);
        confirmWait(wait);
        return { ...view, bookingCount: view.bookingCount + 1 };
    });
    on('POST', '/api/waitlists', 'member', ({ me, body }) => {
        const rp = need('realPrograms', body.realProgramId, '수업을 찾을 수 없습니다.');
        notStarted(rp);
        const waiting = waitsOf(rp.id);
        if (bookingsOf(rp.id).some((row) => row.memberId === me)) fail(409, '이미 예약한 수업입니다.');
        if (waiting.some((row) => row.memberId === me)) fail(409, '이미 대기 신청한 수업입니다.');
        if (bookingsOf(rp.id).length < rp.maxCapacity && !waiting.length) fail(409, '빈자리가 있어 바로 예약할 수 있습니다.');
        if (waiting.length >= configOf(rp.centerId).waitlistCapacity) fail(409, '대기 정원이 마감되었습니다.');
        const id = newId('w');
        const row = { id, realProgramId: rp.id, memberId: me, token: `sample-${id}`, order: (waiting.at(-1)?.order ?? 0) + 1 };
        db.waitlists.push(row);
        return mineView(row, true);
    });
    on('DELETE', '/api/waitlists/:id', 'member', ({ me, params }) => {
        const row = need('waitlists', params.id, '대기 신청을 찾을 수 없습니다.');
        if (row.memberId !== me && !isAdmin(me)) fail(403, '본인의 대기만 취소할 수 있습니다.');
        drop('waitlists', (item) => item.id === row.id);
    });
    on('POST', '/api/waitlists/:id/confirm', 'admin', ({ params }) => mineView(confirmWait(need('waitlists', params.id)), false));

    on('GET', '/api/attendance/member/:id', 'admin', ({ params, query }) => history(params.id, query.get('centerId')));
    on('GET', '/api/attendance/:id', 'admin', ({ params }) => attendanceList(params.id));
    on('POST', '/api/attendance/:id', 'admin', ({ params, body }) => {
        need('realPrograms', params.id);
        body.forEach(({ memberId, status }) => {
            if (!['PRESENT', 'ABSENT'].includes(status)) return;
            drop('attendance', (row) => row.realProgramId === params.id && row.memberId === memberId);
            db.attendance.push({ id: newId('a'), realProgramId: params.id, memberId, status, recordedAt: now().format('YYYY-MM-DDTHH:mm:ss') });
        });
        drop('waitlists', (row) => row.realProgramId === params.id);
        return attendanceList(params.id);
    });

    on('GET', '/api/admin/centers', 'admin', () => db.centers);
    on('POST', '/api/admin/centers', 'admin', ({ me, body }) => {
        const row = { ...body, id: String(Math.max(0, ...db.centers.map((item) => Number(item.id))) + 1) };
        db.centers.push(row);
        db.configs.push({ ...configOf(db.configs[0].centerId), id: row.id, centerId: row.id });
        db.centerMembers.push({ id: newId('cm'), centerId: row.id, memberId: me, type: 'ADMIN', status: '이용중' });
        return row;
    });
    on('PUT', '/api/admin/centers/:id', 'admin', ({ params, body }) => update('centers', params.id, () => body));
    on('DELETE', '/api/admin/centers/:id', 'admin', ({ params }) => {
        if (db.realPrograms.some((row) => row.centerId === params.id)) fail(409, '수업 이력이 있는 센터는 삭제할 수 없습니다.');
        drop('centers', (row) => row.id === params.id);
        ['centerMembers', 'programs', 'instructors', 'memberships', 'configs'].forEach((table) => drop(table, (row) => row.centerId === params.id));
    });
    on('GET', '/api/admin/center-configs', 'admin', () => db.configs.map(configView));
    on('GET', '/api/admin/center-configs/:id', 'admin', ({ params }) => configView(configOf(params.id)));
    on('PUT', '/api/admin/center-configs/:id', 'admin', ({ params, body }) => configView(Object.assign(configOf(params.id), body)));

    on('GET', '/api/admin/instructors', 'admin', () => db.instructors.map(instructorView));
    on('POST', '/api/admin/instructors', 'admin', ({ body }) => {
        const row = { ...instructorInput(body), id: String(Math.max(0, ...db.instructors.map((item) => Number(item.id))) + 1) };
        db.instructors.push(row);
        return instructorView(row);
    });
    on('PUT', '/api/admin/instructors/:id', 'admin', ({ params, body }) => instructorView(update('instructors', params.id, (row) => instructorInput(body, row))));
    on('DELETE', '/api/admin/instructors/:id', 'admin', ({ params }) => {
        if (db.programs.some((row) => row.instructorId === params.id && row.active)) fail(409, '담당 수업이 있는 강사는 삭제할 수 없습니다.');
        drop('instructors', (row) => row.id === params.id);
    });

    on('GET', '/api/admin/programs', 'admin', () => db.programs.map(programView));
    on('POST', '/api/admin/programs', 'admin', ({ body }) => {
        const row = { ...programInput(body), id: String(Math.max(0, ...db.programs.map((item) => Number(item.id))) + 1) };
        db.programs.push(row);
        return programView(row);
    });
    on('PUT', '/api/admin/programs/:id', 'admin', ({ params, body }) => programView(update('programs', params.id, (row) => programInput(body, row))));
    on('PATCH', '/api/admin/programs/:id/pause', 'admin', ({ params }) => programView(update('programs', params.id, () => ({ active: false }))));
    on('DELETE', '/api/admin/programs/:id', 'admin', ({ params }) => {
        if (db.realPrograms.some((row) => row.programId === params.id)) return programView(update('programs', params.id, () => ({ active: false })));
        drop('programs', (row) => row.id === params.id);
        return undefined;
    });

    const productInput = ({ centerId, center: target, usageType, ...body }) => ({ ...body, useCnt: usageType === 'UNLIMITED' ? null : body.useCnt ?? null, centerId: String(target?.id ?? centerId) });
    on('GET', '/api/admin/memberships', 'admin', () => db.memberships.map(productView));
    on('POST', '/api/admin/memberships', 'admin', ({ body }) => { const row = { ...productInput(body), id: newId('product') }; db.memberships.push(row); return productView(row); });
    on('PUT', '/api/admin/memberships/:id', 'admin', ({ params, body }) => productView(update('memberships', params.id, () => productInput(body))));
    on('DELETE', '/api/admin/memberships/:id', 'admin', ({ params }) => {
        if (db.passes.some((row) => row.membershipId === params.id)) fail(409, '발급한 이용권이 있어 삭제할 수 없습니다.');
        drop('memberships', (row) => row.id === params.id);
    });

    const link = (centerId, memberId, type) => {
        if (db.centerMembers.some((row) => row.centerId === centerId && row.memberId === memberId && row.type === type)) fail(409, '이미 센터에 등록된 회원입니다.');
        const row = { id: newId('cm'), centerId, memberId, type, status: type === 'ADMIN' ? '이용중' : '미등록' };
        db.centerMembers.push(row);
        return centerMemberView(row);
    };
    on('GET', '/api/admin/centermembers', 'admin', () => db.centerMembers.map(centerMemberView));
    on('POST', '/api/admin/centermembers', 'admin', ({ body }) => link(String(body.center?.id), body.member?.id, body.type));
    on('POST', '/api/admin/centermembers/register', 'admin', ({ body }) => link(String(body.centerId ?? body.center?.id), addMember(body, body.type ?? 'USER').id, body.type ?? 'USER'));
    on('POST', '/api/admin/centermembers/center/:id/membership-expiry-email', 'admin', ({ params }) => {
        const setting = configOf(params.id);
        const limit = now().add(setting.membershipExpiryDaysThreshold, 'day').format('YYYY-MM-DDT00:00:00');
        const today = now().format('YYYY-MM-DDT00:00:00');
        const count = db.passes.filter((row) => row.centerId === params.id && !row.refunded && row.endDat >= today).map(passView)
            .filter((row) => row.endDat <= limit || (row.remainingCount !== null && row.remainingCount <= setting.membershipExpiryCountThreshold)).length;
        return { targetCount: count, sentCount: count, failedCount: 0 };
    });
    on('POST', '/api/admin/centermembers/:id/withdraw', 'admin', ({ params }) => {
        const row = need('centerMembers', params.id);
        const used = db.passes.some((item) => item.memberId === row.memberId && item.centerId === row.centerId);
        if (used) row.status = '탈퇴'; else drop('centerMembers', (item) => item.id === row.id);
        return { deleted: !used };
    });
    on('PUT', '/api/admin/centermembers/:id', 'admin', ({ params, body }) => centerMemberView(update('centerMembers', params.id, (row) => ({ status: body.status ?? row.status }))));
    on('DELETE', '/api/admin/centermembers/:id', 'admin', ({ params }) => drop('centerMembers', (row) => row.id === params.id));

    on('GET', '/api/admin/membermemberships', 'admin', ({ query }) => passesOf(query.get('memberId')));
    on('GET', '/api/admin/membermemberships/refunds', 'admin', ({ query }) => db.refunds.filter((row) => row.memberId === query.get('memberId')));
    on('POST', '/api/admin/membermemberships', 'admin', ({ body }) => {
        const product = need('memberships', body.membershipId);
        const endDat = dayjs(body.startDat).add(product.durationDays ?? 0, 'day').format('YYYY-MM-DDT00:00:00');
        checkPassPeriod(body.memberId, body.startDat, endDat);
        const pass = {
            id: newId('p'), memberId: body.memberId, centerId: String(body.centerId), membershipId: product.id, startDat: body.startDat, endDat, paymentDate: body.paymentDate,
            purchasePrice: product.price, uCnt: product.useCnt, hDay: product.holdDays, refunded: false,
        };
        db.passes.push(pass);
        db.centerMembers.filter((row) => row.memberId === pass.memberId && row.centerId === pass.centerId && row.type === 'USER').forEach((row) => { row.status = '이용중'; });
        return passView(pass);
    });
    on('PUT', '/api/admin/membermemberships/:id', 'admin', ({ params, body }) => {
        const pass = need('passes', params.id);
        checkPassPeriod(pass.memberId, body.startDat, body.endDat, pass.id);
        return passView(Object.assign(pass, { startDat: body.startDat, endDat: body.endDat, uCnt: body.uCnt ?? null, hDay: body.hDay ?? null }));
    });
    on('GET', '/api/admin/membermemberships/:id/refund-preview', 'admin', ({ params }) => refundPreview(need('passes', params.id)));
    on('POST', '/api/admin/membermemberships/:id/refund', 'admin', ({ params }) => {
        const pass = need('passes', params.id);
        if (pass.refunded) fail(409, '이미 환불한 이용권입니다.');
        const preview = refundPreview(pass);
        if (!preview.refundable) fail(409, '센터 환불 기준을 충족하지 않습니다.');
        pass.refunded = true;
        const { membershipName, totalDays, remainingDays, totalCount, remainingCount, totalAmount, refundAmount } = preview;
        const row = {
            id: newId('refund'), passId: pass.id, memberId: pass.memberId, centerId: pass.centerId, startDat: pass.startDat, endDat: pass.endDat,
            refundedAt: now().format('YYYY-MM-DDTHH:mm:ss'), membershipName, totalDays, remainingDays, totalCount, remainingCount, totalAmount, refundAmount,
        };
        db.refunds.push(row);
        return row;
    });

    on('GET', '/api/admin/holdhistories', 'admin', ({ query }) => db.holds.filter((row) => one('passes', row.passId)?.memberId === query.get('memberId')).map(holdView));
    on('POST', '/api/admin/holdhistories', 'admin', ({ body }) => {
        const pass = need('passes', body.mmId);
        const row = { id: newId('h'), passId: pass.id, startDat: body.startDat, endDat: body.endDat, hDay: checkHold(pass, body.startDat, body.endDat) };
        db.holds.push(row);
        return holdView(row);
    });
    on('PUT', '/api/admin/holdhistories/:id', 'admin', ({ params, body }) => {
        const row = need('holds', params.id);
        const hDay = checkHold(need('passes', row.passId), body.startDat, body.endDat, row.id);
        return holdView(Object.assign(row, { startDat: body.startDat, endDat: body.endDat, hDay }));
    });
    on('DELETE', '/api/admin/holdhistories/:id', 'admin', ({ params }) => drop('holds', (row) => row.id === params.id));

    on('GET', '/api/admin/sales', 'admin', ({ query }) => {
        const centerId = query.get('centerId');
        const inRange = (date) => date >= query.get('startDate') && date <= query.get('endDate');
        const entry = (row, type, date, membershipName, amount) => ({
            id: `${type}-${row.id}`, type, date, centerId: row.centerId, centerName: center(row.centerId)?.name, memberId: row.memberId, memberName: publicMember(row.memberId)?.name, membershipName, amount,
        });
        const entries = [
            ...db.passes.map((row) => entry(row, 'SALE', row.paymentDate ?? row.startDat.slice(0, 10), one('memberships', row.membershipId)?.name, row.purchasePrice)),
            ...db.refunds.map((row) => entry(row, 'REFUND', row.refundedAt.slice(0, 10), row.membershipName, row.refundAmount)),
        ].filter((row) => (!centerId || row.centerId === centerId) && inRange(row.date)).sort((a, b) => b.date.localeCompare(a.date));
        const sum = (type) => entries.filter((row) => row.type === type).reduce((total, row) => total + row.amount, 0);
        const count = (type) => entries.filter((row) => row.type === type).length;
        return { grossSales: sum('SALE'), refundTotal: sum('REFUND'), netSales: sum('SALE') - sum('REFUND'), saleCount: count('SALE'), refundCount: count('REFUND'), entries };
    });

    function request(method, url, body) {
        load();
        const { pathname, searchParams: query } = new URL(url, 'https://prototype.local');
        for (const route of routes) {
            const match = route.method === method.toUpperCase() && pathname.match(route.pattern);
            if (!match) continue;
            try {
                const me = db.session;
                if (route.access !== 'all' && !me) fail(401, '로그인이 필요합니다.');
                if (route.access === 'admin' && !isAdmin(me)) fail(403, '관리자만 사용할 수 있습니다.');
                const params = Object.fromEntries(route.keys.map((key, i) => [key, decodeURIComponent(match[i + 1])]));
                const data = route.handler({ me, params, query, body: body ?? {} });
                if (method.toUpperCase() !== 'GET') save();
                return data === undefined ? { status: 204, data: null } : { status: 200, data: structuredClone(data) };
            } catch (error) {
                if (error instanceof ApiError) return { status: error.status, data: { message: error.message } };
                throw error;
            }
        }
        console.warn('프로토타입에 없는 요청:', method, pathname);
        return { status: 404, data: { message: '프로토타입에서 지원하지 않는 기능입니다.' } };
    }

    /* 체험 도구에서 쓰는 동작 */
    const signInAs = (memberId) => { load().session = memberId; save(); };
    const sessionRole = () => { const id = load().session; return !id ? 'guest' : isAdmin(id) ? 'admin' : 'member'; };
    // 회원이 대기 중인 수업에서 다른 회원 한 명의 예약을 취소한다.
    const openSeat = (mode) => {
        load();
        let wait = db.waitlists.find((row) => row.memberId === 'm-user' && startOf(one('realPrograms', row.realProgramId)).isAfter(now()));
        if (!wait) { db = createSeed(now()); wait = db.waitlists.find((row) => row.memberId === 'm-user'); }
        db.session = 'm-user';
        const rp = one('realPrograms', wait.realProgramId);
        configOf(rp.centerId).confirmMode = mode;
        if (bookingsOf(rp.id).length >= rp.maxCapacity) {
            const [leaving] = bookingsOf(rp.id);
            drop('bookings', (row) => row.id === leaving.id);
        }
        promoteIfAuto(rp);
        save();
        return { token: wait.token, waitlistId: wait.id, programName: rp.programName };
    };
    return { request, reset, signInAs, sessionRole, openSeat };
}
