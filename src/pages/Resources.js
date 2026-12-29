import React from 'react';
import { Box, Typography } from '@mui/material';
import Page from '../components/Page';
import Card from '../components/Card';
import ExternalLink from '../components/ExternalLink';
import { useClubContent } from '../hooks/useSiteContent';
import { isShown, safeLink } from '../lib/drive';
import { TEXT, MUTED, display, body } from '../theme';

function Resources() {
    const { rows } = useClubContent('Resources');
    const resources = rows.filter((row) => isShown(row) && safeLink(row.Link));

    return (
        <Page kicker="// RESOURCES" title="Resources" intro="Important documents and links that we would like you to see."
            description="Useful links and documents for ECE students at the University of Toronto, including the club's constitution.">
            <Box sx={{ display: 'grid', gap: 2.5 }}>
                {resources.map(({ Title, Link, Description }, i) => (
                    <Card key={Title} component={ExternalLink} href={safeLink(Link)} sx={{ display: 'block', p: 3, textDecoration: 'none', overflowWrap: 'anywhere' }}>
                        <Typography component="h2" sx={{ ...display, color: TEXT, fontWeight: 700, fontSize: 22 }}>
                            {i + 1}. {Title}
                        </Typography>
                        <Typography sx={{ ...body, color: MUTED, mt: 1, lineHeight: 1.6 }}>{Description}</Typography>
                    </Card>
                ))}
            </Box>
        </Page>
    );
}

export default Resources;
