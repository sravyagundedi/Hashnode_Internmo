const request = require('supertest');
const app = require('../server');
const Notification = require('../models/Notification');

require('./setup');

describe('Advanced Platform Features Integration Tests', () => {
  let userA, tokenA;
  let userB, tokenB;
  let postA, postB;

  beforeEach(async () => {
    const resA = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Alice Architect',
        email: 'alice.adv@example.com',
        password: 'password123'
      });
    userA = resA.body;
    tokenA = resA.body.token;

    const resB = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Bob Engineer',
        email: 'bob.adv@example.com',
        password: 'password123'
      });
    userB = resB.body;
    tokenB = resB.body.token;

    const pA = await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Distributed Systems with Kafka',
        content: 'Deep dive into partitions, offsets, and consumer groups.',
        tags: ['kafka', 'architecture'],
        series: 'Distributed Messaging',
        status: 'published'
      });
    postA = pA.body;

    const pB = await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({
        title: 'Kubernetes Autoscaling Patterns',
        content: 'HPA and KEDA scaling strategies for event-driven workloads.',
        tags: ['kubernetes', 'architecture'],
        status: 'published'
      });
    postB = pB.body;
  });

  describe('Social Graph & Following Feed', () => {
    it('should reject self-follow attempts', async () => {
      const res = await request(app)
        .post(`/api/users/${userA._id}/follow`)
        .set('Authorization', `Bearer ${tokenA}`);

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/cannot follow yourself/i);
    });

    it('should follow/unfollow an author, emit notification, and filter following feed', async () => {
      const followRes = await request(app)
        .post(`/api/users/${userA._id}/follow`)
        .set('Authorization', `Bearer ${tokenB}`);

      expect(followRes.status).toBe(200);
      expect(followRes.body.isFollowing).toBe(true);
      expect(followRes.body.followersCount).toBe(1);

      // Profile should reflect follower count and isFollowing
      const profileRes = await request(app)
        .get(`/api/users/${userA._id}`)
        .set('Authorization', `Bearer ${tokenB}`);
      expect(profileRes.status).toBe(200);
      expect(profileRes.body.user.followersCount).toBe(1);
      expect(profileRes.body.user.isFollowing).toBe(true);

      // Notification created for Alice
      const notif = await Notification.findOne({
        recipient: userA._id,
        sender: userB._id,
        type: 'follow'
      });
      expect(notif).toBeTruthy();

      // Bob's following feed should only include Alice's post
      const feedRes = await request(app)
        .get('/api/posts?following=true')
        .set('Authorization', `Bearer ${tokenB}`);
      expect(feedRes.status).toBe(200);
      expect(feedRes.body).toHaveLength(1);
      expect(feedRes.body[0].title).toBe('Distributed Systems with Kafka');

      // Unfollow
      const unfollowRes = await request(app)
        .post(`/api/users/${userA._id}/follow`)
        .set('Authorization', `Bearer ${tokenB}`);
      expect(unfollowRes.body.isFollowing).toBe(false);
      expect(unfollowRes.body.followersCount).toBe(0);
    });
  });

  describe('Threaded Comments, Comment Likes & Cascade Delete', () => {
    it('should create nested replies, like comments, and cascade delete child replies', async () => {
      // Parent comment by User B
      const parentRes = await request(app)
        .post(`/api/posts/${postA._id}/comments`)
        .set('Authorization', `Bearer ${tokenB}`)
        .send({ content: 'Great breakdown on consumer rebalancing!' });

      expect(parentRes.status).toBe(201);
      const parentId = parentRes.body._id;

      // Reply by User A
      const replyRes = await request(app)
        .post(`/api/posts/${postA._id}/comments`)
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          content: 'Thanks Bob! Incremental cooperative rebalancing helps a lot.',
          parentComment: parentId
        });

      expect(replyRes.status).toBe(201);
      expect(replyRes.body.parentComment).toBe(parentId);

      // Reply notification sent to Bob
      const replyNotif = await Notification.findOne({
        recipient: userB._id,
        sender: userA._id,
        type: 'reply'
      });
      expect(replyNotif).toBeTruthy();

      // Like the reply comment
      const likeRes = await request(app)
        .post(`/api/comments/${replyRes.body._id}/like`)
        .set('Authorization', `Bearer ${tokenB}`);
      expect(likeRes.status).toBe(200);
      expect(likeRes.body.likesCount).toBe(1);
      expect(likeRes.body.hasLiked).toBe(true);

      // Delete parent comment -> should cascade delete reply as well
      const delRes = await request(app)
        .delete(`/api/comments/${parentId}`)
        .set('Authorization', `Bearer ${tokenB}`);
      expect(delRes.status).toBe(200);
      expect(delRes.body.deletedIds).toHaveLength(2);

      const remaining = await request(app).get(`/api/posts/${postA._id}/comments`);
      expect(remaining.body).toHaveLength(0);
    });
  });

  describe('Views Tracking, Analytics, Related Posts, Pagination & Global Search', () => {
    it('should increment views, return related posts, paginate with meta=true, search globally, and compute author analytics', async () => {
      // View postA twice
      const view1 = await request(app).get(`/api/posts/${postA.slug}`);
      expect(view1.status).toBe(200);
      expect(view1.body.views).toBe(1);

      const view2 = await request(app).get(`/api/posts/${postA.slug}`);
      expect(view2.body.views).toBe(2);

      // Related posts (postB shares tag 'architecture')
      const relRes = await request(app).get(`/api/posts/${postA.slug}/related`);
      expect(relRes.status).toBe(200);
      expect(relRes.body).toHaveLength(1);
      expect(relRes.body[0].slug).toBe(postB.slug);

      // Paginated feed with meta=true
      const pageRes = await request(app).get('/api/posts?page=1&limit=1&meta=true');
      expect(pageRes.status).toBe(200);
      expect(pageRes.body.posts).toHaveLength(1);
      expect(pageRes.body.total).toBe(2);
      expect(pageRes.body.totalPages).toBe(2);
      expect(pageRes.body.hasMore).toBe(true);

      // Global search
      const searchRes = await request(app).get('/api/posts/search/global?q=Kafka');
      expect(searchRes.status).toBe(200);
      expect(searchRes.body.posts).toHaveLength(1);
      expect(searchRes.body.tags.length).toBeGreaterThanOrEqual(1);

      // Author analytics for Alice
      await request(app)
        .post(`/api/posts/${postA._id}/like`)
        .set('Authorization', `Bearer ${tokenB}`);

      const analyticsRes = await request(app)
        .get('/api/posts/analytics')
        .set('Authorization', `Bearer ${tokenA}`);
      expect(analyticsRes.status).toBe(200);
      expect(analyticsRes.body.summary.publishedCount).toBe(1);
      expect(analyticsRes.body.summary.totalViews).toBe(2);
      expect(analyticsRes.body.summary.totalLikes).toBe(1);
      expect(analyticsRes.body.topPosts).toHaveLength(1);
    });
  });
});
