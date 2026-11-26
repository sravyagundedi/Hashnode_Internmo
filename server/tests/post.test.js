const request = require('supertest');
const app = require('../server');
const Post = require('../models/Post');

require('./setup');

describe('Post API Integration Tests', () => {
  let userA, tokenA;
  let userB, tokenB;

  beforeEach(async () => {
    // Register User A
    const resA = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'User A',
        email: 'userA@example.com',
        password: 'password123'
      });
    userA = resA.body;
    tokenA = resA.body.token;

    // Register User B
    const resB = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'User B',
        email: 'userB@example.com',
        password: 'password123'
      });
    userB = resB.body;
    tokenB = resB.body.token;
  });

  describe('POST /api/posts (Create Post)', () => {
    it('should create a published post with auto-generated slug and excerpt', async () => {
      const res = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          title: 'My First Great Post',
          content: '# Introduction\n\nThis is a great article about **JavaScript**.\n\n```js\nconsole.log(1);\n```',
          tags: ['javascript', 'webdev'],
          status: 'published'
        });

      expect(res.status).toBe(201);
      expect(res.body.title).toBe('My First Great Post');
      expect(res.body.slug).toBe('my-first-great-post');
      expect(res.body.status).toBe('published');
      expect(res.body.tags).toHaveLength(2);
      expect(res.body.author._id).toBe(userA._id);
      expect(res.body.excerpt).toBeTruthy();
    });

    it('should create unique slugs for duplicate titles', async () => {
      const res1 = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          title: 'Duplicate Title',
          content: 'Content 1',
          status: 'published'
        });

      const res2 = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${tokenB}`)
        .send({
          title: 'Duplicate Title',
          content: 'Content 2',
          status: 'published'
        });

      expect(res1.status).toBe(201);
      expect(res2.status).toBe(201);
      expect(res1.body.slug).toBe('duplicate-title');
      expect(res2.body.slug).toMatch(/^duplicate-title-[a-z0-9]+$/);
    });

    it('should reject post creation without title or content', async () => {
      const res = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ title: '', content: '' });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/posts (Public Feed) & Filtering', () => {
    beforeEach(async () => {
      // User A creates 1 published, 1 draft
      await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          title: 'React Fundamentals',
          content: 'Content for React Fundamentals',
          tags: ['react'],
          status: 'published'
        });

      await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          title: 'Unpublished Secret Draft',
          content: 'Top secret draft content',
          tags: ['react', 'secret'],
          status: 'draft'
        });

      // User B creates 1 published
      await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${tokenB}`)
        .send({
          title: 'Advanced Node.js',
          content: 'Content for Node.js guide',
          tags: ['nodejs'],
          status: 'published'
        });
    });

    it('should return ONLY published posts in public feed (drafts excluded)', async () => {
      const res = await request(app).get('/api/posts');

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
      const titles = res.body.map((p) => p.title);
      expect(titles).toContain('React Fundamentals');
      expect(titles).toContain('Advanced Node.js');
      expect(titles).not.toContain('Unpublished Secret Draft');
    });

    it('should search posts by title (case-insensitive)', async () => {
      const res = await request(app).get('/api/posts?search=react');

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].title).toBe('React Fundamentals');
    });

    it('should filter posts by tag slug', async () => {
      const res = await request(app).get('/api/posts?tag=nodejs');

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].title).toBe('Advanced Node.js');
    });
  });

  describe('GET /api/posts/mine (Protected My Posts)', () => {
    it('should return both drafts and published posts for current user', async () => {
      await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ title: 'A Published', content: 'C1', status: 'published' });

      await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ title: 'A Draft', content: 'C2', status: 'draft' });

      const res = await request(app)
        .get('/api/posts/mine')
        .set('Authorization', `Bearer ${tokenA}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
      const statuses = res.body.map((p) => p.status);
      expect(statuses).toContain('published');
      expect(statuses).toContain('draft');
    });
  });

  describe('GET /api/posts/:slug & Draft Protection', () => {
    let draftPost;
    let publishedPost;

    beforeEach(async () => {
      const resPub = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ title: 'Public Read Article', content: 'Public Content', status: 'published' });
      publishedPost = resPub.body;

      const resDraft = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ title: 'Secret Draft Article', content: 'Secret Content', status: 'draft' });
      draftPost = resDraft.body;
    });

    it('should allow anyone to view published post by slug', async () => {
      const res = await request(app).get(`/api/posts/${publishedPost.slug}`);
      expect(res.status).toBe(200);
      expect(res.body.title).toBe('Public Read Article');
    });

    it('should allow author to view their own draft by slug', async () => {
      const res = await request(app)
        .get(`/api/posts/${draftPost.slug}`)
        .set('Authorization', `Bearer ${tokenA}`);

      expect(res.status).toBe(200);
      expect(res.body.title).toBe('Secret Draft Article');
    });

    it('should return 404 when non-author attempts to view draft by slug', async () => {
      const res = await request(app)
        .get(`/api/posts/${draftPost.slug}`)
        .set('Authorization', `Bearer ${tokenB}`);

      expect(res.status).toBe(404);
      expect(res.body.message).toMatch(/not found/i);
    });

    it('should return 404 when unauthenticated guest attempts to view draft by slug', async () => {
      const res = await request(app).get(`/api/posts/${draftPost.slug}`);
      expect(res.status).toBe(404);
    });
  });

  describe('Ownership Controls (PUT and DELETE /api/posts/:id)', () => {
    let postA;

    beforeEach(async () => {
      const res = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          title: 'Original Post By User A',
          content: 'Original Content',
          status: 'published'
        });
      postA = res.body;
    });

    it('should allow author (User A) to update post and regenerate slug if title changed', async () => {
      const res = await request(app)
        .put(`/api/posts/${postA._id}`)
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          title: 'Updated Post Title',
          content: 'Updated Content'
        });

      expect(res.status).toBe(200);
      expect(res.body.title).toBe('Updated Post Title');
      expect(res.body.slug).toBe('updated-post-title');
      expect(res.body.content).toBe('Updated Content');
    });

    it('should keep existing slug if title is not changed', async () => {
      const res = await request(app)
        .put(`/api/posts/${postA._id}`)
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          title: 'Original Post By User A',
          content: 'Brand new content only'
        });

      expect(res.status).toBe(200);
      expect(res.body.slug).toBe(postA.slug);
      expect(res.body.content).toBe('Brand new content only');
    });

    it('should return 403 when User B tries to update User A post', async () => {
      const res = await request(app)
        .put(`/api/posts/${postA._id}`)
        .set('Authorization', `Bearer ${tokenB}`)
        .send({
          title: 'Hacked Title'
        });

      expect(res.status).toBe(403);
      expect(res.body.message).toMatch(/not authorized/i);
    });

    it('should return 403 when User B tries to delete User A post', async () => {
      const res = await request(app)
        .delete(`/api/posts/${postA._id}`)
        .set('Authorization', `Bearer ${tokenB}`);

      expect(res.status).toBe(403);
      expect(res.body.message).toMatch(/not authorized/i);

      // Verify post still exists in DB
      const check = await Post.findById(postA._id);
      expect(check).not.toBeNull();
    });

    it('should allow author (User A) to delete their own post', async () => {
      const res = await request(app)
        .delete(`/api/posts/${postA._id}`)
        .set('Authorization', `Bearer ${tokenA}`);

      expect(res.status).toBe(200);
      expect(res.body.message).toMatch(/removed/i);

      const check = await Post.findById(postA._id);
      expect(check).toBeNull();
    });
  });

  describe('GET /api/posts/id/:id (Fetch for Editor)', () => {
    let postA;

    beforeEach(async () => {
      const res = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          title: 'Draft for Editor Test',
          content: 'Editor Content',
          status: 'draft'
        });
      postA = res.body;
    });

    it('should allow owner to fetch post by id including drafts', async () => {
      const res = await request(app)
        .get(`/api/posts/id/${postA._id}`)
        .set('Authorization', `Bearer ${tokenA}`);

      expect(res.status).toBe(200);
      expect(res.body._id).toBe(postA._id);
      expect(res.body.title).toBe('Draft for Editor Test');
    });

    it('should return 403 when non-owner fetches post by id', async () => {
      const res = await request(app)
        .get(`/api/posts/id/${postA._id}`)
        .set('Authorization', `Bearer ${tokenB}`);

      expect(res.status).toBe(403);
    });
  });
});
