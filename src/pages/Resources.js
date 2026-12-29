import React from 'react';
import { Box, Typography } from '@mui/material';
import Page from '../components/Page';
import ExternalLink from '../components/ExternalLink';
import { TraceItem } from '../components/Trace';
import { useClubContent } from '../hooks/useSiteContent';
import { isShown, safeLink } from '../lib/drive';
import { itemTitle, paragraph, textLink } from '../theme';

function Resources() {
  const { rows } = useClubContent('Resources');
  const resources = rows.filter((row) => isShown(row) && safeLink(row.Link));

  return (
    <Page title="Resources" intro="Important documents and links that we would like you to see."
      description="Useful links and documents for ECE students at the University of Toronto, including the club's constitution.">
      {resources.map(({ Title, Link, Description }) => (
        <TraceItem key={Title}>
          <Typography component="h2" sx={itemTitle}>
            <Box component={ExternalLink} href={safeLink(Link)} sx={{ ...textLink, fontFamily: 'inherit' }}>{Title}</Box>
          </Typography>
          <Typography sx={{ ...paragraph, mt: 0.5 }}>{Description}</Typography>
        </TraceItem>
      ))}
    </Page>
  );
}

export default Resources;
