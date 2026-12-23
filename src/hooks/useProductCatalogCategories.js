// src/hooks/useProductCatalogCategories.js
import { useState, useEffect, useMemo } from 'react';

const DEFAULT_CATEGORIES = [
    'Refills/Services',
    'Containers',
    'Bottled Water',
    'Ice Cubes/Tubes',
    'Accessories',
    'General',
];

export function useProductCatalogCategories({
                                                targetStoreId,
                                                isDemo,
                                                apiCategories = [],
                                                products = [],
                                                setCategory,
                                            }) {
    const storageKey = `pos_custom_categories_${targetStoreId}`;
    const [customCategories, setCustomCategories] = useState([]);
    const [isAddingCategory, setIsAddingCategory] = useState(false);
    const [newCategoryName, setNewCategoryName] = useState('');

    useEffect(() => {
        if (typeof window === 'undefined' || isDemo) {
            setCustomCategories([]);
            return;
        }
        try {
            const raw = localStorage.getItem(storageKey);
            const parsed = raw ? JSON.parse(raw) : [];
            setCustomCategories(Array.isArray(parsed) ? parsed : []);
        } catch {
            setCustomCategories([]);
        }
    }, [storageKey, isDemo]);

    const mergedCategories = useMemo(() => {
        const fromProducts = Array.from(
            new Set([
                ...(apiCategories || []),
                ...(products || []).map((p) => (p.category || 'General').trim()),
            ])
        ).filter(Boolean);

        return Array.from(
            new Set([
                ...DEFAULT_CATEGORIES,
                ...fromProducts,
                ...(isDemo ? [] : customCategories),
            ])
        );
    }, [apiCategories, products, isDemo, customCategories]);

    const filterCategories = useMemo(() => ['All', ...mergedCategories], [mergedCategories]);

    const addCategory = () => {
        if (isDemo) return;
        const cat = (newCategoryName || '').trim();
        if (!cat) return;
        if (!mergedCategories.some((c) => c.toLowerCase() === cat.toLowerCase())) {
            const nextCustom = [...customCategories, cat];
            setCustomCategories(nextCustom);
            try {
                localStorage.setItem(storageKey, JSON.stringify(nextCustom));
            } catch {
                // Ignore storage quota errors
            }
        }
        setCategory(cat);
        setIsAddingCategory(false);
        setNewCategoryName('');
    };

    const resetCategoryComposer = () => {
        setIsAddingCategory(false);
        setNewCategoryName('');
    };

    return {
        mergedCategories,
        filterCategories,
        isAddingCategory,
        setIsAddingCategory,
        newCategoryName,
        setNewCategoryName,
        addCategory,
        resetCategoryComposer,
    };
}