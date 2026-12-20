import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { message } from 'antd';
import DashboardLayout, { useDashboardLayout } from '../../../components/DashboardLayout';
import {
  ChevronDown,
  Plus,
  RefreshCw,
  Shield,
  UserCog,
  Trash2,
  Lock,
} from './Icons';
import { Modal } from './Overlay';
import NewsKpiBar from './NewsKpiBar';
import NewsFilterBar from './NewsFilterBar';
import NewsTable from './NewsTable';
import NewsFormDrawer from './NewsFormDrawer';
import {
  deleteNewsPost,
  doesPostMatchCenter,
  fetchNewsPosts,
  getNewsStatus,
  subscribeNewsUpdates,
  updateNewsPost,
} from '../../../api/newsApi';

const EMPTY_CENTERS = [];

const PromotionsPage = () => {
  const layout = useDashboardLayout();
  const centers = layout?.centers ?? EMPTY_CENTERS;
  const selectedCenterId = layout?.selectedCenterId ?? null;
  const userRole = layout?.currentRole || 'OWNER';
  const setUserRole = layout?.setCurrentRole;

  const isInstructor = userRole === 'INSTRUCTOR';
  const isReadOnly = isInstructor;

  const selectedCenter = useMemo(() => {
    if (!centers.length) return null;
    return centers.find((c) => String(c.id) === String(selectedCenterId)) ?? centers[0];
  }, [centers, selectedCenterId]);

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [kindFilter, setKindFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingPost, setEditingPost] = useState(null);
  const [previewOnly, setPreviewOnly] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await fetchNewsPosts(centers);
      setPosts(data);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : '소식을 불러오지 못했습니다.');
    } finally {
      setLoading(false);
    }
  }, [centers]);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  useEffect(() => {
    return subscribeNewsUpdates(() => {
      fetchNewsPosts(centers).then(setPosts).catch(() => {});
    });
  }, [centers]);

  // 사이드바에서 선택된 센터(지점) 소식만 필터링
  const centerPosts = useMemo(() => {
    if (!selectedCenter) return posts;
    return posts.filter((p) => doesPostMatchCenter(p, selectedCenter));
  }, [posts, selectedCenter]);

  const counts = useMemo(() => {
    const statuses = centerPosts.map((p) => getNewsStatus(p));
    return {
      total: centerPosts.length,
      published: statuses.filter((s) => s === 'published').length,
      draft: statuses.filter((s) => s === 'draft').length,
      ended: statuses.filter((s) => s === 'ended').length,
      pinned: centerPosts.filter((p) => p.isPinned && p.kind === 'notice').length,
    };
  }, [centerPosts]);

  const visiblePosts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return centerPosts.filter((p) => {
      if (kindFilter !== 'all' && p.kind !== kindFilter) return false;
      if (statusFilter !== 'all' && getNewsStatus(p) !== statusFilter) return false;
      if (q && !p.title.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [centerPosts, kindFilter, statusFilter, query]);

  const openCreate = () => {
    if (isReadOnly) {
      message.warning('강사 권한에서는 소식을 등록할 수 없습니다.');
      return;
    }
    setEditingPost(null);
    setPreviewOnly(false);
    setFormOpen(true);
  };

  const openEdit = (post) => {
    if (isReadOnly) {
      openPreview(post);
      return;
    }
    setEditingPost(post);
    setPreviewOnly(false);
    setFormOpen(true);
  };

  const openPreview = (post) => {
    setEditingPost(post);
    setPreviewOnly(true);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingPost(null);
    setPreviewOnly(false);
  };

  const handleTogglePublished = async (post) => {
    if (isReadOnly) {
      message.warning('강사 권한에서는 게시 상태를 변경할 수 없습니다.');
      return;
    }
    const next = !post.isPublished;
    setPosts((prev) => prev.map((p) => (p.id === post.id ? { ...p, isPublished: next } : p)));
    try {
      await updateNewsPost(post.id, { isPublished: next });
      message.success(next ? '소식을 게시했습니다.' : '소식을 비공개로 전환했습니다.');
    } catch (err) {
      setPosts((prev) => prev.map((p) => (p.id === post.id ? { ...p, isPublished: post.isPublished } : p)));
      message.error(err instanceof Error ? err.message : '게시 상태를 변경하지 못했습니다.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || isReadOnly) return;
    setDeleting(true);
    try {
      await deleteNewsPost(deleteTarget.id);
      setPosts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      message.success('소식이 삭제되었습니다.');
      setDeleteTarget(null);
    } catch (err) {
      message.error(err instanceof Error ? err.message : '소식을 삭제하지 못했습니다.');
    } finally {
      setDeleting(false);
    }
  };

  const RoleIcon = isInstructor ? UserCog : Shield;

  return (
    <DashboardLayout title="소식 관리">
      <div className="max-w-[1200px] mx-auto space-y-6 pb-8">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2.5">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-bold text-zinc-900 leading-[1.2] m-0">소식 관리</h1>

              {/* 역할 전환 드롭다운 (수업 스케줄 / 출결 관리와 일관된 UX) */}
              <div className="relative inline-flex items-center">
                <RoleIcon className="w-3.5 h-3.5 text-violet-700 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={userRole}
                  onChange={(e) => setUserRole?.(e.target.value)}
                  style={{ backgroundImage: 'none' }}
                  aria-label="역할 전환"
                  title="역할 전환"
                  className="appearance-none pl-7 pr-7 py-1 rounded-full bg-violet-100 hover:bg-violet-200/70 text-violet-700 text-xs font-bold border-0 outline-none cursor-pointer transition-colors"
                >
                  <option value="OWNER">관리자 (Owner)</option>
                  <option value="MANAGER">매니저 (Manager)</option>
                  <option value="INSTRUCTOR">강사 (Instructor)</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-violet-700 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              {selectedCenter && (
                <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-white/80 border border-violet-100 text-zinc-600 text-xs font-semibold shadow-2xs">
                  {selectedCenter.name}
                </span>
              )}
            </div>
            <p className="text-sm text-zinc-500 m-0">
              회원 앱에 노출되는 공지사항과 이벤트를 관리합니다.
              {isReadOnly && (
                <span className="ml-2 text-xs font-semibold text-violet-600">
                  (강사 계정은 조회 전용으로 표시됩니다)
                </span>
              )}
            </p>
          </div>

          {isReadOnly ? (
            <span className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-zinc-100 text-zinc-500 text-xs font-bold">
              <Lock className="w-3.5 h-3.5" />
              조회 전용 모드
            </span>
          ) : (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 text-white text-sm font-bold shadow-sm shadow-violet-600/20 hover:bg-violet-700 active:scale-[0.98] transition-all cursor-pointer border-0"
            >
              <Plus className="w-4 h-4" />
              새 소식 등록
            </button>
          )}
        </header>

        <NewsKpiBar counts={counts} />

        <NewsFilterBar
          kind={kindFilter}
          onKindChange={setKindFilter}
          status={statusFilter}
          onStatusChange={setStatusFilter}
          query={query}
          onQueryChange={setQuery}
        />

        <section className="bg-white/80 backdrop-blur-xl rounded-[24px] border border-black/[0.04] shadow-sm overflow-hidden">
          {loading ? (
            <div className="py-16 text-center text-sm text-zinc-400">소식을 불러오는 중입니다...</div>
          ) : loadError ? (
            <div className="py-16 text-center space-y-3">
              <p className="text-sm font-medium text-red-600 m-0">{loadError}</p>
              <button
                type="button"
                onClick={loadPosts}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zinc-100 text-zinc-700 text-sm font-bold hover:bg-zinc-200 transition-colors cursor-pointer border-0"
              >
                <RefreshCw className="w-4 h-4" />
                다시 시도
              </button>
            </div>
          ) : (
            <NewsTable
              posts={visiblePosts}
              readOnly={isReadOnly}
              onEdit={openEdit}
              onPreview={openPreview}
              onDelete={(post) => !isReadOnly && setDeleteTarget(post)}
              onTogglePublished={handleTogglePublished}
            />
          )}
        </section>

        {formOpen && (
          <NewsFormDrawer
            key={editingPost?.id ?? `new-${selectedCenter?.id ?? 'default'}`}
            post={editingPost}
            defaultCenter={selectedCenter}
            readOnly={isReadOnly || previewOnly}
            onClose={closeForm}
            onSaved={(msg) => {
              message.success(msg);
              loadPosts();
            }}
          />
        )}

        <Modal
          open={deleteTarget !== null}
          onClose={() => !deleting && setDeleteTarget(null)}
          title="소식 삭제"
        >
          <div className="px-6 py-5 space-y-5">
            <p className="text-sm text-zinc-600 leading-[1.5] m-0">
              <span className="font-bold text-zinc-900">"{deleteTarget?.title}"</span>
              을(를) 삭제하면 회원 앱에서 더 이상 보이지 않으며 되돌릴 수 없습니다.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="px-4 py-2.5 rounded-xl bg-zinc-100 text-zinc-700 text-sm font-bold hover:bg-zinc-200 transition-colors disabled:opacity-60 cursor-pointer border-0"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-red-600 text-white text-sm font-bold hover:bg-red-700 transition-colors disabled:opacity-60 cursor-pointer border-0"
              >
                <Trash2 className="w-4 h-4" />
                {deleting ? '삭제 중...' : '삭제하기'}
              </button>
            </div>
          </div>
        </Modal>
      </div>
    </DashboardLayout>
  );
};

export default PromotionsPage;
