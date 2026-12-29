import { ai } from "@/lib/ai";

// Builds a newsletter draft using only what the book project already contains.
export async function draftNewsletter(book, focus) {
  const facts = {
    title: book.title,
    subtitle: book.subtitle,
    genre: book.category,
    status: book.status,
    summary: book.book_summary || book.plot_summary,
    audience: book.target_audience,
    characters: book.characters?.map(({ name, role, description }) => ({ name, role, description })),
    chapters: (book.table_of_contents || book.industry_outline || book.detailed_outline)?.map((c) => c.chapter_title),
    chapters_written: book.manuscript_chapters?.filter((c) => c.content).length,
    release_date: book.website_config?.release_date,
    bookstore_links: book.website_config?.bookstore_links,
  };

  return ai.InvokeLLM({
    prompt: `Write an author's email newsletter about this book for their readers.
Use only the facts in the project data. Do not invent dates, prices, links, reviews or names, and do not reveal plot twists or the ending.
Focus requested by the author: ${focus || "a general update on the book"}

Project data:
${JSON.stringify(facts).slice(0, 20000)}

Return a subject line, a short inbox preview line, and the body as plain text with short paragraphs.`,
    response_json_schema: {
      type: "object",
      properties: {
        subject: { type: "string" },
        preview_text: { type: "string" },
        body: { type: "string" },
      },
      required: ["subject", "preview_text", "body"],
    },
  });
}