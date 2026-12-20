import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import TabMenu from "../menu/TabMenu";
import { styled } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Grid from '@mui/material/Grid';
import AllMovies from "./AllMovies";
import AllSeries from "./AllSeries";
import SmartDiscoveryBar from '../components/SmartDiscoveryBar';
import TitleDetailsDialog from './TitleDetailsDialog';
import WatchStats from './WatchStats';
import MovieNightDialog from '../components/MovieNightDialog';
import {
    Typography,
    CircularProgress,
    Alert,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    Button
} from "@mui/material";
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import MovieIcon from '@mui/icons-material/Movie';
import LiveTvIcon from '@mui/icons-material/LiveTv';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FilterAltOffIcon from '@mui/icons-material/FilterAltOff';
import ShuffleIcon from '@mui/icons-material/Shuffle';
import { useWatchlist } from '../hooks/useWatchlist';
import CompareDialog from '../components/CompareDialog';
import Chip from '@mui/material/Chip';
import OnboardingDialog from '../components/OnboardingDialog';
import UpcomingLongTerm from '../components/UpcomingLongTerm';
import MovieQuizDialog from '../components/MovieQuizDialog';
import WatchlistExtras from '../components/WatchlistExtras';
import { API_BASE_URL } from '../config';
import CommunityFeedPanel from '../components/CommunityFeedPanel';
import MobileBottomNav from '../components/MobileBottomNav';
import ShieldIcon from '@mui/icons-material/Shield';
import { AgeGroup } from '../components/AgeVerificationModal';
import { useNavigate } from 'react-router-dom';


export interface WatchmodeItem {
    id: number;
    name: string;
    type: string;
    year: number;
    imdb_id?: string;
    tmdb_id?: number;
    image_url?: string;
    il_sources?: string[];
    us_rating?: string; // 👈 הוסף את השורה הזו
}

const GENRES = [
    { id: '1', label: 'Action' },
    { id: '4', label: 'Comedy' },
    { id: '7', label: 'Drama' },
    { id: '15', label: 'Sci-Fi & Fantasy' },
    { id: '17', label: 'Thriller' },
    { id: '11', label: 'Horror' },
    { id: '3', label: 'Animation' },
];

const IL_SOURCES = [
    { id: '203', label: 'Netflix' },
    { id: '372', label: 'Disney+' },
    { id: '26', label: 'Prime Video' },
    { id: '371', label: 'Apple TV+' },
];

const Item = styled(Paper)(({ theme }) => ({
    backgroundColor: '#fff',
    ...theme.typography.body2,
    padding: theme.spacing(1),
    textAlign: 'center',
    color: (theme.vars ?? theme).palette.text.secondary,
    ...theme.applyStyles('dark', {
        backgroundColor: '#1A2027',
    }),
}));

interface HomepageProps {
    ageGroup: AgeGroup;
    onOpenAgeModal: () => void;
}

function Homepage({ ageGroup, onOpenAgeModal }: HomepageProps) {
    const [searchParams, setSearchParams] = useSearchParams();
    const query = searchParams.get('q') || '';
    const tabParam = searchParams.get('tab');
    const sharedTitleParam = searchParams.get('title');
    const { watchlist, activeAlertsCount, dismissStreamingAlert } = useWatchlist();
    const newlyReleasedItems = watchlist.filter((item) => item.justReleasedInIL);
    const [activeTab, setActiveTab] = useState<number>(tabParam === 'watchlist' ? 3 : 0);
    const [selectedGenre, setSelectedGenre] = useState<string>('');
    const [selectedSource, setSelectedSource] = useState<string>('');
    const [surpriseTitleId, setSurpriseTitleId] = useState<number | null>(
        sharedTitleParam ? Number(sharedTitleParam) : null
    );
    const navigate = useNavigate();
    const [openMovieNight, setOpenMovieNight] = useState<boolean>(false);
    const [openCompare, setOpenCompare] = useState<boolean>(false);
    const [openQuiz, setOpenQuiz] = useState<boolean>(false);
    const [openOnboarding, setOpenOnboarding] = useState<boolean>(() => {
        return localStorage.getItem('hasSeenOnboarding_v1') !== 'true';
    });
    const [moodLoading, setMoodLoading] = useState<boolean>(false);
    const [moodResult, setMoodResult] = useState<{
        moodTitle: string;
        items: { title: string; hebrewTitle: string; vibe: string }[];
    } | null>(null);

    const handleSelectMood = async (moodLabel: string) => {
        setMoodLoading(true);
        try {
            const res = await fetch(`${API_BASE_URL}/api/mood-match`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ mood: moodLabel, ageGroup }),
            });
            const data = await res.json();
            if (res.ok) setMoodResult(data);
        } finally {
            setMoodLoading(false);
        }
    };

    <MovieNightDialog
        open={openMovieNight}
        onClose={() => setOpenMovieNight(false)}
        watchlist={watchlist}
        onSelectTitle={(title) => {
            setSearchParams({ q: title });
            setActiveTab(0);
        }}
    />

    const [results, setResults] = useState<WatchmodeItem[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (sharedTitleParam) {
            setSurpriseTitleId(Number(sharedTitleParam));
        }
    }, [sharedTitleParam]);

    useEffect(() => {
        if (tabParam === 'watchlist') {
            setActiveTab(3);
        } else if (!query && activeTab === 3) {
            setActiveTab(0);
        }
    }, [tabParam, query]);

    useEffect(() => {
        const fetchTitles = async () => {
            setLoading(true);
            setError(null);
            setResults([]); // מנקה מיד תוצאות קודמות בזמן החלפת גיל
            try {
                const encodedAge = encodeURIComponent(ageGroup);
                let endpoint = `${API_BASE_URL}/api/popular?ageGroup=${encodedAge}`;

                if (query) {
                    endpoint = `${API_BASE_URL}/api/search?q=${encodeURIComponent(query)}&ageGroup=${encodedAge}`;
                } else if (selectedGenre || selectedSource) {
                    const params = new URLSearchParams();
                    if (selectedGenre) params.set('genre', selectedGenre);
                    if (selectedSource) params.set('source', selectedSource);
                    params.set('ageGroup', ageGroup);
                    endpoint = `${API_BASE_URL}/api/discover?${params.toString()}`;
                }

                const res = await fetch(endpoint);
                if (!res.ok) throw new Error('שגיאה בשליפת הנתונים מהשרת');
                const data = await res.json();

                const items = Array.isArray(data) ? data : (data.title_results || []);
                setResults(items);
            } catch (err: any) {
                setError(err.message || 'שגיאה בטעינת הנתונים');
            } finally {
                setLoading(false);
            }
        };

        fetchTitles();
    }, [query, selectedGenre, selectedSource, ageGroup]); // 👈 חובה ש-ageGroup יהיה כאן!




    const handleResetFilters = () => {
        setSelectedGenre('');
        setSelectedSource('');
        if (query) {
            setSearchParams({});
        }
    };
    const FALLBACK_SURPRISE_IDS = [
        3173903,
        345534,
        3184999,
        3179246,
        3169135,
        3176762,
        3113654,
        3145418,
    ];

    const handleSurpriseMe = () => {
        const TMDB_SURPRISE_IDS = new Array(
            100000027205, 1000000157336, 1000000155, 1000000324857,
            200000066732, 20000001396, 200000094997, 200000093405
        );

        if (results.length > 0) {
            const candidates =
                results.length > 1
                    ? results.filter((item) => item.id !== surpriseTitleId)
                    : results;
            const randomIndex = Math.floor(Math.random() * candidates.length);
            setSurpriseTitleId(candidates[randomIndex].id);
            return;
        }

        const fallbackCandidates = TMDB_SURPRISE_IDS.filter(
            (id) => id !== surpriseTitleId
        );
        const randomFallbackIndex = Math.floor(Math.random() * fallbackCandidates.length);
        setSurpriseTitleId(fallbackCandidates[randomFallbackIndex]);
    };




    // 👇 הדבק כאן את הבלוק שלך (ממש מתחת ל-handleSurpriseMe) 👇
    const [aiRecsLoading, setAiRecsLoading] = useState<boolean>(false);
    const [aiRecsError, setAiRecsError] = useState<string | null>(null);
    const [aiRecsData, setAiRecsData] = useState<{
        summary: string;
        items: { title: string; hebrewTitle: string; reason: string }[];
    } | null>(null);

    const handleGetAiRecommendations = async () => {
        if (watchlist.length === 0) return;
        setAiRecsLoading(true);
        setAiRecsError(null);
        try {
            const res = await fetch('${API_BASE_URL}/api/recommend-from-watchlist', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ titles: watchlist.map((item) => item.name) }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'שגיאה בקבלת המלצות AI');
            setAiRecsData(data);
        } catch (err: any) {
            setAiRecsError(err.message || 'שגיאה בתקשורת עם ה-AI');
        } finally {
            setAiRecsLoading(false);
        }
    };
    // 👆 עד כאן 👆


    const movies = results.filter((item) => item.type === 'movie' || item.type === 'short_film');
    const series = results.filter((item) => item.type !== 'movie' && item.type !== 'short_film');
    const isFiltering = Boolean(selectedGenre || selectedSource);
    const allowedGenres = GENRES.filter((g) => {
        if (ageGroup === '18+') return true;
        if (ageGroup === '13+') return g.id !== '11'; // מסתיר Horror מנוער
        return g.id !== '11' && g.id !== '17'; // מסתיר Horror ו-Thriller מתחת ל-13
    });

    const allowedMoods = [
        '😂 צריך לצחוק',
        ...(ageGroup !== 'all' ? ['🤯 מותחן פסיכולוגי'] : []),
        '😢 בא לי להתרגש',
        '💥 אקשן בלי הפסקה',
        '🧠 מדע בדיוני חכם',
    ];

    return (
        <>
            <TabMenu
                activeTab={activeTab}
                onTabChange={setActiveTab}
                watchlistCount={watchlist.length}
                onOpenGuide={() => setOpenOnboarding(true)}

            />
            <CommunityFeedPanel
                onSelectTitle={(titleName, titleId) => {
                    if (titleId && titleId > 0) {
                        setSurpriseTitleId(titleId);
                    } else {
                        setSearchParams({ q: titleName });
                        setActiveTab(0);
                    }
                }}
            />
            <Box sx={{ px: 1, pt: 1, mb: 1, display: 'flex', justifyContent: 'flex-end' }} dir="rtl">
                <Chip
                    icon={<ShieldIcon />}
                    label={
                        ageGroup === 'all'
                            ? 'מצב משפחה (עד 13) • לחץ לשינוי'
                            : ageGroup === '13+'
                                ? 'מצב נוער (13+) • לחץ לשינוי'
                                : 'גישה מלאה (18+) • לחץ לשינוי'
                    }
                    color={ageGroup === 'all' ? 'success' : ageGroup === '13+' ? 'warning' : 'default'}
                    variant="outlined"
                    size="small"
                    onClick={onOpenAgeModal}
                    sx={{ cursor: 'pointer', fontWeight: 'bold' }}
                />
            </Box>




            {activeAlertsCount > 0 && (
                <Box sx={{ mb: 2, px: 1, display: 'flex', flexDirection: 'column', gap: 1 }}>
                    {newlyReleasedItems.map((item) => (
                        <Alert
                            key={item.id}
                            severity="success"
                            variant="filled"
                            onClose={() => dismissStreamingAlert(item.id)}
                            action={
                                <Button
                                    color="inherit"
                                    size="small"
                                    onClick={() => {
                                        setSurpriseTitleId(item.id);
                                        dismissStreamingAlert(item.id);
                                    }}
                                >
                                    לצפייה בפרטים
                                </Button>
                            }
                        >
                            🎉 חדשות טובות! <strong>{item.name}</strong> זמין עכשיו בסטרימינג בישראל ({item.il_sources?.join(', ')})!
                        </Alert>
                    ))}
                </Box>
            )}

            {activeTab !== 3 && activeTab !== 4 && (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center', mb: 3, px: 1 }}>
                    <FormControl size="small" sx={{ minWidth: 180 }}>
                        <InputLabel id="genre-select-label">Genre</InputLabel>
                        <Select
                            labelId="genre-select-label"
                            value={selectedGenre}
                            label="Genre"
                            onChange={(e) => {
                                if (query) setSearchParams({});
                                setSelectedGenre(e.target.value);
                            }}
                        >
                            <MenuItem value="">All Genres</MenuItem>
                            {GENRES.map((g) => (
                                <MenuItem key={g.id} value={g.id}>{g.label}</MenuItem>
                            ))}
                        </Select>
                    </FormControl>

                    <FormControl size="small" sx={{ minWidth: 180 }}>
                        <InputLabel id="source-select-label">Streaming in IL</InputLabel>
                        <Select
                            labelId="source-select-label"
                            value={selectedSource}
                            label="Streaming in IL"
                            onChange={(e) => {
                                if (query) setSearchParams({});
                                setSelectedSource(e.target.value);
                            }}
                        >
                            <MenuItem value="">All Platforms</MenuItem>
                            {IL_SOURCES.map((s) => (
                                <MenuItem key={s.id} value={s.id}>{s.label}</MenuItem>
                            ))}
                        </Select>
                    </FormControl>

                    <Button
                        variant="contained"
                        color="secondary"
                        size="medium"
                        startIcon={<ShuffleIcon />}
                        onClick={handleSurpriseMe}

                    >
                        תבחר בשבילי!
                    </Button>

                    {/* 👇 הדבק כאן את הכפתור החדש 👇 */}
                    <Button
                        variant="contained"
                        color="warning"
                        onClick={() => navigate('/swipe')}
                    >
                        ערב סרט זוגי 🍿
                    </Button>

                    {/* 👆 עד כאן 👆 */}

                    {(isFiltering || query) && (
                        <Button
                            variant="outlined"
                            color="error"
                            size="medium"
                            startIcon={<FilterAltOffIcon />}
                            onClick={handleResetFilters}
                        >
                            Clear Filters
                        </Button>
                    )}
                    <Button
                        variant="contained"
                        color="info"
                        size="medium"
                        onClick={() => setOpenCompare(true)}
                    >
                        ⚖️ השוואה ראש בראש
                    </Button>
                    <Button
                        variant="contained"
                        color="warning"
                        size="medium"
                        onClick={() => setOpenQuiz(true)}
                        sx={{ fontWeight: 'bold' }}
                    >
                        🎯 חידון טריוויה יומי
                    </Button>


                    {/* שורת בחירת מצב רוח */}
                    <Box sx={{ width: '100%', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1, mt: 0.5 }}>
                        <Typography variant="body2" sx={{ fontWeight: 'bold', color: 'text.secondary' }}>
                            🎭 לפי מצב רוח:
                        </Typography>
                        {['😂 צריך לצחוק', '🤯 מותחן פסיכולוגי', '😢 בא לי להתרגש', '💥 אקשן בלי הפסקה', '🧠 מדע בדיוני חכם'].map((m) => (
                            <Chip
                                key={m}
                                label={m}
                                clickable
                                variant="outlined"
                                onClick={() => handleSelectMood(m)}
                                disabled={moodLoading}
                            />
                        ))}
                        {moodLoading && <CircularProgress size={18} />}
                    </Box>
                    <SmartDiscoveryBar
                        onSelectTitleName={(title) => {
                            setSearchParams({ q: title });
                            setActiveTab(0);
                        }}
                        onOpenTitleId={(id) => setSurpriseTitleId(id)}
                    />


                    {moodResult && (
                        <Paper elevation={3} sx={{ width: '100%', p: 2, mt: 1, borderRadius: 2, direction: 'rtl', border: '1px solid #d32f2f' }}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                                <Typography variant="subtitle1" sx={{ fontWeight: 'bold', color: '#d32f2f' }}>
                                    🎭 {moodResult.moodTitle}
                                </Typography>
                                <Button size="small" onClick={() => setMoodResult(null)}>סגור</Button>
                            </Box>
                            <Grid container spacing={1.5}>
                                {moodResult.items.map((item, idx) => (
                                    <Grid size={{ xs: 12, sm: 6, md: 3 }} key={idx}>
                                        <Paper variant="outlined" sx={{ p: 1.5, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                                            <Box sx={{ mb: 1 }}>
                                                <Typography variant="subtitle2" sx={{ fontWeight: 'bold' }}>{item.hebrewTitle}</Typography>
                                                <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>{item.title}</Typography>
                                                <Typography variant="body2" sx={{ fontSize: '12px', mt: 0.5 }}>{item.vibe}</Typography>
                                            </Box>
                                            <Button size="small" variant="contained" color="error" onClick={() => { setSearchParams({ q: item.title }); setActiveTab(0); }}>
                                                חפש באתר
                                            </Button>
                                        </Paper>
                                    </Grid>
                                ))}
                            </Grid>
                        </Paper>
                    )}

                </Box>
            )}

            {loading && activeTab !== 3 && activeTab !== 4 && (
                <Box sx={{ display: 'flex', justifyContent: 'center', my: 4 }}>
                    <CircularProgress />
                </Box>
            )}

            {error && activeTab !== 3 && activeTab !== 4 && (
                <Alert severity="error" sx={{ my: 2 }}>
                    {error}
                </Alert>
            )}

            {activeTab === 3 && (
                <Box sx={{ mb: 4 }}>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 2, mb: 2 }}>
                        <Typography variant="h3" sx={{ color: 'red', m: 0 }}>
                            My Watchlist ({watchlist.length}) <FavoriteIcon />
                            <WatchlistExtras watchlist={watchlist} />
                        </Typography>

                        {watchlist.length > 0 && (
                            <Button
                                variant="contained"
                                color="secondary"
                                startIcon={aiRecsLoading ? <CircularProgress size={18} color="inherit" /> : <AutoAwesomeIcon />}
                                onClick={handleGetAiRecommendations}
                                disabled={aiRecsLoading}
                                sx={{ fontWeight: 'bold', borderRadius: 2 }}
                            >
                                {aiRecsLoading ? 'מנתח את הטעם שלך...' : 'התאם לי המלצות AI לפי הרשימה שלי'}
                            </Button>
                        )}
                    </Box>

                    {aiRecsError && (
                        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setAiRecsError(null)}>
                            {aiRecsError}
                        </Alert>
                    )}

                    {aiRecsData && (
                        <Paper
                            elevation={3}
                            sx={{
                                p: 2.5,
                                mb: 3,
                                borderRadius: 2,
                                border: '1px solid',
                                borderColor: 'secondary.main',
                                direction: 'rtl',
                            }}
                        >
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                                <Typography variant="h6" sx={{ fontWeight: 'bold', color: 'secondary.main' }}>
                                    ✨ {aiRecsData.summary}
                                </Typography>
                                <Button size="small" onClick={() => setAiRecsData(null)}>
                                    סגור
                                </Button>
                            </Box>

                            <Grid container spacing={2}>
                                {aiRecsData.items.map((rec, idx) => (
                                    <Grid size={{ xs: 12, sm: 6, md: 3 }} key={idx}>
                                        <Paper
                                            variant="outlined"
                                            sx={{
                                                p: 1.5,
                                                height: '100%',
                                                display: 'flex',
                                                flexDirection: 'column',
                                                justifyContent: 'space-between',
                                                gap: 1,
                                            }}
                                        >
                                            <Box>
                                                <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                                                    {rec.hebrewTitle}
                                                </Typography>
                                                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>


                                                    {rec.title}
                                                </Typography>
                                                <Typography variant="body2" sx={{ fontSize: '13px' }}>
                                                    {rec.reason}
                                                </Typography>
                                            </Box>
                                            <Button
                                                size="small"
                                                variant="contained"
                                                color="error"
                                                fullWidth
                                                onClick={() => {
                                                    setSearchParams({ q: rec.title });
                                                    setActiveTab(0);
                                                }}
                                            >
                                                חפש וצפה באתר
                                            </Button>
                                        </Paper>
                                    </Grid>
                                ))}
                            </Grid>
                        </Paper>
                    )}

                    {watchlist.length === 0 ? (
                        <Typography variant="h6" color="text.secondary" sx={{ my: 4, textAlign: 'center' }}>
                            Your watchlist is empty. Click the heart icon on any card to save it!
                        </Typography>
                    ) : (
                        <Grid container spacing={2} columns={{ xs: 2, sm: 4, md: 8 }}>
                            {watchlist.map((item) => (
                                <Grid size={1} key={`fav-${item.id}`}>
                                    <Item>
                                        {item.type === 'movie' || item.type === 'short_film' ? (
                                            <AllMovies movie={item} />
                                        ) : (
                                            <AllSeries series={item} />
                                        )}
                                    </Item>
                                </Grid>
                            ))}
                        </Grid>
                    )}
                </Box>
            )}


            {activeTab === 4 && (
                <WatchStats
                    knownItems={results}
                    onOpenTitle={(id) => setSurpriseTitleId(id)}
                />
            )}
            {activeTab === 5 && (
                <UpcomingLongTerm
                    onSelectTitle={(id) => setSurpriseTitleId(id)}
                />
            )}

            {(activeTab === 0 || activeTab === 1) && (
                <Box sx={{ mb: 4 }}>
                    <Typography variant="h3" gutterBottom sx={{ color: 'red' }}>
                        {query || isFiltering ? `Movies (${movies.length})` : 'Popular Movies'} <MovieIcon />
                    </Typography>
                    <Grid container spacing={2} columns={{ xs: 2, sm: 4, md: 8 }}>
                        {movies.map((movie) => (
                            <Grid size={1} key={movie.id}>
                                <Item>
                                    <AllMovies movie={movie} />
                                </Item>
                            </Grid>
                        ))}
                    </Grid>
                </Box>
            )}

            {(activeTab === 0 || activeTab === 2) && (
                <Box sx={{ mb: 4 }}>
                    <Typography variant="h3" gutterBottom sx={{ color: 'red', marginTop: "10px" }}>
                        {query || isFiltering ? `Series (${series.length})` : 'Popular Series'} <LiveTvIcon />
                    </Typography>
                    <Grid container spacing={2} columns={{ xs: 2, sm: 4, md: 8 }}>
                        {series.map((show) => (
                            <Grid size={1} key={show.id}>
                                <Item>
                                    <AllSeries series={show} />
                                </Item>
                            </Grid>
                        ))}
                    </Grid>
                </Box>
            )}
            <MovieNightDialog
                open={openMovieNight}
                onClose={() => setOpenMovieNight(false)}
                watchlist={watchlist}
                onSelectTitle={(title) => {
                    setSearchParams({ q: title });
                    setActiveTab(0);
                }}
            />
            <CompareDialog
                open={openCompare}
                onClose={() => setOpenCompare(false)}
                watchlist={watchlist}
                onSelectTitle={(title) => {
                    setSearchParams({ q: title });
                    setActiveTab(0);
                }}
            />



            <TitleDetailsDialog
                titleId={surpriseTitleId}
                onClose={() => {
                    setSurpriseTitleId(null);
                    if (sharedTitleParam) {
                        searchParams.delete('title');
                        setSearchParams(searchParams);
                    }
                }}
            />

            <OnboardingDialog
                open={openOnboarding}
                onClose={() => setOpenOnboarding(false)}
            />

            {/* 👇 הדבק את זה ממש כאן 👇 */}
            <MovieQuizDialog
                open={openQuiz}
                onClose={() => setOpenQuiz(false)}
            />
            <MobileBottomNav
                activeTab={activeTab}
                onTabChange={setActiveTab}
                watchlistCount={watchlist.length}
            />

        </>
    );
}

export default Homepage;




