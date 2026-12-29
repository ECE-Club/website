import React from 'react';
import { Typography } from '@mui/material';
import Grid2 from '@mui/material/Unstable_Grid2';
import { Card } from '@mui/material';
import { CardContent } from '@mui/material';

function ContactCard(props) {

    const newTab = props.link.startsWith('https:')
        ? { target: '_blank', rel: 'noopener noreferrer' }
        : {};

    return (
        <Grid2>
            <Card component="a" href={props.link} {...newTab} variant="outlined" sx={{ display: "block", textDecoration: "none", borderRadius: "20px", background: "white" }}> 
                <CardContent>
                    <Grid2 
                        direction="column"
                        alignItems="center" 
                        container 
                        spacing={0.7}
                    >
                        <Grid2 item>
                            {props.icon}
                        </Grid2> 
                        <Grid2 item>  
                            <Typography sx={{ color: "#152a51", margin: "auto", fontStyle: "italic"}} variant="h6">
                                {props.name}
                            </Typography>
                        </Grid2>
                        <Grid2 item>
                            <Typography sx={{ color: "#152a51", margin: "auto" }} variant="p">
                                {props.at}
                            </Typography>
                        </Grid2>
                        <Grid2 item sx={{width: "190px", textAlign: "center"}} alignItems="center">
                            <Typography align="center" sx={{ fontSize: 18 }} variant="p" color="#152a51">
                                {props.info}
                            </Typography> 
                        </Grid2>
                    </Grid2>
                </CardContent>
            </Card>
        </Grid2>
    )

}

export default ContactCard;