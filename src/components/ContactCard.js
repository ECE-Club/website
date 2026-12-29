import React from 'react';
import { Box, Typography } from '@mui/material';
import Card from './Card';
import ExternalLink from './ExternalLink';
import { CYAN, TEXT, MUTED, display, body, mono } from '../theme';

function ContactCard({ icon, name, link, at, info }) {
    return (
        <Card component={ExternalLink} href={link} sx={{ display: 'block', p: 3, textDecoration: 'none', overflowWrap: 'anywhere' }}>
            <Box sx={{ color: CYAN, '& svg': { fontSize: 44 } }}>{icon}</Box>
            <Typography component="h2" sx={{ ...display, color: TEXT, fontWeight: 700, fontSize: 22, mt: 1.5 }}>{name}</Typography>
            <Typography sx={{ ...mono, color: CYAN, fontSize: 14, mt: 0.5 }}>{at}</Typography>
            <Typography sx={{ ...body, color: MUTED, mt: 1.5, lineHeight: 1.6 }}>{info}</Typography>
        </Card>
    );
}

export default ContactCard;
