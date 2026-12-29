import React from 'react';
import { Instagram, SmartToy, Mail } from '@mui/icons-material';
import { BottomNavigation, BottomNavigationAction, Paper } from '@mui/material';
import { useLinks } from '../hooks/useSiteContent';
import { safeLink } from '../lib/drive';

const iconStyle = { fontSize: 36, fill: "white" };
const newTab = { target: "_blank", rel: "noopener noreferrer" };

function Footer() {
    const { instagram, discord, email } = useLinks();

    return (
        <div>
            <Paper sx={{ height: "55px", position: 'fixed', bottom: 0, left: 0, right: 0 }} elevation={10} >
                <BottomNavigation style={{ background: '#152a51' }}>
                    <BottomNavigationAction component="a" href={safeLink(instagram)} {...newTab} aria-label="Instagram" icon={<Instagram style={iconStyle} />} />
                    <BottomNavigationAction component="a" href={safeLink(discord)} {...newTab} aria-label="Discord" icon={<SmartToy style={iconStyle} />} />
                    <BottomNavigationAction component="a" href={safeLink(`mailto:${email}`)} aria-label="Email" icon={<Mail style={iconStyle} />} />
                </BottomNavigation>
            </Paper>
            <br />
        </div>
    )

}

export default Footer;
