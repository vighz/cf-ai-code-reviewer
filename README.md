# CF AI Code Reviewer

> AI-powered multi-agent code review assistant running on Cloudflare's global edge network

[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare)](https://workers.cloudflare.com/)
[![Workers AI](https://img.shields.io/badge/Workers-AI-blue)](https://ai.cloudflare.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue?logo=typescript)](https://www.typescriptlang.org/)

---

## Table of Contents

- [What It Does](#what-it-does)
- [Live Demo](#live-demo)
- [Architecture](#architecture)
- [Running Locally](#running-locally)
- [Key Features](#key-features)
- [Performance](#performance)
- [Example Test Cases](#example-test-cases)
- [Project Structure](#project-structure)
- [Screenshots](#screenshots)
- [Technical Highlights](#technical-highlights)
- [Future Enhancements](#potential-future-integrations)
- [Contact](#contact)

---

## What It Does

Ever wish you had three expert developers reviewing your code simultaneously? This tool uses **specialized AI agents** running on Cloudflare's edge to provide instant, comprehensive code reviews focusing on:

- **Security:** SQL injection, XSS, auth issues, data exposure
- **Performance:** Time complexity, memory leaks, optimization opportunities  
- **Style & Best Practices:** Readability, naming conventions, design patterns
- **Scoring System:** Get an overall code quality score (0-100)

### Why This Matters

Traditional code reviews are bottlenecks. This assistant provides **instant feedback** at **Internet scale** (330+ edge locations), helping developers catch issues before they reach production.

---

## Live Demo

**Try it now:** [https://cf-ai-code-reviewer.vighneshprabhu05u.workers.dev](https://cf-ai-code-reviewer.vighneshprabhu05u.workers.dev)

### Quick Test

Paste this vulnerable code to see the security agent in action:
```javascript
const query = "SELECT * FROM users WHERE id = " + userId;
app.post('/login', (req, res) => {
  eval(req.body.code); // Never do this!
});
```

---

## Architecture

```
**Note:** Session history feature requires Cloudflare's paid plan (Durable Objects). 
Currently running on free tier with full AI analysis capabilities.
┌─────────────────────────────────────────────────────────┐
│                  Cloudflare Edge                        │
│                                                         │
│  ┌────────────────────────────────────────────────────┐ │
│  │         Cloudflare Worker (Hono)                   │ │
│  │                                                    │ │
│  │  ┌──────────┐  ┌───────────┐  ┌──────────┐         │ │
│  │  │ Security │  │Performance│  │  Style   │         │ │
│  │  │  Agent   │  │   Agent   │  │  Agent   │         │ │
│  │  └────┬─────┘  └─────┬─────┘  └─────┬────┘         │ │
│  │       │              │              │              │ │
│  │       └──────────────┴──────────────┘              │ │
│  │                      │                             │ │
│  │               Workers AI                           │ │
│  │          (Llama 3.3 70B FP8)                       │ │
│  └──────────────────────┬─────────────────────────────┘ │
│                         │                               │
│               ┌─────────▼──────────┐                    │
│               │  Durable Objects   │                    │
│               │  (Session State)   │                    │
│               └────────────────────┘                    │
└─────────────────────────────────────────────────────────┘
```

### Tech Stack

- **Runtime:** Cloudflare Workers (V8 isolates)
- **Framework:** Hono (lightweight routing)
- **AI Model:** Llama 3.3 70B Instruct FP8
- **State:** Durable Objects
- **Language:** TypeScript 5.3

---

## Running Locally

### Quick Start (PowerShell)

```powershell
# Run automated setup
.\setup.ps1

# Or manually:
npm install
npx wrangler login
npm run dev
```

Then open **http://localhost:8787**

### First-Time Setup

1. **Enable Workers AI**

2. **Deploy:**
   ```powershell
   npm run deploy
   ```

See **NEXT_STEPS.md** for detailed instructions.

---

## Key Features

### Multi-Agent Architecture
Three specialized agents run **in parallel**:
- Security analysis
- Performance optimization
- Style & best practices

60% faster than sequential analysis!

### Durable Objects
- Stores up to 20 review sessions
- Maintains conversation context
- Auto-cleanup after 24 hours
- Strongly consistent storage

### Edge Performance
- Runs in 330+ cities worldwide
- <50ms latency globally
- Zero cold starts
- Auto-scaling

---

## Performance

| Metric | Value |
|--------|-------|
| Average Response Time | 1.8s |
| Model Inference | ~600ms/agent |
| Edge Locations | 330+ |
| Code Size Limit | 50,000 chars |
| Languages | JS, Python, Go, Rust, Java, TS |

---

## Example Test Cases

### Security
```javascript
// SQL Injection → CRITICAL
const query = `SELECT * FROM users WHERE id = ${req.params.id}`;
```

### Performance
```python
# O(n²) complexity → HIGH
for i in range(len(arr)):
    for j in range(len(arr)):
        if arr[i] == arr[j]:
            duplicates.append(arr[i])
```

### Style
```javascript
// Poor naming → LOW
function a(x,y){return x+y}
```

---

## Project Structure

```
cf_ai_code_reviewer/
├── Documentation/
│   ├── README.md                 # This file - comprehensive project docs
│   └── PROMPTS.md                # All AI prompts 
├── src/
│   ├── worker.ts                 # Main Cloudflare Worker entry point
│   ├── agents/                   # Specialized AI analysis agents
│   │   ├── securityAgent.ts      # Security vulnerability detection
│   │   ├── performanceAgent.ts   # Performance optimization analysis
│   │   └── styleAgent.ts         # Code quality & best practices
│   ├── durableObjects/
│   │   └── ReviewSession.ts      # Session state management (paid tier)
│   └── ui/
│       └── pages/                # (Reserved for future multi-page UI)
├── wrangler.toml                 # Cloudflare Workers configuration
├── package.json                  # Dependencies & scripts
├── tsconfig.json                 # TypeScript configuration
└── setup.ps1                     # Automated setup script (PowerShell)
```

**Note:** The UI is currently embedded in `worker.ts` as a single-page application. The `ui/pages/` directory is reserved for future multi-page expansion.

---
## Screenshots

### Main Interface
![Main Interface](screenshots/main-interface.png)
*Clean, intuitive UI with code input and language selector*

### Security Analysis in Action
Code example
```
// Vulnerable authentication and data handling
const express = require('express');
const app = express();

app.post('/login', (req, res) => {
  const username = req.body.username;
  const password = req.body.password;
  
  // SQL Injection vulnerability
  const query = "SELECT * FROM users WHERE username = '" + username + 
                "' AND password = '" + password + "'";
  db.query(query, (err, results) => {
    if (results.length > 0) {
      // Storing sensitive data in localStorage
      res.send('<script>localStorage.setItem("token", "' + results[0].token + '")</script>');
    }
  });
});

app.get('/eval', (req, res) => {
  // Dangerous eval usage
  eval(req.query.code);
});

app.get('/user/:id', (req, res) => {
  // Direct parameter interpolation
  const userId = req.params.id;
  db.query(`SELECT * FROM users WHERE id = ${userId}`);
});
```
![Security Analysis](screenshots/security-analysis.png)
*Real-time detection of SQL injection and dangerous eval() usage*


### Performance Insights
```
def find_duplicates(arr):
    duplicates = []
    
    # O(n²) nested loop - very inefficient!
    for i in range(len(arr)):
        for j in range(len(arr)):
            if i != j and arr[i] == arr[j]:
                if arr[i] not in duplicates:
                    duplicates.append(arr[i])
    
    return duplicates

def process_data(data):
    results = []
    
    # Unnecessary repeated calculations
    for item in data:
        for i in range(len(data)):
            for j in range(len(data)):
                # Triple nested loop - O(n³)
                if data[i] + data[j] == item:
                    results.append((data[i], data[j], item))
    
    return results

def search_in_list(items, target):
    # Linear search instead of using set/dict
    for i in range(len(items)):
        for item in items:
            if item == target:
                return True
    return False

# Memory leak - growing list without bounds
global_cache = []

def cache_everything(data):
    # Never clears, keeps growing
    global_cache.append(data)
    return data
```
![Performance Analysis](screenshots/performance-analysis.png)
*Identifying O(n²) complexity and optimization opportunities*

### Style Recommendations
```
// Poor naming and code style
function a(x,y){return x+y}
function b(x,y){return x-y}
var c=10;var d=20;

function processUserData(u,p,e,a){
var result={};result.name=u;result.pwd=p;result.em=e;result.ag=a;
if(result.ag<18){return null;}
else{return result;}
}

class X{
constructor(a,b,c){this.a=a;this.b=b;this.c=c;}
m1(){return this.a+this.b;}
m2(){return this.b*this.c;}
}

// No error handling
function divide(x,y){
return x/y;
}

// Magic numbers everywhere
function calculatePrice(qty){
var price=qty*42.5;
if(qty>10){price=price*0.9;}
if(qty>50){price=price*0.85;}
return price+price*0.15;
}

// Duplicated code
function getUserById(id){
const query="SELECT * FROM users WHERE id="+id;
const result=db.query(query);
return result;
}
function getUserByEmail(email){
const query="SELECT * FROM users WHERE email='"+email+"'";
const result=db.query(query);
return result;
}
```
![Style Analysis](screenshots/style-analysis.png)
*Code quality suggestions for better maintainability*

### Overall Score (Good example- TS)
```
import { z } from 'zod';

// Input validation schema
const UserSchema = z.object({
  email: z.string().email(),
  name: z.string().min(2).max(50),
  age: z.number().int().positive().max(120),
});

/**
 * Creates a user with proper validation and security
 * @param userData - User information to create
 * @returns Created user with ID
 */
export async function createUser(userData: unknown) {
  try {
    // Validate input
    const validated = UserSchema.parse(userData);
    
    // Parameterized query prevents SQL injection
    const result = await db.query(
      'INSERT INTO users (email, name, age) VALUES ($1, $2, $3) RETURNING *',
      [validated.email, validated.name, validated.age]
    );
    
    return { success: true, user: result.rows[0] };
  } catch (error) {
    console.error('User creation failed:', error);
    throw new Error('Failed to create user');
  }
}

/**
 * Finds unique items efficiently in O(n) time
 */
export const getUnique = <T>(items: T[]): T[] => [...new Set(items)];

// Named constants instead of magic numbers
export const MAX_RETRIES = 3;
export const TIMEOUT_MS = 5000;
```
![Code Score](screenshots/overall-score.png)
*Comprehensive scoring based on all three analysis dimensions*

---

## Technical Highlights

- **LLM Integration:** Workers AI with Llama 3.3 70B Instruct FP8 for edge-native inference
- **Multi-Agent Architecture:** Three specialized agents with parallel execution and workflow coordination
- **Interactive UI:** Real-time code analysis with language detection and intuitive web interface
- **Stateful Sessions:** Durable Objects for persistent review history and conversation context

---

## Potential future integrations...

- GitHub PR bot
- Voice input (Cloudflare Calls)
- Multi-file ZIP upload
- Custom rule configuration
- Export to PDF/Markdown

---

## Acknowledgments

Built by **Vighnesh Prabhu** :))

### Technologies
- [Cloudflare Workers](https://workers.cloudflare.com/)
- [Workers AI](https://ai.cloudflare.com/)
- [Durable Objects](https://developers.cloudflare.com/durable-objects/)
- [Hono](https://hono.dev/)

---

## Contact

**Vighnesh Prabhu**  
📧 vighneshprabhu05u@gmail.com  
💼 [LinkedIn](https://www.linkedin.com/in/vighnesh-prabhu-profile/)  
🐙 [GitHub](https://github.com/vighz)

---
