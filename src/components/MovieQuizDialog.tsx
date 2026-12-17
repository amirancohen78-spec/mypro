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
    Alert,
    Paper,
    LinearProgress,
    Chip
} from '@mui/material';
import { API_BASE_URL } from '../config';

interface QuizQuestion {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
}

interface MovieQuizDialogProps {
    open: boolean;
    onClose: () => void;
}

const FALLBACK_QUESTIONS: QuizQuestion[] = [
    {
        question: 'באיזו סדרה מפורסמת מופיעה העיירה הבדיונית הוקינס והעולם ההפוך (Upside Down)?',
        options: ['דברים מוזרים (Stranger Things)', 'אפל (Dark)', 'האחרונים מבינינו (The Last of Us)', 'מר רובוט'],
        correctIndex: 0,
        explanation: 'העיירה הוקינס באינדיאנה היא המוקד של הסדרה "דברים מוזרים" מבית נטפליקס.'
    },
    {
        question: 'מהו שמו של הכינוי של וולטר וייט בעולם הפשע בסדרה "שובר שורות"?',
        options: ['הייזנברג', 'גאס פרינג', 'סול גודמן', 'סקיילר'],
        correctIndex: 0,
        explanation: 'וולטר וייט בחר בשם "הייזנברג" כמחווה לפיזיקאי הגרמני ורנר הייזנברג.'
    },
    {
        question: 'איזה סרט זכה באוסקר לסרט הטוב ביותר והיה הסרט הראשון בשפה זרה שעשה זאת?',
        options: ['פרזיטים (Parasite)', 'רומא', 'החיים יפים', 'נמר, דרקון'],
        correctIndex: 0,
        explanation: 'הסרט הדרום-קוריאני "פרזיטים" של בונג ג׳ון-הו עשה היסטוריה בטקס האוסקר של 2020.'
    },
    {
        question: 'בסדרה "הלוטוס הלבן" (The White Lotus), היכן מתרחשת העונה השנייה?',
        options: ['סיציליה, איטליה', 'מאווי, הוואי', 'תאילנד', 'יוון'],
        correctIndex: 0,
        explanation: 'העונה הראשונה צולמה בהוואי, והעונה השנייה עברה לאתר הנופש בסיציליה שבאיטליה.'
    },
    {
        question: 'מי ביים את הסרטים "התחלה" (Inception), "בין כוכבים" ו"אופנהיימר"?',
        options: ['כריסטופר נולאן', 'דני וילנב', 'קוונטין טרנטינו', 'מרטין סקורסזה'],
        correctIndex: 0,
        explanation: 'כריסטופר נולאן ידוע בסרטי מדע בדיוני ודרמה מורכבים וזכה באוסקר על "אופנהיימר".'
    },
    {
        question: 'מהו המספר שעל החליפה של גיבור הסדרה "משחק הדיונון" (Squid Game)?',
        options: ['456', '001', '218', '067'],
        correctIndex: 0,
        explanation: 'סונג גי-הון הוא המשתתף האחרון שנכנס למשחק ולכן קיבל את המספר 456.'
    },
    {
        question: 'איזו סדרה עוקבת אחרי שף צעיר שחוזר לשיקגו לנהל את מסעדת הכריכים המשפחתית?',
        options: ['הדוב (The Bear)', 'מאסטר שף', 'חברים', 'אטלנטה'],
        correctIndex: 0,
        explanation: '"הדוב" בכיכובו של ג׳רמי אלן וייט הפכה לאחת הסדרות המעוטרות ביותר בשנים האחרונות.'
    }
];

function getRandomFallbackQuestions(count = 5): QuizQuestion[] {
    const shuffled = [...FALLBACK_QUESTIONS].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, count);
}

export default function MovieQuizDialog({ open, onClose }: MovieQuizDialogProps) {
    const [questions, setQuestions] = useState<QuizQuestion[]>([]);
    const [loading, setLoading] = useState(false);
    const [currentIdx, setCurrentIdx] = useState(0);
    const [selectedOption, setSelectedOption] = useState<number | null>(null);
    const [score, setScore] = useState(0);
    const [finished, setFinished] = useState(false);
    const [bestScore, setBestScore] = useState<number>(() => {
        return Number(localStorage.getItem('movieQuizBestScore') || 0);
    });

    useEffect(() => {
        if (!open) return;
        const fetchQuiz = async () => {
            setLoading(true);
            setCurrentIdx(0);
            setSelectedOption(null);
            setScore(0);
            setFinished(false);
            try {
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), 3000);

                const res = await fetch(`${API_BASE_URL}/api/daily-quiz`, {
                    signal: controller.signal
                });
                clearTimeout(timeoutId);

                if (!res.ok) throw new Error('Server unavailable');
                const data = await res.json();
                if (Array.isArray(data) && data.length > 0) {
                    setQuestions(data);
                } else {
                    setQuestions(getRandomFallbackQuestions(5));
                }
            } catch {
                setQuestions(getRandomFallbackQuestions(5));
            } finally {
                setLoading(false);
            }
        };
        fetchQuiz();
    }, [open]);

    const handleAnswer = (idx: number) => {
        if (selectedOption !== null) return;
        setSelectedOption(idx);
        if (idx === questions[currentIdx].correctIndex) {
            setScore((prev) => prev + 1);
        }
    };

    const handleNext = () => {
        if (currentIdx + 1 < questions.length) {
            setCurrentIdx((prev) => prev + 1);
            setSelectedOption(null);
        } else {
            setFinished(true);
            if (score > bestScore) {
                setBestScore(score);
                localStorage.setItem('movieQuizBestScore', String(score));
            }
        }
    };

    const currentQ = questions[currentIdx];

    return (
        <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth dir="rtl">
            <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 'bold' }}>
                <span>🎯 חידון הטריוויה היומי</span>
                <Chip label={`🏆 שיא אישי: ${bestScore} / 5`} color="warning" size="small" />
            </DialogTitle>

            <DialogContent>
                {loading && (
                    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 4, gap: 1 }}>
                        <CircularProgress color="error" />
                        <Typography variant="body2" color="text.secondary">מכין עבורך את שאלות היום...</Typography>
                    </Box>
                )}

                {!loading && !finished && currentQ && (
                    <Box>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                            <Typography variant="caption" color="text.secondary">
                                שאלה {currentIdx + 1} מתוך {questions.length}
                            </Typography>
                            <Typography variant="caption" sx={{ fontWeight: 'bold', color: 'green' }}>
                                ניקוד: {score}
                            </Typography>
                        </Box>
                        <LinearProgress
                            variant="determinate"
                            value={((currentIdx + 1) / questions.length) * 100}
                            color="error"
                            sx={{ mb: 2, height: 6, borderRadius: 3 }}
                        />

                        <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2 }}>
                            {currentQ.question}
                        </Typography>

                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.2 }}>
                            {currentQ.options.map((opt, idx) => {
                                let color: 'inherit' | 'success' | 'error' = 'inherit';
                                let variant: 'outlined' | 'contained' = 'outlined';

                                if (selectedOption !== null) {
                                    if (idx === currentQ.correctIndex) {
                                        color = 'success';
                                        variant = 'contained';
                                    } else if (idx === selectedOption) {
                                        color = 'error';
                                        variant = 'contained';
                                    }
                                }

                                return (
                                    <Button
                                        key={idx}
                                        variant={variant}
                                        color={color}
                                        fullWidth
                                        onClick={() => handleAnswer(idx)}
                                        sx={{ justifyContent: 'flex-start', textAlign: 'right', py: 1.2, fontWeight: 'bold' }}
                                    >
                                        {opt}
                                    </Button>
                                );
                            })}
                        </Box>

                        {selectedOption !== null && (
                            <Alert severity={selectedOption === currentQ.correctIndex ? 'success' : 'info'} sx={{ mt: 2 }}>
                                {currentQ.explanation}
                            </Alert>
                        )}
                    </Box>
                )}

                {finished && (
                    <Paper variant="outlined" sx={{ p: 3, textAlign: 'center', borderRadius: 3 }}>
                        <Typography variant="h4" sx={{ mb: 1 }}>
                            {score >= 4 ? '🏆 אלוף הקולנוע!' : score >= 2 ? '👏 יפה מאוד!' : '🎬 פעם הבאה תפציץ!'}
                        </Typography>
                        <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 1 }}>
                            הציון שלך היום: {score} מתוך {questions.length}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            חזור מחר לחידון יומי חדש עם שאלות טריות!
                        </Typography>
                    </Paper>
                )}
            </DialogContent>

            <DialogActions sx={{ px: 3, pb: 2 }}>
                <Button onClick={onClose} color="inherit">סגור</Button>
                {!finished && selectedOption !== null && (
                    <Button variant="contained" color="error" onClick={handleNext}>
                        {currentIdx + 1 === questions.length ? 'סיים וצפה בתוצאה' : 'לשאלה הבאה'}
                    </Button>
                )}
            </DialogActions>
        </Dialog>
    );
}
