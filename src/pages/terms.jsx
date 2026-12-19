// src/pages/terms.jsx
import React from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { FileText, ArrowLeft } from 'lucide-react';

const SITE_URL = 'https://seasidepos.vercel.app';
const CANONICAL_URL = `${SITE_URL}/terms`;
const OG_IMAGE = `${SITE_URL}/seasideHD_.png`;

export default function TermsOfService() {
    const lastUpdatedManila = new Intl.DateTimeFormat('en-PH', {
        timeZone: 'Asia/Manila',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
    }).format(new Date());

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-[#0b111e] text-slate-800 dark:text-slate-200 font-sans selection:bg-lime-200 dark:selection:bg-lime-900 responsive-page transition-colors">
            <Head>
                <title>Terms of Service | Seaside Water Refilling Station</title>
                <meta
                    name="description"
                    content="Terms and conditions for Seaside Purified Water Refilling Station in Labrador, Pangasinan."
                />
                <link rel="canonical" href={CANONICAL_URL} />
                <meta property="og:type" content="website" />
                <meta property="og:url" content={CANONICAL_URL} />
                <meta property="og:title" content="Terms of Service | Seaside Water Refilling Station" />
                <meta
                    property="og:description"
                    content="Terms and conditions for Seaside Purified Water Refilling Station in Labrador, Pangasinan."
                />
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
                        <FileText className="w-8 h-8 text-green-600 dark:text-lime-400 shrink-0" />
                        <h1 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
                            Terms of Service
                        </h1>
                    </div>

                    <p
                        suppressHydrationWarning
                        className="text-sm text-slate-500 dark:text-slate-400 mb-8"
                    >
                        Last Updated: {lastUpdatedManila}
                    </p>

                    <div className="space-y-8 text-slate-700 dark:text-slate-300 leading-relaxed">
                        <section>
                            <h2 className="text-xl font-bold text-green-950 dark:text-lime-400 mb-3">
                                1. Acceptance of Terms
                            </h2>
                            <p>
                                By accessing or using the Seaside Purified Water Refilling Station website (&ldquo;Site&rdquo;) and services, you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use our Site or services.
                            </p>
                        </section>

                        <section>
                            <h2 className="text-xl font-bold text-green-950 dark:text-lime-400 mb-3">
                                2. Services Provided
                            </h2>
                            <p>
                                Seaside provides 21-stage purified water, alkaline water, PET bottles, ice tubes, and delivery services within Labrador, Pangasinan and neighboring municipalities. Service availability, delivery times, and product stock are subject to change without prior notice.
                            </p>
                        </section>

                        <section>
                            <h2 className="text-xl font-bold text-green-950 dark:text-lime-400 mb-3">
                                3. Orders, Delivery, and Containers
                            </h2>
                            <ul className="list-disc pl-5 space-y-2 mt-2">
                                <li>
                                    <strong className="text-slate-900 dark:text-white">Container Cleanliness:</strong> If providing your own containers for refill, you are responsible for their initial cleanliness. While we sanitize containers prior to refilling, we reserve the right to refuse refills for heavily soiled or contaminated bottles.
                                </li>
                                <li>
                                    <strong className="text-slate-900 dark:text-white">Delivery:</strong> Door-to-door delivery schedules depend on rider availability and weather conditions. We will make reasonable efforts to fulfill orders promptly.
                                </li>
                            </ul>
                        </section>

                        <section>
                            <h2 className="text-xl font-bold text-green-950 dark:text-lime-400 mb-3">
                                4. Payments and Store Credit (Utang)
                            </h2>
                            <p>
                                We accept Cash, GCash, Maya, and other approved payment methods. For registered customers utilizing our &ldquo;Charge to Account&rdquo; (store credit) system, you agree to settle outstanding balances in a timely manner. Seaside reserves the right to suspend delivery or credit privileges for accounts with overdue balances.
                            </p>
                        </section>

                        <section>
                            <h2 className="text-xl font-bold text-green-950 dark:text-lime-400 mb-3">
                                5. Demo Mode &amp; Third-Party Advertising
                            </h2>
                            <p>
                                Demo Mode previews are strictly read-only and display sample data for evaluation; creating, editing, or deleting live station records is disabled. Our public landing page may also display advertisements provided by third parties (such as Google AdSense). We are not responsible for external websites linked through those ads.
                            </p>
                        </section>

                        <section>
                            <h2 className="text-xl font-bold text-green-950 dark:text-lime-400 mb-3">
                                6. Contact Us
                            </h2>
                            <p>
                                If you have any questions regarding these terms, please contact us at our physical station in Laois, Labrador, Pangasinan, via our{' '}
                                <Link href="/contact" className="text-green-700 dark:text-lime-400 hover:underline">
                                    Contact page
                                </Link>
                                , or through our official Facebook page.
                            </p>
                        </section>
                    </div>
                </div>
            </main>
        </div>
    );
}