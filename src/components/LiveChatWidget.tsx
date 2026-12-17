import React, { useState, useEffect, useRef } from 'react';
import {
    Box,
    Fab,
    Paper,
    Typography,
    TextField,
    IconButton,
    Badge,
    Avatar,
    Divider,
} from '@mui/material';
import ForumIcon from '@mui/icons-material/Forum';
import CloseIcon from '@mui/icons-material/Close';
import SendIcon from '@mui/icons-material/Send';
import { User } from 'firebase/auth';
import {
    collection,
    addDoc,
    query,
    orderBy,
    limit,
    onSnapshot,
    serverTimestamp,
} from 'firebase/firestore';
import { db } from '../firebase';

interface LiveChatWidgetProps {
    user: User | null;
    roomId?: string;
    roomTitle?: string;
}

interface ChatMessage {
    id: string;
    text: string;
    senderName: string;
    senderPhoto?: string;
    senderUid: string;
    createdAt?: any;
}

export const LiveChatWidget: React.FC<LiveChatWidgetProps> = ({
    user,
    roomId = 'community_general',
    roomTitle = 'צ׳אט קהילה חי 🎬',
}) => {
    const [open, setOpen] = useState(false);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState('');
    const [unread, setUnread] = useState(0);
    const bottomRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        const q = query(
            collection(db, 'chats', roomId, 'messages'),
            orderBy('createdAt', 'asc'),
            limit(40)
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const loaded: ChatMessage[] = snapshot.docs.map((doc) => ({
                id: doc.id,
                ...(doc.data() as Omit<ChatMessage, 'id'>),
            }));
            setMessages(loaded);
            if (!open && loaded.length > 0) {
                setUnread((prev) => prev + 1);
            }
        });

        return () => unsubscribe();
    }, [roomId, open]);

    useEffect(() => {
        if (open) {
            setUnread(0);
            bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages, open]);

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = input.trim();
        if (!trimmed) return;

        setInput('');
        try {
            await addDoc(collection(db, 'chats', roomId, 'messages'), {
                text: trimmed,
                senderName: user?.displayName || user?.email?.split('@')[0] || 'אורח/ת',
                senderPhoto: user?.photoURL || '',
                senderUid: user?.uid || 'guest',
                createdAt: serverTimestamp(),
            });
        } catch (err) {
            console.error('Error sending chat message:', err);
        }
    };

    return (
        <Box sx={{ position: 'fixed', bottom: 24, left: 24, zIndex: 9999 }} dir="rtl">
            {open ? (
                <Paper
                    elevation={8}
                    sx={{
                        width: { xs: 310, sm: 360 },
                        height: 440,
                        display: 'flex',
                        flexDirection: 'column',
                        borderRadius: 3,
                        overflow: 'hidden',
                    }}
                >
                    {/* כותרת הצ'אט */}
                    <Box
                        sx={{
                            p: 1.5,
                            bgcolor: 'primary.main',
                            color: 'primary.contrastText',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                        }}
                    >
                        <Box sx={{ display: 'flex', flexDirection: 'row', gap: 1, alignItems: 'center' }}>
                            <ForumIcon fontSize="small" />
                            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                                {roomTitle}
                            </Typography>
                        </Box>
                        <IconButton size="small" color="inherit" onClick={() => setOpen(false)}>
                            <CloseIcon fontSize="small" />
                        </IconButton>
                    </Box>

                    {/* אזור ההודעות */}
                    <Box sx={{ flex: 1, p: 1.5, overflowY: 'auto', bgcolor: 'background.default' }}>
                        {messages.length === 0 ? (
                            <Typography variant="body2" color="text.secondary" align="center" sx={{ mt: 4 }}>
                                אין עדיין הודעות בחדר. כתבו משהו על סרט או סדרה שאהבתם!
                            </Typography>
                        ) : (
                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                                {messages.map((msg) => {
                                    const isMe = Boolean(user && msg.senderUid === user.uid);
                                    return (
                                        <Box
                                            key={msg.id}
                                            sx={{
                                                display: 'flex',
                                                flexDirection: 'column',
                                                alignItems: isMe ? 'flex-start' : 'flex-end',
                                            }}
                                        >
                                            <Box sx={{ display: 'flex', flexDirection: 'row', gap: 0.5, alignItems: 'center', mb: 0.3 }}>
                                                <Avatar src={msg.senderPhoto} sx={{ width: 20, height: 20, fontSize: 11 }}>
                                                    {msg.senderName[0]}
                                                </Avatar>
                                                <Typography variant="caption" color="text.secondary">
                                                    {msg.senderName}
                                                </Typography>
                                            </Box>
                                            <Paper
                                                sx={{
                                                    px: 1.5,
                                                    py: 0.8,
                                                    maxWidth: '82%',
                                                    borderRadius: 2,
                                                    bgcolor: isMe ? 'primary.main' : 'background.paper',
                                                    color: isMe ? 'primary.contrastText' : 'text.primary',
                                                }}
                                            >
                                                <Typography variant="body2">{msg.text}</Typography>
                                            </Paper>
                                        </Box>
                                    );
                                })}
                                <div ref={bottomRef} />
                            </Box>
                        )}
                    </Box>

                    <Divider />

                    {/* שורת שליחה */}
                    <Box component="form" onSubmit={handleSend} sx={{ p: 1, display: 'flex', gap: 1 }}>
                        <TextField
                            size="small"
                            fullWidth
                            placeholder={user ? 'כתוב הודעה לקהילה...' : 'התחבר או כתוב כאורח...'}
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                        />
                        <IconButton type="submit" color="primary" disabled={!input.trim()}>
                            <SendIcon />
                        </IconButton>
                    </Box>
                </Paper>
            ) : (
                <Badge badgeContent={unread} color="error">
                    <Fab color="secondary" aria-label="community-chat" onClick={() => setOpen(true)}>
                        <ForumIcon />
                    </Fab>
                </Badge>
            )}
        </Box>
    );
};

export default LiveChatWidget;
