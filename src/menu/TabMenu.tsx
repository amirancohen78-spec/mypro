import * as React from 'react';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import Box from '@mui/material/Box';
import Badge from '@mui/material/Badge';
import Button from '@mui/material/Button';
import HomeIcon from '@mui/icons-material/Home';
import MovieIcon from '@mui/icons-material/Movie';
import LiveTvIcon from '@mui/icons-material/LiveTv';
import FavoriteIcon from '@mui/icons-material/Favorite';
import BarChartIcon from '@mui/icons-material/BarChart';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import { useNavigate } from 'react-router-dom';

interface TabMenuProps {
    activeTab: number;
    onTabChange: (newValue: number) => void;
    watchlistCount: number;
    onOpenGuide: () => void;
}

export default function TabMenu({ activeTab, onTabChange, watchlistCount, onOpenGuide }: TabMenuProps) {
    const navigate = useNavigate();

    const handleChange = (event: React.SyntheticEvent, newValue: number) => {
        onTabChange(newValue);
        if (newValue === 0) {
            navigate('/');
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    return (
        <Box
            sx={{
                width: '100%',
                borderBottom: 1,
                borderColor: 'divider',
                mb: 2,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 1,
            }}
        >
            <Tabs
                value={activeTab}
                onChange={handleChange}
                variant="scrollable"
                scrollButtons="auto"
                aria-label="navigation tabs"
                sx={{
                    '& .MuiTabs-indicator': {
                        backgroundColor: 'red',
                    },
                }}
            >
                <Tab
                    icon={<HomeIcon />}
                    label="All"
                    onClick={() => {
                        onTabChange(0);
                        navigate('/');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    sx={{ color: 'red', '&.Mui-selected': { color: 'red', fontWeight: 'bold' } }}
                />
                <Tab
                    icon={<MovieIcon />}
                    label="Movies"
                    sx={{ color: 'red', '&.Mui-selected': { color: 'red', fontWeight: 'bold' } }}
                />
                <Tab
                    icon={<LiveTvIcon />}
                    label="Series"
                    sx={{ color: 'red', '&.Mui-selected': { color: 'red', fontWeight: 'bold' } }}
                />
                <Tab
                    icon={
                        <Badge badgeContent={watchlistCount} color="error">
                            <FavoriteIcon />
                        </Badge>
                    }
                    label="Watchlist"
                    sx={{ color: 'red', '&.Mui-selected': { color: 'red', fontWeight: 'bold' } }}
                />
                <Tab
                    icon={<BarChartIcon />}
                    label="My Stats"
                    sx={{ color: 'red', '&.Mui-selected': { color: 'red', fontWeight: 'bold' } }}
                />
                <Tab
                    icon={<AutoAwesomeIcon />}
                    label="Coming Soon"
                    sx={{ color: 'red', '&.Mui-selected': { color: 'red', fontWeight: 'bold' } }}
                />
            </Tabs>

            <Button
                variant="outlined"
                color="error"
                size="small"
                onClick={onOpenGuide}
                sx={{ mx: 1, borderRadius: 2, fontWeight: 'bold' }}
            >
                ❓ איך זה עובד?
            </Button>
        </Box>
    );
}
