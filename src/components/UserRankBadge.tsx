import React, { useEffect, useRef, useState } from 'react';
import {
    Box,
    Paper,
    Typography,
    LinearProgress,
    Chip,
    Snackbar,
    Alert
} from '@mui/material';
import { API_BASE_URL } from '../config';

interface UserRankBadgeProps {
    heartsCount: number;
}

const RANKS = [
    { min: 0, title: 'צופה מתחיל', icon: '🌱', color: '#757575' },
    { min: 100, title: 'חובב קולנוע', icon: '🍿', color: '#0288d1' },
    { min: 250, title: 'מבקר סרטים', icon: '🎬', color: '#7b1fa2' },
    { min: 500, title: 'מומחה סטרימינג', icon: '🏆', color: '#ed6c02' },
    { min: 1000, title: 'אגדת קולנוע VIP', icon: '👑', color: '#d32f2f' },
];

export default function UserRankBadge({ heartsCount }: UserRankBadgeProps) {
    const [levelUpAlert, setLevelUpAlert] = useState<string | null>(null);
    const [bonusPoints, setBonusPoints] = useState<{ watched: number; quiz: number }>({ watched: 0, quiz: 0 });

    // חישוב בונוסים מיומן הצפייה (2.5 נק') ומחידון הטריוויה היומי (10 נק')
    useEffect(() => {
        const calculateBonuses = () => {
            let watchedCount = 0;
            try {
                for (let i = 0; i < localStorage.length; i++) {
                    const key = localStorage.key(i) || '';
                    if (key.toLowerCase().includes('journal')) {
                        const parsed = JSON.parse(localStorage.getItem(key) || '{}');
                        if (parsed && typeof parsed === 'object') {
                            watchedCount = Object.values(parsed).filter((entry: any) => entry?.watched).length;
                            break;
                        }
                    }
                }
            } catch { }

            const quizBest = Number(localStorage.getItem('movieQuizBestScore') || 0);
            setBonusPoints({
                watched: watchedCount * 2.5,
                quiz: quizBest * 10,
            });
        };

        calculateBonuses();
        const interval = setInterval(calculateBonuses, 2000);
        return () => clearInterval(interval);
    }, [heartsCount]);

    const heartsPoints = heartsCount * 2.5;
    const totalPoints = Number((heartsPoints + bonusPoints.watched + bonusPoints.quiz).toFixed(1));

    // מציאת הדרגה הנוכחית והדרגה הבאה לפי סך הנקודות
    let currentRankIndex = 0;
    for (let i = RANKS.length - 1; i >= 0; i--) {
        if (totalPoints >= RANKS[i].min) {
            currentRankIndex = i;
            break;
        }
    }

    const currentRank = RANKS[currentRankIndex];
    const nextRank = RANKS[currentRankIndex + 1] || null;
    const prevRankIndexRef = useRef<number>(currentRankIndex);

    // חישוב אחוז ההתקדמות לדרגה הבאה
    let progress = 100;
    if (nextRank) {
        const range = nextRank.min - currentRank.min;
        const currentInRank = totalPoints - currentRank.min;
        progress = Math.min(100, Math.round((currentInRank / range) * 100));
    }

    // זיהוי עליית דרגה בזמן אמת
    useEffect(() => {
        if (currentRankIndex > prevRankIndexRef.current) {
            const newlyReached = RANKS[currentRankIndex];
            setLevelUpAlert(`🎉 עלית דרגה! מעכשיו הדרגה שלך היא: ${newlyReached.icon} ${newlyReached.title}`);
        }
        prevRankIndexRef.current = currentRankIndex;
    }, [currentRankIndex]);

    const remainingPoints = nextRank ? Number((nextRank.min - totalPoints).toFixed(1)) : 0;

    return (
        <>
            <Paper
                elevation={2}
                sx={{
                    px: 2,
                    py: 1.2,
                    mb: 2,
                    borderRadius: 2.5,
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 2,
                    border: '1px solid',
                    borderColor: currentRank.color,
                    direction: 'rtl',
                }}
            >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Typography variant="h4">{currentRank.icon}</Typography>
                    <Box>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
                            <Typography variant="subtitle1" sx={{ fontWeight: 'bold', color: currentRank.color }}>
                                {currentRank.title}
                            </Typography>
                            <Chip
                                label={`⭐ ${totalPoints} נק׳ סה״כ`}
                                size="small"
                                color="warning"
                                sx={{ fontWeight: 'bold' }}
                            />
                            <Typography variant="caption" color="text.secondary">
                                (❤️ {heartsPoints} + 👁️ {bonusPoints.watched} + 🎯 {bonusPoints.quiz})
                            </Typography>
                        </Box>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.3 }}>
                            {nextRank
                                ? `עוד ${remainingPoints} נקודות לדרגת "${nextRank.icon} ${nextRank.title}" (❤️ +2.5 | 👁️ נצפה +2.5 | 🎯 חידון +10)`
                                : 'הגעת לדרגה הגבוהה ביותר באתר!'}
                        </Typography>
                    </Box>
                </Box>

                <Box sx={{ minWidth: 180, flex: { xs: '1 1 100%', sm: '0 1 240px' } }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="caption" color="text.secondary">התקדמות לדרגה הבאה</Typography>
                        <Typography variant="caption" sx={{ fontWeight: 'bold' }}>{progress}%</Typography>
                    </Box>
                    <LinearProgress
                        variant="determinate"
                        value={progress}
                        sx={{
                            height: 8,
                            borderRadius: 4,
                            '& .MuiLinearProgress-bar': { backgroundColor: currentRank.color },
                        }}
                    />
                </Box>
            </Paper>

            <Snackbar
                open={Boolean(levelUpAlert)}
                autoHideDuration={4500}
                onClose={() => setLevelUpAlert(null)}
                anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
            >
                <Alert severity="success" variant="filled" sx={{ fontWeight: 'bold', fontSize: '15px' }}>
                    {levelUpAlert}
                </Alert>
            </Snackbar>
        </>
    );
}
