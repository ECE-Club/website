import React from 'react';
import { Box } from '@mui/material';
import { Instagram, SmartToy, Mail, Link } from '@mui/icons-material';
import Page from '../components/Page';
import ContactCard from '../components/ContactCard';
import { CLUB_EMAIL, DISCORD_URL, INSTAGRAM_URL } from '../config';

function ContactUs() {
    return (
        <Page kicker="// CONTACT US" title="Contact Us" intro="The best ways to get in touch.">
            <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 230px), 1fr))' }}>
                <ContactCard
                    icon={<Instagram />}
                    name="Instagram"
                    link={INSTAGRAM_URL}
                    at="@ece__club"
                    info="Announcements, promotions, and more. DMs always open."
                />
                <ContactCard
                    icon={<SmartToy />}
                    name="Discord"
                    link={DISCORD_URL}
                    at="ECE Club"
                    info="Our community. Join here for everything ECE Club."
                />
                <ContactCard
                    icon={<Mail />}
                    name="E-mail"
                    link={`mailto:${CLUB_EMAIL}`}
                    at={CLUB_EMAIL}
                    info="Reach out here for formal inquiries. Fast replies."
                />
                <ContactCard
                    icon={<Link />}
                    name="Linktree"
                    link="https://linktr.ee/ece__club"
                    at="@ece__club"
                    info="All of the links and resources you need in one place."
                />
            </Box>
        </Page>
    );
}

export default ContactUs;
