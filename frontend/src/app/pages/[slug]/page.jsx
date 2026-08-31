import { notFound } from 'next/navigation';
import cmsService from '@/services/cmsService';

export const revalidate = 0; // Disable static caching for CMS pages so they reflect admin changes immediately

export async function generateMetadata({ params }) {
  const { slug } = await params;
  try {
    const res = await cmsService.getBySlug(slug);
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
  const { slug } = await params;
  let page = null;
  
  try {
    const res = await cmsService.getBySlug(slug);
    page = res.data;
  } catch (error) {
    if (error.status === 404) {
      notFound();
    }
    console.error('Failed to load CMS page:', error);
  }

  if (!page) {
    return (
      <div className="bg-page min-h-[60vh] flex flex-col items-center justify-center text-center px-4 py-20">
        <div className="w-16 h-16 rounded-full bg-surface-2 flex items-center justify-center mb-6">
          <span className="text-3xl">📄</span>
        </div>
        <h1 className="text-3xl font-display font-bold text-ink mb-3">Page Not Found</h1>
        <p className="text-muted max-w-md mx-auto mb-8">
          The page you are looking for might have been removed, had its name changed, or is temporarily unavailable.
        </p>
        <a href="/" className="btn btn-primary px-8">Return to Homepage</a>
      </div>
    );
  }

  // Format date if available, or just use a generic subtitle
  const subtitle = page.metaDescription || `Last updated on ${new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`;

  return (
    <div className="bg-page min-h-screen pb-20">
      {/* Premium Hero Header */}
      <div className="relative bg-surface-2 py-16 md:py-24 overflow-hidden border-b border-line">
        <div className="absolute inset-0 opacity-30 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-accent/20 via-transparent to-transparent pointer-events-none" />
        <div className="container max-w-4xl relative z-10 text-center">
          <h1 className="text-4xl md:text-5xl font-display font-bold tracking-tight text-ink mb-4">
            {page.title}
          </h1>
          <p className="text-muted text-sm md:text-base max-w-2xl mx-auto">
            {subtitle}
          </p>
        </div>
      </div>

      {/* Main Content Area with Prose */}
      <div className="container max-w-4xl -mt-8 relative z-20">
        <article 
          className="bg-paper p-8 md:p-12 lg:p-16 rounded-2xl shadow-subtle border border-line prose prose-slate max-w-none hover:shadow-card-hover transition-shadow duration-300"
          dangerouslySetInnerHTML={{ __html: page.content || `<h2>${page.title}</h2><p>Content is being updated...</p>` }}
        />
      </div>
    </div>
  );
}
