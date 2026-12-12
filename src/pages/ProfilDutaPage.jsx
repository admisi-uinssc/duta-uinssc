
const abbreviateFaculty = (faculty = '') => {
  if (!faculty) return '';
  const f = faculty.trim().toUpperCase();
  if (f.includes('TARBIYAH') || f.includes('FITK') || f.includes('KEGURUAN')) return 'FITK';
  if (f.includes('SYARIAH') || f.includes('FASYA') || f.includes('HUKUM')) return 'FASYA';
  if (f.includes('USHULUDDIN') || f.includes('FUAD') || f.includes('DAKWAH') || f.includes('ADAB')) return 'FUAD';
  if (f.includes('EKONOMI') || f.includes('FEBI') || f.includes('BISNIS')) return 'FEBI';
  if (f.includes('SAINS') || f.includes('FST') || f.includes('TEKNOLOGI')) return 'FST';
  if (f.length > 8) {
    const words = faculty.split(' ').filter(w => !['DAN', '&', 'ILMU'].includes(w.toUpperCase()));
    if (words.length > 1) return words.map(w => w[0].toUpperCase()).join('');
  }
  return faculty;
};
import React, { useState, useEffect, useMemo } from 'react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Image from '../components/Image';
import {
  CMS,
  AMBASSADOR_CATEGORIES,
  AMBASSADOR_YEARS,
  getAmbassadorCategoryLabel,
  sortAmbassadorsList,
  enrichAmbassadorsWithProfiles,
  getCachedProfileRecords,
  refreshProfileRecordsFromCloud
} from '../lib/cms';
import { parseMediaUrl } from '../lib/media';
import { DB } from '../lib/db';
import { Auth } from '../lib/auth';
import MediaModal from '../components/MediaModal';
import CountryBadge from '../components/CountryBadge';

export default function ProfilDutaPage() {
  const [ambassadors, setAmbassadors] = useState([]);
  const [selectedMedia, setSelectedMedia] = useState(null);
  const [selectedYear, setSelectedYear] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');

  useEffect(() => {
    const syncEnrichedAmbassadors = (sourceCms) => {
      const cms = sourceCms || CMS.get();
      const list = Array.isArray(cms?.ambassadors) ? cms.ambassadors : [];
      const extraFinalists = Array.isArray(cms?.finalists) ? cms.finalists : [];
      const enriched = enrichAmbassadorsWithProfiles(list, [
        ...extraFinalists,
        ...getCachedProfileRecords(),
        ...DB.getAll(),
        ...Auth.getUsers()
      ]);
      setAmbassadors(enriched);
    };

    syncEnrichedAmbassadors(CMS.get());

    CMS.getAsync().then((data) => {
      if (data) {
        syncEnrichedAmbassadors(data);
      }
    }).catch(() => {});

    const unsubscribe = CMS.subscribe((data) => {
      if (data) {
        syncEnrichedAmbassadors(data);
      }
    });

    refreshProfileRecordsFromCloud().then(() => {
      syncEnrichedAmbassadors(CMS.get());
    }).catch(() => {});

    const onSync = () => syncEnrichedAmbassadors(CMS.get());
    window.addEventListener('storage', onSync);
    window.addEventListener('profiles-synced', onSync);
    return () => {
      unsubscribe();
      window.removeEventListener('storage', onSync);
      window.removeEventListener('profiles-synced', onSync);
    };
  }, []);

  // Compute available years dynamically combining preset years and items from data
  const availableYears = useMemo(() => {
    const set = new Set(AMBASSADOR_YEARS);
    ambassadors.forEach(a => {
      if (a.year) set.add(String(a.year).trim());
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [ambassadors]);

  // Filtered ambassadors (diurutkan descending: tahun terbaru paling atas, diikuti kategori/prioritas)
  const filteredAmbassadors = useMemo(() => {
    const filtered = ambassadors.filter((duta) => {
      const dutaYear = String(duta.year || '2025').trim();
      let dutaCategory = String(duta.category || 'duta_kampus').trim().toLowerCase();
      if (dutaCategory === 'winner') dutaCategory = 'utama';

      const matchYear = selectedYear === 'all' || dutaYear === selectedYear;
      const selCat = selectedCategory.toLowerCase();
      const matchCategory =
        selCat === 'all' ||
        dutaCategory === selCat ||
        (dutaCategory === 'intercultural_partnership' && (selCat === 'intercultural' || selCat === 'partnership'));

      return matchYear && matchCategory;
    });
    return sortAmbassadorsList(filtered);
  }, [ambassadors, selectedYear, selectedCategory]);

  return (
    <>
      <Navbar />
      <div className="page-wrapper" style={{ paddingTop: '100px', minHeight: 'calc(100vh - 64px)', background: 'var(--bg-alt)' }}>
        <div className="container">
          <div className="section-header text-center" style={{ marginBottom: '1.5rem' }}>
            <h1 className="heading-lg">
              Profil <span>Duta Kampus</span>
            </h1>
            <p className="lead" style={{ margin: '0.5rem auto 1.5rem', maxWidth: '640px' }}>
              Mengenal representasi mahasiswa unggul dan inspiratif UIN Siber Syekh Nurjati Cirebon.
            </p>
          </div>

          {/* FILTER BAR MINIMALIS & SEJAJAR (CLEAN UI/UX) */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1rem',
            padding: '1rem 0',
            marginBottom: '2rem',
            borderBottom: '1px solid var(--border)'
          }}>
            {/* Bagian Kiri: Kategori Tab Pills yang bisa di-scroll secara horizontal */}
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center', flex: '1 1 300px', minWidth: 0 }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                overflowX: 'auto',
                maxWidth: '100%',
                paddingBottom: '4px',
                paddingRight: '1rem',
                scrollbarWidth: 'none',
                msOverflowStyle: 'none'
              }}>
                {AMBASSADOR_CATEGORIES.map(cat => {
                  const isActive = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      style={{
                        whiteSpace: 'nowrap',
                        padding: '0.5rem 1rem',
                        borderRadius: '8px',
                        fontSize: '0.825rem',
                        fontWeight: isActive ? 700 : 500,
                        cursor: 'pointer',
                        border: isActive ? '1px solid #0091ff' : '1px solid rgba(0, 145, 255, 0.22)',
                        background: isActive ? '#0091ff' : 'linear-gradient(180deg, rgba(10, 26, 48, 0.6) 0%, rgba(2, 8, 18, 0.9) 100%)',
                        color: isActive ? '#ffffff' : '#e2e8f0',
                        boxShadow: isActive ? '0 2px 8px rgba(0, 145, 255, 0.25)' : '0 1px 4px rgba(0,0,0,0.3)',
                        borderRadius: '9999px',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>

              {/* Penanda Geser Kategori */}
              <div className="filter-scroll-hint" style={{ marginLeft: '0.5rem' }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M7 16l-4-4 4-4M17 8l4 4-4 4M3 12h18"/>
                </svg>
                <span className="desktop-only" style={{ fontSize: '0.72rem' }}>Geser</span>
                <span className="mobile-only" style={{ fontSize: '0.65rem' }}>Geser</span>
              </div>
            </div>

            {/* Bagian Kanan: Filter Tahun & Counter */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              marginLeft: 'auto'
            }}>
              <span style={{ fontSize: '0.8rem', color: '#cbd5e1', fontWeight: 600 }}>
                {filteredAmbassadors.length} Profil
              </span>
              <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  style={{
                    appearance: 'none',
                    WebkitAppearance: 'none',
                    padding: '0.5rem 2.2rem 0.5rem 0.9rem',
                    borderRadius: '8px',
                    border: '1px solid var(--border)',
                    background: '#050505',
                    fontSize: '0.825rem',
                    fontWeight: 700,
                    color: 'var(--white)',
                    cursor: 'pointer',
                    outline: 'none',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
                  }}
                >
                  <option value="all">Semua Tahun</option>
                  {availableYears.map(year => (
                    <option key={year} value={year}>Duta {year}</option>
                  ))}
                </select>
                <div style={{
                  position: 'absolute',
                  right: '10px',
                  pointerEvents: 'none',
                  color: '#cbd5e1',
                  display: 'flex',
                  alignItems: 'center'
                }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="6 9 12 15 18 9"/>
                  </svg>
                </div>
              </div>

              {(selectedYear !== 'all' || selectedCategory !== 'all') && (
                <button
                  type="button"
                  onClick={() => { setSelectedYear('all'); setSelectedCategory('all'); }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#dc2626',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    padding: '0.4rem 0.6rem'
                  }}
                  title="Reset Filter"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
          
          {/* TAMPILAN KATALOG KARTU DUTA KAMPUS */}
          <div className="ambassador-grid">
            {filteredAmbassadors.map((duta) => {
              const media = duta.img ? parseMediaUrl(duta.img, duta.mediaType) : null;
              const categoryLabel = getAmbassadorCategoryLabel(duta.category);
              const dutaYear = String(duta.year || '2025');

              return (
                <div 
                  key={duta.id || duta.name} 
                  className="ambassador-card"
                  style={{ cursor: duta.img ? 'pointer' : 'default' }}
                  onClick={() => {
                    if (duta.img) {
                      setSelectedMedia({
                        url: duta.img,
                        title: duta.name || 'Profil Duta Kampus',
                        caption: `${duta.name || 'Duta'}${categoryLabel ? ` · ${categoryLabel}` : ''} · ${duta.major || duta.faculty || 'Duta Kampus'} (Angkatan ${dutaYear})`,
                        mediaType: duta.mediaType
                      });
                    }
                  }}
                >
                  <div className="ambassador-img-wrapper" style={{ position: 'relative' }}>
                    <CountryBadge country={duta.nationality || 'Indonesia'} variant="overlay" />
                    {duta.img && !duta.img.includes('unsplash.com') ? (
                      media?.isVideo && media.directVideoUrl ? (
                        <video
                          ref={(el) => {
                            if (el) {
                              el.muted = true;
                              el.defaultMuted = true;
                              const p = el.play();
                              if (p && typeof p.catch === 'function') {
                                p.catch(() => {});
                              }
                            }
                          }}
                          src={media.directVideoUrl}
                          autoPlay
                          muted
                          loop
                          playsInline
                          preload="auto"
                          onCanPlay={(e) => {
                            e.target.muted = true;
                            e.target.play().catch(() => {});
                          }}
                          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                        />
                      ) : media?.isVideo && media.autoplayEmbedUrl ? (
                        <iframe
                          src={media.autoplayEmbedUrl}
                          title={duta.name || 'Video Duta'}
                          style={{ width: '100%', height: '100%', border: 'none', pointerEvents: 'none' }}
                          allow="autoplay; encrypted-media"
                        />
                      ) : (
                        <Image 
                          src={media?.thumbnailUrl || duta.img} 
                          alt={duta.name} 
                          fill 
                          style={{ objectFit: 'cover' }} 
                          fallbackSrc="/assets/logo-circle.png"
                        />
                      )
                    ) : (
                      <div style={{
                        width: '100%',
                        height: '100%',
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        background: 'linear-gradient(135deg, var(--navy) 0%, #0d1e2d 100%)',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px'
                      }}>
                        <div style={{
                          width: '64px',
                          height: '64px',
                          borderRadius: '50%',
                          background: 'rgba(0, 145, 255, 0.15)',
                          border: '2px solid var(--gold)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#0091ff', 
                          fontWeight: 800,
                          fontSize: '1.25rem',
                          letterSpacing: '1px'
                        }}>
                          {duta.name ? duta.name.split(' ').slice(0, 2).map(n => n[0]).join('') : 'DK'}
                        </div>
                        <span style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.75)', letterSpacing: '0.5px', textTransform: 'uppercase' }}>
                          Duta Kampus UINSSC
                        </span>
                      </div>
                    )}
                    {duta.faculty && (
                      <div className="ambassador-badge" style={{
                        background: 'rgba(0, 145, 255, 0.9)',
                        color: '#ffffff',
                        border: '1px solid rgba(0, 145, 255, 0.35)',
                        boxShadow: '0 2px 6px rgba(0, 0, 0, 0.4)',
                        letterSpacing: '0.5px',
                        textTransform: 'uppercase',
                        fontWeight: 700
                      }}>
                        {abbreviateFaculty(duta.faculty)}
                      </div>
                    )}
                  </div>
                  <div className="ambassador-info">
                    {categoryLabel && (
                      <div style={{
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        color: '#0091ff', 
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        marginBottom: '4px'
                      }}>
                        {categoryLabel}
                      </div>
                    )}
                    <h3>{duta.name}</h3>
                    <p style={{ color: '#e2e8f0', fontSize: '0.825rem', margin: '4px 0 0' }}>{duta.major || duta.faculty || 'Duta Kampus'}</p>
                    <span style={{ display: 'inline-block', marginTop: '6px', fontSize: '0.72rem', color: 'var(--white)', fontWeight: 600 }}>
                      Angkatan {dutaYear}
                    </span>
                  </div>
                </div>
              );
            })}
            {filteredAmbassadors.length === 0 && (
              <div style={{ gridColumn: '1 / -1', textAlign: 'center', color: '#cbd5e1', padding: '3.5rem 1rem' }}>
                <div style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--white)', marginBottom: '0.5rem' }}>
                  Tidak ada data profil Duta Kampus untuk filter ini.
                </div>
                <p style={{ fontSize: '0.85rem', color: '#e2e8f0', maxWidth: '400px', margin: '0 auto 1.5rem' }}>
                  Silakan pilih kombinasi tahun angkatan atau kategori lainnya.
                </p>
                <button
                  type="button"
                  className="btn btn-outline-gold btn-sm"
                  onClick={() => { setSelectedYear('all'); setSelectedCategory('all'); }}
                >
                  Reset Filter
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
      <MediaModal
        isOpen={Boolean(selectedMedia)}
        onClose={() => setSelectedMedia(null)}
        item={selectedMedia}
        fallbackTitle="Profil Duta Kampus"
      />
      <Footer />
    </>
  );
}
