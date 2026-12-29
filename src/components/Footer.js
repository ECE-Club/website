import React from 'react';
import { Instagram, SmartToy, Mail } from '@mui/icons-material';
import { BottomNavigation, BottomNavigationAction, Paper } from '@mui/material';
import { CLUB_EMAIL, DISCORD_URL, INSTAGRAM_URL } from '../config';

const iconStyle = { fontSize: "5vh", fill: "white" };
const newTab = { target: "_blank", rel: "noopener noreferrer" };

function Footer() {
    return (
        <div>
            <Paper sx={{ height: "55px", position: 'fixed', bottom: 0, left: 0, right: 0 }} elevation={10} >
                <BottomNavigation style={{ background: '#152a51' }}>
                    <BottomNavigationAction component="a" href={INSTAGRAM_URL} {...newTab} aria-label="Instagram" icon={<Instagram style={iconStyle} />} />
                    <BottomNavigationAction component="a" href={DISCORD_URL} {...newTab} aria-label="Discord" icon={<SmartToy style={iconStyle} />} />
                    <BottomNavigationAction component="a" href={`mailto:${CLUB_EMAIL}`} aria-label="Email" icon={<Mail style={iconStyle} />} />
                </BottomNavigation>
            </Paper>
            <br />
        </div>
    )

}

export default Footer;
