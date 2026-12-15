// src/components/pages/ArticleManagementPage.jsx
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useRouter } from 'next/router';
import { useStore } from '../../store/useStore';
import {
    useArticles,
    useCreateArticle,
    useUpdateArticle,
    useDeleteArticle,
    useUploadArticleImage
} from '../../hooks/useArticles';
import { Button } from '../ui';
import ArticleManagementTour from '../articles/ArticleManagementTour';
import ArticleKpiAndFilterBar from '../articles/ArticleKpiAndFilterBar';
import ArticleListView from '../articles/ArticleListView';
import ArticleFormModal from '../articles/ArticleFormModal';
import { DEMO_ARTICLES, sanitizeSlug } from '../articles/articleManagementHelpers';

import {
    Plus,
    FileText,
    ShieldAlert,
    RefreshCw
} from 'lucide-react';

export default function ArticleManagementPage({ isDemo: propIsDemo }) {
    const router = useRouter();
    const { addToast, user } = useStore();
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    const isDemo = Boolean(propIsDemo ?? user?.isDemo);

    const isAdmin = useMemo(() => {
        if (!user) return false;
        if (user.isAdmin || user.isadmin || user.is_admin || user.isSuperAdmin) return true;

        const role = String(
            user.role?.name || user.role || user.position || user.user_type || user.type || ''
        )
            .toLowerCase()
            .trim();
        if (
            ['admin', 'administrator', 'owner', 'superadmin', 'manager', 'head'].some((k) =>
                role.includes(k)
            )
        ) {
            return true;
        }

        if (user.role_id === 1 || user.roleId === 1) return true;

        const name = String(user.name || '').toLowerCase();
        const username = String(user.username || '').toLowerCase();
        if (
            name.includes('aranjit') ||
            name.includes('admin') ||
            username.includes('admin') ||
            username.includes('aranjit')
        ) {
            return true;
        }

        return false;
    }, [user]);

    const { data: liveArticles = [], isLoading: isLiveArticlesLoading } = useArticles({
        enabled: !isDemo && isAdmin
    });
    const articles = isDemo ? DEMO_ARTICLES : liveArticles;
    const isLoading = Boolean(isLiveArticlesLoading && !isDemo);

    const createArticle = useCreateArticle();
    const updateArticle = useUpdateArticle();
    const deleteArticle = useDeleteArticle();
    const uploadImage = useUploadArticleImage();

    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 8;
    const [copiedSlug, setCopiedSlug] = useState(null);
    const searchInputRef = useRef(null);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [title, setTitle] = useState('');
    const [slug, setSlug] = useState('');
    const [description, setDescription] = useState('');
    const [content, setContent] = useState('');
    const [iconName, setIconName] = useState('BookOpen');
    const [isPublished, setIsPublished] = useState(false);
    const [imageFile, setImageFile] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);

    const guardLiveMutation = useCallback(
        (actionLabel = 'Actions') => {
            if (isDemo) {
                addToast?.({
                    title: 'Demo Mode',
                    description: `${actionLabel} are disabled in demo mode.`,
                    variant: 'warning'
                });
                return false;
            }
            if (!isAdmin) {
                addToast?.({
                    title: 'Access Denied',
                    description: 'Administrator privileges are required.',
                    variant: 'destructive'
                });
                return false;
            }
            return true;
        },
        [isDemo, isAdmin, addToast]
    );

    const metrics = useMemo(() => {
        const total = articles.length;
        const published = articles.filter((a) => a.is_published).length;
        const drafts = Math.max(0, total - published);
        return { total, published, drafts };
    }, [articles]);

    const filteredArticles = useMemo(() => {
        return articles.filter((item) => {
            const matchesStatus =
                statusFilter === 'all'
                    ? true
                    : statusFilter === 'published'
                        ? item.is_published
                        : !item.is_published;

            const q = searchTerm.toLowerCase().trim();
            const matchesSearch =
                !q ||
                item.title?.toLowerCase().includes(q) ||
                item.slug?.toLowerCase().includes(q) ||
                item.description?.toLowerCase().includes(q);

            return matchesStatus && matchesSearch;
        });
    }, [articles, statusFilter, searchTerm]);

    const totalPages = Math.max(1, Math.ceil(filteredArticles.length / itemsPerPage));
    const paginatedArticles = useMemo(() => {
        const start = (currentPage - 1) * itemsPerPage;
        return filteredArticles.slice(start, start + itemsPerPage);
    }, [filteredArticles, currentPage, itemsPerPage]);

    useEffect(() => {
        setCurrentPage(1);
    }, [statusFilter, searchTerm]);

    useEffect(() => {
        const handleKeyDown = (e) => {
            const activeTag = document.activeElement?.tagName;
            if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;
            if ((e.ctrlKey && e.key === 'f') || e.key === '/') {
                if (searchInputRef.current) searchInputRef.current.focus();
                e.preventDefault();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    const preventEnterReload = (e) => {
        if (e.key === 'Enter' && e.target?.tagName !== 'TEXTAREA') {
            e.preventDefault();
            e.stopPropagation();
        }
    };

    if (!mounted) {
        return (
            <div className="flex items-center justify-center min-h-[60vh] text-slate-400 text-sm font-medium">
                <RefreshCw className="w-5 h-5 animate-spin text-[#8DB600] mr-2" />
                Checking authorization...
            </div>
        );
    }

    if (!isDemo && !isAdmin) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-6">
                <ShieldAlert className="w-16 h-16 text-rose-500 mb-4" />
                <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                    Access Denied
                </h1>
                <p className="text-slate-500 dark:text-slate-400 mt-2 text-sm">
                    Administrator privileges are required to view and manage resource articles.
                </p>
                <Button
                    type="button"
                    variant="outline"
                    onClick={() => router.push('/pos')}
                    className="mt-5 rounded-xl border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                    Return to POS
                </Button>
            </div>
        );
    }

    const resetForm = () => {
        if (imagePreview && imagePreview.startsWith('blob:')) {
            URL.revokeObjectURL(imagePreview);
        }
        setEditing(null);
        setTitle('');
        setSlug('');
        setDescription('');
        setContent('');
        setIconName('BookOpen');
        setIsPublished(false);
        setImageFile(null);
        setImagePreview(null);
    };

    const handleEdit = (article) => {
        if (!guardLiveMutation('Editing articles')) return;
        if (imagePreview && imagePreview.startsWith('blob:')) {
            URL.revokeObjectURL(imagePreview);
        }
        setEditing(article);
        setTitle(article.title || '');
        setSlug(article.slug || '');
        setDescription(article.description || '');
        setContent(article.content || '');
        setIconName(article.icon_name || 'BookOpen');
        setIsPublished(Boolean(article.is_published));
        setImagePreview(article.image_url || null);
        setImageFile(null);
        setIsModalOpen(true);
    };

    const handleTitleChange = (e) => {
        const val = e.target.value;
        setTitle(val);
        if (!editing) {
            setSlug(sanitizeSlug(val));
        }
    };

    const handleFileSelect = (file) => {
        if (isDemo) return;
        if (imagePreview && imagePreview.startsWith('blob:')) {
            URL.revokeObjectURL(imagePreview);
        }
        setImageFile(file);
        setImagePreview(URL.createObjectURL(file));
    };

    const handleCopySlug = (articleSlug) => {
        const cleanSlug = sanitizeSlug(articleSlug);
        const fullUrl = `${window.location.origin}/resources/${cleanSlug}`;
        navigator.clipboard.writeText(fullUrl);
        setCopiedSlug(articleSlug);
        addToast({
            title: 'Link Copied',
            description: 'Resource article URL copied to clipboard.',
            variant: 'success'
        });
        setTimeout(() => setCopiedSlug(null), 2500);
    };

    const handleTogglePublish = async (article) => {
        if (!guardLiveMutation('Publishing articles')) return;
        try {
            await updateArticle.mutateAsync({
                id: article.id,
                is_published: !article.is_published,
                updated_at: new Date().toISOString()
            });
            addToast({
                title: !article.is_published ? 'Article Published' : 'Moved to Drafts',
                description: `"${article.title}" status updated.`,
                variant: 'success'
            });
        } catch (error) {
            addToast({ title: 'Error', description: error.message, variant: 'destructive' });
        }
    };

    const handleSubmit = async (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (e?.stopPropagation) e.stopPropagation();

        if (!guardLiveMutation('Saving articles')) return;

        const cleanSlug = sanitizeSlug(slug);

        if (!title.trim() || !cleanSlug || !description.trim()) {
            addToast({
                title: 'Missing Required Fields',
                description: 'Title, valid URL slug, and short summary are required.',
                variant: 'destructive'
            });
            return;
        }

        try {
            let finalImageUrl = editing?.image_url || null;
            if (imageFile) {
                const uploadedUrl = await uploadImage.mutateAsync(imageFile);
                if (uploadedUrl) finalImageUrl = uploadedUrl;
                else {
                    addToast({
                        title: 'Upload Error',
                        description: 'Failed to upload image.',
                        variant: 'destructive'
                    });
                    return;
                }
            }
            const payload = {
                title: title.trim(),
                slug: cleanSlug,
                description: description.trim(),
                content,
                icon_name: iconName,
                image_url: finalImageUrl,
                is_published: isPublished,
                updated_at: new Date().toISOString()
            };
            if (editing) {
                await updateArticle.mutateAsync({ id: editing.id, ...payload });
                addToast({
                    title: 'Article Updated',
                    description: `Saved changes to "${title}".`,
                    variant: 'success'
                });
            } else {
                await createArticle.mutateAsync(payload);
                addToast({
                    title: 'Article Created',
                    description: `"${title}" has been created.`,
                    variant: 'success'
                });
            }
            setIsModalOpen(false);
            resetForm();
        } catch (error) {
            if (!error.message?.includes('Demo Mode')) {
                addToast({ title: 'Error', description: error.message, variant: 'destructive' });
            }
        }
    };

    const handleDelete = async (article) => {
        if (!guardLiveMutation('Deleting articles')) return;
        if (!window.confirm(`Delete article "${article.title}"? This cannot be undone.`)) return;
        try {
            await deleteArticle.mutateAsync(article.id);
            addToast({ title: 'Deleted', description: 'Article was removed.', variant: 'success' });
        } catch (error) {
            if (!error.message?.includes('Demo Mode')) {
                addToast({ title: 'Error', description: error.message, variant: 'destructive' });
            }
        }
    };

    const isSaving = createArticle.isPending || updateArticle.isPending || uploadImage.isPending;

    return (
        <div className="article-page w-full max-w-7xl mx-auto px-1.5 py-2 sm:p-5 md:p-6 space-y-2.5 sm:space-y-6 pb-24 md:pb-8 overflow-x-hidden transition-colors dark:[color-scheme:dark]">
            <style jsx global>{`
                @media (max-width: 639px) {
                    .app:has(.article-page) .container {
                        max-width: 100% !important;
                        width: 100% !important;
                        padding-left: 0 !important;
                        padding-right: 0 !important;
                        margin-left: 0 !important;
                        margin-right: 0 !important;
                    }
                    .app:has(.article-page) .main {
                        padding-left: 0 !important;
                        padding-right: 0 !important;
                    }
                }
            `}</style>

            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2.5 sm:gap-4 px-0.5 sm:px-0">
                <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
                        <FileText className="w-5 h-5 sm:w-6 sm:h-6 text-[#8DB600] dark:text-lime-400 shrink-0" />
                        <span>Resource Articles</span>
                        {isDemo && (
                            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                                Demo Mode
                            </span>
                        )}
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                        {isDemo
                            ? 'Previewing sample resource articles in read-only demo mode.'
                            : 'Manage customer-facing educational guides, health tips, and station SEO content.'}
                    </p>
                </div>

                <div id="tour-article-new-btn" className="flex items-center gap-2 w-full sm:w-auto">
                    <Button
                        type="button"
                        onClick={() => {
                            if (!guardLiveMutation('Creating articles')) return;
                            resetForm();
                            setIsModalOpen(true);
                        }}
                        variant="primary"
                        disabled={isDemo}
                        className="w-full sm:w-auto h-9 sm:h-10 px-4 rounded-xl bg-[#8DB600] hover:bg-[#7ca000] text-white font-bold text-xs shadow-sm flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
                    >
                        <Plus className="w-4 h-4 stroke-[2.5]" />
                        <span>New Article</span>
                    </Button>
                </div>
            </div>

            <ArticleKpiAndFilterBar
                metrics={metrics}
                searchInputRef={searchInputRef}
                searchTerm={searchTerm}
                setSearchTerm={setSearchTerm}
                statusFilter={statusFilter}
                setStatusFilter={setStatusFilter}
                preventEnterReload={preventEnterReload}
            />

            <ArticleListView
                paginatedArticles={paginatedArticles}
                filteredArticlesCount={filteredArticles.length}
                isLoading={isLoading}
                isDemo={isDemo}
                copiedSlug={copiedSlug}
                onCopySlug={handleCopySlug}
                onTogglePublish={handleTogglePublish}
                onEditArticle={handleEdit}
                onDeleteArticle={handleDelete}
                currentPage={currentPage}
                totalPages={totalPages}
                setCurrentPage={setCurrentPage}
            />

            <ArticleFormModal
                isModalOpen={isModalOpen}
                setIsModalOpen={setIsModalOpen}
                editing={editing}
                title={title}
                onTitleChange={handleTitleChange}
                slug={slug}
                setSlug={setSlug}
                iconName={iconName}
                setIconName={setIconName}
                imagePreview={imagePreview}
                onFileSelect={handleFileSelect}
                description={description}
                setDescription={setDescription}
                content={content}
                setContent={setContent}
                isPublished={isPublished}
                setIsPublished={setIsPublished}
                isDemo={isDemo}
                isSaving={isSaving}
                onSubmit={handleSubmit}
                preventEnterReload={preventEnterReload}
            />

            <ArticleManagementTour
                isArticlesLoading={isLoading}
                isModalOpen={isModalOpen}
                isEditing={Boolean(editing)}
            />
        </div>
    );
}