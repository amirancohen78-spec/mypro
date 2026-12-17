import React, { useState } from 'react';
import {
    Box,
    Button,
    Paper,
    Typography,
    Rating,
    TextField,
    Grid,
    Snackbar,
    Alert,
    Chip
} from '@mui/material';
import { API_BASE_URL } from '../config';

export interface UserReview {
    rating: number;
    note: string;
    season?: number;
    episode?: number;
}

interface WatchlistExtrasProps {
    watchlist: { id: number; name: string; year?: number; type?: string }[];
}

export default function WatchlistExtras({ watchlist }: WatchlistExtrasProps) {
    const [copiedAlert, setCopiedAlert] = useState(false);
    const [reviews, setReviews] = useState<Record<number, UserReview>>(() => {
        try {
            return JSON.parse(localStorage.getItem('userTitleReviews_v1') || '{}');
        } catch {
            return {};
        }
    });

    const handleUpdateReview = (id: number, updated: Partial<UserReview>) => {
        setReviews((prev) => {
            const current = prev[id] || { rating: 0, note: '', season: 1, episode: 1 };
            const next = { ...prev, [id]: { ...current, ...updated } };
            localStorage.setItem('userTitleReviews_v1', JSON.stringify(next));
            return next;
        });
    };

    const buildShareText = () => {
        const lines = watchlist.map((item, idx) => {
            const rev = reviews[item.id];
            const stars = rev?.rating ? ` (${'⭐'.repeat(rev.rating)})` : '';
            const isSeries = item.type !== 'movie' && item.type !== 'short_film';
            const progress = isSeries && rev?.season ? ` [עונה ${rev.season}, פרק ${rev.episode || 1}]` : '';
            return `${idx + 1}. ${item.name}${item.year ? ` (${item.year})` : ''}${stars}${progress}`;
        });
        return `🎬 *רשימת הצפייה שלי (${watchlist.length} כותרים):*\n\n${lines.join('\n')}`;
    };

    const handleCopyShare = async () => {
        await navigator.clipboard.writeText(buildShareText());
        setCopiedAlert(true);
    };

    const handleWhatsAppShare = () => {
        const url = `https://wa.me{encodeURIComponent(buildShareText())}`;
        window.open(url, '_blank');
    };

    if (watchlist.length === 0) return null;

    return (
        <Box sx={{ mt: 3, mb: 4, direction: 'rtl' }}>
            {/* סרגל שיתוף מהיר */}
            <Paper variant="outlined" sx={{ p: 2, mb: 3, borderRadius: 2, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 1.5 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                    📤 שתף את רשימת הצפייה, ההתקדמות והדירוגים שלך:
                </Typography>
                <Box sx={{ display: 'flex', gap: 1 }}>
                    <Button variant="contained" color="success" size="small" onClick={handleWhatsAppShare}>
                        שלח ב-WhatsApp
                    </Button>
                    <Button variant="outlined" color="primary" size="small" onClick={handleCopyShare}>
                        📋 העתק רשימה
                    </Button>
                </Box>
            </Paper>

            {/* דירוג, מעקב פרקים וביקורות אישיות לכל כותר ברשימה */}
            <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 1.5 }}>
                ⭐ המעקב, הדירוגים וההערות האישיות שלי
            </Typography>
            <Grid container spacing={2}>
                {watchlist.map((item) => {
                    const currentReview = reviews[item.id] || { rating: 0, note: '', season: 1, episode: 1 };
                    const isSeries = item.type !== 'movie' && item.type !== 'short_film';
                    const season = currentReview.season || 1;
                    const episode = currentReview.episode || 1;

                    return (
                        <Grid size={{ xs: 12, sm: 6, md: 4 }} key={item.id}>
                            <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, height: '100%', display: 'flex', flexDirection: 'column', gap: 1.2 }}>
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                                        {item.name}
                                    </Typography>
                                    {item.year && <Chip label={item.year} size="small" />}
                                </Box>

                                {/* מעקב עונה ופרק לסדרות */}
                                {isSeries && (
                                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', bgcolor: 'action.hover', p: 1, borderRadius: 1.5 }}>
                                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                                            📺 עונה {season} • פרק {episode}
                                        </Typography>
                                        <Box sx={{ display: 'flex', gap: 0.5 }}>
                                            <Button
                                                size="small"
                                                variant="outlined"
                                                sx={{ minWidth: 0, px: 1 }}
                                                onClick={() => handleUpdateReview(item.id, { episode: episode + 1 })}
                                            >
                                                + פרק
                                            </Button>
                                            <Button
                                                size="small"
                                                variant="outlined"
                                                color="secondary"
                                                sx={{ minWidth: 0, px: 1 }}
                                                onClick={() => handleUpdateReview(item.id, { season: season + 1, episode: 1 })}
                                            >
                                                + עונה
                                            </Button>
                                        </Box>
                                    </Box>
                                )}

                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    <Typography variant="body2" color="text.secondary">הדירוג שלי:</Typography>
                                    <Rating
                                        value={currentReview.rating}
                                        onChange={(_, newValue) => handleUpdateReview(item.id, { rating: newValue || 0 })}
                                    />
                                </Box>

                                <TextField
                                    size="small"
                                    fullWidth
                                    placeholder="כתוב הערה או ביקורת קצרה לעצמך..."
                                    value={currentReview.note}
                                    onChange={(e) => handleUpdateReview(item.id, { note: e.target.value })}
                                />
                            </Paper>
                        </Grid>
                    );
                })}
            </Grid>

            <Snackbar open={copiedAlert} autoHideDuration={3000} onClose={() => setCopiedAlert(false)}>
                <Alert severity="success" variant="filled">הרשימה הועתקה ללוח בהצלחה!</Alert>
            </Snackbar>
        </Box>
    );
}
