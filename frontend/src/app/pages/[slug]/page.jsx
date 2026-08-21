import { notFound } from 'next/navigation';
import cmsService from '@/services/cmsService';

export async function generateMetadata({ params }) {
  try {
    const res = await cmsService.getBySlug(params.slug);
    const page = res.data;
    if (!page) return { title: 'Page Not Found' };
    
    return {
      title: page.metaTitle || `${page.title} — GroceryHub`,
      description: page.metaDescription || '',
    };
  } catch (error) {
    return { title: 'Error' };
  }
}

export default async function CmsPage({ params }) {
  let page = null;
  
  try {
    const res = await cmsService.getBySlug(params.slug);
    page = res.data;
  } catch (error) {
    if (error.status === 404) {
      notFound();
    }
    console.error('Failed to load CMS page:', error);
  }

  if (!page) {
    return (
      <div className="container py-20 text-center min-h-[50vh] flex flex-col items-center justify-center">
        <h1 className="text-3xl font-display mb-4">Something went wrong</h1>
        <p className="text-muted">We couldn't load this page. Please try again later.</p>
      </div>
    );
  }

  return (
    <div className="bg-page min-h-[60vh] py-12 md:py-20">
      <div className="container max-w-4xl">
        <article 
          className="prose prose-slate lg:prose-lg mx-auto bg-paper p-8 md:p-12 rounded-xl shadow-sm border border-line"
          dangerouslySetInnerHTML={{ __html: page.content || `<h1>${page.title}</h1>` }}
        />
      </div>
    </div>
  );
}
