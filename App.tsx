
import React, { useState, useCallback } from 'react';
import { Chapter, Topic, AppStep, PYQFile } from './types';
import { generateNotesForTopic } from './services/geminiService';
import MathRenderer from './components/MathRenderer';

const App: React.FC = () => {
  const [step, setStep] = useState<AppStep>('setup');
  const [chapter, setChapter] = useState<Chapter>({
    name: '',
    topics: Array.from({ length: 10 }, (_, i) => ({
      id: Math.random().toString(36).substr(2, 9),
      name: '',
      pyqs: []
    }))
  });
  const [activeTopicIndex, setActiveTopicIndex] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChapterNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setChapter(prev => ({ ...prev, name: e.target.value }));
  };

  const handleTopicNameChange = (index: number, name: string) => {
    const newTopics = [...chapter.topics];
    newTopics[index].name = name;
    setChapter(prev => ({ ...prev, topics: newTopics }));
  };

  const handleFileUpload = async (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const newPyqs: PYQFile[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const base64 = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
      });
      newPyqs.push({
        id: Math.random().toString(36).substr(2, 9),
        name: file.name,
        base64,
        mimeType: file.type
      });
    }

    const newTopics = [...chapter.topics];
    newTopics[index].pyqs = [...newTopics[index].pyqs, ...newPyqs];
    setChapter(prev => ({ ...prev, topics: newTopics }));
  };

  const removeFile = (topicIndex: number, fileId: string) => {
    const newTopics = [...chapter.topics];
    newTopics[topicIndex].pyqs = newTopics[topicIndex].pyqs.filter(f => f.id !== fileId);
    setChapter(prev => ({ ...prev, topics: newTopics }));
  };

  const startGeneration = async () => {
    setIsProcessing(true);
    setError(null);
    setStep('results');

    const updatedTopics = [...chapter.topics];
    
    // Generate notes sequentially to avoid rate limits
    for (let i = 0; i < updatedTopics.length; i++) {
      const topic = updatedTopics[i];
      if (!topic.name || topic.pyqs.length === 0) continue;

      try {
        updatedTopics[i].isGenerating = true;
        setChapter(prev => ({ ...prev, topics: updatedTopics }));
        
        const notes = await generateNotesForTopic(chapter.name, topic);
        
        updatedTopics[i].notes = notes;
        updatedTopics[i].isGenerating = false;
        setChapter(prev => ({ ...prev, topics: updatedTopics }));
      } catch (err: any) {
        setError(`Error generating for ${topic.name}: ${err.message}`);
        updatedTopics[i].isGenerating = false;
        setChapter(prev => ({ ...prev, topics: updatedTopics }));
      }
    }
    setIsProcessing(false);
  };

  return (
    <div className="min-h-screen pb-20">
      {/* Header */}
      <header className="bg-indigo-900 text-white p-6 shadow-lg mb-8 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <h1 className="text-2xl font-bold tracking-tight">MathMaster <span className="text-indigo-300 font-light">UPSC Optional</span></h1>
          <div className="flex gap-4">
            <button 
              onClick={() => setStep('setup')}
              className={`px-4 py-2 rounded-lg transition ${step === 'setup' ? 'bg-indigo-700' : 'hover:bg-indigo-800'}`}
            >
              1. Setup
            </button>
            <button 
              onClick={() => setStep('upload')}
              disabled={!chapter.name}
              className={`px-4 py-2 rounded-lg transition ${step === 'upload' ? 'bg-indigo-700' : 'hover:bg-indigo-800 disabled:opacity-50'}`}
            >
              2. Upload PYQs
            </button>
            <button 
              onClick={() => setStep('results')}
              disabled={!chapter.topics.some(t => t.pyqs.length > 0)}
              className={`px-4 py-2 rounded-lg transition ${step === 'results' ? 'bg-indigo-700' : 'hover:bg-indigo-800 disabled:opacity-50'}`}
            >
              3. View Notes
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6">
        {step === 'setup' && (
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 animate-fadeIn">
            <h2 className="text-xl font-semibold mb-6 text-slate-800">Chapter & Topics Configuration</h2>
            <div className="mb-8">
              <label className="block text-sm font-medium text-slate-600 mb-2">Chapter Name (e.g., Real Analysis, Linear Algebra)</label>
              <input 
                type="text" 
                value={chapter.name} 
                onChange={handleChapterNameChange}
                placeholder="Enter chapter name..."
                className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {chapter.topics.map((topic, i) => (
                <div key={topic.id} className="relative">
                  <span className="absolute left-4 top-4 text-xs font-bold text-slate-400">TOPIC {i + 1}</span>
                  <input 
                    type="text" 
                    value={topic.name} 
                    onChange={(e) => handleTopicNameChange(i, e.target.value)}
                    placeholder="Enter topic name..."
                    className="w-full p-4 pt-8 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition"
                  />
                </div>
              ))}
            </div>
            <div className="mt-8 flex justify-end">
              <button 
                onClick={() => setStep('upload')}
                disabled={!chapter.name || chapter.topics.every(t => !t.name)}
                className="bg-indigo-600 text-white px-8 py-4 rounded-xl font-semibold hover:bg-indigo-700 transition shadow-md disabled:opacity-50"
              >
                Proceed to Upload PYQs
              </button>
            </div>
          </div>
        )}

        {step === 'upload' && (
          <div className="animate-fadeIn">
            <div className="bg-indigo-50 border border-indigo-100 p-6 rounded-2xl mb-8 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-indigo-900">{chapter.name}</h2>
                <p className="text-indigo-700">Upload previous year question images for each topic.</p>
              </div>
              <button 
                onClick={startGeneration}
                className="bg-indigo-600 text-white px-8 py-4 rounded-xl font-semibold hover:bg-indigo-700 transition shadow-lg flex items-center gap-2"
              >
                Generate All Notes
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="md:col-span-1 space-y-2">
                {chapter.topics.map((topic, i) => (
                  <button
                    key={topic.id}
                    onClick={() => setActiveTopicIndex(i)}
                    className={`w-full text-left p-4 rounded-xl transition flex items-center justify-between group ${activeTopicIndex === i ? 'bg-white shadow-md border-l-4 border-l-indigo-600' : 'bg-transparent hover:bg-white/50'}`}
                  >
                    <div>
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Topic {i+1}</div>
                      <div className={`font-medium ${activeTopicIndex === i ? 'text-indigo-900' : 'text-slate-600'}`}>
                        {topic.name || `Empty Topic`}
                      </div>
                    </div>
                    {topic.pyqs.length > 0 && (
                      <span className="bg-green-100 text-green-700 text-xs px-2 py-1 rounded-full font-bold">
                        {topic.pyqs.length}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              <div className="md:col-span-3 bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
                <div className="flex justify-between items-start mb-6">
                  <h3 className="text-xl font-bold text-slate-800">{chapter.topics[activeTopicIndex].name || `Please name this topic first`}</h3>
                </div>

                <div className="border-2 border-dashed border-slate-200 rounded-2xl p-12 text-center relative group hover:border-indigo-400 transition cursor-pointer">
                  <input 
                    type="file" 
                    multiple 
                    accept="image/*,application/pdf"
                    onChange={(e) => handleFileUpload(activeTopicIndex, e)}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                  <div className="space-y-4">
                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto group-hover:bg-indigo-50 transition">
                      <svg className="w-8 h-8 text-slate-400 group-hover:text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                    </div>
                    <div>
                      <p className="text-lg font-medium text-slate-700">Click to upload PYQs</p>
                      <p className="text-sm text-slate-400">PDFs or Images (JPG, PNG)</p>
                    </div>
                  </div>
                </div>

                <div className="mt-8">
                  <h4 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4">Uploaded Files ({chapter.topics[activeTopicIndex].pyqs.length})</h4>
                  <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                    {chapter.topics[activeTopicIndex].pyqs.map((file) => (
                      <div key={file.id} className="bg-slate-50 p-3 rounded-lg border border-slate-200 flex items-center justify-between group">
                        <div className="flex items-center gap-3 overflow-hidden">
                          {file.mimeType.includes('image') ? (
                            <div className="w-10 h-10 rounded bg-slate-200 flex-shrink-0 bg-cover bg-center" style={{ backgroundImage: `url(${file.base64})` }} />
                          ) : (
                            <div className="w-10 h-10 rounded bg-red-100 flex items-center justify-center flex-shrink-0 text-red-500">
                              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14h2v2h-2v-2zm0-10h2v8h-2V6z"/></svg>
                            </div>
                          )}
                          <span className="text-xs text-slate-600 truncate font-medium">{file.name}</span>
                        </div>
                        <button 
                          onClick={() => removeFile(activeTopicIndex, file.id)}
                          className="text-slate-400 hover:text-red-500 transition"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 'results' && (
          <div className="animate-fadeIn">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl mb-6 flex justify-between items-center">
                <span>{error}</span>
                <button onClick={() => setError(null)} className="font-bold">&times;</button>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <aside className="md:col-span-1">
                <div className="sticky top-28 space-y-2">
                   {chapter.topics.map((topic, i) => (
                    <button
                      key={topic.id}
                      onClick={() => setActiveTopicIndex(i)}
                      disabled={!topic.notes && !topic.isGenerating}
                      className={`w-full text-left p-4 rounded-xl transition group ${activeTopicIndex === i ? 'bg-white shadow-md border-l-4 border-l-indigo-600' : 'bg-transparent hover:bg-white/50 opacity-60'}`}
                    >
                      <div className="text-[10px] font-bold text-slate-400 uppercase">Topic {i+1}</div>
                      <div className="font-medium text-slate-900 flex items-center gap-2">
                        {topic.name || `Topic ${i+1}`}
                        {topic.isGenerating && (
                          <svg className="animate-spin h-4 w-4 text-indigo-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </aside>

              <div className="md:col-span-3">
                <div className="bg-white p-10 rounded-3xl shadow-xl border border-slate-100 min-h-[600px]">
                  {chapter.topics[activeTopicIndex].isGenerating ? (
                    <div className="flex flex-col items-center justify-center h-full py-20 space-y-6">
                      <div className="w-16 h-16 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
                      <div className="text-center">
                        <h3 className="text-xl font-bold text-slate-800">Synthesizing Deep Notes...</h3>
                        <p className="text-slate-500">Analyzing {chapter.topics[activeTopicIndex].pyqs.length} PYQs for {chapter.topics[activeTopicIndex].name}</p>
                      </div>
                    </div>
                  ) : chapter.topics[activeTopicIndex].notes ? (
                    <div className="animate-fadeIn">
                      <div className="mb-8 pb-8 border-b border-slate-100">
                        <div className="text-indigo-600 font-bold uppercase tracking-widest text-xs mb-2">{chapter.name}</div>
                        <h2 className="text-4xl font-extrabold text-slate-900">{chapter.topics[activeTopicIndex].name}</h2>
                      </div>
                      <MathRenderer content={chapter.topics[activeTopicIndex].notes!} />
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full py-20 text-slate-400 space-y-4">
                      <svg className="w-20 h-20 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                      <p className="text-xl">No notes generated yet for this topic.</p>
                      {!isProcessing && (
                        <button onClick={() => setStep('upload')} className="text-indigo-600 font-bold hover:underline">Go back to upload PYQs</button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Floating CTA */}
      {step === 'upload' && chapter.topics.some(t => t.pyqs.length > 0) && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-white/80 backdrop-blur-md px-8 py-4 rounded-full shadow-2xl border border-indigo-100 flex items-center gap-6 z-40">
          <div className="text-sm">
            <span className="font-bold text-indigo-900">{chapter.topics.reduce((acc, t) => acc + t.pyqs.length, 0)}</span> PYQs across <span className="font-bold text-indigo-900">{chapter.topics.filter(t => t.pyqs.length > 0).length}</span> topics.
          </div>
          <button 
            onClick={startGeneration}
            className="bg-indigo-600 text-white px-6 py-2 rounded-full font-bold hover:bg-indigo-700 transition"
          >
            Generate Master Notes
          </button>
        </div>
      )}
    </div>
  );
};

export default App;
