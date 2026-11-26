import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/axios';
import PostList from '../components/post/PostList';
import { Hash, ArrowLeft } from 'lucide-react';

const TagPage = () => {
  const { slug } = useParams();
  const [tag, setTag] = useState(null);
  const [posts, setPosts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchTagPosts = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const { data } = await api.get(`/tags/${slug}/posts`);
      setTag(data.tag);
      setPosts(data.posts);
    } catch (err) {
      setError(err.response?.status === 404 ? 'Tag not found' : 'Failed to load posts for this tag');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTagPosts();
  }, [slug]);

  return (
    <div className="tag-page-container">
      <div className="tag-page-nav">
        <Link to="/tags" className="back-link">
          <ArrowLeft size={16} className="icon-mr" />
          All Tags
        </Link>
      </div>

      <header className="tag-page-header">
        <div className="tag-badge-icon">
          <Hash size={32} />
        </div>
        <div>
          <h1 className="tag-page-title">#{slug}</h1>
          <p className="tag-page-subtitle">
            {posts.length} {posts.length === 1 ? 'article' : 'articles'} published under this tag
          </p>
        </div>
      </header>

      <main className="tag-page-content">
        <PostList
          posts={posts}
          isLoading={isLoading}
          error={error}
          onRetry={fetchTagPosts}
          emptyTitle={`No articles tagged #${slug} yet`}
          emptyDescription="Be the first engineer to publish an article on this topic!"
        />
      </main>
    </div>
  );
};

export default TagPage;
