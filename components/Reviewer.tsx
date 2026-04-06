
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { analyzePedimento } from '../services/geminiService';
import { PedimentoError, RevisionReport, User, FileContent, AppNotification, ThemeConfig } from '../types';
import Logo from './Logo';

interface ReviewerProps {
  user: User;
  onSaveReport: (report: RevisionReport) => void;
  onAuditChange?: (result: any) => void;
  notifications?: AppNotification[];
  themeConfig: ThemeConfig;
}

const Reviewer: React.FC<ReviewerProps> = ({ user, onSaveReport, onAuditChange, notifications = [], themeConfig }) => {
  const [includeCertInAudit, setIncludeCertInAudit] = useState(false);
  const [showIndependentCertModule, setShowIndependentCertModule] = useState(false);
  const [clientOverride, setClientOverride] = useState(false);

  const [pedimentoFiles, setPedimentoFiles] = useState<FileContent[]>([]);
  const [invoiceFiles, setInvoiceFiles] = useState<FileContent[]>([]);
  const [certInAuditFiles, setCertInAuditFiles] = useState<FileContent[]>([]);
  const [coveFiles, setCoveFiles] = useState<FileContent[]>([]);
  const [soloCertFiles, setSoloCertFiles] = useState<FileContent[]>([]);

  const [analyzing, setAnalyzing] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isDownloadingWord, setIsDownloadingWord] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeSupport = useMemo(() => 
    notifications.find(n => n.userEmail === user.email && n.status === 'in_progress' && n.auditData),
    [notifications, user.email]
  );

  const lastSentAuditRef = useRef<string>('');

  useEffect(() => {
    if (activeSupport && activeSupport.auditData) {
      if (JSON.stringify(result) !== JSON.stringify(activeSupport.auditData)) {
        setResult(activeSupport.auditData);
        setClientOverride(activeSupport.auditData.clientOverride || false);
      }
    }
  }, [activeSupport, result]);

  useEffect(() => {
    if (onAuditChange && result) {
      const currentAuditStr = JSON.stringify({ ...result, clientOverride });
      if (lastSentAuditRef.current !== currentAuditStr) {
        onAuditChange({ ...result, clientOverride });
        lastSentAuditRef.current = currentAuditStr;
      }
    }
  }, [result, clientOverride, onAuditChange]);

  const isActuallyConforme = clientOverride || (result && result.validations && result.validations.length > 0
    ? result.validations.every((v: any) => v.status === 'correct')
    : result ? true : false);

  const processFiles = (files: FileList | null, type: 'pedimento' | 'invoice' | 'cert-audit' | 'cert-solo' | 'cove') => {
    if (!files || files.length === 0) return;
    setErrorMsg(null);
    
    const currentCount = type === 'pedimento' ? pedimentoFiles.length :
                        type === 'invoice' ? invoiceFiles.length :
                        type === 'cert-audit' ? certInAuditFiles.length :
                        type === 'cert-solo' ? soloCertFiles.length : coveFiles.length;

    if (currentCount + files.length > 80) {
      setErrorMsg(`Límite excedido: Solo se permiten hasta 80 archivos por categoría.`);
      return;
    }
    
    Array.from(files).forEach((file: File) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const resultString = e.target?.result as string;
        if (!resultString) return;
        
        const b64 = resultString.split(',')[1];
        // Normalización de MimeType para archivos sin extensión detectada por el navegador (común en XML de aduanas)
        let mimeType = file.type;
        if (!mimeType) {
          if (file.name.toLowerCase().endsWith('.xml')) mimeType = 'application/xml';
          else if (file.name.toLowerCase().endsWith('.txt')) mimeType = 'text/plain';
          else mimeType = 'application/octet-stream';
        }

        const newFile = { data: b64, mimeType };

        if (type === 'pedimento') setPedimentoFiles(prev => [...prev, newFile]);
        else if (type === 'cert-audit') setCertInAuditFiles(prev => [...prev, newFile]);
        else if (type === 'cert-solo') setSoloCertFiles(prev => [...prev, newFile]);
        else if (type === 'cove') setCoveFiles(prev => [...prev, newFile]);
        else if (type === 'invoice') setInvoiceFiles(prev => [...prev, newFile]);
      };
      reader.onerror = () => {
        console.error("Error leyendo archivo:", file.name);
        setErrorMsg(`No se pudo leer el archivo: ${file.name}`);
      };
      reader.readAsDataURL(file);
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'pedimento' | 'invoice' | 'cert-audit' | 'cert-solo' | 'cove') => {
    processFiles(e.target.files, type);
    e.target.value = ''; // Resetear para permitir cargar el mismo archivo
  };

  const clearFiles = (type: string) => {
    if (type === 'pedimento') setPedimentoFiles([]);
    else if (type === 'invoice') setInvoiceFiles([]);
    else if (type === 'cove') setCoveFiles([]);
    else if (type === 'cert-audit') setCertInAuditFiles([]);
    else if (type === 'cert-solo') setSoloCertFiles([]);
  };

  const executeAnalysis = async (mode: 'audit' | 'independent-cert') => {
    if (mode === 'audit' && pedimentoFiles.length === 0) { 
      setErrorMsg("Se requiere al menos un archivo de Pedimento para iniciar la auditoría."); 
      return; 
    }
    if (mode === 'independent-cert' && soloCertFiles.length === 0) { 
      setErrorMsg("Por favor, carga el certificado de origen para validar."); 
      return; 
    }

    setAnalyzing(true);
    setResult(null);
    setErrorMsg(null);
    setClientOverride(false);

    try {
      const analysis = await analyzePedimento(
        mode === 'audit' ? pedimentoFiles : [],
        mode === 'audit' ? invoiceFiles : [],
        mode === 'audit' ? (includeCertInAudit ? certInAuditFiles : []) : soloCertFiles,
        mode === 'audit' ? coveFiles : []
      );
      if (analysis) {
        setResult(analysis);
        const report: RevisionReport = {
          id: Math.random().toString(36).substr(2, 9),
          pedimentoNumber: analysis.pedimentoNumber || 'AUDITORIA_EXTERNAL',
          userName: user.name,
          date: new Date().toISOString(),
          errors: analysis.validations || [],
          isConforme: analysis.isConforme,
          recommendations: analysis.recommendations,
          totalSavings: analysis.totalSavings,
          totalRisk: analysis.totalRisk
        };
        onSaveReport(report);
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Error al procesar la auditoría. Intente con menos archivos o formatos PDF.");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDownloadPDF = () => {
    const element = document.getElementById('printable-report');
    if (!element) return;
    setIsDownloading(true);
    const opt = {
      margin: [5, 5, 5, 5],
      filename: `DICTAMEN_SPACE_${result.pedimentoNumber || 'AUDITORIA'}.pdf`,
      image: { type: 'jpeg', quality: 1.0 },
      html2canvas: { scale: 2, useCORS: true, letterRendering: true, backgroundColor: '#ffffff', windowWidth: 1200 },
      jsPDF: { unit: 'mm', format: 'letter', orientation: 'portrait' }
    };
    // @ts-ignore
    window.html2pdf().set(opt).from(element).save().then(() => setIsDownloading(false)).catch(() => setIsDownloading(false));
  };

  const handleDownloadWord = () => {
    const element = document.getElementById('printable-report');
    if (!element) return;
    setIsDownloadingWord(true);
    try {
      const header = "<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'><style>body { font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; padding: 20px; } table { border-collapse: collapse; width: 100%; margin-bottom: 25px; border: 1px solid #000; } th { background-color: #f1f5f9; border: 1px solid #000; padding: 10px; font-weight: bold; text-transform: uppercase; font-size: 8pt; } td { border: 1px solid #000; padding: 10px; font-size: 8pt; vertical-align: middle; } .stamp { border: 4px solid; padding: 10px 15px; font-weight: 900; display: inline-block; text-transform: uppercase; } .bg-red { background-color: #fef2f2; } .text-red { color: #dc2626; font-weight: bold; } .text-green { color: #16a34a; font-weight: bold; } .bg-dark { background-color: #0f172a; color: #ffffff; padding: 20px; }</style></head><body>";
      const footer = "</body></html>";
      const contentClone = element.cloneNode(true) as HTMLElement;
      contentClone.querySelectorAll('.no-print, [data-html2canvas-ignore]').forEach(el => el.remove());
      const stamps = contentClone.querySelectorAll('.stamp');
      stamps.forEach(s => {
          const isConf = s.textContent?.includes('CONFORME') && !s.textContent?.includes('NO');
          (s as HTMLElement).style.border = '4px solid ' + (isConf ? '#16a34a' : '#dc2626');
          (s as HTMLElement).style.color = isConf ? '#16a34a' : '#dc2626';
          (s as HTMLElement).style.padding = '10px';
          (s as HTMLElement).style.fontWeight = '900';
          (s as HTMLElement).style.display = 'inline-block';
          (s as HTMLElement).style.transform = 'rotate(-10deg)';
      });
      const sourceHTML = header + contentClone.innerHTML + footer;
      const blob = new Blob(['\ufeff', sourceHTML], { type: 'application/msword' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `DICTAMEN_SPACE_${result.pedimentoNumber || 'AUDITORIA'}.doc`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (e) { console.error(e); } finally { setIsDownloadingWord(false); }
  };

  const Switch = ({ enabled, setEnabled, label }: { enabled: boolean, setEnabled: (v: boolean) => void, label: string }) => (
    <div className="flex flex-col items-center space-y-2">
      <span className="text-[10px] font-black text-slate-400 uppercase tracking-tighter text-center h-8 flex items-center">{label}</span>
      <button 
        type="button" 
        onClick={() => setEnabled(!enabled)} 
        className={`relative inline-flex h-8 w-16 items-center rounded-full transition-colors focus:outline-none ${enabled ? 'shadow-[0_0_15px_rgba(37,99,235,0.4)]' : 'bg-slate-300'}`}
        style={enabled ? { backgroundColor: themeConfig.primaryColor } : {}}
      >
        <span className={`absolute left-1.5 text-[8px] font-black text-white ${enabled ? 'opacity-100' : 'opacity-0'} transition-opacity`}>ON</span>
        <span className={`absolute right-1.5 text-[8px] font-black text-slate-500 ${!enabled ? 'opacity-100' : 'opacity-0'} transition-opacity`}>OFF</span>
        <span className={`${enabled ? 'translate-x-9' : 'translate-x-1'} inline-block h-6 w-6 transform rounded-full bg-white transition-transform shadow-md`} />
      </button>
    </div>
  );

  const FileCard = ({ label, count, onUpload, onClear, type, color = 'slate' }: { label: string, count: number, onUpload: (e: any) => void, onClear: () => void, type: 'pedimento' | 'invoice' | 'cert-audit' | 'cert-solo' | 'cove', color?: 'slate' | 'blue' }) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isDragging, setIsDragging] = useState(false);

    const handleDrag = (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.type === 'dragenter' || e.type === 'dragover') setIsDragging(true);
      else if (e.type === 'dragleave') setIsDragging(false);
    };

    const handleDrop = (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        processFiles(e.dataTransfer.files, type);
      }
    };

    const handleClick = () => {
      fileInputRef.current?.click();
    };

    return (
      <div 
        onDragEnter={handleDrag} 
        onDragOver={handleDrag} 
        onDragLeave={handleDrag} 
        onDrop={handleDrop}
        onClick={handleClick}
        className={`p-4 border-2 transition-all ${themeConfig.buttonRadius} relative cursor-pointer group ${
          isDragging ? 'bg-blue-50 scale-[1.02]' : 
          count > 0 ? 'bg-blue-50/20' : 
          color === 'blue' ? 'bg-blue-50/10' : 'bg-slate-50/50 hover:border-slate-300'
        }`}
        style={{
          borderColor: isDragging ? themeConfig.primaryColor : (count > 0 ? themeConfig.primaryColor : (color === 'blue' ? `${themeConfig.primaryColor}30` : '#e2e8f0'))
        }}
      >
        <div className="flex justify-between items-center mb-2">
          <label className={`block text-[10px] font-black uppercase pointer-events-none`} style={{ color: color === 'blue' ? themeConfig.primaryColor : '#94a3b8' }}>{label}</label>
          {count > 0 && (
            <button 
              onClick={(e) => { 
                e.stopPropagation(); 
                onClear(); 
              }} 
              className="text-[8px] font-bold text-red-500 hover:text-red-700 hover:underline z-20 relative px-2 py-1 bg-red-50 rounded"
            >
              LIMPIAR
            </button>
          )}
        </div>
        
        <div className="relative pointer-events-none">
          <input 
            ref={fileInputRef}
            type="file" 
            multiple 
            accept=".pdf,.xml,.txt,.jpg,.jpeg,.png" 
            onChange={onUpload} 
            className="hidden" 
          />
          <div className={`w-full py-4 px-3 border-2 border-dashed ${themeConfig.buttonRadius} flex flex-col items-center justify-center transition-all text-center ${
            count > 0 ? 'bg-white shadow-sm' : 'border-slate-200 group-hover:border-slate-300'
          }`}
          style={{ borderColor: count > 0 ? `${themeConfig.primaryColor}50` : '#e2e8f0' }}
          >
             <svg xmlns="http://www.w3.org/2000/svg" className={`h-8 w-8 mb-2`} style={{ color: count > 0 ? themeConfig.primaryColor : '#94a3b8' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
             </svg>
             <span className="text-[11px] font-bold text-slate-600 leading-tight">
               {count > 0 ? `${count} archivos listos` : 'Elegir o soltar archivos'}
             </span>
             <p className="text-[9px] text-slate-400 mt-1 uppercase font-black tracking-tighter opacity-70">PDF, XML, IMAGEN</p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-10 animate-fadeIn pb-20">
      {activeSupport && (
        <div className="max-w-4xl mx-auto text-white p-3 rounded-2xl shadow-xl flex items-center justify-between no-print" style={{ backgroundColor: themeConfig.primaryColor }}>
          <div className="flex items-center space-x-3 px-4">
             <span className="animate-pulse w-2 h-2 bg-white rounded-full"></span>
             <p className="text-[11px] font-black uppercase tracking-widest italic">Sesión de Soporte en Vivo • Admin Ajustando Reporte</p>
          </div>
        </div>
      )}

      <div className="max-w-4xl mx-auto bg-white p-6 rounded-3xl shadow-sm border border-slate-200 flex items-center justify-between no-print">
        <div className="flex items-center space-x-4">
          <Logo size="sm" variant="icon" color={themeConfig.primaryColor} src={themeConfig.appLogo} />
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em]" style={{ color: themeConfig.primaryColor }}>Motor Space-Flash v3.5</p>
            <p className="text-sm font-bold text-slate-800 italic">Validación Multi-Formato Activa</p>
          </div>
        </div>
        <div className="flex items-center space-x-6">
           <Switch enabled={includeCertInAudit} setEnabled={setIncludeCertInAudit} label="Auditoría Integral" />
           <div className="w-[1px] h-12 bg-slate-100"></div>
           <Switch enabled={showIndependentCertModule} setEnabled={setShowIndependentCertModule} label="Módulo Externo" />
        </div>
      </div>

      {!showIndependentCertModule && (
        <div className="max-w-7xl mx-auto no-print">
          <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200">
            <h2 className="text-lg font-bold mb-6 text-slate-800 uppercase tracking-tight">Carga Multidocumental (Máx. 80 archivos por tipo)</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <FileCard label="Pedimentos" count={pedimentoFiles.length} onUpload={(e) => handleFileUpload(e, 'pedimento')} onClear={() => clearFiles('pedimento')} type="pedimento" />
              <FileCard label="Facturas" count={invoiceFiles.length} onUpload={(e) => handleFileUpload(e, 'invoice')} onClear={() => clearFiles('invoice')} type="invoice" />
              <FileCard label="COVE" count={coveFiles.length} onUpload={(e) => handleFileUpload(e, 'cove')} onClear={() => clearFiles('cove')} type="cove" />
              {includeCertInAudit && (
                <FileCard label="Certificado" count={certInAuditFiles.length} onUpload={(e) => handleFileUpload(e, 'cert-audit')} onClear={() => clearFiles('cert-audit')} type="cert-audit" color="blue" />
              )}
            </div>
            {errorMsg && (
              <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-xl flex items-center space-x-2 animate-shake">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-red-600" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                <p className="text-xs font-bold text-red-600">{errorMsg}</p>
              </div>
            )}
            <button 
              onClick={() => executeAnalysis('audit')} 
              disabled={analyzing} 
              className={`w-full mt-6 py-5 text-white font-black text-[12px] tracking-[0.2em] ${themeConfig.buttonRadius} shadow-lg transition-all ${analyzing ? 'opacity-70 cursor-not-allowed' : 'hover:shadow-2xl'}`}
              style={{ backgroundColor: analyzing ? `${themeConfig.primaryColor}90` : themeConfig.primaryColor }}
            >
              {analyzing ? 'PROCESANDO TRIANGULACIÓN...' : 'INICIAR AUDITORÍA'}
            </button>
          </div>
        </div>
      )}

      {showIndependentCertModule && (
        <div className="max-w-4xl mx-auto no-print">
           <div className="bg-white p-8 rounded-3xl shadow-sm border-2 border-dashed border-blue-200 text-center">
              <h2 className="text-xl font-bold text-slate-800 mb-2 uppercase tracking-tighter">Módulo Externo de Certificados</h2>
              <p className="text-xs text-slate-500 mb-6 font-medium italic">Validación específica de Reglas de Origen y Formatos Oficiales.</p>
              <div className="max-w-md mx-auto mb-6">
                <FileCard label="Certificados de Origen" count={soloCertFiles.length} onUpload={(e) => handleFileUpload(e, 'cert-solo')} onClear={() => clearFiles('cert-solo')} type="cert-solo" color="blue" />
              </div>
              <button 
                onClick={() => executeAnalysis('independent-cert')} 
                disabled={analyzing} 
                className={`px-12 py-4 text-white font-black text-[12px] tracking-[0.2em] rounded-2xl shadow-xl transition-all ${analyzing ? 'opacity-70' : 'hover:opacity-90 active:scale-95'}`}
                style={{ backgroundColor: analyzing ? `${themeConfig.primaryColor}90` : themeConfig.primaryColor }}
              >
                {analyzing ? 'AUDITANDO...' : 'AUDITAR CERTIFICADOS'}
              </button>
           </div>
        </div>
      )}

      {result && (
        <div className="space-y-6 animate-slideUp">
          <div data-html2canvas-ignore className="max-w-[1200px] mx-auto flex justify-end gap-3 no-print px-4">
            <button onClick={handleDownloadPDF} disabled={isDownloading} className="flex items-center space-x-3 px-8 py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-[0.1em] shadow-xl hover:bg-black transition-colors">
              <span>PDF</span>
            </button>
            <button onClick={handleDownloadWord} disabled={isDownloadingWord} className="flex items-center space-x-3 px-8 py-4 text-white rounded-2xl font-black text-xs uppercase tracking-[0.1em] shadow-xl hover:opacity-90 transition-colors" style={{ backgroundColor: themeConfig.primaryColor }}>
              <span>WORD</span>
            </button>
          </div>

          <div id="printable-report" className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-[1200px] mx-auto p-10 print:p-5">
            <div className="border-b-2 border-slate-900 pb-6 mb-6 flex items-start justify-between">
              <div>
                <h1 className="text-2xl font-black text-slate-900 tracking-tighter uppercase italic mb-1">REPORTE TÉCNICO DE AUDITORÍA SPACE-AI</h1>
                <div className="grid grid-cols-2 gap-x-8 gap-y-1 text-[11px] text-slate-600 font-bold uppercase">
                  <p>REFERENCIA: <span className="font-mono text-slate-900 font-bold">{result.pedimentoNumber || 'EXT-AUDIT'}</span></p>
                  <p>FECHA: <span>{new Date().toLocaleString()}</span></p>
                  <p>AUDITOR: <span className="text-slate-900">{user.name}</span></p>
                  <p>ESTATUS: <span className={isActuallyConforme ? 'text-green-600' : 'text-red-600'}>{isActuallyConforme ? 'CONFORME' : 'NO CONFORME'}</span></p>
                </div>
              </div>
              <div className="text-right">
                <div className={`stamp text-[12px] px-6 py-2 ${isActuallyConforme ? 'border-green-600 text-green-600' : 'border-red-600 text-red-600'}`}>
                  {isActuallyConforme ? 'CONFORME' : 'NO CONFORME'}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse table-fixed">
                <thead>
                  <tr className="text-slate-900 text-[9px] uppercase font-black tracking-widest border-b border-slate-900 bg-slate-50">
                    <th className="px-4 py-2 w-[22%]">CAMPO / PARTIDA</th>
                    <th className="px-4 py-2 text-center w-[12%]">ESTATUS</th>
                    <th className="px-4 py-2 w-[35%]">OBSERVACIÓN TÉCNICA</th>
                    <th className="px-4 py-2 text-center w-[20%]">VALOR CORRECTO</th>
                    <th className="px-4 py-2 text-right w-[10%]">RIESGO</th>
                    <th className="px-4 py-2 text-right text-green-700 w-[10%]">AHORRO</th>
                  </tr>
                </thead>
                <tbody className="text-[10px] divide-y divide-slate-100">
                  {result.validations?.map((v: PedimentoError, idx: number) => {
                    const isError = v.status === 'error';
                    return (
                      <tr key={idx} className={isError ? 'bg-red-50/30' : 'hover:bg-slate-50/50'}>
                        <td className="px-4 py-3 font-bold text-slate-900">
                          {v.partida && <span className="mr-1">[{v.partida}]</span>}
                          {v.field}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className={`font-black uppercase text-[8px] px-2 py-1 rounded border ${
                              v.status === 'correct' ? 'bg-green-100 text-green-700 border-green-200' : 'bg-red-600 text-white border-red-700 shadow-sm'
                            }`}>
                            {v.status === 'correct' ? 'CUMPLE' : 'ERROR'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-700 italic font-medium leading-tight">{v.error}</td>
                        <td className="px-4 py-3 text-center font-mono text-blue-800 font-bold">
                          <div className="bg-blue-50/50 p-1.5 rounded-lg border border-blue-100 italic text-[9px]">{v.correctValue || '-'}</div>
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-black text-red-600">{isError ? (v.potentialFine || '$0.00') : '$0.00'}</td>
                        <td className="px-4 py-3 text-right font-mono font-black text-green-600">{!isError ? (v.savings || '$0.00') : '$0.00'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-6 bg-slate-900 p-6 rounded-2xl text-white relative">
              <h3 className="text-[9px] font-black uppercase mb-2 text-blue-400 tracking-widest">Dictamen Final SpaceAduanas</h3>
              <p className="text-[10px] leading-snug italic border-l-2 border-blue-500 pl-4 opacity-90">{result.recommendations}</p>
            </div>
            
            <div className="mt-4 text-[7px] text-slate-400 text-center font-bold uppercase tracking-widest">
              Dictamen generado por Motor Space-Flash v3.5 • Software de Cumplimiento Normativo ©
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Reviewer;
