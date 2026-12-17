import React, { useState } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    TextField,
    Box,
    Typography,
    Paper,
    CircularProgress,
    Alert,
    Chip,
    Stack
} from '@mui/material';
import FavoriteIcon from '@mui/icons-material/Favorite';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import { WatchmodeItem } from '../pages/Homepage';
import { API_BASE_URL } from '../config';

interface MovieNightDialogProps {
    open: boolean;
    onClose: () => void;
    watchlist: WatchmodeItem[];
    onSelectTitle: (englishTitle: string) => void;
}

const MOODS = ['קליל וכיפי 😂', 'מותח ומפתיע 🔥', 'מרגש ודרמטי 🎭', 'אקשן וקצב מהיר ⚡', 'בלי אימה 🚫👻'];

export default function MovieNightDialog({ open, onClose, watchlist, onSelectTitle }: MovieNightDialogProps) {
    const [personA, setPersonA] = useState('');
    const [personB, setPersonB] = useState('');
    const [selectedMood, setSelectedMood] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [result, setResult] = useState<{
        bridgeSummary: string;
        matches: { title: string; hebrewTitle: string; whyBothWillLove: string }[];
    } | null>(null);

    const handleFindMatch = async () => {
        if (!personA.trim() || !personB.trim()) return;
        setLoading(true);
        setError(null);
        try {
            const res = await fetch(`${API_BASE_URL}/api/movie-night`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ personA, personB, mood: selectedMood }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'שגיאה בחיפוש התאמה');
            setResult(data);
        } catch (err: any) {
            setError(err.message || 'שגיאה בתקשורת עם ה-AI');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth dir="rtl">
            <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 'bold', color: '#d32f2f' }}>
                🍿 מצב ערב סרט זוגי / קבוצתי
            </DialogTitle>

            <DialogContent dividers>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    כל אחד כותב 1–2 סרטים, סדרות או ז׳אנרים שהוא אוהב — וה-AI ימצא את הבחירה המושלמת שתתאים לשניכם!
                </Typography>

                <Stack spacing={2}>
                    <Box>
                        <TextField
                            label="הטעם של צופה א' (למשל: אקשן, המטריקס, שובר שורות)"
                            fullWidth
                            size="small"
                            value={personA}
                            onChange={(e) => setPersonA(e.target.value)}
                        />
                        {watchlist.length > 0 && (
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.8 }}>
                                <Typography variant="caption" color="text.secondary" sx={{ alignSelf: 'center', ml: 0.5 }}>
                                    מהרשימה שלי:
                                </Typography>
                                {watchlist.slice(0, 4).map((item) => (
                                    <Chip
                                        key={`a - ${item.id}`}
                                        label={item.name}
                                        size="small"
                                        variant="outlined"
                                        onClick={() => setPersonA((prev) => (prev ? `${prev}, ${item.name}` : item.name))}
                                    />
                                ))}
                            </Box>
                        )}
                    </Box>

                    <Box>
                        <TextField
                            label="הטעם של צופה ב' (למשל: קומדיה רומנטית, חברים, דרמה)"
                            fullWidth
                            size="small"
                            value={personB}
                            onChange={(e) => setPersonB(e.target.value)}
                        />
                        {watchlist.length > 0 && (
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.8 }}>
                                <Typography variant="caption" color="text.secondary" sx={{ alignSelf: 'center', ml: 0.5 }}>
                                    מהרשימה שלי:
                                </Typography>
                                {watchlist.slice(0, 4).map((item) => (
                                    <Chip
                                        key={`b - ${item.id}`}
                                        label={item.name}
                                        size="small"
                                        variant="outlined"
                                        onClick={() => setPersonB((prev) => (prev ? `${prev}, ${item.name}` : item.name))}
                                    />
                                ))}
                            </Box>
                        )}
                    </Box>

                    <Box>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                            אווירה להערב (אופציונלי):
                        </Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.8 }}>
                            {MOODS.map((m) => (
                                <Chip
                                    key={m}
                                    label={m}
                                    size="small"
                                    color={selectedMood === m ? 'error' : 'default'}
                                    onClick={() => setSelectedMood(selectedMood === m ? '' : m)}
                                />
                            ))}
                        </Box>
                    </Box>

                    <Button
                        variant="contained"
                        color="error"
                        size="large"
                        startIcon={loading ? <CircularProgress size={18} color="inherit" /> : <AutoAwesomeIcon />}
                        onClick={handleFindMatch}
                        disabled={loading || !personA.trim() || !personB.trim()}
                        sx={{ fontWeight: 'bold' }}
                    >
                        {loading ? 'מחפש התאמה מושלמת לשניכם...' : 'מצא לנו סרט לערב!'}
                    </Button>
                </Stack>

                {error && (
                    <Alert severity="error" sx={{ mt: 2 }}>
                        {error}
                    </Alert>
                )}

                {result && (
                    <Box sx={{ mt: 3 }}>
                        <Alert severity="success" icon={<FavoriteIcon />} sx={{ mb: 2, fontWeight: 'bold' }}>
                            {result.bridgeSummary}
                        </Alert>

                        <Stack spacing={1.5}>
                            {result.matches.map((match, i) => (
                                <Paper key={i} variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                                        <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                                            {match.hebrewTitle} ({match.title})
                                        </Typography>
                                        <Button
                                            size="small"
                                            variant="contained"
                                            color="error"
                                            onClick={() => {
                                                onSelectTitle(match.title);
                                                onClose();
                                            }}
                                        >
                                            חפש באתר
                                        </Button>
                                    </Box>
                                    <Typography variant="body2" color="text.secondary">
                                        {match.whyBothWillLove}
                                    </Typography>
                                </Paper>
                            ))}
                        </Stack>
                    </Box>
                )}

            </DialogContent>

            <DialogActions>
                <Button onClick={onClose}>סגור</Button>
            </DialogActions>
        </Dialog>

    );
}
