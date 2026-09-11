import { notFound } from 'next/navigation';
import cmsService from '@/services/cmsService';

export const revalidate = 0; // Dynamic CMS content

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

/* ─── Curated Eyebrows & Subtitles per CMS Slug ─── */
const PAGE_CONFIG = {
  'about-us': {
    eyebrow: 'GET TO KNOW US',
    subtitle: "More than groceries, we're a part of your everyday life. Fresh products, happier homes, stronger communities.",
  },
  'terms': {
    eyebrow: 'LEGAL & POLICIES',
    subtitle: 'Everything you need to know about our services, orders, and mutual trust.',
  },
  'privacy-policy': {
    eyebrow: 'YOUR PRIVACY MATTERS',
    subtitle: 'How we protect, respect, and handle your data and personal information.',
  },
  'refund-policy': {
    eyebrow: 'HASSLE-FREE RETURNS',
    subtitle: 'Simple, transparent guidelines for easy returns, replacements, and refunds.',
  },
  'contact': {
    eyebrow: 'WE ARE HERE TO HELP',
    subtitle: 'Get in touch with the GroceryHub support team anytime.',
  },
  'faq': {
    eyebrow: 'COMMON QUESTIONS',
    subtitle: 'Quick answers to everything you want to know about shopping with us.',
  },
  'shipping': {
    eyebrow: 'FAST & RELIABLE',
    subtitle: 'Information about our delivery slots, farm-to-door logistics, and packaging.',
  },
};

/* ─── Vector Trust Badge Icons ─── */
function FreshLeafIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5" aria-hidden="true">
      <path
        d="M12 21C7 21 3 17 3 12C3 8 6 4 12 3C12 9 16 11 20 11C20 16 16 21 12 21Z"
        fill="#49874D"
      />
      <path
        d="M12 21C12 17 14 13 18 11"
        stroke="#FFFFFF"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function HeartIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
    </svg>
  );
}

function DeliveryVanIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 18H3c-.6 0-1-.4-1-1V7c0-.6.4-1 1-1h10c.6 0 1 .4 1 1v11" />
      <path d="M14 9h4l4 4v4c0 .6-.4 1-1 1h-2" />
      <circle cx="7" cy="18" r="2" />
      <circle cx="17" cy="18" r="2" />
    </svg>
  );
}

function CommunitiesIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

/* ─── Title Sparks Decoration ─── */
function TitleSparks() {
  return (
    <svg viewBox="0 0 28 28" fill="none" className="absolute -top-2 -right-[30px] w-[26px] h-[26px] pointer-events-none" aria-hidden="true">
      <line x1="8" y1="20" x2="16" y2="8" stroke="#EE7E32" strokeWidth="3.4" strokeLinecap="round" />
      <line x1="16" y1="24" x2="24" y2="16" stroke="#EE7E32" strokeWidth="3.4" strokeLinecap="round" />
    </svg>
  );
}

export default async function CmsPage({ params }) {
  const { slug } = await params;
  let page = null;

  try {
    const res = await cmsService.getBySlug(slug);
    page = res.data;
  } catch (error) {
    if (error?.status === 404) {
      notFound();
    }
    console.error('Failed to load CMS page:', error);
  }

  if (!page) {
    return (
      <div className="relative bg-[#FAF7F2] min-h-screen overflow-x-hidden flex flex-col items-center justify-center text-center px-4 py-24 min-h-[70vh]">
        <div className="w-16 h-16 rounded-full bg-surface-2 flex items-center justify-center mb-6">
          <span className="text-3xl">📄</span>
        </div>
        <h1 className="text-3xl font-display font-bold text-ink mb-3">Page Not Found</h1>
        <p className="text-muted max-w-md mx-auto mb-8 font-body">
          The page you are looking for might have been removed, had its name changed, or is temporarily unavailable.
        </p>
        <a href="/" className="btn btn-primary px-8">Return to Homepage</a>
      </div>
    );
  }

  const config = PAGE_CONFIG[slug] || {
    eyebrow: 'GROCERYHUB HELPDESK',
    subtitle: page.metaDescription || 'Quality groceries, trusted service, and happier homes.',
  };

  // Split title to highlight the last word in vibrant orange
  const rawTitle = page.title || 'About Us';
  const words = rawTitle.trim().split(' ');
  const titleMain = words.length > 1 ? words.slice(0, -1).join(' ') : rawTitle;
  const titleAccent = words.length > 1 ? words[words.length - 1] : '';

  return (
    <div className="relative bg-[#FAF7F2] min-h-screen overflow-x-hidden">
      {/* ─── Hero Canvas with Doodles and Organic Peach Backdrop Blobs ─── */}
      <section
        className="relative bg-[#FAF7F2] pt-11 px-5 pb-[70px] lg:pt-12 lg:px-8 lg:pb-[76px] lg:min-h-[420px] overflow-hidden isolate border-b border-black/[0.04]"
        aria-label={`${page.title} Header`}
      >
        <div className="relative max-w-[1320px] mx-auto w-full min-h-[280px] flex justify-center items-center">
          {/* Left Illustration Cluster (Plant on Books + Organic Peach Blob) */}
          <div
            className="hidden sm:flex absolute bottom-[-30px] min-[861px]:bottom-[-32px] left-[-30px] min-[861px]:left-[-10px] min-[1101px]:left-[max(0px,calc(50%-580px))] w-[220px] min-[861px]:w-[clamp(210px,20vw,290px)] h-auto pointer-events-none z-[5] items-end justify-start max-[860px]:opacity-35 max-[860px]:scale-85"
            aria-hidden="true"
          >
            <img
              src="/images/cms/cms-blob-left.svg"
              alt=""
              className="absolute -bottom-[15px] -left-5 w-[120%] h-auto z-[1] opacity-90"
            />
            <img
              src="/images/cms/cms-plant-books.png"
              alt="Potted plant on books"
              className="relative w-full h-auto z-[2] [filter:drop-shadow(0_8px_20px_rgba(0,0,0,0.05))]"
            />
          </div>

          {/* Center Editorial Title & Eyebrow */}
          <div className="relative z-10 text-center max-w-[600px] mx-auto px-4">
            <div className="inline-flex items-center gap-2 font-poppins text-xs font-bold tracking-[2.2px] uppercase text-[#EE7E32] mb-2.5">
              — {config.eyebrow} —
            </div>

            <div className="relative inline-flex items-center justify-center mb-3">
              <h1 className="font-baloo font-extrabold text-[clamp(38px,4.8vw,56px)] leading-[1.05] text-[#111827] tracking-[-0.02em] m-0">
                {titleMain}
                {titleAccent && (
                  <span className="text-[#EE7E32] inline-block ml-2">{titleAccent}</span>
                )}
              </h1>
              <TitleSparks />
            </div>

            <p className="font-poppins text-[15px] leading-[1.6] text-[#64748B] max-w-[50ch] mx-auto">
              {config.subtitle}
            </p>
          </div>

          {/* Right Illustration Cluster (Support Boy with Headset + Organic Peach Blob) */}
          <div
            className="hidden sm:flex absolute bottom-[-30px] min-[861px]:bottom-[-24px] right-[-30px] min-[861px]:right-[-10px] min-[1101px]:right-[max(0px,calc(50%-630px))] w-[260px] min-[861px]:w-[clamp(250px,24vw,360px)] h-auto pointer-events-none z-[5] items-end justify-end max-[860px]:opacity-35 max-[860px]:scale-85"
            aria-hidden="true"
          >
            <img
              src="/images/cms/cms-blob-right.svg"
              alt=""
              className="absolute -bottom-[18px] -right-[25px] w-[125%] h-auto z-[1] opacity-90"
            />
            <img
              src="/images/cms/cms-support-boy.png"
              alt="Customer support boy"
              className="relative w-full h-auto z-[2] [filter:drop-shadow(0_8px_24px_rgba(0,0,0,0.05))]"
            />
          </div>
        </div>
      </section>

      {/* ─── Elevated Floating Card with Dynamic Admin Content ─── */}
      <div className="relative max-w-[860px] w-full mx-auto px-4 sm:px-5 mt-4 sm:-mt-12 mb-12 sm:mb-[70px] z-20">
        <main className="bg-white rounded-[20px] sm:rounded-[28px] border border-black/[0.06] shadow-[0_20px_48px_-12px_rgba(29,39,51,0.08),0_4px_16px_rgba(0,0,0,0.03)] py-8 px-[22px] pb-7 sm:py-10 sm:px-[42px] sm:pb-8 md:py-[46px] md:px-[52px] md:pb-9 transition-shadow duration-300">
          {/* Dynamic Body Content controlled by Admin */}
          <article
            className="font-poppins text-[#4B5563] leading-[1.75] [&_h1]:font-baloo [&_h1]:font-extrabold [&_h1]:text-[#111827] [&_h1]:tracking-[-0.01em] [&_h1]:mt-7 [&_h1]:mb-3 [&_h1:first-child]:mt-0 [&_h1:first-child]:text-[clamp(24px,3vw,32px)] [&_h2]:font-baloo [&_h2]:font-extrabold [&_h2]:text-[#111827] [&_h2]:text-2xl [&_h2]:tracking-[-0.01em] [&_h2]:mt-7 [&_h2]:mb-3 [&_h2:first-child]:mt-0 [&_h2:first-child]:text-[clamp(24px,3vw,32px)] [&_h3]:font-baloo [&_h3]:font-extrabold [&_h3]:text-[#111827] [&_h3]:text-xl [&_h3]:mt-7 [&_h3]:mb-3 [&_p]:text-[15px] [&_p]:leading-[1.75] [&_p]:text-[#4B5563] [&_p]:mb-[18px] [&_ul]:my-4 [&_ul]:mb-5 [&_ul]:pl-6 [&_ul]:list-disc [&_ol]:my-4 [&_ol]:mb-5 [&_ol]:pl-6 [&_ol]:list-decimal [&_li]:text-[14.5px] [&_li]:leading-[1.7] [&_li]:text-[#4B5563] [&_li]:mb-2 [&_strong]:font-semibold [&_strong]:text-[#111827] [&_a]:text-[#EE7E32] [&_a]:underline [&_a]:underline-offset-[3px] hover:[&_a]:text-[#D36720] [&_blockquote]:border-l-4 [&_blockquote]:border-[#EE7E32] [&_blockquote]:py-3 [&_blockquote]:px-[18px] [&_blockquote]:my-5 [&_blockquote]:bg-[#FAF7F2] [&_blockquote]:rounded-r-xl [&_blockquote]:italic [&_blockquote]:text-[#374151]"
            dangerouslySetInnerHTML={{
              __html: page.content || `<h2>About GroceryHub</h2><p>Content is currently being updated...</p>`,
            }}
          />

          {/* ─── 4-Pill Trust Badges Strip ─── */}
          <section className="mt-10 pt-8 border-t border-black/[0.08] grid grid-cols-1 min-[481px]:grid-cols-2 lg:grid-cols-4 gap-4 min-[481px]:gap-y-5 min-[481px]:gap-x-6 lg:gap-4 items-center" aria-label="GroceryHub Guarantees">
            <div className="group relative flex items-center gap-3 [&:not(:last-child)]:lg:after:content-[''] [&:not(:last-child)]:lg:after:absolute [&:not(:last-child)]:lg:after:-right-2 [&:not(:last-child)]:lg:after:top-[10%] [&:not(:last-child)]:lg:after:h-[80%] [&:not(:last-child)]:lg:after:w-[1px] [&:not(:last-child)]:lg:after:bg-black/[0.07]">
              <div className="w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-108 bg-[#EBF4EA] text-[#49874D]">
                <FreshLeafIcon />
              </div>
              <div>
                <h4 className="font-poppins text-[13.5px] font-bold text-[#111827] m-0 leading-[1.25]">Fresh Always</h4>
                <p className="font-poppins text-[11.5px] text-[#64748B] mt-0.5 m-0 leading-[1.3]">Farm to home</p>
              </div>
            </div>

            <div className="group relative flex items-center gap-3 [&:not(:last-child)]:lg:after:content-[''] [&:not(:last-child)]:lg:after:absolute [&:not(:last-child)]:lg:after:-right-2 [&:not(:last-child)]:lg:after:top-[10%] [&:not(:last-child)]:lg:after:h-[80%] [&:not(:last-child)]:lg:after:w-[1px] [&:not(:last-child)]:lg:after:bg-black/[0.07]">
              <div className="w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-108 bg-[#FDEEF1] text-[#DE3F63]">
                <HeartIcon />
              </div>
              <div>
                <h4 className="font-poppins text-[13.5px] font-bold text-[#111827] m-0 leading-[1.25]">People First</h4>
                <p className="font-poppins text-[11.5px] text-[#64748B] mt-0.5 m-0 leading-[1.3]">Your trust matters</p>
              </div>
            </div>

            <div className="group relative flex items-center gap-3 [&:not(:last-child)]:lg:after:content-[''] [&:not(:last-child)]:lg:after:absolute [&:not(:last-child)]:lg:after:-right-2 [&:not(:last-child)]:lg:after:top-[10%] [&:not(:last-child)]:lg:after:h-[80%] [&:not(:last-child)]:lg:after:w-[1px] [&:not(:last-child)]:lg:after:bg-black/[0.07]">
              <div className="w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-108 bg-[#EAF2FD] text-[#2B73D9]">
                <DeliveryVanIcon />
              </div>
              <div>
                <h4 className="font-poppins text-[13.5px] font-bold text-[#111827] m-0 leading-[1.25]">On Time</h4>
                <p className="font-poppins text-[11.5px] text-[#64748B] mt-0.5 m-0 leading-[1.3]">Right to your door</p>
              </div>
            </div>

            <div className="group relative flex items-center gap-3">
              <div className="w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-108 bg-[#FDF0E6] text-[#E66E28]">
                <CommunitiesIcon />
              </div>
              <div>
                <h4 className="font-poppins text-[13.5px] font-bold text-[#111827] m-0 leading-[1.25]">Stronger Communities</h4>
                <p className="font-poppins text-[11.5px] text-[#64748B] mt-0.5 m-0 leading-[1.3]">Together we grow</p>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
