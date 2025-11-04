import { Env, AgentResult } from '../worker';

const STYLE_PROMPT = `You are a code quality and style expert. Analyze the following {language} code for style issues and best practices.

Focus on:
- Code readability and maintainability
- Naming conventions
- Code structure and organization
- Comments and documentation
- DRY (Don't Repeat Yourself) violations
- SOLID principles
- Language-specific best practices
- Error handling patterns

Code to analyze:
\`\`\`{language}
{code}
\`\`\`

Provide your analysis in the following JSON format:
{
  "findings": [
    {
      "severity": "medium|low|info",
      "title": "Brief title",
      "description": "Detailed explanation",
      "line": line_number_if_applicable,
      "suggestion": "How to improve"
    }
  ],
  "summary": "Overall code quality assessment",
  "score": 0-100 (100 being perfect style)
}`;

export async function runStyleAnalysis(
  code: string,
  language: string,
  env: Env
): Promise<AgentResult> {
  try {
    const prompt = STYLE_PROMPT.replace(/{language}/g, language).replace(
      '{code}',
      code
    );

    const response = await env.AI.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
      messages: [
        {
          role: 'system',
          content:
            'You are a code style and best practices expert. Respond only with valid JSON matching the specified format.',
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
      agent: 'style',
      findings: result.findings || [],
      summary: result.summary || 'Style analysis completed',
      score: result.score || calculateDefaultScore(result.findings),
    };
  } catch (error) {
    console.error('Style analysis error:', error);
    return {
      agent: 'style',
      findings: [
        {
          severity: 'info',
          title: 'Analysis Error',
          description: 'Unable to complete style analysis. Please try again.',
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
          title: 'Style Review',
          description: content.substring(0, 500),
        },
      ],
      summary: 'Style analysis completed',
      score: 80,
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
