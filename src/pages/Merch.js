import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Typography } from '@mui/material';
import ArrowForward from '@mui/icons-material/ArrowForward';
import ArrowBack from '@mui/icons-material/ArrowBack';
import Page from '../components/Page';
import Card from '../components/Card';
import ExternalLink from '../components/ExternalLink';
import { TraceItem } from '../components/Trace';
import Note, { emptyNote } from '../components/Note';
import useSales from '../hooks/useSales';
import { useLinks, useYearContent } from '../hooks/useSiteContent';
import { price, shownPrice } from '../components/checkout/Choose';
import { pictures, safeLink } from '../lib/drive';
import { CYAN, INK, LINE, TEXT, MUTED, display, body, mono, primaryBtn, ghostBtn, sectionTitle } from '../theme';

const arrow = {
    position: 'absolute', top: '50%', transform: 'translateY(-50%)',
    color: TEXT, bgcolor: INK, borderRadius: '4px', '&:hover': { bgcolor: INK, color: CYAN },
};
const picture = { display: 'block', width: '100%', height: 'auto', bgcolor: 'white', borderRadius: '4px' };
// On sale through our own checkout, or through a saved link
const isAvailable = ({ sale, Available, Link: link }) => (sale ? sale.state === 'open' : Available?.toLowerCase() === 'yes' && Boolean(safeLink(link)));
const CLOSED = { sold_out: 'Sold out.', early: 'Not on sale yet.', paused: 'Sales are paused.' };
const greyedOut = { '&.Mui-disabled': { bgcolor: LINE, borderColor: LINE, color: MUTED } };

function priceOf(sale) {
  const prices = sale.items.map((item) => shownPrice(sale, item));
  if (!prices.length) return '';
  const least = Math.min(...prices);
  return `${least < Math.max(...prices) ? 'From ' : ''}${price(least)} CAD`;
}

// The saved products with the order Sheet's merch added. One with the same name is the same product.
function withSales(rows, sales) {
  const merch = sales.filter(({ kind }) => kind === 'merch');
  const same = (row, sale) => row.Name.trim().toLowerCase() === sale.name.trim().toLowerCase();
  const fromSale = (sale) => ({ sale, Name: sale.name, About: sale.details, ...(priceOf(sale) && { Price: priceOf(sale) }), ...(sale.image && { Images: sale.image }) });
  return [
    ...rows.map((row) => { const sale = merch.find((one) => same(row, one)); return sale ? { ...row, ...fromSale(sale) } : row; }),
    ...merch.filter((sale) => !rows.some((row) => same(row, sale))).map(fromSale),
  ];
}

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
                <Button onClick={onClose} sx={ghostBtn}>Close</Button>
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
    const { sale } = product;
    const checkout = sale ? { component: Link, to: `/buy/${sale.slug}` } : { component: ExternalLink, href: safeLink(product.Link) };
    const step = (by) => setImageIndex((index) => (index + by + images.length) % images.length);

    return (
        <Card sx={{ p: 2, display: 'flex', flexDirection: 'column' }}>
            {images.length > 0 && (
                <Box sx={{ position: 'relative', bgcolor: 'white', borderRadius: '4px' }}>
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
            <Typography sx={{ ...mono, color: TEXT, fontSize: 16, mt: 0.5 }}>{product.Price}</Typography>
            {product.About && <Typography sx={{ ...body, color: TEXT, mt: 1, lineHeight: 1.6, whiteSpace: 'pre-line' }}>{product.About}</Typography>}
            {!isAvailable(product) && (
                <Typography sx={{ ...body, color: MUTED, mt: 1.5, lineHeight: 1.6 }}>
                    {CLOSED[sale?.state] || 'Sales are closed.'} Follow us on{' '}
                    <ExternalLink href={instagram} style={{ color: CYAN }}>Instagram</ExternalLink>
                    {' '}for the next drop.
                </Typography>
            )}
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mt: 'auto', pt: 2 }}>
                {(details || sizeGuide) && (
                    <Button onClick={() => setOpenDetails(true)} sx={ghostBtn}>View Details</Button>
                )}
                {isAvailable(product)
                    ? <Button {...checkout} sx={primaryBtn}>Checkout</Button>
                    : <Button disabled sx={{ ...primaryBtn, ...greyedOut }}>Checkout</Button>}
            </Box>
            <ProductDetails name={product.Name} details={details} sizeGuide={sizeGuide}
                open={openDetails} onClose={() => setOpenDetails(false)} />
        </Card>
    );
}

function Merch() {
    const { rows, status } = useYearContent('Merch');
    const { sales } = useSales();
    const products = withSales(rows.filter((product) => product.Name), sales);
    const onSale = products.some(isAvailable);
    const productsRef = useRef(null);

    return (
        <Page
            title="Merch"
            intro={onSale && 'Only available for a limited time.'}
            description="Hoodies and other clothing from the ECE Club at the University of Toronto."
        >
            <TraceItem wide>
            <Box sx={{
                backgroundImage: { xs: 'url(/imgs/merch/banner3.webp)', sm: 'url(/imgs/merch/banner2.webp)' },
                backgroundSize: 'cover', backgroundPosition: { xs: 'center', sm: 'left center' },
                height: { xs: 420, md: 480 }, borderRadius: '4px',
                display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end', p: { xs: 2, md: 4 },
            }}>
                <Button onClick={() => productsRef.current.scrollIntoView({ behavior: 'smooth' })} sx={primaryBtn}>
                    {onSale ? 'Shop Now' : 'See The Merch'}
                </Button>
            </Box>
            </TraceItem>

            <TraceItem section>
                {/* scroll margin keeps the heading below the fixed navbar */}
                <Box ref={productsRef} sx={{ scrollMarginTop: '90px' }}>
                    <Typography component="h2" sx={sectionTitle}>Featured Products</Typography>
                </Box>
            </TraceItem>
            {products.length === 0 && <Note>{emptyNote(status, 'merch')}</Note>}
            {products.length > 0 && <TraceItem>
                <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))' }}>
                    {products.map((product) => (
                        <ProductCard key={product.Name} product={product} />
                    ))}
                </Box>
            </TraceItem>}
        </Page>
    );
}

export default Merch;
