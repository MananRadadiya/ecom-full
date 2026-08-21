import ShopPage from '@/app/shop/page';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  // Format slug to Capitalized string
  const name = slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:5173';
  const canonicalUrl = `${baseUrl}/category/${slug}`;

  return {
    title: `${name} | GroceryHub`,
    description: `Shop fresh ${name} at GroceryHub.`,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${name} | GroceryHub`,
      description: `Shop fresh ${name} at GroceryHub.`,
      url: canonicalUrl,
      type: 'website',
    },
  };
}

export default async function CategoryPage({ params, searchParams }) {
  const p = await params;
  const sp = await searchParams;
  
  // Merge the category slug into the searchParams so ShopPage handles it automatically
  const mergedParams = Promise.resolve({ ...sp, category: p.slug });
  
  return <ShopPage searchParams={mergedParams} />;
}
