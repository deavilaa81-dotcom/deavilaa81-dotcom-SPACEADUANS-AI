
import React, { useState } from 'react';
import { RevisionReport, PedimentoError, User, AppNotification, ThemeConfig } from '../types';

interface GlobalHistoryProps {
  reports: RevisionReport[];
  users: User[];
  notifications: AppNotification[];
  themeConfig: ThemeConfig;
}

const GlobalHistory: React.FC<GlobalHistoryProps> = ({ reports, users, notifications, themeConfig }) => {
  const [filterMonth, setFilterMonth] = useState<string>(new Date().toISOString().substring(0, 7));
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Primero filtramos por mes y luego por el término de búsqueda (número de pedimento)
  const filteredReports = reports.filter(r => {
    const matchesMonth = r.date.startsWith(filterMonth);
    const matchesSearch = r.pedimentoNumber.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesMonth && matchesSearch;
  });

  const getErrorReportStats = (errors: PedimentoError[]) => {
    const errorList = errors.filter(e => e.status === 'error');
    if (errorList.length === 0) return { total: 0, topField: 'N/A', topError: 'N/A' };

    const fieldCounts: Record<string, number> = {};
    const errorCounts: Record<string, number> = {};

    errorList.forEach(e => {
      fieldCounts[e.field] = (fieldCounts[e.field] || 0) + 1;
      errorCounts[e.error] = (errorCounts[e.error] || 0) + 1;
    });

    const topField = Object.entries(fieldCounts).reduce((a, b) => a[1] > b[1] ? a : b)[0];
    const topError = Object.entries(errorCounts).reduce((a, b) => a[1] > b[1] ? a : b)[0];

    return { total: errorList.length, topField, topError };
  };

  const downloadCSV = () => {
    const headers = [
      "Numero de Pedimento",
      "Nombre del Elaborador",
      "Fecha",
      "Hora",
      "Total de Errores",
      "Campo con Mas Errores",
      "Error Mas Frecuente",
      "Estatus Final",
      "Mitigacion (IA)"
    ];

    const rows = filteredReports.map(r => {
      const stats = getErrorReportStats(r.errors);
      const dateObj = new Date(r.date);
      return [
        r.pedimentoNumber,
        r.userName,
        dateObj.toLocaleDateString(),
        dateObj.toLocaleTimeString(),
        stats.total,
        stats.topField,
        stats.topError,
        r.isConforme ? "CONFORME" : "NO CONFORME",
        r.recommendations || "N/A"
      ].map(field => `"${field.toString().replace(/"/g, '""')}"`).join(",");
    });

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Reporte_Mensual_SpaceAduanas_${filterMonth}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const attendedTicketsCount = notifications.filter(n => n.status === 'resolved').length;

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Audit Summary Cards */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h2 className="text-sm font-bold text-slate-800 mb-6 flex items-center">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" style={{ color: themeConfig.primaryColor }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
          </svg>
          Resumen de Auditoría
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 mb-4">
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-center">
            <p className="text-[9px] font-black text-slate-400 uppercase mb-1">Auditados</p>
            <p className="text-2xl font-black text-slate-800">{reports.length}</p>
          </div>
          <div className="p-4 bg-blue-50 rounded-2xl border border-blue-100 text-center">
            <p className="text-[9px] font-black text-blue-400 uppercase mb-1">Conformes</p>
            <p className="text-2xl font-black text-blue-700">{reports.filter(r => r.isConforme).length}</p>
          </div>
          <div className="p-4 bg-red-50 rounded-2xl border border-red-100 text-center">
            <p className="text-[9px] font-black text-red-400 uppercase mb-1">Riesgos</p>
            <p className="text-2xl font-black text-red-700">{reports.filter(r => !r.isConforme).length}</p>
          </div>
          <div className="p-4 bg-green-50 rounded-2xl border border-green-100 text-center">
            <p className="text-[9px] font-black text-green-500 uppercase mb-1">Tickets Atendidos</p>
            <p className="text-2xl font-black text-green-700">{attendedTicketsCount}</p>
          </div>
          <div className="p-4 bg-slate-800 rounded-2xl text-center">
            <p className="text-[9px] font-black text-slate-400 uppercase mb-1">Usuarios</p>
            <p className="text-2xl font-black text-white">{users.length}</p>
          </div>
        </div>
        <p className="text-[10px] text-slate-400 font-medium italic">Consulta el reporte detallado en la tabla inferior.</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="p-6 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex-1">
          <h2 className="text-xl font-bold text-slate-800 tracking-tight">Historial Global de Auditoría</h2>
          <p className="text-xs text-slate-500 font-medium">Control mensual de cumplimiento normativo por agente revisor.</p>
        </div>
        
        {/* BUSCADOR - Ubicado donde estaba el recuadro rojo */}
        <div className="relative flex-1 max-w-md">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <input 
            type="text" 
            placeholder="Buscar por número de pedimento..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={`w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 ${themeConfig.buttonRadius} text-sm font-medium outline-none transition-all shadow-sm`}
            style={{ focusRing: themeConfig.primaryColor }}
          />
        </div>

        <div className="flex items-center space-x-3">
          <input 
            type="month" 
            value={filterMonth}
            onChange={(e) => setFilterMonth(e.target.value)}
            className={`px-4 py-2 bg-slate-50 border border-slate-200 ${themeConfig.buttonRadius} text-sm font-bold outline-none`}
            style={{ focusRing: themeConfig.primaryColor }}
          />
          <button 
            onClick={downloadCSV}
            className={`flex items-center px-5 py-2.5 text-white ${themeConfig.buttonRadius} text-xs font-black uppercase tracking-wider transition-all shadow-md active:scale-95 whitespace-nowrap hover:opacity-90`}
            style={{ backgroundColor: themeConfig.primaryColor }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Exportar XLS (CSV)
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 text-slate-400 text-[10px] uppercase font-black tracking-widest border-b">
              <th className="px-6 py-5">N° Pedimento</th>
              <th className="px-6 py-5">Revisor</th>
              <th className="px-6 py-5">Auditado en</th>
              <th className="px-6 py-5 text-center">Incidencias</th>
              <th className="px-6 py-5">Campo Crítico</th>
              <th className="px-6 py-5 text-center">Validación Final</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredReports.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-16 text-center text-slate-400 text-sm font-medium italic">
                  {searchTerm 
                    ? `No se encontraron resultados para "${searchTerm}" en este periodo.` 
                    : `No se registran revisiones para el periodo ${filterMonth}.`}
                </td>
              </tr>
            ) : (
              filteredReports.map((r) => {
                const stats = getErrorReportStats(r.errors);
                const date = new Date(r.date);
                return (
                  <tr key={r.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-6 font-mono font-bold text-sm" style={{ color: themeConfig.primaryColor }}>{r.pedimentoNumber}</td>
                    <td className="px-6 py-6">
                      <p className="text-sm font-bold text-slate-800">{r.userName}</p>
                    </td>
                    <td className="px-6 py-6 text-[11px] text-slate-500 font-medium">
                      <div className="flex flex-col">
                        <span className="text-slate-900">{date.toLocaleDateString()}</span>
                        <span>{date.toLocaleTimeString()}</span>
                      </div>
                    </td>
                    <td className="px-6 py-6 text-center">
                      <span className={`inline-flex items-center justify-center w-8 h-8 rounded-lg text-xs font-black shadow-sm ${stats.total > 0 ? 'bg-red-50 text-red-600 border border-red-100' : 'bg-green-50 text-green-600 border border-green-100'}`}>
                        {stats.total}
                      </span>
                    </td>
                    <td className="px-6 py-6 text-xs font-bold text-slate-600">
                      <span className="bg-slate-100 px-2 py-1 rounded-md">{stats.topField}</span>
                    </td>
                    <td className="px-6 py-6 text-center">
                       <div className="flex justify-center items-center py-4 min-w-[160px]">
                        <span className={`stamp text-[10px] py-1.5 px-4 ${r.isConforme ? 'border-green-600 text-green-600' : 'border-red-600 text-red-600'}`}>
                          {r.isConforme ? 'CONFORME' : 'NO CONFORME'}
                        </span>
                       </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      </div>
    </div>
  );
};

export default GlobalHistory;
