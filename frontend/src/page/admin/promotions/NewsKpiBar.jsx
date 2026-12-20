import React from 'react';
import { Megaphone, Pin, CircleDashed, CircleCheck, CircleSlash } from './Icons';

export function NewsKpiBar({ counts }) {
  const items = [
    { label: '전체 소식', value: counts.total, icon: Megaphone, tone: 'text-zinc-700 bg-zinc-100', valueTone: 'text-zinc-900' },
    { label: '게시중', value: counts.published, icon: CircleCheck, tone: 'text-violet-600 bg-violet-100', valueTone: 'text-violet-600' },
    { label: '임시 저장', value: counts.draft, icon: CircleDashed, tone: 'text-violet-600 bg-violet-50', valueTone: 'text-violet-700' },
    { label: '종료', value: counts.ended, icon: CircleSlash, tone: 'text-zinc-500 bg-zinc-100', valueTone: 'text-zinc-700' },
    { label: '중요 공지', value: counts.pinned, icon: Pin, tone: 'text-rose-600 bg-rose-100', valueTone: 'text-rose-600' },
  ];

  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div
            key={item.label}
            className="flex items-center gap-2.5 pl-2 pr-4 py-2 rounded-full bg-white/80 backdrop-blur-md border border-black/[0.04] shadow-sm"
          >
            <span className={`w-7 h-7 rounded-full flex items-center justify-center ${item.tone}`}>
              <Icon className="w-3.5 h-3.5" />
            </span>
            <span className="text-xs font-medium text-zinc-500">{item.label}</span>
            <span className={`text-sm font-bold tabular-nums ${item.valueTone}`}>{item.value}</span>
          </div>
        );
      })}
    </div>
  );
}

export default NewsKpiBar;
