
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
import React, { useState, useEffect } from 'react';
import Link from '../components/Link';
import Image from '../components/Image';
import Navbar from '../components/Navbar';
import HeroSlider from '../components/HeroSlider';
import FinalistShowcaseSlider from '../components/FinalistShowcaseSlider';
import PromoBannerSlider from '../components/PromoBannerSlider';
import SponsorSlider from '../components/SponsorSlider';
import AboutSection from '../components/AboutSection';
import BenefitsSection from '../components/BenefitsSection';
import GallerySection from '../components/GallerySection';
import TimelineSection from '../components/TimelineSection';
import RequirementsSection from '../components/RequirementsSection';
import FAQSection from '../components/FAQSection';
import CTABanner from '../components/CTABanner';
import Footer from '../components/Footer';
import { CMS, getAmbassadorCategoryLabel } from '../lib/cms';
import { parseMediaUrl } from '../lib/media';
import MediaModal from '../components/MediaModal';

export default function HomePage() {
  const [cmsData, setCmsData] = useState(CMS.get());
  const [ambassadors, setAmbassadors] = useState([]);
  const [selectedAmbassadorMedia, setSelectedAmbassadorMedia] = useState(null);

  useEffect(() => {
    const sortAmbassadors = (list) => {
      return [...(list || [])].sort((a, b) => {
        const yearA = parseInt(a.year || '2025', 10);
        const yearB = parseInt(b.year || '2025', 10);
        if (yearB !== yearA) return yearB - yearA;

        const categoryPriority = {
          'utama': 1,
          'winner': 1,
          'wakil_1': 2,
          'kip': 3,
          'digital_innovation': 4,
          'sdgs_empowerment': 5,
          'sdgs_inklusivitas': 6,
          'sdgs_eco': 7,
          'intercultural': 8,
          'partnership': 9,
          'intercultural_partnership': 10,
          'duta_kampus': 11
        };
        const catA = categoryPriority[a.category] || 99;
        const catB = categoryPriority[b.category] || 99;
        return catA - catB;
      });
    };

    const initial = CMS.get();
    setCmsData(initial);
    setAmbassadors(sortAmbassadors(initial.ambassadors).slice(0, 4));

    CMS.getAsync().then((data) => {
      if (data) {
        setCmsData(data);
        if (data.ambassadors) setAmbassadors(sortAmbassadors(data.ambassadors).slice(0, 4));
      }
    }).catch(() => {});

    const unsubscribe = CMS.subscribe((data) => {
      if (data) {
        setCmsData(data);
        if (data.ambassadors) setAmbassadors(sortAmbassadors(data.ambassadors).slice(0, 4));
      }
    });

    return () => {
      unsubscribe();
    };
  }, []);

  return (
    <>
      <Navbar />
      <HeroSlider />

      {/* SOROTAN STATUS: HASIL AKHIR GRAND FINAL DUTA KAMPUS 2026 (SELESAI) */}
      <section className="grand-final-live-section" aria-label="Hasil Resmi Grand Final Duta Kampus UIN Siber Syekh Nurjati Cirebon 2026">
        <div className="container">
          <div className="grand-final-live-card">
            <div className="grand-final-live-header">
              <div className="grand-final-live-status">
                <span className="grand-final-live-dot" aria-hidden="true" />
                <span>GRAND FINAL SELESAI · PENGUMUMAN RESMI 2026</span>
              </div>
              <span className="grand-final-live-edition">7 Desember 2026 · Gedung Pascasarjana Lantai 3</span>
            </div>

            <div className="grand-final-results-intro">
              <h2 className="grand-final-live-title">
                Duta Kampus UIN Siber Syekh Nurjati Cirebon 2026
              </h2>
              <p className="grand-final-live-desc">
                Rangkaian Grand Final Pemilihan Duta Kampus UIN Siber Syekh Nurjati Cirebon 2026 telah selesai dilaksanakan pada 7 Desember 2026 di Gedung Pascasarjana Lantai 3. Selamat mengemban amanah kepada para Duta Kampus 2026 terpilih:
              </p>
            </div>

            <div className="grand-final-winners-grid">
              {[
                {
                  category: 'Duta Utama Putra & Putri',
                  members: [
                    "Fariz Ahmad Faisal (Ekonomi Syariah)",
                    "Septiani Lu'luatul Fajriah (Tadris Bahasa Inggris)"
                  ]
                },
                {
                  category: 'Duta Wakil 1',
                  members: [
                    "M. Zidan Al-Bukhari (Tadris Bahasa Inggris)",
                    "Windi Dhea Safitri (Ilmu Falak)"
                  ]
                },
                {
                  category: 'Duta Keterbukaan Informasi Publik',
                  members: [
                    "Muhammad Hilman (PMI)",
                    "Fahira Setyaning Dyah Pangestika (PGMI)",
                    "Abdullah Nurohim (PBA)",
                    "Durrotunnafisah (T. MTK)"
                  ]
                },
                {
                  category: 'Duta Inovasi Digital',
                  members: [
                    "Arif Khoirurramadhan (T. MTK)",
                    "Salsa Pratiwi (T. MTK)"
                  ]
                },
                {
                  category: 'Duta Social Empowerment',
                  members: [
                    "Moch. Syah Nurpazria (PAI)",
                    "Dzi Samara Sayyida Wa’As (PMI)"
                  ]
                },
                {
                  category: 'Duta Inklusivitas',
                  members: [
                    "Septian Lukman Putra Risyanto (T. MTK)",
                    "Nayla Azka (HKI)"
                  ]
                },
                {
                  category: 'Duta Eco-Innovation',
                  members: [
                    "Muhamad Fajar (KPI)",
                    "Sakia Musdalifah (Ekonomi Syariah)"
                  ]
                },
                {
                  category: 'Duta Intercultural',
                  members: [
                    "Tony Samula Guiaman (HES)",
                    "Azizatul Fikriyah Al Qory (TBI)"
                  ]
                },
                {
                  category: 'Duta Partnership',
                  members: [
                    "Achmad Hilman Zamzami (Parwis)",
                    "Dahlia Putri Amalia (KPI)"
                  ]
                }
              ].map((group) => (
                <div key={group.category} className="grand-final-winner-group">
                  <div className="grand-final-winner-category">{group.category}</div>
                  <ul className="grand-final-winner-list">
                    {group.members.map((member) => (
                      <li key={member}>{member}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div className="grand-final-live-actions">
              <Link to="/profil-duta" className="btn btn-gold">
                Profil Duta &amp; Finalis 2026
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SOROTAN UTAMA: SLIDER FINALIS DUTA KAMPUS 2026 */}
      <FinalistShowcaseSlider />

      {/* App Hub Menu (Hanya muncul di Mobile lewat CSS) */}
      <section className="hub-section mobile-only">
        <div className="container">
          <div className="hub-header" style={{ marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>Menu Informasi</h2>
          </div>

          <div className="hub-grid">
            <Link href="/daftar" className="hub-card">
              <div className="hub-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <line x1="19" y1="8" x2="19" y2="14" />
                  <line x1="22" y1="11" x2="16" y2="11" />
                </svg>
              </div>
              <span>Daftar</span>
            </Link>
            <Link href="/about" className="hub-card">
              <div className="hub-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
              </div>
              <span>Tentang</span>
            </Link>
            <Link href="/profil-duta" className="hub-card">
              <div className="hub-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
              </div>
              <span>Profil Duta</span>
            </Link>
            <Link href="/benefits" className="hub-card">
              <div className="hub-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
              </div>
              <span>Manfaat</span>
            </Link>
            <Link href="/gallery" className="hub-card">
              <div className="hub-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M20.4 14.5L16 10 4 20"/></svg>
              </div>
              <span>Galeri</span>
            </Link>
            <Link href="/timeline" className="hub-card">
              <div className="hub-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
              </div>
              <span>Jadwal</span>
            </Link>
            <Link href="/requirements" className="hub-card">
              <div className="hub-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
              </div>
              <span>Persyaratan</span>
            </Link>
            <a 
              href="https://drive.google.com/drive/folders/1WQUTBWazFp6GbT4r4wjIKTD6HNGKrgoH" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="hub-card"
            >
              <div className="hub-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
                </svg>
              </div>
              <span>Booklet</span>
            </a>
            <Link href="/faq" className="hub-card hub-card-faq" style={{ gridColumn: 'span 2', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: '0.75rem', padding: '1rem 1.25rem' }}>
              <div className="hub-icon" style={{ marginBottom: 0, width: '32px', height: '32px', flexShrink: 0 }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
              </div>
              <span style={{ fontSize: '0.95rem' }}>Pusat Bantuan & Pertanyaan (FAQ)</span>
            </Link>
          </div>
          
          {/* PENGUMUMAN (Hanya muncul jika ada pengumuman aktif yang dipublikasikan oleh Admin) */}
          {(() => {
            const activeAnnouncements = (cmsData?.announcements || []).filter(a => a.active !== false && (a.target === 'publik' || a.target === 'all' || !a.target));
            if (!activeAnnouncements || activeAnnouncements.length === 0) return null;

            return (
              <div className="hub-news" style={{ marginTop: '2.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                  <h3 style={{ margin: 0 }}>Pengumuman</h3>
                  <Link href="/timeline" style={{ fontSize: '0.8rem', color: 'var(--gold)', fontWeight: 700, textDecoration: 'none' }}>
                    Lihat Jadwal ↗
                  </Link>
                </div>
                <div className="news-list">
                  {activeAnnouncements.slice(0, 3).map((ann, aIdx) => (
                    <Link key={ann.id || aIdx} href="/timeline" style={{ textDecoration: 'none', display: 'block' }}>
                      <div className="news-item">
                        <div className="news-dot"></div>
                        <div>
                          <strong style={{ color: 'var(--white)', fontSize: '0.9rem', display: 'block', marginBottom: '2px' }}>
                            {ann.title}
                          </strong>
                          <p style={{ margin: 0, fontSize: '0.825rem', color: '#e2e8f0', lineHeight: 1.5 }}>
                            {ann.date ? `${ann.date} — ` : ''}{ann.content?.slice(0, 100)}...
                          </p>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>
      </section>

      {/* Promo Banner Slider (Mobile - Tepat di bawah Menu Informasi) */}
      <div className="mobile-only">
        <PromoBannerSlider />
      </div>

      {/* Desktop Sections (Hanya muncul di Desktop lewat CSS) */}
      <div className="desktop-sections desktop-only">
        <AboutSection />
        <BenefitsSection />
      </div>

      {/* Featured Ambassadors Showcase (CMS synced) */}
      {ambassadors.length > 0 && (
        <section className="section-pad home-ambassadors-section" style={{ padding: '4.5rem 0' }}>
          <div className="container">
            <div className="section-header" style={{ marginBottom: '2.5rem' }}>
              <h2 className="heading-lg" style={{ fontSize: '2.2rem', marginBottom: '0.75rem' }}>
                Profil <span>Duta Kampus</span>
              </h2>
              <p className="lead" style={{ margin: '0 auto 1.5rem', fontSize: '0.95rem' }}>
                Wajah inspiratif mahasiswa UIN Siber Syekh Nurjati Cirebon yang berprestasi dan berintegritas.
              </p>
            </div>

            <div className="ambassador-grid" style={{ marginBottom: '2.5rem' }}>
              {ambassadors.map((duta) => {
                const media = duta.img ? parseMediaUrl(duta.img, duta.mediaType) : null;
                return (
                  <div 
                    key={duta.id} 
                    className="ambassador-card"
                    style={{ cursor: duta.img ? 'pointer' : 'default' }}
                    onClick={() => {
                      if (duta.img) {
                        setSelectedAmbassadorMedia({
                          url: duta.img,
                          title: duta.name || 'Profil Duta Kampus',
                          caption: `${duta.name || 'Duta'} · ${duta.major || duta.faculty || 'Duta Kampus'}${duta.year ? ` (Angkatan ${duta.year})` : ''}`,
                          mediaType: duta.mediaType
                        });
                      }
                    }}
                  >
                    <div className="ambassador-img-wrapper" style={{ position: 'relative' }}>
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
                            color: 'var(--gold)',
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
                      {duta.category && (
                        <div style={{
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          color: '#0091ff',
                          textTransform: 'uppercase',
                          letterSpacing: '0.5px',
                          marginBottom: '4px'
                        }}>
                          {getAmbassadorCategoryLabel(duta.category)}
                        </div>
                      )}
                      <h3>{duta.name}</h3>
                      <p>{duta.major || duta.faculty || 'Duta Kampus'}</p>
                      {duta.year && (
                        <span style={{ display: 'inline-block', marginTop: '4px', fontSize: '0.72rem', color: 'var(--gold)', fontWeight: 600 }}>
                          Angkatan {duta.year}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div style={{ textAlign: 'center' }}>
              <Link href="/profil-duta" className="btn btn-outline-gold" style={{ padding: '0.75rem 2rem', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <span>Lihat Seluruh Profil Duta ({CMS.get().ambassadors?.length || 20})</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Gallery Section - Show on both Desktop and Mobile */}
      <GallerySection />

      <div className="desktop-sections desktop-only">
        <TimelineSection />
        {/* Promo Banner Slider (Desktop) */}
        <PromoBannerSlider />
        <RequirementsSection />
        <FAQSection />
      </div>

      {/* Sponsor & Mitra Resmi Grand Final (Desktop & Mobile) */}
      <SponsorSlider />

      <CTABanner />
      <MediaModal
        isOpen={Boolean(selectedAmbassadorMedia)}
        onClose={() => setSelectedAmbassadorMedia(null)}
        item={selectedAmbassadorMedia}
        fallbackTitle="Profil Duta Kampus"
      />
      <Footer />
    </>
  );
}
