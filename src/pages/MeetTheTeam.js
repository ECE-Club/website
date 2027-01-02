import React from 'react';
import Grid2 from '@mui/material/Unstable_Grid2';
import Note from '../components/Note';
import Page from '../components/Page';
import { TraceItem } from '../components/Trace';
import TeamCard from '../components/TeamCard.js';
import useSheet from '../hooks/useSheet';
import { TEAM_SHEET_URL, TEAM_LABEL, PHOTO_DIR } from '../config';

// matches current img naming convention (webp files)
const photoFile = (first, last) =>
  `${first}${last}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9]/g, '') + '.webp';

const toMember = (row) => {
  const first = (row['First Name'] || '').trim();
  const last = (row['Last Name'] || '').trim();
  const email = (row['UofT Email'] || '').trim();
  const discord = (row['Discord'] || '').trim();
  const linkedin = (row['LinkedIn'] || '').trim();

  return {
    picture: PHOTO_DIR + photoFile(first, last),
    name: `${first} ${last}`.trim(),
    role: (row['Current Role'] || '').trim(),
    year: (row['Year'] || '').trim(),
    contact: [
      email && `E-mail: ${email}`,
      discord && `Discord: ${discord}`,
      linkedin && `LinkedIn: ${linkedin}`,
    ].filter(Boolean),
  };
};

function MeetTheTeam() {
  const { rows, loading, error } = useSheet(TEAM_SHEET_URL);

  const members = rows
    .filter((row) => (row['First Name'] || '').trim())
    .map(toMember);

  const TeamElements = members.map((member, index) => (
    <Grid2 key={index}>
      <TeamCard
        picture={member.picture}
        name={member.name}
        role={member.role}
        year={member.year}
        contact={member.contact}
      />
    </Grid2>
  ));

  return (
    <Page title="Meet the Team" intro={`The ${TEAM_LABEL} team. More like a family than a team!`}
      description="The students who run the ECE Club at the University of Toronto this year.">
      {loading && <Note>Loading the team...</Note>}
      {error && <Note>Couldn't load the team right now. Please try again later.</Note>}
      <TraceItem wide>
        <Grid2 container spacing={2} sx={{ justifyContent: { xs: 'center', sm: 'flex-start' } }}>{TeamElements}</Grid2>
      </TraceItem>
    </Page>
  );
}

export default MeetTheTeam;
