import { useEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

function ScrollToTop() {
    const { pathname } = useLocation();
    const navigationType = useNavigationType();

    useEffect(() => {
        // Back and Forward keep the browser's restored position
        if (navigationType !== 'POP') window.scrollTo(0, 0);
        // Only a new path should scroll, not a change of navigation type alone
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pathname]);

    return null;
}

export default ScrollToTop;
