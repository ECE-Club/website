import React from 'react';
import { Box, Typography } from '@mui/material';
import Page from '../components/Page';
import ExternalLink from '../components/ExternalLink';
import Note, { emptyNote } from '../components/Note';
import { TraceItem } from '../components/Trace';
import { useYearContent } from '../hooks/useSiteContent';
import { isShown, pictures, safeLink } from '../lib/drive';
import { itemTitle, paragraph, textLink } from '../theme';

function Articles() {
  const { rows, status } = useYearContent('Articles');
  const articles = rows.filter((row) => isShown(row) && safeLink(row.Link));

  return (
    <Page title="Articles" intro="Articles to help you thrive academically and socially.">
      {articles.length === 0 && <Note>{emptyNote(status, 'articles')}</Note>}
      {articles.map((article) => (
        <TraceItem key={article.Link}>
          <Typography component="h2" sx={itemTitle}>
            <Box component={ExternalLink} href={safeLink(article.Link)} sx={{ ...textLink, fontFamily: 'inherit' }}>{article.Title}</Box>
          </Typography>
          <Typography sx={{ ...paragraph, mt: 0.5 }}>{article.Description}</Typography>
          {pictures(article.Image).slice(0, 1).map((src) => (
            <Box key={src} component="img" src={src} alt="" loading="lazy" sx={{
              display: 'block', width: '100%', maxWidth: 480, height: 240, objectFit: 'cover', objectPosition: 'center 23%', borderRadius: '4px', mt: 2,
            }} />
          ))}
        </TraceItem>
      ))}
    </Page>
  );
}

export default Articles;
