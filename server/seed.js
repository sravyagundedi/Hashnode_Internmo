require('dotenv').config();
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const User = require('./models/User');
const Tag = require('./models/Tag');
const Post = require('./models/Post');
const { slugify } = require('./utils/slugify');

const seedData = async () => {
  let mongodInstance = null;
  try {
    const mongoUri = process.env.MONGO_URI;
    let connected = false;

    if (mongoose.connection.readyState === 1) {
      connected = true;
    } else if (mongoUri && process.env.USE_MEMORY_DB !== 'true') {
      try {
        await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 3000 });
        console.log(`Connected to MongoDB: ${mongoose.connection.host}`);
        connected = true;
      } catch (err) {
        console.warn(`Could not connect to ${mongoUri}: ${err.message}`);
        console.log('Falling back to in-memory database for seeding...');
      }
    }

    if (!connected) {
      mongodInstance = await MongoMemoryServer.create();
      const uri = mongodInstance.getUri();
      await mongoose.connect(uri);
      console.log(`Connected to In-Memory MongoDB for seeding: ${uri}`);
    }

    // Clear existing data
    await User.deleteMany({});
    await Tag.deleteMany({});
    await Post.deleteMany({});
    console.log('Cleared existing database records.');

    // 1. Create Users
    const usersData = [
      {
        name: 'Alex Rivera',
        email: 'alex@example.com',
        password: 'password123',
        bio: 'Full-stack Architect & Open Source enthusiast. Writing about Node.js microservices and clean architecture.',
        avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=250&q=80'
      },
      {
        name: 'Sarah Chen',
        email: 'sarah@example.com',
        password: 'password123',
        bio: 'Senior DevOps & Cloud Engineer. Specializing in Kubernetes, CI/CD pipelines, and Python automations.',
        avatarUrl: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=250&q=80'
      },
      {
        name: 'David Kim',
        email: 'david@example.com',
        password: 'password123',
        bio: 'Frontend specialist obsessing over React performance, web vitals, and modern CSS architecture.',
        avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=250&q=80'
      }
    ];

    const createdUsers = [];
    for (const u of usersData) {
      const user = await User.create(u);
      createdUsers.push(user);
    }
    console.log(`Created ${createdUsers.length} demo users.`);

    // 2. Create Tags
    const tagsData = [
      { name: 'react', slug: 'react' },
      { name: 'javascript', slug: 'javascript' },
      { name: 'nodejs', slug: 'nodejs' },
      { name: 'python', slug: 'python' },
      { name: 'devops', slug: 'devops' },
      { name: 'docker', slug: 'docker' },
      { name: 'mongodb', slug: 'mongodb' },
      { name: 'architecture', slug: 'architecture' }
    ];

    const createdTags = await Tag.insertMany(tagsData);
    const tagMap = {};
    createdTags.forEach((t) => {
      tagMap[t.name] = t._id;
    });
    console.log(`Created ${createdTags.length} tags.`);

    // 3. Create Posts (mix of published & drafts, with code blocks)
    const postsData = [
      {
        title: 'Mastering Async/Await Patterns in Modern Node.js',
        slug: 'mastering-async-await-patterns-in-modern-nodejs',
        coverImage: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80',
        author: createdUsers[0]._id,
        tags: [tagMap['nodejs'], tagMap['javascript'], tagMap['architecture']],
        status: 'published',
        excerpt: 'Dive deep into asynchronous JavaScript with error handling patterns, concurrency control using Promise.allSettled, and best practices for production APIs.',
        content: `# Mastering Async/Await Patterns in Modern Node.js

Asynchronous programming in JavaScript has evolved dramatically from callback hell to Promises, and now to clean, imperative-looking \`async/await\` syntax.

However, writing asynchronous code that is resilient in production requires understanding how the event loop handles rejections, resource cleanup, and concurrency.

## Safe Parallel Execution with Promise.allSettled

Often engineers use \`Promise.all\`, but it short-circuits on the first rejection:

\`\`\`javascript
// Dangerous when individual failures should not crash the batch:
const results = await Promise.all(items.map(fetchItemData));
\`\`\`

A more resilient pattern uses \`Promise.allSettled\`:

\`\`\`javascript
async function fetchBatchSafely(userIds) {
  const promises = userIds.map(async (id) => {
    try {
      const res = await fetch(\`https://api.example.com/users/\${id}\`);
      if (!res.ok) throw new Error(\`Failed with status \${res.status}\`);
      return await res.json();
    } catch (err) {
      console.warn(\`User \${id} failed: \${err.message}\`);
      return null;
    }
  });

  const results = await Promise.allSettled(promises);
  return results
    .filter(r => r.status === 'fulfilled' && r.value !== null)
    .map(r => r.value);
}
\`\`\`

## Async Error Handling in Express

Always forward errors to your centralized error handler:

\`\`\`javascript
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

app.get('/api/users/:id', asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }
  res.json(user);
}));
\`\`\`

Happy coding!`
      },
      {
        title: 'Building Resilient Microservices with Docker and Node.js',
        slug: 'building-resilient-microservices-with-docker-and-nodejs',
        coverImage: 'https://images.unsplash.com/photo-1605379399642-870262d3d051?auto=format&fit=crop&w=1200&q=80',
        author: createdUsers[0]._id,
        tags: [tagMap['nodejs'], tagMap['docker'], tagMap['architecture']],
        status: 'published',
        excerpt: 'A complete guide to containerizing Node.js applications with multi-stage builds, non-root users, and health checks.',
        content: `# Building Resilient Microservices with Docker and Node.js

Containerizing Node.js applications requires more than just \`FROM node:alpine\`. In this article, we look at production-ready multi-stage Dockerfiles.

## The Production Dockerfile

\`\`\`dockerfile
# Stage 1: Build & Dependencies
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

# Stage 2: Final Runtime
FROM node:20-alpine
ENV NODE_ENV=production
WORKDIR /app

# Run as non-privileged user for security
USER node

COPY --chown=node:node --from=builder /app/node_modules ./node_modules
COPY --chown=node:node . .

EXPOSE 5000
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s CMD wget --spider http://localhost:5000/api/health || exit 1

CMD ["node", "server.js"]
\`\`\`

## Graceful Shutdown in Node.js

Always respond to \`SIGTERM\` and \`SIGINT\` signals from Docker:

\`\`\`javascript
const server = app.listen(PORT);

const shutdown = () => {
  console.log('Received kill signal, shutting down gracefully...');
  server.close(() => {
    console.log('Closed out remaining connections');
    process.exit(0);
  });
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
\`\`\`
`
      },
      {
        title: 'CI/CD Pipelines: Automated Testing and Deployments with Bash and Python',
        slug: 'cicd-pipelines-automated-testing-and-deployments',
        coverImage: 'https://images.unsplash.com/photo-1618401471353-b98aedd04e11?auto=format&fit=crop&w=1200&q=80',
        author: createdUsers[1]._id,
        tags: [tagMap['devops'], tagMap['python'], tagMap['docker']],
        status: 'published',
        excerpt: 'Automate build verification, linting, and health checks across cloud environments using simple Python scripts and shell utilities.',
        content: `# CI/CD Pipelines: Automated Testing and Deployments

Automating routine deployment verification saves hours of debugging staging drifts.

## Deployment Health Verification Script

Here is an automated deployment verifier written in Python:

\`\`\`python
import time
import requests
import sys

def verify_service(url: str, retries: int = 5, delay: int = 5) -> bool:
    print(f"Checking health at {url}...")
    for attempt in range(1, retries + 1):
        try:
            response = requests.get(url, timeout=3)
            if response.status_code == 200:
                print(f"Service healthy on attempt {attempt}: {response.json()}")
                return True
        except requests.exceptions.RequestException as e:
            print(f"Attempt {attempt}/{retries} failed: {e}")
        time.sleep(delay)
    return False

if __name__ == "__main__":
    target = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5000/api/health"
    if not verify_service(target):
        sys.exit(1)
\`\`\`

## Automated Git Tagging in Bash

\`\`\`bash
#!/usr/bin/env bash
set -euo pipefail

VERSION=$(node -p "require('./package.json').version")
echo "Creating release tag for version v$VERSION"

git tag -a "v$VERSION" -m "Release v$VERSION"
git push origin "v$VERSION"
echo "Deployment triggered successfully!"
\`\`\`
`
      },
      {
        title: 'Kubernetes Cluster Provisioning: Infrastructure as Code Tips',
        slug: 'kubernetes-cluster-provisioning-iac-tips',
        coverImage: 'https://images.unsplash.com/photo-1667372393119-3d4c48d07fc9?auto=format&fit=crop&w=1200&q=80',
        author: createdUsers[1]._id,
        tags: [tagMap['devops'], tagMap['docker'], tagMap['architecture']],
        status: 'published',
        excerpt: 'Practical patterns for configuring Kubernetes manifests, ingress controllers, and resource limits without headaches.',
        content: `# Kubernetes Cluster Provisioning: Infrastructure as Code Tips

Running production containers on Kubernetes requires structured manifest management.

## Setting Resource Limits

Always declare requests and limits to ensure Kubernetes scheduler assigns pods effectively:

\`\`\`yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: hashnode-api
spec:
  replicas: 3
  template:
    spec:
      containers:
      - name: api
        image: hashnode/api:1.0.0
        resources:
          requests:
            memory: "128Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
\`\`\`
`
      },
      {
        title: 'Optimizing React 18: Concurrent Rendering and Memoization Deep Dive',
        slug: 'optimizing-react-18-concurrent-rendering-and-memoization',
        coverImage: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?auto=format&fit=crop&w=1200&q=80',
        author: createdUsers[2]._id,
        tags: [tagMap['react'], tagMap['javascript']],
        status: 'published',
        excerpt: 'Understand when to use useMemo, useCallback, and React.memo, and how React 18 transitions prevent UI freezing.',
        content: `# Optimizing React 18: Concurrent Rendering and Memoization

React 18 brought concurrent features like \`useTransition\` and \`useDeferredValue\`. Let's explore how they compare with traditional memoization.

## Debouncing vs useDeferredValue

When filtering large lists in real-time, \`useDeferredValue\` allows React to yield to user keystrokes:

\`\`\`javascript
import React, { useState, useDeferredValue, useMemo } from 'react';

function SearchList({ items }) {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);

  const filteredItems = useMemo(() => {
    return items.filter(item => 
      item.title.toLowerCase().includes(deferredQuery.toLowerCase())
    );
  }, [items, deferredQuery]);

  return (
    <div>
      <input 
        value={query} 
        onChange={(e) => setQuery(e.target.value)} 
        placeholder="Filter posts..." 
      />
      <ul>
        {filteredItems.map(item => (
          <li key={item.id}>{item.title}</li>
        ))}
      </ul>
    </div>
  );
}
\`\`\`

## When NOT to use useMemo

Don't wrap simple primitive calculations:
- Calculating array length
- Simple string concatenations
- Lightweight boolean toggles

Only memoize expensive operations (transforming large datasets) or reference stability for dependencies of \`useEffect\`.
`
      },
      {
        title: 'State Management in 2026: Why React Context is Enough for Most Apps',
        slug: 'state-management-why-react-context-is-enough',
        coverImage: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80',
        author: createdUsers[2]._id,
        tags: [tagMap['react'], tagMap['javascript'], tagMap['architecture']],
        status: 'published',
        excerpt: 'Avoid over-engineering with third-party libraries. Modern React Context combined with custom hooks solves 90% of global state needs.',
        content: `# State Management: Why React Context is Enough

Too many web projects start by introducing heavy state management libraries before they even need them.

## The Clean AuthContext Pattern

Here is the exact pattern we use:

\`\`\`javascript
import { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [status, setStatus] = useState('loading');

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    setStatus('guest');
  };

  return (
    <AuthContext.Provider value={{ user, token, status, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
\`\`\`

Clean, testable, and zero dependencies!
`
      },
      {
        title: 'High-Performance MongoDB Indexing Strategies for Developer Platforms',
        slug: 'high-performance-mongodb-indexing-strategies',
        coverImage: 'https://images.unsplash.com/photo-1544383835-bda2bc66a55d?auto=format&fit=crop&w=1200&q=80',
        author: createdUsers[0]._id,
        tags: [tagMap['mongodb'], tagMap['nodejs'], tagMap['architecture']],
        status: 'published',
        excerpt: 'How compound indexes, sparse indexes, and collation can take your query execution time from 200ms to under 2ms.',
        content: `# High-Performance MongoDB Indexing Strategies

Indexes are the difference between an application that slows down to a crawl and one that handles thousands of concurrent requests effortlessly.

## Creating Compound Indexes

\`\`\`javascript
// Schema index for querying published posts sorted by date:
postSchema.index({ status: 1, createdAt: -1 });

// Querying with exact match on status and sort on createdAt:
const posts = await Post.find({ status: 'published' }).sort({ createdAt: -1 });
\`\`\`

## Text Indexes for Search

\`\`\`javascript
postSchema.index({ title: 'text', content: 'text' });
\`\`\`
`
      },
      {
        title: 'Designing Clean REST APIs with Node.js and Express',
        slug: 'designing-clean-rest-apis-with-nodejs-and-express',
        coverImage: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=1200&q=80',
        author: createdUsers[0]._id,
        tags: [tagMap['nodejs'], tagMap['javascript'], tagMap['architecture']],
        status: 'published',
        excerpt: 'Uniform error responses, proper HTTP status codes, and bulletproof controller-service separation.',
        content: `# Designing Clean REST APIs with Node.js and Express

A predictable REST API makes front-end integration smooth and reduces bug reports.

## Consistent Error Responses

Every error returned by your API should follow the same JSON shape:

\`\`\`json
{
  "message": "Resource not found",
  "stack": "Error: Resource not found\\n    at ..."
}
\`\`\`
`
      },
      {
        title: 'Draft: Modern Python Concurrency with AsyncIO (Work in Progress)',
        slug: 'draft-modern-python-concurrency-with-asyncio',
        coverImage: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1200&q=80',
        author: createdUsers[1]._id,
        tags: [tagMap['python']],
        status: 'draft',
        excerpt: 'Notes on event loops, tasks, and handling I/O bound bottlenecks in Python 3.12.',
        content: `# Modern Python Concurrency with AsyncIO

This is a draft article exploring asyncio event loops and thread executors.

\`\`\`python
import asyncio

async def fetch_data(id):
    await asyncio.sleep(1)
    return {"id": id, "status": "done"}

async def main():
    tasks = [fetch_data(i) for i in range(5)]
    results = await asyncio.gather(*tasks)
    print(results)

asyncio.run(main())
\`\`\`
`
      },
      {
        title: 'Draft: CSS Subgrid and Container Queries in Production',
        slug: 'draft-css-subgrid-and-container-queries',
        coverImage: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&w=1200&q=80',
        author: createdUsers[2]._id,
        tags: [tagMap['react'], tagMap['javascript']],
        status: 'draft',
        excerpt: 'Draft exploring modern CSS container queries for component-driven UI cards.',
        content: `# CSS Subgrid and Container Queries in Production

Container queries allow cards to style themselves based on their parent container rather than viewport width.

\`\`\`css
.card-container {
  container-type: inline-size;
}

@container (min-width: 450px) {
  .post-card {
    display: flex;
    flex-direction: row;
  }
}
\`\`\`
`
      }
    ];

    for (const p of postsData) {
      await Post.create(p);
    }
    console.log(`Created ${postsData.length} posts (8 published, 2 drafts).`);

    console.log('\n=============================================');
    console.log('Seeding completed successfully!');
    console.log('Demo Credentials:');
    usersData.forEach((u) => {
      console.log(`  - ${u.name} | Email: ${u.email} | Password: ${u.password}`);
    });
    console.log('=============================================\n');

    if (require.main === module) {
      if (mongodInstance) {
        await mongodInstance.stop();
      }
      await mongoose.connection.close();
      process.exit(0);
    }
  } catch (error) {
    console.error('Seeding failed:', error);
    if (require.main === module) {
      if (mongodInstance) {
        await mongodInstance.stop();
      }
      process.exit(1);
    }
  }
};

if (require.main === module) {
  seedData();
}

module.exports = seedData;

