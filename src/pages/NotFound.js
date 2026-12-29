import React from 'react';
import { Link } from 'react-router-dom';
import { Typography } from '@mui/material';

const linkStyle = { color: "white", marginRight: "20px" };

function NotFound() {
    return (
        <div>
            <Typography sx={{ color: "white", margin: "10px 30px 0 30px" }} variant="h4">
                Page not found
            </Typography>
            <Typography sx={{ color: "white", margin: "10px 30px 10px 30px" }} variant="h6">
                There is nothing at this address.
            </Typography>
            <Typography sx={{ margin: "10px 30px" }}>
                <Link to="/" style={linkStyle}>Home</Link>
                <Link to="/events" style={linkStyle}>Events</Link>
            </Typography>
        </div>
    )
}

export default NotFound;
