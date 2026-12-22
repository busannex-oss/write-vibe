import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { book_title, book_id, asin } = await req.json();

    if (!book_title) return Response.json({ error: 'book_title required' }, { status: 400 });

    // Resolve the book's author name server-side from the owning user, never from a stored email
    let author_name = '';
    if (book_id) {
      try {
        const books = await base44.asServiceRole.entities.Book.filter({ id: book_id });
        const ownerId = books?.[0]?.created_by_id;
        if (ownerId) {
          const owners = await base44.asServiceRole.entities.User.filter({ id: ownerId });
          author_name = owners?.[0]?.full_name || '';
        }
      } catch (_) {}
    }

    // Use LLM with web search to fetch real Amazon reviews
    const response = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt: `Search Amazon for reviews of the book titled "${book_title}"${author_name ? ` by ${author_name}` : ''}${asin ? ` (ASIN: ${asin})` : ''}.
      
Find and extract the most recent and helpful customer reviews from Amazon.com.
Return up to 8 reviews with accurate data from the actual Amazon listing.
Include the overall star rating and total review count if available.`,
      add_context_from_internet: true,
      response_json_schema: {
        type: "object",
        properties: {
          amazon_url: { type: "string" },
          asin: { type: "string" },
          average_rating: { type: "number" },
          total_reviews: { type: "number" },
          reviews: {
            type: "array",
            items: {
              type: "object",
              properties: {
                author_name: { type: "string" },
                rating: { type: "number" },
                title: { type: "string" },
                content: { type: "string" },
                date: { type: "string" },
                verified: { type: "boolean" }
              }
            }
          }
        }
      }
    });

    return Response.json({ success: true, data: response });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});