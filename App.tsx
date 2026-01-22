
import React, { useState, useCallback, useRef } from 'react';
import { UploadedImage, GenerationStatus } from './types';
import { mergeImages } from './services/geminiService';

const App: React.FC = () => {
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState<"1:1" | "16:9" | "9:16" | "4:3" | "3:4">("1:1");
  const [status, setStatus] = useState<GenerationStatus>(GenerationStatus.IDLE);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    // Fix: Explicitly type file as File to resolve 'unknown' type errors during compilation
    Array.from(files).forEach((file: File) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        setImages(prev => [
          ...prev,
          {
            id: Math.random().toString(36).substr(2, 9),
            dataUrl,
            file,
            name: file.name
          }
        ]);
      };
      // reader.readAsDataURL expects a Blob/File, which is now correctly typed
      reader.readAsDataURL(file);
    });
    
    // Reset input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeImage = (id: string) => {
    setImages(prev => prev.filter(img => img.id !== id));
  };

  const handleGenerate = async () => {
    if (images.length === 0) {
      setErrorMsg("Por favor, sube al menos una imagen.");
      return;
    }

    setStatus(GenerationStatus.PROCESSING);
    setErrorMsg(null);
    setResultImage(null);

    try {
      const imageUrls = images.map(img => img.dataUrl);
      const result = await mergeImages(imageUrls, prompt, aspectRatio);
      setResultImage(result);
      setStatus(GenerationStatus.SUCCESS);
    } catch (err: any) {
      setStatus(GenerationStatus.ERROR);
      setErrorMsg(err.message || "Ocurrió un error al procesar la imagen. Inténtalo de nuevo.");
    }
  };

  const downloadResult = () => {
    if (!resultImage) return;
    const link = document.createElement('a');
    link.href = resultImage;
    link.download = `studio-composite-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen flex flex-col items-center p-4 md:p-8">
      {/* Header */}
      <header className="w-full max-w-6xl flex flex-col md:flex-row justify-between items-center mb-10 gap-4">
        <div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-indigo-400 to-purple-500 bg-clip-text text-transparent">
            StudioAI
          </h1>
          <p className="text-slate-400 mt-1">Crea composiciones realistas de estudio con inteligencia artificial.</p>
        </div>
        <div className="flex gap-4">
           {images.length > 0 && (
             <button 
                onClick={() => setImages([])}
                className="text-sm text-slate-400 hover:text-white transition-colors"
             >
               Limpiar todo
             </button>
           )}
        </div>
      </header>

      <main className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Column: Upload & Controls */}
        <div className="space-y-6">
          <section className="bg-slate-800/50 border border-slate-700 rounded-2xl p-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <i className="fa-solid fa-cloud-arrow-up text-indigo-400"></i>
              1. Sube tus fotos
            </h2>
            <p className="text-sm text-slate-400 mb-6">
              Sube fotos de personas u objetos por separado. El AI las unirá en una sola escena.
            </p>
            
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {images.map((img) => (
                <div key={img.id} className="relative group aspect-square rounded-xl overflow-hidden border border-slate-700">
                  <img src={img.dataUrl} alt={img.name} className="w-full h-full object-cover" />
                  <button 
                    onClick={() => removeImage(img.id)}
                    className="absolute top-1 right-1 bg-red-500/80 hover:bg-red-600 p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <i className="fa-solid fa-xmark text-xs text-white"></i>
                  </button>
                </div>
              ))}
              
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="aspect-square flex flex-col items-center justify-center border-2 border-dashed border-slate-700 rounded-xl hover:border-indigo-500/50 hover:bg-indigo-500/5 transition-all group"
              >
                <i className="fa-solid fa-plus text-slate-500 group-hover:text-indigo-400 mb-2"></i>
                <span className="text-xs text-slate-500 group-hover:text-slate-300">Añadir foto</span>
              </button>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                className="hidden" 
                multiple 
                accept="image/*" 
              />
            </div>
          </section>

          <section className="bg-slate-800/50 border border-slate-700 rounded-2xl p-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <i className="fa-solid fa-wand-magic-sparkles text-indigo-400"></i>
              2. Configura la escena
            </h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Descripción (opcional)</label>
                <textarea 
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Ej: Tres personas posando felices en un estudio minimalista con luz suave lateral..."
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all h-24 resize-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Relación de aspecto</label>
                <div className="grid grid-cols-5 gap-2">
                  {(["1:1", "16:9", "9:16", "4:3", "3:4"] as const).map((ratio) => (
                    <button
                      key={ratio}
                      onClick={() => setAspectRatio(ratio)}
                      className={`py-2 text-xs rounded-lg border transition-all ${
                        aspectRatio === ratio 
                        ? 'bg-indigo-500 border-indigo-400 text-white font-bold' 
                        : 'bg-slate-900 border-slate-700 text-slate-400 hover:border-slate-500'
                      }`}
                    >
                      {ratio}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={handleGenerate}
                disabled={status === GenerationStatus.PROCESSING || images.length === 0}
                className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-4 rounded-xl shadow-lg shadow-indigo-500/20 transition-all flex items-center justify-center gap-2 mt-4"
              >
                {status === GenerationStatus.PROCESSING ? (
                  <>
                    <i className="fa-solid fa-spinner fa-spin"></i>
                    Procesando composición...
                  </>
                ) : (
                  <>
                    <i className="fa-solid fa-camera"></i>
                    Generar Foto de Estudio
                  </>
                )}
              </button>
              
              {errorMsg && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-3 rounded-lg text-sm flex items-center gap-2">
                  <i className="fa-solid fa-triangle-exclamation"></i>
                  {errorMsg}
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Right Column: Result */}
        <div className="flex flex-col h-full min-h-[500px]">
          <div className="bg-slate-800/30 border border-slate-700 rounded-3xl flex-1 relative overflow-hidden flex items-center justify-center">
            {status === GenerationStatus.IDLE && (
              <div className="text-center p-8">
                <div className="w-20 h-20 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-700">
                  <i className="fa-solid fa-image text-3xl text-slate-600"></i>
                </div>
                <h3 className="text-lg font-medium text-slate-400">Tu resultado aparecerá aquí</h3>
                <p className="text-sm text-slate-500 mt-2 max-w-xs mx-auto">
                  Sube tus fotos y configura la escena para ver la magia de la IA en acción.
                </p>
              </div>
            )}

            {status === GenerationStatus.PROCESSING && (
              <div className="text-center p-8 animate-pulse">
                <div className="w-16 h-16 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin mx-auto mb-6"></div>
                <h3 className="text-xl font-semibold text-indigo-400 mb-2">Componiendo Escena</h3>
                <p className="text-sm text-slate-400">Estamos igualando luces, sombras y profundidad para que parezca real.</p>
              </div>
            )}

            {status === GenerationStatus.SUCCESS && resultImage && (
              <div className="w-full h-full flex flex-col items-center justify-center p-4">
                <div className="relative group max-h-full max-w-full">
                  <img 
                    src={resultImage} 
                    alt="Resultado final" 
                    className="max-h-[70vh] rounded-2xl shadow-2xl shadow-black/50 border border-slate-600 object-contain"
                  />
                  <div className="absolute top-4 right-4 flex gap-2">
                    <button 
                      onClick={downloadResult}
                      className="bg-white/10 backdrop-blur-md hover:bg-white/20 text-white p-3 rounded-xl transition-all shadow-lg"
                      title="Descargar imagen"
                    >
                      <i className="fa-solid fa-download"></i>
                    </button>
                  </div>
                </div>
                <div className="mt-6 flex gap-4">
                   <button 
                    onClick={handleGenerate}
                    className="px-6 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded-lg text-sm transition-all"
                   >
                     Regenerar
                   </button>
                   <button 
                    onClick={downloadResult}
                    className="px-6 py-2 bg-indigo-500 hover:bg-indigo-600 rounded-lg text-sm font-semibold transition-all shadow-lg shadow-indigo-500/30"
                   >
                     Guardar Obra Maestra
                   </button>
                </div>
              </div>
            )}

            {status === GenerationStatus.ERROR && (
              <div className="text-center p-8">
                <i className="fa-solid fa-face-frown text-5xl text-red-500 mb-4"></i>
                <h3 className="text-lg font-medium text-red-400">No se pudo generar la imagen</h3>
                <p className="text-sm text-slate-400 mt-2 mb-6">Error: {errorMsg}</p>
                <button 
                  onClick={handleGenerate}
                  className="px-6 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded-lg text-sm transition-all"
                >
                  Intentar de nuevo
                </button>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer Info */}
      <footer className="w-full max-w-6xl mt-12 mb-8 text-center text-slate-500 text-sm">
        <p>© 2024 StudioAI • Potenciado por Gemini 2.5 Flash</p>
        <p className="mt-2 px-4 py-1 bg-slate-800/50 rounded-full inline-block border border-slate-700/50">
          Usa fotos con buena iluminación para mejores resultados.
        </p>
      </footer>
    </div>
  );
};

export default App;
