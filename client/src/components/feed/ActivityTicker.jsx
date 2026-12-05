import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useSocket } from '../../hooks/useSocket';
import api from '../../api/axios';
import {
  Activity as ActivityIcon,
  BookOpen,
  Heart,
  MessageSquare,
  UserPlus,
  Bookmark,
  Radio
} from 'lucide-react';

const formatTimeAgo = (dateString) => {
  if (!dateString) return 'just now';
  const now = new Date();
  const past = new Date(dateString);
  const diffInSeconds = Math.floor((now - past) / 1000);

  if (diffInSeconds < 30) return 'just now';
  if (diffInSeconds < 60) return `${diffInSeconds}s ago`;
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours}h ago`;
  const diffInDays = Math.floor(diffInHours / 24);
  return `${diffInDays}d ago`;
};

const getActivityIcon = (type) => {
  switch (type) {
    case 'article_published':
      return <BookOpen size={13} className="text-primary" />;
    case 'article_liked':
      return <Heart size={13} className="text-danger" />;
    case 'comment_posted':
      return <MessageSquare size={13} className="text-success" />;
    case 'user_joined':
    case 'user_followed':
      return <UserPlus size={13} className="text-info" />;
    case 'article_bookmarked':
      return <Bookmark size={13} className="text-warning" />;
    default:
      return <ActivityIcon size={13} className="text-secondary" />;
  }
};

const ActivityTicker = () => {
  const { socket } = useSocket();
  const [activities, setActivities] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch initial activities
  useEffect(() => {
    const fetchActivities = async () => {
      try {
        setIsLoading(true);
        const { data } = await api.get('/activity');
        setActivities(data.slice(0, 8));
      } catch (err) {
        console.error('Failed to load activity stream:', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchActivities();
  }, []);

  // Listen for real-time live activities
  useEffect(() => {
    if (!socket) return;

    const handleNewActivity = (newAct) => {
      setActivities((prev) => [newAct, ...prev.slice(0, 9)]);
    };

    socket.on('activity:new', handleNewActivity);
    return () => {
      socket.off('activity:new', handleNewActivity);
    };
  }, [socket]);

  return (
    <div className="activity-card-container">
      <div className="activity-card-header">
        <div className="activity-header-left">
          <Radio size={14} className="text-success live-pulse-icon mr-1" />
          <h4 className="activity-card-title">Live Platform Pulse</h4>
        </div>
        <span className="activity-live-badge">REAL-TIME</span>
      </div>

      <div className="activity-card-body">
        {isLoading ? (
          <div className="activity-loading-wrap">
            <span className="loading-spinner-xs"></span>
            <span className="text-muted text-xs">Listening to live stream...</span>
          </div>
        ) : activities.length === 0 ? (
          <div className="activity-empty-state">
            <p className="text-muted text-xs">All quiet on the network. Activity will stream here in real time.</p>
          </div>
        ) : (
          <ul className="activity-items-list">
            {activities.map((item, idx) => (
              <li key={item._id || idx} className="activity-item-row animate-fade-in">
                <div className="activity-item-icon-box">
                  {getActivityIcon(item.type)}
                </div>
                <div className="activity-item-content">
                  <p className="activity-item-text">
                    {item.user ? (
                      <Link to={`/profile/${item.user._id}`} className="activity-user-link">
                        {item.user.name}
                      </Link>
                    ) : (
                      'A developer'
                    )}{' '}
                    <span className="activity-action-label">{item.text}</span>
                  </p>
                  <span className="activity-item-time">{formatTimeAgo(item.createdAt)}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default ActivityTicker;
