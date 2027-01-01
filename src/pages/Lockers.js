import React from 'react';
import { Link } from 'react-router-dom';
import { Box, Button, Container, Typography } from '@mui/material';
import useAnswer from '../components/checkout/useAnswer';
import { price, shownPrice } from '../components/checkout/Choose';
import ExternalLink from '../components/ExternalLink';
import usePageInfo from '../hooks/usePageInfo';
import { PAY_EMAIL } from '../config';
import { AMBER, CYAN, INK, LINE, MUTED, NAVY, TEXT, body, itemTitle, pageTitle, paragraph, primaryBtn, sectionTitle } from '../theme';

// Used until the sale called lockers is open in the order Sheet
const FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSenDPAjGCOOPy8TbTpx9dK07GfpVOmm2aXSMt0S8NNXw6TiFQ/viewform';

const STEPS = [
  ['Choose your semesters', 'Fall, Winter or both. Once January starts, only Winter is left. The two semesters run from September 3 to April 28.'],
  ['Pay online', 'Order with your U of T email, UTORid and student number, and pay by e-transfer.'],
  ['Get your locker number', 'We give you a free locker and email its number once your payment arrives.'],
  ['Put your lock on it', 'Bring your own lock. We do not keep the combination or a key.'],
];
const RULES = [
  'Each locker is rented to one person, in their name.',
  'Use only the locker you were given.',
  'If you lock yourself out, we have to cut the lock.',
  'The club is not responsible for lost or stolen items.',
  'Empty the locker and take your lock off when your rental ends.',
];
const CLOSED = { sold_out: 'Every locker is taken right now. Unpaid orders go back on sale, so check again.', early: 'Lockers are rented for Fall and Winter only. Rentals open again on September 3.' };
const big = { ...primaryBtn, fontSize: 18, py: 1.5, mt: 2.5, borderRadius: '10px' };

function Rent() {
  const { answer } = useAnswer('sale', 'slug', 'lockers');
  if (!answer) return <Typography sx={{ ...paragraph, mt: 2 }}>Checking which lockers are free...</Typography>;
  if (answer.reason === 'not_found') {
    return (
      <>
        <Typography sx={{ ...paragraph, mt: 2 }}>Online checkout is coming soon. Until then, sign up with the form.</Typography>
        <Button fullWidth component="a" href={FORM} target="_blank" rel="noopener noreferrer" sx={big}>Open the sign-up form</Button>
      </>
    );
  }
  if (!answer.ok) {
    return (
      <Typography component="div" sx={{ ...paragraph, mt: 2 }}>
        We could not check the lockers right now. Reload the page, or email <ExternalLink href={`mailto:${PAY_EMAIL}`} style={{ color: CYAN }}>{PAY_EMAIL}</ExternalLink>.
      </Typography>
    );
  }
  const { sale } = answer;
  return (
    <>
      <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, mt: 2, display: 'grid', gap: 1.5 }}>
        {sale.state !== 'early' && sale.items.map((item) => (
          <Box component="li" key={item.option} sx={{ p: 2, border: `1px solid ${LINE}`, borderRadius: '12px', bgcolor: NAVY }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 2 }}>
              <Typography component="h3" sx={itemTitle}>{item.option}</Typography>
              <Typography sx={{ ...body, color: AMBER, fontWeight: 600, fontSize: 20 }}>{price(shownPrice(sale, item))}</Typography>
            </Box>
            <Typography sx={{ ...paragraph, mt: 0.5, color: item.left ? TEXT : MUTED }}>{item.left ? `${item.left} left` : 'Sold out'}</Typography>
          </Box>
        ))}
      </Box>
      {sale.state === 'open'
        ? <Button fullWidth component={Link} to="/buy/lockers" sx={big}>Rent a locker</Button>
        : <Typography sx={{ ...paragraph, mt: 2 }}>{CLOSED[sale.state] || 'Rentals are paused right now. Check again soon.'}</Typography>}
    </>
  );
}

export default function Lockers() {
  usePageInfo({ title: 'ECE Lockers', description: 'Rent a locker in the ECE Common Room (BA1120) at the University of Toronto, for one semester or both.' });
  return (
    <Box sx={{ bgcolor: INK, backgroundImage: `linear-gradient(${INK}, ${NAVY} 1400px)` }}>
      <Container maxWidth="lg" sx={{ py: { xs: 4, md: 8 } }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 2, md: 4 } }}>
          <Box component="img" src="/imgs/event_icons/LockerRental.png" alt="" sx={{ width: { xs: 72, md: 120 }, flex: 'none' }} />
          <Box>
            <Typography component="h1" sx={pageTitle}>ECE Lockers</Typography>
            <Typography sx={{ ...paragraph, fontSize: 20, mt: 1 }}>Your own locker in the ECE Common Room, BA1120.</Typography>
          </Box>
        </Box>
        <Box sx={{ display: 'grid', columnGap: 7, rowGap: 5, mt: { xs: 4, md: 7 }, alignItems: 'start', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 5fr) minmax(0, 7fr)' } }}>
          <Box component="section" sx={{ bgcolor: INK, border: `1px solid ${LINE}`, borderTop: `4px solid ${AMBER}`, borderRadius: '16px', p: { xs: 2.5, md: 3.5 }, order: { md: 2 } }}>
            <Typography component="h2" sx={sectionTitle}>Rent a locker</Typography>
            <Rent />
          </Box>
          <section>
            <Typography component="h2" sx={sectionTitle}>How it works</Typography>
            <Box component="ol" sx={{ listStyle: 'none', p: 0, m: 0, mt: 2.5, display: 'grid', gap: 2.5 }}>
              {STEPS.map(([name, text], i) => (
                <Box component="li" key={name} sx={{ display: 'flex', gap: 2 }}>
                  <Box aria-hidden="true" sx={{ ...itemTitle, flex: 'none', width: 40, height: 40, borderRadius: '12px', bgcolor: `${AMBER}1f`, color: AMBER, display: 'grid', placeItems: 'center' }}>{i + 1}</Box>
                  <Box>
                    <Typography component="h3" sx={itemTitle}>{name}</Typography>
                    <Typography sx={paragraph}>{text}</Typography>
                  </Box>
                </Box>
              ))}
            </Box>
            <Typography component="h2" sx={{ ...sectionTitle, mt: 5 }}>Good to know</Typography>
            <Box component="ul" sx={{ ...paragraph, pl: 2.5, mt: 2, display: 'grid', gap: 1 }}>{RULES.map((rule) => <li key={rule}>{rule}</li>)}</Box>
          </section>
        </Box>
      </Container>
    </Box>
  );
}
