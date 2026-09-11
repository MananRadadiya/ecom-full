import { notFound } from 'next/navigation';
import ProductDetail from './ProductDetail';
import apiClient from '@/lib/apiClient';

export async function generateMetadata({ params }) {
  try {
    const { slug } = await params;
    const data = await apiClient.get(`/products/slug/${slug}`);
    const product = data.data;
    
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:5173';
    const canonicalUrl = `${baseUrl}/product/${slug}`;
    const images = product.images?.length ? [{ url: product.images[0].url }] : (product.thumbnail ? [{ url: product.thumbnail }] : []);

    return {
      title: product.metaTitle || product.name,
      description: product.metaDescription || product.shortDescription,
      alternates: {
        canonical: canonicalUrl,
      },
      openGraph: {
        title: product.name,
        description: product.shortDescription,
        url: canonicalUrl,
        images,
        type: 'website',
      },
      twitter: {
        card: 'summary_large_image',
        title: product.name,
        description: product.shortDescription,
        images,
      }
    };
  } catch {
    return { title: 'Product Not Found' };
  }
}

async function getProduct(slug) {
  try {
    const data = await apiClient.get(`/products/slug/${slug}`);
    return data.data;
  } catch (err) {
    console.error('Error in getProduct:', err?.message || err, err?.status);
    return null;
  }
}

async function getRelated(slug) {
  try {
    const data = await apiClient.get(`/products/slug/${slug}/related`);
    return data.data || [];
  } catch (err) {
    console.error('Error in getRelated:', err?.message || err);
    return [];
  }
}

async function getReviews(productId) {
  try {
    const data = await apiClient.get(`/reviews/product/${productId}`);
    return data;
  } catch (err) {
    console.error('Error in getReviews:', err?.message || err);
    return { data: [], meta: {}, ratingBreakdown: [] };
  }
}

export default async function ProductPage({ params }) {
  const { slug } = await params;
  const product = await getProduct(slug);

  if (!product) notFound();

  const [related, reviewsData] = await Promise.all([
    getRelated(slug),
    getReviews(product.id),
  ]);

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:5173';
  
  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    image: product.images?.length ? product.images.map(img => img.url) : (product.thumbnail ? [product.thumbnail] : []),
    description: product.description || product.shortDescription,
    sku: product.variants?.[0]?.sku || undefined,
    brand: product.brand?.name ? {
      '@type': 'Brand',
      name: product.brand.name
    } : undefined,
    offers: {
      '@type': 'Offer',
      url: `${baseUrl}/product/${product.slug}`,
      priceCurrency: 'INR',
      price: product.price,
      availability: (product.stock > 0 || product.variants?.some(v => v.inventory?.quantity > 0)) 
        ? 'https://schema.org/InStock' 
        : 'https://schema.org/OutOfStock',
    }
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <ProductDetail
        product={product}
        related={related}
        reviews={reviewsData.data || []}
        reviewsMeta={reviewsData.meta || {}}
        ratingBreakdown={reviewsData.ratingBreakdown || []}
      />
    </>
  );
}
