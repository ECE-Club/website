import React, { useState, useRef } from 'react';
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Typography } from '@mui/material';
import { ArrowForward, ArrowBack } from '@mui/icons-material';
import Page from '../components/Page';
import Card from '../components/Card';
import ExternalLink from '../components/ExternalLink';
import products from '../data/products';
import { INSTAGRAM_URL } from '../config';
import { CYAN, INK, TEXT, MUTED, AMBER, display, body, mono, primaryBtn, ghostBtn } from '../theme';

// MUI buttons have no outline of their own for keyboard users
const focusRing = { '&.Mui-focusVisible': { outline: `2px solid ${CYAN}`, outlineOffset: 2 } };
const arrow = {
    ...focusRing, position: 'absolute', top: '50%', transform: 'translateY(-50%)',
    color: TEXT, bgcolor: 'rgba(4,16,31,0.7)', '&:hover': { bgcolor: INK },
};
const picture = { display: 'block', width: '100%', height: 'auto', bgcolor: 'white', borderRadius: 2 };
const sides = ['front', 'back'];

function ProductDetails({ product, open, onClose }) {
    return (
        <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth PaperProps={{ sx: { bgcolor: INK, color: TEXT, m: 2, width: 'calc(100% - 32px)' } }}>
            <DialogTitle sx={{ ...display, fontSize: 24, fontWeight: 700 }}>{product.name} Details</DialogTitle>
            <DialogContent>
                <Box component="img" src={product.details} alt={`${product.name} fabric and fit details`} sx={picture} />
                <Typography component="h3" sx={{ ...display, fontSize: 20, fontWeight: 700, mt: 3, mb: 1.5 }}>
                    Size Guide:
                </Typography>
                <Box component="img" src={product.sizeGuideImage} alt={`${product.name} size guide`} sx={picture} />
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose} sx={{ ...ghostBtn, ...focusRing }}>Close</Button>
            </DialogActions>
        </Dialog>
    );
}

function ProductCard({ product }) {
    const [imageIndex, setImageIndex] = useState(0);
    const [openDetails, setOpenDetails] = useState(false);
    // there are two images, so both arrows show the other one
    const flip = () => setImageIndex((index) => 1 - index);

    return (
        <Card sx={{ p: 2, display: 'flex', flexDirection: 'column' }}>
            <Box sx={{ position: 'relative', bgcolor: 'white', borderRadius: 2 }}>
                <Box component="img" src={product.images[imageIndex]} alt={`${product.name}, ${sides[imageIndex]}`}
                    sx={{ display: 'block', width: '100%', height: 325, objectFit: 'contain' }} />
                <IconButton aria-label="Previous image" onClick={flip} sx={{ ...arrow, left: 8 }}>
                    <ArrowBack />
                </IconButton>
                <IconButton aria-label="Next image" onClick={flip} sx={{ ...arrow, right: 8 }}>
                    <ArrowForward />
                </IconButton>
            </Box>
            <Typography component="h3" sx={{ ...display, color: TEXT, fontWeight: 700, fontSize: 22, mt: 2 }}>
                {product.name}
            </Typography>
            <Typography sx={{ ...mono, color: AMBER, fontSize: 18, mt: 0.5 }}>{product.originalPrice}</Typography>
            {!product.available && (
                <Typography sx={{ ...body, color: MUTED, mt: 1.5, lineHeight: 1.6 }}>
                    Sales are closed. Follow us on{' '}
                    <ExternalLink href={INSTAGRAM_URL} style={{ color: CYAN }}>Instagram</ExternalLink>
                    {' '}for the next drop.
                </Typography>
            )}
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mt: 'auto', pt: 2 }}>
                <Button onClick={() => setOpenDetails(true)} sx={{ ...ghostBtn, ...focusRing }}>View Details</Button>
                {product.available && (
                    <Button component={ExternalLink} href={product.paymentLinks.form} sx={{ ...primaryBtn, ...focusRing }}>
                        Buy Now
                    </Button>
                )}
            </Box>
            <ProductDetails product={product} open={openDetails} onClose={() => setOpenDetails(false)} />
        </Card>
    );
}

function Merch() {
    const onSale = products.some((product) => product.available);
    const productsRef = useRef(null);

    return (
        <Page
            kicker="// MERCH"
            title={onSale ? 'Shop ECE Club Hoodies!' : 'ECE Club Hoodies'}
            intro={onSale && 'Only available for a limited time.'}
        >
            <Box sx={{
                backgroundImage: { xs: 'url(/imgs/merch/banner3.png)', sm: 'url(/imgs/merch/banner2.png)' },
                backgroundSize: 'cover', backgroundPosition: { xs: 'center', sm: 'left center' },
                height: { xs: 420, md: 480 }, borderRadius: 3,
                display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end', p: { xs: 2, md: 4 },
            }}>
                <Button onClick={() => productsRef.current.scrollIntoView({ behavior: 'smooth' })} sx={{ ...primaryBtn, ...focusRing }}>
                    {onSale ? 'Shop Now' : 'See The Hoodie'}
                </Button>
            </Box>

            {/* scroll margin keeps the heading below the fixed navbar */}
            <Box ref={productsRef} sx={{ mt: 6, scrollMarginTop: '90px' }}>
                <Typography component="h2" sx={{ ...display, color: TEXT, fontWeight: 700, fontSize: { xs: 26, md: 32 }, mb: 2.5 }}>
                    Featured Products
                </Typography>
                <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))' }}>
                    {products.map((product) => (
                        <ProductCard key={product.id} product={product} />
                    ))}
                </Box>
            </Box>
        </Page>
    );
}

export default Merch;
