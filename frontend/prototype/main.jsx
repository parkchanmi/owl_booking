import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { api } from './mock/install.js';
import '../src/index.css';
import 'antd/dist/reset.css';
import App from '../src/App.jsx';
import TryPanel from './TryPanel.jsx';

const BASE = import.meta.env.BASE_URL;

// 기획서와 시작 화면에서 온 링크(?try=member, ?try=admin)는 로그인한 상태로 연다.
const address = new URL(window.location.href);
const visitor = { member: 'm-user', admin: 'm-admin' }[address.searchParams.get('try')];
if (visitor) {
    api.signInAs(visitor);
    address.searchParams.delete('try');
    window.history.replaceState(null, '', address);
}

// 실제 카카오로 이동하지 않고 로그인 뒤 화면으로 바로 이어 준다.
window.addEventListener('click', (event) => {
    if (!event.target.closest?.('.kakao-btn')) return;
    event.preventDefault();
    event.stopPropagation();
    window.location.assign(`${BASE}oauth/kakao/callback?code=sample`);
}, true);

createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>);

const panel = document.createElement('div');
document.body.append(panel);
createRoot(panel).render(<StrictMode><TryPanel /></StrictMode>);
