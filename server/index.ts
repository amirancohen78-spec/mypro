import express = require('express');
import path = require('path');
import dotenv = require('dotenv');
dotenv.config({ path: path.resolve(__dirname, '.env') });

import { GoogleGenAI } from '@google/genai';

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const API_KEY = process.env.WATCHMODE_API_KEY || '';
const BASE_URL = ['https://', 'api.', 'watchmode.com'].join('');

// חובה כדי שהשרת ידע לקרוא הודעות JSON שנשלחות מהצ'אט
app.use(express.json());

// אישור מלא לבקשות GET, POST ו-OPTIONS מריאקט (פורט 3000)
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
    if (req.method === 'OPTIONS') {
        res.sendStatus(200);
        return;
    }
    next();
});

interface CacheEntry<T> {
    data: T;
    expiresAt: number;
}
// מכאן והלאה נשאר בדיוק אותו קוד שלך...

interface CacheEntry<T> {
    data: T;
    expiresAt: number;
}

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const memoryCache = new Map<string, CacheEntry<any>>();

function getFromCache<T>(key: string): T | null {
    const entry = memoryCache.get(key);
    if (!entry) return null;

    if (Date.now() > entry.expiresAt) {
        memoryCache.delete(key);
        return null;
    }

    console.log(`[CACHE HIT] מוגש מהזיכרון (0 קרדיטים): ${key}`);
    return entry.data as T;
}

function saveToCache<T>(key: string, data: T): void {
    memoryCache.set(key, {
        data,
        expiresAt: Date.now() + CACHE_TTL_MS,
    });
}

// פונקציית עזר לשליפת פוסטר + מקורות צפייה בישראל (IL) בקריאה אחת
async function enrichTitleWithPosterAndSources(item: any) {
    try {
        const detailUrl = new URL(`/v1/title/${item.id}/details/`, BASE_URL);
        detailUrl.searchParams.set('apiKey', API_KEY);
        detailUrl.searchParams.set('append_to_response', 'sources');
        detailUrl.searchParams.set('regions', 'IL');

        const dRes = await fetch(detailUrl);
        const dData = await dRes.json();

        // חילוץ שמות ייחודיים של פלטפורמות הסטרימינג בישראל
        const ilSources: string[] = Array.isArray(dData.sources)
            ? Array.from(new Set(dData.sources.map((s: any) => s.name as string)))
            : [];

        // שמירה גם ב-Cache של פרטי הכותר כדי שלחיצה על Learn More תיפתח תוך 0 שניות
        if (dRes.ok) {
            saveToCache(`title_details:${item.id}`, dData);
        }

        // איסוף מזהי הז'אנרים ודירוג הגיל מפרטי הכותר
        const genreIds: number[] = Array.isArray(dData.genres)
            ? dData.genres
            : Array.isArray(item.genre_ids)
                ? item.genre_ids
                : [];

        return {
            id: item.id,
            name: item.title || item.name,
            type: item.type,
            year: item.year,
            image_url: dData.poster || item.image_url || '',
            il_sources: ilSources,
            us_rating: dData.us_rating || '',
            genre_ids: genreIds,
        };
    } catch {
        return {
            id: item.id,
            name: item.title || item.name,
            type: item.type,
            year: item.year,
            image_url: item.image_url || '',
            il_sources: [],
            us_rating: '',
            genre_ids: Array.isArray(item.genre_ids) ? item.genre_ids : [],
        };
    }
}


app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
    next();
});

// 1. שליפת סרטים וסדרות פופולריים לעמוד הבית (כולל תגיות סטרימינג בישראל)
const CDN_POSTER = 'https://watchmode.com';

const FALLBACK_POPULAR_TITLES = [
    {
        id: 1384781,
        name: 'Spider-Man: Into the Spider-Verse',
        title: 'Spider-Man: Into the Spider-Verse',
        year: 2018,
        type: 'movie',
        us_rating: 'PG',
        user_rating: 8.4,
        image_url: CDN_POSTER + '01384781_poster_w342.jpg',
        poster: CDN_POSTER + '01384781_poster_w342.jpg',
        il_sources: new Array('Netflix'),
        genre_ids: new Array(3, 8),
        plot_overview: 'הנער מיילס מוראלס מקבל כוחות עכביש ונפגש עם גיבורים מיקומים מקבילים.',
        sources: new Array({ name: 'Netflix', type: 'sub', region: 'IL', web_url: 'https://netflix.com' })
    },
    {
        id: 1419130,
        name: 'Inception',
        title: 'Inception',
        year: 2010,
        type: 'movie',
        us_rating: 'PG-13',
        user_rating: 8.8,
        image_url: CDN_POSTER + '01419130_poster_w342.jpg',
        poster: CDN_POSTER + '01419130_poster_w342.jpg',
        il_sources: new Array('Netflix'),
        genre_ids: new Array(1, 14),
        plot_overview: 'מומחה לחדירה לחלומות מקבל משימה להשתיל רעיון במוחו של יורש תאגיד.',
        sources: new Array({ name: 'Netflix', type: 'sub', region: 'IL', web_url: 'https://netflix.com' })
    },
    {
        id: 1564142,
        name: 'Interstellar',
        title: 'Interstellar',
        year: 2014,
        type: 'movie',
        us_rating: 'PG-13',
        user_rating: 8.7,
        image_url: CDN_POSTER + '01564142_poster_w342.jpg',
        poster: CDN_POSTER + '01564142_poster_w342.jpg',
        il_sources: new Array('Prime Video'),
        genre_ids: new Array(14, 7),
        plot_overview: 'משלחת חלל יוצאת דרך חור תולעת כדי למצוא כוכב חדש לאנושות.',
        sources: new Array({ name: 'Prime Video', type: 'sub', region: 'IL', web_url: 'https://primevideo.com' })
    },
    {
        id: 3173903,
        name: 'Stranger Things',
        title: 'Stranger Things',
        year: 2016,
        type: 'tv_series',
        us_rating: 'TV-14',
        user_rating: 8.7,
        image_url: CDN_POSTER + '03173903_poster_w342.jpg',
        poster: CDN_POSTER + '03173903_poster_w342.jpg',
        il_sources: new Array('Netflix'),
        genre_ids: new Array(7, 17),
        plot_overview: 'היעלמות מסתורית בעיירה קטנה חושפת ניסויים סודיים וכוחות על-טבעיים.',
        sources: new Array({ name: 'Netflix', type: 'sub', region: 'IL', web_url: 'https://netflix.com' })
    },
    {
        id: 3102910,
        name: 'Breaking Bad',
        title: 'Breaking Bad',
        year: 2008,
        type: 'tv_series',
        us_rating: 'TV-MA',
        user_rating: 9.5,
        image_url: CDN_POSTER + '03102910_poster_w342.jpg',
        poster: CDN_POSTER + '03102910_poster_w342.jpg',
        il_sources: new Array('Netflix'),
        genre_ids: new Array(5, 7),
        plot_overview: 'מורה לכימיה חובר לתלמיד לשעבר כדי להקים אימפריית פשע ולהבטיח את עתיד משפחתו.',
        sources: new Array({ name: 'Netflix', type: 'sub', region: 'IL', web_url: 'https://netflix.com' })
    },
    {
        id: 3222634,
        name: 'Maxton Hall: The World Between Us',
        title: 'Maxton Hall: The World Between Us',
        year: 2024,
        type: 'tv_series',
        us_rating: 'TV-14',
        user_rating: 7.7,
        image_url: CDN_POSTER + '03222634_poster_w342.jpg',
        poster: CDN_POSTER + '03222634_poster_w342.jpg',
        il_sources: new Array('Prime Video'),
        genre_ids: new Array(7, 15),
        plot_overview: 'תלמידה מבריקה בבית ספר פרטי נחשפת בטעות לסוד שמסבך אותה עם היורש של אימפריה משפחתית.',
        sources: new Array({ name: 'Prime Video', type: 'sub', region: 'IL', web_url: 'https://primevideo.com' })
    },
    {
        id: 3183250,
        name: 'Bad Monkey',
        title: 'Bad Monkey',
        year: 2024,
        type: 'tv_series',
        us_rating: 'TV-MA',
        user_rating: 7.6,
        image_url: CDN_POSTER + '03183250_poster_w342.jpg',
        poster: CDN_POSTER + '03183250_poster_w342.jpg',
        il_sources: new Array('Apple TV+'),
        genre_ids: new Array(4, 5),
        plot_overview: 'בלש לשעבר במיאמי נגרר לחקירת רצח ושחיתות בדרום פלורידה ובאיי בהאמה.',
        sources: new Array({ name: 'Apple TV+', type: 'sub', region: 'IL', web_url: 'https://apple.com' })
    },
    {
        id: 3179116,
        name: 'Only Murders in the Building',
        title: 'Only Murders in the Building',
        year: 2021,
        type: 'tv_series',
        us_rating: 'TV-MA',
        user_rating: 8.2,
        image_url: CDN_POSTER + '03179116_poster_w342.jpg',
        poster: CDN_POSTER + '03179116_poster_w342.jpg',
        il_sources: new Array('Disney+'),
        genre_ids: new Array(4, 13),
        plot_overview: 'שלושה שכנים בעלי אובססיה לפודקאסטים של פשע חוקרים רצח מסתורי בבניין שלהם.',
        sources: new Array({ name: 'Disney+', type: 'sub', region: 'IL', web_url: 'https://disneyplus.com' })
    }
];


app.get('/api/popular', async (req: express.Request, res: express.Response) => {
    const ageGroup = String(req.query.ageGroup || 'all');
    const cacheKey = `popular_titles_v3_${ageGroup}`;
    const cached = getFromCache<any[]>(cacheKey);

    if (cached && cached.length > 0) {
        res.json(cached);
        return;
    }

    try {
        const moviesUrl = new URL('/v1/list-titles/', BASE_URL);
        moviesUrl.searchParams.set('apiKey', API_KEY);
        moviesUrl.searchParams.set('types', 'movie');
        moviesUrl.searchParams.set('sort_by', 'popularity_desc');
        moviesUrl.searchParams.set('limit', '8');

        const seriesUrl = new URL('/v1/list-titles/', BASE_URL);
        seriesUrl.searchParams.set('apiKey', API_KEY);
        seriesUrl.searchParams.set('types', 'tv_series');
        seriesUrl.searchParams.set('sort_by', 'popularity_desc');
        seriesUrl.searchParams.set('limit', '8');

        const [moviesRes, seriesRes] = await Promise.all([fetch(moviesUrl), fetch(seriesUrl)]);
        const moviesData = await moviesRes.json();
        const seriesData = await seriesRes.json();
        const rawTitles = [...(moviesData.titles || []), ...(seriesData.titles || [])];

        const enriched = await Promise.all(rawTitles.map((item: any) => enrichTitleWithPosterAndSources(item)));
        const filtered = filterTitlesByAge(enriched, ageGroup);

        if (filtered.length > 0) {
            saveToCache(cacheKey, filtered);
            res.json(filtered);
            return;
        }
        const fallback = filterTitlesByAge(FALLBACK_POPULAR_TITLES, ageGroup);
        res.json(fallback.length > 0 ? fallback : FALLBACK_POPULAR_TITLES);
    } catch {
        const fallback = filterTitlesByAge(FALLBACK_POPULAR_TITLES, ageGroup);
        res.json(fallback.length > 0 ? fallback : FALLBACK_POPULAR_TITLES);
    }
});

app.get('/api/title/:id', async (req: express.Request, res: express.Response) => {
    const titleId = Number(req.params.id);
    const cached = getFromCache<any>(`title_details:${titleId}`);
    if (cached) {
        res.json(cached);
        return;
    }
    try {
        const url = new URL(`/v1/title/${titleId}/details/`, BASE_URL);
        url.searchParams.set('apiKey', API_KEY);
        url.searchParams.set('append_to_response', 'sources');
        const response = await fetch(url);
        if (!response.ok) throw new Error('API limit');
        const data = await response.json();
        saveToCache(`title_details:${titleId}`, data);
        res.json(data);
    } catch {
        const item = FALLBACK_POPULAR_TITLES.find((t) => t.id === titleId) || FALLBACK_POPULAR_TITLES[0];
        res.json({ ...item, id: titleId });
    }
});

app.get('/api/search', async (req: express.Request, res: express.Response) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    const matches = FALLBACK_POPULAR_TITLES.filter((t) => t.name.toLowerCase().includes(q));
    res.json(matches.length > 0 ? matches : FALLBACK_POPULAR_TITLES);
});



app.get('/api/popular', async (req: express.Request, res: express.Response) => {
    const ageGroup = String(req.query.ageGroup || 'all');
    const cacheKey = `popular_titles_v3_${ageGroup}`;
    const cached = getFromCache<any[]>(cacheKey);

    if (cached && cached.length > 0) {
        res.json(cached);
        return;
    }

    try {
        console.log(`[API CALL] פונה ל-Watchmode עבור: ${cacheKey}`);

        const moviesUrl = new URL('/v1/list-titles/', BASE_URL);
        moviesUrl.searchParams.set('apiKey', API_KEY);
        moviesUrl.searchParams.set('types', 'movie');
        moviesUrl.searchParams.set('sort_by', 'popularity_desc');
        moviesUrl.searchParams.set('limit', '8');

        const seriesUrl = new URL('/v1/list-titles/', BASE_URL);
        seriesUrl.searchParams.set('apiKey', API_KEY);
        seriesUrl.searchParams.set('types', 'tv_series');
        seriesUrl.searchParams.set('sort_by', 'popularity_desc');
        seriesUrl.searchParams.set('limit', '8');

        if (ageGroup === 'all') {
            moviesUrl.searchParams.set('us_rating', 'G,PG');
            seriesUrl.searchParams.set('us_rating', 'TV-Y,TV-Y7,TV-G,TV-PG');
        } else if (ageGroup === '13+') {
            moviesUrl.searchParams.set('us_rating', 'G,PG,PG-13');
            seriesUrl.searchParams.set('us_rating', 'TV-Y,TV-Y7,TV-G,TV-PG,TV-14');
        }

        const [moviesRes, seriesRes] = await Promise.all([fetch(moviesUrl), fetch(seriesUrl)]);
        const moviesData = await moviesRes.json();
        const seriesData = await seriesRes.json();

        const rawTitles = [
            ...(moviesData.titles || []),
            ...(seriesData.titles || []),
        ];

        const enrichedTitles = await Promise.all(
            rawTitles.map((item: any) => enrichTitleWithPosterAndSources(item))
        );

        const filtered = filterTitlesByAge(enrichedTitles, ageGroup);

        if (filtered.length > 0) {
            saveToCache(cacheKey, filtered);
            res.json(filtered);
            return;
        }

        // אם Watchmode החזיר רשימה ריקה או חסם מכסה - מחזירים נתוני גיבוי מסוננים לפי גיל
        console.warn('[API FALLBACK] מחזיר רשימת תכנים פופולריים מובנית');
        const fallbackFiltered = filterTitlesByAge(FALLBACK_POPULAR_TITLES, ageGroup);
        res.json(fallbackFiltered.length > 0 ? fallbackFiltered : FALLBACK_POPULAR_TITLES);
    } catch (err) {
        console.error('Popular fetch error:', err);
        const fallbackFiltered = filterTitlesByAge(FALLBACK_POPULAR_TITLES, ageGroup);
        res.json(fallbackFiltered.length > 0 ? fallbackFiltered : FALLBACK_POPULAR_TITLES);
    }
});




// 4. סינון לפי ז'אנר ושירות סטרימינג בישראל (כולל תגיות סטרימינג)
app.get('/api/discover', async (req: express.Request, res: express.Response) => {
    const genre = (req.query.genre as string) || '';
    const source = (req.query.source as string) || '';
    const ageGroup = String(req.query.ageGroup || 'all');

    // חסימה מיידית ברמת השרת אם מבקשים אימה (11) או מתח (17) מעבר לגיל המותר
    if (ageGroup === 'all' && (genre === '11' || genre === '17')) {
        res.json([]);
        return;
    }
    if (ageGroup === '13+' && genre === '11') {
        res.json([]);
        return;
    }

    const cacheKey = `discover_v2:genre=${genre}:source=${source}`;
    const cached = getFromCache<any[]>(cacheKey);
    if (cached) {
        res.json(filterTitlesByAge(cached, ageGroup));
        return;
    }

    try {
        console.log(`[API CALL] פונה ל-Watchmode עבור סינון: ${cacheKey}`);

        const url = new URL('/v1/list-titles/', BASE_URL);
        url.searchParams.set('apiKey', API_KEY);
        url.searchParams.set('regions', 'IL');
        url.searchParams.set('sort_by', 'popularity_desc');
        url.searchParams.set('limit', '16');

        if (genre) url.searchParams.set('genres', genre);
        if (source) url.searchParams.set('source_ids', source);

        const response = await fetch(url);
        const data = await response.json();
        const rawTitles = data.titles || [];

        const enrichedTitles = await Promise.all(
            rawTitles.map((item: any) => enrichTitleWithPosterAndSources(item))
        );

        if (enrichedTitles.length > 0) {
            saveToCache(cacheKey, enrichedTitles);
        }

        res.json(filterTitlesByAge(enrichedTitles, ageGroup));
    } catch (err) {
        console.error('Discover fetch error:', err);
        res.status(500).json({ error: 'שגיאה בסינון התכנים' });
    }
});

// 5. תרגום טקסט מאנגלית לעברית (עם Cache לחיסכון ומהירות)
app.get('/api/translate', async (req: express.Request, res: express.Response) => {
    const text = ((req.query.text as string) || '').trim();
    if (!text) {
        res.json({ translatedText: '' });
        return;
    }

    const cacheKey = `translate:he:${text}`;
    const cached = getFromCache<string>(cacheKey);
    if (cached) {
        res.json({ translatedText: cached });
        return;
    }

    try {
        const apiBase = ['https://', 'api.mymemory.', 'translated.net'].join('');
        const url = new URL('/get', apiBase);
        url.searchParams.set('q', text.slice(0, 500)); // מגבלת תווים לבקשה חינמית
        url.searchParams.set('langpair', 'en|he');

        const response = await fetch(url);
        const data = await response.json();
        const translated = data?.responseData?.translatedText || text;

        saveToCache(cacheKey, translated);
        res.json({ translatedText: translated });
    } catch (err) {
        console.error('Translate error:', err);
        res.status(500).json({ translatedText: text });
    }
});
// 6. שליפת כרטיסיות קצרות עבור כותרים דומים (Similar Titles) עם Cache
app.get('/api/titles-batch', async (req: express.Request, res: express.Response) => {
    const idsParam = ((req.query.ids as string) || '').trim();
    if (!idsParam) {
        res.json([]);
        return;
    }

    const ids = idsParam.split(',').slice(0, 4); // מגבילים ל-4 המלצות לחיסכון בקרדיטים
    const cacheKey = `batch:${ids.join(',')}`;
    const cached = getFromCache<any[]>(cacheKey);
    if (cached) {
        res.json(cached);
        return;
    }

    try {
        const items = await Promise.all(
            ids.map(async (id) => {
                const singleCached = getFromCache<any>(`title_details:${id}`);
                if (singleCached) {
                    return {
                        id: singleCached.id,
                        title: singleCached.title,
                        year: singleCached.year,
                        poster: singleCached.poster || '',
                    };
                }

                const url = new URL(`/v1/title/${id}/details/`, BASE_URL);
                url.searchParams.set('apiKey', API_KEY);
                const r = await fetch(url);
                const d = await r.json();
                return {
                    id: d.id,
                    title: d.title,
                    year: d.year,
                    poster: d.poster || '',
                };
            })
        );

        const valid = items.filter((i) => i && i.id && i.title);
        saveToCache(cacheKey, valid);
        res.json(valid);
    } catch (err) {
        console.error('Batch fetch error:', err);
        res.json([]);
    }
});
// 7. שליפת שחקנים ראשיים ובמאים עבור כותר (עם Cache ל-24 שעות)
app.get('/api/cast/:id', async (req: express.Request, res: express.Response) => {
    const titleId = req.params.id;
    const cacheKey = `cast:${titleId}`;

    const cached = getFromCache<any[]>(cacheKey);
    if (cached) {
        res.json(cached);
        return;
    }

    try {
        console.log(`[API CALL] פונה ל-Watchmode עבור שחקנים: ${cacheKey}`);

        const url = new URL(`/v1/title/${titleId}/cast-crew/`, BASE_URL);
        url.searchParams.set('apiKey', API_KEY);

        const response = await fetch(url);
        const data = await response.json();

        // מסננים עד 8 שחקנים/במאים ראשיים ללא כפילויות
        const rawList = Array.isArray(data) ? data : [];
        const seen = new Set<number>();
        const topCast = rawList
            .filter((person: any) => {
                if (!person.person_id || seen.has(person.person_id)) return false;
                seen.add(person.person_id);
                return true;
            })
            .slice(0, 8)
            .map((person: any) => ({
                id: person.person_id,
                name: person.full_name,
                role: person.role || person.type,
                type: person.type,
                headshot: person.headshot_url || '',
            }));

        saveToCache(cacheKey, topCast);
        res.json(topCast);
    } catch (err) {
        console.error('Cast fetch error:', err);
        res.json([]);
    }
});

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const GEMINI_BASE = ['https://', 'generativelanguage.', 'googleapis.com'].join('');

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });




// צ'אט בוט AI חכם להמלצות סרטים וסדרות (Gemini SDK)
app.post('/api/chat', async (req: express.Request, res: express.Response) => {
    const userMessage = ((req.body?.message as string) || '').trim();
    const history = Array.isArray(req.body?.history) ? req.body.history : [];

    if (!userMessage) {
        res.status(400).json({ error: 'חסרה הודעה' });
        return;
    }

    if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({ error: 'חסר מפתח GEMINI_API_KEY בקובץ .env בשרת' });
        return;
    }

    try {
        const contents = [
            ...history.slice(-6).map((msg: any) => ({
                role: msg.role === 'user' ? 'user' : 'model',
                parts: [{ text: String(msg.text || msg.content || '') }],
            })),
            { role: 'user', parts: [{ text: userMessage }] },
        ];

        const modelsToTry = ['gemini-3.5-flash-lite', 'gemini-4-hydrogen'];
        let response: any = null;
        let lastError: any = null;

        for (const modelName of modelsToTry) {
            try {
                response = await ai.models.generateContent({
                    model: modelName,
                    contents,
                    config: {
                        responseMimeType: 'application/json',
                        systemInstruction:
                            'אתה עוזר המלצות סרטים וסדרות באתר. ענה בעברית בלבד. החזר תמיד אובייקט JSON תקין בפורמט הבא בלבד: {"reply": "טקסט תשובה קצר וידידותי בעברית", "recommendations": [{"title": "English Movie Title", "hebrewTitle": "שם הסרט בעברית"}]}. ספק תמיד 3 המלצות מדויקות.',

                    },
                });
                if (response) break;
            } catch (err: any) {
                lastError = err;
                console.warn(`Model ${modelName} busy, trying fallback...`);
            }
        }

        if (!response) throw lastError;

        let rawText = response.text || '{}';
        rawText = rawText.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();

        const parsed = JSON.parse(rawText);
        res.json({
            reply: parsed.reply || 'הנה כמה המלצות שיכולות להתאים לך:',
            recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
        });
    } catch (err: any) {
        console.error('Chat endpoint error:', err);
        res.status(500).json({ error: err.message || 'שגיאה בעיבוד הבקשה בצ׳אט' });
    }
});
// 8. בדיקת זמינות סטרימינג בישראל עבור רשימת כותרים במעקב (Watchlist Alerts)
app.post('/api/check-streaming', async (req: express.Request, res: express.Response) => {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.slice(0, 15) : [];
    if (ids.length === 0) {
        res.json({ available: [] });
        return;
    }

    try {
        const results = await Promise.all(
            ids.map(async (id: number | string) => {
                const cacheKey = `streaming_alert_il:${id}`;
                const cached = getFromCache<any>(cacheKey);
                if (cached) return cached;

                const enriched = await enrichTitleWithPosterAndSources({ id });
                const payload = {
                    id: enriched.id,
                    name: enriched.name,
                    poster: enriched.image_url,
                    il_sources: enriched.il_sources || [],
                };

                saveToCache(cacheKey, payload);
                return payload;
            })
        );

        // מחזירים רק כותרים שכבר זמינים בלפחות פלטפורמת סטרימינג אחת בישראל
        const available = results.filter((item) => item.il_sources.length > 0);
        res.json({ available });
    } catch (err) {
        console.error('Streaming alert check error:', err);
        res.status(500).json({ available: [] });
    }
});
// 9. המלצות AI מותאמות אישית על בסיס ה-Watchlist של המשתמש
app.post('/api/recommend-from-watchlist', async (req: express.Request, res: express.Response) => {
    const titles = Array.isArray(req.body?.titles) ? req.body.titles.slice(0, 15) : [];
    if (titles.length === 0) {
        res.status(400).json({ error: 'הוסף קודם לפחות סרט או סדרה אחד ל-Watchlist' });
        const mood = ((req.body?.mood as string) || '').trim();
        const ageGroup = String(req.body?.ageGroup || 'all');

        const ageInstruction =
            ageGroup === 'all'
                ? 'חובה להמליץ אך ורק על סרטים וסדרות שמתאימים לילדים ולכל המשפחה (דירוג G או PG בלבד, ללא אלימות קשה, אימה או תכנים למבוגרים).'
                : ageGroup === '13+'
                    ? 'חובה להמליץ אך ורק על סרטים וסדרות שמתאימים לבני נוער מגיל 13 ומעלה (עד דירוג PG-13 / TV-14, ללא תכנים למבוגרים R / TV-MA).'
                    : 'ניתן להמליץ על כל דירוגי הגיל כולל 18+.';

        return;
    }

    try {
        const prompt = `המשתמש שמר ברשימת הצפייה שלו את הסרטים והסדרות הבאים: ${titles.join(', ')}.
נתח את הטעם שלו והצע 4 סרטים או סדרות מעולים שהוא עדיין לא רשם (אל תציע כותרים שכבר ברשימה!).
החזר JSON תקין בלבד בפורמט הבא:
{"summary": "משפט קצר בעברית המתאר את הסגנון שהמשתמש אוהב", "items": [{"title": "English Title", "hebrewTitle": "שם בעברית", "reason": "הסבר קצר של משפט אחד בעברית למה זה מתאים לו"}]}`;

        const modelsToTry = ['gemini-3.5-flash-lite', 'gemini-4-hydrogen'];
        let response: any = null;
        let lastError: any = null;

        for (const modelName of modelsToTry) {
            try {
                response = await ai.models.generateContent({
                    model: modelName,
                    contents: prompt,
                    config: {
                        responseMimeType: 'application/json',
                    },
                });
                if (response) break;
            } catch (err: any) {
                lastError = err;
            }
        }

        if (!response) throw lastError;

        let rawText = response.text || '{}';
        rawText = rawText.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
        const parsed = JSON.parse(rawText);

        res.json({
            summary: parsed.summary || 'הנה 4 המלצות שבחרתי במיוחד לפי הטעם שלך:',
            items: Array.isArray(parsed.items) ? parsed.items : [],
        });
    } catch (err: any) {
        console.error('Watchlist AI recommend error:', err);
        res.status(500).json({ error: 'לא הצלחתי לייצר המלצות כרגע, נסה שוב בעוד רגע' });
    }
});
// 10. מצב "ערב סרט זוגי / קבוצתי" (Movie Night Matcher)
app.post('/api/movie-night', async (req: express.Request, res: express.Response) => {
    const personA = ((req.body?.personA as string) || '').trim();
    const personB = ((req.body?.personB as string) || '').trim();
    const mood = ((req.body?.mood as string) || '').trim();

    if (!personA || !personB) {
        res.status(400).json({ error: 'יש להזין העדפות עבור שני הצופים' });
        return;
    }

    try {
        const prompt = `שני אנשים רוצים לראות סרט או סדרה יחד הערב.
העדפות צופה א': ${personA}.
העדפות צופה ב': ${personB}.
${mood ? `אווירה רצויה הערב: ${mood}.` : ''}
מצא 3 סרטים או סדרות מעולים שמשלבים בין שני הטעמים האלו ויהיו מהנים לשניהם.
החזר JSON תקין בלבד בפורמט הבא:
{"bridgeSummary": "משפט קצר בעברית שמסביר איך שילבת בין שני העולמות", "matches": [{"title": "English Title", "hebrewTitle": "שם בעברית", "whyBothWillLove": "הסבר קצר של משפט אחד למה גם א' וגם ב' יאהבו את זה"}]}`;

        const modelsToTry = ['gemini-3.5-flash-lite', 'gemini-4-hydrogen'];
        let response: any = null;
        let lastError: any = null;

        for (const modelName of modelsToTry) {
            try {
                response = await ai.models.generateContent({
                    model: modelName,
                    contents: prompt,
                    config: {
                        responseMimeType: 'application/json',
                    },
                });
                if (response) break;
            } catch (err: any) {
                lastError = err;
            }
        }

        if (!response) throw lastError;

        let rawText = response.text || '{}';
        rawText = rawText.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
        const parsed = JSON.parse(rawText);

        res.json({
            bridgeSummary: parsed.bridgeSummary || 'הנה 3 בחירות שמשלבות את הטעם של שניכם:',
            matches: Array.isArray(parsed.matches) ? parsed.matches : [],
        });
    } catch (err: any) {
        console.error('Movie night error:', err);
        res.status(500).json({ error: 'לא הצלחתי למצוא התאמה כרגע, נסה שוב' });
    }
});
// 11. השוואה חכמה ראש בראש בין 2 סרטים או סדרות (Compare Mode)
app.post('/api/compare', async (req: express.Request, res: express.Response) => {
    const titleA = ((req.body?.titleA as string) || '').trim();
    const titleB = ((req.body?.titleB as string) || '').trim();

    if (!titleA || !titleB) {
        res.status(400).json({ error: 'יש להזין שני שמות של סרטים או סדרות להשוואה' });
        return;
    }

    try {
        const prompt = `השווה ראש בראש בין שני הכותרים הבאים: "${titleA}" מול "${titleB}".
ענה בעברית בלבד והחזר JSON תקין בפורמט הבא בלבד:
{
  "titleAName": "שם כותר א' בעברית ואנגלית",
  "titleBName": "שם כותר ב' בעברית ואנגלית",
  "rows": [
    {"criterion": "אווירה וקצב", "valueA": "תיאור קצר", "valueB": "תיאור קצר"},
    {"criterion": "עומק עלילה ומשחק", "valueA": "תיאור קצר", "valueB": "תיאור קצר"},
    {"criterion": "השקעת זמן / התחייבות", "valueA": "תיאור קצר", "valueB": "תיאור קצר"},
    {"criterion": "למי זה מתאים יותר?", "valueA": "תיאור קצר", "valueB": "תיאור קצר"}
  ],
  "verdict": "שורת סיכום קצרה וממליצה בעברית"
}`;

        const modelsToTry = ['gemini-3.5-flash-lite', 'gemini-4-hydrogen'];
        let response: any = null;
        for (const modelName of modelsToTry) {
            try {
                response = await ai.models.generateContent({
                    model: modelName,
                    contents: prompt,
                    config: { responseMimeType: 'application/json' },
                });
                if (response) break;
            } catch { }
        }

        let rawText = (response?.text || '{}').replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
        res.json(JSON.parse(rawText));
    } catch (err) {
        console.error('Compare API error:', err);
        res.status(500).json({ error: 'שגיאה בביצוע ההשוואה, נסה שוב' });
    }
});

// 12. המלצות לפי מצב רוח (Mood Matcher)
// 12. המלצות לפי מצב רוח (Mood Matcher)
app.post('/api/mood-match', async (req: express.Request, res: express.Response) => {
    const mood = ((req.body?.mood as string) || '').trim();
    const ageGroup = normalizeAgeGroup(req.body?.ageGroup);

    if (!mood) {
        res.status(400).json({ error: 'יש לבחור מצב רוח' });
        return;
    }

    const cacheKey = `mood_v1_${ageGroup}_${mood}`;
    const cached = getFromCache<any>(cacheKey);
    if (cached) {
        res.json(cached);
        return;
    }

    const ageInstruction =
        ageGroup === 'all'
            ? 'חובה להמליץ אך ורק על סרטים וסדרות שמתאימים לילדים ולכל המשפחה (דירוג G או PG בלבד, ללא אימה, אלימות קשה או תכנים למבוגרים).'
            : ageGroup === '13+'
                ? 'חובה להמליץ אך ורק על סרטים וסדרות שמתאימים לבני נוער מגיל 13 ומעלה (עד דירוג PG-13 / TV-14, ללא תכנים למבוגרים R / TV-MA).'
                : 'ניתן להמליץ על כל דירוגי הגיל כולל 18+.';

    try {
        const prompt = `המשתמש מחפש המלצה לצפייה לפי מצב הרוח הבא: "${mood}".
${ageInstruction}
הצע 4 סרטים או סדרות מומלצים שמתאימים בול למצב הרוח הזה.
ענה בעברית בלבד והחזר JSON תקין בפורמט הבא בלבד:
{
  "moodTitle": "כותרת קצרה ומזמינה בעברית למצב הרוח",
  "items": [
    {
      "title": "Exact English Title",
      "hebrewTitle": "שם הכותר בעברית",
      "vibe": "משפט קצר בעברית שמסביר למה זה מתאים למצב הרוח"
    }
  ]
}`;

        const modelsToTry = ['gemini-3.5-flash-lite', 'gemini-4-hydrogen'];
        let aiResponse: any = null;
        for (const modelName of modelsToTry) {
            try {
                aiResponse = await ai.models.generateContent({
                    model: modelName,
                    contents: prompt,
                    config: { responseMimeType: 'application/json' },
                });
                if (aiResponse) break;
            } catch { }
        }

        const rawText = (aiResponse?.text || '{}').replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
        const parsed = JSON.parse(rawText);

        if (parsed?.items?.length > 0) {
            saveToCache(cacheKey, parsed);
        }

        res.json(parsed);
    } catch (err) {
        console.error('Mood match error:', err);
        res.status(500).json({ error: 'שגיאה בקבלת המלצות לפי מצב רוח' });
    }
});

// 1. Endpoint: תן לי תאום / דומה ל...
app.post('/api/similar-titles', async (req: express.Request, res: express.Response) => {
    const title = ((req.body?.title as string) || '').trim();
    if (!title) {
        return res.status(400).json({ error: 'יש להזין שם של סרט או סדרה' });
    }

    const cacheKey = `similar_ai_v1_${title.toLowerCase()}`;
    const cached = getFromCache<any>(cacheKey);
    if (cached) {
        console.log(`[CACHE HIT] מוגש מהזיכרון (0 קרדיטים): ${cacheKey}`);
        return res.json(cached);
    }

    try {
        console.log(`[AI CALL] מחפש תאומים עבור: ${title}`);
        const prompt = `המשתמש אהב מאוד את הסרט או הסדרה: "${title}".
המלץ על 4 סרטים או סדרות שדומים מאוד באווירה, בז'אנר או בסגנון העלילה.
החזר JSON תקין בלבד בפורמט הבא:
{
  "baseTitle": "${title}",
  "items": [
    {
      "title": "Exact English Title",
      "hebrewTitle": "שם בעברית",
      "similarityReason": "משפט קצר בעברית שמסביר למה זה דומה ל-${title}"
    }
  ]
}`;

        const modelsToTry = ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'];
        let aiResponse: any = null;
        for (const modelName of modelsToTry) {
            try {
                aiResponse = await ai.models.generateContent({
                    model: modelName,
                    contents: prompt,
                    config: { responseMimeType: 'application/json' },
                });
                if (aiResponse?.text) break;
            } catch { }
        }

        const rawText = (aiResponse?.text || '{}').replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
        const parsed = JSON.parse(rawText);

        // העשרה ב-ID מ-Watchmode כדי שאפשר יהיה לפתוח פרטים ולהוסיף למעקב
        const enrichedItems = await Promise.all(
            (parsed.items || []).map(async (item: any) => {
                try {
                    const searchUrl = `https://watchmode.com{process.env.WATCHMODE_API_KEY || ''}&search_value=${encodeURIComponent(item.title)}&search_type=1`;
                    const wmRes = await fetch(searchUrl);
                    const wmData: any = await wmRes.json();
                    const match = (wmData.results || [])[0];
                    return { ...item, id: match?.id || 0 };
                } catch {
                    return { ...item, id: 0 };
                }
            })
        );

        const result = { baseTitle: parsed.baseTitle || title, items: enrichedItems };
        memoryCache.set(cacheKey, { data: result, expiresAt: Date.now() + CACHE_TTL_MS });
        res.json(result);
    } catch (error: any) {
        console.error('Similar Titles Error:', error);
        res.status(500).json({ error: 'שגיאה בחיפוש תכנים דומים' });
    }
});

// 2. Endpoint: התאמה לפי זמן פנוי
app.post('/api/time-fit', async (req: express.Request, res: express.Response) => {
    const duration = ((req.body?.duration as string) || '').trim();
    if (!duration) {
        return res.status(400).json({ error: 'יש לבחור מסגרת זמן' });
    }

    const cacheKey = `time_fit_v1_${duration}`;
    const cached = getFromCache<any>(cacheKey);
    if (cached) {
        console.log(`[CACHE HIT] מוגש מהזיכרון (0 קרדיטים): ${cacheKey}`);
        return res.json(cached);
    }

    try {
        console.log(`[AI CALL] מייצר המלצות לזמן פנוי: ${duration}`);
        const prompt = `למשתמש יש זמן פנוי של: "${duration}".
המלץ על 4 סרטים קצרים/מלאים או פרקי סדרות שאורכם מתאים בול למסגרת הזמן הזו, וזמינים לרוב בסטרימינג בישראל.
החזר JSON תקין בלבד בפורמט הבא:
{
  "durationTitle": "כותרת קצרה בעברית למסגרת הזמן",
  "items": [
    {
      "title": "Exact English Title",
      "hebrewTitle": "שם בעברית",
      "runtime": "אורך מדויק (למשל: 28 דקות לפרק / שעה ו-32 דקות)",
      "pitch": "משפט קצר בעברית למה זה בול לזמן הזה"
    }
  ]
}`;

        const modelsToTry = ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'];
        let aiResponse: any = null;
        for (const modelName of modelsToTry) {
            try {
                aiResponse = await ai.models.generateContent({
                    model: modelName,
                    contents: prompt,
                    config: { responseMimeType: 'application/json' },
                });
                if (aiResponse?.text) break;
            } catch { }
        }

        const rawText = (aiResponse?.text || '{}').replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
        const parsed = JSON.parse(rawText);

        memoryCache.set(cacheKey, { data: parsed, expiresAt: Date.now() + CACHE_TTL_MS });
        res.json(parsed);
    } catch (error: any) {
        console.error('Time Fit Error:', error);
        res.status(500).json({ error: 'שגיאה בשליפת המלצות לפי זמן' });
    }
});

app.post('/api/title-review', async (req: express.Request, res: express.Response) => {
    const modelsToTry = ['gemini-2.5-flash-lite', 'gemini-2.5-flash', 'gemini-3.5-flash-lite', 'gemini-4-hydrogen'];

    const title = ((req.body?.title as string) || '').trim();
    const year = req.body?.year || '';
    const genres = Array.isArray(req.body?.genres) ? req.body.genres.join(', ') : '';

    if (!title) {
        return res.status(400).json({ error: 'חסר שם כותר לסיקור' });
    }

    const cacheKey = `title_review_v1_${title.toLowerCase()}_${year}`;
    const cached = getFromCache<any>(cacheKey);
    if (cached) {
        console.log(`[CACHE HIT] סיקור מהזיכרון (0 קרדיטים): ${cacheKey}`);
        return res.json(cached);
    }

    try {
        console.log(`[AI CALL] כותב סיקור מעמיק עבור: ${title} (${year})`);

        // 👇 החלף את הפרומפט הישן בפרומפט הקצר והמהיר הזה 👇
        const prompt = `כתוב סיקור קצר וממוקד בעברית (ללא ספוילרים!) על "${title}" (${year}), ז'אנרים: ${genres}.
החזר JSON תקין בלבד:
{
  "headline": "כותרת קולעת",
  "summary": "2 משפטים על האווירה והסיפור",
  "pros": ["נקודת חוזק 1", "נקודת חוזק 2"],
  "cons": ["חיסרון 1"],
  "verdict": "למי זה מתאים במשפט אחד",
  "score": 8.5
}`;

        // 👇 והחלף את שורת המודלים בזו 👇



        let aiResponse: any = null;
        for (const modelName of modelsToTry) {
            try {
                aiResponse = await ai.models.generateContent({
                    model: modelName,
                    contents: prompt,
                    config: { responseMimeType: 'application/json' },
                });
                if (aiResponse?.text) break;
            } catch { }
        }

        const rawText = (aiResponse?.text || '{}').replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
        const reviewData = JSON.parse(rawText);

        memoryCache.set(cacheKey, { data: reviewData, expiresAt: Date.now() + CACHE_TTL_MS });
        res.json(reviewData);
    } catch (error: any) {
        console.error('Title Review Error:', error);
        res.status(500).json({ error: 'שגיאה ביצירת הסיקור' });
    }
});
// --- פיד קהילה חי וכינויים זמניים ---
interface CommunityActivity {
    id: string;
    nickname: string;
    rankIcon: string;
    titleId: number;
    titleName: string;
    action: 'watched' | 'liked' | 'review';
    rating?: number;
    comment?: string;
    hasSpoiler?: boolean;
    timestamp: number;
    ageRating?: 'all' | '13+' | '18+';
}


let communityFeed: CommunityActivity[] = [
    {
        id: 'seed-1',
        nickname: 'צופה_לילי_42',
        rankIcon: '🎬',
        titleId: 1396,
        titleName: 'Breaking Bad',
        action: 'watched',
        rating: 5,
        timestamp: Date.now() - 1000 * 60 * 14,
    },
    {
        id: 'seed-2',
        nickname: 'מלכת_הבינג_IL',
        rankIcon: '🍿',
        titleId: 66732,
        titleName: 'Stranger Things',
        action: 'liked',
        timestamp: Date.now() - 1000 * 60 * 38,
    },
    {
        id: 'seed-3',
        nickname: 'מבקר_הפופקורן',
        rankIcon: '🏆',
        titleId: 27205,
        titleName: 'Inception',
        action: 'watched',
        rating: 5,
        timestamp: Date.now() - 1000 * 60 * 75,
    },
];

app.get('/api/community/feed', (req, res) => {
    const ageGroup = String(req.query.ageGroup || 'all');

    const filteredFeed = communityFeed.filter((item) => {
        const itemRating = item.ageRating || 'all';
        if (ageGroup === 'all') return itemRating === 'all';
        if (ageGroup === '13+') return itemRating !== '18+';
        return true; // '18+' רואה הכל
    });

    res.json(filteredFeed.slice(0, 30));
});


app.post('/api/community/activity', (req, res) => {
    const { nickname, rankIcon, titleId, titleName, action, rating, ageRating, comment, hasSpoiler } = req.body;
    if (!nickname || !titleName) {
        return res.status(400).json({ error: 'חסרים פרטי פעילות' });
    }

    const validAgeRating = ['all', '13+', '18+'].includes(ageRating) ? ageRating : 'all';

    const newItem: CommunityActivity = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        nickname: String(nickname).slice(0, 24),
        rankIcon: rankIcon || '🌱',
        titleId: Number(titleId) || 0,
        titleName: String(titleName),
        action: action === 'review' ? 'review' : action === 'watched' ? 'watched' : 'liked',
        rating: rating ? Number(rating) : undefined,
        comment: comment ? String(comment).slice(0, 140) : undefined,
        hasSpoiler: Boolean(hasSpoiler),
        timestamp: Date.now(),
        ageRating: validAgeRating,
    };

    communityFeed = [
        newItem,
        ...communityFeed.filter((item) => !(item.nickname === newItem.nickname && item.titleName === newItem.titleName)),
    ].slice(0, 50);

    res.json({ success: true, feed: communityFeed.slice(0, 30) });
});

function normalizeAgeGroup(raw: any): 'all' | '13+' | '18+' {
    const val = String(raw || '').trim();
    if (val.startsWith('18')) return '18+';
    if (val.startsWith('13')) return '13+';
    return 'all';
}

function filterTitlesByAge(items: any[], ageGroup: string): any[] {
    if (!Array.isArray(items) || ageGroup === '18+') return items;

    return items.filter((item) => {
        const rating = String(item.us_rating || '').toUpperCase();
        const genres: number[] = Array.isArray(item.genre_ids) ? item.genre_ids : [];

        // חסימת תכנים למבוגרים או אימה לכל מי שמתחת ל-18
        if (['R', 'NC-17', 'TV-MA'].includes(rating)) return false;
        if (genres.includes(11)) return false;

        // מתחת לגיל 13 ('all'): מאשרים רק תוכן עם דירוג משפחתי מאושר או ז'אנר אנימציה/משפחה
        if (ageGroup === 'all') {
            const safeRatings = ['G', 'PG', 'TV-Y', 'TV-Y7', 'TV-G', 'TV-PG'];
            const hasSafeRating = safeRatings.includes(rating);
            const isFamilyGenre = genres.includes(3) || genres.includes(8); // 3=Animation, 8=Family
            return hasSafeRating || isFamilyGenre;
        }

        // לנוער ('13+'): חוסמים ז'אנרים קשים ומאשרים עד PG-13 / TV-14
        if (genres.includes(18)) return false; // 18=War
        return true;
    });
}





app.listen(PORT, '0.0.0.0', () => {
    console.log(`SERVER READY ON PORT ${PORT}`);
});

