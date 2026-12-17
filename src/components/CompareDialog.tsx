import React, { useState } from 'react';
import {
    Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField,
    Box, Typography, Table, TableBody, TableCell, TableHead, TableRow,
    Paper, CircularProgress, Alert, Chip, Stack
} from '@mui/material';
import BalanceIcon from '@mui/icons-material/Balance';
import { WatchmodeItem } from '../pages/Homepage';
import { API_BASE_URL } from '../config';

interface CompareDialogProps {
    open: boolean;
    onClose: () => void;
    watchlist: WatchmodeItem[];
    onSelectTitle: (englishTitle: string) => void;
}

export default function CompareDialog({ open, onClose, watchlist, onSelectTitle }: CompareDialogProps) {
    const [titleA, setTitleA] = useState('');
    const [titleB, setTitleB] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [data, setData] = useState<any>(null);

    const handleCompare = async () => {
        if (!titleA.trim() || !titleB.trim()) return;
        setLoading(true);
        setError(null);
        try {
            const res = await fetch(`${API_BASE_URL}/api/compare`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ titleA, titleB }),
            });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error || 'שגיאה בהשוואה');
            setData(json);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth dir="rtl">
            <DialogTitle sx={{ fontWeight: 'bold', color: '#d32f2f', display: 'flex', alignItems: 'center', gap: 1 }}>
                <BalanceIcon /> השוואה חכמה ראש בראש
            </DialogTitle>
            <DialogContent dividers>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2 }}>
                    <Box sx={{ flex: 1 }}>
                        <TextField
                            label="סרט / סדרה א' (למשל: Inception)"
                            fullWidth
                            size="small"
                            value={titleA}
                            onChange={(e) => setTitleA(e.target.value)}
                        />
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}>
                            {watchlist.slice(0, 3).map((w) => (
                                <Chip key={`ca - ${w.id}`} label={w.name} size="small" onClick={() => setTitleA(w.name)} />
                            ))}
                        </Box>
                    </Box>
                    <Box sx={{ flex: 1 }}>
                        <TextField
                            label="סרט / סדרה ב' (למשל: Interstellar)"
                            fullWidth
                            size="small"
                            value={titleB}
                            onChange={(e) => setTitleB(e.target.value)}
                        />
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}>
                            {watchlist.slice(0, 3).map((w) => (
                                <Chip key={`cb - ${w.id}`} label={w.name} size="small" onClick={() => setTitleB(w.name)} />
                            ))}
                        </Box>
                    </Box>
                </Stack>

                <Button
                    variant="contained"
                    color="error"
                    fullWidth
                    onClick={handleCompare}
                    disabled={loading || !titleA.trim() || !titleB.trim()}
                    startIcon={loading ? <CircularProgress size={18} color="inherit" /> : <BalanceIcon />}
                    sx={{ fontWeight: 'bold', mb: 2 }}
                >
                    {loading ? 'מנתח ומשווה בין השניים...' : 'השווה ראש בראש!'}
                </Button>

                {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

                {data && (
                    <Box>
                        <Paper variant="outlined" sx={{ overflowX: 'auto', mb: 2 }}>
                            <Table size="small">
                                <TableHead sx={{ backgroundColor: '#f5f5f5' }}>
                                    <TableRow>
                                        <TableCell align="right" sx={{ fontWeight: 'bold' }}>קריטריון</TableCell>
                                        <TableCell align="right" sx={{ fontWeight: 'bold', color: '#d32f2f' }}>{data.titleAName}</TableCell>
                                        <TableCell align="right" sx={{ fontWeight: 'bold', color: '#1976d2' }}>{data.titleBName}</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {(data.rows || []).map((row: any, i: number) => (
                                        <TableRow key={i}>
                                            <TableCell align="right" sx={{ fontWeight: 'bold' }}>{row.criterion}</TableCell>
                                            <TableCell align="right">{row.valueA}</TableCell>
                                            <TableCell align="right">{row.valueB}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </Paper>

                        <Alert severity="info" sx={{ mb: 2, fontWeight: 'bold' }}>
                            💡 פסק הדין: {data.verdict}
                        </Alert>

                        <Stack direction="row" spacing={2} sx={{ justifyContent: 'center' }}>
                            <Button variant="contained" color="error" onClick={() => { onSelectTitle(titleA); onClose(); }}>
                                חפש את {titleA}
                            </Button>
                            <Button variant="contained" color="primary" onClick={() => { onSelectTitle(titleB); onClose(); }}>
                                חפש את {titleB}
                            </Button>
                        </Stack>
                    </Box>
                )}
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose}>סגור</Button>
            </DialogActions>
        </Dialog>
    );
}
