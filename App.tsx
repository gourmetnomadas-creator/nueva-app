import React, { useState, useEffect, useRef } from 'react';
import { TIEMPOS, TEMPORADAS, LEVELS, DISH_TYPES, INGREDIENTES_FAVORITOS, PREFERENCIAS, INGREDIENT_CONSTRAINTS, INCOMPATIBILIDADES } from './constants';
import { Tiempo, Temporada, CookingLevel, DishType, FusionResult, Review, BlogPost, Preference, TasteProfile, IngredientConstraint, SavedRecipe, Album, Locale } from './types';
import { generateRecipeIdeas, generateEditorialRecipe, getIngredientSubstitute, generateRecipeImage } from './services/geminiService';
import { fetchHumanRecipes } from './services/wordpressService';
import SocialSection from './components/SocialSection';

const CategoryIcons: Record<string, React.ReactNode> = {
  'Primavera': <svg className="w-3.5 h-3.5 text-pink-400" viewBox="0 0 24 24" fill="currentColor"><path d="M12,22C12,22 17,18 17,13C17,10.24 14.76,8 12,8C9.24,8 7,10.24 7,13C7,18 12,22 12,22M12,10C13.66,10 15,11.34 15,13C15,14.66 13.66,16 12,16C10.34,16 9,14.66 9,13C9,11.34 10.34,10 12,10M12,2C12,2 15,5 15,7C15,8.66 13.66,10 12,10C10.34,10 9,8.66 9,7C9,5 12,2 12,2Z"/></svg>,
  'Verano': <svg className="w-3.5 h-3.5 text-yellow-500" viewBox="0 0 24 24" fill="currentColor"><path d="M12,7A5,5 0 0,1 17,12A5,5 0 0,1 12,17A5,5 0 0,1 7,12A5,5 0 0,1 12,7M12,9A3,3 0 0,0 9,12A3,3 0 0,0 12,15A3,3 0 0,0 15,12A3,3 0 0,0 12,9M12,2L14.39,5.42C13.65,5.15 12.84,5 12,5C11.16,5 10.35,5.15 9.61,5.42L12,2M3.34,7L7.5,7.27C6.74,8.12 6.14,9.12 5.7,10.21L3.34,7M20.66,7L18.3,10.21C17.86,9.12 17.26,8.12 16.5,7.27L20.66,7M3.34,17L5.7,13.79C6.14,14.88 6.74,15.88 7.5,16.73L3.34,17M20.66,17L16.5,16.73C17.26,15.88 17.86,14.88 18.3,13.79L20.66,17M12,22L9.61,18.58C10.35,18.85 11.16,19 12,19C12.84,19 13.65,18.85 14.39,18.58L12,22Z"/></svg>,
  'Otoño': <svg className="w-3.5 h-3.5 text-orange-400" viewBox="0 0 24 24" fill="currentColor"><path d="M17,8C15.35,8 14,9.35 14,11V13H12V11C12,9.35 10.65,8 9,8C7.35,8 6,9.35 6,11V18H17V8M17,20H6V22H17V20M12,2C12,2 15,5 15,7C15,8.66 13.66,10 12,10C10.34,10 9,8.66 9,7C9,5 12,2 12,2Z"/></svg>,
  'Invierno': <svg className="w-3.5 h-3.5 text-stone-400" viewBox="0 0 24 24" fill="currentColor"><path d="M12,2L12,5M12,19L12,22M4.93,4.93L7.05,7.05M16.95,16.95L19.07,19.07M2,12L5,12M19,12L22,12M4.93,19.07L7.05,16.95M16.95,7.05L19.07,4.93"/></svg>,
  'Principiante': <svg className="w-3.5 h-3.5 text-yellow-500" viewBox="0 0 24 24" fill="currentColor"><path d="M12,20A8,8 0 1,1 20,12A8,8 0 0,1 12,20M12,2A10,10 0 1,0 22,12A10,10 0 1,0 12,2M12,11A1,1 0 1,1 11,12A1,1 0 0,1 12,11Z"/></svg>,
  'Amateur': <svg className="w-3.5 h-3.5 text-stone-400" viewBox="0 0 24 24" fill="currentColor"><path d="M2,14.5H5V19.5H2V14.5M22,14.5H19V19.5H22V14.5M15.5,5.5H18.5V10.5H15.5V5.5M8.5,5.5H11.5V10.5H8.5V5.5M12,18A3,3 0 1,1 15,15A3,3 0 0,1 12,18M12,10A5,5 0 1,0 17,15A5,5 0 0,0 12,10Z"/></svg>,
  'Experto': <svg className="w-3.5 h-3.5 text-yellow-600" viewBox="0 0 24 24" fill="currentColor"><path d="M18,2H6A2,2 0 0,0 4,4V7C4,8.93 5.39,10.53 7.22,10.9C7.72,12.3 8.76,13.47 10.13,14.07C10.05,14.37 10,14.68 10,15V18H8A2,2 0 0,0 6,20V22H18V20A2,2 0 0,0 16,18H14V15C14,14.68 13.95,14.37 13.87,14.07C15.24,13.47 16.28,12.3 16.78,10.9C18.61,10.53 20,8.93 20,7V4A2,2 0 0,0 18,2M6,9V4H7V9A2,2 0 0,1 5,7V4H6M18,7C18,8.1 17.1,9 16,9V4H17V9A2,2 0 0,1 19,7V4H18V7Z"/></svg>,
  'Libre': <svg className="w-3.5 h-3.5 text-yellow-500" viewBox="0 0 24 24" fill="currentColor"><path d="M12,20A8,8 0 1,1 20,12A8,8 0 0,1 12,20M12,2A10,10 0 1,0 22,12A10,10 0 1,0 12,2M12,11A1,1 0 1,1 11,12A1,1 0 0,1 12,11Z"/></svg>,
  'Esencial (< 10)': <svg className="w-3.5 h-3.5 text-stone-500" viewBox="0 0 24 24" fill="currentColor"><path d="M17,3H7A2,2 0 0,0 5,5V21L12,18L19,21V5C19,3.89 18.1,3 17,3Z"/></svg>,
  'Minimalista (< 5)': <svg className="w-3.5 h-3.5 text-stone-500" viewBox="0 0 24 24" fill="currentColor"><path d="M12,3L1,9L12,15L21,10.09V17H23V9M5,13.18V17.18L12,21L19,17.18V13.18L12,17L5,13.18Z"/></svg>,
  'Desayunos': <svg className="w-3.5 h-3.5 text-stone-400" viewBox="0 0 24 24" fill="currentColor"><path d="M11,21C6.03,21 2,16.97 2,12C2,7.03 6.03,3 11,3C13.5,3 15.75,4.03 17.38,5.68L15.96,7.1C14.7,5.83 12.95,5.06 11,5.06C7.17,5.06 4.06,8.17 4.06,12C4.06,15.83 7.17,18.94 11,18.94C14.83,18.94 17.94,15.83 17.94,12C17.94,11.5 17.89,11.03 17.8,10.56L19.85,8.51C20.44,9.59 20.78,10.82 20.78,12.13C20.78,17.1 16.75,21.13 11.78,21.13L11,21M13,10H11V12H13V10M11,14H13V16H11V14Z"/></svg>,
  'Platos': <svg className="w-3.5 h-3.5 text-stone-400" viewBox="0 0 24 24" fill="currentColor"><path d="M11,9H9V2H7V9H5V2H3V9C3,11.12 4.66,12.84 6.75,12.97V22H9.25V12.97C11.34,12.84 13,11.12 13,9V2H11V9M16,6V14H18.5V22H21V2C18.24,2 16,4.24 16,6Z"/></svg>,
  'Entrantes': <svg className="w-3.5 h-3.5 text-stone-400" viewBox="0 0 24 24" fill="currentColor"><path d="M12,2L4.5,20.29L5.21,21L12,18L18.79,21L19.5,20.29L12,2Z"/></svg>,
  'Cuchara': <svg className="w-3.5 h-3.5 text-stone-400" viewBox="0 0 24 24" fill="currentColor"><path d="M12,22C16.42,22 20,18.42 20,14V12H4V14C4,18.42 7.58,22 12,22M12,2C12,2 15,5 15,7C15,8.66 13.66,10 12,10C10.34,10 9,8.66 9,7C9,5 12,2 12,2Z"/></svg>,
  'Dulces': <svg className="w-3.5 h-3.5 text-stone-400" viewBox="0 0 24 24" fill="currentColor"><path d="M12,2L4.5,20.29L5.21,21L12,18L18.79,21L19.5,20.29L12,2Z"/></svg>,
  'Snacks': <svg className="w-3.5 h-3.5 text-stone-400" viewBox="0 0 24 24" fill="currentColor"><path d="M12,22C16.42,22 20,18.42 20,14V12H4V14C4,18.42 7.58,22 12,22M12,2C12,2 15,5 15,7C15,8.66 13.66,10 12,10C10.34,10 9,8.66 9,7C9,5 12,2 12,2Z"/></svg>,
};

const formatQuantity = (num: number | null) => {
  if (num === null) return '';
  if (num === 0.5) return '1/2';
  if (num === 0.25) return '1/4';
  if (num === 0.33 || num === 0.34) return '1/3';
  if (num === 0.75) return '3/4';
  if (num % 1 === 0) return num.toString();
  if (num < 1) return num.toFixed(2).replace(/\.?0+$/, '');
  if (num < 10) return num.toFixed(1).replace(/\.?0+$/, '');
  return Math.round(num).toString();
};

const detectLocale = (): Locale => {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (timeZone.includes('Madrid') || timeZone.includes('Canary') || timeZone.includes('Ceuta')) return 'es-ES';
  if (timeZone.includes('Argentina') || timeZone.includes('Buenos_Aires') || timeZone.includes('Cordoba')) return 'es-AR';
  if (timeZone.includes('Mexico') || timeZone.includes('Mexico_City') || timeZone.includes('Monterrey')) return 'es-MX';
  return 'neutral';
};

const FlavorSpectrum = ({ profile }: { profile: TasteProfile }) => {
  const tastes = [
    { label: 'Dulce', value: profile.dulce },
    { label: 'Salado', value: profile.salado },
    { label: 'Ácido', value: profile.acido },
    { label: 'Amargo', value: profile.amargo },
    { label: 'Umami', value: profile.umami },
    { label: 'Picante', value: profile.picante },
  ];

  return (
    <div className="w-full space-y-4 pt-2">
      <h4 className="text-[#161616] text-[10px] font-bold uppercase tracking-widest border-b border-stone-100 pb-3">Perfil de Sabor</h4>
      <div className="space-y-3.5">
        {tastes.map((t, i) => (
          <div key={i} className="flex items-center gap-4 group">
            <span className="w-14 text-[9px] font-bold uppercase tracking-tighter text-stone-400 group-hover:text-stone-600 transition-colors">{t.label}</span>
            <div className="flex-1 h-px bg-stone-100 relative">
              <div 
                className="absolute w-2 h-2 rounded-full bg-[#9F7459] -translate-y-1/2 shadow-[0_0_8px_rgba(159,116,89,0.4)] transition-all duration-700 ease-out"
                style={{ left: `${(t.value / 10) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const App: React.FC = () => {
  // Config States
  const [dishType, setDishType] = useState<DishType>('Platos');
  const [temporada, setTemporada] = useState<Temporada>('Primavera');
  const [level, setLevel] = useState<CookingLevel>('Amateur');
  const [ingredientConstraint, setIngredientConstraint] = useState<IngredientConstraint>('Libre');
  const [selectedBaseIngredients, setSelectedBaseIngredients] = useState<string[]>(['Garbanzos']);
  const [selectedPreferences, setSelectedPreferences] = useState<Preference[]>([]);
  const [customPrompt, setCustomPrompt] = useState('');
  const [locale] = useState<Locale>(detectLocale());
  
  // UI States
  const [showLegals, setShowLegals] = useState(false);
  const [loadingIdeas, setLoadingIdeas] = useState(false);
  const [ideas, setIdeas] = useState<string[] | null>(null);
  const [selectedIdea, setSelectedIdea] = useState<string | null>(null);
  const [loadingRecipe, setLoadingRecipe] = useState(false);
  const [timeIndex, setTimeIndex] = useState(1);
  const [multiplier, setMultiplier] = useState(1);
  const [showTotalNutrition, setShowTotalNutrition] = useState(false);
  const [isRegeneratingImage, setIsRegeneratingImage] = useState(false);
  const [substitutes, setSubstitutes] = useState<Record<number, { text?: string; loading: boolean }>>({});
  
  // Persistence States
  const [savedRecipes, setSavedRecipes] = useState<SavedRecipe[]>([]);
  const [albums, setAlbums] = useState<Album[]>([{ id: 'favs', name: 'Favoritos', recipeIds: [] }]);
  const [showProfile, setShowProfile] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [newAlbumName, setNewAlbumName] = useState('');

  // Results
  const [result, setResult] = useState<FusionResult | null>(null);
  const [humanRecipes, setHumanRecipes] = useState<BlogPost[]>([]);
  const [error, setError] = useState<string | null>(null);
  
  // Reviews
  const [reviews, setReviews] = useState<Review[]>([
    { id: '1', name: 'Carmen', rating: 5, comment: 'Buscaba algo ligero para cenar y esta recomendación ha sido un acierto total.', date: '2024-06-20' }
  ]);
  const [newReview, setNewReview] = useState({ name: '', comment: '', rating: 5 });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isCookingModeEnabled, setIsCookingModeEnabled] = useState(false);
  const wakeLockRef = useRef<any>(null);

  const timeBuckets = [
    { id: 'rapido', label: 'Rápido', icon: '⚡', val: 'Menos de 15 min' as Tiempo, display: '~15 min' },
    { id: 'medio', label: 'Medio', icon: '🕒', val: 'Unos 30 min' as Tiempo, display: '30-45m' },
    { id: 'lento', label: 'Lento', icon: '🍲', val: 'Cocción lenta' as Tiempo, display: '1h+' },
  ];

  const currentTiempo = timeBuckets[timeIndex].val;

  useEffect(() => {
    const storedRecipes = localStorage.getItem('ng_saved_recipes');
    const storedAlbums = localStorage.getItem('ng_albums');
    if (storedRecipes) setSavedRecipes(JSON.parse(storedRecipes));
    if (storedAlbums) setAlbums(JSON.parse(storedAlbums));
  }, []);

  useEffect(() => {
    localStorage.setItem('ng_saved_recipes', JSON.stringify(savedRecipes));
    localStorage.setItem('ng_albums', JSON.stringify(albums));
  }, [savedRecipes, albums]);

  const togglePreference = (pref: Preference) => {
    const isAdding = !selectedPreferences.includes(pref);
    if (isAdding) {
      const blockedIngredients = INCOMPATIBILIDADES[pref] || [];
      if (blockedIngredients.length > 0) {
        setSelectedBaseIngredients(prev => prev.filter(ing => !blockedIngredients.includes(ing)));
      }
      setSelectedPreferences(prev => [...prev, pref]);
    } else {
      setSelectedPreferences(prev => prev.filter(p => p !== pref));
    }
  };

  const isIngredientBlocked = (ing: string) => {
    return selectedPreferences.some(pref => (INCOMPATIBILIDADES[pref] || []).includes(ing));
  };

  const toggleBaseIngredient = (ing: string) => {
    if (isIngredientBlocked(ing)) return;
    setSelectedBaseIngredients(prev => prev.includes(ing) ? prev.filter(i => i !== ing) : [...prev, ing]);
  };

  const handleConsult = async () => {
    if (selectedBaseIngredients.length === 0) { setError("Por favor, selecciona al menos un ingrediente base."); return; }
    setLoadingIdeas(true); setError(null); setIdeas(null); setSelectedIdea(null); setResult(null);
    try {
      const suggestedIdeas = await generateRecipeIdeas(dishType, currentTiempo, temporada, level, selectedBaseIngredients, customPrompt, selectedPreferences, ingredientConstraint, locale);
      setIdeas(suggestedIdeas);
    } catch (err) { setError("No pudimos conectar con el editor. Inténtalo de nuevo."); } finally { setLoadingIdeas(false); }
  };

  const handleSelectIdea = async (idea: string) => {
    setSelectedIdea(idea); setLoadingRecipe(true); setError(null); setHumanRecipes([]); setSubstitutes({}); setMultiplier(1);
    try {
      const [recipeData, realRecipes] = await Promise.all([
        generateEditorialRecipe(idea, selectedPreferences, ingredientConstraint, locale),
        fetchHumanRecipes(selectedBaseIngredients, dishType)
      ]);
      if (!recipeData || !recipeData.recipe) throw new Error("Receta vacía");
      setResult(recipeData); setHumanRecipes(realRecipes);
    } catch (err) { setError("Error al desarrollar la receta. Por favor, vuelve a intentarlo."); } finally { setLoadingRecipe(false); }
  };

  const handleSaveRecipe = (albumId: string) => {
    if (!result) return;
    let savedId = savedRecipes.find(r => r.recipe.title === result.recipe.title)?.id;
    if (!savedId) {
      savedId = Date.now().toString();
      const newSaved: SavedRecipe = { ...result, id: savedId, savedAt: new Date().toISOString() };
      setSavedRecipes(prev => [...prev, newSaved]);
    }
    setAlbums(prev => prev.map(album => {
      if (album.id === albumId && !album.recipeIds.includes(savedId!)) { return { ...album, recipeIds: [...album.recipeIds, savedId!] }; }
      return album;
    }));
    setShowSaveModal(false);
  };

  const resetFlow = () => { setIdeas(null); setSelectedIdea(null); setResult(null); setSubstitutes({}); setIsCookingModeEnabled(false); setError(null); };

  const ModernSelector = ({ title, value, options, onChange, small = false }: any) => (
    <div className={`bg-white border border-stone-100 rounded-[2.5rem] shadow-sm flex-1 ${small ? 'p-6' : 'p-8'}`}>
      <h3 className="text-[#9F7459] uppercase tracking-[0.3em] text-[9px] font-black mb-6">{title}</h3>
      <div className="flex flex-wrap gap-2.5">
        {options.map((opt: string) => {
          const isSelected = value === opt || (Array.isArray(value) && value.includes(opt));
          return (
            <button key={opt} onClick={() => onChange(opt)} className={`px-5 py-2.5 rounded-2xl text-[11px] font-medium transition-all border flex items-center gap-2.5 ${isSelected ? 'bg-[#161616] border-[#161616] text-white shadow-md' : 'bg-white border-stone-100 text-stone-500 hover:border-stone-300'}`}>
              <div className={`flex items-center justify-center ${isSelected ? 'brightness-0 invert' : ''}`}>{CategoryIcons[opt]}</div>
              <span>{opt}</span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-white text-[#161616] pb-24 selection:bg-[#B59171]/20 font-sans">
      <nav className="fixed top-0 left-0 right-0 z-40 px-8 py-6 flex justify-between items-center pointer-events-none">
        <div className="flex gap-4 pointer-events-auto">
          <button onClick={() => setShowLegals(true)} className="bg-white/80 backdrop-blur-md border border-stone-100 px-5 py-2.5 rounded-full text-[#9F7459] text-[9px] uppercase tracking-[0.2em] font-bold shadow-sm hover:shadow-md transition-all active:scale-95 hidden md:block">Info Legal</button>
        </div>
        <div className="pointer-events-auto">
          <button onClick={() => setShowProfile(true)} className="bg-[#161616] text-white px-6 py-2.5 rounded-full text-[10px] uppercase tracking-[0.2em] font-bold shadow-xl hover:bg-stone-800 transition-all flex items-center gap-3">
            Mi Perfil {savedRecipes.length > 0 && <span className="bg-[#9F7459] text-white px-2 py-0.5 rounded-full text-[8px]">{savedRecipes.length}</span>}
          </button>
        </div>
      </nav>

      <header className="relative pt-32 pb-12 px-6 text-center max-w-4xl mx-auto">
        <h1 className="text-5xl md:text-7xl font-bold mb-4 text-[#161616] leading-tight font-serif tracking-tight">¿Qué cocinamos hoy?</h1>
        <p className="text-stone-600 text-sm md:text-base font-light italic leading-relaxed">Explora, inspírate y organiza tus fusiones favoritas.</p>
      </header>

      <main className="max-w-7xl mx-auto px-6">
        {error && <div className="max-w-xl mx-auto mb-8 p-4 bg-red-50 text-red-600 text-center rounded-2xl border border-red-100">{error}</div>}

        {!ideas && !result && (
          <div className="animate-in fade-in duration-700 space-y-10">
            <div className="max-w-6xl mx-auto bg-white border border-stone-100 p-8 md:p-12 rounded-[2.5rem] shadow-sm">
              <h2 className="text-[#9F7459] uppercase tracking-[0.4em] text-[10px] font-black mb-8 text-center">INGREDIENTES BASE</h2>
              <div className="flex flex-wrap justify-center gap-3 mb-10">
                {INGREDIENTES_FAVORITOS.map(ing => {
                  const isBlocked = isIngredientBlocked(ing);
                  const isSelected = selectedBaseIngredients.includes(ing);
                  return (
                    <button 
                      key={ing} 
                      onClick={() => toggleBaseIngredient(ing)} 
                      disabled={isBlocked}
                      className={`px-6 py-2.5 rounded-full text-[12px] transition-all border ${isBlocked ? 'opacity-30 cursor-not-allowed bg-stone-50 border-stone-100 text-stone-300' : isSelected ? 'bg-[#161616] border-[#161616] text-white font-medium shadow-md' : 'bg-white border-stone-100 text-stone-500 hover:border-stone-200'}`}
                    >
                      {ing}
                    </button>
                  );
                })}
              </div>
              <div className="max-w-3xl mx-auto"><input type="text" placeholder="¿Algún otro ingrediente base?" value={customPrompt} onChange={(e) => setCustomPrompt(e.target.value)} className="w-full bg-stone-50/30 border border-stone-100 p-5 rounded-2xl text-[13px] text-[#161616] outline-none focus:border-[#9F7459] text-center italic placeholder:text-stone-300" /></div>
            </div>

            <div className="max-w-6xl mx-auto bg-white border border-stone-100 p-8 md:p-12 rounded-[2.5rem] shadow-sm">
              <h3 className="text-[#9F7459] uppercase tracking-[0.4em] text-[10px] font-black mb-8">PREFERENCIAS Y EXCLUSIONES</h3>
              <div className="flex flex-wrap gap-2.5">
                {PREFERENCIAS.map(pref => (
                  <button key={pref} onClick={() => togglePreference(pref)} className={`px-6 py-3 rounded-full text-[11px] transition-all border flex items-center gap-2 ${selectedPreferences.includes(pref) ? 'bg-stone-900 border-stone-900 text-white font-medium shadow-md' : 'bg-white border-stone-100 text-stone-500 hover:border-stone-300'}`}>{pref}</button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5 space-y-8">
                 <h2 className="text-3xl font-bold font-serif">Tiempo Disponible <span className="text-stone-300 text-sm italic ml-2">~{timeBuckets[timeIndex].display}</span></h2>
                 <div className="grid grid-cols-3 gap-4">
                    {timeBuckets.map((bucket, idx) => (
                      <button key={bucket.id} onClick={() => setTimeIndex(idx)} className={`relative flex flex-col items-center justify-center p-6 rounded-[2rem] border-2 transition-all ${timeIndex === idx ? 'bg-white border-[#D8C19F] shadow-lg scale-[1.02]' : 'bg-stone-50/40 border-transparent hover:bg-stone-100'}`}>
                        <span className="text-2xl mb-2">{bucket.icon}</span>
                        <span className={`text-sm font-bold ${timeIndex === idx ? 'text-[#9F7459]' : 'text-stone-400'}`}>{bucket.label}</span>
                      </button>
                    ))}
                 </div>
              </div>
              <div className="lg:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-6">
                <ModernSelector title="TIPO DE PLATO" value={dishType} options={DISH_TYPES} onChange={setDishType} small />
                <ModernSelector title="MODO: CANTIDAD" value={ingredientConstraint} options={INGREDIENT_CONSTRAINTS} onChange={setIngredientConstraint} small />
              </div>
            </div>

            <div className="mt-12 mb-20 text-center">
              <button onClick={handleConsult} disabled={loadingIdeas} className={`px-16 py-6 bg-[#161616] text-white rounded-full font-bold text-[11px] tracking-[0.4em] uppercase transition-all ${loadingIdeas ? 'opacity-50 cursor-wait' : 'hover:-translate-y-1 shadow-2xl scale-110'}`}>{loadingIdeas ? "Mezclando..." : "Explorar Fusión"}</button>
            </div>
          </div>
        )}

        {ideas && !selectedIdea && !loadingRecipe && (
          <div className="max-w-4xl mx-auto space-y-12 animate-in slide-in-from-bottom-8 duration-700">
            <h2 className="text-3xl font-serif font-bold text-center">Selecciona un camino</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {ideas.map((idea, i) => (
                <button key={i} onClick={() => handleSelectIdea(idea)} className="bg-stone-50 border border-stone-200 p-8 rounded-[2rem] text-center group hover:bg-[#161616] transition-all duration-500 shadow-sm hover:shadow-xl flex flex-col justify-center min-h-[220px]">
                  <p className="text-[#161616] text-lg font-serif font-bold group-hover:text-white leading-snug">{idea}</p>
                </button>
              ))}
            </div>
            <div className="text-center"><button onClick={resetFlow} className="text-stone-400 text-[10px] font-bold uppercase tracking-widest border-b border-stone-200 pb-1 hover:text-[#161616]">Volver al Mezclador</button></div>
          </div>
        )}

        {loadingRecipe && (
          <div className="text-center py-32 space-y-8 animate-in fade-in duration-500">
            <div className="w-16 h-16 mx-auto relative"><div className="absolute inset-0 border-2 border-[#9F7459] border-t-transparent rounded-full animate-spin"></div></div>
            <p className="text-[#9F7459] text-[10px] uppercase tracking-[0.3em] font-bold">Consolidando Fusión...</p>
          </div>
        )}

        {result && !loadingRecipe && (
          <div className="space-y-20 animate-in fade-in slide-in-from-bottom-12 duration-1000">
            <div className="bg-white border border-stone-100 rounded-[3rem] overflow-hidden shadow-2xl ring-1 ring-stone-200">
              <div className="grid grid-cols-1 lg:grid-cols-2">
                <div className="relative h-[500px] lg:h-auto overflow-hidden bg-stone-100">
                  <img src={result.imageUrl} className="w-full h-full object-cover" alt={result.recipe.title} />
                </div>
                <div className="p-10 md:p-16 flex flex-col h-full bg-white">
                  <header className="mb-10">
                    <h2 className="text-4xl md:text-5xl font-bold text-[#161616] mb-6 font-serif leading-tight">{result.recipe.title}</h2>
                    <div className="p-8 bg-stone-50 rounded-2xl border-l-2 border-[#9F7459] mb-8"><p className="text-[#333333] text-[15px] italic leading-relaxed">"{result.recipe.notaPersonal}"</p></div>
                  </header>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-14 mb-14">
                    <div className="space-y-6">
                      <h4 className="text-[#161616] text-[10px] font-bold uppercase tracking-widest border-b border-stone-100 pb-3">Ingredientes</h4>
                      <ul className="space-y-4">
                        {result.recipe.ingredientsStructured.map((ing, i) => (
                          <li key={i} className="text-[13px] text-stone-600">
                            <span className="font-bold">{ing.quantity ? formatQuantity(ing.quantity * multiplier) : ''} {ing.unit}</span> {ing.item}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-10">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="p-4 bg-stone-50 rounded-xl text-center"><p className="text-[9px] uppercase tracking-widest text-stone-400 mb-1">Preparación</p><p className="text-xl font-serif font-bold">{result.recipe.prepTime}</p></div>
                        <div className="p-4 bg-stone-50 rounded-xl text-center"><p className="text-[9px] uppercase tracking-widest text-stone-400 mb-1">Cocción</p><p className="text-xl font-serif font-bold">{result.recipe.cookTime}</p></div>
                      </div>
                      <FlavorSpectrum profile={result.recipe.perfilSabor} />
                    </div>
                  </div>
                  <div className="mt-auto"><h4 className="text-[#161616] text-[10px] font-bold uppercase tracking-widest border-b border-stone-100 pb-6 mb-10 text-center">Pasos</h4><div className="space-y-10">{result.recipe.steps.map((step, i) => (<div key={i} className="flex gap-8"><span className="text-[#D8C19F] font-serif text-4xl italic opacity-40">{i+1}</span><p className="text-stone-600 text-[14px] leading-relaxed pt-1.5">{step}</p></div>))}</div></div>
                  <div className="mt-16 flex justify-center gap-4"><button onClick={resetFlow} className="px-8 py-4 border border-stone-200 rounded-full text-stone-400 text-[11px] font-bold uppercase tracking-widest hover:text-[#161616]">Nueva búsqueda</button><button onClick={() => setShowSaveModal(true)} className="px-8 py-4 bg-[#161616] text-white rounded-full text-[11px] font-bold uppercase tracking-widest shadow-xl">Guardar Receta</button></div>
                </div>
              </div>
            </div>
            <SocialSection />
          </div>
        )}
      </main>

      {showProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-end">
          <div className="absolute inset-0 bg-stone-900/60 backdrop-blur-sm" onClick={() => setShowProfile(false)} />
          <div className="relative bg-white w-full max-w-2xl h-full shadow-2xl p-12 overflow-y-auto">
            <h2 className="text-4xl font-serif font-bold mb-8">Mi Perfil</h2>
            <div className="space-y-8">
              {savedRecipes.length === 0 ? <p className="italic text-stone-400">No tienes recetas guardadas.</p> : savedRecipes.map(r => (<button key={r.id} onClick={() => {setResult(r); setShowProfile(false);}} className="w-full text-left p-6 bg-stone-50 rounded-2xl hover:bg-stone-100 flex items-center gap-4"><img src={r.imageUrl} className="w-16 h-16 object-cover rounded-lg" /><span className="font-serif font-bold">{r.recipe.title}</span></button>))}
            </div>
          </div>
        </div>
      )}

      {showLegals && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
          <div className="absolute inset-0 bg-stone-900/60 backdrop-blur-sm" onClick={() => setShowLegals(false)} />
          <div className="relative bg-white w-full max-w-2xl p-10 rounded-[2rem] shadow-2xl overflow-y-auto max-h-[90vh]">
            <h2 className="text-3xl font-serif font-bold mb-6">Aviso de Experimento</h2>
            <p className="text-stone-600 leading-relaxed mb-6">Este asistente es un experimento creativo basado en IA. Las recetas no han sido probadas por chefs reales. Por favor, cocina con precaución.</p>
            <button onClick={() => setShowLegals(false)} className="px-8 py-3 bg-[#161616] text-white rounded-full font-bold uppercase text-[10px]">Cerrar</button>
          </div>
        </div>
      )}

      {showSaveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
          <div className="absolute inset-0 bg-stone-900/40 backdrop-blur-sm" onClick={() => setShowSaveModal(false)} />
          <div className="relative bg-white w-full max-w-md p-10 rounded-[2.5rem] shadow-2xl">
            <h3 className="text-2xl font-serif font-bold mb-6 text-center">¿Guardar receta?</h3>
            <button onClick={() => handleSaveRecipe('favs')} className="w-full py-4 bg-[#161616] text-white rounded-2xl font-bold">Guardar en Favoritos</button>
            <button onClick={() => setShowSaveModal(false)} className="w-full mt-4 text-stone-400 font-bold uppercase text-[10px]">Cancelar</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;