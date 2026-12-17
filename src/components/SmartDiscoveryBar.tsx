import React, { useState } from 'react';
import {
    Box,
    Paper,
    Typography,
    TextField,
    Button,
    Chip,
    CircularProgress,
    Grid,
    Alert
} from '@mui/material';
import { API_BASE_URL } from '../config';

interface SmartDiscoveryBarProps {
    onSelectTitleName: (title: string) => void;
    onOpenTitleId: (id: number) => void;
}

const TIME_SLOTS = [
    { id: '30m', label: '⚡ עד 30 דקות (פרק קצר)' },
    { id: '90m', label: '🎬 עד שעה וחצי (סרט קליל)' },
    { id: '120m+', label: '🍿 שעתיים+ (סרט קולנוע מלא)' },
];

export default function SmartDiscoveryBar({ onSelectTitleName, onOpenTitleId }: SmartDiscoveryBarProps) {
    const [similarInput, setSimilarInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [activeResult, setActiveResult] = useState<{
        header: string;
        items: { id?: number; title: string; hebrewTitle: string; subtitle: string; extra?: string }[];
    } | null>(null);

    const handleFindSimilar = async () => {
        if (!similarInput.trim()) return;
        setLoading(true);
        setError(null);
        try {
            const res = await fetch(`${API_BASE_URL}/api/similar-titles`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title: similarInput.trim() }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'שגיאה בחיפוש');

            setActiveResult({
                header: `👯 אם אהבת את "${data.baseTitle}", כדאי לך לבדוק: `,
                items: (data.items || []).map((it: any) => ({
                    id: it.id,
                    title: it.title,
                    hebrewTitle: it.hebrewTitle,
                    subtitle: it.similarityReason,
                })),
            });
        } catch (err: any) {
            setError(err.message || 'שגיאת תקשורת');
        } finally {
            setLoading(false);
        }
    };

    const handleSelectTime = async (slotLabel: string) => {
        setLoading(true);
        setError(null);
        try {
            const res = await fetch(`${API_BASE_URL}/api/time-fit`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ duration: slotLabel }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'שגיאה בחיפוש');

            setActiveResult({
                header: `⏱️ ${data.durationTitle || slotLabel}`,
                items: (data.items || []).map((it: any) => ({
                    title: it.title,
                    hebrewTitle: it.hebrewTitle,
                    subtitle: it.pitch,
                    extra: it.runtime,
                })),
            });
        } catch (err: any) {
            setError(err.message || 'שגיאת תקשורת');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Box sx={{ width: '100%', mt: 1, direction: 'rtl' }}>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5 }}>
                {/* חיפוש תאום */}
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <TextField
                        size="small"
                        placeholder="אהבתי את... (למשל: Breaking Bad)"
                        value={similarInput}
                        onChange={(e) => setSimilarInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleFindSimilar()}
                        sx={{ minWidth: 230, bgcolor: 'background.paper', borderRadius: 1 }}
                    />
                    <Button
                        variant="contained"
                        color="error"
                        size="medium"
                        onClick={handleFindSimilar}
                        disabled={loading || !similarInput.trim()}
                    >
                        👯 תן לי תאום
                    </Button>
                </Box>

                {/* בחירה לפי זמן פנוי */}
                <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
                    <Typography variant="body2" sx={{ fontWeight: 'bold', color: 'text.secondary' }}>
                        ⏱️ כמה זמן יש לך?
                    </Typography>
                    {TIME_SLOTS.map((slot) => (
                        <Chip
                            key={slot.id}
                            label={slot.label}
                            clickable
                            variant="outlined"
                            color="primary"
                            onClick={() => handleSelectTime(slot.label)}
                            disabled={loading}
                        />
                    ))}
                </Box>

                {loading && <CircularProgress size={20} color="error" />}
            </Box>

            {error && (
                <Alert severity="error" sx={{ mt: 1 }} onClose={() => setError(null)}>
                    {error}
                </Alert>
            )}

            {activeResult && (
                <Paper elevation={3} sx={{ p: 2, mt: 1.5, borderRadius: 2, border: '1px solid #1976d2' }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                        <Typography variant="subtitle1" sx={{ fontWeight: 'bold', color: '#1976d2' }}>
                            {activeResult.header}
                        </Typography>
                        <Button size="small" onClick={() => setActiveResult(null)}>סגור</Button>
                    </Box>

                    <Grid container spacing={1.5}>
                        {activeResult.items.map((item, idx) => (
                            <Grid size={{ xs: 12, sm: 6, md: 3 }} key={idx}>
                                <Paper variant="outlined" sx={{ p: 1.5, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                                    <Box sx={{ mb: 1 }}>
                                        <Typography variant="subtitle2" sx={{ fontWeight: 'bold' }}>
                                            {item.hebrewTitle}
                                        </Typography>
                                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                                            {item.title} {item.extra ? `• ${item.extra}` : ''}
                                        </Typography>
                                        <Typography variant="body2" sx={{ fontSize: '12px', mt: 0.5 }}>
                                            {item.subtitle}
                                        </Typography>
                                    </Box>
                                    <Box sx={{ display: 'flex', gap: 1 }}>
                                        <Button
                                            size="small"
                                            variant="contained"
                                            color="error"
                                            fullWidth
                                            onClick={() => item.id ? onOpenTitleId(item.id) : onSelectTitleName(item.title)}
                                        >
                                            {item.id ? 'פרטים ומעקב' : 'חפש באתר'}
                                        </Button>
                                    </Box>
                                </Paper>
                            </Grid>
                        ))}
                    </Grid>
                </Paper>
            )}
        </Box>
    );
}
