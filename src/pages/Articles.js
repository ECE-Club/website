import React from 'react';
import { Box, Typography } from '@mui/material';
import { ArrowForward } from '@mui/icons-material';
import Page from '../components/Page';
import Card from '../components/Card';
import ExternalLink from '../components/ExternalLink';
import Note, { emptyNote } from '../components/Note';
import { useYearContent } from '../hooks/useSiteContent';
import { isShown, pictures, safeLink } from '../lib/drive';
import { CYAN, TEXT, MUTED, display, body } from '../theme';

function Articles() {
    const { rows, status } = useYearContent('Articles');
    const articles = rows.filter((row) => isShown(row) && safeLink(row.Link));

    return (
        <Page
            kicker="// ARTICLES"
            title="Articles"
            intro="Explore a diverse collection of articles to help you thrive academically and socially"
        >
            {articles.length === 0 && <Note>{emptyNote(status, 'articles')}</Note>}
            <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))' }}>
                {articles.map((article) => (
                    <Card
                        key={article.Link}
                        component={ExternalLink}
                        href={safeLink(article.Link)}
                        sx={{ display: 'flex', flexDirection: 'column', textDecoration: 'none' }}
                    >
                        {pictures(article.Image).slice(0, 1).map((src) => (
                            <Box key={src} component="img" src={src} alt="" sx={{
                                width: '100%', height: 180, objectFit: 'cover', objectPosition: 'center 23%',
                                borderTopLeftRadius: 'inherit', borderTopRightRadius: 'inherit',
                            }} />
                        ))}
                        <Box sx={{ p: 3, display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
                            <Typography component="h2" sx={{ ...display, color: TEXT, fontWeight: 700, fontSize: 22 }}>
                                {article.Title}
                            </Typography>
                            <Typography sx={{ ...body, color: MUTED, mt: 1, lineHeight: 1.6 }}>{article.Description}</Typography>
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
