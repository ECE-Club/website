import { useEffect } from 'react';

// The same words as in public/index.html, which is what link previews show for every page.
const SITE = {
  title: 'ECE Club | University of Toronto',
  description: 'The student club for Electrical and Computer Engineering undergraduates at the University of Toronto: events, mentorship, spaces and advocacy.',
};

function setMeta(name, content) {
  let tag = document.querySelector(`meta[name="${name}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.name = name;
    document.head.append(tag);
  }
  tag.content = content;
}

// Sets the browser tab's title, and what search engines show and list.
// Without a title it is the site's own, for the homepage.
export default function usePageInfo({ title, description, hidden = false } = {}) {
  useEffect(() => {
    document.title = title ? `${title} | ECE Club` : SITE.title;
    setMeta('description', description || SITE.description);
    setMeta('robots', hidden ? 'noindex' : 'index, follow');
  }, [title, description, hidden]);
}
