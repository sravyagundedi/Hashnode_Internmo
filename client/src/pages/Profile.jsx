import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/axios';
import PostList from '../components/post/PostList';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import { Calendar, User as UserIcon, BookOpen, Settings } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const Profile = () => {
  const { id } = useParams();
  const { user: currentUser } = useAuth();

  const [profileUser, setProfileUser] = useState(null);
  const [posts, setPosts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchProfile = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const { data } = await api.get(`/users/${id}`);
      setProfileUser(data.user);
      setPosts(data.posts);
    } catch (err) {
      setError(err.response?.status === 404 ? 'User not found' : 'Failed to load profile');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [id]);

  if (isLoading) {
    return <LoadingSpinner fullPage message="Loading profile..." />;
  }

  if (error || !profileUser) {
    return (
      <div className="container-narrow mt-5">
        <ErrorMessage message={error || 'User not found'} onRetry={fetchProfile} />
      </div>
    );
  }

  const isSelf = currentUser && currentUser._id === profileUser._id;

  return (
    <div className="profile-page-container">
      {/* Profile Card Header */}
      <header className="profile-hero-card">
        <div className="profile-avatar-wrapper">
          {profileUser.avatarUrl ? (
            <img
              src={profileUser.avatarUrl}
              alt={profileUser.name}
              className="profile-avatar-img"
            />
          ) : (
            <div className="profile-avatar-placeholder">
              {(profileUser.name || 'A').charAt(0).toUpperCase()}
            </div>
          )}
        </div>

        <div className="profile-info-block">
          <div className="profile-name-row">
            <h1 className="profile-name">{profileUser.name}</h1>
            {isSelf && (
              <Link to="/settings" className="btn btn-secondary btn-sm">
                <Settings size={15} className="icon-mr" />
                Edit Profile
              </Link>
            )}
          </div>

          {profileUser.bio && <p className="profile-bio">{profileUser.bio}</p>}

          <div className="profile-meta-row">
            <span className="profile-meta-item">
              <Calendar size={14} className="icon-mr" />
              Member since{' '}
              {new Date(profileUser.createdAt).toLocaleDateString('en-US', {
                month: 'long',
                year: 'numeric'
              })}
            </span>
            <span className="meta-separator">•</span>
            <span className="profile-meta-item">
              <BookOpen size={14} className="icon-mr" />
              {posts.length} {posts.length === 1 ? 'published article' : 'published articles'}
            </span>
          </div>
        </div>
      </header>

      {/* Published Posts by Author */}
      <main className="profile-posts-section">
        <h2 className="profile-section-heading">Published Articles</h2>
        <PostList
          posts={posts}
          isLoading={false}
          error={null}
          emptyTitle="No published articles yet"
          emptyDescription={`${profileUser.name} has not published any public articles yet.`}
        />
      </main>
    </div>
  );
};

export default Profile;
