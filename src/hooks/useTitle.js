import { useEffect } from 'react';

// The browser tab's title. Without a page name it is the site's own title.
export default function useTitle(page) {
  useEffect(() => {
    document.title = page ? `${page} | ECE Club` : 'ECE Club | University of Toronto';
  }, [page]);
}
