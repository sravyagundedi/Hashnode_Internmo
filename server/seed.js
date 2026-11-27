require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB, disconnectDB } = require('./config/db');
const User = require('./models/User');
const Tag = require('./models/Tag');
const Post = require('./models/Post');
const Comment = require('./models/Comment');
const ChatMessage = require('./models/ChatMessage');
const Activity = require('./models/Activity');
const { slugify } = require('./utils/slugify');

const seedData = async () => {
  try {
    if (mongoose.connection.readyState !== 1) {
      await connectDB();
    }

    // Clear existing data
    await User.deleteMany({});
    await Tag.deleteMany({});
    await Post.deleteMany({});
    await Comment.deleteMany({});
    await ChatMessage.deleteMany({});
    await Activity.deleteMany({});
    console.log('Cleared existing database records.');

    // 1. Create Users
    const usersData = [
      {
        name: 'Alex Rivera',
        email: 'alex@developer.io',
        password: 'password123',
        bio: 'Staff Backend Engineer @ Distributed Labs. Focused on Node.js internals, event loops, and high-throughput microservices.',
        avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=250&q=80'
      },
      {
        name: 'Priya Sharma',
        email: 'priya@frontend.dev',
        password: 'password123',
        bio: 'Principal Frontend Architect. Writing about React 19 concurrent features, Design Systems, and Core Web Vitals optimization.',
        avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=250&q=80'
      },
      {
        name: 'Marcus Chen',
        email: 'marcus@devops.co',
        password: 'password123',
        bio: 'Senior DevOps & Cloud Infrastructure Lead. Kubernetes cluster engineering, GitOps with ArgoCD, and Docker optimization.',
        avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=250&q=80'
      },
      {
        name: 'Elena Rostova',
        email: 'elena@systems.org',
        password: 'password123',
        bio: 'Database Systems Specialist. Deep expertise in MongoDB WiredTiger engine, distributed caching, and query pipeline indexing.',
        avatarUrl: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=250&q=80'
      },
      {
        name: 'Liam O Connor',
        email: 'liam@cloudnative.io',
        password: 'password123',
        bio: 'Systems & Cloud Native Engineer. Building ultra-low latency microservices with Go, gRPC, and Protocol Buffers.',
        avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=250&q=80'
      },
      {
        name: 'Sofia Mendes',
        email: 'sofia@aiengineer.tech',
        password: 'password123',
        bio: 'Staff AI/ML Platform Engineer. Designing enterprise RAG architectures, vector search pipelines, and LLM evaluation loops.',
        avatarUrl: 'https://images.unsplash.com/photo-1534751516642-a171ed29d009?auto=format&fit=crop&w=250&q=80'
      }
    ];

    const usersMap = {};
    for (const u of usersData) {
      const user = await User.create(u);
      usersMap[u.email] = user;
    }
    console.log(`Created ${Object.keys(usersMap).length} users.`);

    // 2. Tags
    const tagsList = [
      'nodejs', 'websockets', 'architecture', 'react', 'frontend',
      'performance', 'kubernetes', 'devops', 'cloud', 'mongodb',
      'database', 'golang', 'microservices', 'ai', 'python',
      'system-design', 'docker', 'css', 'web-development', 'security', 'redis'
    ];

    const tagsMap = {};
    for (const name of tagsList) {
      const tag = await Tag.create({ name, slug: name });
      tagsMap[name] = tag;
    }
    console.log(`Created ${Object.keys(tagsMap).length} tags.`);

    // 3. Articles
    const articles = [
      {
        author: usersMap['alex@developer.io']._id,
        title: 'Building High-Throughput Event-Driven Microservices with WebSockets & Node.js',
        slug: 'building-high-throughput-event-driven-microservices-with-websockets-nodejs',
        tags: [tagsMap['nodejs']._id, tagsMap['websockets']._id, tagsMap['architecture']._id],
        coverImage: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1200&q=80',
        excerpt: 'Architecting resilient full-duplex communication pipelines across distributed Node.js worker pools using Redis pub/sub backplanes.',
        status: 'published',
        content: `# Building High-Throughput Event-Driven Microservices with WebSockets & Node.js\n\nTraditional request-response architectures struggle when applications demand instantaneous, bidirectional synchronization across thousands of concurrent clients. WebSockets provide an essential persistent, full-duplex TCP transport.\n\n## The Architectural Challenge: Scaling Beyond a Single Process\n\nWhen operating a clustered Node.js application, WebSocket connections terminate at specific worker processes. If client A connects to Worker 1 and client B connects to Worker 2, Worker 1 cannot natively broadcast messages to Client B without an intermediary pub/sub backbone.\n\n\`\`\`javascript\nconst { createServer } = require('http');\nconst { Server } = require('socket.io');\nconst { createClient } = require('redis');\nconst { createAdapter } = require('@socket.io/redis-adapter');\n\nconst httpServer = createServer();\nconst io = new Server(httpServer, { cors: { origin: '*' } });\nconst pubClient = createClient({ url: 'redis://localhost:6379' });\nconst subClient = pubClient.duplicate();\n\nPromise.all([pubClient.connect(), subClient.connect()]).then(() => {\n  io.adapter(createAdapter(pubClient, subClient));\n  console.log('Redis Pub/Sub adapter connected');\n});\n\`\`\`\n\n## Performance Benchmarks\n- **Throughput**: 45,000 broadcasts/sec per 4-core container\n- **Average P99 latency**: 3.2 milliseconds\n- **Memory footprint**: ~28KB per idle connected socket`,
        comments: [
          { author: usersMap['liam@cloudnative.io']._id, content: 'Spot on about the Redis adapter requirement. In Go services, we achieve a similar pattern with NATS JetStream, but the simplicity of the Redis adapter in Node is hard to beat.' },
          { author: usersMap['elena@systems.org']._id, content: 'What is your memory overhead under high socket reconnect storms? Did you notice GC pause spikes when 10k sockets reconnect simultaneously?' }
        ]
      },
      {
        author: usersMap['priya@frontend.dev']._id,
        title: 'Advanced React 19 State Patterns: Concurrent Rendering, Transitions & Server Actions',
        slug: 'advanced-react-19-state-patterns-concurrent-rendering-transitions-server-actions',
        tags: [tagsMap['react']._id, tagsMap['frontend']._id, tagsMap['performance']._id],
        coverImage: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?auto=format&fit=crop&w=1200&q=80',
        excerpt: 'An in-depth exploration of React 19 hooks including useActionState, useOptimistic, and concurrent rendering strategies.',
        status: 'published',
        content: `# Advanced React 19 State Patterns: Concurrent Rendering & Optimistic UI\n\nReact 19 brings fundamental refinements to async workflows and UI responsiveness. The days of orchestrating multi-state loading spinners with manual boolean toggles are officially behind us.\n\n## Embracing useActionState for Asynchronous Flows\n\n\`\`\`javascript\nimport { useActionState, useOptimistic } from 'react';\n\nexport function ProfileEditor({ currentUser }) {\n  const [state, formAction, isPending] = useActionState(updateProfile, currentUser);\n  const [optimisticName, setOptimisticName] = useOptimistic(state.name, (curr, next) => next);\n\n  return (\n    <form action={async (formData) => {\n      setOptimisticName(formData.get('name'));\n      await formAction(formData);\n    }}>\n      <input name="name" defaultValue={optimisticName} />\n      <button type="submit" disabled={isPending}>{isPending ? 'Saving...' : 'Update'}</button>\n    </form>\n  );\n}\n\`\`\``,
        comments: [
          { author: usersMap['alex@developer.io']._id, content: 'The useOptimistic hook has completely replaced our custom cache mutation wrappers. The declarative rollback behavior when a mutation fails is remarkably clean.' }
        ]
      },
      {
        author: usersMap['marcus@devops.co']._id,
        title: 'Zero-Downtime Kubernetes Deployments: Blue-Green & Canary Strategies with ArgoCD',
        slug: 'zero-downtime-kubernetes-deployments-blue-green-canary-strategies-argocd',
        tags: [tagsMap['kubernetes']._id, tagsMap['devops']._id, tagsMap['cloud']._id],
        coverImage: 'https://images.unsplash.com/photo-1667372393119-3d4c48d07fc9?auto=format&fit=crop&w=1200&q=80',
        excerpt: 'Step-by-step implementation of automated Canary rollouts and automated rollback triggers using Argo Rollouts and Prometheus metrics.',
        status: 'published',
        content: `# Zero-Downtime Kubernetes Deployments: Canary Strategies with ArgoCD\n\nShipping code to production dozens of times a day requires rock-solid release safety. Canary deployments allow us to expose a small percentage of real traffic to the new revision while analyzing error rates in real time.\n\n\`\`\`yaml\napiVersion: argoproj.io/v1alpha1\nkind: Rollout\nmetadata:\n  name: hashnode-api-rollout\nspec:\n  replicas: 10\n  strategy:\n    canary:\n      steps:\n      - setWeight: 5\n      - pause: { duration: 10m }\n      - setWeight: 20\n      - pause: { duration: 15m }\n\`\`\``,
        comments: [
          { author: usersMap['sofia@aiengineer.tech']._id, content: 'We use this exact setup for deploying our model inference microservices! The automated Prometheus check prevents OOM-killed models from ever reaching general traffic.' }
        ]
      },
      {
        author: usersMap['elena@systems.org']._id,
        title: 'Mastering MongoDB Compound Indexes & Aggregation Pipelines for Scale',
        slug: 'mastering-mongodb-compound-indexes-aggregation-pipelines-for-scale',
        tags: [tagsMap['mongodb']._id, tagsMap['database']._id, tagsMap['performance']._id],
        coverImage: 'https://images.unsplash.com/photo-1544383835-bda2bc66a55d?auto=format&fit=crop&w=1200&q=80',
        excerpt: 'Deep-dive into WiredTiger index b-trees, ESR indexing rules, pipeline stage ordering, and avoiding in-memory sort overflows.',
        status: 'published',
        content: `# Mastering MongoDB Compound Indexes & Aggregation Pipelines for Scale\n\nTo ensure a compound index covers filtering and sorting without requiring costly in-memory sort stages, arrange index keys in this exact order: Equality, Sort, Range (ESR).\n\n\`\`\`javascript\ndb.posts.createIndex(\n  { status: 1, createdAt: -1, author: 1 },\n  { name: "idx_posts_feed_esr" }\n);\n\`\`\``,
        comments: [
          { author: usersMap['alex@developer.io']._id, content: 'Following the ESR rule reduced our p95 database query latency from 80ms down to 3ms on our feed endpoints. Outstanding technical guide Elena!' }
        ]
      },
      {
        author: usersMap['liam@cloudnative.io']._id,
        title: 'Building Ultra-Low Latency APIs in Go with gRPC, Protobuf & Connection Pooling',
        slug: 'building-ultra-low-latency-apis-in-go-grpc-protobuf',
        tags: [tagsMap['golang']._id, tagsMap['microservices']._id, tagsMap['architecture']._id],
        coverImage: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=1200&q=80',
        excerpt: 'Benchmarking HTTP/JSON vs HTTP/2 gRPC binary serialization in Go microservices, including stream multiplexing and keepalive tuning.',
        status: 'published',
        content: `# Building Ultra-Low Latency APIs in Go with gRPC & Protocol Buffers\n\ngRPC leverages HTTP/2 multiplexing and Protobuf binary encoding to slash serialization latency by 74% compared to minified JSON over HTTP/1.1.\n\n\`\`\`protobuf\nsyntax = "proto3";\npackage publisher.v1;\nservice ArticleService {\n  rpc GetArticle (GetArticleRequest) returns (GetArticleResponse);\n}\n\`\`\``,
        comments: [
          { author: usersMap['marcus@devops.co']._id, content: 'How do you configure Envoy or Kubernetes ingress for gRPC load balancing across pods?' }
        ]
      },
      {
        author: usersMap['sofia@aiengineer.tech']._id,
        title: 'Production RAG Architecture: Chunking Strategies, HyDE & Hybrid Vector Search',
        slug: 'production-rag-architecture-chunking-hyde-hybrid-vector-search',
        tags: [tagsMap['ai']._id, tagsMap['python']._id, tagsMap['system-design']._id],
        coverImage: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80',
        excerpt: 'Overcoming semantic search retrieval blindspots by combining dense vector embeddings with sparse BM25 keyword rankings.',
        status: 'published',
        content: `# Production RAG Architecture: Hybrid Vector Search\n\nBy orchestrating reciprocal rank fusion between dense semantic vectors and sparse lexical search, we capture both conceptual nuance and exact keyword precision.\n\n\`\`\`python\nclass HybridRetriever:\n    def retrieve(self, query: str, top_k: int = 5):\n        bm25_scores = self.bm25.get_scores(query.lower().split(" "))\n        query_vec = self.embedder.encode(query)\n        # ... combine dense & sparse scores with Reciprocal Rank Fusion\n\`\`\``,
        comments: [
          { author: usersMap['elena@systems.org']._id, content: 'We implemented reciprocal rank fusion in MongoDB Atlas Vector Search and saw retrieval precision jump from 68% to 92%!' }
        ]
      },
      {
        author: usersMap['marcus@devops.co']._id,
        title: 'Docker Multi-Stage Builds: Reducing Node.js Image Size from 1.2GB to 45MB',
        slug: 'docker-multi-stage-builds-reducing-image-size',
        tags: [tagsMap['docker']._id, tagsMap['devops']._id, tagsMap['performance']._id],
        coverImage: 'https://images.unsplash.com/photo-1605745341112-85968b19335b?auto=format&fit=crop&w=1200&q=80',
        excerpt: 'Pruning toolchains, using Alpine and distroless base images, and setting non-root security contexts in production containers.',
        status: 'published',
        content: `# Docker Multi-Stage Builds: From 1.2GB Down to 45MB\n\n\`\`\`dockerfile\nFROM node:20-alpine AS builder\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci --only=production\nCOPY . .\nRUN npm run build\n\nFROM gcr.io/distroless/nodejs20-debian12:nonroot\nWORKDIR /app\nCOPY --from=builder /app /app\nUSER nonroot\nCMD ["dist/server.js"]\n\`\`\``,
        comments: [
          { author: usersMap['alex@developer.io']._id, content: 'Switching to distroless nonroot images cleared 100% of our automated security scans.' }
        ]
      },
      {
        author: usersMap['priya@frontend.dev']._id,
        title: 'Modern CSS Architecture: Design Tokens, CSS Modules & Container Queries',
        slug: 'modern-css-architecture-design-tokens-container-queries',
        tags: [tagsMap['frontend']._id, tagsMap['css']._id, tagsMap['web-development']._id],
        coverImage: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&w=1200&q=80',
        excerpt: 'Building scalable, maintainable design systems with CSS custom properties, component-scoped modules, and intrinsic responsiveness.',
        status: 'published',
        content: `# Modern CSS Architecture: Design Tokens & Container Queries\n\n\`\`\`css\n.post-card-container {\n  container-type: inline-size;\n  container-name: card;\n}\n\n@container card (min-width: 500px) {\n  .post-card {\n    flex-direction: row;\n    align-items: center;\n  }\n}\n\`\`\``,
        comments: [
          { author: usersMap['priya@frontend.dev']._id, content: 'Container queries have completely changed how we design shared UI component libraries.' }
        ]
      },
      {
        author: usersMap['alex@developer.io']._id,
        title: 'Hardening Node.js APIs: Rate Limiting, Helmet Security Headers & Distributed DDoS Defense',
        slug: 'hardening-nodejs-apis-rate-limiting-security-headers',
        tags: [tagsMap['security']._id, tagsMap['nodejs']._id, tagsMap['backend']._id],
        coverImage: 'https://images.unsplash.com/photo-1555949963-ff9fe0c870eb?auto=format&fit=crop&w=1200&q=80',
        excerpt: 'Comprehensive guide to securing production Express APIs: CSP policies, brute-force mitigation, and NoSQL query sanitization.',
        status: 'published',
        content: `# Hardening Node.js APIs: Rate Limiting & Enterprise Security\n\n\`\`\`javascript\nconst rateLimit = require('express-rate-limit');\nconst authLimiter = rateLimit({\n  windowMs: 15 * 60 * 1000,\n  max: 20,\n  message: { message: 'Too many login attempts' }\n});\n\`\`\``,
        comments: [
          { author: usersMap['marcus@devops.co']._id, content: 'Pairing Redis rate limiting with edge Cloudflare rules gives a bulletproof defense against credential stuffing.' }
        ]
      },
      {
        author: usersMap['elena@systems.org']._id,
        title: 'Designing Resilient Distributed Cache Architectures with Redis & Cache-Aside',
        slug: 'designing-resilient-distributed-cache-architectures-with-redis',
        tags: [tagsMap['redis']._id, tagsMap['system-design']._id, tagsMap['architecture']._id],
        coverImage: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1200&q=80',
        excerpt: 'Mitigating cache stampedes, dogpiling, and thundering herd problems using probabilistic early expiration and distributed mutex locks.',
        status: 'published',
        content: `# Designing Resilient Distributed Cache Architectures with Redis\n\n\`\`\`javascript\nasync function getArticleWithCacheAside(postId) {\n  const cached = await redis.get(\`post:\${postId}\`);\n  if (cached) return JSON.parse(cached);\n  // Mutex lock to prevent thundering herd\n  const lock = await redis.set(\`lock:\${postId}\`, '1', 'NX', 'EX', 5);\n}\n\`\`\``,
        comments: [
          { author: usersMap['alex@developer.io']._id, content: 'The distributed mutex lock technique saved our database cluster on Black Friday.' }
        ]
      }
    ];

    for (const art of articles) {
      const post = await Post.create({
        author: art.author,
        title: art.title,
        slug: art.slug,
        tags: art.tags,
        coverImage: art.coverImage,
        excerpt: art.excerpt,
        status: art.status,
        content: art.content,
        likes: [usersMap['alex@developer.io']._id, usersMap['priya@frontend.dev']._id]
      });

      for (const comm of art.comments) {
        await Comment.create({
          post: post._id,
          author: comm.author,
          content: comm.content
        });
      }

      await Activity.create({
        type: 'article_published',
        user: art.author,
        post: post._id,
        text: `published "${art.title}"`
      });
    }
    console.log(`Created ${articles.length} articles with comments and activity.`);

    // 4. Lounge messages
    const loungeMessages = [
      {
        sender: usersMap['sofia@aiengineer.tech']._id,
        content: 'Hey everyone! Just published a deep dive on Hybrid Vector Search (BM25 + Dense Vectors) for RAG systems.',
        codeSnippet: {
          code: 'bm25_scores = bm25.get_scores(query.split(" "))\ncombined_score = (dense_weight * dense_score) + (sparse_weight * bm25_scores)',
          language: 'python'
        }
      },
      {
        sender: usersMap['alex@developer.io']._id,
        content: 'Awesome read Sofia! We are looking to incorporate that into our internal documentation search.'
      },
      {
        sender: usersMap['marcus@devops.co']._id,
        content: 'Quick Docker tip for anyone building Alpine images with Node 20: make sure to use multi-stage builds with distroless runtime to cut image sizes down to under 50MB.',
        codeSnippet: {
          code: 'FROM node:20-alpine AS builder\n# ... build steps\nFROM gcr.io/distroless/nodejs20-debian12:nonroot\nCOPY --from=builder /app /app',
          language: 'bash'
        }
      },
      {
        sender: usersMap['priya@frontend.dev']._id,
        content: 'Anyone already experimenting with React 19 useActionState in production apps? The optimistic UI updates feel instantaneous!'
      },
      {
        sender: usersMap['liam@cloudnative.io']._id,
        content: 'Just deployed our first internal gRPC service in Go. The sub-millisecond serialization latency is incredible compared to JSON over HTTP/1.1.'
      }
    ];

    for (const msg of loungeMessages) {
      await ChatMessage.create(msg);
    }
    console.log(`Created ${loungeMessages.length} Lounge chat messages.`);

    console.log('✅ Database seeded successfully with real-world developer content!');
  } catch (error) {
    console.error('Seed error:', error);
  }
};

// Execute if run directly
if (require.main === module) {
  seedData().then(async () => {
    await disconnectDB();
    process.exit(0);
  });
}

module.exports = seedData;
