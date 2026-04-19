/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect } from "react";
import { 
  Send, 
  Image as ImageIcon, 
  Plus, 
  MessageSquare, 
  History, 
  Layout, 
  Mail, 
  Loader2, 
  Sparkles,
  ChevronRight,
  ChevronLeft,
  X,
  Target
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import ReactMarkdown from "react-markdown";
import { Campaign, ImageSize, ChatMessage } from "./types";
import { generateCampaignText, generateCampaignImage, chatRefinement } from "./services/gemini";

export default function App() {
  const [loading, setLoading] = useState(false);
  const [loadingImage, setLoadingImage] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [imageSize, setImageSize] = useState<ImageSize>("1K");
  const [currentCampaign, setCurrentCampaign] = useState<Campaign | null>(null);
  const [history, setHistory] = useState<Campaign[]>([]);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!prompt.trim()) return;

    setLoading(true);
    try {
      const campaignText = await generateCampaignText(prompt);
      const newCampaign: Campaign = {
        id: crypto.randomUUID(),
        title: campaignText.title || "Untitled Campaign",
        subject: campaignText.subject || "No Subject",
        previewText: campaignText.previewText || "",
        body: campaignText.body || "",
        ctaText: campaignText.ctaText || "Click Here",
        createdAt: Date.now(),
      };
      
      setCurrentCampaign(newCampaign);
      setHistory(prev => [newCampaign, ...prev]);
      
      // Auto-generate image
      setLoadingImage(true);
      try {
        const imageUrl = await generateCampaignImage(prompt, imageSize);
        setCurrentCampaign(prev => prev ? { ...prev, imageUrl } : null);
        setHistory(prev => prev.map(c => c.id === newCampaign.id ? { ...c, imageUrl } : c));
      } catch (error) {
        console.error("Image generation failed", error);
      } finally {
        setLoadingImage(false);
      }
    } catch (error) {
      console.error("Generation failed", error);
    } finally {
      setLoading(false);
    }
  };

  const handleChatSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !currentCampaign) return;

    const userMsg: ChatMessage = { role: "user", text: chatInput };
    setChatMessages(prev => [...prev, userMsg]);
    setChatInput("");

    try {
      const response = await chatRefinement([...chatMessages, userMsg], chatInput, currentCampaign);
      setChatMessages(prev => [...prev, { role: "model", text: response }]);
    } catch (error) {
      console.error("Chat failed", error);
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 text-slate-900">
      {/* Sidebar */}
      <AnimatePresence initial={false}>
        {sidebarOpen && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 280, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            className="border-r border-slate-200 bg-white flex flex-col overflow-hidden shadow-sm"
          >
            <div className="p-6 border-bottom border-slate-100 flex items-center gap-3">
              <div className="w-10 h-10 bg-brand rounded-xl flex items-center justify-center text-white shadow-lg shadow-brand/20">
                <Target size={22} className="text-white" />
              </div>
              <h1 className="font-display font-medium text-xl tracking-tight text-brand">CampaignCraft</h1>
            </div>

            <div className="p-4">
              <button 
                onClick={() => {
                  setCurrentCampaign(null);
                  setChatMessages([]);
                  setPrompt("");
                }}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all font-medium text-slate-700"
              >
                <Plus size={18} />
                New Campaign
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 space-y-2 pb-6">
              <div className="flex items-center gap-2 px-2 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                <History size={14} />
                Recent Campaigns
              </div>
              {history.map((campaign) => (
                <button
                  key={campaign.id}
                  onClick={() => setCurrentCampaign(campaign)}
                  className={`w-full text-left p-3 rounded-xl transition-all border group ${
                    currentCampaign?.id === campaign.id 
                      ? "bg-brand/5 border-brand/20 text-brand font-medium shadow-sm" 
                      : "border-transparent hover:bg-slate-50 text-slate-600 hover:text-brand"
                  }`}
                >
                  <div className="font-medium truncate text-sm">{campaign.title}</div>
                  <div className="text-[10px] opacity-60 flex items-center gap-1 mt-1 font-mono">
                    <Mail size={10} />
                    {new Date(campaign.createdAt).toLocaleDateString()}
                  </div>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 flex flex-col relative h-full">
        <header className="h-16 border-b border-slate-200 bg-white/80 backdrop-blur-md flex items-center justify-between px-6 sticky top-0 z-10">
          <button 
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 hover:bg-slate-100 rounded-lg text-slate-500 transition-colors"
          >
            {sidebarOpen ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
          </button>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-lg text-xs font-medium">
              {(["1K", "2K", "4K"] as ImageSize[]).map((size) => (
                <button
                  key={size}
                  onClick={() => setImageSize(size)}
                  className={`px-3 py-1 rounded-md transition-all ${
                    imageSize === size 
                      ? "bg-white text-brand shadow-sm" 
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-8 max-w-4xl mx-auto w-full">
          {!currentCampaign && !loading ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto space-y-6 py-20">
              <div className="w-16 h-16 bg-brand/5 text-brand rounded-full flex items-center justify-center animate-pulse mb-2">
                <Sparkles size={32} />
              </div>
              <h2 className="text-4xl font-display font-medium text-slate-900 leading-tight">
                Create your next winning campaign.
              </h2>
              <p className="text-slate-500 text-lg leading-relaxed">
                Enter a simple description of your goal, audience, and offer. 
                We'll handle the copy and visuals.
              </p>
              <div className="w-full relative mt-8 group">
                <form onSubmit={handleGenerate} className="relative">
                  <input
                    type="text"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="E.g. A summer clearance sale for eco-friendly sneakers..."
                    className="w-full bg-white border border-slate-200 rounded-2xl py-5 pl-7 pr-16 focus:ring-4 focus:ring-brand/10 focus:border-brand shadow-xl shadow-slate-200/50 transition-all text-lg outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!prompt.trim() || loading}
                    className="absolute right-3 top-3 bottom-3 aspect-square bg-brand text-white rounded-xl flex items-center justify-center hover:bg-brand/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed group-hover:scale-105 active:scale-95 shadow-lg shadow-brand/20"
                  >
                    {loading ? <Loader2 className="animate-spin" /> : <Send size={20} />}
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <div className="space-y-8 pb-32">
              <AnimatePresence mode="wait">
                {loading ? (
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="flex flex-col items-center justify-center py-20 space-y-4"
                  >
                    <Loader2 size={40} className="animate-spin text-brand" />
                    <p className="text-lg font-medium text-slate-600">Generating your campaign copy...</p>
                  </motion.div>
                ) : currentCampaign && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="bg-white border border-slate-200 rounded-3xl shadow-xl shadow-slate-200/40 overflow-hidden"
                  >
                    {/* Visual Asset Container */}
                    <div className="aspect-[16/9] bg-slate-100 relative group overflow-hidden border-b border-slate-100">
                      {loadingImage ? (
                        <div className="absolute inset-0 flex flex-col items-center justify-center space-y-3 bg-slate-50">
                          <Loader2 size={28} className="animate-spin text-slate-400" />
                          <span className="text-xs uppercase tracking-widest font-semibold text-slate-400">Rendering Asset</span>
                        </div>
                      ) : currentCampaign.imageUrl ? (
                        <img 
                          src={currentCampaign.imageUrl} 
                          alt="Campaign visual" 
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                      ) : (
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400">
                          <ImageIcon size={48} className="opacity-20 mb-2" />
                          <p className="text-sm font-medium">No visual assets generated yet.</p>
                        </div>
                      )}
                      
                      <div className="absolute top-4 left-4">
                        <span className="bg-white/90 backdrop-blur-sm px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest text-slate-600 shadow-sm border border-white/50">
                          Primary Visual
                        </span>
                      </div>
                    </div>

                    {/* Email Content */}
                    <div className="p-10 space-y-8">
                      <div className="space-y-4 overflow-hidden">
                        <div className="flex items-center gap-3">
                          <span className="px-2 py-1 bg-slate-100 rounded text-[10px] font-bold text-slate-500 uppercase tracking-wider">Subject</span>
                          <h3 className="text-xl font-bold text-slate-900">{currentCampaign.subject}</h3>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="px-2 py-1 bg-slate-100 rounded text-[10px] font-bold text-slate-500 uppercase tracking-wider">Preview</span>
                          <p className="text-slate-500 text-sm italic">{currentCampaign.previewText}</p>
                        </div>
                        <hr className="border-slate-100" />
                      </div>

                      <div className="email-body prose prose-slate prose-lg max-w-none prose-headings:font-display">
                        <ReactMarkdown>{currentCampaign.body}</ReactMarkdown>
                      </div>

                      <div className="pt-8 flex justify-center">
                        <button className="bg-brand text-white py-4 px-12 rounded-2xl font-bold tracking-tight hover:shadow-2xl hover:shadow-brand/40 transition-all hover:-translate-y-1 active:translate-y-0 text-lg">
                          {currentCampaign.ctaText}
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </main>

        {/* Floating Chat Interface */}
        <div className="fixed bottom-8 right-8 z-50 flex flex-col items-end gap-4 pointer-events-none">
          <AnimatePresence>
            {chatOpen && (
              <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 20, scale: 0.9 }}
                className="w-[400px] h-[550px] bg-white border border-slate-200 rounded-3xl shadow-2xl flex flex-col overflow-hidden pointer-events-auto"
              >
                <div className="bg-brand p-5 flex items-center justify-between text-white shadow-md relative z-10">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
                      <MessageSquare size={18} />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm">Campaign Consultant</h4>
                      <p className="text-[10px] text-brand-100 opacity-80 uppercase tracking-widest font-semibold">Refine & Strategize</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setChatOpen(false)}
                    className="p-1 hover:bg-white/10 rounded-lg transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50">
                  {chatMessages.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-3 opacity-40">
                      <MessageSquare size={40} />
                      <p className="text-sm font-medium">Ask to refine the subject, change the tone, or get strategy tips for this campaign.</p>
                    </div>
                  )}
                  {chatMessages.map((msg, i) => (
                    <div 
                      key={i} 
                      className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                    >
                      <div className={`max-w-[85%] p-4 rounded-2xl text-sm leading-relaxed ${
                        msg.role === "user" 
                          ? "bg-brand text-white rounded-tr-none shadow-lg shadow-brand/10" 
                          : "bg-white border border-slate-200 text-slate-700 rounded-tl-none shadow-sm"
                      }`}>
                        {msg.text}
                      </div>
                    </div>
                  ))}
                  <div ref={chatEndRef} />
                </div>

                <form onSubmit={handleChatSend} className="p-4 bg-white border-t border-slate-100 flex gap-2">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Ask for changes..."
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-brand/10 focus:border-brand outline-none transition-all"
                  />
                  <button
                    type="submit"
                    disabled={!chatInput.trim()}
                    className="p-3 bg-brand text-white rounded-xl hover:bg-brand/90 transition-all disabled:opacity-50"
                  >
                    <Send size={18} />
                  </button>
                </form>
              </motion.div>
            )}
          </AnimatePresence>

          <button
            onClick={() => setChatOpen(!chatOpen)}
            className={`pointer-events-auto p-5 rounded-full shadow-2xl transition-all hover:scale-110 active:scale-95 flex items-center gap-3 group bg-brand text-white`}
          >
            <div className="flex items-center gap-2 max-w-0 group-hover:max-w-xs transition-all duration-500 overflow-hidden whitespace-nowrap">
              <span className="font-bold text-sm ml-2">Chat with Agent</span>
            </div>
            <MessageSquare size={24} />
          </button>
        </div>
      </div>
    </div>
  );
}
