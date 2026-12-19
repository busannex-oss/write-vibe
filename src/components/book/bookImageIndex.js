const photoLabels = { headshot: 'Headshot', full_body: 'Full body', professional: 'Professional portrait', casual: 'Casual photo' };

export function indexBookImages(book, blogPosts = [], socialPosts = []) {
  const groups = new Map();
  const add = (stage, value, label) => {
    const url = typeof value === 'string' ? value.trim() : '';
    if (!/^https?:\/\/[^\s/]/i.test(url) || URL.canParse?.(url) === false) return;
    if (!groups.has(stage)) groups.set(stage, new Map());
    const group = groups.get(stage);
    if (!group.has(url)) group.set(url, { bookId: book.id, stage, url, labels: new Set() });
    group.get(url).labels.add(label);
  };

  for (const character of book.characters ?? []) {
    const name = character.name || 'Character';
    add('write', character.identity_image_url, `${name}: Locked identity`);
    add('write', character.image_url, `${name}: Portrait`);
    for (const url of character.images ?? []) add('write', url, `${name}: Portrait`);
    for (const [view, label] of Object.entries(photoLabels)) add('write', character.photo_set?.[view], `${name}: ${label}`);
  }
  for (const chapter of book.manuscript_chapters ?? []) {
    const label = chapter.chapter_title || `Chapter ${chapter.chapter_number ?? 'illustration'}`;
    for (const url of chapter.images ?? []) add('write', url, label);
  }
  add('design', book.front_cover_url, 'Front cover');
  add('design', book.back_cover_url, 'Back cover');
  for (const cover of book.cover_generations ?? []) {
    add('design', cover.image_url, cover.type === 'back' ? 'Back cover option' : 'Front cover option');
  }
  add('design', book.author_logo_url, 'Book logo');
  add('market', book.author_photo_url, 'Author photo');
  add('market', book.website_config?.branding?.logo_url, 'Website logo');
  add('market', book.website_config?.seo?.og_image, 'Website share image');
  for (const post of blogPosts) add('market', post.cover_image_url, post.title ? `Blog: ${post.title}` : 'Blog cover');
  for (const post of socialPosts) add('market', post.image_url, 'Social post image');
  return groups;
}