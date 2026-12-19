// src/pages/privacy.jsx
import React from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { ShieldCheck, ArrowLeft } from 'lucide-react';
import InlineWaterLoader from '../components/ui/InlineWaterLoader';
import { useStore } from '../store/useStore';

const SITE_URL = 'https://seasidepos.vercel.app';
const CANONICAL_URL = `${SITE_URL}/privacy`;
const OG_IMAGE = `${SITE_URL}/seasideHD_.png`;
const META_DESCRIPTION =
    'Privacy Policy for Seaside Purified Water Refilling Station. Learn how we handle and protect your data.';

export default function PrivacyPolicy({ isLoading = false, isDemo: propIsDemo }) {
    const storeIsDemo = useStore((s) => Boolean(s.user?.isDemo));
    const isDemo = Boolean(propIsDemo ?? storeIsDemo);
    const showLoader = Boolean(isLoading && !isDemo);

    const lastUpdatedManila = new Intl.DateTimeFormat('en-PH', {
        timeZone: 'Asia/Manila',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
    }).format(new Date());

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-[#0b111e] text-slate-800 dark:text-slate-200 font-sans selection:bg-lime-200 dark:selection:bg-lime-900 responsive-page transition-colors">
            <Head>
                <title>Privacy Policy | Seaside Water Refilling Station</title>
                <meta name="description" content={META_DESCRIPTION} />
                <link rel="canonical" href={CANONICAL_URL} />
                <meta property="og:type" content="website" />
                <meta property="og:url" content={CANONICAL_URL} />
                <meta property="og:title" content="Privacy Policy | Seaside Water Refilling Station" />
                <meta property="og:description" content={META_DESCRIPTION} />
                <meta property="og:image" content={OG_IMAGE} />
            </Head>

            <main className="max-w-4xl mx-auto px-6 py-12 md:py-20">
                <Link
                    href="/"
                    className="inline-flex items-center text-green-700 dark:text-lime-400 hover:text-green-800 dark:hover:text-lime-300 font-medium mb-8 transition-colors"
                >
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back to Home
                </Link>

                <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-gray-100 dark:border-slate-800 p-8 md:p-12 transition-colors">
                    <div className="flex items-center gap-3 mb-6">
                        <ShieldCheck className="w-8 h-8 text-green-600 dark:text-lime-400 shrink-0" />
                        <h1 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
                            Privacy Policy
                        </h1>
                    </div>

                    {showLoader ? (
                        <div className="py-10 flex justify-center">
                            <InlineWaterLoader
                                text="Loading privacy policy..."
                                variant="neon-ring"
                                className="py-4 min-h-0"
                            />
                        </div>
                    ) : (
                        <>
                            <p
                                suppressHydrationWarning
                                className="text-sm text-slate-500 dark:text-slate-400 mb-8"
                            >
                                Last Updated: {lastUpdatedManila}
                            </p>

                            <div className="space-y-8 text-slate-700 dark:text-slate-300 leading-relaxed">
                                <section>
                                    <p>
                                        At Seaside Purified Water Refilling Station (&ldquo;we,&rdquo; &ldquo;us,&rdquo; or &ldquo;our&rdquo;), accessible from{' '}
                                        <code className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono text-sm">
                                            seasidepos.vercel.app
                                        </code>
                                        , the privacy of our visitors and customers is one of our main priorities. This Privacy Policy document outlines the types of information that is collected and recorded by Seaside and how we use it.
                                    </p>
                                </section>

                                <section>
                                    <h2 className="text-xl font-bold text-green-950 dark:text-lime-400 mb-3">
                                        1. Information We Collect
                                    </h2>
                                    <ul className="list-disc pl-5 space-y-2 mt-2">
                                        <li>
                                            <strong className="text-slate-900 dark:text-white">Personal Information:</strong> If you are a delivery customer or utilize our store credit system, our staff may manually collect and store your Name, Address, and Phone Number in our secure Point of Sale (POS) system to fulfill orders and manage balances.
                                        </li>
                                        <li>
                                            <strong className="text-slate-900 dark:text-white">Log Files &amp; Analytics:</strong> Like many websites, we collect standard log files. This includes internet protocol (IP) addresses, browser type, Internet Service Provider (ISP), date and time stamps, and referring/exit pages. This information is used to analyze trends, administer the site, and track user movement on the website.
                                        </li>
                                    </ul>
                                </section>

                                <section>
                                    <h2 className="text-xl font-bold text-green-950 dark:text-lime-400 mb-3">
                                        2. Cookies and Web Beacons
                                    </h2>
                                    <p>
                                        Like any other website, Seaside uses &ldquo;cookies&rdquo;. These cookies are used to store information including visitors&apos; preferences, and the pages on the website that the visitor accessed or visited. The information is used to optimize the users&apos; experience by customizing our web page content based on visitors&apos; browser type and/or other information.
                                    </p>
                                </section>

                                <section>
                                    <h2 className="text-xl font-bold text-green-950 dark:text-lime-400 mb-3">
                                        3. Advertising Partners
                                    </h2>
                                    <p>
                                        We work with third-party advertising partners to help support our community station. These partners use cookies, web beacons, and similar technologies to serve advertisements that are relevant to you.
                                    </p>

                                    <div className="mt-4 space-y-6">
                                        <div>
                                            <h3 className="font-bold text-slate-900 dark:text-white mb-2">
                                                Google AdSense &amp; DoubleClick DART Cookie
                                            </h3>
                                            <p className="mb-2">
                                                Google is a third-party vendor on our site. It uses DART cookies to serve ads based on your visit to{' '}
                                                <code className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono text-sm">
                                                    seasidepos.vercel.app
                                                </code>{' '}
                                                and other sites on the internet.
                                            </p>
                                            <ul className="list-disc pl-5 space-y-1">
                                                <li>
                                                    Users may opt out of personalized advertising by visiting{' '}
                                                    <a
                                                        href="https://myadcenter.google.com/"
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="text-blue-600 dark:text-sky-400 hover:underline"
                                                    >
                                                        Google Ad Settings
                                                    </a>
                                                    .
                                                </li>
                                                <li>
                                                    For more details, visit{' '}
                                                    <a
                                                        href="https://policies.google.com/technologies/ads"
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="text-blue-600 dark:text-sky-400 hover:underline"
                                                    >
                                                        Google&rsquo;s Advertising Privacy Policy
                                                    </a>
                                                    .
                                                </li>
                                            </ul>
                                        </div>

                                        <div>
                                            <h3 className="font-bold text-slate-900 dark:text-white mb-2">
                                                Adsterra Advertising Network
                                            </h3>
                                            <p className="mb-2">
                                                We utilize Adsterra for display banners and sponsored links. Adsterra and its advertisers may use cookies and scripts to collect data such as your IP address, browser type, and interaction with advertisements to measure ad effectiveness.
                                            </p>
                                            <ul className="list-disc pl-5 space-y-1">
                                                <li>Data collected by Adsterra is subject to their own privacy standards.</li>
                                                <li>You can manage your cookie preferences through your individual browser settings.</li>
                                            </ul>
                                        </div>
                                    </div>
                                </section>

                                <section>
                                    <h2 className="text-xl font-bold text-green-950 dark:text-lime-400 mb-3">
                                        4. Third-Party Privacy Policies
                                    </h2>
                                    <p>
                                        Seaside&apos;s Privacy Policy does not apply to other advertisers or websites. Thus, we are advising you to consult the respective Privacy Policies of these third-party ad servers for more detailed information. It may include their practices and instructions about how to opt-out of certain options.
                                    </p>
                                </section>

                                <section>
                                    <h2 className="text-xl font-bold text-green-950 dark:text-lime-400 mb-3">
                                        5. Demo Mode &amp; Security of Your Data
                                    </h2>
                                    <p>
                                        Demo Mode previews are strictly read-only and display sample data for evaluation; creating, editing, or deleting live station records is disabled. Our live customer database and POS backend are restricted to authorized Seaside personnel requiring login credentials, and we do not sell, trade, or rent personal identification information.
                                    </p>
                                </section>

                                <section>
                                    <h2 className="text-xl font-bold text-green-950 dark:text-lime-400 mb-3">
                                        6. Consent
                                    </h2>
                                    <p>
                                        By using our website, you hereby consent to our Privacy Policy and agree to its Terms and Conditions.
                                    </p>
                                </section>

                                <section>
                                    <h2 className="text-xl font-bold text-green-950 dark:text-lime-400 mb-3">
                                        7. Contact Us
                                    </h2>
                                    <p>
                                        If you have additional questions or require more information about our Privacy Policy, do not hesitate to contact us at our physical station in Laois, Labrador, Pangasinan, via our{' '}
                                        <Link href="/contact" className="text-green-700 dark:text-lime-400 hover:underline">
                                            Contact page
                                        </Link>
                                        , or through our official Facebook page.
                                    </p>
                                </section>
                            </div>
                        </>
                    )}
                </div>
            </main>
        </div>
    );
}