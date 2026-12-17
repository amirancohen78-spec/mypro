import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { styled } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import MovieIcon from '@mui/icons-material/Movie';
import LiveTvIcon from '@mui/icons-material/LiveTv';
import ChildCareIcon from '@mui/icons-material/ChildCare';
import FavoriteIcon from '@mui/icons-material/Favorite';

const Item = styled(Paper)(({ theme }) => ({
    backgroundColor: '#fff',
    ...theme.typography.body2,
    padding: theme.spacing(2),
    textAlign: 'center',
    height: '100%',
    color: (theme.vars ?? theme).palette.text.secondary,
    ...theme.applyStyles('dark', {
        backgroundColor: '#1A2027',
    }),
}));

function Footer() {
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [subscribed, setSubscribed] = useState(false);

    const handleQuickSearch = (query: string) => {
        navigate(`/?q=${encodeURIComponent(query)}`);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleGoWatchlist = () => {
        navigate('/?tab=watchlist');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleSubscribe = (e: React.FormEvent) => {
        e.preventDefault();
        if (!email.trim()) return;
        setSubscribed(true);
        setEmail('');
    };

    return (
        <Box component="footer" sx={{ flexGrow: 1, marginTop: '30px', pb: 2 }}>
            <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 5, lg: 4 }}>
                    <Item>
                        <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 1, color: 'text.primary' }}>
                            עדכונים על סרטים וסדרות חדשים
                        </Typography>
                        {subscribed ? (
                            <Typography variant="body2" color="success.main" sx={{ fontWeight: 'bold', mt: 2 }}>
                                נרשמת בהצלחה! נעדכן אותך כשיעלו תכנים חדשים.
                            </Typography>
                        ) : (
                            <Box
                                component="form"
                                onSubmit={handleSubscribe}
                                sx={{ display: 'flex', gap: 1, justifyContent: 'center', mt: 1 }}
                            >
                                <TextField
                                    size="small"
                                    type="email"
                                    placeholder="הכנס כתובת אימייל..."
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                                <Button type="submit" variant="contained" color="error" size="small">
                                    הרשמה
                                </Button>
                            </Box>
                        )}
                    </Item>
                </Grid>

                <Grid container spacing={2} size={{ xs: 12, md: 7, lg: 8 }}>
                    <Grid size={{ xs: 6, lg: 3 }}>
                        <Item>
                            <Box sx={{ fontSize: '12px', textTransform: 'uppercase', color: 'red', fontWeight: 'bold', mb: 1 }}>
                                <MovieIcon />
                                <Typography variant="caption" sx={{ display: 'block' }}>Movies</Typography>
                            </Box>
                            <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0 }}>
                                <li><Link component="button" variant="body2" onClick={() => handleQuickSearch('Inception')}>Inception</Link></li>
                                <li><Link component="button" variant="body2" onClick={() => handleQuickSearch('The Dark Knight')}>The Dark Knight</Link></li>
                                <li><Link component="button" variant="body2" onClick={() => handleQuickSearch('Interstellar')}>Interstellar</Link></li>
                            </Box>
                        </Item>
                    </Grid>

                    <Grid size={{ xs: 6, lg: 3 }}>
                        <Item>
                            <Box sx={{ fontSize: '12px', textTransform: 'uppercase', color: 'red', fontWeight: 'bold', mb: 1 }}>
                                <LiveTvIcon />
                                <Typography variant="caption" sx={{ display: 'block' }}>Series</Typography>
                            </Box>
                            <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0 }}>
                                <li><Link component="button" variant="body2" onClick={() => handleQuickSearch('Breaking Bad')}>Breaking Bad</Link></li>
                                <li><Link component="button" variant="body2" onClick={() => handleQuickSearch('Friends')}>Friends</Link></li>
                                <li><Link component="button" variant="body2" onClick={() => handleQuickSearch('Stranger Things')}>Stranger Things</Link></li>
                            </Box>
                        </Item>
                    </Grid>

                    <Grid size={{ xs: 6, lg: 3 }}>
                        <Item>
                            <Box sx={{ fontSize: '12px', textTransform: 'uppercase', color: 'red', fontWeight: 'bold', mb: 1 }}>
                                <ChildCareIcon />
                                <Typography variant="caption" sx={{ display: 'block' }}>Kids</Typography>
                            </Box>
                            <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0 }}>
                                <li><Link component="button" variant="body2" onClick={() => handleQuickSearch('Toy Story')}>Toy Story</Link></li>
                                <li><Link component="button" variant="body2" onClick={() => handleQuickSearch('Frozen')}>Frozen</Link></li>
                                <li><Link component="button" variant="body2" onClick={() => handleQuickSearch('The Lion King')}>The Lion King</Link></li>
                            </Box>
                        </Item>
                    </Grid>

                    <Grid size={{ xs: 6, lg: 3 }}>
                        <Item>
                            <Box sx={{ fontSize: '12px', textTransform: 'uppercase', color: 'red', fontWeight: 'bold', mb: 1 }}>
                                <FavoriteIcon />
                                <Typography variant="caption" sx={{ display: 'block' }}>Israeli & More</Typography>
                            </Box>
                            <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0 }}>
                                <li><Link component="button" variant="body2" onClick={() => handleQuickSearch('Fauda')}>Fauda</Link></li>
                                <li><Link component="button" variant="body2" onClick={() => handleQuickSearch('Shtisel')}>Shtisel</Link></li>
                                <li><Link component="button" variant="body2" onClick={handleGoWatchlist}>My Watchlist</Link></li>
                            </Box>
                        </Item>
                    </Grid>
                </Grid>

                <Grid
                    container
                    sx={{
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexDirection: { xs: 'column', sm: 'row' },
                        fontSize: '12px',
                    }}
                    size={12}
                >
                    <Grid sx={{ order: { xs: 2, sm: 1 } }}>
                        <Item>© {new Date().getFullYear()} MyPro — All Rights Reserved</Item>
                    </Grid>
                    <Grid sx={{ order: { xs: 1, sm: 2 } }}>
                        <Item>
                            Streaming data powered by{' '}
                            <Link href="https://watchmode.com" target="_blank" rel="noopener noreferrer" color="error">
                                Watchmode.com
                            </Link>
                        </Item>
                    </Grid>
                </Grid>
            </Grid>
        </Box>
    );
}

export default Footer;
