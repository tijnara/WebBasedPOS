// pages/resources/[slug].jsx
import React, { useMemo } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';

// --- Adsterra Monetization Components ---
import Meta from '../../components/landing/Meta';
import Footer from '../../components/landing/Footer';
import { AdsterraVerticalBanner, AdsterraBanner } from '../../components/landing/AdBanners';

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

    if (!article) return <div className="p-20 text-center">Article not found.</div>;

    return (
        <>
            <Meta /> {/* Triggers Adsterra Popunders */}

            <div className="min-h-screen text-slate-800 font-sans selection:bg-lime-200 responsive-page bg-slate-50 flex flex-col justify-between">
                <Head>
                    <title>{`${article.title} | Seaside`}</title>
                    <meta name="description" content={article.description || ''} />
                    <meta property="og:title" content={`${article.title} | Seaside`} />
                    <meta property="og:description" content={article.description || ''} />
                    {article.image_url && (
                        <>
                            <meta property="og:image" content={article.image_url} />
                            <link rel="preload" as="image" href={article.image_url} />
                        </>
                    )}
                </Head>

                <div className="flex-grow flex flex-col lg:flex-row max-w-7xl mx-auto w-full px-6 py-12 md:py-20 gap-10">

                    {/* MAIN ARTICLE CONTENT */}
                    <main className="w-full lg:w-3/4">
                        <Link href="/resources" className="inline-flex items-center text-green-700 hover:text-green-800 font-medium mb-8 transition-colors">
                            <ArrowLeft className="w-4 h-4 mr-2" /> Back to Resources
                        </Link>

                        <article className="rounded-3xl shadow-lg p-8 md:p-12 bg-white">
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

                            {/* Featured Image with reserved aspect ratio & high LCP priority */}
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

                            {/* Render the HTML content safely with our custom typography class */}
                            <div
                                className="article-content text-slate-700 leading-relaxed text-lg"
                                dangerouslySetInnerHTML={{ __html: article.content || '' }}
                            />

                            {/* Clear the float so footer elements don't get messy */}
                            <div className="clear-both"></div>
                        </article>

                        {/* Mobile Adsterra Banner with reserved height to avoid CLS */}
                        <div className="mt-12 w-full min-h-[90px] flex items-center justify-center lg:hidden">
                            <AdsterraBanner />
                        </div>
                    </main>

                    {/* RIGHT SIDEBAR (Adsterra 160x600 Banner with reserved slot dimensions) */}
                    <aside className="hidden lg:flex lg:w-1/4 justify-center pt-24">
                        <div className="sticky top-24 flex flex-col items-center min-w-[160px] min-h-[625px]">
                            <span className="text-[10px] text-slate-400 uppercase tracking-widest mb-2 block text-center">Advertisement</span>
                            <AdsterraVerticalBanner />
                        </div>
                    </aside>

                </div>

                {/* Footer wrapped in a solid white background */}
                <div className="w-full bg-white relative z-20 border-t border-slate-100">
                    <Footer />
                </div>
            </div>
        </>
    );
}

export async function getStaticPaths() {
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