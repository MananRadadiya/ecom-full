/**
 * Seed realistic reviews across products and sync product rating statistics
 */
const pool = require('../common/config/db.config');
const reviewModel = require('../modules/review/models/review.model');

const SAMPLE_REVIEWS = [
  {
    rating: 5,
    title: 'Exceptionally fresh and high quality!',
    comment: 'Delivered in under 2 hours. The freshness and packaging exceeded my expectations. Will definitely reorder regularly.',
    helpfulVotes: 12,
  },
  {
    rating: 5,
    title: 'Top notch quality, highly recommend',
    comment: 'Farm fresh produce, clean packaging, and right on time. Great job by the GroceryHub team!',
    helpfulVotes: 8,
  },
  {
    rating: 4,
    title: 'Good value for money',
    comment: 'Great quality and taste. Pricing is very competitive compared to local supermarkets. Happy with the purchase.',
    helpfulVotes: 5,
  },
  {
    rating: 5,
    title: 'Best quality I have found online',
    comment: 'I usually hesitate buying perishables online, but this was fresh, crisp, and neatly packed. Five stars!',
    helpfulVotes: 14,
  },
  {
    rating: 4,
    title: 'Fresh and reliable delivery',
    comment: 'Very happy with the freshness. Arrived quickly during the promised morning delivery slot.',
    helpfulVotes: 3,
  },
  {
    rating: 5,
    title: 'Superb! Crisp and natural',
    comment: 'Authentic taste and fresh aroma. My whole family loved it. Adding this to our weekly pantry list.',
    helpfulVotes: 9,
  },
  {
    rating: 3,
    title: 'Decent quality, standard delivery',
    comment: 'The product was fine and well-packaged. A bit smaller in portion than expected, but overall satisfactory.',
    helpfulVotes: 2,
  },
  {
    rating: 5,
    title: 'Must buy! Truly fresh',
    comment: 'Zero complaints. Clean, neatly packed in eco-friendly paper bags, and extremely fresh.',
    helpfulVotes: 7,
  }
];

async function seed() {
  console.log('🌱 Seeding reviews and syncing product ratings...');

  // Get customer user IDs
  const [users] = await pool.query(`SELECT id, name FROM users WHERE role = 'customer' AND id >= 4 LIMIT 10`);
  if (!users.length) {
    console.log('No customer users found to seed reviews.');
    return;
  }

  // Get active products
  const [products] = await pool.query(`SELECT id, name, slug FROM products WHERE status = 'active' LIMIT 35`);
  console.log(`Found ${products.length} products to seed reviews for.`);

  let insertedCount = 0;

  for (let pIdx = 0; pIdx < products.length; pIdx++) {
    const product = products[pIdx];
    // Assign 2 to 5 reviews per product from different users
    const numReviews = 2 + (pIdx % 4);

    for (let rIdx = 0; rIdx < numReviews && rIdx < users.length; rIdx++) {
      const user = users[(pIdx + rIdx) % users.length];
      const sample = SAMPLE_REVIEWS[(pIdx * 2 + rIdx) % SAMPLE_REVIEWS.length];
      const daysAgo = 1 + ((pIdx * 3 + rIdx * 7) % 45);

      // Check if review already exists from this user on this product
      const [existing] = await pool.query(
        'SELECT id FROM reviews WHERE product_id = ? AND user_id = ?',
        [product.id, user.id]
      );

      if (!existing.length) {
        await pool.query(
          `INSERT INTO reviews (product_id, user_id, rating, title, comment, status, is_verified_purchase, helpful_votes, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, 'approved', 1, ?, NOW() - INTERVAL ? DAY, NOW() - INTERVAL ? DAY)`,
          [product.id, user.id, sample.rating, sample.title, sample.comment, sample.helpfulVotes, daysAgo, daysAgo]
        );
        insertedCount++;
      }
    }

    // Sync product's real average rating and review count from database
    await reviewModel.updateProductRating(product.id);
  }

  console.log(`✅ Seeded ${insertedCount} reviews across ${products.length} products!`);

  // Verify
  const [[{ totalReviews }]] = await pool.query('SELECT COUNT(*) as totalReviews FROM reviews');
  console.log(`📊 Total reviews now in database: ${totalReviews}`);

  const [samples] = await pool.query(
    `SELECT p.name, p.average_rating, p.total_reviews FROM products p WHERE p.total_reviews > 0 LIMIT 5`
  );
  console.log('Sample product stats:', samples);

  process.exit(0);
}

seed().catch((err) => {
  console.error('Failed to seed reviews:', err);
  process.exit(1);
});
