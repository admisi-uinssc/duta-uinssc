import React, { useState, useEffect, useRef } from 'react';
import Image from './Image';
import Link from './Link';
import { CMS } from '../lib/cms';
import { parseMediaUrl } from '../lib/media';

function normalizeExternalHref(url) {
  const trimmed = (url || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export default function SponsorSlider() {
  const [cmsData, setCmsData] = useState(CMS.get());
  const scrollRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const sponsors = Array.isArray(cmsData?.sponsors)
    ? cmsData.sponsors.filter((s) => s && (s.img?.trim() || s.name?.trim()))
    : [];
  const isEnabled = cmsData?.sponsorShowcase?.enabled !== false;

  useEffect(() => {
    setCmsData(CMS.get());

    CMS.getAsync()
      .then((data) => {
        if (data) setCmsData(data);
      })
      .catch(() => {});

    const unsubscribe = CMS.subscribe((data) => {
      if (data) setCmsData(data);
    });

    return () => unsubscribe();
  }, []);

  const checkScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanScrollLeft(scrollLeft > 8);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 8);
  };

  useEffect(() => {
    checkScroll();
    const timer = setTimeout(checkScroll, 150);
    window.addEventListener('resize', checkScroll);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', checkScroll);
    };
  }, [sponsors.length]);

  const scrollByOffset = (offset) => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
  };

  // Smooth auto-slide across sponsor logos when scrollable
  useEffect(() => {
    if (!isEnabled || sponsors.length <= 1) return;

    const interval = setInterval(() => {
      const el = scrollRef.current;
      if (isPaused || !el) return;
      if (el.scrollWidth <= el.clientWidth + 8) return;

      const step = (el.firstElementChild?.clientWidth || 148) + 12;
      const maxScroll = el.scrollWidth - el.clientWidth;

      if (el.scrollLeft >= maxScroll - 16) {
        el.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        el.scrollBy({ left: step, behavior: 'smooth' });
      }
    }, 3200);

    return () => clearInterval(interval);
  }, [isEnabled, sponsors.length, isPaused]);

  if (!isEnabled || sponsors.length === 0) {
    return null;
  }

  const rawTitle = cmsData?.sponsorShowcase?.title || '';
  const sectionTitle = (!rawTitle || /grand final/i.test(rawTitle)) ? 'Sponsor & Mitra Resmi' : rawTitle;
  const rawSub = cmsData?.sponsorShowcase?.subtitle || '';
  const sectionSubtitle = (!rawSub || /grand final/i.test(rawSub))
    ? 'Terima kasih atas dukungan sponsor dan mitra resmi Duta Kampus UIN Siber Syekh Nurjati Cirebon.'
    : rawSub;

  return (
    <section
      className="sponsor-showcase-section"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={() => setIsPaused(true)}
      onTouchEnd={() => {
        setTimeout(() => setIsPaused(false), 2500);
      }}
    >
      <div className="container">
        <div className="sponsor-header-row">
          <div>
            <h2 className="sponsor-section-title">{sectionTitle}</h2>
            {sectionSubtitle && (
              <p className="sponsor-section-subtitle">{sectionSubtitle}</p>
            )}
          </div>

          {(canScrollLeft || canScrollRight) && (
            <div className="finalist-nav-arrows desktop-only">
              <button
                type="button"
                onClick={() => scrollByOffset(-280)}
                disabled={!canScrollLeft}
                className={`finalist-arrow-btn ${canScrollLeft ? 'active' : ''}`}
                aria-label="Geser sponsor sebelumnya"
                title="Geser Sebelumnya"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => scrollByOffset(280)}
                disabled={!canScrollRight}
                className={`finalist-arrow-btn ${canScrollRight ? 'active' : ''}`}
                aria-label="Geser sponsor selanjutnya"
                title="Geser Selanjutnya"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            </div>
          )}
        </div>

        <div
          ref={scrollRef}
          onScroll={checkScroll}
          className={`sponsor-slider-track ${sponsors.length <= 3 ? 'sponsor-track-compact' : ''}`}
        >
          {sponsors.map((sponsor, idx) => {
            const parsed = sponsor.img ? parseMediaUrl(sponsor.img, 'photo') : null;
            const logoSrc = parsed?.thumbnailUrl || sponsor.img || '';
            const isLightCard = sponsor.cardTheme !== 'dark';
            const cardClass = `sponsor-slide-card ${
              isLightCard ? 'sponsor-slide-card--light' : 'sponsor-slide-card--dark'
            }`;
            const href = normalizeExternalHref(sponsor.link);
            const hasMeta = Boolean(sponsor.name?.trim() || sponsor.tier?.trim());

            const cardContent = (
              <>
                <div className="sponsor-logo-wrap">
                  {logoSrc ? (
                    <Image
                      src={logoSrc}
                      alt={sponsor.name || `Sponsor Resmi ${idx + 1}`}
                      fallbackSrc="/assets/logo-main.png"
                      className="sponsor-logo-img"
                    />
                  ) : (
                    <span className="sponsor-logo-fallback-text">
                      {sponsor.name || 'Sponsor'}
                    </span>
                  )}
                </div>

                {hasMeta && (
                  <div className="sponsor-slide-meta">
                    {sponsor.tier?.trim() && (
                      <span className="sponsor-slide-tier">{sponsor.tier.trim()}</span>
                    )}
                    {sponsor.name?.trim() && (
                      <h4 className="sponsor-slide-name">{sponsor.name.trim()}</h4>
                    )}
                  </div>
                )}
              </>
            );

            if (href && href.startsWith('/')) {
              return (
                <Link key={sponsor.id || idx} href={href} className={cardClass}>
                  {cardContent}
                </Link>
              );
            }

            if (href) {
              return (
                <a
                  key={sponsor.id || idx}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cardClass}
                >
                  {cardContent}
                </a>
              );
            }

            return (
              <div key={sponsor.id || idx} className={cardClass}>
                {cardContent}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
