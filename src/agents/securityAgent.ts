import { Env, AgentResult } from '../worker';

const SECURITY_PROMPT = `You are an expert security analyst. Analyze the following {language} code for security vulnerabilities.

Focus on:
- SQL injection vulnerabilities
- Cross-site scripting (XSS)
- Authentication and authorization issues
- Sensitive data exposure
- Insecure dependencies
- Input validation problems
- Cryptographic issues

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
      "suggestion": "How to fix it"
    }
  ],
  "summary": "Overall security assessment",
  "score": 0-100 (100 being perfect)
}`;

export async function runSecurityAnalysis(
  code: string,
  language: string,
  env: Env
): Promise<AgentResult> {
  try {
    const prompt = SECURITY_PROMPT.replace(/{language}/g, language).replace(
      '{code}',
      code
    );

    const response = await env.AI.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
      messages: [
        {
          role: 'system',
          content:
            'You are a security expert. Respond only with valid JSON matching the specified format.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      temperature: 0.3,
      max_tokens: 2048,
    });

    // Parse AI response
    const result = parseAIResponse(response);

    return {
      agent: 'security',
      findings: result.findings || [],
      summary: result.summary || 'Analysis completed',
      score: result.score || calculateDefaultScore(result.findings),
    };
  } catch (error) {
    console.error('Security analysis error:', error);
    return {
      agent: 'security',
      findings: [
        {
          severity: 'info',
          title: 'Analysis Error',
          description: 'Unable to complete security analysis. Please try again.',
        },
      ],
      summary: 'Analysis failed',
      score: 50,
    };
  }
}

function parseAIResponse(response: any): any {
  try {
    // The response might be nested in different structures
    const content =
      response?.response ||
      response?.content ||
      response?.text ||
      JSON.stringify(response);

    // Try to extract JSON from the response
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }

    // Fallback: create structured response from text
    return {
      findings: [
        {
          severity: 'info',
          title: 'Security Review',
          description: content.substring(0, 500),
        },
      ],
      summary: 'Security analysis completed',
      score: 70,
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
