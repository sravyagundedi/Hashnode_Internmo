import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/axios';
import PostList from '../components/post/PostList';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import {
  Calendar,
  BookOpen,
  Settings,
  Users,
  Eye,
  Heart,
  Globe,
  Github,
  Twitter,
  UserPlus,
  UserCheck,
  Code2
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import toast from 'react-hot-toast';

const Profile = () => {
  const { id } = useParams();
  const { user: currentUser, status } = useAuth();

  const [profileUser, setProfileUser] = useState(null);
  const [stats, setStats] = useState({ totalPosts: 0, totalViews: 0, totalLikes: 0 });
  const [posts, setPosts] = useState([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [isFollowLoading, setIsFollowLoading] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchProfile = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const { data } = await api.get(`/users/${id}`);
      setProfileUser(data.user);
      setPosts(data.posts || []);
      setStats(data.stats || { totalPosts: (data.posts || []).length, totalViews: 0, totalLikes: 0 });
      setIsFollowing(Boolean(data.user?.isFollowing));
      setFollowersCount(data.user?.followersCount || 0);
    } catch (err) {
      setError(err.response?.status === 404 ? 'User not found' : 'Failed to load profile');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [id]);

  const handleToggleFollow = async () => {
    if (status !== 'authenticated') {
      toast.error('Please log in to follow this author');
      return;
    }
    if (isFollowLoading || !profileUser) return;

    setIsFollowLoading(true);
    try {
      const { data } = await api.post(`/users/${profileUser._id}/follow`);
      setIsFollowing(data.isFollowing);
      setFollowersCount(data.followersCount);
      toast.success(
        data.isFollowing ? `Following ${profileUser.name}` : `Unfollowed ${profileUser.name}`
      );
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update follow status');
    } finally {
      setIsFollowLoading(false);
    }
  };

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
            {isSelf ? (
              <Link to="/settings" className="btn btn-secondary btn-sm">
                <Settings size={15} className="icon-mr" />
                Edit Profile
              </Link>
            ) : (
              <button
                type="button"
                onClick={handleToggleFollow}
                disabled={isFollowLoading}
                className={`btn btn-sm ${isFollowing ? 'btn-secondary' : 'btn-primary'}`}
              >
                {isFollowing ? (
                  <>
                    <UserCheck size={15} className="icon-mr" />
                    Following
                  </>
                ) : (
                  <>
                    <UserPlus size={15} className="icon-mr" />
                    Follow
                  </>
                )}
              </button>
            )}
          </div>

          {profileUser.bio && <p className="profile-bio">{profileUser.bio}</p>}

          {/* Social Links */}
          {(profileUser.websiteUrl || profileUser.githubUrl || profileUser.twitterUrl) && (
            <div className="profile-social-links">
              {profileUser.websiteUrl && (
                <a
                  href={profileUser.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="profile-social-chip"
                >
                  <Globe size={14} className="icon-mr" />
                  Website
                </a>
              )}
              {profileUser.githubUrl && (
                <a
                  href={profileUser.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="profile-social-chip"
                >
                  <Github size={14} className="icon-mr" />
                  GitHub
                </a>
              )}
              {profileUser.twitterUrl && (
                <a
                  href={profileUser.twitterUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="profile-social-chip"
                >
                  <Twitter size={14} className="icon-mr" />
                  Twitter / X
                </a>
              )}
            </div>
          )}

          {/* Tech Stack */}
          {profileUser.techStack && profileUser.techStack.length > 0 && (
            <div className="profile-tech-stack">
              <Code2 size={14} className="icon-mr text-primary" />
              {profileUser.techStack.map((tech) => (
                <span key={tech} className="tech-stack-pill">
                  {tech}
                </span>
              ))}
            </div>
          )}

          <div className="profile-meta-row">
            <span className="profile-meta-item">
              <Users size={14} className="icon-mr" />
              <strong>{followersCount}</strong>{' '}
              {followersCount === 1 ? 'follower' : 'followers'} •{' '}
              <strong>{profileUser.followingCount || 0}</strong> following
            </span>
            <span className="meta-separator">•</span>
            <span className="profile-meta-item">
              <BookOpen size={14} className="icon-mr" />
              {stats.totalPosts} {stats.totalPosts === 1 ? 'article' : 'articles'}
            </span>
            <span className="meta-separator">•</span>
            <span className="profile-meta-item">
              <Eye size={14} className="icon-mr" />
              {stats.totalViews} views
            </span>
            <span className="meta-separator">•</span>
            <span className="profile-meta-item">
              <Heart size={14} className="icon-mr" />
              {stats.totalLikes} likes
            </span>
            <span className="meta-separator">•</span>
            <span className="profile-meta-item">
              <Calendar size={14} className="icon-mr" />
              Joined{' '}
              {new Date(profileUser.createdAt).toLocaleDateString('en-US', {
                month: 'short',
                year: 'numeric'
              })}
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
