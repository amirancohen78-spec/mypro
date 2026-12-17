import React, { useState, useEffect } from 'react';
import SwipeMatch, { SwipeItem } from './components/SwipeMatch';
import { User } from 'firebase/auth';

const API_KEY = 'wm_iCx_SC5tVBypfQ_McrhB7-4yLHGTEMW9Nbi-pZgsnrw';
const BASE_API_URL = 'https://api.watchmode.com/v1/list-titles/';
const POSTER_CDN_URL = 'https://cdn.watchmode.com/posters/';

const CACHE_KEY = 'watchmode_popular_series_v1';
const CACHE_DURATION = 24 * 60 * 60 * 1000;

const FALLBACK_SERIES: SwipeItem[] = [
    { id: 3173903, title: 'Stranger Things', image: `${POSTER_CDN_URL}03173903_poster_w342.jpg` },
    { id: 345534, title: 'Breaking Bad', image: `${POSTER_CDN_URL}0345534_poster_w342.jpg` },
    { id: 3184999, title: 'The Bear', image: `${POSTER_CDN_URL}03184999_poster_w342.jpg` },
    { id: 3179246, title: 'The Last of Us', image: `${POSTER_CDN_URL}03179246_poster_w342.jpg` },
    { id: 3169135, title: 'Severance', image: `${POSTER_CDN_URL}03169135_poster_w342.jpg` },
    { id: 3176762, title: 'Wednesday', image: `${POSTER_CDN_URL}03176762_poster_w342.jpg` },
    { id: 3113654, title: 'The Boys', image: `${POSTER_CDN_URL}03113654_poster_w342.jpg` },
    { id: 3145418, title: 'Squid Game', image: `${POSTER_CDN_URL}03145418_poster_w342.jpg` },
    { id: 3168590, title: 'House of the Dragon', image: `${POSTER_CDN_URL}03168590_poster_w342.jpg` },
    { id: 363242, title: 'Game of Thrones', image: `${POSTER_CDN_URL}0363242_poster_w342.jpg` },
];

interface ApiDataProps {
    user: User | null;
}

interface WatchmodeTitle {
    id: number;
    title: string;
}

export default function ApiData({ user }: ApiDataProps) {
    const [seriesItems, setSeriesItems] = useState<SwipeItem[]>([]);
    const [loading, setLoading] = useState<boolean>(true);

    useEffect(() => {
        const fetchPopularSeries = async () => {
            try {
                const cachedRaw = localStorage.getItem(CACHE_KEY);
                if (cachedRaw) {
                    const parsed = JSON.parse(cachedRaw);
                    if (Date.now() - parsed.timestamp < CACHE_DURATION && Array.isArray(parsed.data) && parsed.data.length > 0) {
                        setSeriesItems(parsed.data);
                        setLoading(false);
                        return;
                    }
                }
            } catch (e) {
                console.warn('שגיאה בקריאת Cache מקומי:', e);
            }

            try {
                const params = new URLSearchParams({
                    apiKey: API_KEY,
                    types: 'tv_series',
                    sort_by: 'popularity_desc',
                    limit: '20',
                });

                const response = await fetch(`${BASE_API_URL}?${params.toString()}`);

                if (response.status === 429 || !response.ok) {
                    console.warn(`Watchmode API החזיר סטטוס ${response.status}, עובר לרשימת גיבוי.`);
                    setSeriesItems(FALLBACK_SERIES);
                    return;
                }

                const data = await response.json();
                const titlesList: WatchmodeTitle[] = data.titles || [];

                const formattedItems: SwipeItem[] = titlesList.map((item) => ({
                    id: item.id,
                    title: item.title,
                    image: `${POSTER_CDN_URL}0${item.id}_poster_w342.jpg`,
                }));

                const finalItems = formattedItems.length > 0 ? formattedItems : FALLBACK_SERIES;
                setSeriesItems(finalItems);

                localStorage.setItem(
                    CACHE_KEY,
                    JSON.stringify({ data: finalItems, timestamp: Date.now() })
                );
            } catch (err) {
                console.error('שגיאה בשליפת סדרות, טוען רשימת גיבוי:', err);
                setSeriesItems(FALLBACK_SERIES);
            } finally {
                setLoading(false);
            }
        };

        fetchPopularSeries();
    }, []);

    if (loading) {
        return (
            <div style={styles.messageContainer}>
                <h3>טוען את הסדרות הכי חמות... 🍿</h3>
            </div>
        );
    }

    return <SwipeMatch items={seriesItems} user={user} />;
}

const styles: Record<string, React.CSSProperties> = {
    messageContainer: {
        textAlign: 'center',
        marginTop: '60px',
        fontFamily: 'sans-serif',
    },
};
