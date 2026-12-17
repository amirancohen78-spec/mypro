import React, { useEffect, useState } from 'react';
import {
    Box,
    Paper,
    Typography,
    Chip,
    Button,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    Switch,
    FormControlLabel,
    Divider
} from '@mui/material';
import GroupsIcon from '@mui/icons-material/Groups';
import EditIcon from '@mui/icons-material/Edit';
import VisibilityIcon from '@mui/icons-material/Visibility';
import FavoriteIcon from '@mui/icons-material/Favorite';
import RateReviewIcon from '@mui/icons-material/RateReview';
import SearchIcon from '@mui/icons-material/Search';
import { API_BASE_URL } from '../config';
import { AgeGroup } from './AgeVerificationModal';

export interface CommunityActivity {
    id: string;
    nickname: string;
    rankIcon: string;
    titleId: number;
    titleName: string;
    action: 'watched' | 'liked' | 'review';
    rating?: number;
    comment?: string;
    hasSpoiler?: boolean;
    timestamp: number;
    ageRating?: AgeGroup;
}

interface CommunityFeedPanelProps {
    ageGroup?: AgeGroup;
    onSelectTitle: (titleName: string, titleId?: number) => void;
}

const RANDOM_NAMES = ['צופה_מסתורי', 'חובב_קולנוע', 'אלוף_הבינג', 'פופקורן_חם', 'כוכב_המסך'];

export function getOrCreateGuestProfile() {
    let nickname = localStorage.getItem('mypro_guest_nickname');
    if (!nickname) {
        const base = RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)];
        nickname = `${base}_${Math.floor(10 + Math.random() * 89)}`;
        localStorage.setItem('mypro_guest_nickname', nickname);
    }
    const isPublic = localStorage.getItem('mypro_guest_public') !== 'false';
    return { nickname, isPublic };
}

export default function CommunityFeedPanel({ ageGroup = 'all', onSelectTitle }: CommunityFeedPanelProps) {
    const [feed, setFeed] = useState<CommunityActivity[]>([]);
    const [profile, setProfile] = useState(() => getOrCreateGuestProfile());
    const [editOpen, setEditOpen] = useState(false);
    const [tempName, setTempName] = useState(profile.nickname);
    const [selectedUserFilter, setSelectedUserFilter] = useState<string | null>(null);

    const [reviewOpen, setReviewOpen] = useState(false);
    const [reviewTitle, setReviewTitle] = useState('');
    const [reviewComment, setReviewComment] = useState('');
    const [reviewSpoiler, setReviewSpoiler] = useState(false);
    const [revealedSpoilers, setRevealedSpoilers] = useState<Record<string, boolean>>({});

    const fetchFeed = async () => {
        try {
            const res = await fetch(`${API_BASE_URL}/api/community/feed?ageGroup=${encodeURIComponent(ageGroup)}`);
            if (res.ok) {
                const data = await res.json();
                setFeed(Array.isArray(data) ? data : []);
            }
        } catch { }
    };

    useEffect(() => {
        fetchFeed();
        const interval = setInterval(fetchFeed, 15000);
        return () => clearInterval(interval);
    }, [ageGroup]);

    const handleSaveProfile = () => {
        const clean = tempName.trim() || profile.nickname;
        localStorage.setItem('mypro_guest_nickname', clean);
        setProfile((prev) => ({ ...prev, nickname: clean }));
        setEditOpen(false);
    };

    const handleTogglePublic = (checked: boolean) => {
        localStorage.setItem('mypro_guest_public', String(checked));
        setProfile((prev) => ({ ...prev, isPublic: checked }));
    };

    const handleSubmitReview = async () => {
        if (!reviewTitle.trim() || !reviewComment.trim()) return;
        try {
            await fetch(`${API_BASE_URL}/api/community/activity`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    nickname: profile.nickname,
                    rankIcon: '✍️',
                    titleId: 0,
                    titleName: reviewTitle.trim(),
                    action: 'review',
                    comment: reviewComment.trim(),
                    hasSpoiler: reviewSpoiler,
                    ageRating: ageGroup,
                }),
            });
            setReviewTitle('');
            setReviewComment('');
            setReviewSpoiler(false);
            setReviewOpen(false);
            fetchFeed();
        } catch { }
    };

    const visibleFeed = feed.filter((item) => {
        const itemRating = item.ageRating || 'all';
        if (ageGroup === 'all' && itemRating !== 'all') return false;
        if (ageGroup === '13+' && itemRating === '18+') return false;
        if (selectedUserFilter && item.nickname !== selectedUserFilter) return false;
        return true;
    });
    return (
        <Paper elevation={2} sx={{ p: 2, mb: 2.5, borderRadius: 2.5, direction: 'rtl', border: '1px solid', borderColor: 'divider' }}>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 1, mb: 1.5 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <GroupsIcon color="error" />
                    <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                        קהילה חיה — מה אחרים רואים עכשיו
                    </Typography>
                    {selectedUserFilter && (
                        <Chip label={`מסנן: ${selectedUserFilter}`} color="primary" size="small" onDelete={() => setSelectedUserFilter(null)} />
                    )}
                </Box>

                <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
                    <Button size="small" variant="outlined" color="error" startIcon={<RateReviewIcon />} onClick={() => setReviewOpen(true)}>
                        כתוב ביקורת
                    </Button>
                    <Chip
                        label={`הכינוי: ${profile.nickname}`}
                        size="small"
                        variant="outlined"
                        onClick={() => { setTempName(profile.nickname); setEditOpen(true); }}
                        deleteIcon={<EditIcon fontSize="small" />}
                        onDelete={() => { setTempName(profile.nickname); setEditOpen(true); }}
                        sx={{ fontWeight: 'bold' }}
                    />
                    <FormControlLabel
                        control={<Switch size="small" color="error" checked={profile.isPublic} onChange={(e) => handleTogglePublic(e.target.checked)} />}
                        label={<Typography variant="caption">{profile.isPublic ? 'שיתוף פעיל' : 'פרטי'}</Typography>}
                        sx={{ m: 0 }}
                    />
                </Box>
            </Box>

            <Divider sx={{ mb: 1.5 }} />

            <Box sx={{ display: 'flex', gap: 1.5, overflowX: 'auto', pb: 1, '&::-webkit-scrollbar': { height: 6 } }}>
                {visibleFeed.map((item) => {
                    const isSpoilerHidden = item.hasSpoiler && !revealedSpoilers[item.id];
                    return (
                        <Paper key={item.id} variant="outlined" sx={{ minWidth: 230, maxWidth: 250, p: 1.5, borderRadius: 2, flexShrink: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 1 }}>
                            <Box>
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5, gap: 0.5 }}>
                                    <Chip label={`${item.rankIcon} ${item.nickname}`} size="small" clickable onClick={() => setSelectedUserFilter(item.nickname)} sx={{ fontWeight: 'bold', fontSize: '11px' }} />
                                    {item.action === 'review' ? <RateReviewIcon color="warning" fontSize="small" /> : item.action === 'watched' ? <VisibilityIcon color="success" fontSize="small" /> : <FavoriteIcon color="error" fontSize="small" />}
                                </Box>

                                <Typography variant="subtitle2" sx={{ fontWeight: 'bold' }} noWrap>{item.titleName}</Typography>

                                {item.comment ? (
                                    <Box
                                        onClick={() => isSpoilerHidden && setRevealedSpoilers((p) => ({ ...p, [item.id]: true }))}
                                        sx={{
                                            mt: 0.5, p: 0.8, borderRadius: 1, bgcolor: 'action.hover', fontSize: '12px',
                                            filter: isSpoilerHidden ? 'blur(5px)' : 'none',
                                            cursor: isSpoilerHidden ? 'pointer' : 'default',
                                            userSelect: isSpoilerHidden ? 'none' : 'auto',
                                        }}
                                        title={isSpoilerHidden ? 'לחץ לחשיפת ספוילר' : ''}
                                    >
                                        {item.comment}
                                    </Box>
                                ) : (
                                    <Typography variant="body2" color="text.secondary" sx={{ fontSize: '12px' }}>
                                        {item.action === 'watched' ? `צפה ב-${item.rating ? `(${item.rating}★)` : ''}` : 'הוסיף למועדפים'}
                                    </Typography>
                                )}
                            </Box>

                            <Button size="small" variant="contained" color="error" fullWidth startIcon={<SearchIcon />} onClick={() => onSelectTitle(item.titleName, item.titleId)} sx={{ fontSize: '12px' }}>
                                בדוק סרט/סדרה
                            </Button>
                        </Paper>
                    );
                })}
            </Box>

            <Dialog open={reviewOpen} onClose={() => setReviewOpen(false)} maxWidth="xs" fullWidth dir="rtl">
                <DialogTitle sx={{ fontWeight: 'bold' }}>כתיבת ביקורת קצרה לקהילה ✍️</DialogTitle>
                <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, pt: 1 }}>
                    <TextField size="small" label="שם הסרט או הסדרה" value={reviewTitle} onChange={(e) => setReviewTitle(e.target.value)} />
                    <TextField size="small" multiline rows={2} label="מה חשבת? (עד 140 תווים)" value={reviewComment} onChange={(e) => setReviewComment(e.target.value)} slotProps={{ htmlInput: { maxLength: 140 } }} />
                    <FormControlLabel control={<Switch color="warning" checked={reviewSpoiler} onChange={(e) => setReviewSpoiler(e.target.checked)} />} label="מכיל ספוילר (יטושטש עד ללחיצה)" />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setReviewOpen(false)}>ביטול</Button>
                    <Button variant="contained" color="error" onClick={handleSubmitReview}>פרסם ביקורת</Button>
                </DialogActions>
            </Dialog>

            <Dialog open={editOpen} onClose={() => setEditOpen(false)} maxWidth="xs" fullWidth dir="rtl">
                <DialogTitle sx={{ fontWeight: 'bold' }}>עריכת כינוי זמני</DialogTitle>
                <DialogContent>
                    <TextField fullWidth size="small" label="הכינוי שלך" value={tempName} onChange={(e) => setTempName(e.target.value)} sx={{ mt: 1 }} />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setEditOpen(false)}>ביטול</Button>
                    <Button variant="contained" color="error" onClick={handleSaveProfile}>שמור</Button>
                </DialogActions>
            </Dialog>
        </Paper>
    );
}
