import React, { useState } from 'react';
import Card from '@mui/material/Card';
import CardActions from '@mui/material/CardActions';
import CardContent from '@mui/material/CardContent';
import CardMedia from '@mui/material/CardMedia';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import Rush from '../Images/Rush.jpg';
import { WatchmodeItem } from './Homepage';
import TitleDetailsDialog from './TitleDetailsDialog';
import { useWatchlist } from '../hooks/useWatchlist';
import { useWatchJournal } from '../hooks/useWatchJournal';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';

interface AllMoviesProps {
    movie: WatchmodeItem;
}

function getSourceColor(name: string): string {
    const lower = name.toLowerCase();
    if (lower.includes('netflix')) return '#E50914';
    if (lower.includes('disney')) return '#113CCF';
    if (lower.includes('prime') || lower.includes('amazon')) return '#00A8E1';
    if (lower.includes('apple')) return '#555555';
    return '#2e7d32';
}

function AllMovies({ movie }: AllMoviesProps) {
    const [openDetails, setOpenDetails] = useState(false);
    const { watchlist, isFavorite, toggleFavorite, toggleStreamingAlert } = useWatchlist();
    const { getEntry, updateEntry } = useWatchJournal();

    const liked = isFavorite(movie.id);
    const savedItem = watchlist.find((w) => w.id === movie.id);
    const isNotifying = Boolean(savedItem?.notifyStreaming);
    const displaySources = (savedItem?.il_sources && savedItem.il_sources.length > 0)
        ? savedItem.il_sources
        : movie.il_sources;
    const entry = getEntry(movie.id);

    const handleShareWhatsApp = () => {
        const shareUrl = `${window.location.origin}/?title=${movie.id}`;
        const text = `היי! תראה מה מצאתי באתר הסרטים: *${movie.name}* (${movie.year}) 🎬\nלפרטים ואיפה צופים בישראל:\n${shareUrl}`;
        window.open(`https://wa.me{encodeURIComponent(text)}`, '_blank');
    };

    return (
        <>
            <Card sx={{ maxWidth: 250, height: 375, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', position: 'relative' }}>
                {entry.watched && (
                    <Chip
                        label={entry.rating > 0 ? `נצפה ★${entry.rating}` : 'נצפה ✓'}
                        color="success"
                        size="small"
                        sx={{ position: 'absolute', top: 6, right: 6, zIndex: 2, height: 20, fontSize: '10px', fontWeight: 'bold' }}
                    />
                )}
                {isNotifying && !entry.watched && (
                    <Chip
                        label="במעקב סטרימינג 🔔"
                        color="warning"
                        size="small"
                        sx={{ position: 'absolute', top: 6, right: 6, zIndex: 2, height: 20, fontSize: '10px', fontWeight: 'bold' }}
                    />
                )}
                <CardMedia
                    sx={{ height: 195, width: 145, margin: "8px auto 0", objectFit: "cover", borderRadius: 1 }}
                    image={movie.image_url || Rush}
                    title={movie.name}
                />
                <CardContent sx={{ py: 1, px: 1 }}>
                    <Typography
                        gutterBottom
                        variant="h5"
                        component="div"
                        noWrap
                        sx={{ textAlign: "center", fontSize: "15px", fontWeight: "bold", mb: 0.2 }}
                        title={movie.name}
                    >
                        {movie.name}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ textAlign: "center", fontSize: "12px" }}>
                        {movie.year}
                    </Typography>

                    <Box sx={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 0.5, mt: 0.8, minHeight: 22 }}>
                        {displaySources && displaySources.length > 0 ? (
                            displaySources.slice(0, 2).map((src) => (
                                <Chip
                                    key={src}
                                    label={src}
                                    size="small"
                                    sx={{
                                        height: 20,
                                        fontSize: '10px',
                                        fontWeight: 'bold',
                                        color: '#fff',
                                        backgroundColor: getSourceColor(src),
                                    }}
                                />
                            ))
                        ) : (
                            <Typography variant="caption" color="text.disabled" sx={{ fontSize: '10px' }}>
                                לחץ לפרטים
                            </Typography>
                        )}
                    </Box>
                </CardContent>
                <CardActions sx={{ justifyContent: 'space-between', px: 0.5, pt: 0, flexWrap: 'nowrap' }}>
                    <Tooltip title="לפרטים נוספים וצפייה">
                        <IconButton
                            size="small"
                            color="primary"
                            sx={{ p: 0.4 }}
                            onClick={() => setOpenDetails(true)}
                        >
                            <InfoOutlinedIcon sx={{ fontSize: 18 }} />
                        </IconButton>
                    </Tooltip>

                    <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'nowrap', gap: 0.2 }}>
                        <Tooltip title="שתף בוואטסאפ">
                            <IconButton
                                size="small"
                                sx={{ color: '#25D366', p: 0.3 }}
                                onClick={handleShareWhatsApp}
                            >
                                <WhatsAppIcon sx={{ fontSize: 16 }} />
                            </IconButton>
                        </Tooltip>
                        {liked && (
                            <Tooltip title={isNotifying ? 'בטל התראת סטרימינג' : 'עדכן אותי כשייצא בסטרימינג בישראל'}>
                                <IconButton
                                    size="small"
                                    color={isNotifying ? 'warning' : 'default'}
                                    sx={{ p: 0.3 }}
                                    onClick={() => toggleStreamingAlert(movie.id)}
                                >
                                    {isNotifying ? <NotificationsActiveIcon sx={{ fontSize: 16 }} /> : <NotificationsNoneIcon sx={{ fontSize: 16 }} />}
                                </IconButton>
                            </Tooltip>
                        )}
                        <Tooltip title={entry.watched ? 'סומן כנצפה' : 'סמן כנצפה'}>
                            <IconButton
                                size="small"
                                color={entry.watched ? 'success' : 'default'}
                                sx={{ p: 0.3 }}
                                onClick={() => updateEntry(movie.id, { watched: !entry.watched })}
                            >
                                {entry.watched ? <VisibilityIcon sx={{ fontSize: 16 }} /> : <VisibilityOffIcon sx={{ fontSize: 16 }} />}
                            </IconButton>
                        </Tooltip>
                        <Tooltip title={liked ? 'הסר ממועדפים' : 'הוסף למועדפים'}>
                            <IconButton
                                size="small"
                                color="error"
                                sx={{ p: 0.3 }}
                                onClick={() => toggleFavorite(movie)}
                            >
                                {liked ? <FavoriteIcon sx={{ fontSize: 16 }} /> : <FavoriteBorderIcon sx={{ fontSize: 16 }} />}
                            </IconButton>
                        </Tooltip>
                    </Box>
                </CardActions>
            </Card>

            <TitleDetailsDialog
                titleId={openDetails ? movie.id : null}
                onClose={() => setOpenDetails(false)}
            />
        </>
    );
}

export default AllMovies;
