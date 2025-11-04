export interface ReviewHistory {
  timestamp: string;
  code: string;
  language: string;
  result: any;
}

export class ReviewSession {
  state: DurableObjectState;
  storage: DurableObjectStorage;

  constructor(state: DurableObjectState) {
    this.state = state;
    this.storage = state.storage;
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    try {
      // Get review history
      if (url.pathname === '/history' && request.method === 'GET') {
        const history = (await this.storage.get<ReviewHistory[]>('history')) || [];
        return new Response(JSON.stringify({ history, count: history.length }), {
          headers: { 'Content-Type': 'application/json' },
        });
      }

      // Store new review
      if (url.pathname === '/store' && request.method === 'POST') {
        const data = await request.json<{ review: any; code: string }>();
        const history = (await this.storage.get<ReviewHistory[]>('history')) || [];

        const entry: ReviewHistory = {
          timestamp: new Date().toISOString(),
          code: data.code.substring(0, 500), // Store first 500 chars only
          language: data.review.language,
          result: data.review,
        };

        history.push(entry);

        // Keep only last 20 reviews
        if (history.length > 20) {
          history.shift();
        }

        await this.storage.put('history', history);

        return new Response(JSON.stringify({ success: true }), {
          headers: { 'Content-Type': 'application/json' },
        });
      }

      // Clear session
      if (url.pathname === '/clear' && request.method === 'POST') {
        await this.storage.deleteAll();
        return new Response(JSON.stringify({ success: true }), {
          headers: { 'Content-Type': 'application/json' },
        });
      }

      return new Response('Not Found', { status: 404 });
    } catch (error) {
      return new Response(
        JSON.stringify({
          error: 'Session operation failed',
          details: error instanceof Error ? error.message : 'Unknown error',
        }),
        {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }
  }

  // Automatic cleanup after 24 hours of inactivity
  async alarm() {
    await this.storage.deleteAll();
  }
}