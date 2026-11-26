import React, { useRef } from 'react';
import {
  Bold,
  Italic,
  Heading2,
  Code,
  FileCode,
  Link2,
  Quote,
  List,
  ListOrdered
} from 'lucide-react';

const MarkdownEditor = ({
  value = '',
  onChange,
  placeholder = 'Write your story in Markdown...'
}) => {
  const textareaRef = useRef(null);

  const insertText = (before, after = '', defaultPlaceholder = '') => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selection = value.substring(start, end) || defaultPlaceholder;
    const replacement = `${before}${selection}${after}`;

    const newValue =
      value.substring(0, start) + replacement + value.substring(end);

    onChange(newValue);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(
        start + before.length,
        start + before.length + selection.length
      );
    }, 0);
  };

  const toolbarActions = [
    {
      icon: <Bold size={16} />,
      title: 'Bold (Ctrl+B)',
      action: () => insertText('**', '**', 'bold text')
    },
    {
      icon: <Italic size={16} />,
      title: 'Italic (Ctrl+I)',
      action: () => insertText('*', '*', 'italic text')
    },
    {
      icon: <Heading2 size={16} />,
      title: 'Heading',
      action: () => insertText('## ', '\n', 'Heading')
    },
    {
      icon: <Code size={16} />,
      title: 'Inline Code',
      action: () => insertText('`', '`', 'code')
    },
    {
      icon: <FileCode size={16} />,
      title: 'Code Block',
      action: () => insertText('```javascript\n', '\n```\n', '// your code here')
    },
    {
      icon: <Link2 size={16} />,
      title: 'Link',
      action: () => insertText('[', '](https://example.com)', 'link text')
    },
    {
      icon: <Quote size={16} />,
      title: 'Quote',
      action: () => insertText('> ', '\n', 'quote')
    },
    {
      icon: <List size={16} />,
      title: 'Bullet List',
      action: () => insertText('- ', '\n', 'list item')
    },
    {
      icon: <ListOrdered size={16} />,
      title: 'Numbered List',
      action: () => insertText('1. ', '\n', 'list item')
    }
  ];

  return (
    <div className="markdown-editor-container">
      <div className="editor-toolbar" role="toolbar" aria-label="Markdown formatting toolbar">
        {toolbarActions.map((btn, idx) => (
          <button
            key={idx}
            type="button"
            className="toolbar-btn"
            title={btn.title}
            aria-label={btn.title}
            onClick={btn.action}
          >
            {btn.icon}
          </button>
        ))}
      </div>

      <textarea
        ref={textareaRef}
        className="editor-textarea"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={18}
        spellCheck="true"
      />
    </div>
  );
};

export default MarkdownEditor;
