import React, { useState, useMemo, useEffect } from 'react';
import { 
  Users, Receipt, Plus, Trash2, CheckCircle2, Calculator, Percent, 
  UserPlus, Utensils, Camera, Loader2, X, Upload, Share2, Copy, 
  History, Save, Tag, DollarSign, MessageCircle, Check, Settings2
} from 'lucide-react';

const App = () => {
  // State Data Utama
  const [people, setPeople] = useState([{ id: 1, name: 'Andi' }, { id: 2, name: 'Budi' }]);
  const [newPersonName, setNewPersonName] = useState('');
  
  const [items, setItems] = useState([
    { id: 1, name: 'Nasi Goreng', price: 25000, sharedBy: [1] },
    { id: 2, name: 'Es Teh Manis', price: 5000, sharedBy: [1, 2] }
  ]);
  const [newItemName, setNewItemName] = useState('');
  const [newItemPrice, setNewItemPrice] = useState('');

  // State Biaya Tambahan & Diskon
  const [taxPercent, setTaxPercent] = useState(10);
  const [servicePercent, setServicePercent] = useState(5);
  
  const [discountType, setDiscountType] = useState('percent');
  const [discountValue, setDiscountValue] = useState(0);
  
  const [otherFeeType, setOtherFeeType] = useState('nominal');
  const [otherFeeValue, setOtherFeeValue] = useState(0);
  const [otherFeeName, setOtherFeeName] = useState('Ongkir/Packing');

  const [feeSplitMethod, setFeeSplitMethod] = useState('rata');
  const [roundingTarget, setRoundingTarget] = useState(0);

  // State Fitur UI (Scanner, History, Toast)
  const [showScanner, setShowScanner] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [scannedImage, setScannedImage] = useState(null);
  
  const [showHistory, setShowHistory] = useState(false);
  const [historyList, setHistoryList] = useState([]);
  
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

  // Load riwayat saat aplikasi pertama kali dibuka
  useEffect(() => {
    const savedHistory = localStorage.getItem('splitmate_history');
    if (savedHistory) {
      try {
        setHistoryList(JSON.parse(savedHistory));
      } catch (e) {
        console.error("Gagal memuat riwayat", e);
      }
    }
  }, []);

  // Helper untuk menampilkan notifikasi
  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 3000);
  };

  const addPerson = (e) => {
    e.preventDefault();
    if (newPersonName.trim() === '') return;
    setPeople([...people, { id: Date.now(), name: newPersonName.trim() }]);
    setNewPersonName('');
  };

  const removePerson = (idToRemove) => {
    setPeople(people.filter(p => p.id !== idToRemove));
    setItems(items.map(item => ({
      ...item,
      sharedBy: item.sharedBy.filter(personId => personId !== idToRemove)
    })));
  };

  const addItem = (e) => {
    e.preventDefault();
    if (newItemName.trim() === '' || newItemPrice === '' || isNaN(newItemPrice)) return;
    setItems([...items, {
      id: Date.now(),
      name: newItemName.trim(),
      price: parseFloat(newItemPrice),
      sharedBy: []
    }]);
    setNewItemName('');
    setNewItemPrice('');
  };

  const removeItem = (idToRemove) => setItems(items.filter(item => item.id !== idToRemove));

  const togglePersonShare = (itemId, personId) => {
    setItems(items.map(item => {
      if (item.id === itemId) {
        const isShared = item.sharedBy.includes(personId);
        return {
          ...item,
          sharedBy: isShared ? item.sharedBy.filter(id => id !== personId) : [...item.sharedBy, personId]
        };
      }
      return item;
    }));
  };

  // Fungsi Scanner OCR Nyata menggunakan Tesseract.js (dinamis tanpa npm install)
  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const imageUrl = URL.createObjectURL(file);
    setScannedImage(imageUrl);
    setIsScanning(true);

    const recognizeText = async () => {
      try {
        // Injeksi script Tesseract.js
        if (!window.Tesseract) {
          await new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
          });
        }
        
        // Mulai proses OCR dengan bahasa Indonesia
        const worker = await window.Tesseract.createWorker('ind');
        const ret = await worker.recognize(imageUrl);
        await worker.terminate();

        const lines = ret.data.text.split('\n');
        const scannedItems = [];
        
        // Logika Regex & Filter Pintar
        lines.forEach((line, index) => {
          const lowerLine = line.toLowerCase();
          // Filter out baris yang bukan menu (total, pajak, diskon, dll)
          if (lowerLine.match(/(total|tax|tunai|kembali|diskon|subtotal|pajak|change|cash)/)) return;

          // Cari harga (match angka ribuan, ex: 15.000, 15,000, atau 15000)
          const priceMatch = line.match(/\b\d{1,3}([.,]\d{3})+\b|\b\d{4,}\b/);
          
          if (priceMatch) {
            const priceStr = priceMatch[0].replace(/[.,]/g, '');
            const price = parseInt(priceStr, 10);
            
            // Ambil teks sebelum harga sebagai nama menu
            const nameRaw = line.substring(0, priceMatch.index).trim();
            const name = nameRaw.replace(/[^a-zA-Z0-9\s]/g, '').trim(); 

            // Validasi: nama harus masuk akal (min 3 huruf) & harga rasional
            if (name.length >= 3 && price >= 500) {
              scannedItems.push({
                id: Date.now() + index,
                name: name + ' (Scan)',
                price: price,
                sharedBy: []
              });
            }
          }
        });

        if (scannedItems.length > 0) {
          setItems(prevItems => [...prevItems, ...scannedItems]);
          showToast(`Berhasil mengekstrak ${scannedItems.length} menu dari struk!`);
        } else {
          showToast('Tidak menemukan menu/harga yang jelas. Coba foto ulang.', 'error');
        }
      } catch (error) {
        console.error('OCR Error:', error);
        showToast('Gagal memindai struk. Pastikan ada koneksi internet.', 'error');
      } finally {
        setIsScanning(false);
        setShowScanner(false);
        setScannedImage(null);
      }
    };

    recognizeText();
  };

  const calculations = useMemo(() => {
    let subtotal = 0;
    const personTotals = {};

    people.forEach(p => {
      personTotals[p.id] = { 
        name: p.name, 
        itemTotal: 0, 
        discountShare: 0,
        taxShare: 0, 
        serviceShare: 0, 
        otherShare: 0,
        finalTotal: 0 
      };
    });

    items.forEach(item => {
      subtotal += item.price;
      const shareCount = item.sharedBy.length;
      if (shareCount > 0) {
        const costPerPerson = item.price / shareCount;
        item.sharedBy.forEach(personId => {
          if (personTotals[personId]) {
            personTotals[personId].itemTotal += costPerPerson;
          }
        });
      }
    });

    let discountAmount = 0;
    if (discountType === 'percent') {
      discountAmount = subtotal * ((discountValue || 0) / 100);
    } else {
      discountAmount = (discountValue || 0);
      if (discountAmount > subtotal) discountAmount = subtotal; 
    }
    
    const subtotalAfterDiscount = subtotal - discountAmount;

    const taxAmount = subtotalAfterDiscount * ((taxPercent || 0) / 100);
    const serviceAmount = subtotalAfterDiscount * ((servicePercent || 0) / 100);
    
    const otherAmount = otherFeeType === 'percent' ? subtotalAfterDiscount * ((otherFeeValue || 0) / 100) : (otherFeeValue || 0);

    const rawGrandTotal = subtotalAfterDiscount + taxAmount + serviceAmount + otherAmount;
    let calculatedGrandTotal = 0;
    const peopleCount = people.length;

    if (subtotal > 0 && peopleCount > 0) {
      people.forEach(p => {
        const proportion = personTotals[p.id].itemTotal / subtotal;
        
        personTotals[p.id].discountShare = proportion * discountAmount;
        
        if (feeSplitMethod === 'rata') {
          personTotals[p.id].taxShare = taxAmount / peopleCount;
          personTotals[p.id].serviceShare = serviceAmount / peopleCount;
          personTotals[p.id].otherShare = otherAmount / peopleCount;
        } else {
          personTotals[p.id].taxShare = proportion * taxAmount;
          personTotals[p.id].serviceShare = proportion * serviceAmount;
          personTotals[p.id].otherShare = proportion * otherAmount;
        }
        
        let rawTotal = 
          personTotals[p.id].itemTotal - 
          personTotals[p.id].discountShare + 
          personTotals[p.id].taxShare + 
          personTotals[p.id].serviceShare + 
          personTotals[p.id].otherShare;
          
        if (roundingTarget > 0) {
          personTotals[p.id].finalTotal = Math.ceil(rawTotal / roundingTarget) * roundingTarget;
        } else {
          personTotals[p.id].finalTotal = Math.round(rawTotal);
        }
        
        calculatedGrandTotal += personTotals[p.id].finalTotal;
      });
    }

    return {
      subtotal, subtotalAfterDiscount,
      discountAmount, taxAmount, serviceAmount, otherAmount,
      rawGrandTotal,
      roundingDiff: calculatedGrandTotal - rawGrandTotal,
      grandTotal: calculatedGrandTotal, 
      personTotals: Object.values(personTotals)
    };
  }, [people, items, taxPercent, servicePercent, discountType, discountValue, otherFeeType, otherFeeValue, feeSplitMethod, roundingTarget]);

  const formatIDR = (number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(Math.round(number));
  };

  const generateSummaryText = () => {
    let text = `🧾 *Tagihan SplitMate*\n🗓️ ${new Date().toLocaleDateString('id-ID')}\n\n*Rincian per Orang:*\n`;
    calculations.personTotals.forEach(p => {
      text += `👤 ${p.name}: ${formatIDR(p.finalTotal)}\n`;
    });
    text += `\n*Ringkasan Total:*\n`;
    text += `- Subtotal: ${formatIDR(calculations.subtotal)}\n`;
    if (calculations.discountAmount > 0) text += `- Diskon: -${formatIDR(calculations.discountAmount)}\n`;
    if (calculations.taxAmount > 0) text += `- Pajak: ${formatIDR(calculations.taxAmount)}\n`;
    if (calculations.serviceAmount > 0) text += `- Layanan: ${formatIDR(calculations.serviceAmount)}\n`;
    if (calculations.otherAmount > 0) text += `- ${otherFeeName || 'Lainnya'}: ${formatIDR(calculations.otherAmount)}\n`;
    if (calculations.roundingDiff > 0) text += `- Pembulatan: ${formatIDR(calculations.roundingDiff)}\n`;
    text += `\n*GRAND TOTAL: ${formatIDR(calculations.grandTotal)}*\n\n`;
    text += `Yuk ditransfer yaa! 💸 Dihitung dengan SplitMate.`;
    return text;
  };

  const handleShareWhatsApp = () => {
    const text = generateSummaryText();
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  const handleCopyText = async () => {
    const text = generateSummaryText();
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        showToast('Teks ringkasan berhasil disalin!');
        return; 
      } catch (err) {
        console.warn('Metode modern gagal, mencoba alternatif...', err);
      }
    }
    try {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.opacity = '0';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      const successful = document.execCommand('copy');
      document.body.removeChild(textArea);
      if (successful) showToast('Teks berhasil disalin!');
      else showToast('Gagal menyalin teks.', 'error');
    } catch (err) {
      showToast('Browser memblokir fitur copy.', 'error');
    }
  };

  const handleSaveHistory = () => {
    if (calculations.grandTotal === 0) {
      showToast('Belum ada tagihan untuk disimpan', 'error');
      return;
    }
    const newEntry = {
      id: Date.now(),
      date: new Date().toISOString(),
      title: `Nongkrong ${new Date().toLocaleDateString('id-ID')}`,
      grandTotal: calculations.grandTotal,
      peopleCount: people.length,
      peopleData: calculations.personTotals.map(p => ({ name: p.name, total: p.finalTotal }))
    };
    const updatedHistory = [newEntry, ...historyList];
    setHistoryList(updatedHistory);
    localStorage.setItem('splitmate_history', JSON.stringify(updatedHistory));
    showToast('Tagihan berhasil disimpan ke riwayat!');
  };

  const handleDeleteHistory = (id) => {
    const updatedHistory = historyList.filter(entry => entry.id !== id);
    setHistoryList(updatedHistory);
    localStorage.setItem('splitmate_history', JSON.stringify(updatedHistory));
    showToast('Riwayat berhasil dihapus!');
  };

  return (
    <div className="min-h-screen bg-[#f2fdf5] text-slate-800 font-sans p-4 md:p-8 relative selection:bg-green-200">
      
      {/* Toast Notification */}
      {toast.show && (
        <div className={`fixed top-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-xl transform transition-all duration-300 animate-in fade-in slide-in-from-top-8 text-white font-bold tracking-wide ${toast.type === 'error' ? 'bg-red-500 shadow-red-500/30' : 'bg-gradient-to-r from-emerald-500 to-green-500 shadow-green-500/30'}`}>
          {toast.type === 'error' ? <X className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
          {toast.message}
        </div>
      )}

      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <header className="mb-10 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="bg-gradient-to-br from-green-400 to-emerald-600 p-3.5 rounded-[2rem] shadow-lg shadow-green-300/50 transform -rotate-3 hover:rotate-0 transition-transform duration-300">
              <Calculator className="text-white w-8 h-8" />
            </div>
            <div>
              <h1 className="text-4xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-green-700 to-emerald-600">
                SplitMate
              </h1>
              <p className="text-green-700/70 font-medium mt-0.5">Bagi tagihan nongkrong, tanpa drama! 💸</p>
            </div>
          </div>
          <button 
            onClick={() => setShowHistory(true)}
            className="flex items-center gap-2 bg-white border-2 border-green-100 text-green-700 px-5 py-2.5 rounded-2xl font-bold hover:bg-green-50 hover:border-green-200 active:scale-95 transition-all shadow-sm"
          >
            <History className="w-5 h-5" />
            Riwayat
          </button>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          
          {/* KOLOM KIRI: Input Data */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Bagian 1: Teman */}
            <section className="bg-white rounded-[2rem] p-6 lg:p-8 shadow-sm border border-green-100">
              <div className="flex items-center gap-3 mb-5">
                <div className="bg-green-100 p-2 rounded-xl text-green-600">
                  <Users className="w-5 h-5" />
                </div>
                <h2 className="text-xl font-bold text-slate-800">Yuk, Siapa Aja Nih? 👯‍♂️</h2>
              </div>
              
              <form onSubmit={addPerson} className="flex gap-3 mb-6">
                <input
                  type="text"
                  placeholder="Nama bestie kamu (ex: Citra)"
                  value={newPersonName}
                  onChange={(e) => setNewPersonName(e.target.value)}
                  className="flex-1 bg-green-50/50 border-2 border-green-100 rounded-2xl px-5 py-3 font-medium focus:outline-none focus:border-green-400 focus:bg-white transition-colors"
                />
                <button type="submit" className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-2xl font-bold flex items-center gap-2 transition-all active:scale-95 shadow-md shadow-green-600/20">
                  <UserPlus className="w-5 h-5" />
                  <span className="hidden sm:inline">Tambah</span>
                </button>
              </form>

              <div className="flex flex-wrap gap-2.5">
                {people.map(person => (
                  <div key={person.id} className="bg-white text-green-700 px-4 py-2 rounded-full flex items-center gap-2 text-sm font-bold border-2 border-green-100 shadow-sm hover:border-green-300 transition-all group">
                    {person.name}
                    <button onClick={() => removePerson(person.id)} className="text-green-300 hover:text-red-500 transition-colors bg-green-50 group-hover:bg-red-50 rounded-full p-1" title="Hapus">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                {people.length === 0 && <p className="text-green-600/50 text-sm font-medium italic py-2">Belum ada teman yang ditambahkan.</p>}
              </div>
            </section>

            {/* Bagian 2: Daftar Pesanan */}
            <section className="bg-white rounded-[2rem] p-6 lg:p-8 shadow-sm border border-green-100">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
                <div className="flex items-center gap-3">
                  <div className="bg-amber-100 p-2 rounded-xl text-amber-500">
                    <Utensils className="w-5 h-5" />
                  </div>
                  <h2 className="text-xl font-bold text-slate-800">Daftar Makan/Minum 🍕</h2>
                </div>
                <button onClick={() => setShowScanner(true)} className="bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 px-4 py-2.5 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all active:scale-95 shadow-sm">
                  <Camera className="w-4 h-4" />
                  <span>Scan Struk (AI)</span>
                </button>
              </div>

              <form onSubmit={addItem} className="flex flex-col sm:flex-row gap-3 mb-8">
                <input
                  type="text"
                  placeholder="Nama menu (ex: Nasi Goreng)"
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  className="flex-[2] bg-green-50/50 border-2 border-green-100 rounded-2xl px-5 py-3 font-medium focus:outline-none focus:border-amber-400 focus:bg-white transition-colors"
                />
                <input
                  type="number"
                  placeholder="Harga (Rp)"
                  value={newItemPrice}
                  onChange={(e) => setNewItemPrice(e.target.value)}
                  className="flex-1 bg-green-50/50 border-2 border-green-100 rounded-2xl px-5 py-3 font-medium focus:outline-none focus:border-amber-400 focus:bg-white transition-colors"
                />
                <button type="submit" className="bg-amber-500 hover:bg-amber-600 text-white px-5 py-3 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all active:scale-95 shadow-md shadow-amber-500/20">
                  <Plus className="w-5 h-5" />
                </button>
              </form>

              <div className="space-y-4">
                {items.length === 0 ? (
                  <div className="text-center py-12 bg-green-50/50 rounded-[1.5rem] border-2 border-dashed border-green-200 flex flex-col items-center justify-center">
                    <Receipt className="w-10 h-10 text-green-300 mb-3" />
                    <span className="text-green-700/60 font-semibold">Belum ada pesanan nih, masukin yuk!</span>
                  </div>
                ) : (
                  items.map(item => (
                    <div key={item.id} className="bg-white border-2 border-green-50 rounded-[1.5rem] p-5 shadow-sm hover:shadow-md hover:border-green-200 transition-all duration-300 group">
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h3 className="font-bold text-slate-800 text-lg">{item.name}</h3>
                          <p className="text-amber-500 font-bold text-lg">{formatIDR(item.price)}</p>
                        </div>
                        <button onClick={() => removeItem(item.id)} className="text-slate-300 hover:text-red-500 p-2 bg-slate-50 rounded-xl hover:bg-red-50 transition-colors">
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                      
                      <div className="mt-2 pt-4 border-t-2 border-dashed border-green-50">
                        <p className="text-xs text-green-600/70 mb-2.5 font-bold uppercase tracking-wider">Siapa aja yang makan ini?</p>
                        <div className="flex flex-wrap gap-2">
                          {people.map(person => {
                            const isSelected = item.sharedBy.includes(person.id);
                            return (
                              <button
                                key={person.id}
                                onClick={() => togglePersonShare(item.id, person.id)}
                                className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-all active:scale-95
                                  ${isSelected 
                                    ? 'bg-gradient-to-r from-emerald-500 to-green-500 text-white shadow-md shadow-green-500/30' 
                                    : 'bg-slate-50 text-slate-500 border border-slate-200 hover:bg-green-50 hover:border-green-300 hover:text-green-700'}`}
                              >
                                {isSelected && <CheckCircle2 className="w-4 h-4" />}
                                {person.name}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
            
            {/* Bagian 3: Pengaturan Diskon & Biaya */}
            <section className="bg-white rounded-[2rem] p-6 lg:p-8 shadow-sm border border-green-100">
              <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-3">
                <div className="bg-teal-100 p-2 rounded-xl text-teal-600">
                  <Tag className="w-5 h-5" />
                </div>
                Diskon & Biaya Ekstra 💸
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Diskon */}
                <div className="bg-lime-50/50 rounded-[1.5rem] p-5 border-2 border-lime-100 focus-within:border-lime-300 transition-colors">
                  <label className="block text-sm font-bold text-lime-800 mb-3">Diskon Promo (Total)</label>
                  <div className="flex gap-2">
                    <select 
                      value={discountType} 
                      onChange={(e) => setDiscountType(e.target.value)}
                      className="bg-white border border-lime-200 rounded-xl px-3 py-2.5 font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-lime-500 cursor-pointer"
                    >
                      <option value="percent">%</option>
                      <option value="nominal">Rp</option>
                    </select>
                    <input
                      type="number"
                      value={discountValue || ''}
                      onChange={(e) => setDiscountValue(parseFloat(e.target.value) || 0)}
                      placeholder="0"
                      className="w-full bg-white border border-lime-200 rounded-xl px-4 py-2.5 font-bold focus:outline-none focus:ring-2 focus:ring-lime-500"
                    />
                  </div>
                </div>

                {/* Pajak & Servis */}
                <div className="bg-green-50/50 rounded-[1.5rem] p-5 border-2 border-green-100 focus-within:border-green-300 transition-colors">
                  <label className="block text-sm font-bold text-green-800 mb-3">Pajak & Servis Resto</label>
                  <div className="flex gap-3">
                    <div className="flex-1">
                      <div className="flex items-center text-xs font-bold text-green-700 mb-1.5">Tax %</div>
                      <input
                        type="number" value={taxPercent || ''}
                        onChange={(e) => setTaxPercent(parseFloat(e.target.value) || 0)}
                        placeholder="0" className="w-full bg-white border border-green-200 rounded-xl px-4 py-2.5 font-bold focus:outline-none focus:ring-2 focus:ring-green-500"
                      />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center text-xs font-bold text-green-700 mb-1.5">Service %</div>
                      <input
                        type="number" value={servicePercent || ''}
                        onChange={(e) => setServicePercent(parseFloat(e.target.value) || 0)}
                        placeholder="0" className="w-full bg-white border border-green-200 rounded-xl px-4 py-2.5 font-bold focus:outline-none focus:ring-2 focus:ring-green-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Biaya Tambahan (Ongkir) */}
                <div className="bg-teal-50/50 rounded-[1.5rem] p-5 border-2 border-teal-100 md:col-span-2 focus-within:border-teal-300 transition-colors">
                  <label className="block text-sm font-bold text-teal-800 mb-3">Biaya Tambahan Lain (Ongkir / Parkir)</label>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="text"
                      value={otherFeeName}
                      onChange={(e) => setOtherFeeName(e.target.value)}
                      placeholder="Nama Biaya (ex: Ongkir)"
                      className="flex-1 bg-white border border-teal-200 rounded-xl px-4 py-2.5 font-bold focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                    <div className="flex gap-2 flex-1">
                      <select 
                        value={otherFeeType} 
                        onChange={(e) => setOtherFeeType(e.target.value)}
                        className="bg-white border border-teal-200 rounded-xl px-3 py-2.5 font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500 cursor-pointer"
                      >
                        <option value="nominal">Rp</option>
                        <option value="percent">%</option>
                      </select>
                      <input
                        type="number"
                        value={otherFeeValue || ''}
                        onChange={(e) => setOtherFeeValue(parseFloat(e.target.value) || 0)}
                        placeholder="0"
                        className="w-full bg-white border border-teal-200 rounded-xl px-4 py-2.5 font-bold focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Pengaturan Pembulatan */}
                <div className="bg-slate-50 rounded-[1.5rem] p-5 border-2 border-slate-100 md:col-span-2">
                  <h3 className="text-sm font-bold text-slate-700 mb-4 flex items-center gap-2">
                    <Settings2 className="w-5 h-5 text-slate-400" /> Mode Perhitungan
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-2">Ongkir, Pajak & Servis dibebankan:</label>
                      <select 
                        value={feeSplitMethod} 
                        onChange={(e) => setFeeSplitMethod(e.target.value)} 
                        className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-slate-400 cursor-pointer"
                      >
                        <option value="rata">Dibagi Rata (Sama besar)</option>
                        <option value="proporsional">Proporsional (Sesuai pesanan)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-2">Biar nggak repot transfer keriting:</label>
                      <select 
                        value={roundingTarget} 
                        onChange={(e) => setRoundingTarget(Number(e.target.value))} 
                        className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-slate-400 cursor-pointer"
                      >
                        <option value={0}>Sesuai Nominal Asli (Tanpa Pembulatan)</option>
                        <option value={100}>Bulatkan ke atas (Kelipatan Rp 100)</option>
                        <option value={500}>Bulatkan ke atas (Kelipatan Rp 500)</option>
                        <option value={1000}>Bulatkan ke atas (Kelipatan Rp 1.000)</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* KOLOM KANAN: Struk/Ringkasan (Desain Dark Green) */}
          <div className="lg:col-span-1">
            <div className="bg-[#1a3a30] rounded-[2.5rem] p-6 shadow-2xl text-slate-100 sticky top-6">
              <div className="flex items-center justify-between mb-8 border-b border-white/10 pb-5">
                <div className="flex items-center gap-3 text-emerald-400">
                  <div className="bg-emerald-500/20 p-2 rounded-xl">
                    <Receipt className="w-6 h-6" />
                  </div>
                  <h2 className="text-2xl font-black text-white tracking-wide">Tagihan</h2>
                </div>
                <button 
                  onClick={handleSaveHistory}
                  className="text-emerald-200 hover:text-white p-2.5 rounded-xl hover:bg-white/10 active:scale-95 transition-all bg-white/5"
                  title="Simpan ke Riwayat"
                >
                  <Save className="w-5 h-5" />
                </button>
              </div>

              {/* Detail per orang */}
              <div className="space-y-4 mb-8 max-h-[45vh] overflow-y-auto pr-2 custom-scrollbar">
                {calculations.personTotals.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-white/40 font-medium italic">Belum ada tagihan.</p>
                  </div>
                ) : (
                  calculations.personTotals.map((person, index) => (
                    <div key={index} className="bg-[#24473d] p-5 rounded-[1.5rem] border border-[#2e574a] relative overflow-hidden">
                      <div className="absolute top-0 left-0 w-1.5 h-full bg-emerald-500"></div>
                      <h3 className="font-bold text-xl mb-3 text-white">{person.name}</h3>
                      <div className="space-y-1.5 text-sm text-emerald-100/70 font-medium">
                        <div className="flex justify-between">
                          <span>Pesanan:</span> <span>{formatIDR(person.itemTotal)}</span>
                        </div>
                        {person.discountShare > 0 && (
                          <div className="flex justify-between text-lime-400">
                            <span>Diskon:</span> <span>-{formatIDR(person.discountShare)}</span>
                          </div>
                        )}
                        {(person.taxShare > 0 || person.serviceShare > 0 || person.otherShare > 0) && (
                          <div className="flex justify-between">
                            <span>Biaya Tambahan:</span>
                            <span>+{formatIDR(person.taxShare + person.serviceShare + person.otherShare)}</span>
                          </div>
                        )}
                      </div>
                      <div className="mt-4 pt-4 border-t border-[#376858] flex justify-between items-end">
                        <span className="font-bold text-white/70">Total Transfer:</span>
                        <span className="font-black text-emerald-400 text-2xl">{formatIDR(person.finalTotal)}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Total Keseluruhan (Struk) */}
              <div className="bg-[#112620] p-6 rounded-[1.5rem] border border-[#24473d] text-sm font-medium space-y-2 mb-8">
                <div className="flex justify-between text-white/60">
                  <span>Subtotal:</span> <span>{formatIDR(calculations.subtotal)}</span>
                </div>
                {calculations.discountAmount > 0 && (
                  <div className="flex justify-between text-lime-400">
                    <span>Diskon:</span> <span>-{formatIDR(calculations.discountAmount)}</span>
                  </div>
                )}
                {calculations.taxAmount > 0 && (
                  <div className="flex justify-between text-white/60">
                    <span>Tax ({taxPercent}%):</span> <span>{formatIDR(calculations.taxAmount)}</span>
                  </div>
                )}
                {calculations.serviceAmount > 0 && (
                  <div className="flex justify-between text-white/60">
                    <span>Service ({servicePercent}%):</span> <span>{formatIDR(calculations.serviceAmount)}</span>
                  </div>
                )}
                {calculations.otherAmount > 0 && (
                  <div className="flex justify-between text-teal-300">
                    <span>{otherFeeName || 'Lainnya'}:</span> <span>{formatIDR(calculations.otherAmount)}</span>
                  </div>
                )}
                
                {calculations.roundingDiff > 0 && (
                  <div className="flex justify-between text-amber-300/80 text-xs pt-1">
                    <span>Penyesuaian Pembulatan:</span> <span>+{formatIDR(calculations.roundingDiff)}</span>
                  </div>
                )}

                <div className="border-t-2 border-dashed border-[#2e574a] pt-4 mt-4 flex flex-col items-center justify-center text-center gap-1">
                  <span className="font-bold text-emerald-200/80 tracking-widest text-xs uppercase">Grand Total Struk</span>
                  <span className="font-black text-3xl text-white drop-shadow-lg">{formatIDR(calculations.grandTotal)}</span>
                </div>
              </div>

              {/* Action Buttons: Share & Copy */}
              <div className="flex flex-col gap-3">
                <button 
                  onClick={handleShareWhatsApp}
                  disabled={calculations.grandTotal === 0}
                  className="w-full bg-[#00d26a] hover:bg-[#00b85c] disabled:opacity-50 disabled:cursor-not-allowed text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 active:scale-95 transition-all shadow-lg"
                >
                  <MessageCircle className="w-5 h-5" /> Kirim Tagihan via WA
                </button>
                <button 
                  onClick={handleCopyText}
                  disabled={calculations.grandTotal === 0}
                  className="w-full bg-[#24473d] hover:bg-[#2e574a] disabled:opacity-50 disabled:cursor-not-allowed text-white py-3.5 rounded-2xl font-bold flex items-center justify-center gap-2 active:scale-95 transition-all border border-[#376858]"
                >
                  <Copy className="w-5 h-5" /> Salin Teks
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Modal History */}
        {showHistory && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-[2rem] p-6 lg:p-8 w-full max-w-lg shadow-2xl relative max-h-[85vh] flex flex-col animate-in zoom-in-95 duration-300">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-2xl font-extrabold text-slate-800 flex items-center gap-3">
                  <div className="bg-green-100 text-green-600 p-2 rounded-xl"><History className="w-6 h-6" /></div>
                  Riwayat Nongkrong
                </h3>
                <button onClick={() => setShowHistory(false)} className="text-slate-400 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-full p-2 transition-colors active:scale-95">
                  <X className="w-6 h-6" />
                </button>
              </div>
              
              <div className="overflow-y-auto pr-2 space-y-4 custom-scrollbar">
                {historyList.length === 0 ? (
                  <p className="text-center text-slate-500 font-medium py-10 bg-slate-50 rounded-3xl border border-dashed border-slate-200">Belum ada riwayat tersimpan.<br/>Rajin-rajin nongkrong dong! 😉</p>
                ) : (
                  historyList.map(entry => (
                    <div key={entry.id} className="border-2 border-green-50 rounded-2xl p-5 bg-white hover:border-green-200 hover:shadow-md transition-all">
                      <div className="flex justify-between items-start mb-3">
                        <h4 className="font-bold text-lg text-slate-800">{entry.title}</h4>
                        <div className="flex items-center gap-2">
                          <span className="bg-slate-100 text-slate-600 px-3 py-1 rounded-lg text-xs font-bold">{new Date(entry.date).toLocaleDateString()}</span>
                          <button onClick={() => handleDeleteHistory(entry.id)} className="text-red-400 hover:text-red-600 bg-red-50 hover:bg-red-100 p-1.5 rounded-lg transition-colors" title="Hapus Riwayat">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <div className="text-sm font-bold text-green-600 mb-4 flex items-center gap-1.5">
                        <Users className="w-4 h-4"/> {entry.peopleCount} Orang Patungan
                      </div>
                      <div className="space-y-1.5 text-sm font-medium border-t-2 border-dashed border-slate-100 pt-3">
                        {entry.peopleData.map((p, idx) => (
                          <div key={idx} className="flex justify-between">
                            <span className="text-slate-600">{p.name}</span>
                            <span className="font-bold text-slate-800">{formatIDR(p.total)}</span>
                          </div>
                        ))}
                      </div>
                      <div className="mt-4 pt-4 border-t-2 border-slate-100 flex justify-between items-center bg-green-50/50 -mx-5 -mb-5 p-5 rounded-b-2xl">
                        <span className="font-bold text-green-800">Total Tagihan:</span>
                        <span className="font-black text-xl text-green-600">{formatIDR(entry.grandTotal)}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* Modal OCR Scanner Nyata */}
        {showScanner && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-[2.5rem] p-8 w-full max-w-md shadow-2xl relative animate-in zoom-in-95 duration-300">
              <button onClick={() => {setShowScanner(false); setScannedImage(null); setIsScanning(false);}} className="absolute top-6 right-6 text-slate-400 hover:text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-full p-2 transition-colors active:scale-95">
                <X className="w-5 h-5" />
              </button>
              <div className="text-center mb-8 mt-2">
                <div className="bg-emerald-100 w-20 h-20 rounded-[1.5rem] flex items-center justify-center mx-auto mb-5 shadow-inner">
                  <Camera className="w-10 h-10 text-emerald-600" />
                </div>
                <h3 className="text-2xl font-black text-slate-800">Scan Struk Ajaib ✨</h3>
                <p className="text-slate-500 font-medium mt-2">Nggak usah ngetik manual. Foto struknya, biarkan AI yang kerja!</p>
              </div>
              {!scannedImage ? (
                <label className="border-4 border-dashed border-emerald-100 bg-emerald-50/50 hover:bg-emerald-50 hover:border-emerald-300 transition-all duration-300 rounded-[2rem] p-10 flex flex-col items-center justify-center cursor-pointer group active:scale-95">
                  <div className="bg-white p-4 rounded-full shadow-md mb-4 group-hover:scale-110 group-hover:shadow-lg transition-transform duration-300 text-emerald-500">
                    <Upload className="w-8 h-8" />
                  </div>
                  <span className="text-lg font-extrabold text-emerald-700">Pilih Foto / Kamera</span>
                  <span className="text-sm font-medium text-emerald-500/70 mt-1">Otomatis deteksi teks dari gambar</span>
                  <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleImageUpload} />
                </label>
              ) : (
                <div className="text-center">
                  <div className="relative rounded-[2rem] overflow-hidden mb-4 border-4 border-emerald-100 shadow-inner h-72 bg-slate-100">
                    <img src={scannedImage} alt="Struk" className="w-full h-full object-cover" />
                    {isScanning && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/80 backdrop-blur-md">
                        <Loader2 className="w-12 h-12 text-emerald-400 animate-spin mb-4" />
                        <span className="text-white font-bold text-lg">Membaca Teks Struk...</span>
                        <p className="text-emerald-200/70 text-sm mt-1">AI Tesseract sedang bekerja 🤖</p>
                        <div className="w-48 h-2 bg-white/10 rounded-full mt-6 overflow-hidden relative">
                          <div className="absolute top-0 left-0 h-full bg-gradient-to-r from-emerald-400 to-green-500 w-full animate-pulse rounded-full"></div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default App;