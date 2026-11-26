import React, { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import api from '../api/axios';
import { User, Image, Save, Upload } from 'lucide-react';
import toast from 'react-hot-toast';

const ProfileSettings = () => {
  const { user, updateUser } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingAvatar(true);
    const formData = new FormData();
    formData.append('image', file);

    try {
      const { data } = await api.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setAvatarUrl(data.url);
      toast.success('Avatar uploaded!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to upload avatar image');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Please enter your name');
      return;
    }
    if (bio.length > 200) {
      toast.error('Bio cannot exceed 200 characters');
      return;
    }

    setIsSaving(true);
    try {
      const { data } = await api.put('/users/me', {
        name: name.trim(),
        bio: bio.trim(),
        avatarUrl: avatarUrl.trim()
      });
      updateUser(data);
      toast.success('Profile settings updated successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile settings.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="settings-page-container container-narrow">
      <header className="settings-header">
        <h1 className="settings-title">Profile Settings</h1>
        <p className="settings-subtitle">
          Manage your public profile information, avatar, and bio.
        </p>
      </header>

      <div className="settings-card">
        <form onSubmit={handleSubmit} className="settings-form">
          {/* Avatar Preview & URL / File Upload */}
          <div className="form-group avatar-settings-group">
            <label className="form-label">Profile Avatar</label>
            <div className="avatar-preview-row">
              <div className="settings-avatar-preview">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt="Avatar preview"
                    onError={(e) => {
                      e.target.style.display = 'none';
                    }}
                  />
                ) : (
                  <div className="settings-avatar-placeholder">
                    {(name || 'U').charAt(0).toUpperCase()}
                  </div>
                )}
              </div>

              <div className="avatar-input-wrapper">
                <div className="input-with-icon avatar-input-row">
                  <Image size={18} className="input-icon" />
                  <input
                    type="text"
                    className="form-input"
                    placeholder="https://images.unsplash.com/... or upload"
                    value={avatarUrl}
                    onChange={(e) => setAvatarUrl(e.target.value)}
                  />
                  <label className="btn btn-secondary btn-sm btn-upload-label" title="Upload local image">
                    <Upload size={14} className="icon-mr" />
                    {isUploadingAvatar ? '...' : 'Upload'}
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={handleAvatarUpload}
                      disabled={isUploadingAvatar}
                    />
                  </label>
                </div>
                <span className="form-hint">
                  Upload an image from your computer or enter an external image URL.
                </span>
              </div>
            </div>
          </div>

          {/* Full Name */}
          <div className="form-group">
            <label htmlFor="name" className="form-label">
              Full Name
            </label>
            <div className="input-with-icon">
              <User size={18} className="input-icon" />
              <input
                id="name"
                type="text"
                className="form-input"
                required
                placeholder="Jane Developer"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          </div>

          {/* Bio with 200 Character Counter */}
          <div className="form-group">
            <div className="label-with-counter">
              <label htmlFor="bio" className="form-label">
                Bio
              </label>
              <span className={`char-counter ${bio.length > 200 ? 'counter-danger' : ''}`}>
                {bio.length} / 200
              </span>
            </div>
            <textarea
              id="bio"
              className="form-textarea"
              rows={4}
              maxLength={200}
              placeholder="Tell the community about yourself, your tech stack, and what you write about..."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>

          {/* Submit Button */}
          <div className="settings-submit-row">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSaving || bio.length > 200}
            >
              <Save size={16} className="icon-mr" />
              {isSaving ? 'Saving Changes...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProfileSettings;
