import Card from '@mui/material/Card';
import CardActions from '@mui/material/CardActions';
import CardContent from '@mui/material/CardContent';
import CardMedia from '@mui/material/CardMedia';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Rush from '../Images/Rush.jpg'

function CradSeries() {
    return (
        <>
            <Card sx={{ maxWidth: 250, }}>
                <CardMedia
                    sx={{ height: 250 }}
                    image={Rush}
                    title="green iguana"
                />
                <CardContent>
                    <Typography gutterBottom variant="h6" component="div">
                        Lizard
                    </Typography>
                    <Typography variant="body1" sx={{ color: 'text.secondary' }}>
                        Lizards are a widespread group of squamate reptiles, with over 6,000
                        species, ranging across all continents except Antarctica
                    </Typography>
                </CardContent>
                <CardActions>
                    <Button size="small">Share</Button>
                    <Button size="small">Learn More</Button>
                </CardActions>
            </Card>
        </>
    );
}

export default CradSeries;