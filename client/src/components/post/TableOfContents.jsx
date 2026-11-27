import React, { useState } from 'react';
import { ListFilter, ChevronDown, ChevronUp } from 'lucide-react';

const TableOfContents = ({ headings = [] }) => {
  const [isOpen, setIsOpen] = useState(true);

  if (!headings || headings.length === 0) return null;

  return (
    <aside className="toc-box" aria-label="Table of contents">
      <div className="toc-header" onClick={() => setIsOpen((prev) => !prev)}>
        <div className="toc-title-row">
          <ListFilter size={16} className="icon-mr" />
          <h4 className="toc-title">Table of Contents</h4>
        </div>
        <button
          className="toc-toggle-btn"
          aria-label={isOpen ? 'Collapse table of contents' : 'Expand table of contents'}
        >
          {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
      </div>

      {isOpen && (
        <nav className="toc-list-nav">
          <ul className="toc-list">
            {headings.map((h, idx) => (
              <li
                key={idx}
                className={`toc-item toc-level-${h.level}`}
              >
                <a
                  href={`#${h.id}`}
                  className="toc-link"
                  onClick={(e) => {
                    e.preventDefault();
                    const el = document.getElementById(h.id);
                    if (el) {
                      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      window.history.pushState(null, '', `#${h.id}`);
                    }
                  }}
                >
                  {h.text}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </aside>
  );
};

export default TableOfContents;
