import React, { useState, useEffect } from 'react';
import Link from './Link';
import Image from './Image';
import { Auth, validateEmailFormat } from '../lib/auth';
import { DB, formatDateTime } from '../lib/db';
import { DOSSIER_DOCUMENTS, evaluateDossierCompleteness, DEFAULT_MESSAGES } from '../lib/dossier';
import { DriveStorage, normalizeDocument } from '../lib/driveStorage';
import { listenToUserFromCloud, fetchApplicantFromCloudByIdentifier, listenToApplicantFromCloud, syncUserToCloud, syncApplicantToCloud, deleteUserFromCloud } from '../lib/firebase';
import { Settings } from '../lib/settings';
import { CMS } from '../lib/cms';
import DocumentPreviewModal from './DocumentPreviewModal';

export default function UserDashboard({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState('beranda'); // 'beranda' | 'pendaftaran' | 'riwayat'
  const [saveNotice, setSaveNotice] = useState('');
  const [formAlert, setFormAlert] = useState({ show: false, message: '', type: 'info' });
  const [currentUser, setCurrentUser] = useState(user);
  const [previewModal, setPreviewModal] = useState({ isOpen: false, docKey: '', docLabel: '', docValue: null });
  const [cmsData, setCmsData] = useState(CMS.get());

  useEffect(() => {
    const unsub = CMS.subscribe((data) => {
      if (data) setCmsData(data);
    });
    return () => unsub();
  }, []);

  const triggerAlert = (message, type = 'info') => {
    setFormAlert({ show: true, message, type });
    window.scrollTo({ top: 300, behavior: 'smooth' });
    setTimeout(() => setFormAlert({ show: false, message: '', type: 'info' }), 6000);
  };

  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [showOldPass, setShowOldPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [passLoading, setPassLoading] = useState(false);
  const [passMessage, setPassMessage] = useState({ text: '', type: '' });

  // State untuk Perubahan Email Login
  const [emailForm, setEmailForm] = useState({
    newEmail: user.email || '',
    confirmPassword: ''
  });
  const [showEmailPass, setShowEmailPass] = useState(false);
  const [emailLoading, setEmailLoading] = useState(false);
  const [emailMessage, setEmailMessage] = useState({ text: '', type: '' });

  const handleChangeEmail = async (e) => {
    e.preventDefault();
    setEmailMessage({ text: '', type: '' });

    const cleanNewEmail = (emailForm.newEmail || '').trim().toLowerCase();
    const currentEmail = (currentUser.email || '').trim().toLowerCase();

    if (!cleanNewEmail) {
      setEmailMessage({ text: 'Alamat email baru wajib diisi.', type: 'danger' });
      return;
    }

    if (cleanNewEmail === currentEmail) {
      setEmailMessage({ text: 'Email baru sama dengan email yang sedang digunakan.', type: 'danger' });
      return;
    }

    const emailVal = validateEmailFormat(cleanNewEmail);
    if (!emailVal.isValid) {
      setEmailMessage({ text: emailVal.message, type: 'danger' });
      return;
    }

    // Verifikasi kata sandi akun untuk keamanan perubahan email
    if (!emailForm.confirmPassword) {
      setEmailMessage({ text: 'Masukkan kata sandi akun Anda untuk konfirmasi perubahan email.', type: 'danger' });
      return;
    }

    if (emailForm.confirmPassword !== currentUser.password) {
      setEmailMessage({ text: 'Kata sandi tidak sesuai.', type: 'danger' });
      return;
    }

    // Pastikan email baru belum digunakan akun lain
    const allUsers = Auth.getUsers();
    const emailConflict = allUsers.some(u => 
      (u.email || '').trim().toLowerCase() === cleanNewEmail && 
      u.id !== currentUser.id
    );

    if (emailConflict) {
      setEmailMessage({ text: 'Alamat email baru tersebut sudah terdaftar pada sistem. Gunakan email lain.', type: 'danger' });
      return;
    }

    setEmailLoading(true);
    try {
      const nowIso = new Date().toISOString();

      // 1. Update user record in Auth list
      const uIdx = allUsers.findIndex(u => 
        (u.id && u.id === currentUser.id) ||
        (u.email && u.email.toLowerCase() === currentEmail)
      );

      const updatedCurUser = {
        ...currentUser,
        email: cleanNewEmail,
        updatedAt: nowIso
      };

      if (uIdx !== -1) {
        allUsers[uIdx] = {
          ...allUsers[uIdx],
          email: cleanNewEmail,
          updatedAt: nowIso
        };
      } else {
        allUsers.push(updatedCurUser);
      }
      Auth.saveUsers(allUsers, updatedCurUser);

      // 2. Update DB Applicants
      const allDb = DB.getApplicants();
      const dbIdx = allDb.findIndex(a => 
        (a.userId && a.userId === currentUser.id) ||
        (a.email && a.email.toLowerCase() === currentEmail)
      );

      if (dbIdx !== -1) {
        allDb[dbIdx] = {
          ...allDb[dbIdx],
          email: cleanNewEmail,
          updatedAt: nowIso
        };
        DB.saveApplicants(allDb);
        try {
          await syncApplicantToCloud(allDb[dbIdx]);
        } catch (e) {
          console.warn('Sync applicant email to cloud failed:', e);
        }
      }

      // 3. Update session token & active state
      setCurrentUser(updatedCurUser);
      Auth.setCurrentUser(updatedCurUser);

      // 4. Cloud sync: Sync document with new email, and clean old doc if needed
      try {
        await syncUserToCloud(updatedCurUser);
        if (currentEmail && currentEmail !== cleanNewEmail) {
          await deleteUserFromCloud(currentEmail).catch(() => {});
        }
      } catch (err) {
        console.warn('Sync updated email to cloud failed:', err);
      }

      setEmailForm({ newEmail: cleanNewEmail, confirmPassword: '' });
      setEmailMessage({ text: `Email login berhasil diubah menjadi ${cleanNewEmail}. Gunakan email ini untuk masuk selanjutnya.`, type: 'success' });
      triggerAlert(`Email login berhasil diperbarui ke ${cleanNewEmail}.`, 'success');
    } catch (err) {
      console.error('Change email failed:', err);
      setEmailMessage({ text: 'Gagal memperbarui alamat email: ' + (err.message || 'Terjadi kendala'), type: 'danger' });
    } finally {
      setEmailLoading(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPassMessage({ text: '', type: '' });

    if (!passwordForm.newPassword || passwordForm.newPassword.length < 6) {
      setPassMessage({ text: 'Kata sandi baru minimal 6 karakter.', type: 'danger' });
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPassMessage({ text: 'Konfirmasi kata sandi baru tidak cocok.', type: 'danger' });
      return;
    }

    setPassLoading(true);
    try {
      // Update in local Auth and DB
      const allUsers = Auth.getUsers();
      const uIdx = allUsers.findIndex(u => 
        (u.id && u.id === currentUser.id) ||
        (u.email && u.email.toLowerCase() === (currentUser.email || '').toLowerCase())
      );

      const targetPassword = passwordForm.newPassword;

      if (uIdx !== -1) {
        allUsers[uIdx].password = targetPassword;
        allUsers[uIdx].updatedAt = new Date().toISOString();
        Auth.saveUsers(allUsers, allUsers[uIdx]);
      }

      // Update in DB applicants
      const allDb = DB.getApplicants();
      const dbIdx = allDb.findIndex(a => 
        (a.userId && a.userId === currentUser.id) ||
        (a.email && a.email.toLowerCase() === (currentUser.email || '').toLowerCase())
      );

      if (dbIdx !== -1) {
        allDb[dbIdx].password = targetPassword;
        allDb[dbIdx].updatedAt = new Date().toISOString();
        DB.saveApplicants(allDb);
        try {
          await syncApplicantToCloud(allDb[dbIdx]);
        } catch (e) {
          console.warn('Sync applicant pass failed:', e);
        }
      }

      // Update currentUser session
      const updatedCurUser = {
        ...currentUser,
        password: targetPassword,
        updatedAt: new Date().toISOString()
      };
      setCurrentUser(updatedCurUser);
      Auth.setCurrentUser(updatedCurUser);

      // Cloud sync
      try {
        await syncUserToCloud(updatedCurUser);
      } catch (err) {
        console.warn('Sync password to cloud failed:', err);
      }

      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPassMessage({ text: 'Kata sandi berhasil diperbarui.', type: 'success' });
    } catch (err) {
      console.error('Change password failed:', err);
      setPassMessage({ text: 'Gagal memperbarui kata sandi. Silakan coba lagi.', type: 'danger' });
    } finally {
      setPassLoading(false);
    }
  };
  const [formData, setFormData] = useState({
    namaLengkap: user.namaLengkap || user.name || '',
    nim: user.nim || '',
    fakultas: user.fakultas || '',
    jurusan: user.jurusan || '',
    semester: user.semester || '4',
    jenisKelamin: user.jenisKelamin || 'Laki-laki',
    tempatLahir: user.tempatLahir || '',
    tanggalLahir: user.tanggalLahir || '',
    noHp: user.noHp || '',
    alamat: user.alamat || '',
    ipk: user.ipk || '',
    prestasi: user.prestasi || '',
    organisasi: user.organisasi || '',
    motivasi: user.motivasi || '',
    visi: user.visi || '',
    // 10 Berkas Dokumen Persyaratan
    docSuratPernyataan: user.docSuratPernyataan || user.berkas?.docSuratPernyataan || '',
    docCv: user.docCv || user.berkas?.docCv || '',
    docSuratRekomendasi: user.docSuratRekomendasi || user.berkas?.docSuratRekomendasi || '',
    docSertifikatPrestasi: user.docSertifikatPrestasi || user.berkas?.docSertifikatPrestasi || '',
    docFotoLengkap: user.docFotoLengkap || user.berkas?.docFotoLengkap || '',
    docMotivationLetter: user.docMotivationLetter || user.berkas?.docMotivationLetter || '',
    docBuktiFollow: user.docBuktiFollow || user.berkas?.docBuktiFollow || '',
    docKtm: user.docKtm || user.berkas?.docKtm || '',
    docTranskripNilai: user.docTranskripNilai || user.berkas?.docTranskripNilai || '',
    docBuktiDiterima: user.docBuktiDiterima || user.berkas?.docBuktiDiterima || '',
  });

  const [isSubmitted, setIsSubmitted] = useState(user.berkasSubmitted || false);
  const [loadingDocKey, setLoadingDocKey] = useState(null); // 'deleting-docKey' or 'uploading-docKey'
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Target deadline countdown & status penutupan otomatis: 25 Oktober 2026 pukul 23:59:59 WIB
  const [countdown, setCountdown] = useState({ d: 0, h: 0, m: 0, s: 0, isExpired: false });
  const [applicantCount, setApplicantCount] = useState('60+');

  const participantName = (formData.namaLengkap || user.namaLengkap || user.fullName || user.name || '').trim();
  const greetingName = participantName || (user.email ? user.email.split('@')[0] : 'Peserta Duta');

  useEffect(() => {
    const updateCd = () => {
      const closed = Settings.isRegistrationClosed();
      setApplicantCount(Settings.getApplicantCountDisplay());

      if (closed) {
        setCountdown({ d: 0, h: 0, m: 0, s: 0, isExpired: true });
        return;
      }

      const target = Settings.getDeadlineTime();
      const now = Date.now();
      const diff = target - now;
      if (diff > 0) {
        setCountdown({
          d: Math.floor(diff / (1000 * 60 * 60 * 24)),
          h: Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
          m: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
          s: Math.floor((diff % (1000 * 60)) / 1000),
          isExpired: false
        });
      } else {
        setCountdown({ d: 0, h: 0, m: 0, s: 0, isExpired: true });
      }
    };
    updateCd();
    const timer = setInterval(updateCd, 1000);
    return () => clearInterval(timer);
  }, []);

  const isRegistrationClosed = countdown.isExpired || Settings.isRegistrationClosed();

  // Sync state from storage and live cloud for instant Lolos/Tidak Lolos announcement updates
  useEffect(() => {
    const refreshUserData = () => {
      const users = Auth.getUsers();
      const fresh = users.find(u => u.email.toLowerCase() === (user.email || '').toLowerCase());
      const existingInDb = DB.getAll().find(
        (item) => (item.email || '').toLowerCase() === (user.email || '').toLowerCase()
      );
      if (fresh) {
        setCurrentUser({
          ...fresh,
          isFinalist: fresh.isFinalist !== undefined ? fresh.isFinalist : Boolean(existingInDb?.isFinalist)
        });
        if (fresh.berkasSubmitted) {
          setIsSubmitted(true);
        }
        setFormData(prev => ({
          ...prev,
          docSuratPernyataan: fresh.docSuratPernyataan !== undefined ? fresh.docSuratPernyataan : (fresh.berkas?.docSuratPernyataan || ''),
          docCv: fresh.docCv !== undefined ? fresh.docCv : (fresh.berkas?.docCv || ''),
          docSuratRekomendasi: fresh.docSuratRekomendasi !== undefined ? fresh.docSuratRekomendasi : (fresh.berkas?.docSuratRekomendasi || ''),
          docSertifikatPrestasi: fresh.docSertifikatPrestasi !== undefined ? fresh.docSertifikatPrestasi : (fresh.berkas?.docSertifikatPrestasi || ''),
          docFotoLengkap: fresh.docFotoLengkap !== undefined ? fresh.docFotoLengkap : (fresh.berkas?.docFotoLengkap || ''),
          docMotivationLetter: fresh.docMotivationLetter !== undefined ? fresh.docMotivationLetter : (fresh.berkas?.docMotivationLetter || ''),
          docBuktiFollow: fresh.docBuktiFollow !== undefined ? fresh.docBuktiFollow : (fresh.berkas?.docBuktiFollow || ''),
          docKtm: fresh.docKtm !== undefined ? fresh.docKtm : (fresh.berkas?.docKtm || ''),
          docTranskripNilai: fresh.docTranskripNilai !== undefined ? fresh.docTranskripNilai : (fresh.berkas?.docTranskripNilai || ''),
          docBuktiDiterima: fresh.docBuktiDiterima !== undefined ? fresh.docBuktiDiterima : (fresh.berkas?.docBuktiDiterima || ''),
        }));
      }
      if (existingInDb && !existingInDb.isAccountApplication) {
        if (existingInDb.berkasSubmitted) {
          setIsSubmitted(true);
        }
        const { selectionStage: _stage, selectionMessage: _msg, status: _st, accountStatus: _acc, ...cleanDraft } = existingInDb;
        setFormData(prev => ({
          ...prev,
          ...cleanDraft,
          docSuratPernyataan: cleanDraft.docSuratPernyataan !== undefined ? cleanDraft.docSuratPernyataan : (cleanDraft.berkas?.docSuratPernyataan || ''),
          docCv: cleanDraft.docCv !== undefined ? cleanDraft.docCv : (cleanDraft.berkas?.docCv || ''),
          docSuratRekomendasi: cleanDraft.docSuratRekomendasi !== undefined ? cleanDraft.docSuratRekomendasi : (cleanDraft.berkas?.docSuratRekomendasi || ''),
          docSertifikatPrestasi: cleanDraft.docSertifikatPrestasi !== undefined ? cleanDraft.docSertifikatPrestasi : (cleanDraft.berkas?.docSertifikatPrestasi || ''),
          docFotoLengkap: cleanDraft.docFotoLengkap !== undefined ? cleanDraft.docFotoLengkap : (cleanDraft.berkas?.docFotoLengkap || ''),
          docMotivationLetter: cleanDraft.docMotivationLetter !== undefined ? cleanDraft.docMotivationLetter : (cleanDraft.berkas?.docMotivationLetter || ''),
          docBuktiFollow: cleanDraft.docBuktiFollow !== undefined ? cleanDraft.docBuktiFollow : (cleanDraft.berkas?.docBuktiFollow || ''),
          docKtm: cleanDraft.docKtm !== undefined ? cleanDraft.docKtm : (cleanDraft.berkas?.docKtm || ''),
          docTranskripNilai: cleanDraft.docTranskripNilai !== undefined ? cleanDraft.docTranskripNilai : (cleanDraft.berkas?.docTranskripNilai || ''),
          docBuktiDiterima: cleanDraft.docBuktiDiterima !== undefined ? cleanDraft.docBuktiDiterima : (cleanDraft.berkas?.docBuktiDiterima || ''),
        }));
      }
    };

    refreshUserData();
    window.addEventListener('storage', refreshUserData);

    const handleDocDeleted = (e) => {
      const { emailOrId, docKey } = e.detail || {};
      if ((emailOrId || '').toLowerCase() === (user.email || '').toLowerCase()) {
        setFormData(prev => ({ ...prev, [docKey]: '' }));
      }
    };
    window.addEventListener('document-deleted', handleDocDeleted);

    // Live single-user Firestore listener: instant result updates with 0 wasteful reads
    const unsubscribeCloud = listenToUserFromCloud(user.email, (cloudUser) => {
      if (cloudUser === null) {
        const sessionCreated = Number(localStorage.getItem('dutauinssc_session_created') || 0);
        const localUser = Auth.getCurrentUser();
        const isRecent = (sessionCreated && (Date.now() - sessionCreated < 600000)) ||
                         (localUser && localUser.createdAt && (Date.now() - new Date(localUser.createdAt).getTime() < 600000));
        if (isRecent) {
          if (localUser) syncUserToCloud(localUser);
          return;
        }
        // Verify local existence before clearing
        const localStillValid = Auth.getCurrentUser();
        if (!localStillValid || (localStillValid.email || '').toLowerCase() !== (user.email || '').toLowerCase()) {
          Auth.logout();
          if (typeof onLogout === 'function') onLogout();
          else window.location.href = '/login';
        }
        return;
      }
      if (cloudUser) {
        setCurrentUser(prev => ({ ...prev, ...cloudUser }));
        if (cloudUser.berkasSubmitted) {
          setIsSubmitted(true);
        }
        try {
          const allUsers = Auth.getUsers();
          const idx = allUsers.findIndex(u => (u.email || '').toLowerCase() === (user.email || '').toLowerCase());
          if (idx !== -1) {
            allUsers[idx] = { ...allUsers[idx], ...cloudUser };
            localStorage.setItem('dutauinssc_users', JSON.stringify(allUsers));
          }
        } catch (e) {}
      }
    });

    // Live applicant dossier Firestore sync: instant sync on HP and new devices
    fetchApplicantFromCloudByIdentifier(user.email).then(cloudApp => {
      if (cloudApp) {
        setIsSubmitted(true);
        setFormData(prev => ({
          ...prev,
          ...cloudApp,
          docSuratPernyataan: cloudApp.docSuratPernyataan || cloudApp.berkas?.docSuratPernyataan || '',
          docCv: cloudApp.docCv || cloudApp.berkas?.docCv || '',
          docSuratRekomendasi: cloudApp.docSuratRekomendasi || cloudApp.berkas?.docSuratRekomendasi || '',
          docSertifikatPrestasi: cloudApp.docSertifikatPrestasi || cloudApp.berkas?.docSertifikatPrestasi || '',
          docFotoLengkap: cloudApp.docFotoLengkap || cloudApp.berkas?.docFotoLengkap || '',
          docMotivationLetter: cloudApp.docMotivationLetter || cloudApp.berkas?.docMotivationLetter || '',
          docBuktiFollow: cloudApp.docBuktiFollow || cloudApp.berkas?.docBuktiFollow || '',
          docKtm: cloudApp.docKtm || cloudApp.berkas?.docKtm || '',
          docTranskripNilai: cloudApp.docTranskripNilai || cloudApp.berkas?.docTranskripNilai || '',
          docBuktiDiterima: cloudApp.docBuktiDiterima || cloudApp.berkas?.docBuktiDiterima || '',
        }));
        // Cache in local DB so DB.getAll() has it on HP
        const currentList = DB.getAll();
        const k = (cloudApp.email || String(cloudApp.id)).toLowerCase();
        const map = new Map();
        currentList.forEach(a => map.set((a.email || String(a.id)).toLowerCase(), a));
        map.set(k, { ...(map.get(k) || {}), ...cloudApp });
        localStorage.setItem('dutauinssc_pendaftar', JSON.stringify(Array.from(map.values())));
        window.dispatchEvent(new Event('storage'));
      }
    }).catch(() => {});

    const unsubscribeAppCloud = listenToApplicantFromCloud(user.email, (cloudApp) => {
      if (cloudApp) {
        setIsSubmitted(true);
        setFormData(prev => ({
          ...prev,
          ...cloudApp,
          docSuratPernyataan: cloudApp.docSuratPernyataan || cloudApp.berkas?.docSuratPernyataan || '',
          docCv: cloudApp.docCv || cloudApp.berkas?.docCv || '',
          docSuratRekomendasi: cloudApp.docSuratRekomendasi || cloudApp.berkas?.docSuratRekomendasi || '',
          docSertifikatPrestasi: cloudApp.docSertifikatPrestasi || cloudApp.berkas?.docSertifikatPrestasi || '',
          docFotoLengkap: cloudApp.docFotoLengkap || cloudApp.berkas?.docFotoLengkap || '',
          docMotivationLetter: cloudApp.docMotivationLetter || cloudApp.berkas?.docMotivationLetter || '',
          docBuktiFollow: cloudApp.docBuktiFollow || cloudApp.berkas?.docBuktiFollow || '',
          docKtm: cloudApp.docKtm || cloudApp.berkas?.docKtm || '',
          docTranskripNilai: cloudApp.docTranskripNilai || cloudApp.berkas?.docTranskripNilai || '',
          docBuktiDiterima: cloudApp.docBuktiDiterima || cloudApp.berkas?.docBuktiDiterima || '',
        }));
      }
    });

    const handleAuthLogout = () => {
      if (typeof onLogout === 'function') onLogout();
      else window.location.href = '/login';
    };
    window.addEventListener('auth-logout', handleAuthLogout);

    return () => {
      window.removeEventListener('storage', refreshUserData);
      window.removeEventListener('document-deleted', handleDocDeleted);
      window.removeEventListener('auth-logout', handleAuthLogout);
      if (typeof unsubscribeCloud === 'function') unsubscribeCloud();
      if (typeof unsubscribeAppCloud === 'function') unsubscribeAppCloud();
    };
  }, [user.email]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileUpload = async (docKey, file, docLabel) => {
    if (isRegistrationClosed && !isFinalist) {
      triggerAlert('Pendaftaran telah resmi ditutup pada 25 Oktober 2026 pukul 23:59 WIB. Pengunggahan berkas baru tidak lagi diizinkan.', 'danger');
      return;
    }
    if (!file) return;
    setLoadingDocKey(`uploading-${docKey}`);
    setSaveNotice(`Mengunggah berkas ${file.name}...`);
    try {
      const docData = await DriveStorage.uploadFile(file, {
        applicantName: formData.namaLengkap,
        applicantNim: formData.nim,
        applicantEmail: user.email,
        docKey,
        docLabel
      });

      setFormData(prev => ({
        ...prev,
        [docKey]: docData,
        berkas: { ...(prev.berkas || {}), [docKey]: docData }
      }));
      await DriveStorage.saveDocument(user.email, docKey, docData);
      setSaveNotice(`Berkas ${file.name} berhasil disimpan.`);
      triggerAlert(`Berkas ${docLabel} berhasil disimpan.`, 'success');
    } catch (err) {
      const errMsg = 'Kendala unggah berkas: ' + (err.message || 'Gagal menyimpan dokumen.');
      setSaveNotice({ type: 'error', message: errMsg });
      triggerAlert(errMsg, 'danger');
    } finally {
      setLoadingDocKey(null);
      setTimeout(() => setSaveNotice(''), 4500);
    }
  };

  const handleRemoveFile = async (docKey) => {
    if (isRegistrationClosed && !isFinalist) {
      triggerAlert('Pendaftaran telah resmi ditutup. Berkas yang sudah dikirimkan tidak dapat dihapus.', 'danger');
      return;
    }
    const docData = normalizeDocument(formData[docKey]);
    setLoadingDocKey(`deleting-${docKey}`);
    setSaveNotice('Menghapus berkas...');
    try {
      setFormData(prev => {
        const next = { ...prev };
        next[docKey] = '';
        if (next.berkas) {
          next.berkas = { ...next.berkas };
          delete next.berkas[docKey];
        }
        return next;
      });
      await DriveStorage.deleteDocument(user.email, docKey, docData?.driveId);
      setSaveNotice('Berkas berhasil dihapus.');
      triggerAlert('Berkas berhasil dihapus.', 'success');
    } catch (err) {
      triggerAlert('Gagal menghapus berkas: ' + (err.message || 'Terjadi kendala'), 'danger');
    } finally {
      setLoadingDocKey(null);
      setTimeout(() => setSaveNotice(''), 3000);
    }
  };

  const handleSaveDraft = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (isRegistrationClosed && !isFinalist) {
      triggerAlert('Pendaftaran telah resmi ditutup pada 25 Oktober 2026 pukul 23:59 WIB. Perubahan draf tidak dapat disimpan.', 'danger');
      return;
    }
    setIsSavingDraft(true);
    setSaveNotice('Menyimpan draf formulir dan berkas...');
    try {
      const users = Auth.getUsers();
      const idx = users.findIndex((u) => u.email.toLowerCase() === user.email.toLowerCase());
      const existing = DB.getAll().find(i => (i.email || '').toLowerCase() === user.email.toLowerCase());

      const cleanForm = { ...formData };
      delete cleanForm.selectionStage;
      delete cleanForm.selectionMessage;
      delete cleanForm.accountStatus;
      delete cleanForm.status;

      // Keep only active uploaded documents, never revive deleted documents
      cleanForm.berkas = {};
      if (formData.fotoProfil) {
        cleanForm.fotoProfil = formData.fotoProfil;
      }
      DOSSIER_DOCUMENTS.forEach(d => {
        const val = cleanForm[d.key];
        if (val && val !== '' && val !== '-' && val !== 'null') {
          cleanForm.berkas[d.key] = val;
        } else {
          cleanForm[d.key] = '';
        }
      });

      if (idx !== -1) {
        users[idx] = { 
          ...users[idx], 
          ...cleanForm,
          updatedAt: new Date().toISOString()
        };
        DOSSIER_DOCUMENTS.forEach(d => {
          if (!cleanForm[d.key]) {
            users[idx][d.key] = '';
            if (users[idx].berkas) delete users[idx].berkas[d.key];
          }
        });
        Auth.saveUsers(users, users[idx]);
        setCurrentUser(users[idx]);
      }

      // Sync immediately to DB so Admin sees semester and all draft updates right away
      if (existing) {
        let updatedItem = null;
        const allDb = DB.getAll().map(i => {
          if ((i.email || '').toLowerCase() === user.email.toLowerCase()) {
            updatedItem = {
              ...i,
              ...cleanForm,
              semester: formData.semester,
              prodi: formData.jurusan || formData.fakultas,
              updatedAt: new Date().toISOString()
            };
            DOSSIER_DOCUMENTS.forEach(d => {
              if (!cleanForm[d.key]) {
                updatedItem[d.key] = '';
                if (updatedItem.berkas) delete updatedItem.berkas[d.key];
              }
            });
            return updatedItem;
          }
          return i;
        });
        DB.save(allDb, updatedItem);
      } else {
        const newItem = {
          ...cleanForm,
          email: user.email,
          semester: formData.semester,
          prodi: formData.jurusan || formData.fakultas,
          status: 'pending',
          selectionStage: 'review',
        };
        DB.add(newItem);
      }

      setSaveNotice('Draf formulir dan dokumen pendaftaran berhasil disimpan.');
      triggerAlert('Draf formulir dan dokumen berhasil disimpan.', 'success');
    } catch (err) {
      triggerAlert('Gagal menyimpan draf: ' + (err.message || 'Terjadi kesalahan'), 'danger');
    } finally {
      setIsSavingDraft(false);
      setTimeout(() => setSaveNotice(''), 3500);
    }
  };

  const handleSubmitApplication = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (isRegistrationClosed && !isFinalist) {
      triggerAlert('Pendaftaran telah resmi ditutup pada 25 Oktober 2026 pukul 23:59 WIB. Terima kasih atas partisipasi Anda, seluruh berkas yang telah dikirimkan sedang dalam proses verifikasi Panitia Seleksi.', 'danger');
      return;
    }
    if (!formData.ipk) {
      triggerAlert('Mohon lengkapi data nilai IPK sebelum mengirim pendaftaran.', 'danger');
      return;
    }

    // Validasi 10 Dokumen
    const isSem1 = String(formData.semester || '').trim() === '1';
    const missingDocs = DOSSIER_DOCUMENTS.filter(doc => {
      if (doc.required && !formData[doc.key]) return true;
      if (doc.id === 'buktiDiterima' && isSem1 && !formData[doc.key]) return true;
      return false;
    });

    if (missingDocs.length > 0) {
      triggerAlert(
        `Mohon lengkapi ${missingDocs.length} berkas wajib berikut: ${missingDocs.map(d => d.label).join(', ')}.`,
        'danger'
      );
      return;
    }

    setIsSubmitting(true);
    setSaveNotice('Mengirim pendaftaran dan berkas persyaratan...');
    try {
      const users = Auth.getUsers();
      const idx = users.findIndex((u) => u.email.toLowerCase() === user.email.toLowerCase());
      const existing = DB.getAll().find(i => (i.email || '').toLowerCase() === user.email.toLowerCase());

      const cleanForm = { ...formData };
      delete cleanForm.selectionStage;
      delete cleanForm.selectionMessage;
      delete cleanForm.accountStatus;
      delete cleanForm.status;

      cleanForm.berkas = {};
      if (formData.fotoProfil) {
        cleanForm.fotoProfil = formData.fotoProfil;
      }
      DOSSIER_DOCUMENTS.forEach(d => {
        if (cleanForm[d.key]) {
          cleanForm.berkas[d.key] = cleanForm[d.key];
        } else {
          cleanForm[d.key] = '';
        }
      });

      // Save or update in DB
      let savedAppItem = null;
      if (existing) {
        const allDb = DB.getAll().map(i => {
          if ((i.email || '').toLowerCase() === user.email.toLowerCase()) {
            savedAppItem = {
              ...i,
              ...cleanForm,
              semester: formData.semester,
              prodi: formData.jurusan || formData.fakultas,
              status: 'pending',
              selectionStage: 'review',
              selectionMessage: '',
              berkasSubmitted: true,
              updatedAt: new Date().toISOString()
            };
            return savedAppItem;
          }
          return i;
        });
        DB.save(allDb, savedAppItem);
      } else {
        savedAppItem = {
          ...cleanForm,
          email: user.email,
          semester: formData.semester,
          prodi: formData.jurusan || formData.fakultas,
          status: 'pending',
          selectionStage: 'review',
          selectionMessage: '',
          berkasSubmitted: true,
        };
        DB.add(savedAppItem);
      }

      // Update user status in Auth
      if (idx !== -1) {
        users[idx] = { 
          ...users[idx], 
          ...cleanForm, 
          semester: formData.semester,
          berkasSubmitted: true, 
          selectionStage: 'review',
          selectionMessage: '',
          status: 'Menunggu Review',
          updatedAt: new Date().toISOString()
        };
        Auth.saveUsers(users, users[idx]);
        setCurrentUser(users[idx]);
      }

      setIsSubmitted(true);
      setSaveNotice('Pendaftaran Duta Kampus dan 10 berkas dokumen persyaratan berhasil dikirimkan.');
      triggerAlert('Pendaftaran dan seluruh berkas berhasil dikirim untuk verifikasi Panitia Seleksi.', 'success');
      setActiveTab('riwayat');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      triggerAlert('Gagal mengirim pendaftaran: ' + (err.message || 'Terjadi kendala'), 'danger');
    } finally {
      setIsSubmitting(false);
      setTimeout(() => setSaveNotice(''), 4000);
    }
  };

  const dossierStatus = evaluateDossierCompleteness(formData);
  const selectionStage = currentUser.selectionStage || (isSubmitted ? 'review' : 'none');
  const selectionMessage = currentUser.selectionMessage;
  const finalistStatus = currentUser.finalistStatus || formData.finalistStatus || (currentUser.isFinalist || formData.isFinalist ? 'finalis' : 'belum');
  const isFinalist = (finalistStatus === 'finalis');
  const isNotFinalist = (finalistStatus === 'tidak_lolos');
  // Khusus peserta berstatus Finalis: akses pengisian/revisi seluruh berkas dibuka penuh
  const isFormLocked = isRegistrationClosed && !isFinalist;

  return (
    <div className="user-dashboard-container">
      {/* SIDEBAR (Desktop) */}
      <aside 
        className="user-dashboard-sidebar"
        style={{
          width: '248px',
          minWidth: '248px',
          height: '100vh',
          maxHeight: '100vh',
          overflowY: 'auto',
          position: 'sticky',
          top: 0,
          left: 0,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          flexShrink: 0,
          background: '#ffffff',
          borderRight: '1px solid #e2e8f0',
          boxShadow: '2px 0 12px rgba(15, 23, 42, 0.04)',
          zIndex: 40
        }}
      >
        {/* Brand Header */}
        <div>
          <div
            style={{
              padding: '1.25rem 1.25rem',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              gap: '0.85rem',
              background: '#ffffff'
            }}
          >
            <div style={{
              padding: '2px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #0091ff, #38bdf8)',
              boxShadow: '0 2px 8px rgba(0, 145, 255, 0.2)',
              flexShrink: 0
            }}>
              <Image
                src="/assets/logo-circle.png"
                alt="Logo UIN Siber Cirebon"
                width={38}
                height={38}
                style={{ borderRadius: '50%', display: 'block' }}
              />
            </div>
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontSize: '0.95rem', fontWeight: 800, letterSpacing: '-0.2px', color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                Portal Peserta
              </div>
              <div style={{ fontSize: '0.72rem', color: '#0284c7', fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase' }}>
                Duta Kampus 2026
              </div>
            </div>
          </div>

          {/* Navigation Section */}
          <div style={{ padding: '0.85rem 0.75rem 0.25rem' }}>
            <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.8px', padding: '0 0.5rem 0.4rem' }}>
              Menu Utama
            </div>
          </div>

          <nav style={{ padding: '0 0.75rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <button
              type="button"
              onClick={() => setActiveTab('beranda')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                width: '100%',
                padding: '0.7rem 0.85rem',
                borderRadius: '12px',
                border: activeTab === 'beranda' ? '1px solid #bfdbfe' : '1px solid transparent',
                background: activeTab === 'beranda' ? '#eff6ff' : 'transparent',
                color: activeTab === 'beranda' ? '#0284c7' : '#475569',
                fontWeight: activeTab === 'beranda' ? 700 : 600,
                fontSize: '0.85rem',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.15s ease'
              }}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: activeTab === 'beranda' ? '#0284c7' : '#64748b', flexShrink: 0 }}><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
              <span>Beranda</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('pendaftaran')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                width: '100%',
                padding: '0.7rem 0.85rem',
                borderRadius: '12px',
                border: activeTab === 'pendaftaran' ? '1px solid #bfdbfe' : '1px solid transparent',
                background: activeTab === 'pendaftaran' ? '#eff6ff' : 'transparent',
                color: activeTab === 'pendaftaran' ? '#0284c7' : '#475569',
                fontWeight: activeTab === 'pendaftaran' ? 700 : 600,
                fontSize: '0.85rem',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.15s ease'
              }}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: activeTab === 'pendaftaran' ? '#0284c7' : '#64748b', flexShrink: 0 }}>
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                <circle cx="12" cy="7" r="4"/>
              </svg>
              <span style={{ flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Profil & Berkas</span>
              {dossierStatus.isComplete ? (
                <span style={{ marginLeft: 'auto', background: '#dcfce7', color: '#15803d', fontSize: '0.65rem', padding: '2px 7px', borderRadius: '4px', fontWeight: 700, border: '1px solid #86efac' }}>
                  Lengkap
                </span>
              ) : (
                <span style={{ marginLeft: 'auto', background: '#fef3c7', color: '#b45309', fontSize: '0.65rem', padding: '2px 7px', borderRadius: '4px', fontWeight: 700, border: '1px solid #fcd34d' }}>
                  {dossierStatus.completedDocs}/{dossierStatus.totalDocs}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('riwayat')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                width: '100%',
                padding: '0.7rem 0.85rem',
                borderRadius: '12px',
                border: activeTab === 'riwayat' ? '1px solid #bfdbfe' : '1px solid transparent',
                background: activeTab === 'riwayat' ? '#eff6ff' : 'transparent',
                color: activeTab === 'riwayat' ? '#0284c7' : '#475569',
                fontWeight: activeTab === 'riwayat' ? 700 : 600,
                fontSize: '0.85rem',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.15s ease'
              }}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: activeTab === 'riwayat' ? '#0284c7' : '#64748b', flexShrink: 0 }}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              <span style={{ flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Riwayat Seleksi</span>
              {isFinalist ? (
                <span style={{ marginLeft: 'auto', background: '#0091ff', color: '#ffffff', fontSize: '0.65rem', padding: '2px 8px', borderRadius: '4px', fontWeight: 700 }}>
                  Finalis
                </span>
              ) : selectionStage === 'lolos' ? (
                <span style={{ marginLeft: 'auto', background: '#dcfce7', color: '#15803d', fontSize: '0.65rem', padding: '2px 7px', borderRadius: '4px', fontWeight: 700, border: '1px solid #86efac' }}>
                  Lolos
                </span>
              ) : null}
            </button>

            <div style={{ marginTop: '0.75rem', marginBottom: '0.25rem' }}>
              <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.8px', padding: '0 0.5rem 0.4rem' }}>
                Keamanan
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('pengaturan')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                width: '100%',
                padding: '0.7rem 0.85rem',
                borderRadius: '12px',
                border: activeTab === 'pengaturan' ? '1px solid #bfdbfe' : '1px solid transparent',
                background: activeTab === 'pengaturan' ? '#eff6ff' : 'transparent',
                color: activeTab === 'pengaturan' ? '#0284c7' : '#475569',
                fontWeight: activeTab === 'pengaturan' ? 700 : 600,
                fontSize: '0.85rem',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.15s ease'
              }}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: activeTab === 'pengaturan' ? '#0284c7' : '#64748b', flexShrink: 0 }}><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              <span>Email & Sandi</span>
            </button>
          </nav>
        </div>

        {/* User Card & Logout (Sidebar Footer) */}
        <div style={{ padding: '0.875rem 0.75rem', borderTop: '1px solid #e2e8f0', background: '#f8fafc' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #0091ff, #0284c7)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: '0.85rem',
                boxShadow: '0 2px 6px rgba(0, 145, 255, 0.25)',
                flexShrink: 0
              }}
            >
              {(formData.namaLengkap || user.namaLengkap || user.fullName || user.name || user.email || 'P').charAt(0).toUpperCase()}
            </div>
            <div style={{ overflow: 'hidden', flex: 1 }}>
              <div style={{ fontSize: '0.825rem', fontWeight: 700, color: '#0f172a', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                {formData.namaLengkap || user.namaLengkap || user.fullName || user.name || user.email || 'Peserta'}
              </div>
              <div style={{ fontSize: '0.7rem', color: '#64748b', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                {user.email}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            style={{
              width: '100%',
              padding: '0.55rem',
              borderRadius: '8px',
              border: '1px solid #fecaca',
              background: '#fef2f2',
              color: '#dc2626',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              transition: 'all 0.15s ease'
            }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
            Keluar Akun
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <div className="user-dashboard-main" style={{ background: '#f4f7fb', minHeight: '100vh' }}>
        {/* DESKTOP TOPBAR */}
        <header
          className="user-dashboard-desktop-header"
          style={{
            background: '#ffffff',
            borderBottom: '1px solid #e2e8f0',
            padding: '1rem 2.5rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            position: 'sticky',
            top: 0,
            zIndex: 40
          }}
        >
          <div>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
              {activeTab === 'beranda' && 'Beranda'}
              {activeTab === 'pendaftaran' && 'Profil & Berkas'}
              {activeTab === 'riwayat' && 'Riwayat & Linimasa'}
              {activeTab === 'pengaturan' && 'Keamanan Akun (Email & Kata Sandi)'}
            </h2>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            {/* Live Document Completeness Pill */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '6px 14px',
                borderRadius: '8px',
                background: dossierStatus.bg,
                border: `1px solid ${dossierStatus.border}`,
                fontSize: '0.8rem',
                fontWeight: 700,
                color: dossierStatus.color
              }}
            >
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: dossierStatus.color }} />
              <span>Kelengkapan Berkas: {dossierStatus.percent}%</span>
            </div>

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: '8px',
                background: '#f0fdf4',
                border: '1px solid #bbf7d0',
                fontSize: '0.78rem',
                fontWeight: 700,
                color: '#15803d'
              }}
            >
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#16a34a' }} />
              Akun Aktif
            </div>
          </div>
        </header>

        {/* MOBILE TOPBAR */}
        <div className="user-dashboard-mobile-header">
          <Link
            href="/"
            title="Ke Halaman Publik"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', textDecoration: 'none', minWidth: 0 }}
          >
            <Image
              src="/assets/logo-circle.png"
              alt="Logo"
              width={26}
              height={26}
              style={{ borderRadius: '50%', flexShrink: 0 }}
            />
            <span style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.2px', whiteSpace: 'nowrap' }}>
              PADUKA <span style={{ color: '#cbd5e1', fontWeight: 400 }}>|</span> <span style={{ color: '#475569', fontWeight: 700 }}>dutauinssc</span>
            </span>
          </Link>

          <button
            type="button"
            onClick={onLogout}
            style={{
              background: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#dc2626',
              height: '30px',
              minHeight: '30px',
              padding: '0 0.7rem',
              borderRadius: '8px',
              fontSize: '0.72rem',
              fontWeight: 700,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              flexShrink: 0
            }}
          >
            Keluar
          </button>
        </div>

        {/* MOBILE SECTION TITLE */}
        <div className="mobile-only" style={{ padding: '0.85rem 1rem 0', color: '#0f172a' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0, color: '#0f172a' }}>
            {activeTab === 'beranda' && 'Beranda Peserta'}
            {activeTab === 'pendaftaran' && 'Profil & Berkas'}
            {activeTab === 'riwayat' && 'Riwayat & Linimasa'}
            {activeTab === 'pengaturan' && 'Email & Sandi'}
          </h2>
        </div>

        {/* TOAST / NOTICE */}
        {saveNotice && (() => {
          const isErr = typeof saveNotice === 'object' 
            ? (saveNotice.type === 'error' || saveNotice.type === 'danger')
            : (saveNotice.toLowerCase().includes('gagal') || saveNotice.toLowerCase().includes('kendala'));
          const noticeMsg = typeof saveNotice === 'object' ? saveNotice.message : saveNotice;

          return (
            <div
              style={{
                position: 'fixed',
                top: '1.25rem',
                right: '1.25rem',
                zIndex: 9999,
                background: '#ffffff',
                color: '#0f172a',
                border: '1px solid #e2e8f0',
                padding: '0.9rem 1.35rem',
                borderRadius: '12px',
                boxShadow: '0 10px 30px rgba(15, 23, 42, 0.12)',
                borderLeft: `4px solid ${isErr ? '#dc2626' : '#0091ff'}`,
                fontSize: '0.86rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.65rem',
                maxWidth: '440px',
                lineHeight: 1.45
              }}
            >
              {isErr ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2.5" style={{ flexShrink: 0 }}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2.5" style={{ flexShrink: 0 }}><polyline points="20 6 9 17 4 12"/></svg>
              )}
              <span style={{ fontWeight: 500 }}>{noticeMsg}</span>
            </div>
          );
        })()}

        {/* TAB CONTENTS (FULL WIDTH ON DESKTOP, COMFORTABLE ON HP) */}
        <main className="user-dashboard-content-main" style={{ padding: '1.75rem 2.5rem', flex: 1, width: '100%', boxSizing: 'border-box' }}>
          {/* TAB 1: BERANDA */}
          {activeTab === 'beranda' && (
            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
              
              {/* STATUS KELULUSAN BERKAS (TANDA HIJAU JIKA DITERIMA) */}
              {selectionStage === 'lolos' && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                  background: '#f0fdf4',
                  border: '1.5px solid #86efac',
                  borderRadius: '10px',
                  padding: '0.85rem 1.25rem'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <span style={{
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      background: '#16a34a',
                      boxShadow: '0 0 0 3px rgba(34, 197, 94, 0.2)',
                      flexShrink: 0
                    }} />
                    <span style={{ fontWeight: 700, color: '#15803d', fontSize: '0.9rem' }}>
                      Status Kelengkapan: Berkas Diterima
                    </span>
                  </div>
                  <span style={{
                    background: '#15803d',
                    color: '#ffffff',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    padding: '3px 10px',
                    borderRadius: '4px'
                  }}>
                    Berkas Diterima
                  </span>
                </div>
              )}

              {/* STATUS TERPILIH SEBAGAI FINALIS (JIKA STATUS FINALIS ON) */}
              {isFinalist && (
                <div style={{
                  background: '#ffffff',
                  border: '1.5px solid #bfdbfe',
                  borderLeft: '4px solid #0091ff',
                  borderRadius: '14px',
                  padding: '1.5rem 1.75rem',
                  color: '#0f172a',
                  boxShadow: '0 4px 16px rgba(0, 145, 255, 0.08)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
                    <span style={{
                      background: '#eff6ff',
                      color: '#0284c7',
                      border: '1px solid #bfdbfe',
                      fontSize: '0.75rem',
                      fontWeight: 800,
                      padding: '4px 10px',
                      borderRadius: '6px',
                      letterSpacing: '0.4px'
                    }}>
                      FINALIS DUTA KAMPUS 2026
                    </span>
                    <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>
                      UIN Siber Syekh Nurjati Cirebon
                    </span>
                  </div>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.5rem 0' }}>
                    Selamat, {participantName}! Anda Dinyatakan Terpilih Sebagai Finalis
                  </h3>
                  <p style={{ fontSize: '0.9rem', color: '#475569', lineHeight: 1.6, margin: '0 0 1rem 0' }}>
                    Berdasarkan hasil penilaian rangkaian tahapan seleksi Pemilihan Duta Kampus UIN Siber Syekh Nurjati Cirebon 2026, Anda dinyatakan resmi lolos menuju babak Grand Final. Mohon perhatikan undangan jadwal Karantina dan Grand Final di bawah ini.
                  </p>
                  <div className="user-action-stack-mobile" style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    <a
                      href={cmsData?.contacts?.whatsappUrl || 'https://wa.me/6285122927628'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-sm btn-gold"
                      style={{ textDecoration: 'none', padding: '0.5rem 1.1rem', fontSize: '0.82rem', fontWeight: 700, borderRadius: '8px' }}
                    >
                      Hubungi Panitia
                    </a>
                    <button
                      type="button"
                      onClick={() => setActiveTab('pendaftaran')}
                      className="btn btn-sm btn-outline-gold"
                      style={{ padding: '0.5rem 1.1rem', fontSize: '0.82rem', fontWeight: 700, borderRadius: '8px' }}
                    >
                      Kelola Foto Profil Finalis
                    </button>
                  </div>
                </div>
              )}

              {/* UNDANGAN RESMI FINALIS: KARANTINA & GRAND FINAL DUTA KAMPUS 2026 */}
              {isFinalist && (
                <div className="user-invitation-card">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.85rem', paddingBottom: '0.75rem', borderBottom: '1px solid #e2e8f0' }}>
                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      background: '#0091ff',
                      color: '#ffffff',
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      padding: '4px 10px',
                      borderRadius: '6px',
                      letterSpacing: '0.5px',
                      textTransform: 'uppercase'
                    }}>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                      UNDANGAN RESMI FINALIS
                    </span>
                    <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0284c7' }}>
                      Pemilihan Duta Kampus 2026
                    </span>
                  </div>

                  <h3 style={{ fontSize: '1.22rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.5rem 0', lineHeight: 1.35 }}>
                    Undangan Karantina &amp; Grand Final Duta Kampus UIN SSC 2026
                  </h3>
                  <p style={{ fontSize: '0.9rem', color: '#334155', lineHeight: 1.65, margin: '0 0 1.25rem 0' }}>
                    Kepada Yth. Finalis Grand Final <strong>{participantName || greetingName}</strong>, dengan ini kami mengundang dan mengingatkan kembali agar Saudara/i hadir mengikuti rangkaian kegiatan wajib finalis berikut:
                  </p>

                  <div className="user-invitation-grid">
                    <div className="user-invitation-schedule-item">
                      <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#b45309', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '0.35rem' }}>
                        Agenda 1 · Wajib Hadir
                      </div>
                      <h4 style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.45rem 0' }}>
                        Karantina Finalis Duta Kampus
                      </h4>
                      <div style={{ fontSize: '0.86rem', color: '#1e293b', lineHeight: 1.55 }}>
                        <div><strong>Tanggal:</strong> Minggu, 6 Desember 2026</div>
                        <div><strong>Lokasi:</strong> Guest House Syekh Nurjati Cirebon</div>
                      </div>
                      <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.45rem', lineHeight: 1.45 }}>
                        Mohon menyiapkan perlengkapan pribadi karantina serta hadir tepat waktu sesuai arahan panitia.
                      </div>
                    </div>

                    <div className="user-invitation-schedule-item">
                      <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#0284c7', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '0.35rem' }}>
                        Agenda 2 · Malam Puncak Penobatan
                      </div>
                      <h4 style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.45rem 0' }}>
                        Grand Final Duta Kampus 2026
                      </h4>
                      <div style={{ fontSize: '0.86rem', color: '#1e293b', lineHeight: 1.55 }}>
                        <div><strong>Tanggal:</strong> Senin, 7 Desember 2026</div>
                        <div><strong>Pukul:</strong> 08.00 WIB s.d. selesai</div>
                        <div><strong>Lokasi:</strong> Gedung Aula Pascasarjana Lantai 3</div>
                      </div>
                      <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.45rem', lineHeight: 1.45 }}>
                        Diharapkan hadir sebelum pukul 08.00 WIB untuk persiapan registrasi finalis dan acara puncak.
                      </div>
                    </div>
                  </div>

                  <div className="user-action-stack-mobile" style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    <a
                      href={`${cmsData?.contacts?.whatsappUrl || 'https://wa.me/6285122927628'}?text=${encodeURIComponent(`Assalamu'alaikum Panitia Duta Kampus UIN SSC 2026. Saya ${participantName || 'Finalis'} mengonfirmasi kehadiran pada Karantina (6 Desember 2026 di Guest House Syekh Nurjati Cirebon) dan Grand Final (7 Desember 2026 pukul 08.00 WIB di Gedung Aula Pascasarjana Lantai 3).`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-sm btn-gold"
                      style={{ textDecoration: 'none', padding: '0.55rem 1.2rem', fontSize: '0.84rem', fontWeight: 700, borderRadius: '8px' }}
                    >
                      Konfirmasi Kehadiran via WhatsApp
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('riwayat');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="btn btn-sm btn-outline-gold"
                      style={{ padding: '0.55rem 1.1rem', fontSize: '0.84rem', fontWeight: 700, borderRadius: '8px' }}
                    >
                      Lihat Linimasa &amp; Jadwal
                    </button>
                  </div>
                </div>
              )}

              {/* PENGUMUMAN SEMANGAT & FOKUS GRAND FINAL DUTA KAMPUS 2026 */}
              {!isNotFinalist && (
                <div className="user-focus-announcement-card">
                  <div className="user-focus-header">
                    <span className="user-focus-badge">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                      </svg>
                      PESAN SEMANGAT &amp; FOKUS · GRAND FINAL 2026
                    </span>
                    <span className="user-focus-date">
                      7 Desember 2026 · Gedung Pascasarjana Lt. 3
                    </span>
                  </div>

                  <h3 className="user-focus-title">
                    {isFinalist
                      ? `Tetap Tenang, Fokus & Berikan Penampilan Terbaikmu, ${participantName || greetingName}!`
                      : `Semangat Menyambut Puncak Grand Final Duta Kampus 2026, ${participantName || greetingName}!`}
                  </h3>

                  <p className="user-focus-lead">
                    {isFinalist
                      ? 'Perjalanan panjang dan dedikasi yang telah Anda bangun kini sampai di panggung utama Grand Final Pemilihan Duta Kampus UIN Siber Syekh Nurjati Cirebon 2026. Jaga ketenangan hati, luruskan niat, dan tampilkan versi terbaik dirimu dengan penuh percaya diri.'
                      : 'Rangkaian Grand Final Pemilihan Duta Kampus UIN Siber Syekh Nurjati Cirebon 2026 berlangsung pada 7 Desember 2026 di Gedung Pascasarjana Lantai 3. Mari terus jaga semangat, fokus berkarya, dan berkontribusi positif untuk almamater tercinta.'}
                  </p>

                  <div className="user-focus-tips-grid">
                    <div className="user-focus-tip-item">
                      <div className="user-focus-tip-title">1. Atur Napas &amp; Tetap Fokus</div>
                      <div className="user-focus-tip-desc">
                        Jangan biarkan rasa gugup mengambil alih. Tarik napas perlahan, dengarkan pertanyaan juri dengan cermat, dan jawab dengan terstruktur serta tulus.
                      </div>
                    </div>
                    <div className="user-focus-tip-item">
                      <div className="user-focus-tip-title">2. Jaga Kondisi Fisik &amp; Istirahat</div>
                      <div className="user-focus-tip-desc">
                        Pastikan asupan air cukup, istirahat berkualitas, serta perlengkapan dan busana telah disiapkan rapi sebelum menuju Gedung Pascasarjana Lantai 3.
                      </div>
                    </div>
                    <div className="user-focus-tip-item">
                      <div className="user-focus-tip-title">3. Percaya Proses &amp; Doa Terbaik</div>
                      <div className="user-focus-tip-desc">
                        Anda terpilih karena potensi dan karakter unik Anda. Nikmati setiap momen panggung dengan senyuman terbaik dan iringi langkah dengan doa.
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* KARTU KHUSUS FINALIS: FOTO PROFIL UNTUK TAMPILAN PUBLIK */}
              {isFinalist && (
                <div style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '16px',
                  padding: '1.5rem',
                  boxShadow: '0 2px 10px rgba(15, 23, 42, 0.05)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#0091ff' }} />
                      <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#0f172a' }}>
                        Foto Profil Resmi Finalis (Tampilan Publik)
                      </h4>
                    </div>
                    <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>
                      Mendukung Google Drive Link / Upload Foto
                    </span>
                  </div>

                  <p style={{ fontSize: '0.85rem', color: '#475569', lineHeight: 1.6, marginBottom: '1.25rem' }}>
                    Foto ini akan menjadi representasi resmi Anda pada halaman <strong>Profil Duta & Finalis Kampus</strong> yang dapat diakses oleh publik. Anda dapat memasukkan link foto dari Google Drive pribadi Anda, atau mengunggah file foto langsung.
                  </p>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem', alignItems: 'start' }}>
                    {/* Preview Foto */}
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', background: '#f8fafc', padding: '1.25rem', borderRadius: '12px', border: '1px dashed #cbd5e1' }}>
                      <div style={{
                        width: '140px',
                        height: '175px',
                        borderRadius: '10px',
                        overflow: 'hidden',
                        position: 'relative',
                        background: '#e2e8f0',
                        boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
                        {formData.fotoProfil || formData.docFotoLengkap ? (
                          <Image
                            src={typeof formData.fotoProfil === 'object' ? (formData.fotoProfil.url || formData.fotoProfil.previewUrl) : (formData.fotoProfil || (typeof formData.docFotoLengkap === 'object' ? formData.docFotoLengkap.url : formData.docFotoLengkap))}
                            alt="Foto Profil Finalis"
                            fill
                            style={{ objectFit: 'cover' }}
                            fallbackSrc="/assets/logo-circle.png"
                          />
                        ) : (
                          <div style={{ textAlign: 'center', color: '#64748b', padding: '1rem' }}>
                            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ margin: '0 auto 6px' }}><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                            <div style={{ fontSize: '0.72rem' }}>Belum ada foto profil</div>
                          </div>
                        )}
                      </div>
                      <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0f172a', marginTop: '0.75rem' }}>
                        {participantName || 'Finalis Duta Kampus'}
                      </span>
                      <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                        {formData.fakultas || formData.jurusan || 'UIN Siber Cirebon'}
                      </span>
                    </div>

                    {/* Input Link Drive & Upload */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.35rem' }}>
                          Tautan Foto Google Drive (Rekomendasi)
                        </label>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          <input
                            type="url"
                            placeholder="Contoh: https://drive.google.com/file/d/.../view"
                            value={typeof formData.fotoProfil === 'string' ? formData.fotoProfil : (formData.fotoProfil?.url || '')}
                            onChange={(e) => {
                              const val = e.target.value;
                              setFormData(prev => ({ ...prev, fotoProfil: val }));
                            }}
                            style={{
                              flex: '1 1 180px',
                              minWidth: 0,
                              height: '38px',
                              padding: '0 0.85rem',
                              fontSize: '0.825rem',
                              border: '1.5px solid #cbd5e1', background: '#ffffff', color: '#0f172a',
                              borderRadius: '10px',
                              outline: 'none'
                            }}
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await handleSaveDraft();
                                triggerAlert('Foto profil Google Drive berhasil disimpan dan diperbarui.', 'success');
                              } catch (err) {
                                triggerAlert('Gagal menyimpan foto profil: ' + err.message, 'danger');
                              }
                            }}
                            className="btn btn-sm btn-gold"
                            style={{ whiteSpace: 'nowrap', borderRadius: '10px', height: '38px', minHeight: '38px', padding: '0 1rem' }}
                          >
                            Simpan Link
                          </button>
                        </div>
                        <small style={{ fontSize: '0.72rem', color: '#64748b', display: 'block', marginTop: '4px' }}>
                          *Pastikan akses sharing link Google Drive diatur ke <em>"Anyone with the link / Siapa saja yang memiliki link"</em>.
                        </small>
                      </div>

                      <div style={{ borderTop: '1px dashed #e2e8f0', paddingTop: '0.75rem' }}>
                        <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.35rem' }}>
                          Atau Unggah Langsung File Foto (JPG / PNG):
                        </label>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            try {
                              setLoadingDocKey('uploading-fotoProfil');
                              setSaveNotice('Mengunggah foto profil...');
                              const docData = await DriveStorage.uploadFile(file, {
                                applicantName: formData.namaLengkap,
                                applicantNim: formData.nim,
                                applicantEmail: user.email,
                                docKey: 'fotoProfil',
                                docLabel: 'Foto Profil Finalis'
                              });
                              setFormData(prev => ({ ...prev, fotoProfil: docData }));
                              await DriveStorage.saveDocument(user.email, 'fotoProfil', docData);
                              triggerAlert('Foto profil berhasil diunggah dan disimpan.', 'success');
                            } catch (err) {
                              triggerAlert('Gagal mengunggah foto profil: ' + err.message, 'danger');
                            } finally {
                              setLoadingDocKey(null);
                              setTimeout(() => setSaveNotice(''), 3000);
                            }
                          }}
                          style={{
                            fontSize: '0.8rem',
                            color: '#475569',
                            width: '100%'
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STATUS TIDAK LOLOS KE FINAL (JIKA DITETAPKAN TIDAK LOLOS FINAL) */}
              {isNotFinalist && (
                <div style={{
                  background: 'rgba(239, 68, 68, 0.12)',
                  border: '1.5px solid rgba(239, 68, 68, 0.35)',
                  borderRadius: '12px',
                  padding: '1.25rem 1.5rem',
                  color: '#f87171'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.5rem' }}>
                    <span style={{
                      background: 'rgba(239, 68, 68, 0.2)',
                      color: '#fca5a5',
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      padding: '3px 8px',
                      borderRadius: '4px'
                    }}>
                      HASIL SELEKSI FINALIS
                    </span>
                    <span style={{ fontSize: '0.75rem', color: '#fca5a5' }}>
                      UIN Siber Syekh Nurjati Cirebon
                    </span>
                  </div>
                  <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#991b1b', margin: '0 0 0.35rem 0' }}>
                    Pemberitahuan Hasil Seleksi Finalis
                  </h4>
                  <p style={{ fontSize: '0.88rem', color: '#fca5a5', lineHeight: 1.55, margin: 0 }}>
                    Terima kasih atas partisipasi dan dedikasi {participantName} dalam mengikuti rangkaian tahapan seleksi Duta Kampus 2026. Berdasarkan hasil penilaian dewan juri, Anda belum berhasil melangkah ke babak Grand Final. Terus kembangkan potensi dan prestasi terbaik Anda di kampus tercinta.
                  </p>
                </div>
              )}

              {/* NOTIFIKASI KHUSUS AGENDA & PENGUMUMAN PESERTA (HANYA MUNCUL KEPADA PESERTA DENGAN STATUS BERKAS DITERIMA) */}
              {selectionStage === 'lolos' && (() => {
                const lolosAnnouncements = (cmsData?.announcements || []).filter(
                  a => a.active !== false && (a.target === 'peserta' || a.target === 'lolos' || a.target === 'all')
                );
                if (lolosAnnouncements.length === 0) return null;

                const contacts = cmsData?.contacts || {
                  whatsapp: '0851-2292-7628',
                  whatsappUrl: 'https://wa.me/6285122927628',
                  instagram: '@duta_uinssc',
                  instagramUrl: 'https://www.instagram.com/duta_uinssc',
                  tiktok: '@duta.uin.ssc',
                  tiktokUrl: 'https://www.tiktok.com/@duta.uin.ssc',
                  email: 'dutakampus@uinssc.ac.id'
                };

                return lolosAnnouncements.map((ann, aIdx) => {
                  // Personalisasi sapaan dan isi dengan nama peserta
                  let renderedGreeting = ann.greeting 
                    ? ann.greeting.replace(/{nama}|{name}|\[nama\]|\[Nama\]/gi, participantName)
                    : `Halo, ${participantName}!`;

                  if (ann.greeting && !renderedGreeting.toLowerCase().includes(participantName.toLowerCase())) {
                    renderedGreeting = `Halo, ${participantName}! ${renderedGreeting}`;
                  }

                  const renderedTitle = (ann.title || 'Pengumuman Peserta').replace(/{nama}|{name}|\[nama\]|\[Nama\]/gi, participantName);
                  const renderedContent = (ann.content || '').replace(/{nama}|{name}|\[nama\]|\[Nama\]/gi, participantName);

                  const waClean = (ann.contactWa || contacts.whatsapp || '').replace(/\D/g, '').replace(/^0/, '62');
                  const waUrl = waClean ? `https://wa.me/${waClean}` : (contacts.whatsappUrl || 'https://wa.me/6285122927628');

                  return (
                    <div 
                      key={ann.id || aIdx}
                      style={{
                        marginTop: '0.5rem',
                        background: '#ffffff',
                        borderRadius: '12px',
                        border: '1.5px solid #86efac',
                        padding: '1.5rem',
                        boxShadow: '0 2px 10px rgba(22, 163, 74, 0.06)'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.5rem' }}>
                        <h4 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                          {renderedTitle}
                        </h4>
                        <span style={{ fontSize: '0.72rem', background: '#dcfce7', color: '#15803d', border: '1px solid #86efac', padding: '2px 8px', borderRadius: '4px', fontWeight: 700 }}>
                          Pengumuman Peserta
                        </span>
                      </div>

                      <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#15803d', marginBottom: '0.5rem' }}>
                        {renderedGreeting}
                      </div>

                      <p style={{ fontSize: '0.9rem', color: '#334155', lineHeight: 1.6, margin: '0 0 1.25rem 0', whiteSpace: 'pre-line' }}>
                        {renderedContent}
                      </p>

                      {(ann.date || ann.time || ann.location || ann.dressCode) && (
                        <div style={{ background: '#f0fdf4', borderRadius: '12px', padding: '1.25rem', border: '1px solid #bbf7d0', marginBottom: '1.25rem' }}>
                          <div style={{ fontWeight: 800, color: '#15803d', fontSize: '0.9rem', marginBottom: '0.75rem' }}>
                            Informasi Pelaksanaan yang Perlu Diperhatikan:
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
                            {ann.date && (
                              <div style={{ background: '#ffffff', padding: '0.75rem', borderRadius: '10px', border: '1px solid #bbf7d0' }}>
                                <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: '#15803d', fontWeight: 700 }}>Hari & Tanggal</div>
                                <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#0f172a', marginTop: '2px' }}>{ann.date}</div>
                              </div>
                            )}
                            {ann.time && (
                              <div style={{ background: '#ffffff', padding: '0.75rem', borderRadius: '10px', border: '1px solid #bbf7d0' }}>
                                <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: '#15803d', fontWeight: 700 }}>Waktu</div>
                                <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#0f172a', marginTop: '2px' }}>{ann.time}</div>
                              </div>
                            )}
                            {ann.location && (
                              <div style={{ background: '#ffffff', padding: '0.75rem', borderRadius: '10px', border: '1px solid #bbf7d0' }}>
                                <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: '#15803d', fontWeight: 700 }}>Tempat / Lokasi</div>
                                <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#0f172a', marginTop: '2px' }}>{ann.location}</div>
                              </div>
                            )}
                            {ann.dressCode && (
                              <div style={{ background: '#ffffff', padding: '0.75rem', borderRadius: '10px', border: '1px solid #bbf7d0' }}>
                                <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: '#15803d', fontWeight: 700 }}>Dress Code</div>
                                <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#0f172a', marginTop: '2px' }}>{ann.dressCode}</div>
                              </div>
                            )}
                          </div>
                          <div style={{ marginTop: '0.85rem', fontSize: '0.825rem', color: '#15803d', fontWeight: 600 }}>
                            Wajib hadir tepat waktu.
                          </div>
                        </div>
                      )}

                      <div style={{ background: '#f8fafc', borderRadius: '12px', padding: '1rem', border: '1px solid #e2e8f0' }}>
                        <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.5rem' }}>
                          Hubungi panitia:
                        </div>
                        <div>
                          <a 
                            href={waUrl} 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="btn btn-sm btn-accent"
                            style={{ textDecoration: 'none', padding: '0.45rem 1rem', fontSize: '0.825rem', fontWeight: 700, borderRadius: '6px', display: 'inline-block' }}
                          >
                            WhatsApp: {ann.contactWa || contacts.whatsapp}
                          </a>
                        </div>
                      </div>
                    </div>
                  );
                });
              })()}

              {selectionStage === 'tidak_lolos' && (
                <div className="announcement-card announcement-card-tidak-lolos">
                  <h3 className="announcement-title announcement-title-tidak-lolos">
                    Pemberitahuan Hasil Penilaian Seleksi Berkas Administrasi
                  </h3>

                  <p className="announcement-desc announcement-desc-tidak-lolos">
                    {selectionMessage || DEFAULT_MESSAGES.tidak_lolos}
                  </p>

                  <div className="announcement-steps-box announcement-steps-box-tidak-lolos">
                    <div className="announcement-steps-header announcement-steps-header-tidak-lolos">
                      <span>Apresiasi & Informasi Kampus:</span>
                    </div>
                    <div className="announcement-steps-list">
                      <div className="announcement-step-item announcement-step-item-tidak-lolos">
                        <span className="announcement-step-num announcement-step-num-tidak-lolos">1</span>
                        <span>Apresiasi setinggi-tingginya atas antusiasme dan partisipasi aktif Anda dalam seleksi Duta Kampus 2026.</span>
                      </div>
                      <div className="announcement-step-item announcement-step-item-tidak-lolos">
                        <span className="announcement-step-num announcement-step-num-tidak-lolos">2</span>
                        <span>Terus asah potensi kepemimpinan dan dedikasi akademik melalui berbagai organisasi di lingkungan kampus.</span>
                      </div>
                      <div className="announcement-step-item announcement-step-item-tidak-lolos">
                        <span className="announcement-step-num announcement-step-num-tidak-lolos">3</span>
                        <span>Tetap pantau portal kegiatan UIN Siber Syekh Nurjati Cirebon untuk kesempatan dan program institusi berikutnya.</span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveTab('riwayat')}
                    className="btn btn-outline-gold announcement-btn"
                    style={{ borderRadius: '4px' }}
                  >
                    <span>Cek Riwayat Dokumen</span>
                  </button>
                </div>
              )}

              {/* === PENGINGAT BATAS WAKTU & KELENGKAPAN BERKAS (OFFICIAL WARNING STYLE ATAU KARTU PENUTUPAN) === */}
              {isRegistrationClosed ? (
                <div className="user-warning-card user-closed-card" style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderLeft: '4px solid #f59e0b',
                  borderRadius: '16px',
                  padding: '1.5rem',
                  boxShadow: '0 2px 10px rgba(15, 23, 42, 0.05)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.85rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.75rem' }}>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#dc2626' }}>
                      Pendaftaran Ditutup
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>
                      25 Oktober 2026 · 23:59 WIB
                    </div>
                  </div>

                  <div style={{ marginBottom: '1.25rem' }}>
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.4rem', lineHeight: 1.35 }}>
                      Terima Kasih, {greetingName}
                    </h3>
                    <p style={{ margin: 0, fontSize: '0.88rem', color: '#475569', lineHeight: 1.6, maxWidth: '880px' }}>
                      Pendaftaran telah ditutup. Terima kasih {participantName ? `${participantName} ` : ''}dan seluruh {applicantCount} calon duta yang telah mendaftar. Seluruh berkas Anda sudah tersimpan dan saat ini panitia sedang memeriksa kelengkapan berkas untuk tahap berikutnya.
                    </p>
                  </div>

                  {/* Ringkasan Status Berkas Peserta */}
                  <div style={{
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    borderRadius: '12px',
                    padding: '1rem 1.25rem',
                    marginBottom: '1.25rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '0.75rem'
                  }}>
                    <div>
                      <div style={{ fontSize: '0.8rem', color: '#475569', marginBottom: '2px' }}>
                        Status Berkas Anda Saat Penutupan:
                      </div>
                      <div style={{ fontSize: '0.95rem', fontWeight: 700, color: dossierStatus.isComplete ? '#15803d' : '#b45309' }}>
                        {dossierStatus.filledCount} dari {dossierStatus.totalCount} berkas terunggah ({dossierStatus.percent}%) · {isSubmitted ? 'Telah Diterima Panitia' : 'Tersimpan di Sistem'}
                      </div>
                    </div>

                    <div style={{ fontSize: '0.825rem', color: '#475569' }}>
                      {dossierStatus.isComplete 
                        ? 'Dokumen persyaratan Anda telah lengkap untuk dinilai dalam seleksi administrasi.' 
                        : 'Catatan: Berkas yang telah terunggah akan dinilai kelayakannya oleh dewan juri.'}
                    </div>
                  </div>

                  <div className="user-action-stack-mobile" style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('pendaftaran');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="btn btn-gold btn-sm"
                      style={{ padding: '0.6rem 1.25rem', borderRadius: '12px', fontWeight: 600 }}
                    >
                      Lihat Berkas Saya
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('riwayat');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="btn btn-outline-gold btn-sm"
                      style={{ padding: '0.6rem 1.25rem', borderRadius: '12px', fontWeight: 600 }}
                    >
                      Lihat Linimasa & Hasil Seleksi
                    </button>
                  </div>
                </div>
              ) : (
                <div className="user-warning-card">
                  {/* Official Warning Header Bar */}
                  <div className="user-warning-top-bar">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span className="user-warning-badge">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                          <line x1="12" y1="9" x2="12" y2="13"/>
                          <line x1="12" y1="17" x2="12.01" y2="17"/>
                        </svg>
                        PERINGATAN
                      </span>
                      <span className="user-warning-subtitle">
                        Batas Akhir Kelengkapan Berkas
                      </span>
                    </div>
                    <div className="user-warning-deadline">
                      Penutupan: 25 Oktober 2026 · 23:59 WIB
                    </div>
                  </div>

                  <div className="user-warning-body">
                    {/* Warning Header with clean alert icon */}
                    <div className="user-warning-header-left">
                      <div className="user-warning-icon">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                          <line x1="12" y1="9" x2="12" y2="13"/>
                          <line x1="12" y1="17" x2="12.01" y2="17"/>
                        </svg>
                      </div>

                      <div>
                        <h3 className="user-warning-title">
                          {dossierStatus.isComplete
                            ? 'Berkas Persyaratan Anda Telah Lengkap'
                            : `Peringatan: ${dossierStatus.missingFields.length} Berkas Persyaratan Belum Diunggah`}
                        </h3>
                        <div className="user-warning-desc">
                          {dossierStatus.isComplete
                            ? 'Seluruh dokumen persyaratan esensial telah berhasil tersimpan di sistem. Pastikan keabsahan seluruh dokumen sebelum verifikasi panitia ditutup.'
                            : 'Segera unggah seluruh berkas yang diperlukan. Akun yang belum melengkapi berkas hingga batas waktu penutupan tidak dapat diproses dalam seleksi administrasi.'}
                        </div>
                      </div>
                    </div>

                    {/* Clean Digital Countdown Tiles */}
                    <div className="user-warning-timer-box">
                      <div className="user-warning-timer-label">
                        Sisa Waktu Penutupan
                      </div>
                      <div className="user-warning-timer-tiles">
                        {[
                          { label: 'Hari', val: countdown.d },
                          { label: 'Jam', val: countdown.h },
                          { label: 'Menit', val: countdown.m },
                          { label: 'Detik', val: countdown.s }
                        ].map((item, idx) => (
                          <React.Fragment key={item.label}>
                            <div className="user-warning-timer-tile">
                              <div className="user-warning-tile-digit">
                                {String(item.val).padStart(2, '0')}
                              </div>
                              <div className="user-warning-tile-label">
                                {item.label}
                              </div>
                            </div>
                            {idx < 3 && (
                              <span className="user-warning-tile-colon">:</span>
                            )}
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Progress bar & missing documents alert callout */}
                  <div className="user-warning-progress-box">
                    <div className="user-warning-progress-head">
                      <span className="user-warning-progress-title">
                        Status Kelengkapan Dokumen
                      </span>
                      <span style={{ fontSize: '0.825rem', fontWeight: 700, color: dossierStatus.isComplete ? '#16a34a' : '#b45309' }}>
                        {dossierStatus.filledCount} dari {dossierStatus.totalCount} berkas ({dossierStatus.percent}%)
                      </span>
                    </div>

                    <div className="user-warning-track">
                      <div
                        className="user-warning-fill"
                        style={{
                          width: `${dossierStatus.percent}%`,
                          background: dossierStatus.isComplete ? '#16a34a' : '#d97706',
                        }}
                      />
                    </div>

                    {dossierStatus.isComplete ? (
                      <div className="user-warning-complete-note">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                        Seluruh berkas persyaratan telah lengkap terunggah di sistem.
                      </div>
                    ) : (
                      <div className="user-warning-missing-section">
                        <div className="user-warning-missing-title">
                          Dokumen yang belum diunggah ({dossierStatus.missingFields.length} dokumen):
                        </div>
                        <div className="user-warning-tags">
                          {dossierStatus.missingFields.map((field) => {
                            const label = typeof field === 'object' ? field.label : field;
                            return (
                              <span key={label} className="user-warning-tag-item">
                                • {label}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="user-warning-actions">
                    {!isSubmitted ? (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('pendaftaran');
                          window.scrollTo({ top: 350, behavior: 'smooth' });
                        }}
                        className="btn btn-gold btn-sm user-warning-btn-primary"
                      >
                        Lengkapi Berkas Sekarang →
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('riwayat');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="btn btn-gold btn-sm user-warning-btn-primary"
                      >
                        Lihat Berkas Saya
                      </button>
                    )}

                    <a
                      href="https://drive.google.com/drive/folders/1WQUTBWazFp6GbT4r4wjIKTD6HNGKrgoH"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-outline-gold btn-sm user-warning-btn-secondary"
                    >
                      Unduh Booklet Panduan
                    </a>
                  </div>
                </div>
              )}

              {/* Card 1: Lengkapi Dokumen */}
              <div className="user-dashboard-card">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span
                      style={{
                        background: '#dcfce7',
                        color: '#15803d',
                        border: '1px solid #86efac',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        padding: '3px 10px',
                        borderRadius: '6px'
                      }}
                    >
                      Akun Terverifikasi
                    </span>

                    <span
                      style={{
                        background: dossierStatus.bg,
                        color: dossierStatus.color,
                        border: `1px solid ${dossierStatus.border}`,
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        padding: '3px 10px',
                        borderRadius: '6px'
                      }}
                    >
                      {dossierStatus.statusLabel}
                    </span>
                  </div>

                  <div style={{ fontSize: '0.8rem', color: '#475569' }}>
                    Terkumpul: <strong>{dossierStatus.filledCount} dari {dossierStatus.totalCount} komponen</strong>
                  </div>
                </div>

                <h3 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.5rem' }}>
                  Lengkapi dokumen sebelum mendaftar.
                </h3>
                <p style={{ fontSize: '0.925rem', color: '#475569', lineHeight: 1.6, margin: '0 0 1.5rem', maxWidth: '850px' }}>
                  Profil dan dokumen wajib dilengkapi untuk melanjutkan pendaftaran duta kampus. Isi data diri anda agar kami dapat menilai sesuai ketentuan dan persyaratan duta. Jika sudah lengkap, silakan lanjutkan ke tahap pendaftaran.
                </p>

                {/* Progress track */}
                <div style={{ background: '#e2e8f0', borderRadius: '6px', height: '8px', overflow: 'hidden', marginBottom: '1.5rem', maxWidth: '600px' }}>
                  <div
                    style={{
                      height: '100%',
                      width: `${dossierStatus.percent}%`,
                      background: dossierStatus.isComplete ? '#16a34a' : '#0091ff',
                      borderRadius: '6px',
                      transition: 'width 0.4s ease'
                    }}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab('pendaftaran')}
                  className="btn btn-gold"
                  style={{
                    padding: '0.85rem 1.75rem',
                    borderRadius: '12px',
                    fontSize: '0.925rem',
                    fontWeight: 600
                  }}
                >
                  {isSubmitted ? 'Lihat / Perbarui Berkas' : (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      <span>Lengkapi Profil Sekarang</span>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                    </span>
                  )}
                </button>
              </div>

              {/* Card 2: Program Duta Kampus */}
              <div className="user-dashboard-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1.25rem' }}>
                  <div style={{ flex: 1, minWidth: '0' }}>
                    <div style={{ fontSize: '0.78rem', color: '#0284c7', fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase', marginBottom: '0.35rem' }}>
                      Program Resmi Universitas
                    </div>
                    <h3 style={{ fontSize: '1.35rem', fontWeight: 700, color: '#0f172a', margin: '0 0 0.5rem' }}>
                      Program Duta Kampus UIN Siber Syekh Nurjati Cirebon 2026
                    </h3>
                    <p style={{ fontSize: '0.9rem', color: '#475569', lineHeight: 1.6, margin: 0, maxWidth: '850px' }}>
                      Program pencarian representasi mahasiswa unggul UIN Siber Syekh Nurjati Cirebon angkatan 2026 yang memiliki integritas keilmuan, kepemimpinan, kepribadian santun, dan wawasan keislaman siber.
                    </p>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.825rem', color: '#334155', marginBottom: '0.65rem' }}>
                      Status Pengiriman: <strong style={{ color: isSubmitted ? '#15803d' : '#b45309' }}>{isSubmitted ? 'Telah Dikirimkan' : 'Belum Dikirim'}</strong>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('pendaftaran')}
                      className="btn btn-gold"
                      style={{
                        padding: '0.85rem 1.75rem',
                        borderRadius: '12px',
                        fontSize: '0.9rem',
                        fontWeight: 600
                      }}
                    >
                      {isSubmitted ? 'Tinjau Pendaftaran' : 'Kirim Pendaftaran'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PROFIL & BERKAS */}
          {activeTab === 'pendaftaran' && (
            <div style={{ width: '100%', boxSizing: 'border-box' }}>
              <div style={{ marginBottom: '1.75rem' }}>
                <h3 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', margin: '0' }}>
                  Profil & Berkas Pendaftaran
                </h3>
                <p style={{ fontSize: '0.85rem', color: '#475569', margin: '0.35rem 0 0' }}>
                  Lengkapi data profil identitas, data akademik, dan 10 berkas persyaratan calon duta kampus.
                </p>
              </div>

              {/* Status Bar */}
              <div
                className="registration-status-bar"
                style={{
                  background: isFinalist ? '#f0fdf4' : isRegistrationClosed ? '#fffbeb' : dossierStatus.bg,
                  border: `1.5px solid ${isFinalist ? '#86efac' : isRegistrationClosed ? '#fde68a' : dossierStatus.border}`,
                  padding: '1.25rem 1.5rem',
                  borderRadius: '12px',
                  marginBottom: '1.25rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '1rem'
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, color: isFinalist ? '#15803d' : isRegistrationClosed ? '#92400e' : dossierStatus.color, fontSize: '0.95rem' }}>
                    Status Formulir: {isFinalist ? 'Akses Terbuka — Finalis Duta Kampus 2026' : isRegistrationClosed ? 'Pendaftaran Resmi Ditutup' : `${dossierStatus.statusLabel} (${dossierStatus.percent}%)`}
                  </div>
                  <div style={{ fontSize: '0.825rem', color: isFinalist ? '#166534' : isRegistrationClosed ? '#78350f' : dossierStatus.color, marginTop: '2px' }}>
                    {isFinalist
                      ? `Selamat atas pencapaian Anda sebagai Finalis. Akses pengunggahan dan perbaikan berkas dibuka penuh agar Anda dapat melengkapi atau memperbarui berkas dan profil Anda.`
                      : isRegistrationClosed 
                      ? `Batas akhir pengisian dan pengunggahan berkas telah berakhir pada 25 Oktober 2026 pukul 23:59 WIB. Berkas Anda (${dossierStatus.filledCount} dari ${dossierStatus.totalCount} berkas) telah tersimpan dan sedang dalam proses verifikasi administrasi.`
                      : dossierStatus.isComplete 
                      ? 'Seluruh dokumen persyaratan esensial telah lengkap diisi. Anda dapat mengirimkan pendaftaran.'
                      : `Masih ada ${dossierStatus.missingFields.length} data yang belum dilengkapi: ${dossierStatus.missingFields.join(', ')}.`}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  {isFinalist && (
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, background: '#0091ff', color: '#ffffff', padding: '4px 10px', borderRadius: '6px' }}>
                      Finalis Resmi
                    </span>
                  )}
                  {isSubmitted && (
                    <div style={{ fontSize: '0.825rem', fontWeight: 700, color: '#15803d' }}>
                      Berkas Telah Diterima Panitia
                    </div>
                  )}
                </div>
              </div>

              {/* UCAPAN TERIMA KASIH DARI PANITIA SELEKSI (HANYA JIKA BUKAN FINALIS) */}
              {isRegistrationClosed && !isFinalist && (
                <div style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderLeft: '4px solid #f59e0b',
                  borderRadius: '12px',
                  padding: '1.25rem 1.5rem',
                  marginBottom: '1.5rem',
                  boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)'
                }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#b45309', textTransform: 'uppercase', marginBottom: '0.35rem' }}>
                    Pendaftaran Ditutup
                  </div>
                  <h4 style={{ margin: '0 0 0.35rem', color: '#0f172a', fontSize: '1.05rem', fontWeight: 700 }}>
                    Terima Kasih, {greetingName}
                  </h4>
                  <p style={{ margin: 0, fontSize: '0.88rem', color: '#475569', lineHeight: 1.6 }}>
                    Terima kasih {participantName ? `${participantName} ` : ''}telah melengkapi berkas pendaftaran bersama {applicantCount} calon duta lainnya. Karena pendaftaran sudah ditutup, seluruh berkas telah dikunci untuk proses seleksi. Anda tetap dapat melihat kembali berkas yang telah Anda unggah di bawah ini.
                  </p>
                </div>
              )}

              {/* ALERT BANNER */}
              {formAlert.show && (
                <div
                  style={{
                    background: formAlert.type === 'danger' ? '#fef2f2' : formAlert.type === 'success' ? '#f0fdf4' : '#eff6ff',
                    border: `1.5px solid ${formAlert.type === 'danger' ? '#fca5a5' : formAlert.type === 'success' ? '#86efac' : '#bfdbfe'}`,
                    color: formAlert.type === 'danger' ? '#b91c1c' : formAlert.type === 'success' ? '#15803d' : '#0369a1',
                    padding: '1rem 1.25rem',
                    borderRadius: '10px',
                    marginBottom: '1.5rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    fontSize: '0.9rem',
                    fontWeight: 600
                  }}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                    {formAlert.type === 'danger' ? (
                      <>
                        <circle cx="12" cy="12" r="10" />
                        <line x1="12" y1="8" x2="12" y2="12" />
                        <line x1="12" y1="16" x2="12.01" y2="16" />
                      </>
                    ) : (
                      <>
                        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                        <polyline points="22 4 12 14.01 9 11.01" />
                      </>
                    )}
                  </svg>
                  <span>{formAlert.message}</span>
                </div>
              )}

              {/* FORM WRAPPER - FULL WIDTH ON DESKTOP, GENEROUS SPACING ON HP */}
              <form
                onSubmit={handleSubmitApplication}
                className="user-registration-form"
                style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '16px',
                  padding: '2.5rem',
                  boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '2.25rem',
                  width: '100%',
                  boxSizing: 'border-box'
                }}
              >
                {/* SECTION 1: DATA PRIBADI & MAHASISWA */}
                <div className="user-form-section" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  <div style={{ borderBottom: '1px solid #e2e8f0', paddingBottom: '0.75rem' }}>
                    <h4 style={{ margin: '0 0 0.25rem', color: '#0f172a', fontSize: '1.1rem', fontWeight: 700 }}>
                      1. Identitas Pribadi & Kemahasiswaan
                    </h4>
                    <p style={{ margin: 0, fontSize: '0.825rem', color: '#64748b' }}>
                      Data pokok yang telah diverifikasi saat pengajuan akun.
                    </p>
                  </div>

                  <div className="form-responsive-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '0.5rem' }}>
                        Nama Lengkap Sesuai KTM <span style={{ color: '#dc2626' }}>*</span>
                      </label>
                      <input
                        type="text"
                        name="namaLengkap"
                        value={formData.namaLengkap}
                        onChange={handleInputChange}
                        required
                        placeholder="Nama lengkap"
                        style={{ width: '100%', padding: '0.875rem 1rem', borderRadius: '12px', border: '1.5px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontSize: '0.925rem', boxSizing: 'border-box' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '0.5rem' }}>
                        Nomor Induk Mahasiswa (NIM) <span style={{ color: '#dc2626' }}>*</span>
                      </label>
                      <input
                        type="text"
                        name="nim"
                        value={formData.nim}
                        onChange={handleInputChange}
                        required
                        placeholder="NIM"
                        style={{ width: '100%', padding: '0.875rem 1rem', borderRadius: '12px', border: '1.5px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontSize: '0.925rem', boxSizing: 'border-box' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '0.5rem' }}>
                        Fakultas <span style={{ color: '#dc2626' }}>*</span>
                      </label>
                      <input
                        type="text"
                        name="fakultas"
                        value={formData.fakultas}
                        onChange={handleInputChange}
                        required
                        placeholder="Fakultas"
                        style={{ width: '100%', padding: '0.875rem 1rem', borderRadius: '12px', border: '1.5px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontSize: '0.925rem', boxSizing: 'border-box' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '0.5rem' }}>
                        Program Studi / Jurusan <span style={{ color: '#dc2626' }}>*</span>
                      </label>
                      <input
                        type="text"
                        name="jurusan"
                        value={formData.jurusan}
                        onChange={handleInputChange}
                        required
                        placeholder="Program studi"
                        style={{ width: '100%', padding: '0.875rem 1rem', borderRadius: '12px', border: '1.5px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontSize: '0.925rem', boxSizing: 'border-box' }}
                      />
                    </div>
                  </div>
                </div>

                {/* SECTION 2: DATA AKADEMIK & KONTAK */}
                <div className="user-form-section" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  <div style={{ borderBottom: '1px solid #e2e8f0', paddingBottom: '0.75rem' }}>
                    <h4 style={{ margin: '0 0 0.25rem', color: '#0f172a', fontSize: '1.1rem', fontWeight: 700 }}>
                      2. Data Akademik & Kontak Aktif
                    </h4>
                    <p style={{ margin: 0, fontSize: '0.825rem', color: '#64748b' }}>
                      Informasi semester, nilai IPK kumulatif, serta kontak WhatsApp aktif.
                    </p>
                  </div>

                  <div className="form-responsive-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '0.5rem' }}>
                        Semester Berjalan <span style={{ color: '#dc2626' }}>*</span>
                      </label>
                      <select
                        name="semester"
                        value={formData.semester}
                        onChange={handleInputChange}
                        style={{ width: '100%', padding: '0.875rem 1rem', borderRadius: '12px', border: '1.5px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontSize: '0.925rem', boxSizing: 'border-box' }}
                      >
                        <option value="1">Semester 1</option>
                        <option value="2">Semester 2</option>
                        <option value="3">Semester 3</option>
                        <option value="4">Semester 4</option>
                        <option value="5">Semester 5</option>
                        <option value="6">Semester 6</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '0.5rem' }}>
                        Indeks Prestasi Kumulatif (IPK) <span style={{ color: '#dc2626' }}>*</span>
                      </label>
                      <input
                        type="text"
                        name="ipk"
                        placeholder="Contoh: 3.75"
                        value={formData.ipk}
                        onChange={handleInputChange}
                        required
                        style={{ width: '100%', padding: '0.875rem 1rem', borderRadius: '12px', border: '1.5px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontSize: '0.925rem', boxSizing: 'border-box' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '0.5rem' }}>
                        Nomor WhatsApp Aktif <span style={{ color: '#dc2626' }}>*</span>
                      </label>
                      <input
                        type="tel"
                        name="noHp"
                        placeholder="Nomor WhatsApp"
                        value={formData.noHp}
                        onChange={handleInputChange}
                        required
                        style={{ width: '100%', padding: '0.875rem 1rem', borderRadius: '12px', border: '1.5px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontSize: '0.925rem', boxSizing: 'border-box' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '0.5rem' }}>
                        Alamat Domisili <span style={{ color: '#dc2626' }}>*</span>
                      </label>
                      <input
                        type="text"
                        name="alamat"
                        placeholder="Alamat domisili"
                        value={formData.alamat}
                        onChange={handleInputChange}
                        required
                        style={{ width: '100%', padding: '0.875rem 1rem', borderRadius: '12px', border: '1.5px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontSize: '0.925rem', boxSizing: 'border-box' }}
                      />
                    </div>
                  </div>
                </div>

                {/* DOKUMEN PERSYARATAN */}
                <div className="user-form-section user-form-section-dossier" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  <div className="dossier-section-header" style={{ borderBottom: '1px solid #e2e8f0', paddingBottom: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                    <div>
                      <h4 style={{ margin: '0 0 0.25rem', color: '#0f172a', fontSize: '1.1rem', fontWeight: 700 }}>
                        3. Berkas Dokumen Persyaratan
                      </h4>
                      <p style={{ margin: 0, fontSize: '0.825rem', color: '#64748b' }}>
                        Lampirkan dokumen resmi persyaratan seleksi Pemilihan Duta Kampus 2026.
                      </p>
                    </div>
                    <span className="dossier-count-badge" style={{ fontSize: '0.8rem', fontWeight: 700, padding: '4px 12px', borderRadius: '6px', background: dossierStatus.isComplete ? '#dcfce7' : '#fef3c7', color: dossierStatus.isComplete ? '#15803d' : '#b45309', border: dossierStatus.isComplete ? '1px solid #86efac' : '1px solid #fcd34d' }}>
                      Terunggah: {dossierStatus.filledCount} / {DOSSIER_DOCUMENTS.length} Berkas
                    </span>
                  </div>

                  <div className="form-responsive-grid dossier-items-container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
                    {DOSSIER_DOCUMENTS.map((doc, idx) => {
                      const isSem1 = String(formData.semester || '').trim() === '1';
                      const isMandatory = doc.required || (doc.id === 'buktiDiterima' && isSem1);
                      const docData = normalizeDocument(formData[doc.key], doc.label);
                      const isUploaded = Boolean(docData);
                      const fileValue = docData ? docData.name : '';

                      return (
                        <div
                          key={doc.key}
                          className={`dossier-item-card ${isUploaded ? 'dossier-item-uploaded' : 'dossier-item-empty'}`}
                          style={{
                            background: isUploaded ? '#f0fdf4' : '#f8fafc',
                            border: `1.5px solid ${isUploaded ? '#86efac' : '#e2e8f0'}`,
                            borderRadius: '12px',
                            padding: '1.25rem',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            gap: '0.75rem'
                          }}
                        >
                          <div className="dossier-card-top">
                            <div className="dossier-badge-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', marginBottom: '0.4rem' }}>
                              <span
                                className="dossier-req-badge"
                                style={{
                                  fontSize: '0.72rem',
                                  fontWeight: 700,
                                  padding: '2px 8px',
                                  borderRadius: '4px',
                                  background: isMandatory ? '#fee2e2' : '#eff6ff',
                                  color: isMandatory ? '#dc2626' : '#0284c7',
                                  border: isMandatory ? '1px solid #fecaca' : '1px solid #bfdbfe'
                                }}
                              >
                                {isMandatory ? 'Wajib' : doc.conditionalNote || 'Tidak Wajib'}
                              </span>
                              <span className="dossier-format-label" style={{ fontSize: '0.72rem', color: '#64748b' }}>
                                {doc.formatLabel}
                              </span>
                            </div>

                            <div className="dossier-card-title" style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.25rem' }}>
                              {idx + 1}. {doc.label}
                            </div>
                            <div className="dossier-card-sublabel" style={{ fontSize: '0.78rem', color: '#475569', lineHeight: 1.4 }}>
                              {doc.sublabel}
                            </div>
                          </div>

                          <div className="dossier-card-bottom" style={{ borderTop: '1px solid #e2e8f0', paddingTop: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                            {loadingDocKey === `deleting-${doc.key}` ? (
                              <div className="dossier-status-badge dossier-status-deleting" style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                padding: '4px 10px',
                                borderRadius: '6px',
                                background: '#fee2e2',
                                border: '1px solid #fecaca',
                                color: '#dc2626',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                animation: 'pulse 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite'
                              }}>
                                <svg className="animate-spin" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="10" strokeOpacity="0.25"/><path d="M12 2a10 10 0 0 1 10 10" /></svg>
                                Sedang Menghapus...
                              </div>
                            ) : loadingDocKey === `uploading-${doc.key}` ? (
                              <div className="dossier-status-badge dossier-status-uploading" style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                padding: '4px 10px',
                                borderRadius: '6px',
                                background: '#fef3c7',
                                border: '1px solid #fde68a',
                                color: '#b45309',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                animation: 'pulse 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite'
                              }}>
                                <svg className="animate-spin" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="10" strokeOpacity="0.25"/><path d="M12 2a10 10 0 0 1 10 10" /></svg>
                                Mengunggah & Menyimpan...
                              </div>
                            ) : isUploaded ? (
                              <div className="dossier-uploaded-actions" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <button
                                  type="button"
                                  className="dossier-btn-preview"
                                  onClick={() => setPreviewModal({
                                    isOpen: true,
                                    docKey: doc.key,
                                    docLabel: doc.label,
                                    docValue: formData[doc.key],
                                    applicantEmailOrId: user.email,
                                    applicantName: formData.namaLengkap
                                  })}
                                  style={{
                                    background: '#dcfce7',
                                    border: '1px solid #86efac',
                                    color: '#15803d',
                                    cursor: 'pointer',
                                    fontSize: '0.75rem',
                                    fontWeight: 700,
                                    padding: '4px 10px',
                                    borderRadius: '6px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px'
                                  }}
                                >
                                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                                  Lihat / Pratinjau
                                </button>
                                {!isFormLocked && (
                                  <button
                                    type="button"
                                    className="dossier-btn-remove"
                                    onClick={() => handleRemoveFile(doc.key)}
                                    disabled={loadingDocKey !== null}
                                    style={{
                                      background: '#fef2f2',
                                      border: '1px solid #fecaca',
                                      color: '#dc2626',
                                      cursor: loadingDocKey !== null ? 'not-allowed' : 'pointer',
                                      fontSize: '0.75rem',
                                      fontWeight: 700,
                                      padding: '4px 10px',
                                      borderRadius: '6px',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px',
                                      transition: 'all 0.2s'
                                    }}
                                    title="Hapus berkas ini secara permanen"
                                  >
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
                                    Hapus
                                  </button>
                                )}
                              </div>
                            ) : (
                              <span className="dossier-status-empty" style={{ fontSize: '0.75rem', color: isMandatory ? '#dc2626' : '#64748b', fontWeight: 600 }}>
                                {isFormLocked ? 'Tidak Diunggah' : isMandatory ? 'Belum Diunggah' : 'Belum Dilampirkan'}
                              </span>
                            )}

                            <div className="dossier-input-actions" style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                              <label
                                className="dossier-btn-upload"
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '5px',
                                  padding: '5px 10px',
                                  borderRadius: '6px',
                                  border: '1px solid #bfdbfe',
                                  background: isFormLocked ? '#f1f5f9' : '#eff6ff',
                                  fontSize: '0.75rem',
                                  fontWeight: 700,
                                  color: isFormLocked ? '#94a3b8' : '#0284c7',
                                  cursor: (loadingDocKey !== null || isFormLocked) ? 'not-allowed' : 'pointer',
                                  opacity: (loadingDocKey !== null || isFormLocked) ? 0.6 : 1,
                                  pointerEvents: isFormLocked ? 'none' : 'auto',
                                  transition: 'all 0.2s'
                                }}
                              >
                                <input
                                  type="file"
                                  accept={doc.fileTypes}
                                  style={{ display: 'none' }}
                                  disabled={loadingDocKey !== null || isFormLocked}
                                  onChange={(e) => handleFileUpload(doc.key, e.target.files[0], doc.label)}
                                />
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                                <span>{isFormLocked ? 'Ditutup' : isUploaded ? 'Ganti File' : 'Pilih Berkas'}</span>
                              </label>

                              <button
                                type="button"
                                className="dossier-btn-drive"
                                disabled={loadingDocKey !== null || isFormLocked}
                                onClick={() => setPreviewModal({
                                  isOpen: true,
                                  docKey: doc.key,
                                  docLabel: doc.label,
                                  docValue: formData[doc.key],
                                  applicantEmailOrId: user.email,
                                  applicantName: formData.namaLengkap
                                })}
                                style={{
                                  padding: '5px 8px',
                                  borderRadius: '6px',
                                  border: '1px solid #cbd5e1',
                                  background: isFormLocked ? '#f1f5f9' : '#ffffff',
                                  fontSize: '0.72rem',
                                  color: isFormLocked ? '#94a3b8' : '#334155',
                                  cursor: (loadingDocKey !== null || isFormLocked) ? 'not-allowed' : 'pointer',
                                  opacity: (loadingDocKey !== null || isFormLocked) ? 0.6 : 1,
                                  fontWeight: 600
                                }}
                                title={isFormLocked ? 'Pendaftaran ditutup' : 'Tautkan Link Google Drive'}
                              >
                                Tautan Drive
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* FORM ACTIONS */}
                <div className="user-form-actions" style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', paddingTop: '1rem', borderTop: '1px solid #e2e8f0' }}>
                  <button
                    type="button"
                    onClick={handleSaveDraft}
                    disabled={isSavingDraft || isSubmitting || isFormLocked}
                    className="save-draft-btn"
                    style={{
                      padding: '0.875rem 1.5rem',
                      borderRadius: '12px',
                      border: '1.5px solid #cbd5e1',
                      background: (isSavingDraft || isFormLocked) ? '#f1f5f9' : '#ffffff',
                      fontSize: '0.925rem',
                      fontWeight: 600,
                      color: (isSavingDraft || isFormLocked) ? '#94a3b8' : '#334155',
                      cursor: (isSavingDraft || isSubmitting || isFormLocked) ? 'not-allowed' : 'pointer',
                      flex: '1 1 auto',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px'
                    }}
                  >
                    {isSavingDraft && (
                      <svg className="animate-spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="10" strokeOpacity="0.25"/><path d="M12 2a10 10 0 0 1 10 10" /></svg>
                    )}
                    {isFormLocked ? 'Pendaftaran Telah Ditutup' : isSavingDraft ? 'Menyimpan Draf Berkas...' : 'Simpan Draf Berkas'}
                  </button>

                  <button
                    type="submit"
                    disabled={isSubmitting || isSavingDraft || isFormLocked}
                    className="btn btn-gold submit-application-btn"
                    style={{
                      padding: '0.875rem 2rem',
                      borderRadius: '12px',
                      fontSize: '0.925rem',
                      fontWeight: 700,
                      flex: '2 1 auto',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      opacity: (isSubmitting || isFormLocked) ? 0.75 : 1,
                      cursor: (isSubmitting || isSavingDraft || isFormLocked) ? 'not-allowed' : 'pointer'
                    }}
                  >
                    {isSubmitting && (
                      <svg className="animate-spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="10" strokeOpacity="0.25"/><path d="M12 2a10 10 0 0 1 10 10" /></svg>
                    )}
                    {isFormLocked ? 'Pendaftaran Resmi Ditutup' : isSubmitting ? 'Menyimpan Perubahan...' : (isFinalist || isSubmitted ? 'Perbarui & Simpan Berkas Finalis' : 'Kirim Pendaftaran Duta Kampus →')}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 3: RIWAYAT PENDAFTARAN */}
          {activeTab === 'riwayat' && (
            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '1.75rem', boxSizing: 'border-box' }}>
              <div>
                <h3 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.35rem' }}>
                  Riwayat & Linimasa Seleksi Duta Kampus
                </h3>
                <p style={{ fontSize: '0.9rem', color: '#475569', margin: 0 }}>
                  Pantau perkembangan tahapan seleksi Anda secara transparan.
                </p>
              </div>

              {/* Status Banner */}
              <div
                className={`announcement-card ${
                  selectionStage === 'lolos'
                    ? 'announcement-card-lolos'
                    : selectionStage === 'tidak_lolos'
                    ? 'announcement-card-tidak-lolos'
                    : ''
                }`}
                style={{
                  background: selectionStage === 'lolos' 
                    ? undefined 
                    : selectionStage === 'tidak_lolos' 
                    ? undefined 
                    : isSubmitted ? '#fffbeb' : '#ffffff',
                  border: selectionStage === 'lolos' || selectionStage === 'tidak_lolos'
                    ? undefined
                    : `1.5px solid ${isSubmitted ? '#fde68a' : '#e2e8f0'}`,
                  borderRadius: '16px',
                  boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '1.1rem' }}>
                    Status Seleksi Administrasi Berkas
                  </div>
                  
                  <span
                    style={{
                      background: isFinalist ? '#0091ff' : isNotFinalist ? '#fee2e2' : selectionStage === 'lolos' ? '#dcfce7' : selectionStage === 'tidak_lolos' ? '#fee2e2' : isSubmitted ? '#fef3c7' : '#f1f5f9',
                      color: isFinalist ? '#ffffff' : isNotFinalist ? '#dc2626' : selectionStage === 'lolos' ? '#15803d' : selectionStage === 'tidak_lolos' ? '#dc2626' : isSubmitted ? '#b45309' : '#475569',
                      border: isFinalist ? '1px solid #0091ff' : isNotFinalist ? '1px solid #fca5a5' : selectionStage === 'lolos' ? '1px solid #86efac' : selectionStage === 'tidak_lolos' ? '1px solid #fca5a5' : isSubmitted ? '1px solid #fcd34d' : '1px solid #cbd5e1',
                      fontSize: '0.8rem',
                      fontWeight: 800,
                      padding: '4px 12px',
                      borderRadius: '6px'
                    }}
                  >
                    {isFinalist 
                      ? 'FINALIS DUTA KAMPUS' 
                      : isNotFinalist
                      ? 'TIDAK LOLOS FINAL'
                      : selectionStage === 'lolos' 
                      ? 'BERKAS DITERIMA' 
                      : selectionStage === 'tidak_lolos' 
                      ? 'TIDAK LOLOS' 
                      : (isSubmitted ? 'DALAM REVIEW PANITIA' : 'BELUM KIRIM BERKAS')}
                  </span>
                </div>

                <p style={{ fontSize: '0.925rem', color: '#334155', lineHeight: 1.6, margin: '0 0 1rem' }}>
                  {isFinalist && 'Selamat, Anda dinyatakan resmi terpilih sebagai Finalis Pemilihan Duta Kampus UIN Siber Syekh Nurjati Cirebon 2026. Persiapkan diri Anda untuk Karantina (6 Desember 2026 di Guest House Syekh Nurjati Cirebon) dan Grand Final (7 Desember 2026 pukul 08.00 WIB di Gedung Aula Pascasarjana Lantai 3).'}
                  {isNotFinalist && 'Terima kasih atas partisipasi Anda dalam seleksi Duta Kampus 2026. Berdasarkan hasil penilaian dewan juri, Anda belum berhasil melangkah ke babak Grand Final.'}
                  {!isFinalist && !isNotFinalist && selectionStage === 'lolos' && 'Berkas persyaratan administrasi Anda telah diverifikasi dan dinyatakan diterima oleh panitia seleksi.'}
                  {selectionStage === 'tidak_lolos' && (selectionMessage || DEFAULT_MESSAGES.tidak_lolos)}
                  {selectionStage !== 'lolos' && selectionStage !== 'tidak_lolos' && (
                    isSubmitted 
                      ? 'Berkas pendaftaran Anda telah lengkap tersimpan di sistem. Panitia seleksi sedang meninjau kelayakan data akademik dan berkas administrasi Anda.'
                      : 'Akun Anda telah disetujui panitia. Silakan lengkapi formulir pendaftaran duta agar berkas Anda dapat ditinjau.'
                  )}
                </p>

                <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', fontSize: '0.825rem', color: '#475569', borderTop: '1px solid #e2e8f0', paddingTop: '0.75rem' }}>
                  <div>Waktu Akun Dibuat: <strong>{user.createdAt ? formatDateTime(user.createdAt) : '—'}</strong></div>
                  <div>Status Dokumen: <strong style={{ color: dossierStatus.color }}>{dossierStatus.statusLabel}</strong></div>
                </div>
              </div>

              {/* Linimasa Tahapan Seleksi */}
              <div
                className="history-timeline-card"
                style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '16px',
                  padding: '2rem',
                  boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)'
                }}
              >
                <h4 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: '0 0 1.5rem' }}>
                  Linimasa Rangkaian Seleksi Duta Kampus 2026
                </h4>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  {(() => {
                    const nowTime = Date.now();
                    const t1 = new Date(2026, 9, 15, 23, 59, 59).getTime(); // 15 Okt 2026
                    const t2 = new Date(2026, 9, 25, 23, 59, 59).getTime(); // 25 Okt 2026
                    const t3 = new Date(2026, 9, 31, 23, 59, 59).getTime(); // 31 Okt 2026
                    const t4 = new Date(2026, 10, 3, 23, 59, 59).getTime(); // 3 Nov 2026
                    const t5 = new Date(2026, 10, 7, 23, 59, 59).getTime(); // 7 Nov 2026
                    const t6 = new Date(2026, 11, 6, 23, 59, 59).getTime(); // 6 Des 2026
                    const t7 = new Date(2026, 11, 7, 23, 59, 59).getTime(); // 7 Des 2026

                    const timelineItems = [
                      {
                        no: '1',
                        title: 'Batch 1: Pendaftaran Akun & Dokumen',
                        date: '5 – 15 Oktober 2026',
                        desc: 'Pengisian biodata pribadi, data akademik, dan pengunggahan 10 berkas persyaratan.',
                        isDone: nowTime > t1 || Boolean(isSubmitted || dossierStatus.isComplete),
                        isCurrent: nowTime <= t1 && !isSubmitted,
                        badge: (isSubmitted || dossierStatus.isComplete) ? 'Selesai Dikirim' : nowTime > t1 ? 'Ditutup' : 'Sedang Berjalan'
                      },
                      {
                        no: '2',
                        title: 'Batch 2: Masa Perpanjangan Berkas',
                        date: '17 s.d. 25 Oktober 2026',
                        desc: 'Perpanjangan pendaftaran dan verifikasi kelengkapan dokumen oleh tim juri admisi.',
                        isDone: nowTime > t2,
                        isCurrent: nowTime > t1 && nowTime <= t2,
                        badge: selectionStage === 'lolos' ? 'Dinyatakan Lolos' : selectionStage === 'tidak_lolos' ? 'Belum Berhasil' : nowTime > t2 ? 'Selesai' : 'Dalam Proses'
                      },
                      {
                        no: '3',
                        title: 'Technical Meeting (TM) Pemilihan',
                        date: '31 Oktober 2026',
                        desc: 'Pengarahan teknis mekanisme seleksi, tata tertib, dan penjelasan tahapan tes.',
                        isDone: nowTime > t3,
                        isCurrent: nowTime > t2 && nowTime <= t3,
                        badge: nowTime > t3 ? 'Selesai' : (isFinalist || selectionStage === 'lolos') ? 'Wajib Diikuti' : 'Menunggu'
                      },
                      {
                        no: '4',
                        title: 'Seleksi Tahap 1: Wawancara Komprehensif',
                        date: '3 November 2026',
                        desc: 'Uji wawasan kebangsaan, keislaman siber, keuniversitasan UIN SSC, dan public speaking.',
                        isDone: nowTime > t4,
                        isCurrent: nowTime > t3 && nowTime <= t4,
                        badge: nowTime > t4 ? 'Selesai' : 'Tahap 1'
                      },
                      {
                        no: '5',
                        title: 'Seleksi Tahap 2: Unjuk Bakat & Potensi Diri',
                        date: '7 November 2026',
                        desc: 'Penampilan minat bakat seni, budaya, riset, atau inovasi di hadapan tim juri.',
                        isDone: nowTime > t5,
                        isCurrent: nowTime > t4 && nowTime <= t5,
                        badge: nowTime > t5 ? 'Selesai' : 'Tahap 2'
                      },
                      {
                        no: '6',
                        title: 'Karantina Finalis Duta Kampus 2026',
                        date: '6 Desember 2026',
                        desc: 'Pembekalan intensif dan karantina finalis di Guest House Syekh Nurjati Cirebon.',
                        isDone: nowTime > t6,
                        isCurrent: nowTime > t5 && nowTime <= t6,
                        badge: nowTime > t6 ? 'Selesai' : isFinalist ? 'Wajib Hadir' : 'Agenda Karantina'
                      },
                      {
                        no: '7',
                        title: 'Grand Final & Penobatan Duta Kampus 2026',
                        date: '7 Desember 2026 · Pukul 08.00 WIB',
                        desc: 'Malam puncak Grand Final di Gedung Aula Pascasarjana Lantai 3 UIN Siber Syekh Nurjati Cirebon.',
                        isDone: nowTime > t7,
                        isCurrent: nowTime > t6 && nowTime <= t7,
                        badge: nowTime > t7 ? 'Selesai' : isFinalist ? 'Undangan Resmi' : 'Grand Final'
                      }
                    ];

                    return timelineItems.map((step) => (
                      <div
                        key={step.no}
                        style={{
                          display: 'flex',
                          gap: '1.25rem',
                          alignItems: 'flex-start',
                          borderLeft: `2.5px solid ${step.isDone ? '#16a34a' : step.isCurrent ? '#0091ff' : '#cbd5e1'}`,
                          paddingLeft: '1.5rem',
                          position: 'relative'
                        }}
                      >
                        <div
                          style={{
                            position: 'absolute',
                            left: '-13px',
                            top: '0px',
                            width: '24px',
                            height: '24px',
                            borderRadius: '50%',
                            background: step.isDone ? '#16a34a' : step.isCurrent ? '#0091ff' : '#e2e8f0',
                            color: step.isDone || step.isCurrent ? '#ffffff' : '#475569',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '0.75rem',
                            fontWeight: 800,
                            boxShadow: '0 0 0 3px #ffffff'
                          }}
                        >
                          {step.isDone ? (
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                          ) : (
                            step.no
                          )}
                        </div>

                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                            <span style={{ fontWeight: 700, color: step.isCurrent ? '#0284c7' : '#0f172a', fontSize: '0.975rem' }}>
                              {step.title}
                            </span>
                            <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>
                              {step.date}
                            </span>
                          </div>
                          <p style={{ margin: '0.35rem 0', fontSize: '0.85rem', color: '#475569', lineHeight: 1.5 }}>
                            {step.desc}
                          </p>
                          <span
                            style={{
                              display: 'inline-block',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              padding: '2px 8px',
                              borderRadius: '4px',
                              background: step.isDone ? '#dcfce7' : step.isCurrent ? '#eff6ff' : '#f1f5f9',
                              color: step.isDone ? '#15803d' : step.isCurrent ? '#0284c7' : '#475569',
                              border: step.isDone ? '1px solid #86efac' : step.isCurrent ? '1px solid #bfdbfe' : '1px solid #e2e8f0'
                            }}
                          >
                            {step.badge}
                          </span>
                        </div>
                      </div>
                    ));
                  })()}
                </div>
              </div>
            </div>
          )}
          {/* TAB PENGATURAN KATA SANDI & EMAIL (KEAMANAN AKUN) */}
          {activeTab === 'pengaturan' && (
            <div style={{ maxWidth: '640px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              
              {/* Card 1: Pengaturan Email Login */}
              <div
                className="security-settings-card"
                style={{
                  background: '#ffffff',
                  borderRadius: '16px',
                  border: '1px solid #e2e8f0',
                  padding: '2rem',
                  boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)'
                }}
              >
                <div style={{ marginBottom: '1.25rem' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#eff6ff', color: '#0284c7', border: '1px solid #bfdbfe', fontSize: '0.72rem', fontWeight: 700, padding: '3px 8px', borderRadius: '4px', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>
                    Akses Masuk Akun
                  </div>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#0f172a', margin: '0 0 6px 0' }}>
                    Alamat Email Login
                  </h3>
                  <p style={{ fontSize: '0.85rem', color: '#475569', margin: 0, lineHeight: 1.5 }}>
                    Email ini digunakan sebagai identitas akun dan sarana masuk ke portal pendaftar Duta Kampus 2026.
                  </p>
                </div>

                {emailMessage.text && (
                  <div
                    style={{
                      padding: '0.75rem 1rem',
                      borderRadius: '12px',
                      marginBottom: '1.25rem',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      background: emailMessage.type === 'success' ? '#f0fdf4' : '#fef2f2',
                      color: emailMessage.type === 'success' ? '#15803d' : '#dc2626',
                      border: emailMessage.type === 'success' ? '1px solid #86efac' : '1px solid #fca5a5'
                    }}
                  >
                    {emailMessage.text}
                  </div>
                )}

                <form onSubmit={handleChangeEmail} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                      Alamat Email Saat Ini
                    </label>
                    <input
                      type="text"
                      disabled
                      value={currentUser.email || ''}
                      style={{
                        width: '100%',
                        padding: '0.75rem 0.85rem',
                        borderRadius: '12px',
                        border: '1px solid #cbd5e1',
                        background: '#f8fafc',
                        color: '#64748b',
                        fontSize: '0.9rem',
                        boxSizing: 'border-box',
                        cursor: 'not-allowed'
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                      Alamat Email Baru <span style={{ color: '#dc2626' }}>*</span>
                    </label>
                    <input
                      type="email"
                      value={emailForm.newEmail}
                      onChange={(e) => setEmailForm({ ...emailForm, newEmail: e.target.value })}
                      placeholder="contoh: namaanda@gmail.com"
                      required
                      style={{
                        width: '100%',
                        padding: '0.75rem 0.85rem',
                        borderRadius: '12px',
                        border: '1px solid #cbd5e1',
                        background: '#ffffff',
                        color: '#0f172a',
                        fontSize: '0.9rem',
                        outline: 'none',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                      Konfirmasi Kata Sandi Akun <span style={{ color: '#dc2626' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type={showEmailPass ? 'text' : 'password'}
                        value={emailForm.confirmPassword}
                        onChange={(e) => setEmailForm({ ...emailForm, confirmPassword: e.target.value })}
                        placeholder="Masukkan kata sandi untuk verifikasi"
                        required
                        style={{
                          width: '100%',
                          padding: '0.75rem 2.8rem 0.75rem 0.85rem',
                          borderRadius: '12px',
                          border: '1px solid #cbd5e1',
                          background: '#ffffff',
                          color: '#0f172a',
                          fontSize: '0.9rem',
                          outline: 'none',
                          boxSizing: 'border-box'
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowEmailPass(!showEmailPass)}
                        style={{
                          position: 'absolute',
                          right: '12px',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          color: '#64748b',
                          display: 'flex',
                          alignItems: 'center'
                        }}
                        aria-label="Lihat kata sandi"
                      >
                        {showEmailPass ? (
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                        ) : (
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                        )}
                      </button>
                    </div>
                    <span style={{ display: 'block', fontSize: '0.75rem', color: '#64748b', marginTop: '4px' }}>
                      Kata sandi Anda diperlukan untuk memverifikasi kepemilikan akun sebelum email diubah.
                    </span>
                  </div>

                  <div style={{ paddingTop: '0.25rem' }}>
                    <button
                      type="submit"
                      disabled={emailLoading}
                      className="btn btn-navy"
                      style={{
                        padding: '0.75rem 1.75rem',
                        fontSize: '0.9rem',
                        fontWeight: 700,
                        borderRadius: '12px',
                        cursor: emailLoading ? 'not-allowed' : 'pointer'
                      }}
                    >
                      {emailLoading ? 'Menyimpan...' : 'Perbarui Alamat Email'}
                    </button>
                  </div>
                </form>
              </div>

              {/* Card 2: Pengaturan Kata Sandi */}
              <div
                className="security-settings-card"
                style={{
                  background: '#ffffff',
                  borderRadius: '16px',
                  border: '1px solid #e2e8f0',
                  padding: '2rem',
                  boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)'
                }}
              >
                <div style={{ marginBottom: '1.25rem' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#eff6ff', color: '#0284c7', border: '1px solid #bfdbfe', fontSize: '0.72rem', fontWeight: 700, padding: '3px 8px', borderRadius: '4px', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>
                    Keamanan Sandi
                  </div>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#0f172a', margin: '0 0 6px 0' }}>
                    Pengaturan Kata Sandi
                  </h3>
                  <p style={{ fontSize: '0.85rem', color: '#475569', margin: 0, lineHeight: 1.5 }}>
                    Atur kata sandi akun Anda agar lebih mudah diingat dan tetap aman untuk masuk ke akun peserta.
                  </p>
                </div>

                {passMessage.text && (
                  <div
                    style={{
                      padding: '0.75rem 1rem',
                      borderRadius: '12px',
                      marginBottom: '1.25rem',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      background: passMessage.type === 'success' ? '#f0fdf4' : '#fef2f2',
                      color: passMessage.type === 'success' ? '#15803d' : '#dc2626',
                      border: passMessage.type === 'success' ? '1px solid #86efac' : '1px solid #fca5a5'
                    }}
                  >
                    {passMessage.text}
                  </div>
                )}

                <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                      Kata Sandi Baru <span style={{ color: '#dc2626' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type={showNewPass ? 'text' : 'password'}
                        value={passwordForm.newPassword}
                        onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                        placeholder="Minimal 6 karakter"
                        required
                        style={{
                          width: '100%',
                          padding: '0.75rem 2.8rem 0.75rem 0.85rem',
                          borderRadius: '12px',
                          border: '1px solid #cbd5e1',
                          background: '#ffffff',
                          color: '#0f172a',
                          fontSize: '0.9rem',
                          outline: 'none',
                          boxSizing: 'border-box'
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPass(!showNewPass)}
                        style={{
                          position: 'absolute',
                          right: '12px',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          color: '#64748b',
                          display: 'flex',
                          alignItems: 'center'
                        }}
                        aria-label="Lihat kata sandi"
                      >
                        {showNewPass ? (
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                        ) : (
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                      Konfirmasi Kata Sandi Baru <span style={{ color: '#dc2626' }}>*</span>
                    </label>
                    <input
                      type={showNewPass ? 'text' : 'password'}
                      value={passwordForm.confirmPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                      placeholder="Ulangi kata sandi baru"
                      required
                      style={{
                        width: '100%',
                        padding: '0.75rem 0.85rem',
                        borderRadius: '12px',
                        border: '1px solid #cbd5e1',
                        background: '#ffffff',
                        color: '#0f172a',
                        fontSize: '0.9rem',
                        outline: 'none',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>

                  <div style={{ paddingTop: '0.25rem' }}>
                    <button
                      type="submit"
                      disabled={passLoading}
                      className="btn btn-navy"
                      style={{
                        padding: '0.75rem 1.75rem',
                        fontSize: '0.9rem',
                        fontWeight: 700,
                        borderRadius: '12px',
                        cursor: passLoading ? 'not-allowed' : 'pointer'
                      }}
                    >
                      {passLoading ? 'Menyimpan...' : 'Simpan Kata Sandi'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* MOBILE BOTTOM NAVIGATION BAR (HP VIEW <= 768px) */}
      <nav className="user-dashboard-bottom-nav">
        <button
          type="button"
          onClick={() => {
            setActiveTab('beranda');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`user-bottom-nav-item ${activeTab === 'beranda' ? 'active' : ''}`}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
            <polyline points="9 22 9 12 15 12 15 22"/>
          </svg>
          <span>Beranda</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('pendaftaran');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`user-bottom-nav-item ${activeTab === 'pendaftaran' ? 'active' : ''}`}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
            <circle cx="12" cy="7" r="4"/>
          </svg>
          <span>Profil</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('riwayat');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`user-bottom-nav-item ${activeTab === 'riwayat' ? 'active' : ''}`}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"/>
            <polyline points="12 6 12 12 16 14"/>
          </svg>
          <span>Riwayat</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('pengaturan');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`user-bottom-nav-item ${activeTab === 'pengaturan' ? 'active' : ''}`}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
          </svg>
          <span>Keamanan</span>
        </button>

        <button
          type="button"
          onClick={onLogout}
          className="user-bottom-nav-item"
          style={{ color: '#ef4444' }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
            <polyline points="16 17 21 12 16 7"/>
            <line x1="21" y1="12" x2="9" y2="12"/>
          </svg>
          <span>Keluar</span>
        </button>
      </nav>

      {/* Modal Pratinjau & CRUD Berkas Dokumen */}
      <DocumentPreviewModal
        isOpen={previewModal.isOpen}
        onClose={() => setPreviewModal(prev => ({ ...prev, isOpen: false }))}
        docKey={previewModal.docKey}
        docLabel={previewModal.docLabel}
        docValue={formData[previewModal.docKey] || previewModal.docValue}
        applicantEmailOrId={user.email}
        applicantName={formData.namaLengkap}
        canEdit={true}
        onUpdated={(newVal) => {
          if (newVal) {
            setFormData(prev => ({ ...prev, [previewModal.docKey]: newVal }));
          } else {
            setFormData(prev => {
              const next = { ...prev };
              delete next[previewModal.docKey];
              return next;
            });
          }
        }}
      />
    </div>
  );
}
