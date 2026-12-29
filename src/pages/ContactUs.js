import React from 'react';
import { Box } from '@mui/material';
import { Instagram, SmartToy, Mail, Link } from '@mui/icons-material';
import Page from '../components/Page';
import ContactCard from '../components/ContactCard';
import { useLinks } from '../hooks/useSiteContent';
import { safeLink } from '../lib/drive';

// "https://linktr.ee/ece__club" is shown as "@ece__club"
const handle = (link) => `@${link.split(/[?#]/)[0].split('/').filter(Boolean).pop() ?? ''}`;

function ContactUs() {
    const links = useLinks();
    const instagram = safeLink(links.instagram);
    const linktree = safeLink(links.linktree);

    return (
        <Page kicker="// CONTACT US" title="Contact Us" intro="The best ways to get in touch."
            description="How to reach the ECE Club at the University of Toronto.">
            <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 230px), 1fr))' }}>
                <ContactCard
                    icon={<Instagram />}
                    name="Instagram"
                    link={instagram}
                    at={handle(instagram)}
                    info="Announcements, promotions, and more. DMs always open."
                />
                <ContactCard
                    icon={<SmartToy />}
                    name="Discord"
                    link={safeLink(links.discord)}
                    at="ECE Club"
                    info="Our community. Join here for everything ECE Club."
                />
                <ContactCard
                    icon={<Mail />}
                    name="E-mail"
                    link={safeLink(`mailto:${links.email}`)}
                    at={links.email}
                    info="Reach out here for formal inquiries. Fast replies."
                />
                <ContactCard
                    icon={<Link />}
                    name="Linktree"
                    link={linktree}
                    at={handle(linktree)}
                    info="All of the links and resources you need in one place."
                />
            </Box>
        </Page>
    );
}

export default ContactUs;
