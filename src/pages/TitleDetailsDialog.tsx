import React, { useEffect, useState } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Typography,
    Box,
    CircularProgress,
    Chip,
    Divider,
    Rating,
    TextField,
    Avatar
} from '@mui/material';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import MovieIcon from '@mui/icons-material/Movie';
import ShareIcon from '@mui/icons-material/Share';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { useWatchJournal } from '../hooks/useWatchJournal';
import TitleAiReview from '../components/TitleAiReview';
import { API_BASE_URL } from '../config';

interface StreamingSource {
    source_id: number;
    name: string;
    type: string;
    region: string;
    web_url: string;
}

interface SimilarItem {
    id: number;
    title: string;
    year: number;
    poster: string;
}

interface CastMember {
    id: number;
    name: string;
    role: string;
    type: string;
    headshot: string;
}

interface TitleDetails {
    id: number;
    title: string;
    plot_overview: string;
    year: number;
    runtime_minutes?: number;
    genre_names?: string[];
    user_rating?: number;
    poster?: string;
    trailer?: string;
    similar_titles?: number[];
    sources?: StreamingSource[];
}

interface TitleDetailsDialogProps {
    titleId: number | null;
    onClose: () => void;
    onSelectTitle?: (newId: number) => void;
}

const POSTER_CDN = 'https://cdn.watchmode.com/posters/';

const FALLBACK_DETAILS: Record<number, TitleDetails> = {
    3173903: {
        id: 3173903,
        title: 'Stranger Things',
        year: 2016,
        runtime_minutes: 55,
        user_rating: 8.7,
        genre_names: ['Sci-Fi', 'Drama', 'Horror'],
        poster: `${POSTER_CDN}03173903_poster_w342.jpg`,
        plot_overview: 'When a young boy vanishes, a small town uncovers a mystery involving secret experiments, terrifying supernatural forces and one strange little girl.',
    },
    345534: {
        id: 345534,
        title: 'Breaking Bad',
        year: 2008,
        runtime_minutes: 49,
        user_rating: 9.5,
        genre_names: ['Crime', 'Drama', 'Thriller'],
        poster: `${POSTER_CDN}0345534_poster_w342.jpg`,
        plot_overview: 'A chemistry teacher diagnosed with inoperable lung cancer turns to manufacturing and selling methamphetamine with a former student to secure his family future.',
    },
    3184999: {
        id: 3184999,
        title: 'The Bear',
        year: 2022,
        runtime_minutes: 30,
        user_rating: 8.6,
        genre_names: ['Drama', 'Comedy'],
        poster: `${POSTER_CDN}03184999_poster_w342.jpg`,
        plot_overview: 'A young chef from the fine dining world returns to Chicago to run his family sandwich shop after a heartbreaking death in his family.',
    },
    3179246: {
        id: 3179246,
        title: 'The Last of Us',
        year: 2023,
        runtime_minutes: 60,
        user_rating: 8.8,
        genre_names: ['Action', 'Adventure', 'Drama'],
        poster: `${POSTER_CDN}03179246_poster_w342.jpg`,
        plot_overview: 'After a global pandemic destroys civilization, a hardened survivor takes charge of a 14-year-old girl who may be humanity last hope.',
    },
    3169135: {
        id: 3169135,
        title: 'Severance',
        year: 2022,
        runtime_minutes: 50,
        user_rating: 8.7,
        genre_names: ['Drama', 'Mystery', 'Sci-Fi'],
        poster: `${POSTER_CDN}03169135_poster_w342.jpg`,
        plot_overview: 'Mark leads a team of office workers whose memories have been surgically divided between their work and personal lives.',
    },
    3176762: {
        id: 3176762,
        title: 'Wednesday',
        year: 2022,
        runtime_minutes: 45,
        user_rating: 8.1,
        genre_names: ['Comedy', 'Crime', 'Fantasy'],
        poster: `${POSTER_CDN}03176762_poster_w342.jpg`,
        plot_overview: 'Follows Wednesday Addams years as a student, when she attempts to master her emerging psychic ability and solve a murder mystery.',
    },
    3113654: {
        id: 3113654,
        title: 'The Boys',
        year: 2019,
        runtime_minutes: 60,
        user_rating: 8.7,
        genre_names: ['Action', 'Comedy', 'Crime'],
        poster: `${POSTER_CDN}03113654_poster_w342.jpg`,
        plot_overview: 'A group of vigilantes set out to take down corrupt superheroes who abuse their superpowers.',
    },
    3145418: {
        id: 3145418,
        title: 'Squid Game',
        year: 2021,
        runtime_minutes: 55,
        user_rating: 8.0,
        genre_names: ['Action', 'Drama', 'Mystery'],
        poster: `${POSTER_CDN}03145418_poster_w342.jpg`,
        plot_overview: 'Hundreds of cash-strapped players accept a strange invitation to compete in children games for a tempting prize with deadly high stakes.',
    },
};

const YT_BASE = ['https://', 'www.', 'youtube.com'].join('');

function getYouTubeEmbedUrl(url?: string): string | null {
    if (!url) return null;
    const regExp = /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?|shorts)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/;
    const match = url.match(regExp);
    if (!match || !match[1]) return null;
    return `${YT_BASE}/embed/${match[1]}`;
}

export default function TitleDetailsDialog({ titleId, onClose, onSelectTitle }: TitleDetailsDialogProps) {
    const [activeId, setActiveId] = useState<number | null>(titleId);
    const [details, setDetails] = useState<TitleDetails | null>(null);
    const [similarList, setSimilarList] = useState<SimilarItem[]>([]);
    const [castList, setCastList] = useState<CastMember[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    const [translatedPlot, setTranslatedPlot] = useState<string | null>(null);
    const [translating, setTranslating] = useState<boolean>(false);

    const { getEntry, updateEntry } = useWatchJournal();

    const broadcastWatchedActivity = (isWatched: boolean, currentRating: number) => {
        if (!isWatched || !details) return;
        if (localStorage.getItem('mypro_guest_public') === 'false') return;

        const nickname = localStorage.getItem('mypro_guest_nickname') || 'צופה_אורח';
        const quizBest = Number(localStorage.getItem('movieQuizBestScore') || 0);
        const savedWl = JSON.parse(localStorage.getItem('mypro_watchlist') || '[]');
        const pts = savedWl.length * 2.5 + quizBest * 10;
        const rankIcon = pts >= 1000 ? '👑' : pts >= 500 ? '🏆' : pts >= 250 ? '🎬' : pts >= 100 ? '🍿' : '🌱';

        fetch(`${API_BASE_URL}/api/community/activity`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                nickname,
                rankIcon,
                titleId: activeId,
                titleName: details.title,
                action: 'watched',
                rating: currentRating > 0 ? currentRating : undefined,
            }),
        }).catch(() => { });
    };

    useEffect(() => {
        setActiveId(titleId);
    }, [titleId]);

    useEffect(() => {
        if (!activeId) {
            setDetails(null);
            setSimilarList([]);
            setCastList([]);
            setTranslatedPlot(null);
            return;
        }

        const fetchDetails = async () => {
            setLoading(true);
            setTranslatedPlot(null);
            setSimilarList([]);
            setCastList([]);

            const cacheKey = `title_details_${activeId}`;
            try {
                const cached = localStorage.getItem(cacheKey);
                if (cached) {
                    const parsed = JSON.parse(cached);
                    if (parsed?.details?.title) {
                        setDetails(parsed.details);
                        setCastList(parsed.cast || []);
                        setSimilarList(parsed.similar || []);
                        setLoading(false);
                        return;
                    }
                }
            } catch { }

            try {
                const [res, castRes] = await Promise.all([
                    fetch(`${API_BASE_URL}/api/title/${activeId}`),
                    fetch(`${API_BASE_URL}/api/cast/${activeId}`)
                ]);

                if (!res.ok) {
                    throw new Error(`HTTP ${res.status}`);
                }

                const data: TitleDetails = await res.json();
                if (!data || !data.title) {
                    throw new Error('Invalid title data');
                }

                const castData: CastMember[] = castRes.ok ? await castRes.json() : [];
                const cleanCast = Array.isArray(castData) ? castData : [];

                setDetails(data);
                setCastList(cleanCast);

                let cleanSimilar: SimilarItem[] = [];
                if (Array.isArray(data.similar_titles) && data.similar_titles.length > 0) {
                    const topIds = data.similar_titles.slice(0, 4).join(',');
                    const simRes = await fetch(`${API_BASE_URL}/api/titles-batch?ids=${topIds}`);
                    const simData: SimilarItem[] = simRes.ok ? await simRes.json() : [];
                    cleanSimilar = Array.isArray(simData) ? simData : [];
                    setSimilarList(cleanSimilar);
                }

                localStorage.setItem(cacheKey, JSON.stringify({
                    details: data,
                    cast: cleanCast,
                    similar: cleanSimilar
                }));
            } catch (error) {
                console.warn('API failed or rate-limited, using fallback:', error);
                if (FALLBACK_DETAILS[activeId]) {
                    setDetails(FALLBACK_DETAILS[activeId]);
                } else {
                    setDetails({
                        id: activeId,
                        title: `כותר #${activeId}`,
                        year: 2024,
                        poster: `${POSTER_CDN}0${activeId}_poster_w342.jpg`,
                        plot_overview: 'לא ניתן לטעון כרגע את התקציר המלא עקב עומס בשרת הנתונים, אך ניתן לחפש את הטריילר למטה.',
                    });
                }
            } finally {
                setLoading(false);
            }
        };

        fetchDetails();
    }, [activeId]);

    const handleTranslatePlot = async () => {
        if (!details?.plot_overview) return;
        if (translatedPlot) {
            setTranslatedPlot(null);
            return;
        }
        setTranslating(true);
        try {
            const res = await fetch(`${API_BASE_URL}/api/translate?text=${encodeURIComponent(details.plot_overview)}`);
            const data = await res.json();
            setTranslatedPlot(data.translatedText);
        } catch {
            setTranslatedPlot(details.plot_overview);
        } finally {
            setTranslating(false);
        }
    };

    const uniqueSources = details?.sources
        ? Array.from(new Map(details.sources.map((s) => [s.name, s])).values())
        : [];

    const handleWhatsAppShare = () => {
        if (!details) return;
        const shareLink = `${window.location.origin}/?title=${details.id}`;
        const platformsText = uniqueSources.length > 0
            ? `זמין לצפייה בישראל ב: ${uniqueSources.map((s) => s.name).join(', ')}`
            : 'בדוק איפה צופים ב-MyPro';
        const message = `היי! תראה את "${details.title}" (${details.year})\n${platformsText}\n${shareLink}`;
        const waUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
        window.open(waUrl, '_blank', 'noopener,noreferrer');
    };

    const embedUrl = getYouTubeEmbedUrl(details?.trailer);
    const journalEntry = activeId ? getEntry(activeId) : { watched: false, rating: 0, note: '' };

    let fallbackTrailerSearchUrl = '#';
    if (details) {
        const searchUrl = new URL('/results', YT_BASE);
        searchUrl.searchParams.set('search_query', `${details.title} ${details.year} official trailer`);
        fallbackTrailerSearchUrl = searchUrl.toString();
    }

    return (
        <Dialog open={Boolean(activeId)} onClose={onClose} maxWidth="sm" fullWidth>
            {loading || !details ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', p: 5 }}>
                    <CircularProgress />
                </Box>
            ) : (
                <>
                    <DialogTitle sx={{ fontWeight: 'bold', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
                        <span>{details.title} ({details.year})</span>
                        <Button
                            size="small"
                            variant="contained"
                            onClick={handleWhatsAppShare}
                            startIcon={<ShareIcon />}
                            sx={{ backgroundColor: '#25D366', '&:hover': { backgroundColor: '#1ebe5d' }, fontWeight: 'bold', whiteSpace: 'nowrap' }}
                        >
                            WhatsApp
                        </Button>
                    </DialogTitle>
                    <DialogContent dividers>
                        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2 }}>
                            {details.poster && (
                                <Box
                                    component="img"
                                    src={details.poster}
                                    alt={details.title}
                                    sx={{ width: 160, height: 240, borderRadius: 1, objectFit: 'cover', alignSelf: 'center' }}
                                />
                            )}
                            <Box sx={{ flex: 1 }}>
                                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1.5 }}>
                                    {details.user_rating && (
                                        <Chip label={`⭐ ${details.user_rating}/10`} color="warning" size="small" />
                                    )}
                                    {details.runtime_minutes && (
                                        <Chip label={`${details.runtime_minutes} דק׳`} size="small" />
                                    )}
                                    {details.genre_names?.map((genre) => (
                                        <Chip key={genre} label={genre} variant="outlined" size="small" />
                                    ))}
                                </Box>

                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                    sx={{ lineHeight: 1.6, direction: translatedPlot ? 'rtl' : 'ltr', textAlign: translatedPlot ? 'right' : 'left' }}
                                >
                                    {translatedPlot || details.plot_overview || 'אין תקציר זמין עבור כותר זה.'}
                                </Typography>

                                {details.plot_overview && (
                                    <Button
                                        size="small"
                                        variant="text"
                                        onClick={handleTranslatePlot}
                                        disabled={translating}
                                        sx={{ mt: 0.5, px: 0, fontWeight: 'bold' }}
                                    >
                                        {translating ? 'מתרגם...' : translatedPlot ? 'הצג מקור באנגלית' : 'תרגם תקציר לעברית'}
                                    </Button>
                                )}
                            </Box>
                        </Box>

                        <Divider sx={{ my: 2 }} />
                        <Box sx={{ p: 1.5, borderRadius: 1, backgroundColor: 'action.hover' }}>
                            <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 'bold' }}>
                                יומן הצפייה האישי שלי:
                            </Typography>
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2, mb: 1.5 }}>
                                <Button
                                    size="small"
                                    variant={journalEntry.watched ? 'contained' : 'outlined'}
                                    color="success"
                                    startIcon={<VisibilityIcon />}
                                    onClick={() => {
                                        const nextWatched = !journalEntry.watched;
                                        updateEntry(details.id, { watched: nextWatched });
                                        if (nextWatched) {
                                            broadcastWatchedActivity(true, journalEntry.rating);
                                        }
                                    }}
                                >
                                    {journalEntry.watched ? 'צפיתי בזה ✓' : 'סמן כנצפה'}
                                </Button>

                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                    <Typography variant="body2">הדירוג שלי:</Typography>
                                    <Rating
                                        value={journalEntry.rating}
                                        onChange={(_, newValue) => {
                                            const val = newValue || 0;
                                            const isNowWatched = newValue ? true : journalEntry.watched;
                                            updateEntry(details.id, {
                                                rating: val,
                                                watched: isNowWatched,
                                            });
                                            if (val > 0) {
                                                broadcastWatchedActivity(true, val);
                                            }
                                        }}
                                    />
                                </Box>
                            </Box>

                            <TextField
                                fullWidth
                                size="small"
                                placeholder="הוסף הערה אישית או המלצה לעצמך..."
                                value={journalEntry.note}
                                onChange={(e) => updateEntry(details.id, { note: e.target.value })}
                            />
                        </Box>

                        <TitleAiReview
                            titleId={details.id}
                            title={details.title}
                            year={details.year}
                            genres={details.genre_names}
                        />

                        {castList.length > 0 && (
                            <>
                                <Divider sx={{ my: 2 }} />
                                <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 'bold' }}>
                                    שחקנים ויוצרים (Cast & Crew):
                                </Typography>
                                <Box sx={{ display: 'flex', gap: 1.5, overflowX: 'auto', pb: 1 }}>
                                    {castList.map((person) => (
                                        <Box
                                            key={person.id}
                                            sx={{
                                                minWidth: 85,
                                                textAlign: 'center',
                                                display: 'flex',
                                                flexDirection: 'column',
                                                alignItems: 'center',
                                            }}
                                        >
                                            <Avatar src={person.headshot} alt={person.name} sx={{ width: 56, height: 56, mb: 0.5 }} />
                                            <Typography variant="caption" sx={{ fontWeight: 'bold', lineHeight: 1.2 }}>
                                                {person.name}
                                            </Typography>
                                            <Typography variant="caption" color="text.secondary" sx={{ fontSize: '10px' }}>
                                                {person.role}
                                            </Typography>
                                        </Box>
                                    ))}
                                </Box>
                            </>
                        )}

                        <Divider sx={{ my: 2 }} />

                        {embedUrl ? (
                            <Box sx={{ mb: 2 }}>
                                <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 'bold' }}>
                                    טריילר:
                                </Typography>
                                <Box
                                    component="iframe"
                                    src={embedUrl}
                                    title="Trailer"
                                    sx={{ width: '100%', height: 260, border: 0, borderRadius: 1 }}
                                    allowFullScreen
                                />
                            </Box>
                        ) : (
                            <Box sx={{ mb: 2 }}>
                                <Button
                                    variant="outlined"
                                    color="error"
                                    size="small"
                                    href={fallbackTrailerSearchUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    startIcon={<MovieIcon />}
                                >
                                    חפש טריילר ב-YouTube
                                </Button>
                            </Box>
                        )}

                        <Divider sx={{ my: 2 }} />

                        <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 'bold' }}>
                            איפה אפשר לצפות בישראל (IL):
                        </Typography>

                        {uniqueSources.length > 0 ? (
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                                {uniqueSources.map((source) => (
                                    <Button
                                        key={source.source_id}
                                        variant="contained"
                                        size="small"
                                        href={source.web_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        endIcon={<OpenInNewIcon />}
                                    >
                                        {source.name}
                                    </Button>
                                ))}
                            </Box>
                        ) : (
                            <Typography variant="body2" color="text.secondary">
                                לא נמצאו מקורות סטרימינג רשמיים בישראל עבור כותר זה ב-Watchmode.
                            </Typography>
                        )}

                        {similarList.length > 0 && (
                            <>
                                <Divider sx={{ my: 2 }} />
                                <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 'bold' }}>
                                    אם אהבת את זה, תאהב גם:
                                </Typography>
                                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 1 }}>
                                    {similarList.map((sim) => (
                                        <Box
                                            key={sim.id}
                                            onClick={() => {
                                                setActiveId(sim.id);
                                                onSelectTitle?.(sim.id);
                                            }}
                                            sx={{
                                                cursor: 'pointer',
                                                textAlign: 'center',
                                                p: 0.5,
                                                borderRadius: 1,
                                                '&:hover': { backgroundColor: 'action.hover' },
                                            }}
                                        >
                                            {sim.poster && (
                                                <Box
                                                    component="img"
                                                    src={sim.poster}
                                                    alt={sim.title}
                                                    sx={{ width: '100%', height: 110, objectFit: 'cover', borderRadius: 1 }}
                                                />
                                            )}
                                            <Typography variant="caption" noWrap sx={{ display: 'block', fontWeight: 'bold', mt: 0.5 }}>
                                                {sim.title}
                                            </Typography>
                                        </Box>
                                    ))}
                                </Box>
                            </>
                        )}
                    </DialogContent>
                    <DialogActions>
                        <Button onClick={onClose}>סגור</Button>
                    </DialogActions>
                </>
            )}
        </Dialog>
    );
}
