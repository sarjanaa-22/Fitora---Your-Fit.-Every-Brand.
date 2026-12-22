import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  History,
  MessageSquare,
  Palette,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useFitora } from '../context/FitoraContext.tsx';
import { TypingIndicator } from '../components/Motion.tsx';
import {
  analyzeColourCoordination,
  FASHION_STYLE_CATALOG,
  findEquivalentPriorAnswers,
  STYLE_COLOR_SWATCHES,
  STYLING_OCCASION_CATALOG,
  type StylistChatTurn,
} from '../shared/stylistEngine.ts';
import type {
  FashionStyleTag,
  OutfitRecommendationSet,
  StylingOccasion,
  StylistApiResponse,
} from '../shared/types.ts';

type StylistTab = 'ai-stylist' | 'colour-match' | 'stylebook' | 'history';

const QUICK_PROMPTS: Array<{ label: string; prompt: string; occasion: StylingOccasion }> = [
  { label: 'College look', prompt: 'What should I wear to college for a clean everyday look?', occasion: 'College' },
  { label: 'Office outfit', prompt: 'Suggest a smart office outfit that stays comfortable all day.', occasion: 'Office' },
  { label: 'Interview', prompt: 'What is a safe, sharp outfit for a job interview?', occasion: 'Interviews' },
  { label: 'Wedding / festive', prompt: 'Give me an ethnic outfit idea for a family wedding.', occasion: 'Weddings' },
  { label: 'Colour match', prompt: 'What colours go well with navy trousers?', occasion: 'Smart Casual' as StylingOccasion },
  { label: 'Budget basics', prompt: 'How can I dress well on a tight budget?', occasion: 'Everyday wear' },
  { label: 'Korean-inspired', prompt: 'How do I put together a Korean-inspired minimalist outfit?', occasion: 'Casual outings' },
  { label: 'Fit advice', prompt: 'How do I stop shirts from feeling tight across the shoulders?', occasion: 'Everyday wear' },
];

export function StylistPage({ initialTab = 'ai-stylist' }: { initialTab?: StylistTab }) {
  const {
    user,
    emailVerified,
    navigate,
    profile,
    measurements: activeMeasurements,
    fashionProfile,
    fitFeedbackHistory,
    savedOutfits,
    saveOutfitToStylebook,
    deleteSavedOutfit,
    stylingHistory,
    saveStylingHistoryEntry,
    deleteStylingHistoryEntry,
  } = useFitora();
  const effectiveFitPreference = profile?.fitPreference || 'Regular';

  const [tab, setTab] = useState<StylistTab>(initialTab);
  const [occasion, setOccasion] = useState<StylingOccasion>('Everyday wear');
  const [selectedStyles, setSelectedStyles] = useState<FashionStyleTag[]>(
    fashionProfile?.preferredStyles?.slice(0, 3) || []
  );
  const [budgetMax, setBudgetMax] = useState<string>(
    fashionProfile?.budgetMax ? String(fashionProfile.budgetMax) : ''
  );

  // Multi-turn chat state
  const [messages, setMessages] = useState<StylistChatTurn[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);
  const [latestOutfits, setLatestOutfits] = useState<OutfitRecommendationSet[]>([]);
  const [savedToast, setSavedToast] = useState<string | null>(null);

  // Colour matcher state
  const [garmentPiece, setGarmentPiece] = useState('Shirt / Top');
  const [baseColour, setBaseColour] = useState(STYLE_COLOR_SWATCHES[7]?.name || 'Midnight Navy');

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, loading]);

  const hasMeasurements = Boolean(
    activeMeasurements.chestCm ||
      activeMeasurements.waistCm ||
      activeMeasurements.hipsCm ||
      activeMeasurements.shoulderCm ||
      activeMeasurements.footLengthCm
  );

  const colourResult = useMemo(
    () => analyzeColourCoordination(garmentPiece, baseColour),
    [garmentPiece, baseColour]
  );

  const toggleStyle = (tag: FashionStyleTag) => {
    setSelectedStyles((prev) =>
      prev.includes(tag) ? prev.filter((s) => s !== tag) : [...prev, tag].slice(0, 4)
    );
  };

  const sendMessage = async (promptOverride?: string, occasionOverride?: StylingOccasion) => {
    const prompt = (promptOverride ?? inputText).trim();
    if (!prompt || loading) return;

    const validOccasion = STYLING_OCCASION_CATALOG.some((o) => o.occasion === occasionOverride)
      ? (occasionOverride as StylingOccasion)
      : occasion;

    if (occasionOverride && validOccasion === occasionOverride) {
      setOccasion(validOccasion);
    }

    const priorHistory = messages.slice(-10);
    const { priorAnswers } = findEquivalentPriorAnswers(prompt, priorHistory);

    setMessages((prev) => [...prev, { role: 'user', text: prompt }]);
    setInputText('');
    setLoading(true);
    setLastError(null);

    try {
      const budgetNum = budgetMax.trim() ? Number(budgetMax.trim()) : null;
      const res = await fetch('/api/stylist/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          occasion: validOccasion,
          styles: selectedStyles,
          fitPreference: effectiveFitPreference,
          measurements: activeMeasurements,
          fashionProfile,
          fitFeedbackHistory,
          conversationHistory: priorHistory,
          previousEquivalentAnswers: priorAnswers,
          budgetMax: Number.isFinite(budgetNum) && (budgetNum as number) > 0 ? budgetNum : null,
          budgetCurrency: fashionProfile?.budgetCurrency || 'INR',
          userId: user?.id || null,
        }),
      });

      const data = (await res.json()) as StylistApiResponse & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Could not reach the fashion assistant right now.');
      }

      const replyText = data.reply || 'Here is a simple outfit direction aligned with your profile.';
      setMessages((prev) => [...prev, { role: 'assistant', text: replyText }]);
      if (Array.isArray(data.outfits)) {
        setLatestOutfits(data.outfits);
      }

      if (user && emailVerified) {
        void saveStylingHistoryEntry({
          entryType: 'chat',
          userPrompt: prompt,
          assistantReply: replyText,
          occasion: validOccasion,
          styles: selectedStyles,
          recommendedOutfits: Array.isArray(data.outfits) ? data.outfits : [],
          aiUsed: Boolean(data.aiUsed),
        }).catch(() => undefined);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Something went wrong.';
      setLastError(msg);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: 'Could not load a reply just now. Please try sending your question again.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveOutfit = async (outfit: OutfitRecommendationSet) => {
    if (!user || !emailVerified) {
      navigate('auth', undefined, 'signin');
      return;
    }
    try {
      await saveOutfitToStylebook({
        title: outfit.title,
        occasion: outfit.occasion,
        styles: outfit.styles,
        colourPalette: outfit.colourPalette,
        items: outfit.items,
        notes: outfit.rationale,
        aiGenerated: outfit.source === 'gemini_ai',
      });
      setSavedToast(`Saved “${outfit.title}” to Saved Looks.`);
      window.setTimeout(() => setSavedToast(null), 3000);
    } catch {
      setLastError('Could not save this outfit right now.');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-8 py-10 sm:py-12 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#E6DFD3] dark:border-[#332C25]">
        <div className="space-y-1.5">
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#78563C] dark:text-[#C8A684]">
            AI Personal Fashion Assistant
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#1C1917] dark:text-[#FAF8F4] leading-tight">
            Short, clear styling advice built around your FIT DNA
          </h1>
          <p className="text-sm text-[#6B655E] dark:text-[#B8AEA2]">
            {hasMeasurements
              ? `Using your saved FIT DNA measurements · ${effectiveFitPreference} fit preference`
              : `No measurements saved yet — advice stays general until you complete FIT DNA`}
          </p>
        </div>

        {/* Clean underline tabs */}
        <div className="flex items-center gap-4 border-b md:border-b-0 border-[#E6DFD3] dark:border-[#332C25] overflow-x-auto">
          {[
            { id: 'ai-stylist' as StylistTab, label: 'Assistant', icon: MessageSquare },
            { id: 'colour-match' as StylistTab, label: 'Colour Match', icon: Palette },
            { id: 'stylebook' as StylistTab, label: `Saved (${savedOutfits.length})`, icon: Bookmark },
            { id: 'history' as StylistTab, label: `History (${stylingHistory.length})`, icon: History },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 pb-2 text-xs font-medium whitespace-nowrap border-b-2 transition cursor-pointer ${
                  active
                    ? 'border-[#1C1917] dark:border-[#FAF8F4] text-[#1C1917] dark:text-[#FAF8F4]'
                    : 'border-transparent text-[#6B655E] dark:text-[#A3988C] hover:text-[#1C1917] dark:hover:text-[#FAF8F4]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {savedToast && (
        <div
          role="status"
          className="text-xs px-4 py-2.5 rounded-xl bg-[#F1F7F3] dark:bg-[#19261E] border border-[#B8D4C2] dark:border-[#365442] text-[#2D503C] dark:text-[#86B89A]"
        >
          {savedToast}
        </div>
      )}

      {tab === 'ai-stylist' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Context Sidebar */}
          <aside className="lg:col-span-4 bg-white dark:bg-[#1C1815] border border-[#E6DFD3] dark:border-[#332C25] rounded-2xl p-5 space-y-5">
            <div className="space-y-1.5">
              <label htmlFor="st-occasion" className="block text-xs font-medium text-[#1C1917] dark:text-[#FAF8F4]">
                Occasion
              </label>
              <select
                id="st-occasion"
                value={occasion}
                onChange={(e) => setOccasion(e.target.value as StylingOccasion)}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg text-[#1C1917] dark:text-[#FAF8F4]"
              >
                {STYLING_OCCASION_CATALOG.map((o) => (
                  <option key={o.occasion} value={o.occasion}>
                    {o.occasion}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-medium text-[#1C1917] dark:text-[#FAF8F4]">
                Style Direction (optional)
              </span>
              <div className="flex flex-wrap gap-1.5">
                {FASHION_STYLE_CATALOG.slice(0, 8).map((st) => {
                  const active = selectedStyles.includes(st.tag);
                  return (
                    <button
                      key={st.tag}
                      type="button"
                      onClick={() => toggleStyle(st.tag)}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded-md border transition cursor-pointer ${
                        active
                          ? 'bg-[#1C1917] dark:bg-[#FAF8F4] text-[#FAF8F4] dark:text-[#1C1917] border-[#1C1917] dark:border-[#FAF8F4]'
                          : 'bg-[#FAF8F4] dark:bg-[#141210] text-[#6B655E] dark:text-[#B8AEA2] border-[#E6DFD3] dark:border-[#3A322A]'
                      }`}
                    >
                      {st.tag === 'Korean Fashion Inspired'
                        ? 'Korean-inspired'
                        : st.tag === 'Ethnic / Traditional'
                        ? 'Ethnic'
                        : st.tag}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="st-budget" className="block text-xs font-medium text-[#1C1917] dark:text-[#FAF8F4]">
                Max Budget ({fashionProfile?.budgetCurrency || 'INR'}, optional)
              </label>
              <input
                id="st-budget"
                type="number"
                min={0}
                value={budgetMax}
                onChange={(e) => setBudgetMax(e.target.value)}
                placeholder="e.g. 3000"
                className="w-full px-3 py-2 text-sm bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg text-[#1C1917] dark:text-[#FAF8F4]"
              />
            </div>

            <div className="pt-3 border-t border-[#F2EDE4] dark:border-[#2A241E] text-xs text-[#6B655E] dark:text-[#A3988C] space-y-1">
              <p>
                FIT DNA:{' '}
                <strong className="text-[#1C1917] dark:text-[#FAF8F4]">
                  {hasMeasurements ? 'Connected' : 'Not set yet'}
                </strong>
              </p>
              <p>
                Fit Memory notes:{' '}
                <strong className="text-[#1C1917] dark:text-[#FAF8F4]">
                  {fitFeedbackHistory.length}
                </strong>
              </p>
              {!hasMeasurements && (
                <button
                  type="button"
                  onClick={() => navigate('measurements')}
                  className="mt-1 underline text-[#78563C] dark:text-[#C8A684] cursor-pointer"
                >
                  Add measurements for fit-aware picks
                </button>
              )}
            </div>
          </aside>

          {/* Chat Workspace */}
          <section className="lg:col-span-8 flex flex-col gap-5">
            <div className="bg-white dark:bg-[#1C1815] border border-[#E6DFD3] dark:border-[#332C25] rounded-2xl flex flex-col min-h-[420px]">
              {/* Messages */}
              <div className="flex-1 p-5 space-y-4 overflow-y-auto max-h-[480px]">
                {messages.length === 0 ? (
                  <div className="space-y-5 py-6">
                    <div className="space-y-1.5 text-center">
                      <Sparkles className="w-5 h-5 mx-auto text-[#78563C] dark:text-[#C8A684]" />
                      <h2 className="font-serif text-2xl text-[#1C1917] dark:text-[#FAF8F4]">
                        Ask anything about outfits, colours, or fit
                      </h2>
                      <p className="text-xs text-[#6B655E] dark:text-[#A3988C] max-w-md mx-auto">
                        Get quick, direct answers tailored to your occasion, budget, and FIT DNA—with full follow-up context.
                      </p>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {QUICK_PROMPTS.map((q) => (
                        <button
                          key={q.label}
                          type="button"
                          onClick={() => void sendMessage(q.prompt, q.occasion)}
                          className="fitora-pressable fitora-card-hover px-3.5 py-2.5 text-left text-xs font-medium border border-[#E6DFD3] dark:border-[#332C25] rounded-xl bg-[#FAF8F4] dark:bg-[#141210] text-[#1C1917] dark:text-[#FAF8F4] hover:border-[#78563C] dark:hover:border-[#C8A684] cursor-pointer"
                        >
                          {q.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  messages.map((m, idx) => (
                    <div
                      key={idx}
                      className={`fitora-msg-enter flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-4.5 py-3 text-sm leading-relaxed ${
                          m.role === 'user'
                            ? 'bg-[#1C1917] dark:bg-[#FAF8F4] text-[#FAF8F4] dark:text-[#1C1917]'
                            : 'bg-[#F2EDE4] dark:bg-[#241F1A] text-[#1C1917] dark:text-[#F5EFE6] border border-[#E6DFD3] dark:border-[#3A322A]'
                        }`}
                      >
                        {m.text}
                      </div>
                    </div>
                  ))
                )}

                {loading && (
                  <div className="fitora-msg-enter flex justify-start">
                    <TypingIndicator />
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {lastError && (
                <div className="px-5 py-2 text-xs text-[#7A2E1E] dark:text-[#E5A799] border-t border-[#E6DFD3] dark:border-[#332C25]">
                  {lastError}
                </div>
              )}

              {/* Composer */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendMessage();
                }}
                className="p-3.5 border-t border-[#E6DFD3] dark:border-[#332C25] flex items-center gap-2"
              >
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Ask about an occasion, colour match, budget look, or follow up..."
                  className="flex-1 px-3.5 py-2.5 text-sm bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] rounded-xl text-[#1C1917] dark:text-[#FAF8F4] focus:outline-none focus:border-[#78563C]"
                />
                <button
                  type="submit"
                  disabled={loading || !inputText.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#1C1917] dark:bg-[#FAF8F4] text-[#FAF8F4] dark:text-[#1C1917] text-xs font-medium rounded-xl hover:opacity-90 disabled:opacity-40 transition cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  Send
                </button>
              </form>
            </div>

            {/* Suggested outfit ideas from latest reply */}
            {latestOutfits.length > 0 && (
              <div className="space-y-3">
                <h3 className="font-serif text-xl text-[#1C1917] dark:text-[#FAF8F4]">
                  Suggested Outfit Pairings
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {latestOutfits.slice(0, 2).map((outfit) => (
                    <article
                      key={outfit.id}
                      className="bg-white dark:bg-[#1C1815] border border-[#E6DFD3] dark:border-[#332C25] rounded-2xl p-5 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="font-medium text-sm text-[#1C1917] dark:text-[#FAF8F4]">
                            {outfit.title}
                          </h4>
                          <p className="text-[11px] text-[#6B655E] dark:text-[#A3988C]">
                            {outfit.occasion}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleSaveOutfit(outfit)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium border border-[#D8CBB8] dark:border-[#4A4036] rounded-md hover:bg-[#F2EDE4] dark:hover:bg-[#26201B] cursor-pointer"
                        >
                          <Bookmark className="w-3 h-3" /> Save
                        </button>
                      </div>
                      <ul className="space-y-1.5 text-xs">
                        {outfit.items.map((item, i) => (
                          <li
                            key={i}
                            className="flex items-center justify-between gap-2 py-1 border-t border-[#F2EDE4] dark:border-[#2A241E]"
                          >
                            <span className="flex items-center gap-2 text-[#1C1917] dark:text-[#FAF8F4]">
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-black/10 shrink-0"
                                style={{ backgroundColor: item.colorHex }}
                              />
                              <span className="truncate">{item.itemTitle}</span>
                            </span>
                            <span className="font-mono text-[11px] text-[#6B655E] dark:text-[#B8AEA2] shrink-0">
                              {item.recommendedSize}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </article>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {tab === 'colour-match' && (
        <div className="space-y-5">
          <div className="bg-white dark:bg-[#1C1815] border border-[#E6DFD3] dark:border-[#332C25] rounded-2xl p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="cm-piece" className="block text-xs font-medium text-[#1C1917] dark:text-[#FAF8F4]">
                  Piece You Are Wearing
                </label>
                <select
                  id="cm-piece"
                  value={garmentPiece}
                  onChange={(e) => setGarmentPiece(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#FAF8F4] dark:bg-[#141210] border border-[#E6DFD3] dark:border-[#3A322A] rounded-lg text-[#1C1917] dark:text-[#FAF8F4]"
                >
                  <option>Shirt / Top</option>
                  <option>Trousers / Jeans</option>
                  <option>Kurta / Ethnic Top</option>
                  <option>Jacket / Blazer</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-[#1C1917] dark:text-[#FAF8F4]">
                  Base Colour: {baseColour}
                </span>
                <div className="flex flex-wrap gap-2">
                  {STYLE_COLOR_SWATCHES.map((sw) => (
                    <button
                      key={sw.name}
                      type="button"
                      title={sw.name}
                      onClick={() => setBaseColour(sw.name)}
                      className={`w-7 h-7 rounded-full border-2 transition cursor-pointer ${
                        baseColour === sw.name
                          ? 'border-[#1C1917] dark:border-[#FAF8F4] scale-110'
                          : 'border-transparent ring-1 ring-black/10'
                      }`}
                      style={{ backgroundColor: sw.hex }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {colourResult.pairings.map((pair, idx) => (
              <article
                key={idx}
                className="bg-white dark:bg-[#1C1815] border border-[#E6DFD3] dark:border-[#332C25] rounded-2xl p-5 space-y-3"
              >
                <div className="flex items-center gap-1.5">
                  {pair.colors.map((c) => (
                    <span
                      key={c.name}
                      title={c.name}
                      className="w-6 h-6 rounded-full border border-black/10"
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#78563C] dark:text-[#C8A684]">
                    {pair.harmonyType}
                  </p>
                  <h3 className="font-medium text-sm text-[#1C1917] dark:text-[#FAF8F4]">
                    {pair.pairingName}
                  </h3>
                </div>
                <p className="text-xs text-[#6B655E] dark:text-[#B8AEA2] leading-relaxed">
                  {pair.stylingReason}
                </p>
                <ul className="space-y-1 text-xs text-[#1C1917] dark:text-[#F5EFE6] border-t border-[#F2EDE4] dark:border-[#2A241E] pt-2">
                  {pair.recommendedPieces.map((rp) => (
                    <li key={rp}>· {rp}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      )}

      {tab === 'stylebook' && (
        <div className="space-y-4">
          {savedOutfits.length === 0 ? (
            <div className="bg-white dark:bg-[#1C1815] border border-dashed border-[#D8CBB8] dark:border-[#3A322A] rounded-2xl p-10 text-center space-y-2">
              <p className="font-serif text-xl text-[#1C1917] dark:text-[#FAF8F4]">No saved looks yet</p>
              <p className="text-xs text-[#6B655E] dark:text-[#A3988C]">
                Chat with the assistant and click Save on any outfit pairing you want to keep.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {savedOutfits.map((outfit) => (
                <article
                  key={outfit.id}
                  className="bg-white dark:bg-[#1C1815] border border-[#E6DFD3] dark:border-[#332C25] rounded-2xl p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-medium text-sm text-[#1C1917] dark:text-[#FAF8F4]">
                        {outfit.title}
                      </h3>
                      <p className="text-xs text-[#6B655E] dark:text-[#A3988C]">{outfit.occasion}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void deleteSavedOutfit(outfit.id)}
                      className="text-[#7A2E1E] dark:text-[#E5A799] p-1 cursor-pointer"
                      aria-label={`Delete ${outfit.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <ul className="space-y-1 text-xs text-[#1C1917] dark:text-[#F5EFE6]">
                    {outfit.items.map((item, i) => (
                      <li key={i} className="flex justify-between gap-2 py-1 border-t border-[#F2EDE4] dark:border-[#2A241E]">
                        <span>{item.itemTitle}</span>
                        <span className="font-mono text-[#6B655E] dark:text-[#B8AEA2]">{item.recommendedSize}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'history' && (
        <div className="space-y-3">
          {stylingHistory.length === 0 ? (
            <div className="bg-white dark:bg-[#1C1815] border border-dashed border-[#D8CBB8] dark:border-[#3A322A] rounded-2xl p-10 text-center space-y-2">
              <p className="font-serif text-xl text-[#1C1917] dark:text-[#FAF8F4]">No conversations saved yet</p>
              <p className="text-xs text-[#6B655E] dark:text-[#A3988C]">
                Your AI Assistant questions and replies will appear here automatically after you sign in.
              </p>
            </div>
          ) : (
            stylingHistory.slice(0, 20).map((entry) => (
              <article
                key={entry.id}
                className="bg-white dark:bg-[#1C1815] border border-[#E6DFD3] dark:border-[#332C25] rounded-2xl p-5 space-y-2"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="font-medium text-sm text-[#1C1917] dark:text-[#FAF8F4]">
                    {entry.userPrompt}
                  </p>
                  <button
                    type="button"
                    onClick={() => void deleteStylingHistoryEntry(entry.id)}
                    className="text-[#7A2E1E] dark:text-[#E5A799] p-1 shrink-0 cursor-pointer"
                    aria-label="Delete conversation entry"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-xs text-[#6B655E] dark:text-[#B8AEA2] leading-relaxed">
                  {entry.assistantReply}
                </p>
                <p className="text-[11px] text-[#8A8279]">
                  {entry.occasion || 'General'} · {new Date(entry.createdAt).toLocaleDateString()}
                </p>
              </article>
            ))
          )}
        </div>
      )}
    </div>
  );
}
