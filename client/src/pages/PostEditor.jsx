import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import MarkdownEditor from '../components/editor/MarkdownEditor';
import MarkdownPreview from '../components/editor/MarkdownPreview';
import TagPill from '../components/post/TagPill';
import LoadingSpinner from '../components/common/LoadingSpinner';
import {
  Save,
  Send,
  Image,
  Upload,
  X,
  Eye,
  Edit2,
  Layers,
  Clock,
  CheckCircle2
} from 'lucide-react';
import toast from 'react-hot-toast';

const DRAFT_STORAGE_KEY = 'hashnode_new_draft_autosave';

const PostEditor = () => {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [series, setSeries] = useState('');
  const [tags, setTags] = useState([]);
  const [status, setStatus] = useState('draft');

  // Tag input state
  const [tagInput, setTagInput] = useState('');
  const [existingTags, setExistingTags] = useState([]);
  const [tagSuggestions, setTagSuggestions] = useState([]);

  // UI state
  const [isLoading, setIsLoading] = useState(isEditMode);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [showCoverInput, setShowCoverInput] = useState(false);
  const [activeMobileView, setActiveMobileView] = useState('split');
  const [isDirty, setIsDirty] = useState(false);
  const [autosavedAt, setAutosavedAt] = useState(null);

  // Restore local draft for new articles
  useEffect(() => {
    if (isEditMode) return;
    try {
      const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.title || parsed.content) {
          setTitle(parsed.title || '');
          setContent(parsed.content || '');
          setCoverImage(parsed.coverImage || '');
          setSeries(parsed.series || '');
          setTags(Array.isArray(parsed.tags) ? parsed.tags : []);
          if (parsed.coverImage) setShowCoverInput(true);
          setAutosavedAt(parsed.savedAt || null);
        }
      }
    } catch {
      // Ignore invalid JSON
    }
  }, [isEditMode]);

  // Debounced local autosave for new drafts
  useEffect(() => {
    if (isEditMode || (!title && !content)) return;
    const timer = setTimeout(() => {
      try {
        const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        localStorage.setItem(
          DRAFT_STORAGE_KEY,
          JSON.stringify({ title, content, coverImage, series, tags, savedAt: now })
        );
        setAutosavedAt(now);
      } catch {
        // Storage quota ignored
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [isEditMode, title, content, coverImage, series, tags]);

  // Fetch all existing tags for suggestions
  useEffect(() => {
    const fetchTags = async () => {
      try {
        const { data } = await api.get('/tags');
        setExistingTags(data.map((t) => t.name));
      } catch (err) {
        console.error('Failed to load tags for suggestions:', err);
      }
    };
    fetchTags();
  }, []);

  // Fetch existing post if in edit mode
  useEffect(() => {
    if (!isEditMode) return;

    let isMounted = true;
    const fetchPostToEdit = async () => {
      setIsLoading(true);
      try {
        const { data } = await api.get(`/posts/id/${id}`);
        if (!isMounted) return;

        setTitle(data.title || '');
        setContent(data.content || '');
        setCoverImage(data.coverImage || '');
        setSeries(data.series || '');
        setStatus(data.status || 'draft');
        if (data.coverImage) setShowCoverInput(true);
        if (data.tags) {
          setTags(data.tags.map((t) => (typeof t === 'string' ? t : t.name)));
        }
      } catch (err) {
        if (!isMounted) return;
        const msg = err.response?.data?.message || 'Failed to load article for editing.';
        toast.error(msg);
        navigate('/dashboard');
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchPostToEdit();

    return () => {
      isMounted = false;
    };
  }, [id, isEditMode, navigate]);

  // Unsaved changes warning
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const editorStats = useMemo(() => {
    const trimmed = content.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const readingMins = Math.max(1, Math.ceil(words / 200));
    return { words, chars: content.length, readingMins };
  }, [content]);

  // File upload for cover image
  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingCover(true);
    const formData = new FormData();
    formData.append('image', file);

    try {
      const { data } = await api.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setCoverImage(data.url);
      setShowCoverInput(true);
      setIsDirty(true);
      toast.success('Cover image uploaded!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to upload cover image');
    } finally {
      setIsUploadingCover(false);
    }
  };

  // Tag input autocomplete
  const handleTagInputChange = (val) => {
    setTagInput(val);
    if (!val.trim()) {
      setTagSuggestions([]);
      return;
    }
    const clean = val.trim().toLowerCase();
    const matches = existingTags.filter(
      (t) => t.toLowerCase().includes(clean) && !tags.includes(t.toLowerCase())
    );
    setTagSuggestions(matches.slice(0, 5));
  };

  const addTag = (tagName) => {
    const cleaned = tagName.trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
    if (!cleaned) return;
    if (tags.includes(cleaned)) {
      setTagInput('');
      setTagSuggestions([]);
      return;
    }
    setTags((prev) => [...prev, cleaned]);
    setTagInput('');
    setTagSuggestions([]);
    setIsDirty(true);
  };

  const removeTag = (tagToRemove) => {
    setTags((prev) => prev.filter((t) => t !== tagToRemove));
    setIsDirty(true);
  };

  const handleKeyDownTag = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(tagInput);
    }
  };

  const handleSubmit = async (submitStatus) => {
    if (!title.trim()) {
      toast.error('Please enter a title for your article');
      return;
    }
    if (!content.trim()) {
      toast.error('Please write some content in the editor');
      return;
    }

    setIsSubmitting(true);
    const postPayload = {
      title: title.trim(),
      content,
      coverImage: coverImage.trim(),
      series: series.trim(),
      tags,
      status: submitStatus
    };

    try {
      if (isEditMode) {
        const { data } = await api.put(`/posts/${id}`, postPayload);
        setIsDirty(false);
        toast.success(
          submitStatus === 'published' ? 'Article published!' : 'Draft updated!'
        );
        navigate(`/post/${data.slug}`);
      } else {
        const { data } = await api.post('/posts', postPayload);
        localStorage.removeItem(DRAFT_STORAGE_KEY);
        setIsDirty(false);
        toast.success(
          submitStatus === 'published' ? 'Article published!' : 'Draft saved!'
        );
        navigate(`/post/${data.slug}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save article.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return <LoadingSpinner fullPage message="Loading article editor..." />;
  }

  return (
    <div className="post-editor-page">
      {/* Editor Top Bar */}
      <div className="editor-top-bar">
        <div className="editor-top-meta">
          <span className="editor-mode-badge">
            {isEditMode ? 'Editing Article' : 'New Article'}
          </span>
          <span className="editor-word-stats">
            <Clock size={13} className="icon-mr" />
            {editorStats.words} words • {editorStats.readingMins} min read
          </span>
          {!isEditMode && autosavedAt && (
            <span className="autosave-badge">
              <CheckCircle2 size={13} className="icon-mr" />
              Saved locally at {autosavedAt}
            </span>
          )}
          {isDirty && <span className="unsaved-badge">• Unsaved changes</span>}
        </div>

        <div className="editor-top-actions">
          {/* Mobile view switcher */}
          <div className="view-switch-btns mobile-only">
            <button
              type="button"
              className={`view-switch-btn ${activeMobileView === 'editor' ? 'active' : ''}`}
              onClick={() => setActiveMobileView('editor')}
              title="Editor only"
            >
              <Edit2 size={15} />
            </button>
            <button
              type="button"
              className={`view-switch-btn ${activeMobileView === 'preview' ? 'active' : ''}`}
              onClick={() => setActiveMobileView('preview')}
              title="Preview only"
            >
              <Eye size={15} />
            </button>
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={isSubmitting}
            onClick={() => handleSubmit('draft')}
          >
            <Save size={15} className="icon-mr" />
            Save Draft
          </button>

          <button
            type="button"
            className="btn btn-primary btn-sm publish-btn"
            disabled={isSubmitting}
            onClick={() => handleSubmit('published')}
          >
            <Send size={15} className="icon-mr" />
            {isEditMode && status === 'published' ? 'Update Post' : 'Publish'}
          </button>
        </div>
      </div>

      {/* Post Meta Inputs */}
      <div className="editor-meta-container">
        {/* Title Input */}
        <input
          type="text"
          className="editor-title-input"
          placeholder="Article Title..."
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            setIsDirty(true);
          }}
          autoFocus
        />

        {/* Cover Image URL / File Upload & Optional Series */}
        <div className="editor-cover-section">
          {!showCoverInput && !coverImage ? (
            <div className="cover-action-buttons">
              <button
                type="button"
                onClick={() => setShowCoverInput(true)}
                className="btn-add-cover"
              >
                <Image size={15} className="icon-mr" />
                Add Cover Image URL
              </button>

              <label className="btn-add-cover btn-upload-label">
                <Upload size={15} className="icon-mr" />
                {isUploadingCover ? 'Uploading...' : 'Upload Image File'}
                <input
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handleCoverUpload}
                  disabled={isUploadingCover}
                />
              </label>

              <div className="editor-series-inline">
                <Layers size={14} className="icon-mr text-muted" />
                <input
                  type="text"
                  className="series-inline-input"
                  placeholder="Series name (optional)..."
                  value={series}
                  maxLength={80}
                  onChange={(e) => {
                    setSeries(e.target.value);
                    setIsDirty(true);
                  }}
                />
              </div>
            </div>
          ) : (
            <div className="cover-input-box">
              <div className="input-with-icon cover-input-row">
                <Image size={17} className="input-icon" />
                <input
                  type="text"
                  className="form-input"
                  placeholder="Paste image URL or upload below..."
                  value={coverImage}
                  onChange={(e) => {
                    setCoverImage(e.target.value);
                    setIsDirty(true);
                  }}
                />
                <label className="btn btn-secondary btn-sm btn-upload-label" title="Upload local image">
                  <Upload size={14} className="icon-mr" />
                  {isUploadingCover ? '...' : 'Upload'}
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={handleCoverUpload}
                    disabled={isUploadingCover}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setCoverImage('');
                    setShowCoverInput(false);
                    setIsDirty(true);
                  }}
                  className="btn-remove-cover"
                  aria-label="Remove cover image"
                >
                  <X size={16} />
                </button>
              </div>

              {coverImage && (
                <div className="cover-preview-thumbnail">
                  <img
                    src={coverImage}
                    alt="Cover preview"
                    onError={(e) => {
                      e.target.style.display = 'none';
                    }}
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Tags Input with Chips & Suggestions */}
        <div className="editor-tags-section">
          <div className="tags-chips-wrapper">
            {tags.map((tag) => (
              <TagPill key={tag} tag={tag} onRemove={removeTag} size="small" />
            ))}

            <div className="tag-input-container">
              <input
                type="text"
                className="tag-input-field"
                placeholder={tags.length === 0 ? 'Add tags (e.g. react, node)...' : 'Add another tag...'}
                value={tagInput}
                onChange={(e) => handleTagInputChange(e.target.value)}
                onKeyDown={handleKeyDownTag}
              />

              {tagSuggestions.length > 0 && (
                <div className="tag-suggestions-dropdown">
                  {tagSuggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      className="tag-suggestion-item"
                      onClick={() => addTag(suggestion)}
                    >
                      #{suggestion}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Live Side-by-Side Editor & Preview */}
      <div className={`editor-split-pane view-${activeMobileView}`}>
        <div className="editor-pane">
          <div className="pane-header">
            <span>Markdown Editor</span>
          </div>
          <MarkdownEditor
            value={content}
            onChange={(val) => {
              setContent(val);
              setIsDirty(true);
            }}
            placeholder="Write your article in Markdown. Fenced code blocks with language support (```javascript, ```python, etc.) are fully highlighted!"
          />
        </div>

        <div className="preview-pane">
          <div className="pane-header">
            <span>Live Preview</span>
          </div>
          <div className="preview-pane-content">
            <MarkdownPreview content={content} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default PostEditor;
