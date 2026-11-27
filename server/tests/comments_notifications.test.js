const request = require('supertest');
const app = require('../server');

require('./setup');

describe('Comments, Likes and Notifications Integration Tests', () => {
  let userA, tokenA;
  let userB, tokenB;
  let postA;

  beforeEach(async () => {
    // Register User A
    const resA = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Author User',
        email: 'author@example.com',
        password: 'password123'
      });
    userA = resA.body;
    tokenA = resA.body.token;

    // Register User B
    const resB = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Reader User',
        email: 'reader@example.com',
        password: 'password123'
      });
    userB = resB.body;
    tokenB = resB.body.token;

    // User A creates a published post
    const resPost = await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Post with Realtime Discussion',
        content: '# Realtime Discussion\n\nTesting comments and likes.',
        status: 'published',
        tags: ['nodejs', 'realtime']
      });
    postA = resPost.body;
  });

  describe('Likes API', () => {
    it('should allow authenticated user to like and unlike a post', async () => {
      // User B likes post A
      const resLike = await request(app)
        .post(`/api/posts/${postA._id}/like`)
        .set('Authorization', `Bearer ${tokenB}`);

      expect(resLike.status).toBe(200);
      expect(resLike.body.hasLiked).toBe(true);
      expect(resLike.body.likesCount).toBe(1);

      // User B unlikes post A
      const resUnlike = await request(app)
        .post(`/api/posts/${postA._id}/like`)
        .set('Authorization', `Bearer ${tokenB}`);

      expect(resUnlike.status).toBe(200);
      expect(resUnlike.body.hasLiked).toBe(false);
      expect(resUnlike.body.likesCount).toBe(0);
    });

    it('should reject unauthenticated like request', async () => {
      const res = await request(app).post(`/api/posts/${postA._id}/like`);
      expect(res.status).toBe(401);
    });
  });

  describe('Comments API', () => {
    it('should create a comment and fetch it in post discussion', async () => {
      // User B comments on post A
      const resComment = await request(app)
        .post(`/api/posts/${postA._id}/comments`)
        .set('Authorization', `Bearer ${tokenB}`)
        .send({
          content: 'Great architecture article! Very insightful.'
        });

      expect(resComment.status).toBe(201);
      expect(resComment.body.content).toBe('Great architecture article! Very insightful.');
      expect(resComment.body.author.name).toBe('Reader User');

      // Public fetch of comments
      const resGet = await request(app).get(`/api/posts/${postA._id}/comments`);
      expect(resGet.status).toBe(200);
      expect(resGet.body).toHaveLength(1);
      expect(resGet.body[0].content).toBe('Great architecture article! Very insightful.');
    });

    it('should reject empty comment content', async () => {
      const res = await request(app)
        .post(`/api/posts/${postA._id}/comments`)
        .set('Authorization', `Bearer ${tokenB}`)
        .send({ content: '   ' });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/cannot be empty/i);
    });

    it('should allow author or post owner to delete comment', async () => {
      const resComment = await request(app)
        .post(`/api/posts/${postA._id}/comments`)
        .set('Authorization', `Bearer ${tokenB}`)
        .send({ content: 'To be deleted' });

      const commentId = resComment.body._id;

      // User B deletes own comment
      const resDel = await request(app)
        .delete(`/api/comments/${commentId}`)
        .set('Authorization', `Bearer ${tokenB}`);

      expect(resDel.status).toBe(200);
      expect(resDel.body.message).toMatch(/removed/i);
    });
  });

  describe('Notifications API', () => {
    it('should generate real-time notification for post author when user likes post', async () => {
      // User B likes post A
      await request(app)
        .post(`/api/posts/${postA._id}/like`)
        .set('Authorization', `Bearer ${tokenB}`);

      // User A checks notifications
      const resNotif = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${tokenA}`);

      expect(resNotif.status).toBe(200);
      expect(resNotif.body.notifications).toHaveLength(1);
      expect(resNotif.body.unreadCount).toBe(1);
      expect(resNotif.body.notifications[0].type).toBe('like');
      expect(resNotif.body.notifications[0].sender.name).toBe('Reader User');

      // Mark notification as read
      const notifId = resNotif.body.notifications[0]._id;
      const resRead = await request(app)
        .put(`/api/notifications/${notifId}/read`)
        .set('Authorization', `Bearer ${tokenA}`);

      expect(resRead.status).toBe(200);
      expect(resRead.body.read).toBe(true);
    });

    it('should mark all notifications as read', async () => {
      // User B comments and likes
      await request(app)
        .post(`/api/posts/${postA._id}/like`)
        .set('Authorization', `Bearer ${tokenB}`);
      await request(app)
        .post(`/api/posts/${postA._id}/comments`)
        .set('Authorization', `Bearer ${tokenB}`)
        .send({ content: 'Nice!' });

      const resReadAll = await request(app)
        .put('/api/notifications/read-all')
        .set('Authorization', `Bearer ${tokenA}`);

      expect(resReadAll.status).toBe(200);

      const check = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${tokenA}`);
      expect(check.body.unreadCount).toBe(0);
    });
  });

  describe('Bookmarks API', () => {
    it('should allow user to toggle bookmark and retrieve saved reading list', async () => {
      // User B bookmarks post A
      const resBmk = await request(app)
        .post(`/api/posts/${postA._id}/bookmark`)
        .set('Authorization', `Bearer ${tokenB}`);

      expect(resBmk.status).toBe(200);
      expect(resBmk.body.isBookmarked).toBe(true);

      // User B gets bookmarked posts
      const resGet = await request(app)
        .get('/api/posts/bookmarked')
        .set('Authorization', `Bearer ${tokenB}`);

      expect(resGet.status).toBe(200);
      expect(resGet.body).toHaveLength(1);
      expect(resGet.body[0]._id).toBe(postA._id);

      // User B un-bookmarks post A
      const resUnbmk = await request(app)
        .post(`/api/posts/${postA._id}/bookmark`)
        .set('Authorization', `Bearer ${tokenB}`);

      expect(resUnbmk.status).toBe(200);
      expect(resUnbmk.body.isBookmarked).toBe(false);

      const resEmpty = await request(app)
        .get('/api/posts/bookmarked')
        .set('Authorization', `Bearer ${tokenB}`);

      expect(resEmpty.status).toBe(200);
      expect(resEmpty.body).toHaveLength(0);
    });
  });
});
