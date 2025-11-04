import { Env, AgentResult } from '../worker';

const PERFORMANCE_PROMPT = `You are a performance optimization expert. Analyze the following {language} code for performance issues.

Focus on:
- Time complexity inefficiencies (O(n²) when O(n) is possible, etc.)
- Memory leaks and excessive memory usage
- Unnecessary loops or iterations
- Blocking operations
- Database query optimization
- Caching opportunities
- Resource management

Code to analyze:
\`\`\`{language}
{code}
\`\`\`

Provide your analysis in the following JSON format:
{
  "findings": [
    {
      "severity": "critical|high|medium|low",
      "title": "Brief title",
      "description": "Detailed explanation",
      "line": line_number_if_applicable,
      "suggestion": "Optimized approach"
    }
  ],
  "summary": "Overall performance assessment",
  "score": 0-100 (100 being optimal)
}`;

export async function runPerformanceAnalysis(
  code: string,
  language: string,
  env: Env
): Promise<AgentResult> {
  try {
    const prompt = PERFORMANCE_PROMPT.replace(/{language}/g, language).replace(
      '{code}',
      code
    );

    const response = await env.AI.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
      messages: [
        {
          role: 'system',
          content:
            'You are a performance optimization expert. Respond only with valid JSON matching the specified format.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      temperature: 0.3,
      max_tokens: 2048,
    });

    const result = parseAIResponse(response);

    return {
      agent: 'performance',
      findings: result.findings || [],
      summary: result.summary || 'Performance analysis completed',
      score: result.score || calculateDefaultScore(result.findings),
    };
  } catch (error) {
    console.error('Performance analysis error:', error);
    return {
      agent: 'performance',
      findings: [
        {
          severity: 'info',
          title: 'Analysis Error',
          description: 'Unable to complete performance analysis. Please try again.',
        },
      ],
      summary: 'Analysis failed',
      score: 50,
    };
  }
}

function parseAIResponse(response: any): any {
  try {
    const content =
      response?.response ||
      response?.content ||
      response?.text ||
      JSON.stringify(response);

    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }

    return {
      findings: [
        {
          severity: 'info',
          title: 'Performance Review',
          description: content.substring(0, 500),
        },
      ],
      summary: 'Performance analysis completed',
      score: 75,
    };
  } catch (error) {
    return {
      findings: [],
      summary: 'Unable to parse analysis results',
      score: 50,
    };
  }
}

function calculateDefaultScore(findings: any[]): number {
  if (!findings || findings.length === 0) return 100;

  let score = 100;
  findings.forEach((finding) => {
    switch (finding.severity) {
      case 'critical':
        score -= 20;
        break;
      case 'high':
        score -= 15;
        break;
      case 'medium':
        score -= 10;
        break;
      case 'low':
        score -= 5;
        break;
    }
  });

  return Math.max(0, score);
}
