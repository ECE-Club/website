import React from 'react';
import { Link } from 'react-router-dom';
import { Box, Button } from '@mui/material';
import Page from '../components/Page';
import { CYAN, primaryBtn, ghostBtn } from '../theme';

// MUI buttons have no outline of their own for keyboard users
const focusRing = { '&.Mui-focusVisible': { outline: `2px solid ${CYAN}`, outlineOffset: 2 } };

function NotFound() {
    return (
        <Page kicker="// 404" title="Page not found" intro="There is nothing at this address." hidden>
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <Button component={Link} to="/" sx={{ ...primaryBtn, ...focusRing }}>Home</Button>
                <Button component={Link} to="/events" sx={{ ...ghostBtn, ...focusRing }}>Events</Button>
            </Box>
        </Page>
    );
}

export default NotFound;
