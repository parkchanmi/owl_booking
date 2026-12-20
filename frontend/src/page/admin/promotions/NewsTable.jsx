import React from 'react';
import { Pencil, Trash2, Megaphone, Eye } from './Icons';
import { Switch } from './Overlay';
import {
  formatDot,
  getDaysUntil,
  getNewsStatus,
  getStatusLabel,
  getTodayDate,
} from '../../../api/newsApi';

const STATUS_STYLES = {
  published: 'bg-violet-100 text-violet-700',
  draft: 'bg-violet-50 text-violet-700 border border-violet-100',
  ended: 'bg-zinc-200/70 text-zinc-500',
};

export function NewsTable({
  posts = [],
  readOnly = false,
  onEdit,
  onPreview,
  onDelete,
  onTogglePublished,
}) {
  if (posts.length === 0) {
    return (
      <div className="py-16 text-center">
        <Megaphone className="w-10 h-10 text-zinc-300 mx-auto mb-3" />
        <p className="text-sm font-medium text-zinc-500">조건에 맞는 소식이 없습니다.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[860px] text-sm border-collapse">
        <thead>
          <tr className="text-left text-xs font-bold text-zinc-400 uppercase tracking-wider border-b border-zinc-100">
            <th className="px-6 py-4 font-bold">구분</th>
            <th className="px-4 py-4 font-bold">제목</th>
            <th className="px-4 py-4 font-bold">게시 기간</th>
            <th className="px-4 py-4 font-bold">상태</th>
            <th className="px-6 py-4 font-bold text-right">관리</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100">
          {posts.map((post) => (
            <NewsRow
              key={post.id}
              post={post}
              readOnly={readOnly}
              onEdit={onEdit}
              onPreview={onPreview}
              onDelete={onDelete}
              onTogglePublished={onTogglePublished}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function NewsRow({
  post,
  readOnly,
  onEdit,
  onPreview,
  onDelete,
  onTogglePublished,
}) {
  const today = getTodayDate();
  const status = getNewsStatus(post, today);
  const isEvent = post.kind === 'event';
  const daysLeft = post.endsOn && status !== 'ended' ? getDaysUntil(post.endsOn, today) : null;

  const badgeLabel = post.isPinned
    ? isEvent
      ? '중요 이벤트'
      : '중요 공지'
    : isEvent
    ? '이벤트'
    : '공지사항';

  const badgeClass = post.isPinned
    ? 'bg-rose-100 text-rose-700'
    : isEvent
    ? 'bg-violet-100 text-violet-700'
    : 'bg-white text-violet-700 border border-violet-200';

  return (
    <tr className="group hover:bg-violet-50/40 transition-colors">
      <td className="px-6 py-4 whitespace-nowrap">
        <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold whitespace-nowrap ${badgeClass}`}>
          {badgeLabel}
        </span>
      </td>
      <td className="px-4 py-4 max-w-[320px]">
        <p className="font-bold text-zinc-900 truncate m-0">{post.title}</p>
        {isEvent && post.capacity !== null && post.capacity !== undefined && (
          <p className="mt-0.5 text-xs text-zinc-500 m-0">
            선착순 {post.capacity}명 한정
            {post.enrolledCount > 0 ? ` · 현재 ${post.enrolledCount}명 신청` : ''}
          </p>
        )}
      </td>
      <td className="px-4 py-4 whitespace-nowrap">
        <p className="text-zinc-700 tabular-nums m-0">
          {formatDot(post.startsOn)}
          {post.endsOn ? ` ~ ${formatDot(post.endsOn)}` : ' ~ 상시'}
        </p>
        {daysLeft !== null && daysLeft >= 0 && (
          <span className="mt-1 inline-block px-1.5 py-0.5 rounded bg-rose-50 text-rose-600 text-[11px] font-bold">
            {daysLeft === 0 ? 'D-Day' : `D-${daysLeft}`}
          </span>
        )}
      </td>
      <td className="px-4 py-4">
        <div className="flex items-center gap-3">
          <Switch
            checked={Boolean(post.isPublished)}
            disabled={readOnly}
            onChange={() => onTogglePublished?.(post)}
            label="게시 여부"
          />
          <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${STATUS_STYLES[status]}`}>
            {getStatusLabel(post, status)}
          </span>
        </div>
      </td>
      <td className="px-6 py-4">
        <div className="flex items-center justify-end gap-1">
          {readOnly ? (
            <button
              type="button"
              onClick={() => onPreview?.(post)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-violet-700 bg-violet-50 hover:bg-violet-100 transition-colors cursor-pointer border-0"
            >
              <Eye className="w-3.5 h-3.5" />
              미리보기
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onEdit?.(post)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-zinc-600 hover:bg-zinc-100 transition-colors cursor-pointer border-0 bg-transparent"
              >
                <Pencil className="w-3.5 h-3.5" />
                수정
              </button>
              <button
                type="button"
                onClick={() => onDelete?.(post)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-zinc-500 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer border-0 bg-transparent"
              >
                <Trash2 className="w-3.5 h-3.5" />
                삭제
              </button>
            </>
          )}
        </div>
      </td>
    </tr>
  );
}

export default NewsTable;
