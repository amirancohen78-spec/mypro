import React, { useEffect, useState } from 'react';
import {
    Box,
    Button,
    CircularProgress,
    Alert,
    Paper,
    Typography,
    Chip,
    Divider
} from '@mui/material';
import { API_BASE_URL } from '../config';


interface TitleAiReviewProps {
    titleId: number;
    title: string;
    year: number;
    genres?: string[];
}

export default function TitleAiReview({ titleId, title, year, genres = [] }: TitleAiReviewProps) {
    const [reviewData, setReviewData] = useState<{
        headline: string;
        summary: string;
        pros: string[];
        cons: string[];
        verdict: string;
        score: number;
    } | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        setReviewData(null);
        setError(null);
    }, [titleId]);

    const handleFetchReview = async () => {
        if (reviewData) {
            setReviewData(null);
            return;
        }
        setLoading(true);
        setError(null);
        try {
            const res = await fetch(`${API_BASE_URL}/api/title-review`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title, year, genres }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'שגיאה בטעינת הסיקור');
            setReviewData(data);
        } catch (err: any) {
            setError(err.message || 'שגיאת תקשורת');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Box sx={{ mt: 2, direction: 'rtl' }}>
            <Button
                variant={reviewData ? 'outlined' : 'contained'}
                color="secondary"
                size="small"
                onClick={handleFetchReview}
                disabled={loading}
                sx={{ fontWeight: 'bold', borderRadius: 2 }}
            >
                {loading ? 'כותב סיקור מעמיק...' : reviewData ? 'הסתר סיקור' : '📰 קרא סיקור AI מעמיק (ללא ספוילרים)'}
            </Button>

            {loading && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1.5 }}>
                    <CircularProgress size={18} color="secondary" />
                    <Typography variant="caption" color="text.secondary">
                        מנתח את הכותר ומכין עבורך כתבת ביקורת...
                    </Typography>
                </Box>
            )}

            {error && <Alert severity="error" sx={{ mt: 1.5 }}>{error}</Alert>}

            {reviewData && (
                <Paper
                    elevation={2}
                    sx={{
                        p: 2,
                        mt: 1.5,
                        borderRadius: 2,
                        border: '1px solid',
                        borderColor: 'secondary.main',
                    }}
                >
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1, gap: 1 }}>
                        <Typography variant="subtitle1" sx={{ fontWeight: 'bold', color: 'secondary.main' }}>
                            📰 {reviewData.headline}
                        </Typography>
                        <Chip label={`ציון המבקר: ${reviewData.score} / 10`} color="secondary" size="small" sx={{ fontWeight: 'bold' }} />
                    </Box>

                    <Typography variant="body2" sx={{ mb: 1.5, lineHeight: 1.6 }}>
                        {reviewData.summary}
                    </Typography>

                    <Divider sx={{ my: 1 }} />

                    <Typography variant="caption" sx={{ fontWeight: 'bold', color: 'success.main', display: 'block', mb: 0.5 }}>
                        ✅ מה עובד מעולה:
                    </Typography>
                    <Box component="ul" sx={{ m: 0, pr: 2.5, mb: 1 }}>
                        {reviewData.pros?.map((p, i) => (
                            <Typography component="li" variant="body2" key={i} sx={{ fontSize: '13px' }}>{p}</Typography>
                        ))}
                    </Box>

                    <Typography variant="caption" sx={{ fontWeight: 'bold', color: 'warning.main', display: 'block', mb: 0.5 }}>
                        ⚠️ נקודות שכדאי לקחת בחשבון:
                    </Typography>
                    <Box component="ul" sx={{ m: 0, pr: 2.5, mb: 1.5 }}>
                        {reviewData.cons?.map((c, i) => (
                            <Typography component="li" variant="body2" key={i} sx={{ fontSize: '13px' }}>{c}</Typography>
                        ))}
                    </Box>

                    <Alert severity="info" sx={{ py: 0.5 }}>
                        <strong>השורה התחתונה:</strong> {reviewData.verdict}
                    </Alert>
                </Paper>
            )}
        </Box>
    );
}
