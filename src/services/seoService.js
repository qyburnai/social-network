const User = require('../models/User');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const Group = require('../models/Group');

const generateSitemap = async () => {
  try {
    const users = await User.find({ isActive: true, 'privacy.profileVisibility': 'public' })
      .select('username updatedAt')
      .lean();

    const posts = await Post.find({ visibility: 'public', isArchived: false })
      .select('_id updatedAt')
      .lean();

    const groups = await Group.find({ privacy: 'public', isActive: true })
      .select('_id updatedAt')
      .lean();

    const sitemap = {
      users: users.map(u => ({
        url: `/users/${u.username}`,
        lastmod: u.updatedAt
      })),
      posts: posts.map(p => ({
        url: `/posts/${p._id}`,
        lastmod: p.updatedAt
      })),
      groups: groups.map(g => ({
        url: `/groups/${g._id}`,
        lastmod: g.updatedAt
      }))
    };

    return sitemap;
  } catch (error) {
    console.error('Error generating sitemap:', error);
    return null;
  }
};

const generateRobotsTxt = () => {
  return `User-agent: *
Allow: /
Disallow: /api/
Disallow: /admin/
Disallow: /messages/
Disallow: /settings/

Sitemap: https://socialnetwork.com/sitemap.xml`;
};

const optimizeForSEO = (content, type) => {
  try {
    const metadata = {
      title: '',
      description: '',
      keywords: [],
      ogType: type
    };

    switch (type) {
      case 'profile':
        metadata.title = `${content.firstName} ${content.lastName} (@${content.username})`;
        metadata.description = content.bio || `View ${content.firstName}'s profile`;
        metadata.keywords = ['profile', 'user', content.username];
        break;

      case 'post':
        const postPreview = content.content.substring(0, 160);
        metadata.title = `Post by ${content.author.username}`;
        metadata.description = postPreview;
        metadata.keywords = extractKeywords(content.content);
        break;

      case 'group':
        metadata.title = content.name;
        metadata.description = content.description || `Join ${content.name} group`;
        metadata.keywords = content.tags || [];
        break;
    }

    return metadata;
  } catch (error) {
    console.error('Error optimizing for SEO:', error);
    return null;
  }
};

const extractKeywords = (text) => {
  const words = text.toLowerCase().match(/\b\w{4,}\b/g) || [];
  const wordCounts = {};

  words.forEach(word => {
    wordCounts[word] = (wordCounts[word] || 0) + 1;
  });

  return Object.entries(wordCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([word]) => word);
};

const generateMetaTags = (content, type) => {
  const metadata = optimizeForSEO(content, type);
  if (!metadata) return '';

  return `
    <title>${metadata.title}</title>
    <meta name="description" content="${metadata.description}">
    <meta name="keywords" content="${metadata.keywords.join(', ')}">
    <meta property="og:title" content="${metadata.title}">
    <meta property="og:description" content="${metadata.description}">
    <meta property="og:type" content="${metadata.ogType}">
    <meta name="twitter:card" content="summary">
    <meta name="twitter:title" content="${metadata.title}">
    <meta name="twitter:description" content="${metadata.description}">
  `;
};

module.exports = {
  generateSitemap,
  generateRobotsTxt,
  optimizeForSEO,
  extractKeywords,
  generateMetaTags
};
