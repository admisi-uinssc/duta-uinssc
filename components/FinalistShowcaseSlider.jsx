import React, { useState, useEffect, useRef } from 'react';
import Image from './Image';
import {
  CMS,
  getAmbassadorCategoryLabel,
  sortAmbassadorsList,
  enrichAmbassadorsWithProfiles,
  getCachedProfileRecords,
  refreshProfileRecordsFromCloud
} from '../lib/cms';
import { parseMediaUrl } from '../lib/media';
import { DB } from '../lib/db';
import { Auth } from '../lib/auth';
import MediaModal from './MediaModal';
import CountryBadge from './CountryBadge';

export default function FinalistShowcaseSlider() {
  const [cmsData, setCmsData] = useState(CMS.get());
  const [showcaseDutas, setShowcaseDutas] = useState([]);
  const [selectedMedia, setSelectedMedia] = useState(null);
  const scrollRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    const computeShowcase = (sourceCms) => {
      try {
        const cms = sourceCms || CMS.get();
        const rawAmbassadors = Array.isArray(cms?.ambassadors) ? cms.ambassadors : [];
        const dbApps = DB.getAll();
        const users = Auth.getUsers();
        const cloudProfiles = getCachedProfileRecords();
        const extraFinalists = Array.isArray(cms?.finalists) ? cms.finalists : [];
        const enriched = enrichAmbassadorsWithProfiles(rawAmbassadors, [
          ...extraFinalists,
          ...cloudProfiles,
          ...dbApps,
          ...users
        ]);

        // Prioritaskan seluruh jajaran Duta Kampus 2026 hasil penetapan akhir
        const duta2026 = sortAmbassadorsList(
          enriched.filter((a) => String(a?.year || '') === '2026')
        );
        const displayList = duta2026.length > 0 ? duta2026 : sortAmbassadorsList(enriched).slice(0, 20);
        setShowcaseDutas(displayList);
      } catch (err) {}
    };

    computeShowcase(CMS.get());

    const unsub = CMS.subscribe((data) => {
      if (data) {
        setCmsData(data);
        computeShowcase(data);
      }
    });

    CMS.getAsync().then((data) => {
      if (data) {
        setCmsData(data);
        computeShowcase(data);
      }
    }).catch(() => {});

    refreshProfileRecordsFromCloud().then(() => computeShowcase(CMS.get())).catch(() => {});

    const onSync = () => computeShowcase(CMS.get());
    window.addEventListener('storage', onSync);
    window.addEventListener('profiles-synced', onSync);
    return () => {
      unsub();
      window.removeEventListener('storage', onSync);
      window.removeEventListener('profiles-synced', onSync);
    };
  }, []);

  const checkScroll = () => {
    if (!scrollRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
    setCanScrollLeft(scrollLeft > 10);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
  };

  const scrollByOffset = (offset) => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
  };

  // Robust Auto-slide: Berjalan mulus di Desktop & Tablet setiap 3 detik
  useEffect(() => {
    if (showcaseDutas.length <= 1) return;

    const interval = setInterval(() => {
      if (isHovered || !scrollRef.current) return;
      const el = scrollRef.current;
      const step = (el.firstElementChild?.clientWidth || 240) + 16;
      const maxScroll = el.scrollWidth - el.clientWidth;

      if (el.scrollLeft >= maxScroll - 20) {
        el.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        el.scrollBy({ left: step, behavior: 'smooth' });
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [showcaseDutas.length, isHovered]);

  // Cek apakah fitur showcase diaktifkan oleh admin (via CMS.finalistShowcase.enabled)
  const isEnabled = cmsData.finalistShowcase?.enabled !== false;
  if (!isEnabled || showcaseDutas.length === 0) {
    return null;
  }

  const rawTitle = cmsData.finalistShowcase?.title || '';
  const sectionTitle = (!rawTitle || /finalis/i.test(rawTitle)) ? 'Duta Kampus UIN SSC 2026' : rawTitle;
  const sectionSubtitle = cmsData.finalistShowcase?.subtitle || 'Representasi mahasiswa berprestasi dan berdaya saing global UIN Siber Syekh Nurjati Cirebon.';

  return (
    <section 
      className="finalist-showcase-section"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onTouchStart={() => setIsHovered(true)}
      onTouchEnd={() => {
        setTimeout(() => setIsHovered(false), 2000);
      }}
    >
      <div className="container">
        {/* Header Section: Clean, Tanpa Pill Badge, Tanpa Eyebrow */}
        <div className="finalist-header-row">
          <div>
            <h2 className="finalist-section-title">
              {sectionTitle}
            </h2>
            <p className="finalist-section-subtitle">
              {sectionSubtitle}
            </p>
          </div>

          {/* Desktop Only: Navigasi Panah Geser Manual */}
          <div className="finalist-nav-arrows desktop-only">
            <button
              type="button"
              onClick={() => scrollByOffset(-320)}
              disabled={!canScrollLeft}
              className={`finalist-arrow-btn ${canScrollLeft ? 'active' : ''}`}
              title="Geser Sebelumnya"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>
            </button>
            <button
              type="button"
              onClick={() => scrollByOffset(320)}
              disabled={!canScrollRight}
              className={`finalist-arrow-btn ${canScrollRight ? 'active' : ''}`}
              title="Geser Selanjutnya"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>
            </button>
          </div>
        </div>

        {/* Horizontal Slider Container (Desktop & HP: Card Smooth Scroll) */}
        <div
          ref={scrollRef}
          onScroll={checkScroll}
          className="finalist-slider-track"
        >
          {showcaseDutas.map((f, idx) => {
            const media = f.img ? parseMediaUrl(f.img, f.mediaType) : null;
            const categoryLabel = getAmbassadorCategoryLabel(f.category);
            return (
              <div
                key={f.id || idx}
                onClick={() => {
                  if (f.img) {
                    setSelectedMedia({
                      url: f.img,
                      title: f.name || 'Duta Kampus 2026',
                      caption: `${f.name} · ${categoryLabel} · ${f.major || f.faculty || 'UIN Siber Cirebon'} (${f.year || '2026'})`,
                      mediaType: f.mediaType
                    });
                  }
                }}
                className="finalist-slide-card"
              >
                {/* Frame Foto Duta */}
                <div className="finalist-slide-img-wrap" style={{ position: 'relative' }}>
                  <CountryBadge country={f.nationality || 'Indonesia'} variant="overlay" />
                  {f.img && !f.img.includes('unsplash.com') ? (
                    <Image
                      src={media?.thumbnailUrl || f.img}
                      alt={f.name}
                      fill
                      loading="eager"
                      style={{ objectFit: 'cover' }}
                      fallbackSrc="/assets/logo-circle.png"
                    />
                  ) : (
                    <div className="finalist-avatar-fallback">
                      <div className="finalist-avatar-initials">
                        {f.name ? f.name.split(' ').slice(0, 2).map(n => n[0]).join('') : 'DK'}
                      </div>
                      <span className="finalist-avatar-caption">
                        DUTA {f.year || '2026'}
                      </span>
                    </div>
                  )}
                </div>

                {/* Info Text: Gelar Resmi, Nama, Prodi, Fakultas */}
                <div className="finalist-slide-info">
                  <div style={{
                    fontSize: '0.66rem',
                    fontWeight: 800,
                    color: '#38bdf8',
                    textTransform: 'uppercase',
                    letterSpacing: '0.45px',
                    marginBottom: '3px',
                    lineHeight: 1.25
                  }}>
                    {categoryLabel}
                  </div>
                  <h4>{f.name}</h4>
                  <p>{f.major || f.faculty || 'Duta Kampus 2026'}</p>
                  {f.faculty && (
                    <span className="finalist-slide-faculty">
                      {f.faculty}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <MediaModal
        isOpen={Boolean(selectedMedia)}
        onClose={() => setSelectedMedia(null)}
        item={selectedMedia}
        fallbackTitle="Profil Duta Kampus 2026"
      />
    </section>
  );
}
