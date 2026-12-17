import { styled } from '@mui/material/styles';
import Grid from '@mui/material/Grid';
import Paper from '@mui/material/Paper';
import Box from '@mui/material/Box';
import { Typography } from '@mui/material';
import CradMovies from './CardMovies';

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

function Movies() {
    return (

        <>
            <Box style={{ marginTop: "15px" }}>
                <Typography gutterBottom style={{ color: 'red', fontSize: 20 }}>
                    Poplar Movies
                </Typography>
                <Box sx={{ width: '100%' }}>
                    <Grid container rowSpacing={1} columnSpacing={{ xs: 1, sm: 2, md: 3 }}>
                        <Grid size={2}>
                            <Item><CradMovies /></Item>
                        </Grid>
                        <Grid size={2}>
                            <Item><CradMovies /></Item>
                        </Grid>
                        <Grid size={2}>
                            <Item><CradMovies /></Item>
                        </Grid>
                        <Grid size={2}>
                            <Item><CradMovies /></Item>
                        </Grid>
                        <Grid size={2}>
                            <Item><CradMovies /></Item>
                        </Grid>
                        <Grid size={2}>
                            <Item><CradMovies /></Item>
                        </Grid>
                    </Grid>
                </Box>
            </Box>

        </>
    );
}

export default Movies;