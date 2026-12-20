// 시작 화면(/), 기획서(/plan/), 프로토타입(/proto/)을 한 주소에서 제공한다.
// 프로토타입은 샘플 데이터로 움직이므로 서버(/api)를 부르지 않는다.
const APP_PATHS = ['/login', '/join', '/home', '/reservation', '/mypage', '/admin'];

export default {
    async fetch(request, env) {
        const url = new URL(request.url);
        const { pathname } = url;

        // 이전에 공유한 화면 주소는 프로토타입의 같은 화면으로 보낸다.
        if (APP_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`))) {
            return Response.redirect(`${url.origin}/proto${pathname}${url.search}`, 302);
        }
        // 프로토타입 안의 화면 주소(/proto/reservation 등)는 새로고침해도 열려야 한다.
        if (pathname.startsWith('/proto/') && !/\.[a-z0-9]+$/i.test(pathname)) {
            return env.ASSETS.fetch(new Request(`${url.origin}/proto/`, request));
        }
        return env.ASSETS.fetch(request);
    },
};
