// src/pages/resources/[slug].jsx
import React, { useMemo } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import Footer from '../../components/landing/Footer';

const SITE_URL = 'https://seasidepos.vercel.app';

function sanitizeArticleHtml(rawHtml = '') {
    return String(rawHtml || '')
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/<(iframe|object|embed|form|link|meta)\b[^>]*>/gi, '')
        .replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
        .replace(/(href|src)\s*=\s*["']?\s*javascript:[^"'>\s]*/gi, '$1="#');
}

export default function DynamicArticle({ article }) {
    const formattedDate = useMemo(() => {
        if (!article?.created_at) return '';
        try {
            return new Intl.DateTimeFormat('en-PH', {
                timeZone: 'Asia/Manila',
                month: 'long',
                day: 'numeric',
                year: 'numeric'
            }).format(new Date(article.created_at));
        } catch {
            return '';
        }
    }, [article?.created_at]);

    const safeContent = useMemo(
        () => sanitizeArticleHtml(article?.content || ''),
        [article?.content]
    );

    if (!article) return <div className="p-20 text-center">Article not found.</div>;

    const canonicalUrl = `${SITE_URL}/resources/${encodeURIComponent(article.slug)}`;
    const ogImage = article.image_url || `${SITE_URL}/seasideHD_.png`;

    return (
        <div className="min-h-screen text-slate-800 font-sans selection:bg-lime-200 responsive-page bg-slate-50 flex flex-col justify-between">
            <Head>
                <title>{`${article.title} | Seaside`}</title>
                <meta name="description" content={article.description || ''} />
                <link rel="canonical" href={canonicalUrl} />
                <meta property="og:type" content="article" />
                <meta property="og:url" content={canonicalUrl} />
                <meta property="og:title" content={`${article.title} | Seaside`} />
                <meta property="og:description" content={article.description || ''} />
                <meta property="og:image" content={ogImage} />
                {article.image_url && (
                    <link rel="preload" as="image" href={article.image_url} />
                )}
            </Head>

            <main className="flex-grow max-w-4xl mx-auto w-full px-4 sm:px-6 py-10 md:py-16">
                <Link
                    href="/resources"
                    className="inline-flex items-center text-green-700 hover:text-green-800 font-medium mb-8 transition-colors"
                >
                    <ArrowLeft className="w-4 h-4 mr-2" /> Back to Resources
                </Link>

                <article className="rounded-3xl shadow-lg p-6 sm:p-8 md:p-12 bg-white border border-slate-100">
                    <header className="mb-10">
                        <h1 className="text-3xl md:text-5xl font-bold text-slate-900 tracking-tight leading-tight mb-4">
                            {article.title}
                        </h1>
                        <div className="flex items-center text-sm text-slate-500">
                            <span>By Seaside Editorial Team</span>
                            {formattedDate && (
                                <>
                                    <span className="mx-2">•</span>
                                    <time dateTime={article.created_at}>{formattedDate}</time>
                                </>
                            )}
                        </div>
                    </header>

                    {article.image_url && (
                        <img
                            src={article.image_url}
                            alt={article.title}
                            width={800}
                            height={600}
                            loading="eager"
                            decoding="async"
                            fetchPriority="high"
                            className="md:float-right md:ml-8 mb-6 w-full md:w-[40%] aspect-[4/3] rounded-2xl shadow-md object-cover bg-slate-100"
                        />
                    )}

                    <div
                        className="article-content text-slate-700 leading-relaxed text-lg"
                        dangerouslySetInnerHTML={{ __html: safeContent }}
                    />

                    <div className="clear-both"></div>
                </article>
            </main>

            <div className="w-full bg-white relative z-20 border-t border-slate-100">
                <Footer />
            </div>
        </div>
    );
}

export async function getStaticPaths() {
    try {
        const { data: articles } = await supabase
            .from('articles')
            .select('slug')
            .eq('is_published', true)
            .order('created_at', { ascending: false })
            .limit(25);

        const paths = (articles || [])
            .filter((item) => Boolean(item?.slug))
            .map((item) => ({
                params: { slug: String(item.slug) }
            }));

        return {
            paths,
            fallback: 'blocking'
        };
    } catch {
        return {
            paths: [],
            fallback: 'blocking'
        };
    }
}

export async function getStaticProps({ params }) {
    const slug = params?.slug;
    if (!slug) {
        return { notFound: true, revalidate: 30 };
    }

    const { data: article, error } = await supabase
        .from('articles')
        .select('id, title, slug, description, content, image_url, created_at')
        .eq('slug', slug)
        .eq('is_published', true)
        .single();

    if (error || !article) {
        return { notFound: true, revalidate: 30 };
    }

    return {
        props: {
            article: {
                id: article.id ?? null,
                title: article.title ?? '',
                slug: article.slug ?? String(slug),
                description: article.description ?? '',
                content: article.content ?? '',
                image_url: article.image_url ?? null,
                created_at: article.created_at ?? null
            }
        },
        revalidate: 60
    };
}