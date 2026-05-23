import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import axios from 'axios';

const HeatmapOverlay = ({ elaMap, shape, isVisible }) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!elaMap || !shape || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const { width, height } = shape;
    canvas.width = width;
    canvas.height = height;
    const imageData = ctx.createImageData(width, height);
    const data = imageData.data;
    for (let i = 0; i < height; i++) {
      for (let j = 0; j < width; j++) {
        const idx = (i * width + j) * 4;
        const intensity = elaMap[i][j];
        data[idx] = 255;
        data[idx + 1] = 0;
        data[idx + 2] = 0;
        data[idx + 3] = intensity * 255;
      }
    }
    ctx.putImageData(imageData, 0, 0);
  }, [elaMap, shape]);

  return (
    <canvas
      ref={canvasRef}
      className={`absolute inset-0 w-full h-full object-contain pointer-events-none transition-opacity duration-700 ease-in-out mix-blend-screen
        ${isVisible ? 'opacity-80' : 'opacity-0'}
      `}
      style={{ filter: 'blur(3px) brightness(1.8) drop-shadow(0 0 15px rgba(244, 63, 94, 0.9))' }}
    />
  );
};

const ConfidenceGauge = ({ score }) => {
  const radius = 80;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="relative flex items-center justify-center">
      <svg className="w-48 h-48 transform -rotate-90">
        <circle cx="96" cy="96" r={radius} stroke="currentColor" strokeWidth="12" fill="transparent" className="text-cyber-accent/5" />
        <circle
          cx="96" cy="96" r={radius} stroke="currentColor" strokeWidth="12" fill="transparent"
          strokeDasharray={circumference} strokeDashoffset={offset}
          className={`transition-all duration-1000 ease-out ${score > 70 ? 'text-cyber-danger' : score > 40 ? 'text-cyber-warning' : 'text-cyber-accent'}`}
        />
      </svg>
      <div className="absolute text-center">
        <span className="text-5xl font-black text-white">{score}%</span>
        <p className="text-[10px] text-cyber-muted uppercase tracking-[0.2em] mt-1">Forensic Certainty</p>
      </div>
    </div>
  );
};

const TimelineItem = ({ step, active, completed, label }) => (
  <div className={`flex items-center gap-4 transition-all duration-500 ${active ? 'scale-105' : 'opacity-50'}`}>
    <div className={`w-3 h-3 rounded-full ${completed ? 'bg-cyber-accent shadow-[0_0_10px_#64ffda]' : active ? 'bg-white animate-pulse' : 'bg-cyber-muted/30'}`} />
    <div className="flex flex-col">
      <span className={`text-[10px] uppercase tracking-widest font-bold ${active ? 'text-cyber-accent' : 'text-cyber-muted'}`}>{label}</span>
      {active && <span className="text-[8px] text-cyber-accent animate-pulse">RUNNING INFERENCE...</span>}
    </div>
  </div>
);

const AxiomEyeDashboard = () => {
  const [activeView, setActiveView] = useState('single');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [benchmarkResults, setBenchmarkResults] = useState(null);
  const [error, setError] = useState(null);
  const [inferenceStep, setInferenceStep] = useState(0);
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [kaggleSlug, setKaggleSlug] = useState('');
  const [benchmarkProgress, setBenchmarkProgress] = useState(0);

  const steps = [
    "Initializing Multi-Model Engine",
    "Running ELA structural Analysis",
    "Extracting CNN Deepfake Features",
    "Analyzing GAN Fingerprints",
    "Consulting TRAE Reasoning Agent"
  ];

  const onDrop = useCallback((acceptedFiles) => {
    const selectedFile = acceptedFiles[0];
    setFile(selectedFile);
    setPreview(URL.createObjectURL(selectedFile));
    setResults(null);
    setError(null);
    handleUpload(selectedFile);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { 'image/*': [] }, multiple: false
  });

  const handleUpload = async (fileToUpload) => {
    setLoading(true);
    setInferenceStep(0);
    
    const interval = setInterval(() => {
      setInferenceStep(prev => (prev < 4 ? prev + 1 : prev));
    }, 1500);

    const formData = new FormData();
    formData.append('file', fileToUpload);

    try {
      const response = await axios.post('http://127.0.0.1:8000/api/v1/analyze', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setResults(response.data);
    } catch (err) {
      setError(`CONNECTION ERROR: ${err.response?.data?.detail || err.message}`);
    } finally {
      clearInterval(interval);
      setLoading(false);
    }
  };

  const handleBenchmarkRun = async () => {
    if (!kaggleSlug) return setError('Please enter a Kaggle dataset slug');
    setLoading(true);
    setError(null);
    setBenchmarkResults(null);
    setBenchmarkProgress(0);

    const interval = setInterval(() => {
      setBenchmarkProgress(prev => (prev >= 95 ? 95 : prev + 5));
    }, 200);

    try {
      const response = await axios.post('http://127.0.0.1:8000/api/v1/benchmark', { dataset_url: kaggleSlug });
      setBenchmarkProgress(100);
      setBenchmarkResults(response.data);
    } catch (err) {
      setError(`BENCHMARK ERROR: ${err.response?.data?.detail || err.message}`);
    } finally {
      clearInterval(interval);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050b15] text-[#ccd6f6] font-mono p-8 selection:bg-cyber-accent selection:text-cyber-bg">
      {/* Top Navigation */}
      <header className="mb-12 flex justify-between items-end border-b border-cyber-accent/10 pb-6">
        <div>
          <h1 className="text-5xl font-black text-cyber-accent tracking-tighter italic glitch-text">
            AXIOM<span className="text-white">EYE</span>
          </h1>
          <p className="text-cyber-muted text-[10px] uppercase tracking-[0.5em] mt-2 flicker">
            Forensic Intelligence & Neural Integrity Platform
          </p>
        </div>
        <div className="flex items-center gap-8">
          <div className="flex flex-col items-end">
            <span className="text-[10px] text-cyber-muted uppercase tracking-widest">Network Status</span>
            <span className="text-cyber-accent text-xs font-bold animate-pulse">● ENCRYPTED UPLINK ACTIVE</span>
          </div>
          <div className="bg-cyber-panel/50 border border-cyber-accent/20 p-1 rounded-lg flex gap-1">
            <button onClick={() => setActiveView('single')} className={`px-4 py-1.5 rounded text-[10px] font-bold transition-all ${activeView === 'single' ? 'bg-cyber-accent text-cyber-bg' : 'text-cyber-muted hover:text-cyber-accent'}`}>SCANNER</button>
            <button onClick={() => setActiveView('benchmark')} className={`px-4 py-1.5 rounded text-[10px] font-bold transition-all ${activeView === 'benchmark' ? 'bg-cyber-accent text-cyber-bg' : 'text-cyber-muted hover:text-cyber-accent'}`}>BENCHMARK</button>
          </div>
        </div>
      </header>

      <main className="max-w-[1600px] mx-auto">
        {activeView === 'single' ? (
          <div className="grid grid-cols-12 gap-8">
            {/* Left Column: Upload & Preview */}
            <div className="col-span-12 lg:col-span-8 space-y-8">
              {!results && !loading ? (
                <div {...getRootProps()} className={`h-[600px] cyber-panel flex flex-col items-center justify-center cursor-pointer transition-all border-dashed border-2 ${isDragActive ? 'border-cyber-accent bg-cyber-accent/5' : 'border-cyber-muted/30 hover:border-cyber-accent/50'}`}>
                  <input {...getInputProps()} />
                  <div className="w-24 h-24 bg-cyber-accent/10 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                    <svg className="w-10 h-10 text-cyber-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
                  </div>
                  <h3 className="text-2xl font-bold mb-2">INITIALIZE SCAN</h3>
                  <p className="text-cyber-muted text-sm tracking-widest uppercase">Drop evidence to begin neural audit</p>
                </div>
              ) : loading ? (
                <div className="h-[600px] cyber-panel flex flex-col items-center justify-center">
                  <div className="relative w-32 h-32 mb-12">
                    <div className="absolute inset-0 border-2 border-cyber-accent/10 rounded-full"></div>
                    <div className="absolute inset-0 border-t-2 border-cyber-accent rounded-full animate-spin"></div>
                    <div className="absolute inset-4 border-2 border-cyber-danger/20 rounded-full animate-reverse-spin"></div>
                  </div>
                  <div className="space-y-4 w-64">
                    {steps.map((s, i) => (
                      <TimelineItem key={i} label={s} active={inferenceStep === i} completed={inferenceStep > i} />
                    ))}
                  </div>
                </div>
              ) : (
                <div className="cyber-panel overflow-hidden animate-fadeIn">
                  <div className="px-6 py-3 bg-cyber-accent/5 border-b border-cyber-accent/10 flex justify-between items-center">
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 bg-cyber-accent rounded-full animate-pulse"></div>
                      <span className="text-[10px] font-black uppercase tracking-[0.3em]">Neural Heatmap Analysis</span>
                    </div>
                    <button onMouseEnter={() => setShowHeatmap(true)} onMouseLeave={() => setShowHeatmap(false)} className="cyber-button text-[9px]">SUSPICIOUS REGIONS</button>
                  </div>
                  <div className="p-6 bg-black/40 relative min-h-[500px] flex justify-center items-center">
                    <div className="scan-line" style={{ display: showHeatmap ? 'block' : 'none' }}></div>
                    <img src={preview} alt="Evidence" className="max-h-[600px] object-contain shadow-2xl" />
                    <HeatmapOverlay elaMap={results.ela_map} shape={results.ela_map_shape} isVisible={showHeatmap} />
                  </div>
                </div>
              )}

              {results && (
                <div className="grid grid-cols-3 gap-6 animate-fadeInDelay">
                  {Object.entries(results.engines).map(([name, score]) => (
                    <div key={name} className="cyber-panel p-6 group hover:border-cyber-accent/50 transition-colors">
                      <p className="text-[10px] text-cyber-muted uppercase tracking-widest mb-2">{name} AUDIT SCORE</p>
                      <div className="flex items-end gap-2">
                        <span className="text-4xl font-black text-cyber-accent">{score}%</span>
                        <div className="flex-grow h-1 bg-cyber-muted/10 rounded mb-2 overflow-hidden">
                          <div className="h-full bg-cyber-accent transition-all duration-1000" style={{ width: `${score}%` }}></div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right Column: AI Insights & Metadata */}
            <div className="col-span-12 lg:col-span-4 space-y-8">
              {results ? (
                <>
                  <div className="cyber-panel p-8 animate-fadeIn">
                    <ConfidenceGauge score={results.verdict.final_confidence_score} />
                    <div className={`mt-8 p-4 rounded border-2 text-center transition-all ${results.verdict.verdict_classification === 'Authentic' ? 'bg-cyber-accent/5 border-cyber-accent/30 text-cyber-accent' : results.verdict.verdict_classification === 'Suspicious' ? 'bg-cyber-warning/5 border-cyber-warning/30 text-cyber-warning' : 'bg-cyber-danger/5 border-cyber-danger/30 text-cyber-danger'}`}>
                      <p className="text-[10px] uppercase tracking-[0.4em] opacity-60 mb-1">Audit Verdict</p>
                      <p className="text-3xl font-black uppercase tracking-widest italic">{results.verdict.verdict_classification}</p>
                    </div>
                  </div>

                  <div className="cyber-panel p-6 animate-fadeInDelay">
                    <h3 className="text-xs font-black text-cyber-accent mb-4 uppercase tracking-[0.2em] border-b border-cyber-accent/10 pb-2">Forensic Narrative</h3>
                    <p className="text-sm leading-relaxed text-cyber-text/80 italic font-serif">"{results.verdict.natural_language_explanation}"</p>
                  </div>

                  <div className="cyber-panel p-6 animate-fadeInDelay">
                    <h3 className="text-xs font-black text-cyber-accent mb-4 uppercase tracking-[0.2em] border-b border-cyber-accent/10 pb-2">EXIF Metadata</h3>
                    <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                      {Object.entries(results.metadata).map(([k, v]) => (
                        k !== 'exif' && (
                          <div key={k} className="flex justify-between text-[10px] border-b border-cyber-muted/5 py-1">
                            <span className="text-cyber-muted uppercase">{k}</span>
                            <span className="text-white font-bold">{String(v)}</span>
                          </div>
                        )
                      ))}
                      {results.metadata.exif && Object.entries(results.metadata.exif).map(([k, v]) => (
                        <div key={k} className="flex justify-between text-[10px] border-b border-cyber-muted/5 py-1">
                          <span className="text-cyber-muted uppercase">{k}</span>
                          <span className="text-white font-bold truncate ml-4 max-w-[200px]">{String(v)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <button onClick={() => {setResults(null); setFile(null);}} className="w-full cyber-button py-4 text-sm">RE-INITIALIZE SCANNER</button>
                </>
              ) : (
                <div className="cyber-panel p-8 h-full flex flex-col items-center justify-center text-center opacity-30 grayscale">
                  <svg className="w-24 h-24 mb-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                  <p className="text-sm uppercase tracking-widest">Awaiting Evidence Input</p>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Benchmark View (Remains similar but with polished UI) */
          <div className="space-y-8 animate-fadeIn">
            <div className="cyber-panel p-10">
              <h2 className="text-2xl font-black text-cyber-accent mb-8 uppercase tracking-[0.3em] flex items-center gap-4">
                <div className="w-8 h-8 bg-cyber-accent/20 rounded flex items-center justify-center">
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14.5v-9l6 4.5-6 4.5z"/></svg>
                </div>
                Kaggle Dataset Audit
              </h2>
              <div className="flex gap-6">
                <div className="relative flex-grow">
                  <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none">
                    <span className="text-cyber-muted text-xs font-bold tracking-widest uppercase">kaggle://</span>
                  </div>
                  <input type="text" value={kaggleSlug} onChange={(e) => setKaggleSlug(e.target.value)} placeholder="splcher/faceforensics-crop" className="w-full bg-[#050b15] border border-cyber-accent/30 rounded py-4 pl-28 pr-6 text-sm focus:outline-none focus:border-cyber-accent transition-all" />
                </div>
                <button onClick={handleBenchmarkRun} disabled={loading} className="cyber-button px-12 h-[54px]">{loading ? 'AUDITING...' : 'EXECUTE BATCH'}</button>
              </div>
              {loading && (
                <div className="mt-10 space-y-3">
                  <div className="flex justify-between text-[10px] text-cyber-accent uppercase font-black tracking-widest">
                    <span>Processing Neural Batch</span>
                    <span>{benchmarkProgress}%</span>
                  </div>
                  <div className="h-1 bg-cyber-accent/10 rounded-full overflow-hidden">
                    <div className="h-full bg-cyber-accent shadow-[0_0_10px_#64ffda] transition-all duration-300" style={{ width: `${benchmarkProgress}%` }}></div>
                  </div>
                </div>
              )}
            </div>

            {benchmarkResults && (
              <div className="space-y-8 animate-fadeIn">
                <div className="grid grid-cols-4 gap-6">
                  {[
                    { label: 'Total Samples', value: benchmarkResults.total_images_evaluated, color: 'text-white' },
                    { label: 'Correct Recognitions', value: benchmarkResults.correct_recognitions, color: 'text-cyber-accent' },
                    { label: 'Failed Neural Audits', value: benchmarkResults.failed_recognitions, color: 'text-cyber-danger' },
                    { label: 'Benchmark Accuracy', value: `${benchmarkResults.accuracy_rate}%`, color: 'text-cyber-warning' }
                  ].map((stat, i) => (
                    <div key={i} className="cyber-panel p-8 text-center">
                      <p className="text-[10px] text-cyber-muted uppercase tracking-widest mb-3">{stat.label}</p>
                      <p className={`text-4xl font-black ${stat.color}`}>{stat.value}</p>
                    </div>
                  ))}
                </div>

                <div className="cyber-panel p-8">
                  <h3 className="text-xs font-black text-cyber-accent mb-6 uppercase tracking-[0.2em] border-b border-cyber-accent/10 pb-4">Executive Analysis Narrative</h3>
                  <p className="text-sm leading-relaxed text-cyber-text/80 italic font-serif">"{benchmarkResults.executive_summary}"</p>
                </div>

                <div className="cyber-panel overflow-hidden">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-cyber-accent/5 text-cyber-muted uppercase tracking-widest border-b border-cyber-accent/10">
                      <tr><th className="px-8 py-5">Audit ID</th><th className="px-8 py-5">Ground Truth</th><th className="px-8 py-5">Model Prediction</th><th className="px-8 py-5">Audit Status</th></tr>
                    </thead>
                    <tbody className="divide-y divide-cyber-muted/5 font-bold">
                      {benchmarkResults.sample_logs.map((log, i) => (
                        <tr key={i} className="hover:bg-cyber-accent/5 transition-colors">
                          <td className="px-8 py-4 text-cyber-accent">{log.image_id}</td>
                          <td className="px-8 py-4">{log.ground_truth}</td>
                          <td className="px-8 py-4">{log.predicted}</td>
                          <td className="px-8 py-4"><span className={`px-3 py-1 rounded text-[9px] ${log.status === 'Correct' ? 'bg-cyber-accent/10 text-cyber-accent' : 'bg-cyber-danger/10 text-cyber-danger'}`}>{log.status.toUpperCase()}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="mt-12 p-6 bg-cyber-danger/10 border border-cyber-danger/30 rounded-lg text-cyber-danger text-center animate-bounce">
            <span className="font-black uppercase tracking-widest">CRITICAL SYSTEM ERROR:</span> {error}
          </div>
        )}
      </main>

      <style>{`
        .animate-fadeIn { animation: fadeIn 0.8s ease-out forwards; }
        .animate-fadeInDelay { animation: fadeIn 0.8s ease-out 0.4s forwards; opacity: 0; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes reverse-spin { from { transform: rotate(360deg); } to { transform: rotate(0deg); } }
        .animate-reverse-spin { animation: reverse-spin 3s linear infinite; }
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: rgba(100, 255, 218, 0.05); }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(100, 255, 218, 0.2); border-radius: 2px; }
      `}</style>
    </div>
  );
};

export default AxiomEyeDashboard;
