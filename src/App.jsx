import React, { useState, useMemo, useEffect } from 'react';
import { 
  Users, Receipt, Plus, Trash2, CheckCircle2, Calculator, Percent, 
  UserPlus, Utensils, X, Share2, Copy, History, Save, Tag, 
  MessageCircle, Settings2, Moon, Sun, Dices, Ticket, Trophy, BatteryLow
} from 'lucide-react';

const App = () => {
  // State Utama
  const [darkMode, setDarkMode] = useState(false);
  const [people, setPeople] = useState([{ id: 1, name: 'Andi' }, { id: 2, name: 'Budi' }]);
  const [newPersonName, setNewPersonName] = useState('');
  
  const [items, setItems] = useState([
    { id: 1, name: 'Nasi Goreng Spesial', price: 45000, sharedBy: [1] },
    { id: 2, name: 'Es Teh Manis', price: 8000, sharedBy: [1, 2] },
    { id: 3, name: 'Kerupuk', price: 5000, sharedBy: [2] }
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

  // State Fitur UI (History, Toast, Modals)
  const [showHistory, setShowHistory] = useState(false);
  const [historyList, setHistoryList] = useState([]);
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });
  
  // State Seru (Roulette & Estetik)
  const [showEstetik, setShowEstetik] = useState(false);
  const [showRoulette, setShowRoulette] = useState(false);
  const [rouletteType, setRouletteType] = useState('traktir'); // 'traktir' | 'receh'
  const [rouletteResult, setRouletteResult] = useState('');
  const [isSpinning, setIsSpinning] = useState(false);

  useEffect(() => {
    const savedHistory = localStorage.getItem('splitmate_history');
    if (savedHistory) {
      try { setHistoryList(JSON.parse(savedHistory)); } 
      catch (e) { console.error("Gagal memuat riwayat", e); }
    }
  }, []);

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
    setItems([...items, { id: Date.now(), name: newItemName.trim(), price: parseFloat(newItemPrice), sharedBy: [] }]);
    setNewItemName('');
    setNewItemPrice('');
  };

  const removeItem = (idToRemove) => setItems(items.filter(item => item.id !== idToRemove));

  const togglePersonShare = (itemId, personId) => {
    setItems(items.map(item => {
      if (item.id === itemId) {
        const isShared = item.sharedBy.includes(personId);
        return { ...item, sharedBy: isShared ? item.sharedBy.filter(id => id !== personId) : [...item.sharedBy, personId] };
      }
      return item;
    }));
  };

  const calculations = useMemo(() => {
    let subtotal = 0;
    const personTotals = {};

    people.forEach(p => {
      personTotals[p.id] = { name: p.name, itemTotal: 0, discountShare: 0, taxShare: 0, serviceShare: 0, otherShare: 0, finalTotal: 0 };
    });

    items.forEach(item => {
      subtotal += item.price;
      const shareCount = item.sharedBy.length;
      if (shareCount > 0) {
        const costPerPerson = item.price / shareCount;
        item.sharedBy.forEach(personId => {
          if (personTotals[personId]) personTotals[personId].itemTotal += costPerPerson;
        });
      }
    });

    let discountAmount = discountType === 'percent' ? subtotal * ((discountValue || 0) / 100) : (discountValue || 0);
    if (discountAmount > subtotal) discountAmount = subtotal; 
    
    const subtotalAfterDiscount = subtotal - discountAmount;
    const taxAmount = subtotalAfterDiscount * ((taxPercent || 0) / 100);
    const serviceAmount = subtotalAfterDiscount * ((servicePercent || 0) / 100);
    const otherAmount = otherFeeType === 'percent' ? subtotalAfterDiscount * ((otherFeeValue || 0) / 100) : (otherFeeValue || 0);

    const rawGrandTotal = subtotalAfterDiscount + taxAmount + serviceAmount + otherAmount;
    let calculatedGrandTotal = 0;
    const peopleCount = people.length;

    let highestTotal = -1;
    let lowestTotal = Infinity;
    let hedonId = null;
    let bpjsId = null;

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
        
        let rawTotal = personTotals[p.id].itemTotal - personTotals[p.id].discountShare + personTotals[p.id].taxShare + personTotals[p.id].serviceShare + personTotals[p.id].otherShare;
        personTotals[p.id].finalTotal = roundingTarget > 0 ? Math.ceil(rawTotal / roundingTarget) * roundingTarget : Math.round(rawTotal);
        calculatedGrandTotal += personTotals[p.id].finalTotal;

        // Cek gelar julid
        if (personTotals[p.id].finalTotal > highestTotal) { highestTotal = personTotals[p.id].finalTotal; hedonId = p.id; }
        if (personTotals[p.id].finalTotal > 0 && personTotals[p.id].finalTotal < lowestTotal) { lowestTotal = personTotals[p.id].finalTotal; bpjsId = p.id; }
      });
    }

    // Hindari gelar ganda jika tagihan sama
    if (hedonId === bpjsId) { hedonId = null; bpjsId = null; }

    return {
      subtotal, discountAmount, taxAmount, serviceAmount, otherAmount,
      roundingDiff: calculatedGrandTotal - rawGrandTotal,
      grandTotal: calculatedGrandTotal, 
      personTotals: Object.values(personTotals).map(p => ({
        ...p,
        isHedon: p.name === (personTotals[hedonId]?.name),
        isBPJS: p.name === (personTotals[bpjsId]?.name)
      }))
    };
  }, [people, items, taxPercent, servicePercent, discountType, discountValue, otherFeeType, otherFeeValue, feeSplitMethod, roundingTarget]);

  const formatIDR = (number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(Math.round(number));

  const playRoulette = (type) => {
    if (people.length === 0) return showToast('Tambahin temennya dulu bos!', 'error');
    if (type === 'receh' && calculations.roundingDiff <= 0) return showToast('Gak ada sisa pembulatan/receh buat diundi!', 'error');
    
    setRouletteType(type);
    setShowRoulette(true);
    setIsSpinning(true);
    setRouletteResult('');

    let counter = 0;
    const interval = setInterval(() => {
      setRouletteResult(people[counter % people.length].name);
      counter++;
    }, 80);

    setTimeout(() => {
      clearInterval(interval);
      const winner = people[Math.floor(Math.random() * people.length)].name;
      setRouletteResult(winner);
      setIsSpinning(false);
    }, 2500);
  };

  const generateSummaryText = () => {
    let text = `🧾 *Tagihan SplitMate*\n🗓️ ${new Date().toLocaleDateString('id-ID')}\n\n*Rincian per Orang:*\n`;
    calculations.personTotals.forEach(p => {
      text += `👤 ${p.name}: ${formatIDR(p.finalTotal)} ${p.isHedon ? '👑' : p.isBPJS ? '🪫' : ''}\n`;
    });
    text += `\n*GRAND TOTAL: ${formatIDR(calculations.grandTotal)}*\n\n`;
    text += `Dihitung dengan adil dan beradab via SplitMate. 💸`;
    return text;
  };

  const handleShareWhatsApp = () => window.open(`https://wa.me/?text=${encodeURIComponent(generateSummaryText())}`, '_blank');

  const handleCopyText = async () => {
    const text = generateSummaryText();
    if (navigator.clipboard && window.isSecureContext) {
      try { await navigator.clipboard.writeText(text); return showToast('Teks berhasil disalin!'); } catch (err) {}
    }
    const textArea = document.createElement('textarea');
    textArea.value = text; textArea.style.position = 'fixed'; textArea.style.opacity = '0';
    document.body.appendChild(textArea); textArea.select(); document.execCommand('copy');
    document.body.removeChild(textArea); showToast('Teks berhasil disalin!');
  };

  const handleSaveHistory = () => {
    if (calculations.grandTotal === 0) return showToast('Belum ada tagihan untuk disimpan', 'error');
    const newEntry = {
      id: Date.now(), date: new Date().toISOString(), title: `Nongkrong ${new Date().toLocaleDateString('id-ID')}`,
      grandTotal: calculations.grandTotal, peopleCount: people.length,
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
    <div className={`min-h-screen font-sans transition-colors duration-300 ${darkMode ? 'dark bg-[#0f172a]' : 'bg-[#f0fdf4]'}`}>
      <div className="dark:text-slate-200 text-slate-800 p-4 md:p-8 relative selection:bg-emerald-300 dark:selection:bg-emerald-700">
        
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
              <div className="bg-gradient-to-br from-emerald-400 to-green-600 p-3.5 rounded-3xl shadow-lg shadow-emerald-300/50 dark:shadow-emerald-900/50 transform -rotate-3 hover:rotate-0 transition-transform duration-300">
                <Calculator className="text-white w-8 h-8" />
              </div>
              <div>
                <h1 className="text-4xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-green-600 dark:from-emerald-400 dark:to-green-400">
                  SplitMate
                </h1>
                <p className="text-emerald-700/70 dark:text-emerald-400/70 font-medium mt-0.5">Bagi tagihan nongkrong, tanpa drama! 💸</p>
              </div>
            </div>
            <div className="flex gap-3">
              <button 
                onClick={() => setDarkMode(!darkMode)}
                className="flex items-center justify-center bg-white dark:bg-slate-800 border-2 border-emerald-100 dark:border-slate-700 text-slate-700 dark:text-amber-400 w-12 h-12 rounded-2xl hover:bg-emerald-50 dark:hover:bg-slate-700 active:scale-95 transition-all shadow-sm"
              >
                {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>
              <button 
                onClick={() => setShowHistory(true)}
                className="flex items-center gap-2 bg-white dark:bg-slate-800 border-2 border-emerald-100 dark:border-slate-700 text-emerald-700 dark:text-emerald-400 px-5 py-2.5 rounded-2xl font-bold hover:bg-emerald-50 dark:hover:bg-slate-700 active:scale-95 transition-all shadow-sm"
              >
                <History className="w-5 h-5" />
                Riwayat
              </button>
            </div>
          </header>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
            
            { }
            <div className="lg:col-span-2 space-y-6">
              
              {/* Bagian 1: Teman */}
              <section className="bg-white dark:bg-slate-800 rounded-[2rem] p-6 lg:p-8 shadow-sm border-2 border-emerald-50 dark:border-slate-700 transition-colors">
                <div className="flex items-center gap-3 mb-5">
                  <div className="bg-emerald-100 dark:bg-emerald-900/50 p-2.5 rounded-2xl text-emerald-600 dark:text-emerald-400">
                    <Users className="w-6 h-6" />
                  </div>
                  <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Yuk, Siapa Aja Nih? 👯‍♂️</h2>
                </div>
                
                <form onSubmit={addPerson} className="flex gap-3 mb-6">
                  <input
                    type="text" placeholder="Nama bestie kamu (ex: Citra)" value={newPersonName} onChange={(e) => setNewPersonName(e.target.value)}
                    className="flex-1 bg-emerald-50/50 dark:bg-slate-900 border-2 border-emerald-100 dark:border-slate-700 rounded-2xl px-5 py-4 font-medium focus:outline-none focus:border-emerald-400 dark:focus:border-emerald-500 dark:text-white transition-colors"
                  />
                  <button type="submit" className="bg-emerald-500 hover:bg-emerald-600 text-white px-6 py-4 rounded-2xl font-bold flex items-center gap-2 transition-all active:scale-95 shadow-md shadow-emerald-500/20">
                    <UserPlus className="w-5 h-5" />
                    <span className="hidden sm:inline">Tambah</span>
                  </button>
                </form>

                <div className="flex flex-wrap gap-2.5">
                  {people.map(person => (
                    <div key={person.id} className="bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-300 px-5 py-2.5 rounded-full flex items-center gap-2.5 text-sm font-bold border-2 border-emerald-100 dark:border-slate-600 shadow-sm transition-all group">
                      {person.name}
                      <button onClick={() => removePerson(person.id)} className="text-emerald-300 dark:text-slate-400 hover:text-red-500 dark:hover:text-red-400 bg-emerald-50 dark:bg-slate-800 group-hover:bg-red-50 dark:group-hover:bg-red-900/30 rounded-full p-1.5 transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                  {people.length === 0 && <p className="text-slate-400 text-sm font-medium italic py-2">Belum ada teman, kesepian amat.</p>}
                </div>
              </section>

              {/* Bagian 2: Daftar Pesanan */}
              <section className="bg-white dark:bg-slate-800 rounded-[2rem] p-6 lg:p-8 shadow-sm border-2 border-emerald-50 dark:border-slate-700 transition-colors">
                <div className="flex items-center gap-3 mb-6">
                  <div className="bg-amber-100 dark:bg-amber-900/30 p-2.5 rounded-2xl text-amber-500">
                    <Utensils className="w-6 h-6" />
                  </div>
                  <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Daftar Makan/Minum 🍕</h2>
                </div>

                <form onSubmit={addItem} className="flex flex-col sm:flex-row gap-3 mb-8">
                  <input
                    type="text" placeholder="Nama menu (ex: Nasi Goreng)" value={newItemName} onChange={(e) => setNewItemName(e.target.value)}
                    className="flex-[2] bg-emerald-50/50 dark:bg-slate-900 border-2 border-emerald-100 dark:border-slate-700 rounded-2xl px-5 py-4 font-medium focus:outline-none focus:border-amber-400 dark:text-white transition-colors"
                  />
                  <input
                    type="number" placeholder="Harga (Rp)" value={newItemPrice} onChange={(e) => setNewItemPrice(e.target.value)}
                    className="flex-1 bg-emerald-50/50 dark:bg-slate-900 border-2 border-emerald-100 dark:border-slate-700 rounded-2xl px-5 py-4 font-medium focus:outline-none focus:border-amber-400 dark:text-white transition-colors"
                  />
                  <button type="submit" className="bg-amber-500 hover:bg-amber-600 text-white px-6 py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all active:scale-95 shadow-md shadow-amber-500/20">
                    <Plus className="w-6 h-6" />
                  </button>
                </form>

                <div className="space-y-4">
                  {items.length === 0 ? (
                    <div className="text-center py-12 bg-emerald-50/50 dark:bg-slate-900/50 rounded-3xl border-2 border-dashed border-emerald-200 dark:border-slate-700 flex flex-col items-center">
                      <Receipt className="w-12 h-12 text-emerald-300 dark:text-slate-600 mb-4" />
                      <span className="text-emerald-700/60 dark:text-slate-400 font-bold">Belum ada pesanan nih, masukin yuk!</span>
                    </div>
                  ) : (
                    items.map(item => (
                      <div key={item.id} className="bg-white dark:bg-slate-900 border-2 border-emerald-50 dark:border-slate-700 rounded-3xl p-5 shadow-sm hover:border-emerald-200 dark:hover:border-slate-500 transition-all">
                        <div className="flex justify-between items-start mb-4">
                          <div>
                            <h3 className="font-bold text-slate-800 dark:text-slate-200 text-xl">{item.name}</h3>
                            <p className="text-amber-500 font-extrabold text-lg">{formatIDR(item.price)}</p>
                          </div>
                          <button onClick={() => removeItem(item.id)} className="text-slate-300 dark:text-slate-500 hover:text-red-500 p-2.5 bg-slate-50 dark:bg-slate-800 rounded-2xl hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors">
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>
                        
                        <div className="mt-2 pt-4 border-t-2 border-dashed border-emerald-50 dark:border-slate-700">
                          <p className="text-xs text-emerald-600/70 dark:text-slate-400 mb-3 font-bold uppercase tracking-wider">Siapa aja yang makan ini?</p>
                          <div className="flex flex-wrap gap-2.5">
                            {people.map(person => {
                              const isSelected = item.sharedBy.includes(person.id);
                              return (
                                <button
                                  key={person.id} onClick={() => togglePersonShare(item.id, person.id)}
                                  className={`px-4 py-2.5 rounded-2xl text-sm font-bold flex items-center gap-2 transition-all active:scale-95
                                    ${isSelected ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/30' : 'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-2 border-slate-100 dark:border-slate-700 hover:border-emerald-300 dark:hover:border-emerald-500'}`}
                                >
                                  {isSelected && <CheckCircle2 className="w-4 h-4" />} {person.name}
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
              
              {/* Bagian 3: Diskon & Biaya Ekstra */}
              <section className="bg-white dark:bg-slate-800 rounded-[2rem] p-6 lg:p-8 shadow-sm border-2 border-emerald-50 dark:border-slate-700 transition-colors">
                <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-6 flex items-center gap-3">
                  <div className="bg-teal-100 dark:bg-teal-900/30 p-2.5 rounded-2xl text-teal-600 dark:text-teal-400"><Tag className="w-5 h-5" /></div>
                  Diskon & Biaya Ekstra 💸
                </h2>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="bg-lime-50/50 dark:bg-slate-900/50 rounded-3xl p-5 border-2 border-lime-100 dark:border-slate-700">
                    <label className="block text-sm font-bold text-lime-800 dark:text-slate-300 mb-3">Diskon Promo (Total)</label>
                    <div className="flex gap-2">
                      <select value={discountType} onChange={(e) => setDiscountType(e.target.value)} className="bg-white dark:bg-slate-800 border-2 border-lime-200 dark:border-slate-600 rounded-2xl px-4 py-3 font-bold text-slate-700 dark:text-slate-200 focus:outline-none">
                        <option value="percent">%</option>
                        <option value="nominal">Rp</option>
                      </select>
                      <input type="number" value={discountValue || ''} onChange={(e) => setDiscountValue(parseFloat(e.target.value) || 0)} placeholder="0" className="w-full bg-white dark:bg-slate-800 border-2 border-lime-200 dark:border-slate-600 rounded-2xl px-4 py-3 font-bold dark:text-white focus:outline-none" />
                    </div>
                  </div>

                  <div className="bg-emerald-50/50 dark:bg-slate-900/50 rounded-3xl p-5 border-2 border-emerald-100 dark:border-slate-700">
                    <label className="block text-sm font-bold text-emerald-800 dark:text-slate-300 mb-3">Pajak & Servis Resto</label>
                    <div className="flex gap-3">
                      <div className="flex-1">
                        <div className="text-xs font-bold text-emerald-700 dark:text-slate-400 mb-1.5">Tax %</div>
                        <input type="number" value={taxPercent || ''} onChange={(e) => setTaxPercent(parseFloat(e.target.value) || 0)} placeholder="0" className="w-full bg-white dark:bg-slate-800 border-2 border-emerald-200 dark:border-slate-600 rounded-2xl px-4 py-3 font-bold dark:text-white focus:outline-none" />
                      </div>
                      <div className="flex-1">
                        <div className="text-xs font-bold text-emerald-700 dark:text-slate-400 mb-1.5">Service %</div>
                        <input type="number" value={servicePercent || ''} onChange={(e) => setServicePercent(parseFloat(e.target.value) || 0)} placeholder="0" className="w-full bg-white dark:bg-slate-800 border-2 border-emerald-200 dark:border-slate-600 rounded-2xl px-4 py-3 font-bold dark:text-white focus:outline-none" />
                      </div>
                    </div>
                  </div>

                  <div className="bg-teal-50/50 dark:bg-slate-900/50 rounded-3xl p-5 border-2 border-teal-100 dark:border-slate-700 md:col-span-2">
                    <label className="block text-sm font-bold text-teal-800 dark:text-slate-300 mb-3">Biaya Lain (Ongkir / Parkir)</label>
                    <div className="flex flex-col sm:flex-row gap-3">
                      <input type="text" value={otherFeeName} onChange={(e) => setOtherFeeName(e.target.value)} placeholder="Nama Biaya" className="flex-1 bg-white dark:bg-slate-800 border-2 border-teal-200 dark:border-slate-600 rounded-2xl px-4 py-3 font-bold dark:text-white focus:outline-none" />
                      <div className="flex gap-2 flex-1">
                        <select value={otherFeeType} onChange={(e) => setOtherFeeType(e.target.value)} className="bg-white dark:bg-slate-800 border-2 border-teal-200 dark:border-slate-600 rounded-2xl px-4 py-3 font-bold text-slate-700 dark:text-slate-200 focus:outline-none">
                          <option value="nominal">Rp</option><option value="percent">%</option>
                        </select>
                        <input type="number" value={otherFeeValue || ''} onChange={(e) => setOtherFeeValue(parseFloat(e.target.value) || 0)} placeholder="0" className="w-full bg-white dark:bg-slate-800 border-2 border-teal-200 dark:border-slate-600 rounded-2xl px-4 py-3 font-bold dark:text-white focus:outline-none" />
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-50 dark:bg-slate-900 rounded-3xl p-5 border-2 border-slate-100 dark:border-slate-700 md:col-span-2">
                    <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-2"><Settings2 className="w-5 h-5 text-slate-400" /> Mode Perhitungan</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div>
                        <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2">Ongkir, Pajak & Servis dibebankan:</label>
                        <select value={feeSplitMethod} onChange={(e) => setFeeSplitMethod(e.target.value)} className="w-full bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-600 rounded-2xl px-4 py-3 text-sm font-bold dark:text-white focus:outline-none">
                          <option value="rata">Dibagi Rata (Sama besar)</option><option value="proporsional">Proporsional (Sesuai pesanan)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2">Biar nggak repot transfer keriting:</label>
                        <select value={roundingTarget} onChange={(e) => setRoundingTarget(Number(e.target.value))} className="w-full bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-600 rounded-2xl px-4 py-3 text-sm font-bold dark:text-white focus:outline-none">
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

            { }
            <div className="lg:col-span-1">
              <div className="bg-[#0f291e] rounded-[2.5rem] p-6 shadow-2xl text-slate-100 sticky top-6 border border-[#1b4332]">
                <div className="flex items-center justify-between mb-6 border-b border-white/10 pb-5">
                  <div className="flex items-center gap-3 text-emerald-400">
                    <div className="bg-emerald-500/20 p-2.5 rounded-2xl"><Receipt className="w-6 h-6" /></div>
                    <h2 className="text-2xl font-black text-white tracking-wide">Tagihan</h2>
                  </div>
                  <button onClick={handleSaveHistory} className="text-emerald-200 hover:text-white p-2.5 rounded-2xl hover:bg-white/10 active:scale-95 transition-all bg-white/5" title="Simpan ke Riwayat"><Save className="w-5 h-5" /></button>
                </div>

                {/* Daftar Detail Struk Julid */}
                <div className="space-y-4 mb-6 max-h-[35vh] overflow-y-auto pr-2 custom-scrollbar">
                  {calculations.personTotals.length === 0 ? (
                    <div className="text-center py-8"><p className="text-white/40 font-medium italic">Belum ada tagihan.</p></div>
                  ) : (
                    calculations.personTotals.map((person, index) => (
                      <div key={index} className="bg-[#1b4332] p-5 rounded-3xl border border-[#2d6a4f] relative overflow-hidden group">
                        <div className="absolute top-0 left-0 w-1.5 h-full bg-emerald-500"></div>
                        <div className="flex justify-between items-start mb-2">
                          <h3 className="font-bold text-xl text-white">{person.name}</h3>
                          {/* Label Julid */}
                          {person.isHedon && <span className="bg-amber-500/20 text-amber-300 text-xs font-bold px-2.5 py-1 rounded-lg flex items-center gap-1 border border-amber-500/30"><Trophy className="w-3 h-3"/> Si Paling Hedon</span>}
                          {person.isBPJS && <span className="bg-slate-700/50 text-slate-300 text-xs font-bold px-2.5 py-1 rounded-lg flex items-center gap-1 border border-slate-600"><BatteryLow className="w-3 h-3"/> Kaum BPJS</span>}
                        </div>
                        
                        <div className="space-y-1.5 text-sm text-emerald-100/70 font-medium mt-3">
                          <div className="flex justify-between"><span>Pesanan:</span> <span>{formatIDR(person.itemTotal)}</span></div>
                          {person.discountShare > 0 && <div className="flex justify-between text-lime-400"><span>Diskon:</span> <span>-{formatIDR(person.discountShare)}</span></div>}
                          {(person.taxShare > 0 || person.serviceShare > 0 || person.otherShare > 0) && (
                            <div className="flex justify-between"><span>Biaya Tambahan:</span> <span>+{formatIDR(person.taxShare + person.serviceShare + person.otherShare)}</span></div>
                          )}
                        </div>
                        <div className="mt-4 pt-4 border-t border-[#2d6a4f] flex justify-between items-end">
                          <span className="font-bold text-white/70">Total Transfer:</span>
                          <span className="font-black text-emerald-400 text-2xl">{formatIDR(person.finalTotal)}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Total Keseluruhan (Struk) */}
                <div className="bg-[#081c15] p-6 rounded-3xl border border-[#1b4332] text-sm font-medium space-y-2.5 mb-6">
                  <div className="flex justify-between text-white/60"><span>Subtotal:</span> <span>{formatIDR(calculations.subtotal)}</span></div>
                  {calculations.discountAmount > 0 && <div className="flex justify-between text-lime-400"><span>Diskon:</span> <span>-{formatIDR(calculations.discountAmount)}</span></div>}
                  {calculations.taxAmount > 0 && <div className="flex justify-between text-white/60"><span>Tax ({taxPercent}%):</span> <span>{formatIDR(calculations.taxAmount)}</span></div>}
                  {calculations.serviceAmount > 0 && <div className="flex justify-between text-white/60"><span>Service ({servicePercent}%):</span> <span>{formatIDR(calculations.serviceAmount)}</span></div>}
                  {calculations.otherAmount > 0 && <div className="flex justify-between text-teal-300"><span>{otherFeeName || 'Lainnya'}:</span> <span>{formatIDR(calculations.otherAmount)}</span></div>}
                  {calculations.roundingDiff > 0 && <div className="flex justify-between text-amber-300/80 text-xs pt-1"><span>Sisa Pembulatan (Receh):</span> <span>+{formatIDR(calculations.roundingDiff)}</span></div>}

                  <div className="border-t-2 border-dashed border-[#2d6a4f] pt-4 mt-4 flex flex-col items-center text-center gap-1">
                    <span className="font-bold text-emerald-200/80 tracking-widest text-xs uppercase">Grand Total</span>
                    <span className="font-black text-3xl text-white drop-shadow-lg">{formatIDR(calculations.grandTotal)}</span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3 mb-3">
                    <button onClick={() => playRoulette('traktir')} className="bg-amber-500 hover:bg-amber-600 text-amber-950 py-3 rounded-2xl font-bold flex flex-col items-center justify-center gap-1 active:scale-95 transition-all text-xs">
                      <Dices className="w-5 h-5 mb-0.5" /> Undi Siapa Traktir
                    </button>
                    <button onClick={() => playRoulette('receh')} className="bg-slate-700 hover:bg-slate-600 text-slate-100 py-3 rounded-2xl font-bold flex flex-col items-center justify-center gap-1 active:scale-95 transition-all text-xs border border-slate-600">
                      <Dices className="w-5 h-5 mb-0.5" /> Undi Tumbal Receh
                    </button>
                  </div>

                  <button onClick={() => setShowEstetik(true)} disabled={calculations.grandTotal === 0} className="w-full bg-[#2d6a4f] hover:bg-[#40916c] disabled:opacity-50 text-white py-3.5 rounded-2xl font-bold flex items-center justify-center gap-2 active:scale-95 transition-all">
                    <Ticket className="w-5 h-5" /> ✨ Struk Estetik (IG Story)
                  </button>
                  <button onClick={handleShareWhatsApp} disabled={calculations.grandTotal === 0} className="w-full bg-[#00d26a] hover:bg-[#00b85c] disabled:opacity-50 text-white py-3.5 rounded-2xl font-bold flex items-center justify-center gap-2 active:scale-95 transition-all shadow-lg">
                    <MessageCircle className="w-5 h-5" /> Kirim Tagihan (WA)
                  </button>
                  <button onClick={handleCopyText} disabled={calculations.grandTotal === 0} className="w-full bg-transparent hover:bg-white/10 border border-white/20 disabled:opacity-50 text-white py-3 rounded-2xl font-bold flex items-center justify-center gap-2 active:scale-95 transition-all">
                    <Copy className="w-4 h-4" /> Salin Teks
                  </button>
                </div>
              </div>
            </div>
          </div>

          { }
          {/* Modal History */}
          {showHistory && (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
              <div className="bg-white dark:bg-slate-800 rounded-[2rem] p-6 lg:p-8 w-full max-w-lg shadow-2xl relative max-h-[85vh] flex flex-col animate-in zoom-in-95 duration-300">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-2xl font-extrabold text-slate-800 dark:text-white flex items-center gap-3">
                    <div className="bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 p-2 rounded-xl"><History className="w-6 h-6" /></div>
                    Riwayat Nongkrong
                  </h3>
                  <button onClick={() => setShowHistory(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white bg-slate-100 dark:bg-slate-700 rounded-full p-2 transition-colors active:scale-95"><X className="w-6 h-6" /></button>
                </div>
                <div className="overflow-y-auto pr-2 space-y-4 custom-scrollbar">
                  {historyList.length === 0 ? (
                    <p className="text-center text-slate-500 dark:text-slate-400 font-medium py-10 bg-slate-50 dark:bg-slate-900/50 rounded-3xl border border-dashed border-slate-200 dark:border-slate-700">Belum ada riwayat tersimpan.<br/>Rajin-rajin nongkrong dong! 😉</p>
                  ) : (
                    historyList.map(entry => (
                      <div key={entry.id} className="border-2 border-emerald-50 dark:border-slate-700 rounded-3xl p-5 bg-white dark:bg-slate-900 hover:border-emerald-200 transition-all">
                        <div className="flex justify-between items-start mb-3">
                          <h4 className="font-bold text-lg text-slate-800 dark:text-white">{entry.title}</h4>
                          <div className="flex items-center gap-2">
                            <span className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-3 py-1 rounded-lg text-xs font-bold">{new Date(entry.date).toLocaleDateString()}</span>
                            <button onClick={() => handleDeleteHistory(entry.id)} className="text-red-400 hover:text-red-600 bg-red-50 dark:bg-red-900/30 p-1.5 rounded-lg transition-colors"><Trash2 className="w-4 h-4" /></button>
                          </div>
                        </div>
                        <div className="space-y-1.5 text-sm font-medium border-t-2 border-dashed border-slate-100 dark:border-slate-800 pt-3 mt-3">
                          {entry.peopleData.map((p, idx) => (
                            <div key={idx} className="flex justify-between dark:text-slate-300">
                              <span>{p.name}</span><span className="font-bold">{formatIDR(p.total)}</span>
                            </div>
                          ))}
                        </div>
                        <div className="mt-4 pt-4 border-t-2 border-slate-100 dark:border-slate-800 flex justify-between items-center bg-emerald-50/50 dark:bg-slate-800 -mx-5 -mb-5 p-5 rounded-b-3xl">
                          <span className="font-bold text-emerald-800 dark:text-emerald-400">Total Tagihan:</span>
                          <span className="font-black text-xl text-emerald-600 dark:text-emerald-300">{formatIDR(entry.grandTotal)}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Modal Roulette */}
          {showRoulette && (
            <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <div className="bg-white dark:bg-slate-800 rounded-[2.5rem] p-8 w-full max-w-sm shadow-2xl text-center relative overflow-hidden">
                {!isSpinning && (
                  <button onClick={() => setShowRoulette(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 dark:hover:text-white bg-slate-100 dark:bg-slate-700 rounded-full p-2 transition-colors z-10"><X className="w-5 h-5" /></button>
                )}
                
                <h3 className="text-xl font-bold text-slate-500 dark:text-slate-400 mb-6 uppercase tracking-wider">
                  {rouletteType === 'traktir' ? '🎯 Pencarian Sponsor Utama' : '🪙 Tumbal Sisa Receh'}
                </h3>
                
                <div className={`h-40 flex items-center justify-center bg-slate-50 dark:bg-slate-900 rounded-[2rem] border-4 ${isSpinning ? 'border-amber-400 border-dashed animate-pulse' : 'border-emerald-500'} mb-8 shadow-inner`}>
                  <span className={`text-4xl font-black ${isSpinning ? 'text-slate-400 blur-[1px]' : 'text-emerald-600 dark:text-emerald-400 text-5xl scale-110'} transition-all duration-300`}>
                    {rouletteResult || '?'}
                  </span>
                </div>

                {!isSpinning && (
                  <div className="animate-in slide-in-from-bottom-4 fade-in duration-500">
                    <p className="text-lg font-bold text-slate-800 dark:text-white mb-2">Selamat, <span className="text-emerald-500">{rouletteResult}</span>! 🎉</p>
                    <p className="text-slate-500 dark:text-slate-400 text-sm">
                      {rouletteType === 'traktir' ? 'Hari ini kamu yang traktir semuanya ya! Jangan lupa gesek kartu.' : `Kamu terpilih untuk nombokin sisa pembulatan ${formatIDR(calculations.roundingDiff)}.`}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Modal Struk Estetik (IG Story) */}
          {showEstetik && (
            <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-50 flex flex-col items-center justify-center p-4">
              <button onClick={() => setShowEstetik(false)} className="absolute top-6 right-6 text-white/50 hover:text-white bg-white/10 rounded-full p-3 transition-colors"><X className="w-6 h-6" /></button>
              <p className="text-white/60 mb-4 font-medium flex items-center gap-2"><Ticket className="w-4 h-4"/> Screenshot layar ini untuk IG Story!</p>
              
              {/* Receipt Container */}
              <div className="bg-[#fdfbf7] text-black w-full max-w-[340px] p-8 shadow-2xl relative" style={{ fontFamily: '"Courier New", Courier, monospace' }}>
                {/* Zigzag Top */}
                <div className="absolute -top-3 left-0 w-full h-3 bg-[radial-gradient(circle,transparent_50%,#fdfbf7_50%)] bg-[length:12px_12px] bg-bottom"></div>
                
                <div className="text-center border-b-2 border-dashed border-slate-300 pb-6 mb-6">
                  <h2 className="text-3xl font-black tracking-tighter mb-1 uppercase">SplitMate</h2>
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">{new Date().toLocaleDateString('id-ID')} • {new Date().toLocaleTimeString('id-ID', {hour: '2-digit', minute:'2-digit'})}</p>
                </div>

                <div className="space-y-4 mb-6">
                  <p className="text-sm font-bold uppercase border-b border-slate-200 pb-2">Rincian Korban:</p>
                  {calculations.personTotals.map((p, i) => (
                    <div key={i} className="flex flex-col mb-3">
                      <div className="flex justify-between font-bold text-sm">
                        <span>{p.name}</span>
                        <span>{formatIDR(p.finalTotal)}</span>
                      </div>
                      {(p.isHedon || p.isBPJS) && (
                        <span className="text-xs text-slate-500">└ {p.isHedon ? 'SI PALING HEDON' : 'KAUM BPJS'}</span>
                      )}
                    </div>
                  ))}
                </div>

                <div className="border-t-2 border-dashed border-slate-300 pt-4 mb-8">
                  <div className="flex justify-between font-black text-xl uppercase">
                    <span>Total</span>
                    <span>{formatIDR(calculations.grandTotal)}</span>
                  </div>
                </div>

                <div className="text-center text-xs font-bold uppercase space-y-2">
                  <p>*** TERIMA KASIH ***</p>
                  <p className="px-4 text-slate-500">"Uang bisa dicari, tapi utang tongkrongan dibawa mati."</p>
                  <p className="mt-4 pt-4">@SPLITMATE.APP</p>
                </div>

                {/* Zigzag Bottom */}
                <div className="absolute -bottom-3 left-0 w-full h-3 bg-[radial-gradient(circle,transparent_50%,#fdfbf7_50%)] bg-[length:12px_12px] bg-top rotate-180"></div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default App;