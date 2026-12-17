import React from 'react';
import {
    Paper,
    BottomNavigation,
    BottomNavigationAction,
    Badge
} from '@mui/material';
import HomeIcon from '@mui/icons-material/Home';
import MovieIcon from '@mui/icons-material/Movie';
import TvIcon from '@mui/icons-material/Tv';
import FavoriteIcon from '@mui/icons-material/Favorite';
import BarChartIcon from '@mui/icons-material/BarChart';
import RocketLaunchIcon from '@mui/icons-material/RocketLaunch';

interface MobileBottomNavProps {
    activeTab: number;
    onTabChange: (newTab: number) => void;
    watchlistCount: number;
}

export default function MobileBottomNav({ activeTab, onTabChange, watchlistCount }: MobileBottomNavProps) {
    return (
        <Paper
            elevation={10}
            sx={{
                position: 'fixed',
                bottom: 0,
                left: 0,
                right: 0,
                zIndex: 1400,
                display: { xs: 'block', md: 'none' },
                borderTop: '2px solid #d32f2f',
                bgcolor: 'background.paper',
            }}
        >
            <BottomNavigation
                showLabels
                value={activeTab}
                onChange={(_, newValue) => {
                    onTabChange(newValue);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                sx={{
                    height: 64,
                    '& .MuiBottomNavigationAction-root': {
                        minWidth: 0,
                        px: 0.5,
                    },
                }}
            >
                <BottomNavigationAction label="ראשי" icon={<HomeIcon />} />
                <BottomNavigationAction label="סרטים" icon={<MovieIcon />} />
                <BottomNavigationAction label="סדרות" icon={<TvIcon />} />
                <BottomNavigationAction
                    label="מועדפים"
                    icon={
                        <Badge badgeContent={watchlistCount} color="error">
                            <FavoriteIcon />
                        </Badge>
                    }
                />
                <BottomNavigationAction label="סטטיסטיקה" icon={<BarChartIcon />} />
                <BottomNavigationAction label="בקרוב" icon={<RocketLaunchIcon />} />
            </BottomNavigation>
        </Paper>
    );
}
