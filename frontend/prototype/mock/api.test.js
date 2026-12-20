import test from 'node:test';
import assert from 'node:assert/strict';
import dayjs from 'dayjs';
import { createApi } from './api.js';

// 월요일, 토요일, 자정 직전에도 체험 시나리오가 모두 준비되는지 확인한다.
for (const time of ['2026-12-21T09:00:00', '2026-12-26T15:00:00', '2026-12-20T23:40:00']) {
    const start = () => createApi({ now: () => dayjs(time) });
    const login = (api, loginId, loginType) => api.request('POST', '/api/member/login', { loginId, loginType });

    test(`${time} 회원: 예약, 취소, 대기`, () => {
        const api = start();
        assert.equal(api.request('GET', '/api/member/info').status, 401);
        assert.equal(login(api, 'user', 'ADMIN').status, 401);
        assert.equal(login(api, 'user', 'USER').data.typeCode, 2);
        assert.equal(api.request('GET', '/api/admin/centers').status, 403);

        const all = api.request('GET', '/api/realprograms').data;
        const mine = api.request('GET', '/api/bookings/mine').data;
        const waits = api.request('GET', '/api/waitlists/mine').data;
        assert.equal(waits.length, 1);
        const taken = new Set([...mine, ...waits].map((row) => row.realProgramId));
        const future = all.filter((rp) => dayjs(rp.programDat).isAfter(time, 'day') && rp.center.id === '1' && !taken.has(rp.id));
        assert.ok(all.every((rp) => rp.bookingCount <= rp.program.maxCapacity));

        const open = future.find((rp) => rp.bookingCount < rp.program.maxCapacity);
        const left = () => api.request('GET', '/api/member/memberships').data.find((row) => row.id === 'p-user').remainingCount;
        const before = left();
        const booked = api.request('POST', '/api/bookings', { realProgramId: open.id });
        assert.equal(booked.status, 200);
        assert.equal(left(), before - 1);
        assert.equal(api.request('POST', '/api/bookings', { realProgramId: open.id }).status, 409);
        assert.equal(api.request('DELETE', `/api/bookings/${booked.data.id}`).status, 204);
        assert.equal(left(), before);

        const full = future.find((rp) => rp.program.name === '소도구 필라테스');
        assert.equal(api.request('POST', '/api/bookings', { realProgramId: full.id }).status, 409);
        assert.equal(api.request('POST', '/api/waitlists', { realProgramId: full.id }).status, 200);

        const soon = mine.find((row) => row.realProgramId === 'r-soon');
        assert.match(api.request('DELETE', `/api/bookings/${soon.id}`).data.message, /취소 가능 시간/);
    });

    test(`${time} 빈자리: 수동 링크와 자동 확정`, () => {
        const manual = start();
        const { token } = manual.openSeat('MANUAL');
        assert.equal(manual.request('GET', '/api/waitlists/mine').data.length, 1);
        assert.equal(manual.request('POST', `/api/waitlists/reservation?token=${token}`).status, 200);
        assert.equal(manual.request('GET', '/api/waitlists/mine').data.length, 0);
        assert.equal(manual.request('POST', `/api/waitlists/reservation?token=${token}`).status, 404);
        manual.openSeat('AUTO');
        assert.equal(manual.request('GET', '/api/waitlists/mine').data.length, 0);
    });

    test(`${time} 관리자: 조회, 환불, 출결`, () => {
        const api = start();
        assert.equal(login(api, 'admin', 'ADMIN').data.hasAdminCenter, true);
        const range = `startDate=${dayjs(time).subtract(40, 'day').format('YYYY-MM-DD')}&endDate=${dayjs(time).format('YYYY-MM-DD')}`;
        for (const path of ['centers', 'center-configs', 'center-configs/1', 'instructors', 'programs', 'memberships', 'centermembers', 'membermemberships?memberId=g5', 'holdhistories?memberId=m-user', 'membermemberships/refunds?memberId=g12']) {
            assert.equal(api.request('GET', `/api/admin/${path}`).status, 200, path);
        }
        const sales = () => api.request('GET', `/api/admin/sales?${range}`).data;
        const before = sales();
        assert.ok(before.saleCount > 0 && before.refundCount === 1);
        const pass = api.request('GET', '/api/admin/membermemberships?memberId=g5').data[0];
        const preview = api.request('GET', `/api/admin/membermemberships/${pass.id}/refund-preview`).data;
        assert.equal(preview.refundable, true);
        assert.equal(api.request('POST', `/api/admin/membermemberships/${pass.id}/refund`).status, 200);
        assert.equal(api.request('POST', `/api/admin/membermemberships/${pass.id}/refund`).status, 409);
        assert.equal(sales().netSales, before.netSales - preview.refundAmount);
        assert.equal(api.request('POST', '/api/attendance/r-soon', [{ memberId: 'm-user', status: 'PRESENT' }]).data.find((row) => row.memberId === 'm-user').attendanceStatus, 'PRESENT');
        const end = dayjs(time).add(30, 'day').format('YYYY-MM-DD');
        const made = () => api.request('POST', '/api/realprograms/generate', { centerId: '1', startDate: dayjs(time).format('YYYY-MM-DD'), endDate: end }).data.generatedCount;
        assert.ok(made() > 0);
        assert.equal(made(), 0);
    });
}
