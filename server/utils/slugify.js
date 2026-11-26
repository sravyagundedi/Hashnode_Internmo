const slugify = (text) => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[\s\W-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

const generateUniqueSlug = async (Model, title, excludeId = null) => {
  let baseSlug = slugify(title);
  if (!baseSlug) {
    baseSlug = 'post';
  }

  let slug = baseSlug;
  let count = 1;

  while (true) {
    const query = { slug };
    if (excludeId) {
      query._id = { $ne: excludeId };
    }
    const existing = await Model.findOne(query).select('_id').lean();
    if (!existing) {
      return slug;
    }
    const randomSuffix = Math.random().toString(36).substring(2, 6);
    slug = `${baseSlug}-${randomSuffix || count}`;
    count++;
  }
};

module.exports = {
  slugify,
  generateUniqueSlug
};
