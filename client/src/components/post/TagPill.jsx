import React from 'react';
import { Link } from 'react-router-dom';

const TagPill = ({ tag, clickable = true, size = 'normal', onRemove = null }) => {
  if (!tag) return null;

  const name = typeof tag === 'string' ? tag : tag.name || '';
  const slug = typeof tag === 'string' ? tag.toLowerCase() : tag.slug || tag.name || '';

  const pillClass = `tag-pill tag-pill-${size}`;

  if (onRemove) {
    return (
      <span className={pillClass}>
        #{name}
        <button
          type="button"
          onClick={() => onRemove(tag)}
          className="tag-remove-btn"
          aria-label={`Remove ${name} tag`}
        >
          &times;
        </button>
      </span>
    );
  }

  if (clickable) {
    return (
      <Link to={`/tag/${slug}`} className={pillClass}>
        #{name}
      </Link>
    );
  }

  return <span className={pillClass}>#{name}</span>;
};

export default TagPill;
