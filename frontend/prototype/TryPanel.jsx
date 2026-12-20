import { useEffect, useRef, useState } from 'react';
import { api } from './mock/install.js';
import './try-panel.css';

const BASE = import.meta.env.BASE_URL;
const go = (path) => window.location.assign(BASE + path);
const asMember = (path) => () => { api.signInAs('m-user'); go(path); };
const asAdmin = (path) => () => { api.signInAs('m-admin'); go(path); };

const MEMBER_CASES = [
    { title: '수업 예약하기', hint: '날짜와 수업을 고르면 예약됩니다. 소도구 필라테스는 항상 만석이라 대기 신청을 볼 수 있습니다.', run: asMember('reservation') },
    { title: '예약 취소하기', hint: '마이페이지에서 취소합니다. 곧 시작하는 원데이 요가는 취소 가능 시간이 지나 거절됩니다.', run: asMember('mypage') },
    { title: '빈자리 안내 메일 받기', hint: '수동 확정 센터에서 대기 회원이 받는 예약 링크를 엽니다.', run: () => { const { token, waitlistId } = api.openSeat('MANUAL'); go(`waitlist/reserve?token=${token}&waitlistId=${waitlistId}`); } },
    { title: '대기에서 자동으로 확정되기', hint: '자동 확정 센터에 빈자리가 나서 대기가 예약으로 바뀐 마이페이지를 봅니다.', run: () => { api.openSeat('AUTO'); go('mypage'); } },
];
const ADMIN_CASES = [
    { title: '수업 스케줄 관리', hint: '수업을 누르면 예약·대기 회원이 나옵니다.', run: asAdmin('admin/booking') },
    { title: '출결 입력하기', hint: '오늘 수업의 출석과 결석을 저장합니다.', run: asAdmin('admin/attendance') },
    { title: '회원 이용권과 환불', hint: '이용권 발급, 일시정지, 환불을 처리합니다.', run: asAdmin('admin/member/detail?id=g5&centerId=1') },
    { title: '매출 확인하기', hint: '기간별 판매, 환불, 순매출을 봅니다.', run: asAdmin('admin/sales') },
    { title: '예약·대기 규칙 바꾸기', hint: '바꾼 취소 시간과 대기 방식이 회원 화면에 바로 반영됩니다.', run: asAdmin('admin/setting') },
];

const Cases = ({ items }) => <ul>{items.map(({ title, hint, run }) => (
    <li key={title}><button type="button" onClick={run}><strong>{title}</strong><span>{hint}</span></button></li>
))}</ul>;

export default function TryPanel() {
    const [open, setOpen] = useState(false);
    const [tab, setTab] = useState('member');
    const toggle = useRef(null);

    useEffect(() => {
        if (!open) return undefined;
        const onKey = (event) => { if (event.key === 'Escape') { setOpen(false); toggle.current?.focus(); } };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open]);

    const show = () => {
        if (!open) setTab(api.sessionRole() === 'admin' ? 'admin' : 'member');
        setOpen(!open);
    };
    const restart = () => { api.reset(); window.location.reload(); };

    return <aside className="try" aria-label="프로토타입 체험 도구">
        {open && <div className="try-body" id="try-body">
            <p className="try-note">샘플 데이터로 움직이는 화면입니다. 입력한 내용은 이 탭에만 남고 어디에도 전송되지 않습니다.</p>
            <div className="try-tabs" role="group" aria-label="체험할 사용자">
                <button type="button" aria-pressed={tab === 'member'} onClick={() => setTab('member')}>회원</button>
                <button type="button" aria-pressed={tab === 'admin'} onClick={() => setTab('admin')}>관리자</button>
            </div>
            <Cases items={tab === 'member' ? MEMBER_CASES : ADMIN_CASES} />
            <div className="try-foot">
                <button type="button" onClick={restart}>샘플 데이터 처음으로</button>
                <a href="/plan/">기획서</a>
                <a href="/">시작 화면</a>
            </div>
        </div>}
        <button type="button" ref={toggle} className="try-toggle" aria-expanded={open} aria-controls="try-body" onClick={show}>{open ? '닫기' : '체험 메뉴'}</button>
    </aside>;
}
