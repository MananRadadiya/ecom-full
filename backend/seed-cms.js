const mysql = require('mysql2/promise');
const env = require('./src/common/config/env.config');

const pool = mysql.createPool({
  host: env.DB_HOST,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

const pages = [
  {
    title: 'Contact Us',
    slug: 'contact',
    content: '<h2>Contact GroceryHub</h2><p>Email: support@groceryhub.com</p><p>Phone: 1800-123-4567</p>',
    is_active: 1,
    meta_title: 'Contact Us - GroceryHub',
    meta_description: 'Get in touch with GroceryHub for any queries.',
    sort_order: 1
  },
  {
    title: 'FAQ',
    slug: 'faq',
    content: '<h2>Frequently Asked Questions</h2><ul><li><strong>Q: How long does delivery take?</strong> A: Usually within 2 hours.</li><li><strong>Q: Do you offer refunds?</strong> A: Yes, for damaged goods.</li></ul>',
    is_active: 1,
    meta_title: 'FAQ - GroceryHub',
    meta_description: 'Frequently Asked Questions about GroceryHub.',
    sort_order: 2
  },
  {
    title: 'Shipping Policy',
    slug: 'shipping',
    content: '<h2>Shipping Policy</h2><p>Free delivery on orders over ₹499. Otherwise, a flat rate of ₹40 applies.</p>',
    is_active: 1,
    meta_title: 'Shipping Policy - GroceryHub',
    meta_description: 'GroceryHub Shipping Policy.',
    sort_order: 3
  },
  {
    title: 'About Us',
    slug: 'about-us',
    content: '<h2>About GroceryHub</h2><p>We are a leading online grocery platform committed to delivering fresh produce and daily essentials right to your doorstep. Founded with the mission to simplify shopping, we partner with trusted local suppliers to ensure the highest quality.</p>',
    is_active: 1,
    meta_title: 'About Us - GroceryHub',
    meta_description: 'Learn more about GroceryHub and our mission.',
    sort_order: 4
  },
  {
    title: 'Privacy Policy',
    slug: 'privacy-policy',
    content: '<h2>Privacy Policy</h2><p>Your privacy is important to us. This policy outlines how we collect, use, and protect your personal information when you use our platform. We never sell your data to third parties.</p>',
    is_active: 1,
    meta_title: 'Privacy Policy - GroceryHub',
    meta_description: 'Read the GroceryHub Privacy Policy.',
    sort_order: 5
  },
  {
    title: 'Terms & Conditions',
    slug: 'terms',
    content: '<h2>Terms & Conditions</h2><p>By accessing and using GroceryHub, you agree to comply with our terms. These cover acceptable use, account responsibilities, order processes, and dispute resolution.</p>',
    is_active: 1,
    meta_title: 'Terms & Conditions - GroceryHub',
    meta_description: 'Read the Terms & Conditions of GroceryHub.',
    sort_order: 6
  },
  {
    title: 'Refund Policy',
    slug: 'refund-policy',
    content: '<h2>Refund Policy</h2><p>We stand by the quality of our products. If you are unsatisfied, we offer a hassle-free 100% refund on damaged or expired items reported within 24 hours of delivery.</p>',
    is_active: 1,
    meta_title: 'Refund Policy - GroceryHub',
    meta_description: 'Read the GroceryHub Refund Policy.',
    sort_order: 7
  }
];

async function seed() {
  try {
    for (const page of pages) {
      // Check if exists
      const [existing] = await pool.query('SELECT id FROM cms_pages WHERE slug = ?', [page.slug]);
      if (existing.length > 0) {
        console.log(`Page '${page.slug}' already exists. Skipping.`);
      } else {
        await pool.query(
          `INSERT INTO cms_pages (title, slug, content, is_active, meta_title, meta_description, sort_order)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [page.title, page.slug, page.content, page.is_active, page.meta_title, page.meta_description, page.sort_order]
        );
        console.log(`Page '${page.slug}' inserted successfully.`);
      }
    }
  } catch (error) {
    console.error('Error seeding CMS pages:', error);
  } finally {
    process.exit(0);
  }
}

seed();
