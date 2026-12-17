import { styled } from '@mui/material/styles';
import Grid from '@mui/material/Grid';
import Paper from '@mui/material/Paper';
import Box from '@mui/material/Box';
import { Typography } from '@mui/material';
import CradSeries from './CardSeries';

const Item = styled(Paper)(({ theme }) => ({
    backgroundColor: '#fff',
    ...theme.typography.body2,
    padding: theme.spacing(1),
    textAlign: 'center',
    color: (theme.vars ?? theme).palette.text.secondary,
    ...theme.applyStyles('dark', {
        backgroundColor: '#1A2027',
    }),
}));

function Series() {
    return (
        <>
            <Box style={{ marginTop: "15px" }}>
                <Typography  gutterBottom style={{ color: 'red', fontSize: 20 }}>
                    Popolar Series
                </Typography>
            </Box>
            <Box sx={{ width: '100%' }}>
                <Grid container rowSpacing={1} columnSpacing={{ xs: 1, sm: 2, md: 3 }}>
                    <Grid size={2}>
                        <Item><CradSeries /></Item>
                    </Grid>
                    <Grid size={2}>
                        <Item><CradSeries /></Item>
                    </Grid>
                    <Grid size={2}>
                        <Item><CradSeries /></Item>
                    </Grid>
                    <Grid size={2}>
                        <Item><CradSeries /></Item>
                    </Grid>
                    <Grid size={2}>
                        <Item><CradSeries /></Item>
                    </Grid>
                    <Grid size={2}>
                        <Item><CradSeries /></Item>
                    </Grid>
                </Grid>
            </Box>

        </>
    );
}

export default Series;