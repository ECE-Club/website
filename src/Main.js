import React from 'react';
import { Routes, Route, Navigate } from "react-router-dom";
import { Box } from '@mui/material';
import Navbar, { HEADER_HEIGHT } from './components/Navbar';
import circuitBackground from './lib/circuitBackground';
import ScrollToTop from './components/ScrollToTop';
import NotFound from './pages/NotFound';
import Home from './pages/Home';
import MeetTheTeam from './pages/MeetTheTeam';
import ContactUs from './pages/ContactUs'
import Resources from './pages/Resources'
import Footer from './components/Footer';
import Events from './pages/Events';
import DinnerDancePage from './pages/DinnerDancePage';
import Articles from './pages/Articles';
import Merch from './pages/Merch';
import Puzzles from './pages/Puzzles';
import TerminalPage from './pages/TerminalPage';

function Main() {

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <ScrollToTop />
      <Navbar />
      <Box component="main" sx={{ ...circuitBackground, flexGrow: 1, pt: `${HEADER_HEIGHT}px` }}>
        <Routes>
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
          <Route path="dinnerdance" element={<DinnerDancePage />} />
          <Route path="dinnerdance2t3" element={<Navigate to="/dinnerdance" replace />} />
          <Route path="articles" element={<Articles />} />
          <Route path="merch" element={<Merch />} />
          <Route path="puzzles" element={<Puzzles />} />
          <Route path="terminal" element={<TerminalPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Box>
      <Footer />
    </Box>
  );

}

export default Main;
