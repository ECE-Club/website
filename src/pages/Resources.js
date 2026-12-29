import React from 'react';
import { Box, Typography } from '@mui/material';
import Page from '../components/Page';
import Card from '../components/Card';
import ExternalLink from '../components/ExternalLink';
import { TEXT, MUTED, display, body } from '../theme';

const resources = [
    {
        title: 'Our Constitution',
        link: 'https://docs.google.com/document/d/1h27XJJgVn1BLEZBKAUW7nLJZCLxkLktilktKQ-Bmlx4/',
        info: 'The Constitution of the University of Toronto Electrical and Computer Engineering Undergraduate Club. '
            + 'Serving as our main governing document. Click here to hear about the specifics of our purpose, '
            + 'our responsibilities, and our general operation.',
    },
    {
        title: 'Skule Courses',
        link: 'https://courses.skule.ca/',
        info: 'The Skule Courses website managed by the University of Toronto Engineering Society. '
            + 'An archive of U of T Engineering courses, with past midterms, exams, notes, syllabi, and more.',
    },
];

function Resources() {
    return (
        <Page kicker="// RESOURCES" title="Resources" intro="Important documents and links that we would like you to see.">
            <Box sx={{ display: 'grid', gap: 2.5 }}>
                {resources.map(({ title, link, info }, i) => (
                    <Card key={title} component={ExternalLink} href={link} sx={{ display: 'block', p: 3, textDecoration: 'none', overflowWrap: 'anywhere' }}>
                        <Typography component="h2" sx={{ ...display, color: TEXT, fontWeight: 700, fontSize: 22 }}>
                            {i + 1}. {title}
                        </Typography>
                        <Typography sx={{ ...body, color: MUTED, mt: 1, lineHeight: 1.6 }}>{info}</Typography>
                    </Card>
                ))}
            </Box>
        </Page>
    );
}

export default Resources;
