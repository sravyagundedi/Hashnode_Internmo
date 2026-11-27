import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import ProtectedRoute from './components/layout/ProtectedRoute';
import { Toaster } from 'react-hot-toast';

// Pages
import Feed from './pages/Feed';
import PostDetail from './pages/PostDetail';
import TagPage from './pages/TagPage';
import TagsPage from './pages/TagsPage';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import PostEditor from './pages/PostEditor';
import Profile from './pages/Profile';
import ProfileSettings from './pages/ProfileSettings';
import Lounge from './pages/Lounge';
import NotFound from './pages/NotFound';

function App() {
  return (
    <div className="app-layout">
      <Navbar />
      <main className="app-main">
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Feed />} />
          <Route path="/post/:slug" element={<PostDetail />} />
          <Route path="/tag/:slug" element={<TagPage />} />
          <Route path="/tags" element={<TagsPage />} />
          <Route path="/lounge" element={<Lounge />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/profile/:id" element={<Profile />} />

          {/* Protected Routes */}
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/editor/new" element={<PostEditor />} />
            <Route path="/editor/:id" element={<PostEditor />} />
            <Route path="/settings" element={<ProfileSettings />} />
          </Route>

          {/* 404 Route */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3500,
          style: {
            background: 'var(--card-bg)',
            color: 'var(--text-main)',
            border: '1px solid var(--border-color)',
            boxShadow: '0 4px 14px rgba(0, 0, 0, 0.12)',
            fontSize: '0.92rem'
          }
        }}
      />
    </div>
  );
}

export default App;
