import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Box,
    Fab,
    Paper,
    Typography,
    IconButton,
    TextField,
    Button,
    Chip,
    CircularProgress,
    Fade
} from '@mui/material';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import CloseIcon from '@mui/icons-material/Close';
import SendIcon from '@mui/icons-material/Send';
import SearchIcon from '@mui/icons-material/Search';
import { API_BASE_URL } from '../config';

interface Recommendation {
    title: string;
    year?: number;
    reason?: string;
}

interface ChatMessage {
    id: string;
    sender: 'user' | 'bot';
    text: string;
    recommendations?: Recommendation[];
}

const QUICK_PROMPTS = [
    'תמליץ על קומדיה קלילה בנטפליקס',
    'מותחן פסיכולוגי מפתיע',
    'סדרה קצרה לבינג׳ בסופ״ש',
];

export default function MovieChatBot() {
    const [open, setOpen] = useState(false);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [messages, setMessages] = useState<ChatMessage[]>([
        {
            id: 'welcome',
            sender: 'bot',
            text: 'היי! אני עוזר הצפייה החכם של MyPro 🎬 ספר לי מה מתחשק לך לראות היום (ז׳אנר, מצב רוח, שחקן או סרט שאהבת) ואתן לך המלצות מדויקות!',
        },
    ]);

    const navigate = useNavigate();
    const messagesEndRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, open]);

    const sendMessage = async (textToSend: string) => {
        const trimmed = textToSend.trim();
        if (!trimmed || loading) return;

        const userMsg: ChatMessage = {
            id: String(Date.now()),
            sender: 'user',
            text: trimmed,
        };

        const updatedMessages = [...messages, userMsg];
        setMessages(updatedMessages);
        setInput('');
        setLoading(true);

        try {
            const res = await fetch(`${API_BASE_URL}/api/chat`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: trimmed,
                    history: updatedMessages,
                }),
            });

            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.error || 'שגיאה בחיבור לצ׳אט');
            }

            const botMsg: ChatMessage = {
                id: String(Date.now() + 1),
                sender: 'bot',
                text: data.reply,
                recommendations: data.recommendations || [],
            };
            setMessages((prev) => [...prev, botMsg]);
        } catch (err: any) {
            setMessages((prev) => [
                ...prev,
                {
                    id: String(Date.now() + 1),
                    sender: 'bot',
                    text: `אופס: ${err.message || 'לא הצלחתי להתחבר כרגע, נסה שוב.'}`,
                },
            ]);
        } finally {
            setLoading(false);
        }
    };

    const handleSelectRecommendation = (title: string) => {
        navigate(`/? q = ${encodeURIComponent(title)}`);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    return (
        <>
            <Fab
                color="error"
                aria-label="AI Movie Assistant"
                onClick={() => setOpen((prev) => !prev)}
                sx={{
                    position: 'fixed',
                    bottom: { xs: 80, md: 24 },
                    right: { xs: 16, md: 24 },
                    zIndex: 1300,
                    boxShadow: 4,
                }}
            >

                {open ? <CloseIcon /> : <SmartToyIcon />}
            </Fab>

            <Fade in={open}>
                <Paper
                    elevation={8}
                    sx={{
                        position: 'fixed',
                        bottom: { xs: 146, md: 90 },
                        right: { xs: 16, md: 24 },
                        width: { xs: 'calc(100vw - 32px)', sm: 380 },
                        height: 500,
                        maxHeight: { xs: '65vh', md: '75vh' },
                        zIndex: 1300,
                        display: open ? 'flex' : 'none',
                        flexDirection: 'column',
                        borderRadius: 3,
                        overflow: 'hidden',
                    }}
                >

                    <Box
                        sx={{
                            p: 2,
                            backgroundColor: 'error.main',
                            color: '#fff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                        }}
                    >
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <SmartToyIcon />
                            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                                MyPro AI — יועץ סרטים
                            </Typography>
                        </Box>
                        <IconButton size="small" color="inherit" onClick={() => setOpen(false)}>
                            <CloseIcon />
                        </IconButton>
                    </Box>

                    <Box
                        sx={{
                            flex: 1,
                            p: 2,
                            overflowY: 'auto',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 1.5,
                            direction: 'rtl',
                        }}
                    >
                        {messages.map((msg) => (
                            <Box
                                key={msg.id}
                                sx={{
                                    alignSelf: msg.sender === 'user' ? 'flex-start' : 'flex-end',
                                    maxWidth: '88%',
                                    backgroundColor: msg.sender === 'user' ? 'primary.main' : 'action.hover',
                                    color: msg.sender === 'user' ? '#fff' : 'text.primary',
                                    p: 1.5,
                                    borderRadius: 2,
                                }}
                            >
                                <Typography variant="body2" sx={{ whiteSpace: 'pre-line', lineHeight: 1.5 }}>
                                    {msg.text}
                                </Typography>

                                {msg.recommendations && msg.recommendations.length > 0 && (
                                    <Box sx={{ mt: 1.5, display: 'flex', flexDirection: 'column', gap: 0.8 }}>
                                        {msg.recommendations.map((rec, idx) => (
                                            <Button
                                                key={`${rec.title} - ${idx}`}
                                                size="small"
                                                variant="contained"
                                                color="error"
                                                startIcon={<SearchIcon />}
                                                onClick={() => handleSelectRecommendation(rec.title)}
                                                sx={{ justifyContent: 'flex-start', textTransform: 'none', fontWeight: 'bold' }}
                                            >
                                                {rec.title} {rec.year ? `(${rec.year})` : ''}
                                            </Button>
                                        ))}
                                    </Box>
                                )}
                            </Box>
                        ))}

                        {loading && (
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, alignSelf: 'flex-end', p: 1 }}>
                                <CircularProgress size={18} color="error" />
                                <Typography variant="caption" color="text.secondary">
                                    חושב על המלצות בשבילך...
                                </Typography>
                            </Box>
                        )}
                        <div ref={messagesEndRef} />
                    </Box>

                    {messages.length === 1 && (
                        <Box sx={{ px: 1.5, pb: 1, display: 'flex', flexWrap: 'wrap', gap: 0.5, direction: 'rtl' }}>
                            {QUICK_PROMPTS.map((prompt) => (
                                <Chip
                                    key={prompt}
                                    label={prompt}
                                    size="small"
                                    onClick={() => sendMessage(prompt)}
                                    sx={{ cursor: 'pointer', fontSize: '11px' }}
                                />
                            ))}
                        </Box>
                    )}

                    <Box
                        component="form"
                        onSubmit={(e) => {
                            e.preventDefault();
                            sendMessage(input);
                        }}
                        sx={{
                            p: 1.5,
                            borderTop: 1,
                            borderColor: 'divider',
                            display: 'flex',
                            gap: 1,
                            direction: 'rtl',
                        }}
                    >
                        <TextField
                            fullWidth
                            size="small"
                            placeholder="שאל אותי כל דבר על סרטים..."
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            disabled={loading}
                        />
                        <IconButton type="submit" color="error" disabled={loading || !input.trim()}>
                            <SendIcon sx={{ transform: 'rotate(180deg)' }} />
                        </IconButton>
                    </Box>
                </Paper>
            </Fade>
        </>
    );
}
