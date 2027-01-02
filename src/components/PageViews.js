import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { trackPage } from '../lib/track';

// Goes after the pages in Main.js, so that the new page has set its title first.
function PageViews() {
  const { pathname, search } = useLocation();
  useEffect(() => trackPage({ pathname, search }), [pathname, search]);
  return null;
}

export default PageViews;
