import React from 'react';
import {
    Box,
    Typography,
    Paper,
    Grid,
    LinearProgress,
    Chip,
    Divider,
    Rating
} from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import FavoriteIcon from '@mui/icons-material/Favorite';
import StarIcon from '@mui/icons-material/Star';
import RateReviewIcon from '@mui/icons-material/RateReview';
import { useWatchJournal } from '../hooks/useWatchJournal';
import { useWatchlist } from '../hooks/useWatchlist';
import { WatchmodeItem } from './Homepage';
import UserRankBadge from '../components/UserRankBadge';

interface WatchStatsProps {
    knownItems: WatchmodeItem[];
    onOpenTitle: (id: number) => void;
}

export default function WatchStats({ knownItems, onOpenTitle }: WatchStatsProps) {
    const { journal } = useWatchJournal();
    const { watchlist } = useWatchlist();

    const entries = Object.entries(journal).map(([id, data]) => ({
        id: Number(id),
        ...data,
    }));

    const watchedEntries = entries.filter((e) => e.watched);
    const ratedEntries = entries.filter((e) => e.rating > 0);
    const notesEntries = entries.filter((e) => e.note && e.note.trim().length > 0);

    const quizBest = Number(localStorage.getItem('movieQuizBestScore') || 0);
    const heartsPts = watchlist.length * 2.5;
    const watchedPts = watchedEntries.length * 2.5;
    const quizPts = quizBest * 10;
    const totalPts = Number((heartsPts + watchedPts + quizPts).toFixed(1));

    const ALL_RANKS = [
        { min: 0, title: 'צופה מתחיל', icon: '🌱' },
        { min: 100, title: 'חובב קולנוע', icon: '🍿' },
        { min: 250, title: 'מבקר סרטים', icon: '🎬' },
        { min: 500, title: 'מומחה סטרימינג', icon: '🏆' },
        { min: 1000, title: 'אגדת קולנוע VIP', icon: '👑' },
    ];

    const avgRating =
        ratedEntries.length > 0
            ? (ratedEntries.reduce((sum, e) => sum + e.rating, 0) / ratedEntries.length).toFixed(1)
            : '0.0';

    const starCounts = [5, 4, 3, 2, 1].map((star) => ({
        star,
        count: ratedEntries.filter((e) => e.rating === star).length,
    }));

    const resolveTitleName = (id: number) => {
        const fromWatchlist = watchlist.find((w) => w.id === id);
        if (fromWatchlist) return fromWatchlist.name;
        const fromKnown = knownItems.find((k) => k.id === id);
        if (fromKnown) return fromKnown.name;
        return `Title #${id}`;
    };

    return (
        <Box sx={{ mb: 4, px: 1 }}>
            <Typography variant="h3" gutterBottom sx={{ color: 'red' }}>
                הסטטיסטיקות ויומן הצפייה שלי
            </Typography>

            <UserRankBadge heartsCount={watchlist.length} />

            <Paper variant="outlined" sx={{ p: 2, mb: 3, borderRadius: 2.5, direction: 'rtl' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 1 }}>
                    🏅 מסלול הדרגות שלך ({totalPts} נק׳ סה״כ):
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1.5 }}>
                    {ALL_RANKS.map((rank) => {
                        const unlocked = totalPts >= rank.min;
                        return (
                            <Chip
                                key={rank.min}
                                label={`${rank.icon} ${rank.title} (${rank.min} נק׳)`}
                                color={unlocked ? 'warning' : 'default'}
                                variant={unlocked ? 'filled' : 'outlined'}
                                sx={{ fontWeight: unlocked ? 'bold' : 'normal', opacity: unlocked ? 1 : 0.65 }}
                            />
                        );
                    })}
                </Box>
                <Typography variant="caption" color="text.secondary">
                    איך צוברים נקודות? ❤️ הוספה ל-Watchlist: <strong>2.5 נק׳</strong> ({heartsPts} נק׳) • 👁️ סימון כנצפה: <strong>2.5 נק׳</strong> ({watchedPts} נק׳) • 🎯 חידון טריוויה יומי: <strong>10 נק׳ לתשובה</strong> ({quizPts} נק׳)
                </Typography>
            </Paper>

            <Grid container spacing={2} sx={{ mb: 4 }}>


                <Grid size={{ xs: 6, md: 3 }}>
                    <Paper sx={{ p: 2.5, textAlign: 'center' }}>
                        <RateReviewIcon color="primary" sx={{ fontSize: 36, mb: 1 }} />
                        <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
                            {notesEntries.length}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            הערות וביקורות שכתבתי
                        </Typography>
                    </Paper>
                </Grid>
            </Grid>
            <Grid container spacing={3}>
                <Grid size={{ xs: 12, md: 5 }}>
                    <Paper sx={{ p: 3, height: '100%' }}>
                        <Typography variant="h6" gutterBottom sx={{ fontWeight: 'bold' }}>
                            התפלגות הדירוגים שלי
                        </Typography>
                        <Divider sx={{ mb: 2 }} />
                        {ratedEntries.length === 0 ? (
                            <Typography variant="body2" color="text.secondary">
                                עדיין לא דירגת כותרים. פתח כרטיסייה ודרג בכוכבים כדי לראות את הגרף!
                            </Typography>
                        ) : (
                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                {starCounts.map(({ star, count }) => {
                                    const percent = Math.round((count / ratedEntries.length) * 100);
                                    return (
                                        <Box key={star}>
                                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                                                <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                                                    {star} ★
                                                </Typography>
                                                <Typography variant="body2" color="text.secondary">
                                                    {count} ({percent}%)
                                                </Typography>
                                            </Box>
                                            <LinearProgress
                                                variant="determinate"
                                                value={percent}
                                                color="warning"
                                                sx={{ height: 10, borderRadius: 5 }}
                                            />
                                        </Box>
                                    );
                                })}
                            </Box>
                        )}
                    </Paper>
                </Grid>

                <Grid size={{ xs: 12, md: 7 }}>
                    <Paper sx={{ p: 3, height: '100%' }}>
                        <Typography variant="h6" gutterBottom sx={{ fontWeight: 'bold' }}>
                            יומן הביקורות וההערות שלי
                        </Typography>
                        <Divider sx={{ mb: 2 }} />
                        {entries.filter((e) => e.watched || e.rating > 0 || e.note).length === 0 ? (
                            <Typography variant="body2" color="text.secondary">
                                היומן שלך ריק כרגע. סמן סרט כ"נצפה" או הוסף הערה בחלונית הפרטים!
                            </Typography>
                        ) : (
                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, maxHeight: 320, overflowY: 'auto' }}>
                                {entries
                                    .filter((e) => e.watched || e.rating > 0 || e.note)
                                    .sort((a, b) => b.rating - a.rating)
                                    .map((item) => (
                                        <Box
                                            key={item.id}
                                            onClick={() => onOpenTitle(item.id)}
                                            sx={{
                                                p: 1.5,
                                                borderRadius: 1,
                                                border: '1px solid',
                                                borderColor: 'divider',
                                                cursor: 'pointer',
                                                '&:hover': { backgroundColor: 'action.hover' },
                                            }}
                                        >
                                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                                                <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                                                    {resolveTitleName(item.id)}
                                                </Typography>
                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                    {item.rating > 0 && <Rating value={item.rating} readOnly size="small" />}
                                                    {item.watched && <Chip label="נצפה ✓" color="success" size="small" />}
                                                </Box>
                                            </Box>
                                            {item.note && (
                                                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                                                    "{item.note}"
                                                </Typography>
                                            )}
                                        </Box>
                                    ))}
                            </Box>
                        )}
                    </Paper>
                </Grid>
            </Grid>
        </Box>
    );
}
