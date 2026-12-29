import React, { forwardRef } from 'react';

// forwardRef so MUI components can use it through their `component` prop
const ExternalLink = forwardRef(function ExternalLink({ href, children, ...props }, ref) {
  const newTab = href.startsWith('https:') ? { target: '_blank', rel: 'noopener noreferrer' } : {};
  return <a ref={ref} href={href} {...newTab} {...props}>{children}</a>;
});

export default ExternalLink;
