import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { runSecurityAnalysis } from './agents/securityAgent';
import { runPerformanceAnalysis } from './agents/performanceAgent';
import { runStyleAnalysis } from './agents/styleAgent';

// Types
export interface Env {
  AI: Ai;
  REVIEW_SESSION?: DurableObjectNamespace; // Optional for free tier
}

export interface ReviewRequest {
  code: string;
  language: string;
  sessionId?: string;
}

export interface AgentResult {
  agent: string;
  findings: Array<{
    severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
    title: string;
    description: string;
    line?: number;
    suggestion?: string;
  }>;
  summary: string;
  score: number; // 0-100
}

// Create Hono app
const app = new Hono<{ Bindings: Env }>();

// Enable CORS for all routes
app.use('/*', cors());

// Health check
app.get('/health', (c) => {
  return c.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// Main review endpoint
app.post('/api/review', async (c) => {
  try {
    const body = await c.req.json<ReviewRequest>();
    const { code, language, sessionId } = body;

    // Validation
    if (!code || code.length === 0) {
      return c.json({ error: 'Code is required' }, 400);
    }

    if (code.length > 50000) {
      return c.json({ error: 'Code exceeds maximum length of 50,000 characters' }, 400);
    }

    const detectedLanguage = language || detectLanguage(code);

    // Get or create session (only if Durable Objects enabled)
    let session;
    if (sessionId && c.env.REVIEW_SESSION) {
      const id = c.env.REVIEW_SESSION.idFromName(sessionId);
      session = c.env.REVIEW_SESSION.get(id);
    }

    // Run agents in parallel for speed
    const startTime = Date.now();
    const [security, performance, style] = await Promise.all([
      runSecurityAnalysis(code, detectedLanguage, c.env),
      runPerformanceAnalysis(code, detectedLanguage, c.env),
      runStyleAnalysis(code, detectedLanguage, c.env),
    ]);

    const executionTime = Date.now() - startTime;

    // Calculate overall score
    const overallScore = Math.round(
      (security.score + performance.score + style.score) / 3
    );

    const result = {
      sessionId: sessionId || generateSessionId(),
      timestamp: new Date().toISOString(),
      language: detectedLanguage,
      codeLength: code.length,
      executionTime,
      overallScore,
      results: {
        security,
        performance,
        style,
      },
      summary: generateOverallSummary(security, performance, style, overallScore),
    };

    // Store in session if exists
    if (session) {
      await session.fetch(new Request('http://internal/store', {
        method: 'POST',
        body: JSON.stringify({ review: result, code }),
      }));
    }

    return c.json(result);
  } catch (error) {
    console.error('Review error:', error);
    return c.json(
      {
        error: 'Failed to analyze code',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      500
    );
  }
});

// Get session history (requires paid plan with Durable Objects)
app.get('/api/session/:id', async (c) => {
  try {
    if (!c.env.REVIEW_SESSION) {
      return c.json({ 
        error: 'Session history requires Durable Objects (paid plan)',
        message: 'Upgrade to access session history feature' 
      }, 503);
    }

    const sessionId = c.req.param('id');
    const id = c.env.REVIEW_SESSION.idFromName(sessionId);
    const session = c.env.REVIEW_SESSION.get(id);

    const response = await session.fetch(
      new Request('http://internal/history', { method: 'GET' })
    );

    return new Response(response.body, {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Session fetch error:', error);
    return c.json({ error: 'Failed to fetch session' }, 500);
  }
});

// Serve static frontend (if not using Pages)
app.get('/', (c) => {
  return c.html(getIndexHTML());
});

// Helper functions
function detectLanguage(code: string): string {
  // Simple language detection based on syntax patterns
  if (code.includes('function') || code.includes('const') || code.includes('let')) {
    return 'javascript';
  } else if (code.includes('def ') || code.includes('import ')) {
    return 'python';
  } else if (code.includes('package ') || code.includes('func ')) {
    return 'go';
  } else if (code.includes('fn ') || code.includes('impl ')) {
    return 'rust';
  } else if (code.includes('public class') || code.includes('private ')) {
    return 'java';
  }
  return 'unknown';
}

function generateSessionId(): string {
  return `session_${Date.now()}_${Math.random().toString(36).substring(7)}`;
}

function generateOverallSummary(
  security: AgentResult,
  performance: AgentResult,
  style: AgentResult,
  overallScore: number
): string {
  const criticalIssues = [security, performance, style].reduce(
    (count, result) =>
      count +
      result.findings.filter((f) => f.severity === 'critical' || f.severity === 'high')
        .length,
    0
  );

  if (overallScore >= 90) {
    return `Excellent code! ${criticalIssues === 0 ? 'No critical issues found.' : `However, ${criticalIssues} critical issues need attention.`}`;
  } else if (overallScore >= 70) {
    return `Good code with room for improvement. ${criticalIssues} critical issues detected.`;
  } else if (overallScore >= 50) {
    return `Code needs significant improvements. ${criticalIssues} critical issues require immediate attention.`;
  } else {
    return `Major issues detected (${criticalIssues} critical). Comprehensive refactoring recommended.`;
  }
}

function getIndexHTML(): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>CF AI Code Reviewer</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      padding: 20px;
    }
    .container {
      max-width: 1200px;
      margin: 0 auto;
      background: white;
      border-radius: 12px;
      padding: 40px;
      box-shadow: 0 20px 60px rgba(0,0,0,0.3);
    }
    h1 {
      color: #F38020;
      margin-bottom: 10px;
      font-size: 2.5em;
    }
    .subtitle {
      color: #666;
      margin-bottom: 30px;
    }
    textarea {
      width: 100%;
      min-height: 300px;
      padding: 15px;
      border: 2px solid #ddd;
      border-radius: 8px;
      font-family: 'Courier New', monospace;
      font-size: 14px;
      resize: vertical;
    }
    button {
      background: #F38020;
      color: white;
      border: none;
      padding: 15px 30px;
      border-radius: 8px;
      font-size: 16px;
      font-weight: bold;
      cursor: pointer;
      margin-top: 20px;
      transition: background 0.3s;
    }
    button:hover { background: #d66f1a; }
    button:disabled { background: #ccc; cursor: not-allowed; }
    .results {
      margin-top: 30px;
      display: none;
    }
    .results.show { display: block; }
    .agent-result {
      background: #f8f9fa;
      padding: 20px;
      border-radius: 8px;
      margin-bottom: 20px;
      border-left: 4px solid #F38020;
    }
    .finding {
      background: white;
      padding: 15px;
      margin-top: 10px;
      border-radius: 6px;
      border-left: 3px solid #ddd;
    }
    .severity-critical { border-left-color: #dc3545; }
    .severity-high { border-left-color: #fd7e14; }
    .severity-medium { border-left-color: #ffc107; }
    .severity-low { border-left-color: #28a745; }
    .loading {
      display: none;
      text-align: center;
      margin: 20px 0;
    }
    .loading.show { display: block; }
    .spinner {
      border: 3px solid #f3f3f3;
      border-top: 3px solid #F38020;
      border-radius: 50%;
      width: 40px;
      height: 40px;
      animation: spin 1s linear infinite;
      margin: 0 auto;
    }
    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>🤖 CF AI Code Reviewer</h1>
    <p class="subtitle">Multi-agent code analysis powered by Cloudflare Workers AI</p>
    
    <select id="language" style="padding: 10px; border-radius: 6px; margin-bottom: 10px;">
      <option value="javascript">JavaScript</option>
      <option value="python">Python</option>
      <option value="go">Go</option>
      <option value="rust">Rust</option>
      <option value="java">Java</option>
      <option value="typescript">TypeScript</option>
    </select>
    
    <textarea id="code" placeholder="Paste your code here..."></textarea>
    <button id="analyze" onclick="analyzeCode()">Analyze Code</button>
    
    <div class="loading" id="loading">
      <div class="spinner"></div>
      <p style="margin-top: 10px;">Analyzing with AI agents...</p>
    </div>
    
    <div class="results" id="results"></div>
  </div>

  <script>
    async function analyzeCode() {
      const code = document.getElementById('code').value;
      const language = document.getElementById('language').value;
      
      if (!code.trim()) {
        alert('Please enter some code to analyze');
        return;
      }
      
      const loading = document.getElementById('loading');
      const results = document.getElementById('results');
      const analyzeBtn = document.getElementById('analyze');
      
      loading.classList.add('show');
      results.classList.remove('show');
      analyzeBtn.disabled = true;
      
      try {
        const response = await fetch('/api/review', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code, language })
        });
        
        const data = await response.json();
        displayResults(data);
      } catch (error) {
        alert('Error: ' + error.message);
      } finally {
        loading.classList.remove('show');
        analyzeBtn.disabled = false;
      }
    }
    
    function displayResults(data) {
      const results = document.getElementById('results');
      results.innerHTML = \`
        <h2>Review Results (Score: \${data.overallScore}/100)</h2>
        <p><strong>Summary:</strong> \${data.summary}</p>
        <p style="color: #666; margin-top: 10px;">
          Analysis completed in \${data.executionTime}ms | 
          Language: \${data.language} | 
          Lines: \${data.codeLength} chars
        </p>
        \${renderAgentResult('Security Analysis', data.results.security)}
        \${renderAgentResult('Performance Analysis', data.results.performance)}
        \${renderAgentResult('Style & Best Practices', data.results.style)}
      \`;
      results.classList.add('show');
    }
    
    function renderAgentResult(title, result) {
      return \`
        <div class="agent-result">
          <h3>\${title} (Score: \${result.score}/100)</h3>
          <p>\${result.summary}</p>
          \${result.findings.map(f => \`
            <div class="finding severity-\${f.severity}">
              <strong>[\${f.severity.toUpperCase()}]</strong> \${f.title}
              <p style="margin-top: 8px; color: #666;">\${f.description}</p>
              \${f.suggestion ? \`<p style="margin-top: 8px; color: #28a745;"><strong>💡 Suggestion:</strong> \${f.suggestion}</p>\` : ''}
            </div>
          \`).join('')}
        </div>
      \`;
    }
  </script>
</body>
</html>
  `;
}

// Export for Durable Objects (commented out for free tier)
// Uncomment when upgrading to paid plan
// export { ReviewSession } from './durableObjects/ReviewSession';

// Export default app
export default app;