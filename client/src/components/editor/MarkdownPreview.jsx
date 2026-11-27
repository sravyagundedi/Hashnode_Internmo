import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Copy, Check } from 'lucide-react';
import toast from 'react-hot-toast';

export const extractHeadings = (markdown) => {
  if (!markdown) return [];
  const headingRegex = /^(#{2,3})\s+(.*)$/gm;
  const list = [];
  let match;
  while ((match = headingRegex.exec(markdown)) !== null) {
    const level = match[1].length;
    const text = match[2].trim().replace(/\*\*/g, '').replace(/`/g, '');
    const id = text.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
    list.push({ level, text, id });
  }
  return list;
};

const slugifyHeading = (text) => {
  return String(text)
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-');
};

const CodeBlock = ({ language, code, ...props }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    toast.success('Code copied to clipboard!', { duration: 1500 });
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="code-block-wrapper">
      <div className="code-block-header">
        <div className="code-mac-dots" aria-hidden="true">
          <span className="mac-dot dot-red"></span>
          <span className="mac-dot dot-yellow"></span>
          <span className="mac-dot dot-green"></span>
        </div>
        <div className="code-header-right">
          <span className="code-lang-label">{language || 'code'}</span>
          <button
            onClick={handleCopy}
            className={`code-copy-btn ${copied ? 'copied' : ''}`}
            title="Copy code to clipboard"
            aria-label="Copy code"
          >
            {copied ? <Check size={14} className="icon-mr text-success" /> : <Copy size={14} className="icon-mr" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>
      <SyntaxHighlighter
        style={vscDarkPlus}
        language={language}
        PreTag="div"
        className="syntax-code-highlighter"
        customStyle={{
          margin: 0,
          borderRadius: '0 0 10px 10px',
          fontSize: '0.92rem',
          lineHeight: '1.55',
          padding: '1.2rem'
        }}
        {...props}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
};

const MarkdownPreview = ({ content = '' }) => {
  if (!content || !content.trim()) {
    return (
      <div className="markdown-preview-empty">
        <p>Nothing to preview yet. Write some Markdown in the editor to see it live here!</p>
      </div>
    );
  }

  return (
    <div className="markdown-body article-content">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h2({ children }) {
            const id = slugifyHeading(children);
            return <h2 id={id}>{children}</h2>;
          },
          h3({ children }) {
            const id = slugifyHeading(children);
            return <h3 id={id}>{children}</h3>;
          },
          code({ inline, className, children, ...props }) {
            const match = /language-(\w+)/.exec(className || '');
            const language = match ? match[1] : '';
            const codeString = String(children).replace(/\n$/, '');

            if (!inline && language) {
              return (
                <CodeBlock
                  language={language}
                  code={codeString}
                  {...props}
                />
              );
            }

            if (!inline) {
              return (
                <pre className="generic-pre-block">
                  <code className={className} {...props}>
                    {children}
                  </code>
                </pre>
              );
            }

            return (
              <code className="inline-code" {...props}>
                {children}
              </code>
            );
          },
          table({ children }) {
            return (
              <div className="table-responsive">
                <table className="markdown-table">{children}</table>
              </div>
            );
          },
          a({ href, children }) {
            const isExternal = href && (href.startsWith('http://') || href.startsWith('https://'));
            return (
              <a
                href={href}
                target={isExternal ? '_blank' : '_self'}
                rel={isExternal ? 'noopener noreferrer' : ''}
              >
                {children}
              </a>
            );
          }
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};

export default MarkdownPreview;
