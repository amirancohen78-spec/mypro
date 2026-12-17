import React, { useState, useEffect, useRef } from 'react';
import {
    Box,
    Fab,
    Badge,
    Paper,
    Typography,
    IconButton,
    Tabs,
    Tab,
    TextField,
    Avatar,
    Divider,
    Tooltip
} from '@mui/material';
import ChatIcon from '@mui/icons-material/Chat';
import CloseIcon from '@mui/icons-material/Close';
import SendIcon from '@mui/icons-material/Send';
import PublicIcon from '@mui/icons-material/Public';
import MeetingRoomIcon from '@mui/icons-material/MeetingRoom';
import {
    collection,
    addDoc,
    query,
    orderBy,
    limit,
    onSnapshot,
    serverTimestamp,
    Timestamp
} from 'firebase/firestore';
import { db } from '../firebase';

interface ChatMessage {
    id: string;
    text: string;
    senderName: string;
    senderId: string;
    createdAt?: Timestamp | null;
}

interface LiveChatWidgetProps {
    user?: {
        uid?: string;
        displayName?: string | null;
        email?: string | null;
    } | null;
    roomId?: string | null;
}

export default function LiveChatWidget({ user, roomId }: LiveChatWidgetProps) {
    const [open, setOpen] = useState(false);
    const [activeTab, setActiveTab] = useState<number>(0); // 0 = קהילה, 1 = חדר משותף
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [unreadCount, setUnreadCount] = useState(0);
    const messagesEndRef = useRef<HTMLDivElement | null>(null);
    const isInitialLoad = useRef(true);

    const currentUserId = user?.uid || localStorage.getItem('mypro_guest_id') || 'guest_user';
    const currentUserName =
        user?.displayName ||
        localStorage.getItem('mypro_guest_nickname') ||
        (user?.email ? user.email.split('@')[0] : 'צופה_אורח');

    // מעבר אוטומטי ללשונית החדר אם מצטרפים לחדר בזמן שהצ'אט פתוח
    useEffect(() => {
        if (!roomId && activeTab === 1) {
            setActiveTab(0);
        }
    }, [roomId, activeTab]);

    // האזנה להודעות בזמן אמת מ-Firestore
    useEffect(() => {
        isInitialLoad.current = true;
        const collectionPath =
            activeTab === 1 && roomId
                ? collection(db, 'rooms', roomId, 'messages')
                : collection(db, 'global_chat');

        const q = query(collectionPath, orderBy('createdAt', 'asc'), limit(50));

        const unsubscribe = onSnapshot(
            q,
            (snapshot) => {
                const fetched: ChatMessage[] = snapshot.docs.map((doc) => ({
                    id: doc.id,
                    ...(doc.data() as Omit<ChatMessage, 'id'>),
                }));
                setMessages(fetched);

                if (!isInitialLoad.current && !open && snapshot.docChanges().some((c) => c.type === 'added')) {
                    setUnreadCount((prev) => prev + 1);
                }
                isInitialLoad.current = false;
            },
            (err) => {
                console.error('Chat listener error:', err);
            }
        );

        return () => unsubscribe();
    }, [activeTab, roomId, open]);

    // גלילה אוטומטית להודעה האחרונה
    useEffect(() => {
        if (open) {
            setUnreadCount(0);
            messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages, open]);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = newMessage.trim();
        if (!trimmed) return;

        setNewMessage('');
        try {
            const targetCollection =
                activeTab === 1 && roomId
                    ? collection(db, 'rooms', roomId, 'messages')
                    : collection(db, 'global_chat');

            await addDoc(targetCollection, {
                text: trimmed,
                senderName: currentUserName,
                senderId: currentUserId,
                createdAt: serverTimestamp(),
            });
        } catch (error) {
            console.error('Error sending chat message:', error);
        }
    };

    const formatTime = (ts?: Timestamp | null) => {
        if (!ts || !ts.toDate) return '';
        const date = ts.toDate();
        return date.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' });
    };

    return (
        <Box
            dir="rtl"
            sx={{
                position: 'fixed',
                bottom: 24,
                left: 24,
                zIndex: 1300,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
            }}
        >
            {open && (
                <Paper
                    elevation={8}
                    sx={{
                        width: { xs: 320, sm: 360 },
                        height: 450,
                        mb: 1.5,
                        borderRadius: 3,
                        overflow: 'hidden',
                        display: 'flex',
                        flexDirection: 'column',
                        border: '1px solid',
                        borderColor: 'divider',
                    }}
                >
                    {/* כותרת עליונה */}
                    <Box
                        sx={{
                            px: 2,
                            py: 1.2,
                            bgcolor: 'primary.main',
                            color: 'primary.contrastText',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                        }}
                    >
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <ChatIcon fontSize="small" />
                            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                                צ׳אט צופים חי
                            </Typography>
                        </Box>
                        <IconButton size="small" onClick={() => setOpen(false)} sx={{ color: 'inherit' }}>
                            <CloseIcon fontSize="small" />
                        </IconButton>
                    </Box>

                    {/* לשוניות מעבר בין קהילה לחדר משותף */}
                    <Tabs
                        value={activeTab}
                        onChange={(_, val) => setActiveTab(val)}
                        variant="fullWidth"
                        sx={{ minHeight: 40, bgcolor: 'background.paper' }}
                    >
                        <Tab
                            icon={<PublicIcon fontSize="small" />}
                            iconPosition="start"
                            label="קהילה 🌍"
                            sx={{ minHeight: 40, fontSize: '0.85rem', fontWeight: 'bold' }}
                        />
                        <Tab
                            icon={<MeetingRoomIcon fontSize="small" />}
                            iconPosition="start"
                            label={roomId ? `חדר ${roomId}` : 'חדר (לא פעיל)'}
                            disabled={!roomId}
                            sx={{ minHeight: 40, fontSize: '0.85rem', fontWeight: 'bold' }}
                        />
                    </Tabs>
                    <Divider />

                    {/* רשימת הודעות */}
                    <Box
                        sx={{
                            flex: 1,
                            p: 1.5,
                            overflowY: 'auto',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 1,
                            bgcolor: 'action.hover',
                        }}
                    >
                        {messages.length === 0 ? (
                            <Box sx={{ textAlign: 'center', my: 'auto', color: 'text.secondary', px: 2 }}>
                                <Typography variant="body2" sx={{ fontWeight: 'bold', mb: 0.5 }}>
                                    עדיין אין הודעות כאן 👋
                                </Typography>
                                <Typography variant="caption">
                                    {activeTab === 1
                                        ? 'כתבו הודעה לשותף שלכם לחדר כדי לתאם צפייה!'
                                        : 'שאלו מה כדאי לראות הערב או המליצו על סדרה!'}
                                </Typography>
                            </Box>
                        ) : (
                            messages.map((msg) => {
                                const isMe = msg.senderId === currentUserId;
                                return (
                                    <Box
                                        key={msg.id}
                                        sx={{
                                            display: 'flex',
                                            flexDirection: 'column',
                                            alignItems: isMe ? 'flex-start' : 'flex-end',
                                        }}
                                    >
                                        <Box
                                            sx={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: 0.5,
                                                mb: 0.3,
                                            }}
                                        >
                                            {!isMe && (
                                                <Avatar sx={{ width: 20, height: 20, fontSize: '0.7rem' }}>
                                                    {msg.senderName.charAt(0)}
                                                </Avatar>
                                            )}
                                            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 'bold' }}>
                                                {isMe ? 'אני' : msg.senderName}
                                            </Typography>
                                            <Typography variant="caption" color="text.disabled" sx={{ fontSize: '0.65rem' }}>
                                                {formatTime(msg.createdAt)}
                                            </Typography>
                                        </Box>

                                        <Paper
                                            elevation={1}
                                            sx={{
                                                px: 1.5,
                                                py: 0.8,
                                                maxWidth: '82%',
                                                borderRadius: 2,
                                                bgcolor: isMe ? 'primary.main' : 'background.paper',
                                                color: isMe ? 'primary.contrastText' : 'text.primary',
                                            }}
                                        >
                                            <Typography variant="body2" sx={{ wordBreak: 'break-word' }}>
                                                {msg.text}
                                            </Typography>
                                        </Paper>
                                    </Box>
                                );
                            })
                        )}
                        <div ref={messagesEndRef} />
                    </Box>

                    <Divider />

                    {/* שורת שליחת הודעה */}
                    <Box
                        component="form"
                        onSubmit={handleSendMessage}
                        sx={{
                            p: 1,
                            display: 'flex',
                            gap: 1,
                            bgcolor: 'background.paper',
                            alignItems: 'center',
                        }}
                    >
                        <TextField
                            size="small"
                            fullWidth
                            placeholder={activeTab === 1 ? 'כתוב הודעה לחדר...' : 'כתוב הודעה לקהילה...'}
                            value={newMessage}
                            onChange={(e) => setNewMessage(e.target.value)}
                            autoComplete="off"
                        />
                        <IconButton type="submit" color="primary" disabled={!newMessage.trim()}>
                            <SendIcon sx={{ transform: 'rotate(180deg)' }} />
                        </IconButton>
                    </Box>
                </Paper>
            )}

            <Tooltip title="צ׳אט חי בין צופים" placement="right">
                <Fab color="primary" onClick={() => setOpen((prev) => !prev)} aria-label="צ'אט">
                    <Badge badgeContent={unreadCount} color="error">
                        {open ? <CloseIcon /> : <ChatIcon />}
                    </Badge>
                </Fab>
            </Tooltip>
        </Box>
    );
}
