import React from 'react';
import { Box, Card } from '@mui/material';
import { CardContent } from '@mui/material';
import { CardActions } from '@mui/material';
import { Dialog } from '@mui/material';
import { DialogTitle } from '@mui/material';
import { Button } from '@mui/material';
import { Typography } from '@mui/material';
import { Zoom } from '@mui/material';
import { PLACEHOLDER } from '../config';
import { INK, LINE, TEXT, ghostBtn } from '../theme';

const Transition = React.forwardRef(function Transition(props, ref) {
    return <Zoom ref={ref} {...props} />;
});
  
function TeamCard(props) {

    const [dialog, setDialog] = React.useState(false)
    const [missing, setMissing] = React.useState(false)

    const contactElements = props.contact.map((contact) =>
        <div key={contact}>
            <Typography sx={{fontSize: 18}} variant="p" color={TEXT}>
                {contact}
            </Typography> 
            <br />
        </div>
    )

    let name;

    if(props.name.length>17){
        name = props.name.substring(0, 17);
        name += "...";
    }
    else{
        name = props.name;
    }

    return (
        <div>
            <Dialog TransitionComponent={Transition} onClose={() => setDialog(false)} open={dialog} PaperProps={{ sx: { bgcolor: INK } }}>
                <DialogTitle>
                    {contactElements}
                </DialogTitle>
            </Dialog>
            <Card elevation={0} sx={{ width: "250px", borderRadius: "4px", bgcolor: INK, border: `1px solid ${LINE}` }}>
                {/* `loading` comes before `src`, or some browsers start at once */}
                <Box component="img" alt="" loading="lazy" src={missing ? PLACEHOLDER : props.picture} onError={() => setMissing(true)}
                    sx={{ display: "block", width: "100%", height: "250px", objectFit: "cover" }} />
                <CardContent>
                    <Typography sx={{fontSize: 22}} variant="p" color={TEXT}>
                        {name}
                    </Typography> 
                    <Typography sx={{marginLeft: "-1px", fontSize: 18, fontStyle: "italic"}} variant="h6" color={TEXT}>
                        {props.year}
                    </Typography>
                    <Typography sx={{fontSize: 24, lineHeight: 1.3, minHeight: 62}} variant="h6" color={TEXT}>
                        {props.role} 
                    </Typography> 
                </CardContent>
                <CardActions>
                    <Button size="small" onClick={() => setDialog(true)} sx={{ ...ghostBtn, margin: "20px auto 10px auto" }}>
                        Contact 
                    </Button>
                </CardActions>
            </Card>
        </div>
    )
}

export default TeamCard;
