import React, { useEffect, useState } from 'react';
import {
    Box,
    Typography,
    Grid,
    Paper,
    Chip,
    Button,
    CircularProgress,
    Alert,
    ToggleButton,
    ToggleButtonGroup,
    CardMedia
} from '@mui/material';
import { API_BASE_URL } from '../config';

interface UpcomingItem {
    id: number;
    name: string;
    hebrewTitle?: string;
    type: string;
    year: number;
    hypeReason?: string;
    image_url?: string;
}

interface UpcomingLongTermProps {
    onSelectTitle: (id: number) => void;
}

export default function UpcomingLongTerm({ onSelectTitle }: UpcomingLongTermProps) {
    const [yearFilter, setYearFilter] = useState<string>('all');
    const [typeFilter, setTypeFilter] = useState<string>('all');
    const [items, setItems] = useState<UpcomingItem[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchUpcoming = async () => {
            setLoading(true);
            setError(null);
            try {
                const params = new URLSearchParams({ year: yearFilter, type: typeFilter });
                const res = await fetch(`${API_BASE_URL}/api/upcoming?${params.toString()}`);
                if (!res.ok) throw new Error('לא ניתן לטעון כרגע תכנים עתידיים');
                const data = await res.json();
                setItems(data);
            } catch (err: any) {
                setError(err.message || 'שגיאה בטעינה');
            } finally {
                setLoading(false);
            }
        };

        fetchUpcoming();
    }, [yearFilter, typeFilter]);

    return (
        <Box sx={{ px: 1, pb: 4, direction: 'rtl' }}>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 2, mb: 3 }}>
                <Box>
                    <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#d32f2f' }}>
                        🚀 בקרוב — הטווח הרחוק (AI Curated)
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        הפקות הענק שצפויות לצאת בשנים הקרובות — עם פוסטרים וסקירת AI בעברית
                    </Typography>
                </Box>

                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
                    <ToggleButtonGroup
                        size="small"
                        value={yearFilter}
                        exclusive
                        onChange={(_, val) => val && setYearFilter(val)}
                        color="error"
                    >
                        <ToggleButton value="all">כל העתידיים</ToggleButton>
                        <ToggleButton value="2027">2027</ToggleButton>
                        <ToggleButton value="2028+">2028 והלאה</ToggleButton>
                    </ToggleButtonGroup>

                    <ToggleButtonGroup
                        size="small"
                        value={typeFilter}
                        exclusive
                        onChange={(_, val) => val && setTypeFilter(val)}
                        color="primary"
                    >
                        <ToggleButton value="all">הכל</ToggleButton>
                        <ToggleButton value="movie">סרטים</ToggleButton>
                        <ToggleButton value="tv">סדרות</ToggleButton>
                    </ToggleButtonGroup>
                </Box>
            </Box>

            {loading && (
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', my: 5, gap: 1 }}>
                    <CircularProgress color="error" />
                    <Typography variant="body2" color="text.secondary">
                        ה-AI אוסף עבורך את ההפקות הכי חמות של השנים הקרובות...
                    </Typography>
                </Box>
            )}

            {error && <Alert severity="error" sx={{ my: 2 }}>{error}</Alert>}

            {!loading && !error && items.length === 0 && (
                <Alert severity="info">לא נמצאו כותרים עתידיים בטווח שנבחר.</Alert>
            )}

            <Grid container spacing={2.5}>
                {items.map((item, idx) => (
                    <Grid size={{ xs: 12, sm: 6, md: 3 }} key={`${item.name}-${idx}`}>
                        <Paper
                            elevation={3}
                            sx={{
                                height: '100%',
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'space-between',
                                borderRadius: 3,
                                overflow: 'hidden',
                                transition: 'transform 0.2s',
                                '&:hover': { transform: 'translateY(-4px)' },
                            }}
                        >
                            <Box>
                                <CardMedia
                                    component="img"
                                    height="240"
                                    image={item.image_url}
                                    alt={item.name}
                                    sx={{ objectFit: 'cover' }}
                                />

                                <Box sx={{ p: 2 }}>
                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                                        <Chip
                                            label={`📅 ${item.year ? `צפוי ב-${item.year}` : 'בתכנון'}`}
                                            color="warning"
                                            size="small"
                                            sx={{ fontWeight: 'bold' }}
                                        />
                                        <Chip
                                            label={item.type === 'movie' ? 'סרט' : 'סדרה'}
                                            size="small"
                                            variant="outlined"
                                        />
                                    </Box>

                                    <Typography variant="h6" sx={{ fontWeight: 'bold', lineHeight: 1.3 }}>
                                        {item.hebrewTitle || item.name}
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                                        {item.name}
                                    </Typography>

                                    {item.hypeReason && (
                                        <Typography variant="body2" color="text.secondary" sx={{ fontSize: '13px', lineHeight: 1.5 }}>
                                            ✨ {item.hypeReason}
                                        </Typography>
                                    )}
                                </Box>
                            </Box>

                            <Box sx={{ p: 2, pt: 0 }}>
                                <Button
                                    fullWidth
                                    variant="contained"
                                    color="error"
                                    size="small"
                                    disabled={!item.id}
                                    onClick={() => item.id && onSelectTitle(item.id)}
                                >
                                    {item.id ? 'ℹ️ פרטים והוספה למעקב' : 'פרטים יעודכנו בקרוב'}
                                </Button>
                            </Box>
                        </Paper>
                    </Grid>
                ))}
            </Grid>
        </Box>
    );
}
