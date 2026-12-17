import { useState, useEffect } from 'react';
import { WatchmodeItem } from '../pages/Homepage';
import { API_BASE_URL } from '../config';

export interface WatchlistItemWithAlert extends WatchmodeItem {
    notifyStreaming?: boolean;
    il_sources?: string[];
    justReleasedInIL?: boolean; // דגל להתראה חדשה שטרם נצפתה
}

const STORAGE_KEY = 'mypro_watchlist';
const LAST_CHECK_KEY = 'mypro_streaming_last_check';
const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000; // בדיקה אוטומטית כל 6 שעות בלבד

export function useWatchlist() {
    const [watchlist, setWatchlist] = useState<WatchlistItemWithAlert[]>(() => {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            return saved ? JSON.parse(saved) : [];
        } catch {
            return [];
        }
    });

    const saveAndBroadcast = (updated: WatchlistItemWithAlert[]) => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        setWatchlist(updated);
        window.dispatchEvent(new Event('watchlist-updated'));
    };

    // האזנה לשינויים מכל קומפוננטה בדף
    useEffect(() => {
        const handleStorageSync = () => {
            try {
                const saved = localStorage.getItem(STORAGE_KEY);
                setWatchlist(saved ? JSON.parse(saved) : []);
            } catch {
                setWatchlist([]);
            }
        };

        window.addEventListener('watchlist-updated', handleStorageSync);
        return () => window.removeEventListener('watchlist-updated', handleStorageSync);
    }, []);

    // בדיקה חכמה ומהירה ברקע (לא חוסמת טעינה!)
    useEffect(() => {
        const watchingItems = watchlist.filter((item) => item.notifyStreaming);
        if (watchingItems.length === 0) return;

        const lastCheck = Number(localStorage.getItem(LAST_CHECK_KEY) || 0);
        if (Date.now() - lastCheck < CHECK_INTERVAL_MS) return;

        // ממתינים 4 שניות אחרי עליית האתר כדי לא להכביד על הטעינה הראשונית
        const timer = setTimeout(async () => {
            try {
                localStorage.setItem(LAST_CHECK_KEY, String(Date.now()));
                const ids = watchingItems.map((i) => i.id);
                const res = await fetch(`${API_BASE_URL}/api/check-streaming`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ ids }),
                });

                if (!res.ok) return;
                const data = await res.json();
                const availableList: { id: number; il_sources: string[] }[] = data.available || [];

                if (availableList.length > 0) {
                    const currentSaved: WatchlistItemWithAlert[] = JSON.parse(
                        localStorage.getItem(STORAGE_KEY) || '[]'
                    );

                    const updated = currentSaved.map((item) => {
                        const match = availableList.find((a) => Number(a.id) === Number(item.id));
                        if (match && match.il_sources.length > 0) {
                            return {
                                ...item,
                                notifyStreaming: false, // מכבים מעקב כי הסרט כבר זמין!
                                il_sources: match.il_sources,
                                justReleasedInIL: true,
                            };
                        }
                        return item;
                    });

                    saveAndBroadcast(updated);
                }
            } catch {
                // שגיאת רשת שקטה ברקע - לא מפריעה למשתמש
            }
        }, 4000);

        return () => clearTimeout(timer);
    }, [watchlist]);

    const toggleFavorite = (item: WatchlistItemWithAlert) => {
        const exists = watchlist.some((fav) => fav.id === item.id);
        const hasNoIlSources = !item.il_sources || item.il_sources.length === 0;
        const newItem: WatchlistItemWithAlert = {
            ...item,
            notifyStreaming: hasNoIlSources,
        };

        const updated = exists
            ? watchlist.filter((fav) => fav.id !== item.id)
            : [...watchlist, newItem];

        if (!exists && localStorage.getItem('mypro_guest_public') !== 'false') {
            const nickname = localStorage.getItem('mypro_guest_nickname') || 'צופה_אורח';
            const userAgeGroup = localStorage.getItem('mypro_age_group') || 'all';

            // קביעת תגית גיל לפעילות לפי דירוג הסרט (אם קיים)
            let computedAgeRating = 'all';
            const rating = item.us_rating?.toUpperCase() || '';
            if (['R', 'NC-17', 'TV-MA'].includes(rating)) {
                computedAgeRating = '18+';
            } else if (['PG-13', 'TV-14'].includes(rating)) {
                computedAgeRating = '13+';
            } else if (!rating && userAgeGroup !== 'all') {
                // אם אין דירוג לסרט, נשייך לפי קבוצת הגיל של המשתף ליתר ביטחון
                computedAgeRating = userAgeGroup;
            }

            fetch(`${API_BASE_URL}/api/community/activity`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    nickname,
                    rankIcon: '❤️',
                    titleId: item.id,
                    titleName: item.name,
                    action: 'liked',
                    usRating: item.us_rating,
                    ageRating: computedAgeRating,
                }),
            }).catch(() => { });
        }

        saveAndBroadcast(updated);
    };

    // הפעלה/כיבוי ידני של כפתור הפעמון עבור כותר
    const toggleStreamingAlert = (id: number) => {
        const updated = watchlist.map((item) =>
            item.id === id
                ? { ...item, notifyStreaming: !item.notifyStreaming, justReleasedInIL: false }
                : item
        );
        // מאפסים את חותמת הזמן כדי שבדיקה ידנית תרוץ מיד ברענון
        localStorage.removeItem(LAST_CHECK_KEY);
        saveAndBroadcast(updated);
    };

    // סימון שהמשתמש ראה את ההתראה החדשה
    const dismissStreamingAlert = (id: number) => {
        const updated = watchlist.map((item) =>
            item.id === id ? { ...item, justReleasedInIL: false } : item
        );
        saveAndBroadcast(updated);
    };

    const isFavorite = (id: number) => {
        return watchlist.some((fav) => fav.id === id);
    };

    const activeAlertsCount = watchlist.filter((item) => item.justReleasedInIL).length;

    return {
        watchlist,
        toggleFavorite,
        isFavorite,
        toggleStreamingAlert,
        dismissStreamingAlert,
        activeAlertsCount,
    };
}
