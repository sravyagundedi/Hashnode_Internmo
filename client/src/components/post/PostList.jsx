import React from 'react';
import PostCard from './PostCard';
import LoadingSpinner from '../common/LoadingSpinner';
import EmptyState from '../common/EmptyState';
import ErrorMessage from '../common/ErrorMessage';
import { BookOpen } from 'lucide-react';

const PostList = ({
  posts = [],
  isLoading = false,
  error = null,
  onRetry = null,
  emptyTitle = 'No posts found',
  emptyDescription = 'There are no articles published in this category yet.',
  emptyAction = null
}) => {
  if (isLoading) {
    return (
      <div className="post-list-loading">
        <LoadingSpinner message="Loading articles..." />
      </div>
    );
  }

  if (error) {
    return <ErrorMessage message={error} onRetry={onRetry} />;
  }

  if (!posts || posts.length === 0) {
    return (
      <EmptyState
        icon={BookOpen}
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  return (
    <div className="post-list">
      {posts.map((post) => (
        <PostCard key={post._id} post={post} />
      ))}
    </div>
  );
};

export default PostList;
