// src/components/articles/ArticleFormModal.jsx
import React, { useRef } from 'react';
import {
    Button,
    Input,
    Label,
    Dialog,
    DialogContent,
    DialogTitle,
    DialogCloseButton,
    Textarea,
    Select
} from '../ui';
import {
    FileText,
    Globe,
    Image as ImageIcon
} from 'lucide-react';
import { ICON_OPTIONS } from './articleManagementHelpers';

function ImageUploader({ previewUrl, onFileSelect, disabled }) {
    const fileInputRef = useRef(null);
    const handleDivClick = () => !disabled && fileInputRef.current?.click();
    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        if (file) onFileSelect(file);
    };

    return (
        <div
            onClick={handleDivClick}
            className={`group relative w-full h-36 bg-slate-50 dark:bg-slate-800/80 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl flex flex-col items-center justify-center transition-all overflow-hidden ${
                disabled
                    ? 'cursor-not-allowed bg-slate-100 dark:bg-slate-800 opacity-60'
                    : 'cursor-pointer hover:border-[#8DB600] dark:hover:border-lime-500'
            }`}
        >
            {previewUrl ? (
                <>
                    <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
                    {!disabled && (
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <span className="text-white font-bold text-xs bg-black/60 px-3 py-1.5 rounded-lg">
                                Change Cover Photo
                            </span>
                        </div>
                    )}
                </>
            ) : (
                <div
                    className={`flex flex-col items-center text-slate-400 dark:text-slate-500 transition-colors ${
                        !disabled ? 'group-hover:text-[#8DB600] dark:group-hover:text-lime-400' : ''
                    }`}
                >
                    <ImageIcon className="w-8 h-8 mb-1" />
                    <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                        Upload Cover Artwork
                    </span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                        PNG, JPG, WebP up to 5MB
                    </span>
                </div>
            )}
            <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept="image/*"
                onChange={handleFileChange}
                disabled={disabled}
            />
        </div>
    );
}

export default function ArticleFormModal({
                                             isModalOpen,
                                             setIsModalOpen,
                                             editing,
                                             title,
                                             onTitleChange,
                                             slug,
                                             setSlug,
                                             iconName,
                                             setIconName,
                                             imagePreview,
                                             onFileSelect,
                                             description,
                                             setDescription,
                                             content,
                                             setContent,
                                             isPublished,
                                             setIsPublished,
                                             isDemo,
                                             isSaving,
                                             onSubmit,
                                             preventEnterReload
                                         }) {
    return (
        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
            <DialogContent className="p-0 w-[95vw] sm:max-w-4xl h-[88vh] bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden rounded-2xl sm:rounded-3xl flex flex-col dark:[color-scheme:dark] transition-colors">
                <div onKeyDown={preventEnterReload} className="flex flex-col h-full min-h-0 overflow-hidden">
                    <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-800/80 flex-shrink-0 flex items-center justify-between">
                        <div>
                            <DialogTitle className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
                                <FileText className="w-5 h-5 text-[#8DB600] dark:text-lime-400 shrink-0" />
                                <span>{editing ? 'Edit Resource Article' : 'Write New Article'}</span>
                            </DialogTitle>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {editing
                                    ? `Editing "${editing.title}"`
                                    : 'Compose a customer health tip or station announcement.'}
                            </p>
                        </div>
                        <DialogCloseButton
                            type="button"
                            onClick={() => setIsModalOpen(false)}
                            className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                        />
                    </div>

                    <div className="px-4 sm:px-6 py-4 sm:py-5 space-y-4 sm:space-y-5 overflow-y-auto flex-1 min-h-0">
                        <div id="tour-article-modal-meta" className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                            <div className="space-y-3.5">
                                <div>
                                    <Label
                                        htmlFor="title"
                                        className="text-xs font-bold text-slate-700 dark:text-slate-300"
                                    >
                                        Article Title <span className="text-rose-500">*</span>
                                    </Label>
                                    <Input
                                        id="title"
                                        value={title}
                                        onChange={onTitleChange}
                                        placeholder="e.g. Why Regular Water Testing Protects Your Family"
                                        className="h-10 mt-1 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-900 focus:border-[#8DB600]"
                                        disabled={isDemo}
                                    />
                                </div>
                                <div>
                                    <Label
                                        htmlFor="slug"
                                        className="text-xs font-bold text-slate-700 dark:text-slate-300"
                                    >
                                        URL Slug <span className="text-rose-500">*</span>
                                    </Label>
                                    <Input
                                        id="slug"
                                        value={slug}
                                        onChange={(e) => setSlug(e.target.value)}
                                        placeholder="water-testing-protection-guide"
                                        className="h-10 mt-1 text-xs font-mono rounded-xl bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 focus:border-[#8DB600]"
                                        disabled={isDemo}
                                    />
                                </div>
                                <div>
                                    <Label
                                        htmlFor="icon"
                                        className="text-xs font-bold text-slate-700 dark:text-slate-300"
                                    >
                                        Topic Icon
                                    </Label>
                                    <Select
                                        id="icon"
                                        value={iconName}
                                        onChange={(e) => setIconName(e.target.value)}
                                        className="h-10 mt-1 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 cursor-pointer focus:bg-white dark:focus:bg-slate-900 focus:border-[#8DB600]"
                                        disabled={isDemo}
                                    >
                                        {ICON_OPTIONS.map((icon) => (
                                            <option
                                                key={icon}
                                                value={icon}
                                                className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                                            >
                                                {icon}
                                            </option>
                                        ))}
                                    </Select>
                                </div>
                            </div>

                            <div>
                                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                                    Featured Cover Artwork
                                </Label>
                                <ImageUploader
                                    previewUrl={imagePreview}
                                    onFileSelect={onFileSelect}
                                    disabled={isDemo}
                                />
                            </div>
                        </div>

                        <div id="tour-article-modal-body" className="space-y-4 sm:space-y-5">
                            <div>
                                <Label
                                    htmlFor="description"
                                    className="text-xs font-bold text-slate-700 dark:text-slate-300"
                                >
                                    Short Summary / Meta Description <span className="text-rose-500">*</span>
                                </Label>
                                <Input
                                    id="description"
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    placeholder="A concise summary of the article displayed on search engines and social cards..."
                                    className="h-10 mt-1 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-900 focus:border-[#8DB600]"
                                    disabled={isDemo}
                                />
                            </div>

                            <div className="space-y-1">
                                <div className="flex flex-wrap items-center justify-between gap-1">
                                    <Label
                                        htmlFor="content"
                                        className="text-xs font-bold text-slate-700 dark:text-slate-300"
                                    >
                                        Article Body Content <span className="text-rose-500">*</span>
                                    </Label>
                                    <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">
                                        HTML tags permitted (&lt;p&gt;, &lt;h2&gt;, &lt;ul&gt;)
                                    </span>
                                </div>
                                <Textarea
                                    id="content"
                                    value={content}
                                    onChange={(e) => setContent(e.target.value)}
                                    rows={12}
                                    placeholder="Write your article body here..."
                                    className="w-full mt-1 min-h-[220px] text-xs sm:text-sm p-3.5 sm:p-4 bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-xl sm:rounded-2xl font-mono focus:bg-white dark:focus:bg-slate-900 focus:border-[#8DB600] leading-relaxed"
                                    disabled={isDemo}
                                />
                            </div>

                            <div className="p-3 sm:p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-700/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
                                <div className="flex items-start sm:items-center gap-2">
                                    <Globe className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0 mt-0.5 sm:mt-0" />
                                    <div>
                                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                                            Visibility Setting
                                        </span>
                                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                            {isPublished
                                                ? 'This article is live and accessible on the public website.'
                                                : 'Saved as a draft. Hidden from the customer-facing blog.'}
                                        </span>
                                    </div>
                                </div>
                                <label className="flex items-center gap-2 cursor-pointer bg-white dark:bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xs shrink-0 self-end sm:self-auto">
                                    <input
                                        type="checkbox"
                                        checked={isPublished}
                                        onChange={(e) => setIsPublished(e.target.checked)}
                                        className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-[#8DB600] focus:ring-[#8DB600]"
                                        disabled={isDemo}
                                    />
                                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                        Published Live
                                    </span>
                                </label>
                            </div>
                        </div>
                    </div>

                    <div
                        id="tour-article-modal-footer"
                        className="px-4 sm:px-6 py-3.5 sm:py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-800/80 flex items-center justify-end gap-2.5 flex-shrink-0"
                    >
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setIsModalOpen(false)}
                            className="h-10 px-5 rounded-xl text-xs font-bold border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            onClick={onSubmit}
                            disabled={isSaving || isDemo}
                            className="h-10 px-6 rounded-xl bg-[#8DB600] hover:bg-[#7ca000] text-white text-xs font-bold shadow-md cursor-pointer active:scale-95 transition-all"
                        >
                            {isSaving ? 'Saving...' : editing ? 'Update Article' : 'Save Article'}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}