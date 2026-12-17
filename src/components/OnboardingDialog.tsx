import React, { useState } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Typography,
    Box,
    Stepper,
    Step,
    StepLabel,
    Paper
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import FavoriteIcon from '@mui/icons-material/Favorite';
import { API_BASE_URL } from '../config';

interface OnboardingDialogProps {
    open: boolean;
    onClose: () => void;
}

const STEPS = [
    {
        label: 'חיפוש וסינון חכם',
        title: '🔍 מצאו איפה לצפות בישראל',
        description:
            'חפשו כל סרט או סדרה וסננו לפי ז׳אנר או שירותי הסטרימינג הזמינים בישראל (Netflix, Disney+, Prime Video, Apple TV+). מתלבטים? לחצו על "תבחר בשבילי!" להגרלה מהירה.',
        icon: <SearchIcon sx={{ fontSize: 48, color: '#d32f2f' }} />,
    },
    {
        label: 'כלי AI ומצבי רוח',
        title: '🎭 בחירה לפי מצב רוח, השוואה וערב זוגי',
        description:
            'לא יודעים מה בא לכם? בחרו אימוג׳י של מצב רוח, השוו שני כותרים ראש בראש, או הפעילו את מצב "ערב סרט זוגי" כדי למצוא התאמה מושלמת.',
        icon: <AutoAwesomeIcon sx={{ fontSize: 48, color: '#9c27b0' }} />,
    },
    {
        label: 'רשימת צפייה והתראות',
        title: '❤️ שמרו תכנים וקבלו התראה כשמגיע לישראל',
        description:
            'הוסיפו סרטים וסדרות ל-Watchlist שלכם. ברגע שכותר ששמרתם עולה לסטרימינג בישראל — תקבלו על כך התראה חיה בראש המסך, וגם תוכלו לבקש המלצות AI מותאמות לטעם שלכם.',
        icon: <FavoriteIcon sx={{ fontSize: 48, color: '#e91e63' }} />,
    },
    {
        label: 'הצצה לעתיד',
        title: '🚀 חדש! סרטים וסדרות בטווח הרחוק',
        description:
            'עברו לטאב "Coming Soon" כדי לגלות הפקות ענק שצפויות לצאת בשנים הקרובות (2027–2028+), ולשמור אותן מראש ברשימת המעקב שלכם.',
        icon: <AutoAwesomeIcon sx={{ fontSize: 48, color: '#0288d1' }} />,
    },
];

export default function OnboardingDialog({ open, onClose }: OnboardingDialogProps) {
    const [activeStep, setActiveStep] = useState(0);

    const handleNext = () => {
        if (activeStep < STEPS.length - 1) {
            setActiveStep((prev) => prev + 1);
        } else {
            handleFinish();
        }
    };

    const handleBack = () => {
        setActiveStep((prev) => Math.max(0, prev - 1));
    };

    const handleFinish = () => {
        localStorage.setItem('hasSeenOnboarding_v1', 'true');
        setActiveStep(0);
        onClose();
    };

    const current = STEPS[activeStep];

    return (
        <Dialog open={open} onClose={handleFinish} maxWidth="sm" fullWidth dir="rtl">
            <DialogTitle sx={{ fontWeight: 'bold', textAlign: 'center', pt: 3 }}>
                ברוכים הבאים לאפליקציית הסרטים והסדרות שלך 🎬
            </DialogTitle>

            <DialogContent>
                <Stepper activeStep={activeStep} alternativeLabel sx={{ mb: 3, mt: 1 }}>
                    {STEPS.map((step) => (
                        <Step key={step.label}>
                            <StepLabel>{step.label}</StepLabel>
                        </Step>
                    ))}
                </Stepper>

                <Paper
                    variant="outlined"
                    sx={{
                        p: 3,
                        textAlign: 'center',
                        borderRadius: 3,
                        minHeight: 200,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 1.5,
                    }}
                >
                    {current.icon}
                    <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                        {current.title}
                    </Typography>
                    <Typography variant="body1" color="text.secondary" sx={{ lineHeight: 1.7 }}>
                        {current.description}
                    </Typography>
                </Paper>
            </DialogContent>

            <DialogActions sx={{ justifyContent: 'space-between', px: 3, pb: 2.5 }}>
                <Button onClick={handleFinish} color="inherit">
                    דלג על ההדרכה
                </Button>
                <Box sx={{ display: 'flex', gap: 1 }}>
                    <Button disabled={activeStep === 0} onClick={handleBack}>
                        הקודם
                    </Button>
                    <Button variant="contained" color="error" onClick={handleNext}>
                        {activeStep === STEPS.length - 1 ? 'בואו נתחיל!' : 'הבא'}
                    </Button>
                </Box>
            </DialogActions>
        </Dialog>
    );
}

