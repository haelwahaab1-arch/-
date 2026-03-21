import React, { useState, useCallback, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Upload, 
  Sparkles, 
  ChevronRight, 
  ChevronLeft, 
  Send, 
  RefreshCw,
  Image as ImageIcon,
  MessageSquare,
  ShoppingBag,
  X
} from 'lucide-react';
import ImageCompareSlider from './components/ImageCompareSlider';
import { generateRoomMakeover, refineDesign } from './services/geminiService';
import ReactMarkdown from 'react-markdown';

const STYLES = [
  { id: 'scandinavian', name: 'Scandinavian', description: 'Minimalist, functional, and cozy with light woods.', image: 'https://picsum.photos/seed/scandi/400/300' },
  { id: 'mid-century', name: 'Mid-Century Modern', description: 'Retro vibes with organic shapes and bold colors.', image: 'https://picsum.photos/seed/mcm/400/300' },
  { id: 'industrial', name: 'Industrial', description: 'Raw materials, exposed brick, and metal accents.', image: 'https://picsum.photos/seed/industrial/400/300' },
  { id: 'bohemian', name: 'Bohemian', description: 'Eclectic, layered textures, and vibrant patterns.', image: 'https://picsum.photos/seed/boho/400/300' },
  { id: 'minimalist', name: 'Minimalist', description: 'Clean lines, neutral palette, and zero clutter.', image: 'https://picsum.photos/seed/minimal/400/300' },
  { id: 'japandi', name: 'Japandi', description: 'Japanese elegance meets Scandinavian functionality.', image: 'https://picsum.photos/seed/japandi/400/300' },
];

export default function App() {
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [reimaginedImage, setReimaginedImage] = useState<string | null>(null);
  const [selectedStyle, setSelectedStyle] = useState(STYLES[0]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [chatMessages, setChatMessages] = useState<{ role: 'user' | 'model'; text: string }[]>([]);
  const [history, setHistory] = useState<{ role: 'user' | 'model'; text: string }[][]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [userInput, setUserInput] = useState('');
  const [isRefining, setIsRefining] = useState(false);

  // Update history when chatMessages change (only if not navigating history)
  const addToHistory = (newMessages: { role: 'user' | 'model'; text: string }[]) => {
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(newMessages);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
    setChatMessages(newMessages);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const prevIndex = historyIndex - 1;
      setHistoryIndex(prevIndex);
      setChatMessages(history[prevIndex]);
    } else if (historyIndex === 0) {
      setHistoryIndex(-1);
      setChatMessages([]);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const nextIndex = historyIndex + 1;
      setHistoryIndex(nextIndex);
      setChatMessages(history[nextIndex]);
    }
  };

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    const reader = new FileReader();
    reader.onload = () => {
      setOriginalImage(reader.result as string);
      setReimaginedImage(null);
      setChatMessages([]);
      setHistory([]);
      setHistoryIndex(-1);
    };
    reader.readAsDataURL(file);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': [] },
    multiple: false,
  });

  const handleGenerate = async () => {
    if (!originalImage) return;
    setIsGenerating(true);
    try {
      const result = await generateRoomMakeover(originalImage, selectedStyle.name);
      setReimaginedImage(result);
    } catch (error) {
      console.error('Generation failed:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!userInput.trim() || !originalImage || !reimaginedImage || isRefining) return;

    const userMsg = userInput;
    setUserInput('');
    const newMessagesWithUser = [...chatMessages, { role: 'user' as const, text: userMsg }];
    setChatMessages(newMessagesWithUser);
    setIsRefining(true);

    try {
      const historyForGemini = chatMessages.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));
      
      const response = await refineDesign(originalImage, reimaginedImage, userMsg, historyForGemini);
      const finalMessages = [...newMessagesWithUser, { role: 'model' as const, text: response }];
      addToHistory(finalMessages);
    } catch (error) {
      console.error('Refinement failed:', error);
      const errorMessages = [...newMessagesWithUser, { role: 'model' as const, text: "I'm sorry, I encountered an error. Please try again." }];
      addToHistory(errorMessages);
    } finally {
      setIsRefining(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="p-6 md:p-10 flex justify-between items-end border-b border-ink/5">
        <div>
          <p className="text-[10px] uppercase tracking-[0.2em] font-semibold opacity-50 mb-2">AI Interior Design Consultant</p>
          <h1 className="magazine-title text-6xl md:text-8xl uppercase">Reimagine</h1>
        </div>
        <div className="hidden md:block text-right max-w-xs">
          <p className="text-sm italic opacity-70">Transform your living space with the power of generative AI. Upload, select a style, and refine your vision.</p>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full p-6 md:p-10 space-y-12">
        {/* Upload & Preview Section */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-8 space-y-6">
            {!originalImage ? (
              <div 
                {...getRootProps()} 
                className={`aspect-video rounded-2xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all
                  ${isDragActive ? 'border-ink bg-ink/5' : 'border-ink/10 hover:border-ink/30 hover:bg-ink/[0.02]'}`}
              >
                <input {...getInputProps()} />
                <div className="w-16 h-16 bg-ink/5 rounded-full flex items-center justify-center mb-4">
                  <Upload className="w-8 h-8 opacity-50" />
                </div>
                <p className="text-xl font-medium">Drop your room photo here</p>
                <p className="text-sm opacity-50 mt-2">or click to browse files</p>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="relative group">
                  {reimaginedImage ? (
                    <ImageCompareSlider itemOne={originalImage} itemTwo={reimaginedImage} />
                  ) : (
                    <div className="aspect-video rounded-2xl overflow-hidden border border-ink/10 shadow-2xl bg-white">
                      <img src={originalImage} alt="Original" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      {isGenerating && (
                        <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center">
                          <motion.div 
                            animate={{ rotate: 360 }}
                            transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                            className="mb-4"
                          >
                            <Sparkles className="w-12 h-12 text-ink" />
                          </motion.div>
                          <p className="magazine-title text-2xl uppercase">Generating Design...</p>
                          <p className="text-sm opacity-50 mt-2">Applying {selectedStyle.name} aesthetic</p>
                        </div>
                      )}
                    </div>
                  )}
                  <button 
                    onClick={() => { setOriginalImage(null); setReimaginedImage(null); setChatMessages([]); setHistory([]); setHistoryIndex(-1); }}
                    className="absolute top-4 right-4 p-2 bg-white/80 backdrop-blur-md rounded-full shadow-lg hover:bg-white transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {originalImage && !reimaginedImage && !isGenerating && (
                  <motion.button
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    onClick={handleGenerate}
                    className="w-full py-6 bg-ink text-paper rounded-xl font-display text-2xl uppercase tracking-wider hover:bg-ink/90 transition-all flex items-center justify-center gap-3"
                  >
                    <Sparkles className="w-6 h-6" />
                    Generate Makeover
                  </motion.button>
                )}
              </div>
            )}
          </div>

          {/* Style Selection Sidebar */}
          <div className="lg:col-span-4 space-y-8">
            <div className="space-y-2">
              <h2 className="text-[10px] uppercase tracking-[0.2em] font-bold opacity-50">Select Aesthetic</h2>
              <div className="h-px bg-ink/10 w-full" />
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-1 gap-4 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
              {STYLES.map((style) => (
                <button
                  key={style.id}
                  onClick={() => setSelectedStyle(style)}
                  className={`group relative p-4 rounded-xl border transition-all text-left
                    ${selectedStyle.id === style.id ? 'border-ink bg-ink/[0.02]' : 'border-ink/5 hover:border-ink/20'}`}
                >
                  <div className="flex gap-4 items-center">
                    <div className="w-16 h-16 rounded-lg overflow-hidden flex-shrink-0">
                      <img src={style.image} alt={style.name} className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all" referrerPolicy="no-referrer" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm uppercase tracking-tight">{style.name}</h3>
                      <p className="text-[10px] opacity-50 line-clamp-1">{style.description}</p>
                    </div>
                  </div>
                  {selectedStyle.id === style.id && (
                    <motion.div layoutId="active-style" className="absolute inset-0 border-2 border-ink rounded-xl pointer-events-none" />
                  )}
                </button>
              ))}
            </div>

            {reimaginedImage && (
              <div className="p-6 glass-panel rounded-2xl space-y-4">
                <div className="flex items-center gap-2 text-ink">
                  <ShoppingBag className="w-5 h-5" />
                  <h3 className="font-bold uppercase text-xs tracking-wider">Design Summary</h3>
                </div>
                <p className="text-xs opacity-70 leading-relaxed">
                  Your room has been reimagined with <strong>{selectedStyle.name}</strong> principles. 
                  Use the chat below to refine specific elements like furniture, colors, or lighting.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Chat Section */}
        {reimaginedImage && (
          <section className="space-y-6">
            <div className="flex justify-between items-end">
              <div className="space-y-2 flex-1">
                <h2 className="text-[10px] uppercase tracking-[0.2em] font-bold opacity-50">Refine Your Vision</h2>
                <div className="h-px bg-ink/10 w-full" />
              </div>
              <div className="flex gap-2 ml-4 mb-1">
                <button 
                  onClick={handleUndo}
                  disabled={historyIndex < 0}
                  className="p-2 rounded-lg border border-ink/10 hover:bg-ink/5 disabled:opacity-20 transition-all"
                  title="Undo"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button 
                  onClick={handleRedo}
                  disabled={historyIndex >= history.length - 1}
                  className="p-2 rounded-lg border border-ink/10 hover:bg-ink/5 disabled:opacity-20 transition-all"
                  title="Redo"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
              <div className="lg:col-span-8 space-y-4">
                <div className="glass-panel rounded-2xl h-[500px] flex flex-col overflow-hidden">
                  <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
                    {chatMessages.length === 0 && (
                      <div className="h-full flex flex-col items-center justify-center text-center opacity-30 space-y-4">
                        <MessageSquare className="w-12 h-12" />
                        <p className="text-sm italic">Ask me to change colors, furniture, or layout...</p>
                      </div>
                    )}
                    {chatMessages.map((msg, i) => (
                      <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[80%] p-4 rounded-2xl text-sm leading-relaxed ${
                          msg.role === 'user' ? 'bg-ink text-paper' : 'bg-white border border-ink/5 shadow-sm'
                        }`}>
                          <ReactMarkdown>{msg.text}</ReactMarkdown>
                        </div>
                      </div>
                    ))}
                    {isRefining && (
                      <div className="flex justify-start">
                        <div className="bg-white border border-ink/5 p-4 rounded-2xl flex gap-2">
                          <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1.5 }} className="w-2 h-2 bg-ink/20 rounded-full" />
                          <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1.5, delay: 0.2 }} className="w-2 h-2 bg-ink/20 rounded-full" />
                          <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1.5, delay: 0.4 }} className="w-2 h-2 bg-ink/20 rounded-full" />
                        </div>
                      </div>
                    )}
                  </div>
                  <form onSubmit={handleSendMessage} className="p-4 border-t border-ink/5 bg-white/50">
                    <div className="relative">
                      <input 
                        type="text" 
                        value={userInput}
                        onChange={(e) => setUserInput(e.target.value)}
                        placeholder="e.g., 'Make the rug blue and add more plants'"
                        className="w-full bg-white border border-ink/10 rounded-xl py-4 pl-6 pr-14 focus:outline-none focus:border-ink/30 transition-all text-sm"
                      />
                      <button 
                        type="submit"
                        disabled={!userInput.trim() || isRefining}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-ink text-paper rounded-lg disabled:opacity-30 transition-all"
                      >
                        <Send className="w-5 h-5" />
                      </button>
                    </div>
                  </form>
                </div>
              </div>

              <div className="lg:col-span-4 space-y-6">
                <div className="p-6 bg-ink text-paper rounded-2xl space-y-6">
                  <h3 className="font-display text-2xl uppercase tracking-tight">Pro Tips</h3>
                  <ul className="space-y-4 text-xs opacity-80">
                    <li className="flex gap-3">
                      <div className="w-5 h-5 rounded-full bg-paper/10 flex items-center justify-center flex-shrink-0">1</div>
                      <p>Be specific about materials (e.g., "velvet", "oak", "brushed brass").</p>
                    </li>
                    <li className="flex gap-3">
                      <div className="w-5 h-5 rounded-full bg-paper/10 flex items-center justify-center flex-shrink-0">2</div>
                      <p>Mention lighting preferences to change the mood of the reimagined space.</p>
                    </li>
                    <li className="flex gap-3">
                      <div className="w-5 h-5 rounded-full bg-paper/10 flex items-center justify-center flex-shrink-0">3</div>
                      <p>Ask for shoppable links to find similar items in the design.</p>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="p-10 border-t border-ink/5 text-center">
        <p className="text-[10px] uppercase tracking-[0.4em] font-bold opacity-30">© 2026 AI Interior Design Consultant</p>
      </footer>
    </div>
  );
}
