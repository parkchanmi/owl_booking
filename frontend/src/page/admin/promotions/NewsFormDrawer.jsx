import React, { useState } from 'react';
import {
  Bell,
  CalendarDays,
  Eye,
  Gift,
  Info,
  PencilLine,
  Plus,
  X,
} from './Icons';
import { Drawer, Switch } from './Overlay';
import {
  createNewsPost,
  formatDot,
  getDaysUntil,
  getTodayDate,
  updateNewsPost,
} from '../../../api/newsApi';

const INPUT_CLASS =
  'w-full px-3.5 py-2.5 rounded-xl bg-zinc-50 border border-zinc-200 focus:border-violet-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100 text-sm text-zinc-900 placeholder:text-zinc-400 transition-all';

const NOTICE_TEMPLATE = {
  body: '회원 여러분의 쾌적하고 안전한 운동 환경을 위해 정기 점검이 진행됩니다.\n점검 장소: 스튜디오A 전 구역\n점검 일시: 2026년 9월 12일(토) 10:00 ~ 13:00\n영향 범위: 스튜디오A 내 전체 수업 및 자유 이용\n대체 공간: 스튜디오B 및 개인 스트레칭 존 정상 이용 가능',
  cautions:
    '점검 시간 전후 30분 동안 환기팬 작동으로 인한 소음이 발생할 수 있습니다.\n기존 예약 회원분들께는 개별 안내 및 대체 클래스 예약 우선권이 부여됩니다.\n안전사고 예방을 위해 점검 요원의 지시에 적극 협조해 주세요.',
};

const EVENT_TEMPLATE = {
  body: '가을 시즌을 맞아 새롭게 오픈하는 빈야사 요가와 사운드 배스 클래스입니다.',
  benefits: [
    '사운드 배스 힐링 싱잉볼 1회 무료 체험',
    '프리미엄 요가 매트 & 타월 증정',
    '동반 1인 50% 할인 쿠폰',
  ],
  howToJoin:
    '마이페이지 상단 [새 예약하기]에서 클래스를 선택합니다.\n원하는 날짜와 시간을 선택한 후 참여 신청 버튼을 클릭합니다.\n수업 당일 인포데스크에서 모바일 예약 바코드 확인 후 혜택 웰컴 패키지를 수령합니다.',
  cautions:
    '선착순 정원 마감 시 조기 종료될 수 있으며, 취소는 수업 시작 24시간 전까지만 가능합니다.\n제공되는 사은품은 현금이나 다른 이용권으로 교환 및 환불이 불가합니다.\n상세 문의는 센터 데스크 또는 고객센터 1:1 채팅을 이용해 주세요.',
};

function toFormState(post, defaultCenter) {
  return {
    kind: post?.kind ?? 'notice',
    title: post?.title ?? '',
    branchInfo: post ? (post.branchInfo ?? '') : (defaultCenter?.name ?? ''),
    footnote: post?.footnote ?? '',
    isPinned: post?.isPinned ?? false,
    isPublished: post?.isPublished ?? true,
    startsOn: post?.startsOn ?? getTodayDate(),
    endsOn: post?.endsOn ?? '',
    body: post?.body ?? '',
    supportContact: post?.supportContact ?? true,
    capacity: post?.capacity !== null && post?.capacity !== undefined ? String(post.capacity) : '',
    benefits: Array.isArray(post?.benefits) ? post.benefits : [],
    howToJoin: post?.howToJoin ?? '',
    cautions: post?.cautions ?? '',
  };
}

function validate(form, post) {
  if (!form.title.trim()) return '제목을 입력해 주세요.';
  if (!form.startsOn) return '게시 시작일을 선택해 주세요.';
  if (form.endsOn && form.endsOn < form.startsOn) return '종료일은 시작일보다 빠를 수 없습니다.';
  if (form.kind === 'event') {
    const capacity = form.capacity.trim() === '' ? null : Number(form.capacity);
    if (capacity !== null && (!Number.isInteger(capacity) || capacity <= 0)) {
      return '선착순 제한 인원은 1명 이상의 숫자로 입력해 주세요.';
    }
    if (capacity !== null && post && capacity < (post.enrolledCount || 0)) {
      return '현재 신청 인원보다 적게 설정할 수 없습니다. 제한 인원을 늘려 입력해 주세요.';
    }
  }
  return null;
}

function toInput(form, post, defaultCenter) {
  const isEvent = form.kind === 'event';
  return {
    centerId: post ? post.centerId : (defaultCenter?.id ?? null),
    centerName: post ? post.centerName : (defaultCenter?.name ?? ''),
    kind: form.kind,
    title: form.title.trim(),
    branchInfo: form.branchInfo.trim(),
    footnote: form.footnote.trim(),
    body: form.body.trim(),
    howToJoin: isEvent ? form.howToJoin.trim() : '',
    cautions: form.cautions.trim(),
    isPinned: form.isPinned,
    isPublished: form.isPublished,
    startsOn: form.startsOn,
    endsOn: form.endsOn || null,
    supportContact: !isEvent && form.supportContact,
    capacity: isEvent && form.capacity.trim() !== '' ? Number(form.capacity) : null,
    benefits: isEvent ? form.benefits.map((b) => b.trim()).filter(Boolean) : [],
  };
}

export function NewsFormDrawer({
  post,
  defaultCenter,
  readOnly = false,
  onClose,
  onSaved,
}) {
  const [form, setForm] = useState(() => toFormState(post, defaultCenter));
  const [mode, setMode] = useState(readOnly ? 'preview' : 'edit');
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const update = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const updateBenefit = (index, value) => {
    setForm((prev) => ({
      ...prev,
      benefits: prev.benefits.map((benefit, i) => (i === index ? value : benefit)),
    }));
  };

  const removeBenefit = (index) => {
    setForm((prev) => ({ ...prev, benefits: prev.benefits.filter((_, i) => i !== index) }));
  };

  const applyNoticeTemplate = () => {
    setForm((prev) => ({ ...prev, ...NOTICE_TEMPLATE }));
    setError(null);
  };

  const applyEventTemplate = () => {
    setForm((prev) => ({ ...prev, ...EVENT_TEMPLATE }));
    setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (readOnly) return;

    const validationError = validate(form, post);
    if (validationError) {
      setError(validationError);
      setMode('edit');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const input = toInput(form, post, defaultCenter);
      if (post) {
        await updateNewsPost(post.id, input);
        onSaved?.(form.isPublished ? '소식을 게시했습니다.' : '소식을 임시 저장했습니다.');
      } else {
        await createNewsPost(input);
        onSaved?.(form.isPublished ? '새 소식을 게시했습니다.' : '소식을 임시 저장했습니다.');
      }
      onClose?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : '저장 중 문제가 발생했습니다. 다시 시도해 주세요.');
      setMode('edit');
    } finally {
      setSaving(false);
    }
  };

  const isEvent = form.kind === 'event';

  return (
    <Drawer
      open
      onClose={onClose}
      title={readOnly ? '소식 미리보기' : post ? '소식 수정' : '소식 등록'}
      width="520px"
      footer={
        readOnly ? (
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-zinc-400 m-0">강사 계정에서는 소식 조회만 가능합니다.</p>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-zinc-100 text-zinc-700 text-sm font-bold hover:bg-zinc-200 transition-colors cursor-pointer border-0"
            >
              닫기
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-zinc-400 m-0">
              {form.isPublished ? '게시 상태로 저장' : '임시 저장 상태로 저장'}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl bg-zinc-100 text-zinc-700 text-sm font-bold hover:bg-zinc-200 transition-colors cursor-pointer border-0"
              >
                취소
              </button>
              <button
                type="submit"
                form="news-form"
                disabled={saving}
                className="px-5 py-2.5 rounded-xl bg-violet-600 text-white text-sm font-bold hover:bg-violet-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer border-0"
              >
                {saving ? '저장 중...' : form.isPublished ? '게시하기' : '임시 저장'}
              </button>
            </div>
          </div>
        )
      }
    >
      <form id="news-form" onSubmit={handleSubmit} className="px-6 py-6 space-y-5">
        {!readOnly && (
          <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-zinc-100">
            <button
              type="button"
              onClick={() => setMode('edit')}
              className={`inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer border-0 ${
                mode === 'edit'
                  ? 'bg-white text-violet-700 shadow-sm'
                  : 'text-zinc-500 bg-transparent hover:text-zinc-700'
              }`}
            >
              <PencilLine className="w-4 h-4" />
              입력하기
            </button>
            <button
              type="button"
              onClick={() => setMode('preview')}
              className={`inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer border-0 ${
                mode === 'preview'
                  ? 'bg-white text-violet-700 shadow-sm'
                  : 'text-zinc-500 bg-transparent hover:text-zinc-700'
              }`}
            >
              <Eye className="w-4 h-4" />
              사용자 화면 미리보기
            </button>
          </div>
        )}

        {mode === 'preview' ? (
          <NewsPreview form={form} />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-zinc-100">
              {['notice', 'event'].map((kind) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => update('kind', kind)}
                  className={`py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer border-0 ${
                    form.kind === kind
                      ? 'bg-white text-violet-700 shadow-sm'
                      : 'text-zinc-500 bg-transparent hover:text-zinc-700'
                  }`}
                >
                  {kind === 'notice' ? '공지사항' : '이벤트'}
                </button>
              ))}
            </div>

            <Field label="제목" hint="회원 앱 목록과 상세 화면에 가장 먼저 보이는 문구입니다.">
              <input
                value={form.title}
                onChange={(e) => update('title', e.target.value)}
                placeholder={
                  isEvent
                    ? '예) 가을맞이 리프레시 빈야사 & 사운드 배스 오픈'
                    : '예) 스튜디오A 환기 공조 시스템 정기 점검 안내'
                }
                maxLength={80}
                className={INPUT_CLASS}
              />
            </Field>

            <Field
              label="지점 정보"
              hint="선택된 센터명이 자동 입력되며, 스튜디오명 등을 추가해 자유롭게 수정할 수 있습니다."
            >
              <input
                value={form.branchInfo}
                onChange={(e) => update('branchInfo', e.target.value)}
                placeholder="예) 강남 시그니처점 · 스튜디오A"
                maxLength={80}
                className={INPUT_CLASS}
              />
            </Field>

            <div className="flex items-center justify-between p-4 rounded-2xl bg-rose-50/60 border border-rose-100">
              <div>
                <p className="text-sm font-bold text-zinc-900 m-0">중요 공지 상단 고정</p>
                <p className="text-xs text-zinc-500 mt-0.5 m-0">
                  공지사항을 회원 앱 소식 목록의 가장 위에 노출합니다.
                </p>
              </div>
              <Switch
                checked={form.isPinned}
                onChange={(value) => update('isPinned', value)}
                label="중요 공지 상단 고정"
              />
            </div>

            <Field label="공개 상태" hint="임시 저장은 관리자 목록에만 남고 회원 앱에는 노출되지 않습니다.">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => update('isPublished', true)}
                  className={`px-3 py-3 rounded-xl border text-sm font-bold text-left transition-colors cursor-pointer ${
                    form.isPublished
                      ? 'border-violet-400 bg-violet-50 text-violet-700'
                      : 'border-zinc-200 bg-white text-zinc-500'
                  }`}
                >
                  게시하기
                  <span className="block mt-1 text-[11px] font-medium opacity-70">회원 앱에 바로 노출</span>
                </button>
                <button
                  type="button"
                  onClick={() => update('isPublished', false)}
                  className={`px-3 py-3 rounded-xl border text-sm font-bold text-left transition-colors cursor-pointer ${
                    !form.isPublished
                      ? 'border-violet-300 bg-violet-50 text-violet-700'
                      : 'border-zinc-200 bg-white text-zinc-500'
                  }`}
                >
                  임시 저장
                  <span className="block mt-1 text-[11px] font-medium opacity-70">작성 중인 내용만 저장</span>
                </button>
              </div>
            </Field>

            <Field label="게시 기간" hint="종료일을 비워두면 상시 게시됩니다.">
              <div className="grid grid-cols-2 gap-2">
                <DateInput label="시작일" value={form.startsOn} onChange={(value) => update('startsOn', value)} />
                <DateInput label="종료일" value={form.endsOn} onChange={(value) => update('endsOn', value)} />
              </div>
            </Field>

            {isEvent ? (
              <>
                <TemplateButton onClick={applyEventTemplate} label="이벤트 기본 템플릿 채우기" />
                <Field label="이벤트 소개" hint="이벤트가 어떤 회원에게 어떤 경험을 주는지 한두 문장으로 소개합니다.">
                  <textarea
                    rows={3}
                    value={form.body}
                    onChange={(e) => update('body', e.target.value)}
                    placeholder="예) 가을 시즌을 맞아 새롭게 오픈하는 빈야사 요가와 사운드 배스 클래스입니다."
                    className={`${INPUT_CLASS} resize-none`}
                  />
                </Field>

                <Field label="선착순 제한 인원" hint="비워두면 인원 제한 없이 운영됩니다. 회원에게는 제한 인원만 표시됩니다.">
                  <input
                    type="number"
                    min={1}
                    inputMode="numeric"
                    value={form.capacity}
                    onChange={(e) => update('capacity', e.target.value)}
                    placeholder="예) 15"
                    className={INPUT_CLASS}
                  />
                </Field>

                <Field label="이벤트 혜택" hint="사용자 화면에서 혜택 카드 목록으로 보여집니다.">
                  <div className="space-y-2">
                    {form.benefits.map((benefit, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <input
                          value={benefit}
                          onChange={(e) => updateBenefit(index, e.target.value)}
                          placeholder={`혜택 ${index + 1} 예) 첫 수업 50% 할인`}
                          maxLength={60}
                          className={INPUT_CLASS}
                        />
                        <button
                          type="button"
                          onClick={() => removeBenefit(index)}
                          aria-label="혜택 삭제"
                          className="p-2.5 rounded-xl text-zinc-400 hover:text-red-600 hover:bg-red-50 transition-colors shrink-0 cursor-pointer border-0 bg-transparent"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => update('benefits', [...form.benefits, ''])}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-bold text-violet-600 bg-violet-50 hover:bg-violet-100 transition-colors cursor-pointer border-0"
                    >
                      <Plus className="w-4 h-4" />
                      혜택 추가
                    </button>
                  </div>
                </Field>

                <OrderedListField
                  label="참여 방법"
                  hint="단계별로 입력하면 사용자 화면에서 자동으로 1, 2, 3 번호 목록이 됩니다."
                  value={form.howToJoin}
                  onChange={(value) => update('howToJoin', value)}
                  placeholder="예) 마이페이지 상단 [새 예약하기]에서 클래스를 선택합니다."
                />
              </>
            ) : (
              <>
                <TemplateButton onClick={applyNoticeTemplate} label="공지사항 기본 템플릿 채우기" />
                <LineListField
                  label="주요 안내"
                  hint="첫 줄은 회원에게 보여줄 소개 문장, 다음 줄부터는 주요 안내 항목으로 입력해 주세요."
                  value={form.body}
                  onChange={(value) => update('body', value)}
                  placeholder={
                    '회원 여러분의 쾌적하고 안전한 운동 환경을 위해 정기 점검이 진행됩니다.\n점검 장소: 스튜디오A 전 구역\n점검 일시: 2026년 9월 12일(토) 10:00 ~ 13:00\n영향 범위: 스튜디오A 내 전체 수업 및 자유 이용\n대체 공간: 스튜디오B 및 개인 스트레칭 존 정상 이용 가능'
                  }
                  rows={7}
                />

                <LineListField
                  label="이용 안내"
                  hint="점검 전후 안내, 예약 변경, 이용 시 주의사항 등을 입력해 주세요."
                  value={form.cautions}
                  onChange={(value) => update('cautions', value)}
                  placeholder={
                    '점검 시간 전후 30분 동안 환기팬 작동으로 인한 소음이 발생할 수 있습니다.\n기존 예약 회원분들께는 개별 안내 및 대체 클래스 예약 우선권이 부여됩니다.'
                  }
                  rows={5}
                />

                <div className="flex items-center justify-between p-4 rounded-2xl bg-violet-50/60 border border-violet-100">
                  <div>
                    <p className="text-sm font-bold text-zinc-900 m-0">고객센터 문의처 자동 표기</p>
                    <p className="text-xs text-zinc-500 mt-0.5 m-0">
                      사용자 화면 하단에 고객센터 안내를 함께 보여줍니다.
                    </p>
                  </div>
                  <Switch
                    checked={form.supportContact}
                    onChange={(value) => update('supportContact', value)}
                    label="고객센터 문의처 자동 표기"
                  />
                </div>
              </>
            )}

            {isEvent && (
              <LineListField
                label="유의사항"
                hint="한 줄에 한 항목씩 입력하면 사용자 화면에서 점 목록으로 표시됩니다."
                value={form.cautions}
                onChange={(value) => update('cautions', value)}
                placeholder={
                  '선착순 정원 마감 시 조기 종료될 수 있습니다.\n제공되는 사은품은 현금이나 다른 이용권으로 교환 및 환불이 불가합니다.'
                }
                rows={5}
              />
            )}

            <LineListField
              label="하단 별표 설명"
              hint="입력하면 사용자 화면 제일 아래에 작은 글씨로 * 표시됩니다."
              value={form.footnote}
              onChange={(value) => update('footnote', value)}
              placeholder="예) 한 ID당 각 프로그램 1회 참여 가능"
              rows={2}
            />

            {error && (
              <p role="alert" className="px-4 py-3 rounded-xl bg-red-50 text-red-600 text-sm font-medium m-0">
                {error}
              </p>
            )}
          </>
        )}

        {mode === 'preview' && error && (
          <p role="alert" className="px-4 py-3 rounded-xl bg-red-50 text-red-600 text-sm font-medium m-0">
            {error}
          </p>
        )}
      </form>
    </Drawer>
  );
}

function Field({ label, hint, children }) {
  return (
    <div className="space-y-2">
      <div>
        <p className="text-sm font-bold text-zinc-800 m-0">{label}</p>
        {hint && <p className="text-xs text-zinc-500 mt-0.5 leading-[1.45] m-0">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

function DateInput({ label, value, onChange }) {
  return (
    <div>
      <span className="block text-[11px] font-bold text-zinc-400 mb-1">{label}</span>
      <input type="date" value={value} onChange={(e) => onChange(e.target.value)} className={INPUT_CLASS} />
    </div>
  );
}

function TemplateButton({ label, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-dashed border-violet-300 bg-violet-50/70 text-violet-700 text-xs font-bold hover:bg-violet-100 transition-colors cursor-pointer"
    >
      <Plus className="w-3.5 h-3.5" />
      {label}
    </button>
  );
}

function LineListField({ label, hint, value, onChange, placeholder, rows = 4 }) {
  return (
    <Field label={label} hint={hint}>
      <textarea
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`${INPUT_CLASS} resize-none leading-[1.6]`}
      />
    </Field>
  );
}

function OrderedListField({ label, hint, value, onChange, placeholder }) {
  const lines = value ? value.split('\n') : [''];

  const updateLine = (index, nextValue) => {
    const nextLines = [...lines];
    nextLines[index] = nextValue;
    onChange(nextLines.join('\n'));
  };

  const removeLine = (index) => {
    onChange(lines.filter((_, lineIndex) => lineIndex !== index).join('\n'));
  };

  return (
    <Field label={label} hint={hint}>
      <div className="space-y-2">
        {lines.map((line, index) => (
          <div key={index} className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-violet-100 text-violet-600 text-xs font-bold flex items-center justify-center shrink-0">
              {index + 1}
            </span>
            <input
              value={line}
              onChange={(e) => updateLine(index, e.target.value)}
              placeholder={index === 0 ? placeholder : `참여 방법 ${index + 1}`}
              className={INPUT_CLASS}
            />
            {lines.length > 1 && (
              <button
                type="button"
                onClick={() => removeLine(index)}
                aria-label={`${index + 1}번 참여 방법 삭제`}
                className="p-2 rounded-xl text-zinc-400 hover:text-red-600 hover:bg-red-50 transition-colors shrink-0 cursor-pointer border-0 bg-transparent"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        ))}
        <button
          type="button"
          onClick={() => onChange([...lines, ''].join('\n'))}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-bold text-violet-600 bg-violet-50 hover:bg-violet-100 transition-colors cursor-pointer border-0"
        >
          <Plus className="w-4 h-4" />
          단계 추가
        </button>
      </div>
    </Field>
  );
}

function getLines(value) {
  return String(value || '')
    .split('\n')
    .map((line) => line.trim().replace(/^[-·•]\s*/, ''))
    .filter(Boolean);
}

function NewsPreview({ form }) {
  return (
    <div className="rounded-2xl border border-violet-100 bg-white overflow-hidden shadow-sm">
      <div className="flex items-center justify-between px-4 py-3 bg-violet-50/70 border-b border-violet-100">
        <span className="text-xs font-bold text-violet-700">사용자 화면 미리보기</span>
        <span className="text-[11px] text-violet-500">입력한 내용이 이렇게 보여요</span>
      </div>
      <div className="max-h-[calc(100vh-250px)] overflow-y-auto bg-white px-4 py-5 custom-scrollbar">
        {form.kind === 'event' ? <EventPreview form={form} /> : <NoticePreview form={form} />}
      </div>
    </div>
  );
}

function NoticePreview({ form }) {
  const lines = getLines(form.body);
  const intro = lines[0] ?? '공지사항 내용을 입력해 주세요.';
  const detailLines = lines.length > 1 ? lines.slice(1) : [];
  const usageLines = getLines(form.cautions);

  return (
    <div className="space-y-5 text-[13px] text-zinc-600">
      <div className="flex items-start gap-3">
        <div
          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${
            form.isPinned
              ? 'bg-rose-50 text-rose-600'
              : 'bg-white text-violet-700 border border-violet-200'
          }`}
        >
          {form.isPinned ? '중요 공지' : '공지사항'}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-base font-bold text-zinc-900 leading-[1.35] m-0">
            {form.title || '공지사항 제목'}
          </h3>
          {form.branchInfo && <p className="mt-1 text-xs text-zinc-400 m-0">{form.branchInfo}</p>}
        </div>
        <span className="text-xs text-zinc-400 whitespace-nowrap">{formatDot(form.startsOn)}</span>
      </div>
      <div className="h-px bg-violet-100" />
      <p className="leading-[1.65] m-0">{intro}</p>
      <PreviewSection title="주요 안내" icon={<Bell className="w-4 h-4" />} tone="violet">
        {detailLines.length > 0 ? detailLines : ['주요 안내 내용을 입력해 주세요.']}
      </PreviewSection>
      {usageLines.length > 0 && (
        <PreviewSection title="이용 안내" icon={<Info className="w-4 h-4" />} tone="zinc">
          {usageLines}
        </PreviewSection>
      )}
      {form.supportContact && (
        <div className="pt-1">
          <p className="font-bold text-zinc-900 mb-2 m-0">문의</p>
          <p className="mb-2 text-zinc-500 m-0">궁금하신 사항은 고객센터로 문의해 주세요.</p>
          <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-zinc-200 text-xs">
            <span className="font-bold text-zinc-900">고객센터</span>
            <span className="text-zinc-300">|</span>
            <span className="font-bold text-violet-600">02-1234-5678</span>
            <span className="text-zinc-300">|</span>
            <span className="text-zinc-500">평일 09:00 - 21:00</span>
          </div>
        </div>
      )}
      {form.footnote.trim() && (
        <p className="text-[11px] text-zinc-400 m-0">* {form.footnote.replace(/^\*\s*/, '')}</p>
      )}
    </div>
  );
}

function EventPreview({ form }) {
  const benefits = form.benefits.filter((benefit) => benefit.trim());
  const howToJoin = getLines(form.howToJoin);
  const cautions = getLines(form.cautions);
  const daysLeft = form.endsOn ? getDaysUntil(form.endsOn, getTodayDate()) : null;

  return (
    <div className="space-y-5 text-[13px] text-zinc-600">
      <div className="flex items-start gap-2">
        <span className="px-2.5 py-1.5 rounded-lg bg-violet-50 text-violet-700 text-xs font-bold shrink-0">
          이벤트
        </span>
        <div className="flex-1 min-w-0">
          <h3 className="text-base font-bold text-zinc-900 leading-[1.35] m-0">
            {form.title || '이벤트 제목'}
          </h3>
          {form.branchInfo && <p className="mt-1 text-xs text-zinc-400 m-0">{form.branchInfo}</p>}
        </div>
        <span
          className={`px-2 py-1 rounded-full text-xs font-bold whitespace-nowrap ${
            form.isPublished ? 'bg-violet-100 text-violet-700' : 'bg-violet-50 text-violet-600'
          }`}
        >
          {form.isPublished ? '게시중' : '임시 저장'}
        </span>
      </div>
      <div className="flex items-center flex-wrap gap-2 text-xs text-zinc-500">
        <CalendarDays className="w-3.5 h-3.5 text-violet-500" />
        <span>
          {formatDot(form.startsOn)}
          {form.endsOn ? ` ~ ${formatDot(form.endsOn)}` : ' ~ 상시'}
        </span>
        {form.capacity && (
          <span className="px-2 py-1 rounded-full bg-violet-50 text-violet-700 font-bold">
            선착순 {form.capacity}명 한정
          </span>
        )}
        {daysLeft !== null && daysLeft >= 0 && (
          <span className="px-2 py-1 rounded-full bg-rose-50 text-rose-600 font-bold">
            {daysLeft === 0 ? 'D-Day' : `D-${daysLeft}`}
          </span>
        )}
      </div>
      <div className="h-px bg-violet-100" />
      <p className="leading-[1.65] m-0">{form.body || '이벤트 소개를 입력해 주세요.'}</p>
      <PreviewSection title="이벤트 혜택" icon={<Gift className="w-4 h-4" />} tone="violet">
        {benefits.length > 0 ? benefits : ['이벤트 혜택을 입력해 주세요.']}
      </PreviewSection>
      <PreviewSection title="참여 방법" icon={<CalendarDays className="w-4 h-4" />} tone="white" numbered>
        {howToJoin.length > 0 ? howToJoin : ['참여 방법을 입력해 주세요.']}
      </PreviewSection>
      <PreviewSection title="유의사항" icon={<Info className="w-4 h-4" />} tone="white">
        {cautions.length > 0 ? cautions : ['유의사항을 입력해 주세요.']}
      </PreviewSection>
      <button
        type="button"
        className="w-full py-3 rounded-xl bg-violet-600 text-white font-bold border-0 cursor-default"
      >
        이벤트 참여하기
      </button>
      {form.footnote.trim() && (
        <p className="text-[11px] text-zinc-400 m-0">* {form.footnote.replace(/^\*\s*/, '')}</p>
      )}
    </div>
  );
}

function PreviewSection({ title, icon, children, tone, numbered = false }) {
  const toneClass =
    tone === 'violet'
      ? 'bg-violet-50/60 border-violet-100'
      : tone === 'zinc'
      ? 'bg-zinc-50 border-zinc-100'
      : 'bg-white border-transparent';

  return (
    <section>
      <h4 className="flex items-center gap-2 mb-2.5 text-sm font-bold text-zinc-900 m-0">
        <span className="text-violet-600">{icon}</span>
        {title}
      </h4>
      <div className={`rounded-2xl border p-3.5 space-y-2 ${toneClass}`}>
        {children.map((line, index) => (
          <div key={`${line}-${index}`} className="flex items-start gap-2 leading-[1.55]">
            {numbered ? (
              <span className="w-4 h-4 rounded-full bg-violet-100 text-violet-600 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                {index + 1}
              </span>
            ) : (
              <span className="text-violet-400">·</span>
            )}
            <span>{line}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

export default NewsFormDrawer;
