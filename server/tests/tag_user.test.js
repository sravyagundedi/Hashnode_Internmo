const request = require('supertest');
const app = require('../server');
const Tag = require('../models/Tag');

require('./setup');

describe('Tags and Users API Integration Tests', () => {
  let userA, tokenA;

  beforeEach(async () => {
    const resA = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Alice Developer',
        email: 'alice@example.com',
        password: 'password123'
      });
    userA = resA.body;
    tokenA = resA.body.token;

    // Create 1 published post with tags ['javascript', 'react']
    await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Alice Published Post',
        content: 'Content about JavaScript and React',
        tags: ['javascript', 'react'],
        status: 'published'
      });

    // Create 1 draft post with tag ['javascript']
    await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Alice Draft Post',
        content: 'Draft content about JavaScript',
        tags: ['javascript'],
        status: 'draft'
      });
  });

  describe('GET /api/tags', () => {
    it('should list all tags with count of PUBLISHED posts only', async () => {
      const res = await request(app).get('/api/tags');

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);

      const jsTag = res.body.find((t) => t.name === 'javascript');
      const reactTag = res.body.find((t) => t.name === 'react');

      expect(jsTag).toBeDefined();
      expect(reactTag).toBeDefined();

      // javascript tag has 1 published and 1 draft post; count should be 1
      expect(jsTag.postCount).toBe(1);
      // react tag has 1 published post; count should be 1
      expect(reactTag.postCount).toBe(1);
    });
  });

  describe('GET /api/tags/:slug/posts', () => {
    it('should return published posts under the tag (drafts excluded)', async () => {
      const res = await request(app).get('/api/tags/javascript/posts');

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('tag');
      expect(res.body).toHaveProperty('posts');
      expect(res.body.posts).toHaveLength(1);
      expect(res.body.posts[0].title).toBe('Alice Published Post');
    });

    it('should return 404 for non-existent tag slug', async () => {
      const res = await request(app).get('/api/tags/non-existent-tag/posts');
      expect(res.status).toBe(404);
    });
  });

  describe('Users API', () => {
    it('GET /api/users/:id should return public profile and ONLY published posts (drafts excluded)', async () => {
      const res = await request(app).get(`/api/users/${userA._id}`);

      expect(res.status).toBe(200);
      expect(res.body.user).toBeDefined();
      expect(res.body.user.name).toBe('Alice Developer');
      expect(res.body.user).not.toHaveProperty('password');
      expect(res.body.posts).toHaveLength(1);
      expect(res.body.posts[0].title).toBe('Alice Published Post');
    });

    it('PUT /api/users/me should update current user profile (name, bio, avatarUrl)', async () => {
      const res = await request(app)
        .put('/api/users/me')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          name: 'Alice Senior Engineer',
          bio: 'Writing code and building distributed systems.',
          avatarUrl: 'https://example.com/avatar.jpg'
        });

      expect(res.status).toBe(200);
      expect(res.body.name).toBe('Alice Senior Engineer');
      expect(res.body.bio).toBe('Writing code and building distributed systems.');
      expect(res.body.avatarUrl).toBe('https://example.com/avatar.jpg');
    });

    it('PUT /api/users/me should reject bio > 200 characters', async () => {
      const longBio = 'a'.repeat(201);
      const res = await request(app)
        .put('/api/users/me')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ bio: longBio });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/200 characters/i);
    });
  });
});
