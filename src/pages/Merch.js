import React, { useState, useRef } from 'react';
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Typography } from '@mui/material';
import { ArrowForward, ArrowBack } from '@mui/icons-material';
import Page from '../components/Page';
import Card from '../components/Card';
import ExternalLink from '../components/ExternalLink';
import Note, { emptyNote } from '../components/Note';
import { useLinks, useYearContent } from '../hooks/useSiteContent';
import { pictures, safeLink } from '../lib/drive';
import { CYAN, INK, TEXT, MUTED, AMBER, display, body, mono, primaryBtn, ghostBtn } from '../theme';

// MUI buttons have no outline of their own for keyboard users
const focusRing = { '&.Mui-focusVisible': { outline: `2px solid ${CYAN}`, outlineOffset: 2 } };
const arrow = {
    ...focusRing, position: 'absolute', top: '50%', transform: 'translateY(-50%)',
    color: TEXT, bgcolor: 'rgba(4,16,31,0.7)', '&:hover': { bgcolor: INK },
};
const picture = { display: 'block', width: '100%', height: 'auto', bgcolor: 'white', borderRadius: 2 };
const isAvailable = (product) => product.Available?.toLowerCase() === 'yes';

function ProductDetails({ name, details, sizeGuide, open, onClose }) {
    return (
        <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth PaperProps={{ sx: { bgcolor: INK, color: TEXT, m: 2, width: 'calc(100% - 32px)' } }}>
            <DialogTitle sx={{ ...display, fontSize: 24, fontWeight: 700 }}>{name} Details</DialogTitle>
            <DialogContent>
                {details && <Box component="img" src={details} alt={`${name} fabric and fit details`} sx={picture} />}
                {sizeGuide && (
                    <>
                        <Typography component="h3" sx={{ ...display, fontSize: 20, fontWeight: 700, mt: 3, mb: 1.5 }}>
                            Size Guide:
                        </Typography>
                        <Box component="img" src={sizeGuide} alt={`${name} size guide`} sx={picture} />
                    </>
                )}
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
    const instagram = safeLink(useLinks().instagram);
    const images = pictures(product.Images);
    const [details] = pictures(product.Details);
    const [sizeGuide] = pictures(product['Size Guide']);
    const link = safeLink(product.Link);
    const step = (by) => setImageIndex((index) => (index + by + images.length) % images.length);

    return (
        <Card sx={{ p: 2, display: 'flex', flexDirection: 'column' }}>
            {images.length > 0 && (
                <Box sx={{ position: 'relative', bgcolor: 'white', borderRadius: 2 }}>
                    <Box component="img" src={images[imageIndex]} alt={`${product.Name}, picture ${imageIndex + 1}`}
                        sx={{ display: 'block', width: '100%', height: 325, objectFit: 'contain' }} />
                    {images.length > 1 && (
                        <>
                            <IconButton aria-label="Previous image" onClick={() => step(-1)} sx={{ ...arrow, left: 8 }}>
                                <ArrowBack />
                            </IconButton>
                            <IconButton aria-label="Next image" onClick={() => step(1)} sx={{ ...arrow, right: 8 }}>
                                <ArrowForward />
                            </IconButton>
                        </>
                    )}
                </Box>
            )}
            <Typography component="h3" sx={{ ...display, color: TEXT, fontWeight: 700, fontSize: 22, mt: 2 }}>
                {product.Name}
            </Typography>
            <Typography sx={{ ...mono, color: AMBER, fontSize: 18, mt: 0.5 }}>{product.Price}</Typography>
            {!isAvailable(product) && (
                <Typography sx={{ ...body, color: MUTED, mt: 1.5, lineHeight: 1.6 }}>
                    Sales are closed. Follow us on{' '}
                    <ExternalLink href={instagram} style={{ color: CYAN }}>Instagram</ExternalLink>
                    {' '}for the next drop.
                </Typography>
            )}
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mt: 'auto', pt: 2 }}>
                {(details || sizeGuide) && (
                    <Button onClick={() => setOpenDetails(true)} sx={{ ...ghostBtn, ...focusRing }}>View Details</Button>
                )}
                {isAvailable(product) && link && (
                    <Button component={ExternalLink} href={link} sx={{ ...primaryBtn, ...focusRing }}>
                        Buy Now
                    </Button>
                )}
            </Box>
            <ProductDetails name={product.Name} details={details} sizeGuide={sizeGuide}
                open={openDetails} onClose={() => setOpenDetails(false)} />
        </Card>
    );
}

function Merch() {
    const { rows, status } = useYearContent('Merch');
    const products = rows.filter((product) => product.Name);
    const onSale = products.some(isAvailable);
    const productsRef = useRef(null);

    return (
        <Page
            kicker="// MERCH"
            title="Merch"
            intro={onSale && 'Only available for a limited time.'}
            description="Hoodies and other clothing from the ECE Club at the University of Toronto."
        >
            <Box sx={{
                backgroundImage: { xs: 'url(/imgs/merch/banner3.webp)', sm: 'url(/imgs/merch/banner2.webp)' },
                backgroundSize: 'cover', backgroundPosition: { xs: 'center', sm: 'left center' },
                height: { xs: 420, md: 480 }, borderRadius: 3,
                display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end', p: { xs: 2, md: 4 },
            }}>
                <Button onClick={() => productsRef.current.scrollIntoView({ behavior: 'smooth' })} sx={{ ...primaryBtn, ...focusRing }}>
                    {onSale ? 'Shop Now' : 'See The Merch'}
                </Button>
            </Box>

            {/* scroll margin keeps the heading below the fixed navbar */}
            <Box ref={productsRef} sx={{ mt: 6, scrollMarginTop: '90px' }}>
                <Typography component="h2" sx={{ ...display, color: TEXT, fontWeight: 700, fontSize: { xs: 26, md: 32 }, mb: 2.5 }}>
                    Featured Products
                </Typography>
                {products.length === 0 && <Note>{emptyNote(status, 'merch')}</Note>}
                <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))' }}>
                    {products.map((product) => (
                        <ProductCard key={product.Name} product={product} />
                    ))}
                </Box>
            </Box>
        </Page>
    );
}

export default Merch;
