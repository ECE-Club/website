import React from 'react';
import { Routes, Route, Navigate, Outlet } from "react-router-dom";
import { Box } from '@mui/material';
import Navbar, { HEADER_HEIGHT } from './components/Navbar';
import circuitBackground from './lib/circuitBackground';
import TimeUp from './components/TimeUp';
import ScrollToTop from './components/ScrollToTop';
import PageViews from './components/PageViews';
import NotFound from './pages/NotFound';
import Home from './pages/Home';
import MeetTheTeam from './pages/MeetTheTeam';
import ContactUs from './pages/ContactUs'
import Resources from './pages/Resources'
import Footer from './components/Footer';
import Events from './pages/Events';
import PartyPage from './pages/PartyPage';
import Articles from './pages/Articles';
import Lockers from './pages/Lockers';
import Merch from './pages/Merch';
import Puzzles from './pages/Puzzles';
import TerminalPage from './pages/TerminalPage';
import Buy from './pages/Buy';
import Order from './pages/Order';
import Ticket from './pages/Ticket';
import Rsvp from './pages/Rsvp';
import { DANCE, IRON_RING } from './lib/parties';

// The header, footer and circuit background of every page except the checkout ones
function SiteLayout() {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Navbar />
      <Box component="main" sx={{ ...circuitBackground, flexGrow: 1, pt: `${HEADER_HEIGHT}px` }}>
        <TimeUp />
        <Outlet />
      </Box>
      <Footer />
    </Box>
  );
}

function Main() {

  return (
    <>
      <ScrollToTop />
      <Routes>
        {/* The checkout pages are white, with their own header and footer */}
        <Route path="buy/:slug" element={<Buy />} />
        <Route path="rsvp" element={<Rsvp />} />
        <Route path="rsvp/:slug" element={<Rsvp />} />
        <Route path="order" element={<Order />} />
        <Route path="ticket" element={<Ticket />} />
        <Route element={<SiteLayout />}>
      <Route path="/" element={<Home />} />
      {/* Google lists the homepage at this address */}
      <Route path="index.html" element={<Navigate to="/" replace />} />
      <Route path="aboutus" element={<Navigate to="/" replace />} />
      <Route path="meettheteam" element={<MeetTheTeam />} />
      <Route path="academics" element={<Navigate to="/resources" replace />} />
      <Route path="contactus" element={<ContactUs />} />
      <Route path="resources" element={<Resources />} />
      <Route path="eventsandmentorship" element={<Navigate to="/events" replace />} />
      <Route path="events" element={<Events />} />
      <Route path="dinnerdance" element={<PartyPage key="dance" party={DANCE} />} />
      <Route path="ironring" element={<PartyPage key="ring" party={IRON_RING} />} />
      <Route path="dinnerdance2t3" element={<Navigate to="/dinnerdance" replace />} />
      <Route path="articles" element={<Articles />} />
      <Route path="lockers" element={<Lockers />} />
      <Route path="merch" element={<Merch />} />
      <Route path="puzzles" element={<Puzzles />} />
      <Route path="terminal" element={<TerminalPage />} />
      <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
      <PageViews />
    </>
  );

}

export default Main;
