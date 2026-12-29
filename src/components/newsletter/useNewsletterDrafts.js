import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { draftNewsletter } from "@/lib/newsletterPrompt";

export function useNewsletterDrafts(book, onSelect) {
  const queryClient = useQueryClient();
  const queryKey = ["newsletterDrafts", book.id];
  const refresh = () => queryClient.invalidateQueries({ queryKey });

  const list = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) =>
      base44.entities.NewsletterDraft.filter({ book_id: book.id }, { sort: "-created_date", limit: 10, cursor: pageParam }),
    initialPageParam: undefined,
    getNextPageParam: (page) => (page.has_more ? page.next_cursor : undefined),
  });

  const generate = useMutation({
    mutationFn: async (focus) => {
      const content = await draftNewsletter(book, focus);
      return base44.entities.NewsletterDraft.create({ ...content, book_id: book.id });
    },
    onSuccess: async (draft) => {
      await refresh();
      onSelect(draft.id);
    },
  });

  const save = useMutation({
    mutationFn: ({ id, data }) => base44.entities.NewsletterDraft.update(id, data),
    onSuccess: refresh,
  });

  const remove = useMutation({
    mutationFn: (id) => base44.entities.NewsletterDraft.delete(id),
    onSuccess: () => {
      onSelect(null);
      return refresh();
    },
  });

  return { list, generate, save, remove, drafts: list.data?.pages.flatMap((p) => p.items) || [] };
}