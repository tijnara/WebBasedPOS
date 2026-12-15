// src/components/dashboard/StationIdentitySection.jsx
import React from 'react';
import { Input, Label } from '../ui';
import { Image as ImageIcon, Store } from 'lucide-react';

export default function StationIdentitySection({
                                                   formData,
                                                   imagePreview,
                                                   fileInputRef,
                                                   isDemo,
                                                   guardLiveMutation,
                                                   onInputChange,
                                                   onFileSelect
                                               }) {
    return (
        <section
            id="tour-ps-station"
            className="p-4 sm:p-5 rounded-2xl bg-slate-50/70 dark:bg-slate-800/35 border border-slate-200/80 dark:border-slate-800 space-y-4"
        >
            <div className="flex items-center gap-2.5 pb-2 border-b border-slate-200/70 dark:border-slate-800">
                <div className="w-8 h-8 rounded-xl bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0">
                    <Store className="w-4 h-4" />
                </div>
                <div>
                    <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                        2. Station Name, Logo &amp; Contact
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        Core identity and contact details used across your station.
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
                <div className="space-y-2">
                    <Label className="font-bold text-xs text-slate-700 dark:text-slate-300">
                        Station Logo
                    </Label>
                    <div
                        onClick={() => {
                            if (!guardLiveMutation('Uploading station logo')) return;
                            fileInputRef.current?.click();
                        }}
                        className={`group relative w-40 h-40 bg-white dark:bg-slate-900 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl flex flex-col items-center justify-center transition-all overflow-hidden ${
                            isDemo
                                ? 'opacity-60 cursor-not-allowed'
                                : 'cursor-pointer hover:border-[#8DB600] dark:hover:border-lime-500'
                        }`}
                    >
                        {imagePreview ? (
                            <>
                                <img
                                    src={imagePreview}
                                    alt="Logo Preview"
                                    className="w-full h-full object-contain p-3"
                                />
                                {!isDemo && (
                                    <div className="absolute inset-0 bg-black/45 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                        <span className="text-white font-bold text-xs bg-black/70 px-3 py-1.5 rounded-lg">
                                            Change Logo
                                        </span>
                                    </div>
                                )}
                            </>
                        ) : (
                            <div className="flex flex-col items-center text-slate-400 dark:text-slate-500 group-hover:text-[#8DB600] dark:group-hover:text-lime-400 transition-colors p-4 text-center">
                                <ImageIcon className="w-7 h-7 mb-1.5" />
                                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                                    Click to upload logo
                                </span>
                                <span className="text-[10px] text-slate-400 mt-0.5">
                                    PNG, JPG, or WebP
                                </span>
                            </div>
                        )}
                    </div>
                    <input
                        type="file"
                        ref={fileInputRef}
                        className="hidden"
                        accept="image/*"
                        onChange={onFileSelect}
                        disabled={isDemo}
                    />
                </div>

                <div className="space-y-3">
                    <div>
                        <Label className="font-bold text-xs text-slate-700 dark:text-slate-300">
                            Business Name
                        </Label>
                        <Input
                            name="business_name"
                            value={formData.business_name}
                            onChange={onInputChange}
                            placeholder="Seaside Water Refilling Station"
                            disabled={isDemo}
                            className="h-10 mt-1 text-xs sm:text-sm bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                        />
                    </div>

                    <div>
                        <Label className="font-bold text-xs text-slate-700 dark:text-slate-300">
                            Phone Number
                        </Label>
                        <Input
                            name="contact_number"
                            value={formData.contact_number}
                            onChange={onInputChange}
                            placeholder="+63 960 219 6388"
                            disabled={isDemo}
                            className="h-10 mt-1 text-xs sm:text-sm bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                        />
                    </div>

                    <div>
                        <Label className="font-bold text-xs text-slate-700 dark:text-slate-300">
                            Email Address
                        </Label>
                        <Input
                            name="email"
                            value={formData.email}
                            onChange={onInputChange}
                            placeholder="seasidewrs@gmail.com"
                            disabled={isDemo}
                            className="h-10 mt-1 text-xs sm:text-sm bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                        />
                    </div>
                </div>
            </div>
        </section>
    );
}