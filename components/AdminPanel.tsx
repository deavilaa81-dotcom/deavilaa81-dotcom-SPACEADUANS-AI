
import React, { useState, useMemo } from 'react';
import { User, RevisionReport, AppNotification, NotificationStatus, PedimentoError, ThemeConfig } from '../types';
import Logo from './Logo';

interface AdminPanelProps {
  users: User[];
  onAddUser: (name: string, email: string) => void;
  onDeleteUser: (email: string) => void;
  onToggleAdmin: (email: string) => void;
  reports: RevisionReport[];
  notifications: AppNotification[];
  onUpdateStatus: (id: string, status: NotificationStatus) => void;
  onUpdateAuditData: (id: string, auditData: any) => void;
  onUpdateReport: (pedimentoNumber: string, userName: string, updatedData: any) => void;
  onDeleteNotification: (id: string) => void;
  onSendMessage: (id: string, text: string) => void;
  themeConfig: ThemeConfig;
  onUpdateTheme: (config: ThemeConfig) => void;
}

const AdminPanel: React.FC<AdminPanelProps> = ({ 
  users, onAddUser, onDeleteUser, onToggleAdmin, 
  reports, notifications, onUpdateStatus, onUpdateAuditData, 
  onUpdateReport, onDeleteNotification, onSendMessage,
  themeConfig, onUpdateTheme
}) => {
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [error, setError] = useState('');
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [adminInput, setAdminInput] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const [tempTheme, setTempTheme] = useState<ThemeConfig>(themeConfig);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail.endsWith('@spaceaduanas.com')) {
      setError('Solo se permiten correos con dominio @spaceaduanas.com');
      return;
    }
    if (users.find(u => u.email === newEmail)) {
      setError('El usuario ya existe');
      return;
    }
    if (newName.trim().length < 3) {
      setError('Por favor ingresa un nombre válido');
      return;
    }
    onAddUser(newName, newEmail);
    setNewEmail('');
    setNewName('');
    setError('');
  };

  const handleSendAdminMsg = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChatId || !adminInput.trim()) return;
    onSendMessage(activeChatId, adminInput);
    setAdminInput('');
  };

  const toggleAuditCorrection = (notificationId: string, index: number) => {
    const n = notifications.find(notif => notif.id === notificationId);
    if (!n || !n.auditData) return;

    const newAuditData = { ...n.auditData };
    const validations = [...newAuditData.validations];
    const target = { ...validations[index] };

    if (target.status === 'error') {
      target.status = 'correct';
      target.isManuallyCorrected = true;
    } else {
      target.status = 'error';
      target.isManuallyCorrected = false;
    }

    validations[index] = target;
    newAuditData.validations = validations;
    onUpdateAuditData(notificationId, newAuditData);
  };

  const toggleClientOverride = (notificationId: string) => {
    const n = notifications.find(notif => notif.id === notificationId);
    if (!n || !n.auditData) return;

    const newAuditData = { ...n.auditData, clientOverride: !n.auditData.clientOverride };
    onUpdateAuditData(notificationId, newAuditData);
  };

  const handleSyncToUser = (notificationId: string) => {
    const n = notifications.find(notif => notif.id === notificationId);
    if (!n || !n.auditData) return;

    setIsSyncing(true);
    onUpdateReport(n.auditData.pedimentoNumber, n.userName, n.auditData);
    onSendMessage(notificationId, "✅ He actualizado tu reporte con los ajustes solicitados. Los cambios ya se reflejan en el historial y en tu pantalla de auditoría.");
    
    setTimeout(() => {
      setIsSyncing(false);
      alert("Ajustes sincronizados globalmente y enviados al usuario.");
    }, 800);
  };

  const handleThemeChange = (field: keyof ThemeConfig, value: string) => {
    setTempTheme(prev => ({ ...prev, [field]: value }));
  };

  const handleSaveTheme = () => {
    onUpdateTheme(tempTheme);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handleBgImageUpload = (e: React.ChangeEvent<HTMLInputElement>, field: 'loginBackgroundImage' | 'appBackgroundImage' | 'appLogo') => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event: any) => {
        handleThemeChange(field, event.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const attendedTicketsCount = useMemo(() => 
    notifications.filter(n => n.status === 'resolved').length, 
    [notifications]
  );

  const displayedNotifications = useMemo(() => {
    if (showHistory) {
      return notifications.filter(n => n.status === 'resolved');
    }
    return notifications.filter(n => n.status !== 'resolved');
  }, [notifications, showHistory]);

  const activeChat = notifications.find(n => n.id === activeChatId);

  return (
    <div className="space-y-8 animate-fadeIn">
      <div className="grid md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-6">
          <div className="bg-orange-50 border border-orange-200 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-orange-800 flex items-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                {showHistory ? 'Historial de Tickets (Atendidos)' : 'Solicitudes de Soporte Activas'}
              </h2>
              <div className="flex bg-orange-100 p-1 rounded-xl">
                <button 
                  onClick={() => setShowHistory(false)}
                  className={`px-3 py-1.5 text-[10px] font-black uppercase rounded-lg transition-all ${!showHistory ? 'bg-white text-orange-600 shadow-sm' : 'text-orange-400'}`}
                >
                  Activas
                </button>
                <button 
                  onClick={() => setShowHistory(true)}
                  className={`px-3 py-1.5 text-[10px] font-black uppercase rounded-lg transition-all ${showHistory ? 'bg-white text-orange-600 shadow-sm' : 'text-orange-400'}`}
                >
                  Atendidos ({attendedTicketsCount})
                </button>
              </div>
            </div>
            
            <div className="space-y-3">
              {displayedNotifications.length === 0 && (
                <p className="text-sm text-orange-600 italic py-8 text-center bg-white/50 rounded-xl border-2 border-dashed border-orange-100">
                  {showHistory ? 'No hay historial de tickets resueltos.' : 'No hay alertas activas en este momento.'}
                </p>
              )}
              {displayedNotifications.map((n) => (
                <div key={n.id} className={`p-4 rounded-xl border transition-all group relative ${
                  n.status === 'resolved' ? 'bg-slate-50 border-slate-200' : 
                  n.status === 'in_progress' ? 'bg-blue-50 border-blue-200 shadow-md' : 'bg-white border-orange-200'
                }`}>
                  <button 
                    onClick={() => onDeleteNotification(n.id)}
                    className="absolute top-4 right-4 text-slate-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100 p-1"
                    title="Eliminar Solicitud"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>

                  <div className="flex items-start justify-between">
                    <div className="flex-1 mr-8">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className={`w-2 h-2 rounded-full ${n.status === 'resolved' ? 'bg-green-500' : n.status === 'in_progress' ? 'bg-blue-500 animate-pulse' : 'bg-orange-500 animate-bounce'}`}></span>
                        <p className="text-sm font-bold text-slate-800">{n.userName} <span className="text-xs font-normal text-slate-500">({n.userEmail})</span></p>
                        <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                          n.status === 'resolved' ? 'bg-green-100 text-green-700' : 
                          n.status === 'in_progress' ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-700'
                        }`}>
                          {n.status === 'resolved' ? 'Resuelto' : n.status === 'in_progress' ? 'En Atención' : 'Pendiente'}
                        </span>
                        {n.auditData && (
                          <span className="text-[8px] bg-indigo-600 text-white px-2 py-0.5 rounded-full font-black uppercase tracking-tighter">Con Auditoría</span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 mb-2 font-medium">{n.message}</p>
                      <p className="text-[9px] text-slate-400 font-bold">{new Date(n.timestamp).toLocaleString()}</p>
                    </div>

                    <div className="flex flex-col space-y-2">
                      {n.status === 'pending' && (
                        <button 
                          onClick={() => {
                            onUpdateStatus(n.id, 'in_progress');
                            setActiveChatId(n.id);
                          }}
                          className="text-xs font-bold text-white px-4 py-2 rounded-lg hover:opacity-90 transition-colors shadow-sm"
                          style={{ backgroundColor: themeConfig.primaryColor }}
                        >
                          Atender
                        </button>
                      )}
                      {(n.status === 'in_progress' || n.status === 'resolved') && (
                        <>
                          <button 
                            onClick={() => setActiveChatId(n.id)}
                            className={`text-xs font-bold px-4 py-2 rounded-lg transition-colors border`}
                            style={activeChatId === n.id ? { backgroundColor: themeConfig.primaryColor, color: 'white', borderColor: themeConfig.primaryColor } : { backgroundColor: 'white', borderColor: themeConfig.primaryColor, color: themeConfig.primaryColor }}
                          >
                            {n.status === 'resolved' ? 'Ver Chat Histórico' : 'Abrir Chat'}
                          </button>
                          {n.status === 'in_progress' && (
                            <button 
                              onClick={() => {
                                onUpdateStatus(n.id, 'resolved');
                                if (activeChatId === n.id) setActiveChatId(null);
                              }}
                              className="text-xs font-bold text-white px-4 py-2 rounded-lg hover:opacity-90 transition-colors"
                              style={{ backgroundColor: themeConfig.primaryColor }}
                            >
                              Finalizar
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="md:col-span-1 flex flex-col space-y-6">
          <div className="bg-slate-800 rounded-2xl h-[450px] shadow-xl flex flex-col overflow-hidden">
            <div className="p-4 bg-slate-900 flex items-center justify-between border-b border-slate-700">
              <h3 className="text-white text-sm font-bold">
                {activeChat?.status === 'resolved' ? 'Historial de Chat' : 'Chat de Soporte'}
              </h3>
              {activeChat && (
                <button onClick={() => setActiveChatId(null)} className="text-slate-400 hover:text-white">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </button>
              )}
            </div>

            <div 
              className="flex-1 overflow-y-auto p-4 space-y-3 relative"
              style={{
                backgroundImage: `url("https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png")`,
                backgroundBlendMode: 'overlay',
                backgroundColor: 'rgba(30, 41, 59, 0.95)'
              }}
            >
              {!activeChat ? (
                <div className="h-full flex flex-col items-center justify-center text-center opacity-40 p-6">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-slate-400 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                  <p className="text-xs text-white">Selecciona una alerta para ver la conversación y las auditorías asociadas.</p>
                </div>
              ) : (
                <>
                  <div className="text-center mb-4 sticky top-0 z-10">
                    <span className="bg-slate-800/80 backdrop-blur-sm px-3 py-1 rounded-full text-[9px] text-blue-400 font-bold uppercase tracking-widest border border-slate-700">
                      {activeChat.status === 'resolved' ? 'Sesión Finalizada' : `Chat con ${activeChat.userName}`}
                    </span>
                  </div>
                  {activeChat.chatHistory?.map((m, i) => {
                    const isOutgoing = m.role === 'admin';
                    const msgUser = users.find(u => u.email === activeChat.userEmail);
                    
                    return (
                      <div key={i} className={`flex items-start space-x-2 ${isOutgoing ? 'flex-row-reverse space-x-reverse' : 'flex-row'}`}>
                        {!isOutgoing && (
                          <div className="w-6 h-6 rounded-full bg-slate-700 border border-slate-600 overflow-hidden flex-shrink-0 mt-1">
                            {msgUser?.avatar ? (
                              <img src={msgUser.avatar} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[10px] text-slate-400">
                                {activeChat.userName.charAt(0)}
                              </div>
                            )}
                          </div>
                        )}
                        <div className={`max-w-[85%] p-2 rounded-lg text-xs shadow-sm relative ${
                          isOutgoing ? 'bg-[#056162] text-white rounded-tr-none' : 'bg-[#262d31] text-white rounded-tl-none'
                        }`}>
                          {!isOutgoing && (
                            <p className="text-[10px] font-bold mb-0.5 text-blue-400">
                              {activeChat.userName}
                            </p>
                          )}
                          <div className="pr-10">
                            {m.text}
                          </div>
                          <div className="absolute bottom-1 right-2 text-[8px] text-slate-400 flex items-center space-x-1">
                            <span>{new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            {isOutgoing && (
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-2.5 w-2.5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                              </svg>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </>
              )}
            </div>

            {activeChat && activeChat.status !== 'resolved' && (
              <form onSubmit={handleSendAdminMsg} className="p-3 bg-slate-900 border-t border-slate-700 flex space-x-2">
                <input 
                  type="text" 
                  value={adminInput}
                  onChange={(e) => setAdminInput(e.target.value)}
                  placeholder={`Responder a ${activeChat.userName}...`}
                  className="flex-1 bg-slate-800 border-none rounded-lg px-3 py-2 text-xs text-white outline-none focus:ring-1 focus:ring-blue-500"
                />
                <button className="bg-blue-600 p-2 rounded-lg text-white hover:bg-blue-700 transition-colors">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                </button>
              </form>
            )}
          </div>

          {activeChat && activeChat.auditData && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xl animate-scaleIn max-h-[500px] overflow-y-auto">
              <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center justify-between">
                <span>Auditoría de {activeChat.userName.split(' ')[0]}</span>
                <span className="text-[10px] font-mono text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-100">{activeChat.auditData.pedimentoNumber}</span>
              </h3>

              {activeChat.status !== 'resolved' && (
                <>
                  <div className="mb-4 p-3 bg-orange-50 border border-orange-200 rounded-xl flex items-center justify-between">
                    <div className="flex-1 pr-4">
                      <p className="text-[10px] font-black text-orange-700 uppercase tracking-tighter">Override de Cliente</p>
                      <p className="text-[9px] text-slate-600 italic">Forzar estatus CONFORME</p>
                    </div>
                    <button 
                      onClick={() => toggleClientOverride(activeChat.id)}
                      className={`w-10 h-6 rounded-full transition-all relative ${activeChat.auditData.clientOverride ? 'bg-orange-600' : 'bg-slate-300'}`}
                    >
                      <div className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform ${activeChat.auditData.clientOverride ? 'translate-x-4' : 'translate-x-0'}`} />
                    </button>
                  </div>

                  <button 
                    onClick={() => handleSyncToUser(activeChat.id)}
                    disabled={isSyncing}
                    className="w-full mb-6 py-2.5 bg-blue-600 text-white text-[10px] font-black uppercase tracking-widest rounded-xl shadow-lg hover:bg-blue-700 transition-all flex items-center justify-center"
                  >
                    {isSyncing ? (
                      <>
                        <svg className="animate-spin h-3 w-3 mr-2 text-white" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Sincronizando...
                      </>
                    ) : 'Sincronizar Globalmente'}
                  </button>
                </>
              )}

              <div className="space-y-2">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest border-b pb-1">
                  {activeChat.status === 'resolved' ? 'Resumen de Partidas' : 'Gestión Manual de Partidas'}
                </p>
                {activeChat.auditData.validations?.map((v: PedimentoError, idx: number) => (
                  <div key={idx} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg text-[10px] border border-slate-100">
                    <div className="flex-1 pr-2 truncate">
                      <span className="font-bold text-slate-700">[{v.partida || '-'}]</span> {v.field}
                    </div>
                    <div className="flex items-center space-x-3">
                      <span className={`font-black text-[8px] px-1.5 py-0.5 rounded ${v.status === 'correct' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {v.status === 'correct' ? 'CUMPLE' : 'ERROR'}
                      </span>
                      {activeChat.status !== 'resolved' && (
                        <button 
                          onClick={() => toggleAuditCorrection(activeChat.id, idx)}
                          className={`w-8 h-4 rounded-full transition-all relative ${v.status === 'correct' ? 'bg-green-600' : 'bg-slate-300'}`}
                        >
                           <div className={`absolute top-0.5 left-0.5 w-3 h-3 bg-white rounded-full transition-transform ${v.status === 'correct' ? 'translate-x-4' : 'translate-x-0'}`} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-8">
        <div className="md:col-span-1 bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <h2 className="text-lg font-bold mb-4 text-slate-800 flex items-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
            Gestionar Usuarios
          </h2>
          <form onSubmit={handleAdd} className="mb-6">
            <div className="space-y-3">
              <input 
                type="text" 
                placeholder="Nombre Completo"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                required
              />
              <input 
                type="email" 
                placeholder="ejemplo@spaceaduanas.com"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                required
              />
              {error && <p className="text-xs text-red-500 italic">{error}</p>}
              <button 
                type="submit"
                className="w-full text-white font-bold py-2.5 rounded-lg hover:opacity-90 transition-colors text-sm shadow-md active:scale-95"
                style={{ backgroundColor: themeConfig.primaryColor }}
              >
                Agregar Usuario
              </button>
            </div>
          </form>

          <div className="space-y-3">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Lista de Acceso</p>
            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
              {users.map((u, i) => (
                <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100 hover:border-blue-200 transition-all group">
                  <div className="flex items-center space-x-3 overflow-hidden flex-1">
                    <div className="w-8 h-8 rounded-full bg-slate-200 border border-slate-300 overflow-hidden flex-shrink-0">
                      {u.avatar ? (
                        <img src={u.avatar} alt={u.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-400">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                          </svg>
                        </div>
                      )}
                    </div>
                    <div className="overflow-hidden">
                      <p className="text-sm font-bold text-slate-700 truncate">{u.name}</p>
                      <p className="text-[10px] text-slate-400 truncate font-medium">{u.email}</p>
                      <div className="flex items-center space-x-2 mt-1">
                        <span className="text-[9px] font-mono text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100">PWD: {u.password}</span>
                        {u.isSuperUser && (
                           <span className="text-[8px] bg-blue-600 text-white px-1.5 py-0.5 rounded-full font-black uppercase tracking-tighter">ADMIN</span>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={() => onToggleAdmin(u.email)}
                      disabled={u.email === 'marco.deavila@spaceaduanas.com'}
                      className={`p-1.5 rounded-lg transition-all ${u.isSuperUser ? 'text-blue-600 bg-blue-50 hover:bg-blue-100' : 'text-slate-400 hover:text-blue-600 hover:bg-blue-50'}`}
                    >
                      <Logo size="sm" variant="icon" color={u.isSuperUser ? 'blue' : 'blue'} className={u.isSuperUser ? '' : 'opacity-50'} src={themeConfig.appLogo} />
                    </button>
                    <button 
                      onClick={() => onDeleteUser(u.email)}
                      disabled={u.email === 'marco.deavila@spaceaduanas.com'}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all disabled:opacity-30 disabled:hover:bg-transparent"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        
        <div className="md:col-span-2 bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
           <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-bold flex items-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-slate-800" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                </svg>
                Resumen de Auditoría
              </h2>
           </div>
           <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 mb-8">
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
           
            <div className="border-t border-slate-100 pt-6">
              <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
                </svg>
                Personalización de la App
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase mb-2">Color Principal (Botones/Acentos)</label>
                    <div className="flex flex-col space-y-2">
                      <div className="flex items-center space-x-3">
                        <input 
                          type="color" 
                          value={tempTheme.primaryColor}
                          onChange={(e) => handleThemeChange('primaryColor', e.target.value)}
                          className="w-10 h-10 rounded-lg cursor-pointer border-2 border-slate-200"
                        />
                        <input 
                          type="text" 
                          value={tempTheme.primaryColor}
                          onChange={(e) => handleThemeChange('primaryColor', e.target.value)}
                          className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                        />
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {['#2563eb', '#dc2626', '#16a34a', '#9333ea', '#ea580c', '#0f172a'].map(c => (
                          <button 
                            key={c} 
                            onClick={() => handleThemeChange('primaryColor', c)}
                            className="w-5 h-5 rounded-full border border-slate-200"
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase mb-2">Color de Fondo (App)</label>
                    <div className="flex flex-col space-y-2">
                      <div className="flex items-center space-x-3">
                        <input 
                          type="color" 
                          value={tempTheme.backgroundColor}
                          onChange={(e) => handleThemeChange('backgroundColor', e.target.value)}
                          className="w-10 h-10 rounded-lg cursor-pointer border-2 border-slate-200"
                        />
                        <input 
                          type="text" 
                          value={tempTheme.backgroundColor}
                          onChange={(e) => handleThemeChange('backgroundColor', e.target.value)}
                          className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                        />
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {['#f8fafc', '#ffffff', '#f1f5f9', '#1e293b', '#0f172a'].map(c => (
                          <button 
                            key={c} 
                            onClick={() => handleThemeChange('backgroundColor', c)}
                            className="w-5 h-5 rounded-full border border-slate-200"
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase mb-2">Color de Navbar</label>
                    <div className="flex flex-col space-y-2">
                      <div className="flex items-center space-x-3">
                        <input 
                          type="color" 
                          value={tempTheme.navbarColor}
                          onChange={(e) => handleThemeChange('navbarColor', e.target.value)}
                          className="w-10 h-10 rounded-lg cursor-pointer border-2 border-slate-200"
                        />
                        <input 
                          type="text" 
                          value={tempTheme.navbarColor}
                          onChange={(e) => handleThemeChange('navbarColor', e.target.value)}
                          className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                        />
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {['#ffffff', '#f8fafc', '#1e293b', '#0f172a'].map(c => (
                          <button 
                            key={c} 
                            onClick={() => handleThemeChange('navbarColor', c)}
                            className="w-5 h-5 rounded-full border border-slate-200"
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase mb-2">Estilo de Botones (Radio)</label>
                    <select 
                      value={tempTheme.buttonRadius}
                      onChange={(e) => handleThemeChange('buttonRadius', e.target.value as any)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="rounded-none">Cuadrado (None)</option>
                      <option value="rounded">Pequeño (Sm)</option>
                      <option value="rounded-md">Medio (Md)</option>
                      <option value="rounded-lg">Grande (Lg)</option>
                      <option value="rounded-xl">Extra Grande (Xl)</option>
                      <option value="rounded-2xl">Doble Extra Grande (2Xl)</option>
                      <option value="rounded-full">Cápsula (Full)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase mb-2">Logo de la Aplicación</label>
                    <div className="space-y-2">
                      {tempTheme.appLogo && (
                        <div className="relative w-full h-20 rounded-lg overflow-hidden border border-slate-200 mb-2 bg-slate-50 flex items-center justify-center">
                          <img src={tempTheme.appLogo} alt="Preview Logo" className="max-h-full object-contain" />
                          <button 
                            onClick={() => handleThemeChange('appLogo', '')}
                            className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-full hover:bg-red-600 shadow-sm"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                      )}
                      <input 
                        type="file" 
                        accept="image/*"
                        onChange={(e) => handleBgImageUpload(e, 'appLogo')}
                        className="w-full text-[10px] text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-[10px] file:font-black file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase mb-2">Imagen de Fondo (Login)</label>
                    <div className="space-y-2">
                      {tempTheme.loginBackgroundImage && (
                        <div className="relative w-full h-20 rounded-lg overflow-hidden border border-slate-200 mb-2">
                          <img src={tempTheme.loginBackgroundImage} alt="Preview Login" className="w-full h-full object-cover" />
                          <button 
                            onClick={() => handleThemeChange('loginBackgroundImage', '')}
                            className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-full hover:bg-red-600 shadow-sm"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                      )}
                      <input 
                        type="file" 
                        accept="image/*"
                        onChange={(e) => handleBgImageUpload(e, 'loginBackgroundImage')}
                        className="w-full text-[10px] text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-[10px] file:font-black file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase mb-2">Imagen de Fondo (App)</label>
                    <div className="space-y-2">
                      {tempTheme.appBackgroundImage && (
                        <div className="relative w-full h-20 rounded-lg overflow-hidden border border-slate-200 mb-2">
                          <img src={tempTheme.appBackgroundImage} alt="Preview App" className="w-full h-full object-cover" />
                          <button 
                            onClick={() => handleThemeChange('appBackgroundImage', '')}
                            className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-full hover:bg-red-600 shadow-sm"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                      )}
                      <input 
                        type="file" 
                        accept="image/*"
                        onChange={(e) => handleBgImageUpload(e, 'appBackgroundImage')}
                        className="w-full text-[10px] text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-[10px] file:font-black file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                      />
                    </div>
                  </div>
                  <div className="pt-2 flex flex-col space-y-3">
                    <button 
                      onClick={handleSaveTheme}
                      className={`w-full py-3 text-white font-black text-[11px] tracking-widest uppercase shadow-lg transition-all active:scale-95 ${saveSuccess ? 'bg-green-600' : ''}`}
                      style={!saveSuccess ? { backgroundColor: tempTheme.primaryColor } : {}}
                    >
                      {saveSuccess ? '¡CAMBIOS GUARDADOS!' : 'GUARDAR CAMBIOS'}
                    </button>
                    <button 
                     onClick={() => {
                       const defaults: ThemeConfig = {
                         backgroundColor: '#f8fafc',
                         primaryColor: '#2563eb',
                         buttonRadius: 'rounded-xl',
                         navbarColor: '#ffffff',
                         loginBackgroundImage: '',
                         appBackgroundImage: '',
                         appLogo: ''
                       };
                       setTempTheme(defaults);
                       onUpdateTheme(defaults);
                     }}
                     className="text-[10px] font-bold text-slate-400 hover:text-red-500 transition-colors flex items-center justify-center"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                      Restablecer Valores Predeterminados
                    </button>
                  </div>
                </div>
              </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;
