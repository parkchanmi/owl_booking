// 서버(Spring Boot) 배포 전, 화면만 Cloudflare Pages에 올릴 때 사용한다.
// 이 처리가 없으면 /api 요청에 index.html이 응답되어 로그인 화면이 열리지 않는다.
export default {
    async fetch(request, env) {
        const { pathname } = new URL(request.url);
        if (pathname !== '/api' && !pathname.startsWith('/api/')) return env.ASSETS.fetch(request);

        const status = pathname === '/api/member/info' ? 401 : 503;
        return Response.json(
            { message: '서버가 아직 연결되지 않았습니다.' },
            { status, headers: { 'Cache-Control': 'no-store' } },
        );
    },
};
