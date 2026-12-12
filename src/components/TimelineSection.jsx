'use client';

import React, { useState, useEffect } from 'react';
import { CMS } from '../lib/cms';

export default function TimelineSection() {
  const [cmsData, setCmsData] = useState(CMS.get());

  useEffect(() => {
    setCmsData(CMS.get());
    const unsubscribe = CMS.subscribe((data) => {
      setCmsData(data);
    });
    return () => unsubscribe();
  }, []);

  const steps = [
    { num: '01', date: 'Angkatan 2026', title: 'Pendaftaran & Verifikasi', desc: 'Penjaringan dan pemenuhan berkas calon Duta Kampus UIN SSC.' },
    { num: '02', date: 'Tahap Pembekalan', title: 'Wawancara & Unjuk Bakat', desc: 'Penilaian wawasan kebangsaan, keislaman, kelembagaan UIN SSC, dan inovasi.' },
    { num: '03', date: 'Duta Kampus Resmi', title: 'Pengukuhan Paguyuban Duta', desc: 'Pelaksanaan pengabdian, sosialisasi, dan promosi kampus UIN SSC.' },
  ];

  return (
    <section className="section-pad" id="timeline">
      <div className="container">
        <div className="section-header">
          <h2 className="heading-lg">Program <span>Duta Kampus</span></h2>
          <p className="lead">Perjalanan pengabdian Duta Kampus UIN Siber Syekh Nurjati Cirebon.</p>
        </div>
        
        <div className="timeline-wrap">
          <div className="timeline-track"></div>
          {steps.map((step, idx) => (
            <div key={idx} className="timeline-item">
              <div className="timeline-dot">{step.num}</div>
              <div className="timeline-body">
                <div className="timeline-date" style={{ color: '#0091ff', fontWeight: 700, fontSize: '0.75rem', letterSpacing: '0.3px', marginBottom: '2px', textTransform: 'uppercase' }}>{step.date}</div>
                <h3>{step.title}</h3>
                <p>{step.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
