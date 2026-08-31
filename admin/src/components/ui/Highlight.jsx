import React from 'react';

/**
 * Highlights a search term within a given string.
 * It's case-insensitive and wraps the matching parts in a <mark> tag.
 */
export default function Highlight({ text, highlight }) {
  if (!highlight || !highlight.trim()) {
    return <span>{text}</span>;
  }
  
  if (typeof text !== 'string') {
    return <span>{text}</span>;
  }

  const escapeRegExp = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escapeRegExp(highlight)})`, 'gi'));

  return (
    <span>
      {parts.map((part, index) =>
        part.toLowerCase() === highlight.toLowerCase() ? (
          <mark 
            key={`${index}-${highlight}`} 
            className="font-bold px-0.5 rounded inline-block" 
            style={{ animation: 'highlightFade 4s forwards ease-out' }}
          >
            {part}
          </mark>
        ) : (
          <span key={index}>{part}</span>
        )
      )}
    </span>
  );
}
