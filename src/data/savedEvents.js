// Events shown until the Drive sheets exist. Each row has the Events tab's columns, so it can be pasted there.
const event = (cells) => ({
  Title: '', Start: '', End: '', Location: '', Description: '', Link: '', 'Link Label': '',
  Image: '', Photos: '', Type: '', Show: 'yes', ...cells,
});

export const savedEvents = [
  event({
    Title: 'ECE Dinner Dance 2T7',
    Start: '2027-02-12',
    Description: 'Details coming soon.',
    Link: 'https://ece.skule.ca/dinnerdance',
    'Link Label': 'Dinner Dance page',
    Image: '/imgs/event_icons/ECEDinnerDanceVenue.png',
  }),
  event({
    Title: 'ECE Dinner Dance 2T6',
    Start: '2026-02-13',
    Location: 'Chateau Le Jardin, Woodbridge, ON',
    Description: 'We spent an unforgettable evening at Chateau Le Jardin in Woodbridge, ON on Friday, February 13th, 2026! It was an elegant night filled with delicious dining, premium drinks, live entertainment, and dancing.',
    Image: '/imgs/event_icons/ECEDinnerDanceVenue.png',
  }),
  event({
    Title: 'Ping Pong Tournament',
    Start: '2025-03-07 18:00',
    End: '2025-03-07 19:30',
    Location: 'ECE Common Room (BA1120)',
    Description: 'Midterm season got you stressed? Take a break and unwind with some friendly competition! A Ping Pong Tournament is happening AGAIN on March 7th from 6:00-7:30 PM in the ECE Common Room (BA1120).',
    Link: 'https://www.instagram.com/p/DGyMXpNPv4m/?hl=en',
    Image: '/imgs/event_icons/PingPong.png',
  }),
  event({
    Title: 'ECE Dinner Dance 2T5',
    Start: '2025-02-14',
    Location: 'Chateau Le Jardin, Woodbridge, ON',
    Description: "Mark your calendars: February 14th, 2025! This year, we're hosting our event at the stunning Chateau Le Jardin in Woodbridge, ON that can accommodate up to 400 guests. Tickets will include a 3-course meal, an open bar🥂, a DJ + music 🎶, and a photobooth to capture all the memories. Hurry before they're sold out! 💃",
    Image: '/imgs/event_icons/ECEDinnerDanceVenue.png',
  }),
  event({
    Title: 'Halloween Escape Room',
    Start: '2024-11-08',
    Location: 'ECE Common Room',
    Description: 'Ready for a Spooky Challenge? 🎃🦇 Join us for the ECE Club’s Halloween Escape Room on NOVEMBER 8th at the ECE COMMON ROOM! Gather your friends (2-6 people) and see if you can make it out in time. Register now and secure your spot! 👻',
    Link: 'https://www.instagram.com/p/DBpLPZrS1In/',
    Image: '/imgs/event_icons/HalloweenEscape.png',
  }),
  event({
    Title: 'Ping Pong Tournament',
    Start: '2024-03-19 18:10',
    Location: 'ECE Common Room (BA1120)',
    Description: 'A Ping Pong Tournament is happening AGAIN on March 19th at 6:10 PM in the ECE Common Room (BA1120). Come for some competitive fun while enjoying free pop & pizza, and battle it out for awesome ECE-themed prizes! Don’t want to miss the game? Sign up link is in our Linktree!',
    Link: 'https://www.instagram.com/p/C4jd1cePoaV/',
    Image: '/imgs/event_icons/PingPong.png',
  }),
  event({
    Title: 'ECE Iron Ring After Party',
    Start: '2024-03-02 18:30',
    Location: 'Prenup Pub (191 College St)',
    Description: 'Attention graduating ECEs! Join us for an after-party on Saturday, March 2nd, 6:30 pm at Prenup Pub (191 College St) to celebrate receiving your iron ring. Enjoy food, drinks, and fun with fellow ECEs! RSVP via the form in our linktree ASAP for venue planning. Friends are welcome to join; fill out the form too. ECEs receiving rings will have priority access to food if venue capacity is reached.',
    Link: 'https://www.instagram.com/p/C30pD-xPWIG/',
    Image: '/imgs/event_icons/PrenubPub.png',
  }),
  event({
    Title: 'ECE Department Feedback Session',
    Start: '2024-03-01 12:00',
    Location: 'ECE Common Room (BA1120)',
    Description: "Attention ECE Students! We need your feedback! Share your thoughts on the ECE program, Prof. Deepa Kundur, and the future of ECE at UofT. Join us this Friday, March 1st, 12PM at the ECE Common Room (BA1120). Free food provided by the Dean’s Office. RSVP via the link in our bio! Can't attend? Use the input box at the form's bottom to share your opinions! Your input is valuable and will shape the future of our department. Don't miss this opportunity to make your voice heard!",
    Link: 'https://www.instagram.com/p/C30hK3wP1ND/',
    Image: '/imgs/event_icons/UofTECE.png',
  }),
  event({
    Title: 'ECE Dinner Dance 2T4',
    Start: '2024-02-16',
    Location: 'Chateau Le Jardin, Woodbridge, ON',
    Description: 'Mark your calendars! ECE Dinner Dance will return on February 16th, 2024! Our venue this year is Chateau Le Jardin, a gorgeous mansion located in the heart of Woodbridge, ON, and able to accommodate up to 400 people. Dinner Dance tickets will include a 3-course meal, an open bar, a DJ + music, and transportation.',
    Image: '/imgs/event_icons/ECEDinnerDanceVenue.png',
  }),
  event({
    Title: "Valentine's Day Candy Grams",
    Start: '2024-02-14 10:00',
    End: '2024-02-14 14:00',
    Location: 'ECE common room (BA1120)',
    Description: 'This Valentine’s Day, Feb 14th, come to the ECE common room (BA1120) from 10 AM to 2 PM for a Sweet treat! We’re selling candy grams for just $2 each!! Spread some joy this Valentine’s Day by getting a candy gram for your friends, classmates, TAs, or your favourite prof! We look forward to seeing you there!',
    Link: 'https://www.instagram.com/p/C3GBJrLLJX8/',
    Image: '/imgs/event_icons/ValentinesDay.png',
  }),
  event({
    Title: 'PEY Co-op ECE Common Room Chat',
    Start: '2024-01-24 13:00',
    End: '2024-01-24 14:00',
    Location: 'ECE Common Room',
    Description: 'Do you have questions about navigating PEY Co-op as an ECE student? Your PEY Co-op Peer Coach, Vama, has the answers! She’ll be hosting a PEY Co-op chat in the ECE Common Room from 1:00 PM – 2:00 PM on Wednesday, January 24th. This is a great opportunity to get support from an upper-year student in your program who knows what it’s like to find PEY Co-op success. Swag and snacks provided!',
    Link: 'https://www.instagram.com/p/C2Pvrr4Mk8X/',
    Image: '/imgs/event_icons/PEYCo-op.png',
  }),
  event({
    Title: 'Magellan 101 Presentation',
    Start: '2024-01-19 18:30',
    End: '2024-01-19 20:00',
    Location: 'GB120',
    Description: 'Are you in second-year ECE and have questions about Magellan? 🤔 ECE club is hosting a Magellan 101 session where you’ll get the inside scoop directly from upper years about different courses before you have to do course selection! You’ll become familiar with the course selection process as well as the different areas and certain engineering minors. Also, ✨ FREE DINNER ✨ will be provided! Come join us in GB120 on Friday, January 19th from 6:30 - 8:00 pm!',
    Link: 'https://www.instagram.com/p/C2OlZLgMbEL/',
    Image: '/imgs/event_icons/Magellan101.png',
  }),
];

const LOCKER_FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSfe2Fi1T1Sx8RWgKLjzIY1PtfE0xe8pYulswRiAArXemYGvdg/viewform';

export const announcements = [
  {
    title: 'ECE Common Room Locker Rentals',
    description: "Need a spot for your stuff? ECE Club is renting lockers in the ECE Common Room (BA1120)! With only 60 lockers available, secure yours ASAP and share it with friends to save money! Just bring your own lock (as we won't be keeping your lock combo)🔒 Hurry before they're all gone! 💥",
    image: '/imgs/event_icons/LockerRental.png',
    links: [
      { link: LOCKER_FORM, label: 'Sign up today!' },
      { link: 'https://www.instagram.com/p/C_3dgc0vDrm/?hl=en', label: 'Check out our Instagram Post for more info!' },
    ],
  },
];
