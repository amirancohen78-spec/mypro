import * as React from 'react';
import { styled, alpha } from '@mui/material/styles';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Toolbar from '@mui/material/Toolbar';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import InputBase from '@mui/material/InputBase';
import Badge from '@mui/material/Badge';
import MenuItem from '@mui/material/MenuItem';
import Menu from '@mui/material/Menu';
import Tooltip from '@mui/material/Tooltip';
import ConnectWithoutContactIcon from '@mui/icons-material/ConnectWithoutContact';
import SearchIcon from '@mui/icons-material/Search';
import AccountCircle from '@mui/icons-material/AccountCircle';
import FavoriteIcon from '@mui/icons-material/Favorite';
import Brightness4Icon from '@mui/icons-material/Brightness4';
import Brightness7Icon from '@mui/icons-material/Brightness7';
import MoreIcon from '@mui/icons-material/MoreVert';
import { useNavigate } from 'react-router-dom';
import { useWatchlist } from '../hooks/useWatchlist';
import Chip from '@mui/material/Chip';
import { User } from 'firebase/auth';
import { GoogleAuthButton } from '../components/GoogleAuthButton';

interface HeaderProps {
    darkMode: boolean;
    onToggleDarkMode: () => void;
    user: User | null;
}

const Search = styled('div')(({ theme }) => ({
    position: 'relative',
    borderRadius: theme.shape.borderRadius,
    backgroundColor: alpha(theme.palette.common.white, 0.15),
    '&:hover': {
        backgroundColor: alpha(theme.palette.common.white, 0.25),
    },
    marginRight: theme.spacing(2),
    marginLeft: 0,
    width: '100%',
    [theme.breakpoints.up('sm')]: {
        marginLeft: theme.spacing(3),
        width: 'auto',
    },
}));

const SearchIconWrapper = styled('div')(({ theme }) => ({
    padding: theme.spacing(0, 2),
    height: '100%',
    position: 'absolute',
    pointerEvents: 'none',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
}));

const StyledInputBase = styled(InputBase)(({ theme }) => ({
    color: 'inherit',
    '& .MuiInputBase-input': {
        padding: theme.spacing(1, 1, 1, 0),
        paddingLeft: `calc(1em + ${theme.spacing(4)})`,
        transition: theme.transitions.create('width'),
        width: '100%',
        [theme.breakpoints.up('md')]: {
            width: '20ch',
        },
    },
}));

export default function Header({ darkMode, onToggleDarkMode, user }: HeaderProps) {
    const [searchQuery, setSearchQuery] = React.useState('');
    const navigate = useNavigate();
    const { watchlist } = useWatchlist();
    const [userRankInfo, setUserRankInfo] = React.useState({
        icon: '🌱',
        title: 'צופה מתחיל',
        points: 0,
    });

    React.useEffect(() => {
        const RANKS = [
            { min: 0, title: 'צופה מתחיל', icon: '🌱' },
            { min: 100, title: 'חובב קולנוע', icon: '🍿' },
            { min: 250, title: 'מבקר סרטים', icon: '🎬' },
            { min: 500, title: 'מומחה סטרימינג', icon: '🏆' },
            { min: 1000, title: 'אגדת קולנוע VIP', icon: '👑' },
        ];

        const updateRank = () => {
            let watchedCount = 0;
            try {
                for (let i = 0; i < localStorage.length; i++) {
                    const key = localStorage.key(i) || '';
                    if (key.toLowerCase().includes('journal')) {
                        const parsed = JSON.parse(localStorage.getItem(key) || '{}');
                        if (parsed && typeof parsed === 'object') {
                            watchedCount = Object.values(parsed).filter((e: any) => e?.watched).length;
                            break;
                        }
                    }
                }
            } catch { }

            const quizBest = Number(localStorage.getItem('movieQuizBestScore') || 0);
            const total = Number(
                (watchlist.length * 2.5 + watchedCount * 2.5 + quizBest * 10).toFixed(1)
            );
            let current = RANKS[0];
            for (let i = RANKS.length - 1; i >= 0; i--) {
                if (total >= RANKS[i].min) {
                    current = RANKS[i];
                    break;
                }
            }
            setUserRankInfo({ icon: current.icon, title: current.title, points: total });
        };

        updateRank();
        const interval = setInterval(updateRank, 2000);
        return () => clearInterval(interval);
    }, [watchlist.length]);

    const translateInitialized = React.useRef(false);

    React.useEffect(() => {
        if (translateInitialized.current) return;
        translateInitialized.current = true;

        const container = document.getElementById('google_translate_element');
        if (!container) return;

        (window as any).googleTranslateElementInit = () => {
            if (
                (window as any).google?.translate?.TranslateElement &&
                container.childElementCount === 0
            ) {
                new (window as any).google.translate.TranslateElement(
                    {
                        pageLanguage: 'en',
                        includedLanguages: 'he,en',
                        layout: (window as any).google.translate.TranslateElement.InlineLayout.SIMPLE,
                    },
                    'google_translate_element'
                );
            }
        };

        if (!document.getElementById('google-translate-script')) {
            const script = document.createElement('script');
            const translateHost = ['translate', 'google', 'com'].join('.');
            script.id = 'google-translate-script';
            script.src = `https://${translateHost}/translate_a/element.js?cb=googleTranslateElementInit`;
            script.async = true;
            document.body.appendChild(script);
        } else if ((window as any).google?.translate?.TranslateElement) {
            (window as any).googleTranslateElementInit();
        }
    }, []);
    const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
    const [mobileMoreAnchorEl, setMobileMoreAnchorEl] =
        React.useState<null | HTMLElement>(null);

    const isMenuOpen = Boolean(anchorEl);
    const isMobileMenuOpen = Boolean(mobileMoreAnchorEl);

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!searchQuery.trim()) return;
        navigate(`/?q=${encodeURIComponent(searchQuery.trim())}`);
    };

    const handleGoHome = () => {
        setSearchQuery('');
        window.location.href = '/';
    };

    const handleGoWatchlist = () => {
        setSearchQuery('');
        handleMenuClose();
        navigate('/?tab=watchlist');
    };

    const handleProfileMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
        setAnchorEl(event.currentTarget);
    };

    const handleMobileMenuClose = () => {
        setMobileMoreAnchorEl(null);
    };

    const handleMenuClose = () => {
        setAnchorEl(null);
        handleMobileMenuClose();
    };

    const handleMobileMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
        setMobileMoreAnchorEl(event.currentTarget);
    };

    const menuId = 'primary-search-account-menu';
    const renderMenu = (
        <Menu
            anchorEl={anchorEl}
            anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
            id={menuId}
            keepMounted
            transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            open={isMenuOpen}
            onClose={handleMenuClose}
        >
            <MenuItem onClick={handleGoWatchlist}>My Watchlist ({watchlist.length})</MenuItem>
            <MenuItem
                onClick={() => {
                    onToggleDarkMode();
                    handleMenuClose();
                }}
            >
                {darkMode ? 'Light Mode' : 'Dark Mode'}
            </MenuItem>
        </Menu>
    );

    const mobileMenuId = 'primary-search-account-menu-mobile';
    const renderMobileMenu = (
        <Menu
            anchorEl={mobileMoreAnchorEl}
            anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
            id={mobileMenuId}
            keepMounted
            transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            open={isMobileMenuOpen}
            onClose={handleMobileMenuClose}
        >
            <MenuItem onClick={handleGoWatchlist}>
                <IconButton size="large" color="inherit">
                    <Badge badgeContent={watchlist.length} color="error">
                        <FavoriteIcon />
                    </Badge>
                </IconButton>
                <p>Watchlist</p>
            </MenuItem>
            <MenuItem
                onClick={() => {
                    onToggleDarkMode();
                    handleMobileMenuClose();
                }}
            >
                <IconButton size="large" color="inherit">
                    {darkMode ? <Brightness7Icon /> : <Brightness4Icon />}
                </IconButton>
                <p>{darkMode ? 'Light Mode' : 'Dark Mode'}</p>
            </MenuItem>
            <MenuItem>
                <GoogleAuthButton user={user} />
            </MenuItem>
        </Menu>
    );

    return (
        <Box sx={{ flexGrow: 1 }}>
            <AppBar position="static" color={darkMode ? 'default' : 'primary'}>
                <Toolbar>
                    <IconButton
                        size="large"
                        edge="start"
                        color="inherit"
                        aria-label="home"
                        onClick={handleGoHome}
                        sx={{ mr: 2 }}
                    >
                        <ConnectWithoutContactIcon />
                    </IconButton>
                    <Typography
                        variant="h6"
                        noWrap
                        component="div"
                        sx={{
                            display: 'block',
                            cursor: 'pointer',
                            userSelect: 'none',
                            fontWeight: 'bold',
                            '&:hover': { opacity: 0.85 },
                        }}
                        onClick={handleGoHome}
                    >
                        MyPro
                    </Typography>

                    <Box component="form" onSubmit={handleSearchSubmit}>
                        <Search>
                            <SearchIconWrapper>
                                <SearchIcon />
                            </SearchIconWrapper>
                            <StyledInputBase
                                placeholder="חפש סרט או סדרה…"
                                inputProps={{ 'aria-label': 'search' }}
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </Search>
                    </Box>

                    <Box sx={{ flexGrow: 1 }} />
                    <Box sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center', gap: 1 }}>
                        <Tooltip title="הדרגה והנקודות שלך (❤️ +2.5 | 👁️ +2.5 | 🎯 +10)">
                            <Chip
                                label={`${userRankInfo.icon} ${userRankInfo.title} • ${userRankInfo.points} נק׳`}
                                size="small"
                                sx={{
                                    bgcolor: 'rgba(255,255,255,0.18)',
                                    color: 'inherit',
                                    fontWeight: 'bold',
                                    direction: 'rtl',
                                }}
                            />
                        </Tooltip>

                        {/* ווידג'ט התרגום הרשמי של Google */}
                        <Box id="google_translate_element" sx={{ mr: 1 }} />

                        <Tooltip title={darkMode ? 'מצב בהיר (Light Mode)' : 'מצב כהה (Dark Mode)'}>
                            <IconButton size="large" color="inherit" onClick={onToggleDarkMode}>
                                {darkMode ? <Brightness7Icon /> : <Brightness4Icon />}
                            </IconButton>
                        </Tooltip>

                        <Tooltip title="המועדפים שלי (Watchlist)">
                            <IconButton size="large" color="inherit" onClick={handleGoWatchlist}>
                                <Badge badgeContent={watchlist.length} color="error">
                                    <FavoriteIcon />
                                </Badge>
                            </IconButton>
                        </Tooltip>

                        {/* כפתור התחברות / התנתקות עם Google */}
                        <GoogleAuthButton user={user} />

                        <IconButton
                            size="large"
                            edge="end"
                            aria-label="account of current user"
                            aria-controls={menuId}
                            aria-haspopup="true"
                            onClick={handleProfileMenuOpen}
                            color="inherit"
                        >
                            <AccountCircle />
                        </IconButton>
                    </Box>
                    <Box sx={{ display: { xs: 'flex', md: 'none' } }}>
                        <IconButton
                            size="large"
                            aria-label="show more"
                            aria-controls={mobileMenuId}
                            aria-haspopup="true"
                            onClick={handleMobileMenuOpen}
                            color="inherit"
                        >
                            <MoreIcon />
                        </IconButton>
                    </Box>
                </Toolbar>
            </AppBar>
            {renderMobileMenu}
            {renderMenu}
        </Box>
    );
}
