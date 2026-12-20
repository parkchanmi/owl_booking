import React from 'react';
import { ChevronDown, Search } from './Icons';

const KIND_OPTIONS = [
  { value: 'all', label: '전체' },
  { value: 'notice', label: '공지사항' },
  { value: 'event', label: '이벤트' },
];

const STATUS_OPTIONS = [
  { value: 'all', label: '전체' },
  { value: 'published', label: '게시중' },
  { value: 'draft', label: '임시 저장' },
  { value: 'ended', label: '종료' },
];

function PillSelect({ label, value, options, onChange }) {
  return (
    <label className="relative inline-flex items-center gap-2 pl-4 pr-3 py-2 rounded-full bg-zinc-100 hover:bg-violet-50 transition-colors cursor-pointer">
      <span className="text-xs font-medium text-zinc-500">{label}</span>
      <span className="text-sm font-bold text-zinc-800">
        {options.find((o) => o.value === value)?.label}
      </span>
      <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function NewsFilterBar({
  kind,
  onKindChange,
  status,
  onStatusChange,
  query,
  onQueryChange,
}) {
  return (
    <div className="bg-white/80 backdrop-blur-md rounded-2xl p-2 px-4 border border-violet-100 flex flex-wrap items-center justify-between gap-3 shadow-sm">
      <div className="flex flex-wrap items-center gap-2">
        <PillSelect label="유형" value={kind} options={KIND_OPTIONS} onChange={onKindChange} />
        <PillSelect label="상태" value={status} options={STATUS_OPTIONS} onChange={onStatusChange} />
      </div>
      <div className="relative w-full sm:w-72">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 pointer-events-none" />
        <input
          type="search"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="제목으로 검색"
          className="w-full pl-9 pr-3 py-2 rounded-xl bg-zinc-50 border border-transparent focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100 text-sm text-zinc-800 placeholder:text-zinc-400 transition-all"
        />
      </div>
    </div>
  );
}

export default NewsFilterBar;
