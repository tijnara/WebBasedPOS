// src/components/landing/water-station-3d/Containers2DFallback.jsx
import React from 'react';
import { normalizeStationBrand } from './waterStationTextures';

export default function Containers2DFallback({ selectedContainer, darkMode, stationName }) {
    const brand = normalizeStationBrand(stationName);
    const showRound = selectedContainer === 'both' || selectedContainer === 'round';
    const showSlim = selectedContainer === 'both' || selectedContainer === 'slim';

    return (
        <div className="w-full h-full min-h-[275px] sm:min-h-[305px] flex items-center justify-center gap-6 px-4 pb-8 select-none">
            {showRound && (
                <div className="flex flex-col items-center">
                    <svg className="w-28 h-36 sm:w-32 sm:h-40 drop-shadow-md" viewBox="0 0 140 175" fill="none">
                        <rect x="53" y="8" width="34" height="12" rx="4" fill="#f8fafc" stroke="#cbd5e1" />
                        <rect x="49" y="20" width="42" height="7" rx="3" fill="#0284c7" />
                        <path
                            d="M54 27H86C86 38 114 44 114 60V145C114 155 107 162 97 162H43C33 162 26 155 26 145V60C26 44 54 38 54 27Z"
                            fill={darkMode ? 'rgba(56,189,248,0.22)' : 'rgba(186,230,253,0.45)'}
                            stroke="#0284c7"
                            strokeWidth="2.5"
                        />
                        <path
                            d="M29 66C50 61 70 71 90 66C101 63 107 65 111 66V144C111 152 105 159 96 159H44C35 159 29 152 29 144V66Z"
                            fill="#38bdf8"
                            fillOpacity="0.82"
                        />
                        <text x="70" y="122" textAnchor="middle" fill="#0f172a" fontSize="13" fontWeight="900">
                            {brand}
                        </text>
                        <text x="70" y="135" textAnchor="middle" fill="#0369a1" fontSize="6.5" fontWeight="800">
                            20L ROUND
                        </text>
                    </svg>
                </div>
            )}

            {showSlim && (
                <div className="flex flex-col items-center">
                    <svg className="w-28 h-36 sm:w-32 sm:h-40 drop-shadow-md" viewBox="0 0 140 175" fill="none">
                        <path d="M52 24V12H84V24" stroke="#8DB600" strokeWidth="7" strokeLinecap="round" />
                        <rect x="86" y="14" width="22" height="10" rx="3" fill="#0265d2" />
                        <rect x="34" y="24" width="72" height="138" rx="14" fill="#8DB600" />
                        <rect x="46" y="46" width="48" height="62" rx="6" fill="#ffffff" />
                        <rect x="46" y="46" width="48" height="11" rx="3" fill="#dc2626" />
                        <text x="70" y="76" textAnchor="middle" fill="#0369a1" fontSize="10" fontWeight="900">
                            {brand}
                        </text>
                        <text x="70" y="88" textAnchor="middle" fill="#4d7c0f" fontSize="6.5" fontWeight="800">
                            20L SLIM
                        </text>
                        <rect x="92" y="132" width="18" height="10" rx="3" fill="#f8fafc" />
                        <rect x="98" y="124" width="6" height="10" rx="2" fill="#dc2626" />
                    </svg>
                </div>
            )}
        </div>
    );
}