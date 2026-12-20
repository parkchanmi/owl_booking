import axios, { AxiosError, AxiosHeaders } from 'axios';
import { createApi } from './api.js';

export const api = createApi({ storage: window.sessionStorage });

const pause = () => new Promise((resolve) => { setTimeout(resolve, 120); });
const parse = (body) => {
    if (typeof body !== 'string') return body;
    try { return JSON.parse(body); } catch { return undefined; }
};

// 화면 코드는 그대로 두고, fetch와 axios의 /api 요청만 브라우저 안에서 처리한다.
const realFetch = window.fetch.bind(window);
window.fetch = async (input, options = {}) => {
    const url = typeof input === 'string' ? input : input.url ?? String(input);
    if (!url.startsWith('/api/')) return realFetch(input, options);
    await pause();
    const { status, data } = api.request(options.method ?? 'GET', url, parse(options.body));
    if (status === 204) return new Response(null, { status });
    const text = typeof data === 'string';
    return new Response(text ? data : JSON.stringify(data), { status, headers: { 'Content-Type': text ? 'text/plain; charset=utf-8' : 'application/json' } });
};

axios.defaults.adapter = async (config) => {
    await pause();
    const { status, data } = api.request(config.method ?? 'get', axios.getUri(config), parse(config.data));
    const response = { status, statusText: '', data, headers: new AxiosHeaders(), config, request: null };
    if (status >= 400) throw new AxiosError(`Request failed with status code ${status}`, AxiosError.ERR_BAD_REQUEST, config, null, response);
    return response;
};
