const request = require('supertest');
const app = require('../server');
const User = require('../models/User');
const ChatMessage = require('../models/ChatMessage');
const Activity = require('../models/Activity');

require('./setup');

describe('Realtime Chat & Activity Endpoints', () => {
  let userToken;
  let userId;

  beforeEach(async () => {
    // Register test user
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Chat Tester',
        email: 'chattester@example.com',
        password: 'password123'
      });

    userToken = res.body.token;
    userId = res.body._id;
  });

  describe('Chat API (/api/chat)', () => {
    it('should reject unauthenticated chat message creation', async () => {
      const res = await request(app)
        .post('/api/chat')
        .send({ content: 'Hello world' });

      expect(res.status).toBe(401);
    });

    it('should reject empty message content', async () => {
      const res = await request(app)
        .post('/api/chat')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ content: '   ' });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/cannot be empty/i);
    });

    it('should successfully post and fetch chat messages with code snippets', async () => {
      const postRes = await request(app)
        .post('/api/chat')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          content: 'Here is a quick helper function:',
          codeSnippet: {
            code: 'const sum = (a, b) => a + b;',
            language: 'javascript'
          }
        });

      expect(postRes.status).toBe(201);
      expect(postRes.body.content).toBe('Here is a quick helper function:');
      expect(postRes.body.codeSnippet.code).toBe('const sum = (a, b) => a + b;');
      expect(postRes.body.sender.name).toBe('Chat Tester');

      const getRes = await request(app).get('/api/chat');
      expect(getRes.status).toBe(200);
      expect(Array.isArray(getRes.body)).toBe(true);
      expect(getRes.body.length).toBe(1);
      expect(getRes.body[0].content).toBe('Here is a quick helper function:');
    });
  });

  describe('Activity Stream API (/api/activity)', () => {
    it('should record user registration activity', async () => {
      const res = await request(app).get('/api/activity');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThan(0);
      expect(res.body[0].type).toBe('user_joined');
      expect(res.body[0].user.name).toBe('Chat Tester');
    });

    it('should record activity when a post is published', async () => {
      const postRes = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          title: 'WebSocket Architecture Guide',
          content: 'Deep dive into full-duplex socket connections.',
          status: 'published',
          tags: ['websockets', 'nodejs']
        });

      expect(postRes.status).toBe(201);

      const activityRes = await request(app).get('/api/activity');
      expect(activityRes.status).toBe(200);
      const publishActivity = activityRes.body.find(
        (a) => a.type === 'article_published'
      );
      expect(publishActivity).toBeDefined();
      expect(publishActivity.text).toContain('WebSocket Architecture Guide');
    });
  });
});
