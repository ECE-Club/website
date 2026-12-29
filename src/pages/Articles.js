import React from 'react';
import { Box, Typography } from '@mui/material';
import { ArrowForward } from '@mui/icons-material';
import Page from '../components/Page';
import Card from '../components/Card';
import ExternalLink from '../components/ExternalLink';
import articles from '../data/articles';
import { CYAN, TEXT, MUTED, display, body } from '../theme';

function Articles() {
    return (
        <Page
            kicker="// ARTICLES"
            title="Articles"
            intro="Explore a diverse collection of articles to help you thrive academically and socially"
        >
            <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))' }}>
                {articles.map((article) => (
                    <Card
                        key={article.id}
                        component={ExternalLink}
                        href={article.link}
                        sx={{ display: 'flex', flexDirection: 'column', textDecoration: 'none' }}
                    >
                        <Box component="img" src={article.image} alt="" sx={{
                            width: '100%', height: 180, objectFit: 'cover', objectPosition: 'center 23%',
                            borderTopLeftRadius: 'inherit', borderTopRightRadius: 'inherit',
                        }} />
                        <Box sx={{ p: 3, display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
                            <Typography component="h2" sx={{ ...display, color: TEXT, fontWeight: 700, fontSize: 22 }}>
                                {article.title}
                            </Typography>
                            <Typography sx={{ ...body, color: MUTED, mt: 1, lineHeight: 1.6 }}>{article.description}</Typography>
                            <Box sx={{ ...body, color: CYAN, fontWeight: 600, display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 0.5, mt: 'auto', pt: 2 }}>
                                Read More <ArrowForward sx={{ fontSize: 18 }} />
                            </Box>
                        </Box>
                    </Card>
                ))}
            </Box>
        </Page>
    );
}

export default Articles;
