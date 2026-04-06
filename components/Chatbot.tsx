
import React, { useState, useRef, useEffect } from 'react';
import { chatWithExpert } from '../services/geminiService';
import { ChatMessage, AppNotification, User, ThemeConfig } from '../types';

interface ChatbotProps {
  onContactAdmin: (msg?: string) => void;
  onSendUserSupportMessage: (email: string, text: string) => void;
  notifications: AppNotification[];
  currentUserEmail: string;
  currentUserName: string;
  currentUserAvatar?: string;
  users: User[];
  themeConfig: ThemeConfig;
}

const Chatbot: React.FC<ChatbotProps> = ({ 
  onContactAdmin, 
  onSendUserSupportMessage, 
  notifications, 
  currentUserEmail, 
  currentUserName,
  currentUserAvatar,
  users,
  themeConfig
}) => {
  const [isOpen, setIsOpen] = useState(false);
  
  // El estado se inicializa cada vez que el componente se monta (al hacer login)
  // Por lo tanto, al hacer logout y unmount, la conversación se borra naturalmente.
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'model', text: 'Hola, Soy SpaceBot, ¿en qué puedo ayudarte el día de hoy?', timestamp: new Date() }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [contactStatus, setContactStatus] = useState<'idle' | 'sending' | 'sent'>('idle');
  const scrollRef = useRef<HTMLDivElement>(null);

  const activeNotification = notifications.find(n => n.userEmail === currentUserEmail && n.status === 'in_progress');
  const isHumanSupportActive = !!activeNotification;

  const prevSupportActive = useRef(isHumanSupportActive);

  useEffect(() => {
    // 1. Sincronizar mensajes del administrador mientras la sesión está activa
    if (isHumanSupportActive && activeNotification?.chatHistory) {
      const adminMessages = activeNotification.chatHistory.filter(m => m.role === 'admin');
      if (adminMessages.length > 0) {
        setMessages(prev => {
          const existingTexts = prev.map(m => m.text);
          const newAdminMsgs = adminMessages.filter(am => !existingTexts.includes(am.text));
          if (newAdminMsgs.length > 0) return [...prev, ...newAdminMsgs];
          return prev;
        });
      }
    }

    // 2. Limpieza al finalizar la sesión: Volver al estado inicial de SpaceBot
    if (prevSupportActive.current && !isHumanSupportActive) {
      setMessages([
        { role: 'model', text: 'Hola, Soy SpaceBot, ¿en qué puedo ayudarte el día de hoy?', timestamp: new Date() }
      ]);
    }
    
    prevSupportActive.current = isHumanSupportActive;
  }, [notifications, currentUserEmail, isHumanSupportActive, activeNotification]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const userMsg: ChatMessage = { role: 'user', text: input, timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    const currentInput = input;
    setInput('');

    if (isHumanSupportActive) {
      onSendUserSupportMessage(currentUserEmail, currentInput);
      return;
    }

    setLoading(true);
    try {
      const history = messages.map(m => ({
        role: m.role === 'admin' ? 'model' : m.role,
        parts: [{ text: m.text }]
      }));
      const response = await chatWithExpert(history, currentInput);
      setMessages(prev => [...prev, { role: 'model', text: response || 'Error procesando solicitud.', timestamp: new Date() }]);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleContact = () => {
    setContactStatus('sending');
    setTimeout(() => {
      onContactAdmin("Ayuda directa solicitada.");
      setContactStatus('sent');
      setMessages(prev => [...prev, { 
        role: 'model', 
        text: `🤖 Solicitud enviada. He pausado mis respuestas automáticas para que hables con un experto de normatividad. Por favor espera...`, 
        timestamp: new Date() 
      }]);
      setTimeout(() => setContactStatus('idle'), 3000);
    }, 1000);
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 no-print">
      {isOpen ? (
        <div className={`bg-white w-[350px] sm:w-[400px] h-[550px] ${themeConfig.buttonRadius} shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-scaleIn origin-bottom-right`}>
          <div className="p-4 flex items-center justify-between text-white shadow-md" style={{ backgroundColor: themeConfig.primaryColor }}>
            <div className="flex items-center space-x-3">
              <div className={`w-10 h-10 bg-white rounded-full flex items-center justify-center p-1 border-2 ${isHumanSupportActive ? 'border-orange-400' : 'border-blue-400'}`}>
                <img 
                  src={isHumanSupportActive ? "https://picsum.photos/seed/admin/200" : "https://picsum.photos/seed/spacerobot/200"} 
                  alt={isHumanSupportActive ? "Admin Support" : "Robot AI"} 
                  className="w-full h-full rounded-full object-cover" 
                />
              </div>
              <div>
                <h3 className="font-bold text-sm">{isHumanSupportActive ? 'Soporte Humano' : 'Soporte SpaceAduanas'}</h3>
                <div className="flex items-center text-[10px] opacity-80">
                  <span className={`w-2 h-2 ${isHumanSupportActive ? 'bg-orange-400 animate-pulse' : 'bg-green-400'} rounded-full mr-1`}></span> 
                  {isHumanSupportActive ? 'Charlando con Admin' : 'IA Activa'}
                </div>
              </div>
            </div>
            <button onClick={() => setIsOpen(false)} className="hover:bg-blue-700 p-1 rounded transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div 
            ref={scrollRef} 
            className={`flex-1 overflow-y-auto p-4 space-y-4 ${
              isHumanSupportActive 
                ? 'bg-[#e5ddd5] relative' 
                : 'bg-slate-50'
            }`}
            style={isHumanSupportActive ? {
              backgroundImage: `url("https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png")`,
              backgroundBlendMode: 'overlay',
              backgroundColor: 'rgba(229, 221, 213, 0.9)'
            } : {}}
          >
            {messages.map((m, i) => {
              const sender = m.senderEmail ? users.find(u => u.email === m.senderEmail) : null;
              const isOutgoing = m.role === 'user';
              
              if (isHumanSupportActive) {
                return (
                  <div key={i} className={`flex items-start space-x-2 ${isOutgoing ? 'flex-row-reverse space-x-reverse' : 'flex-row'}`}>
                    {!isOutgoing && (
                      <div className="w-8 h-8 rounded-full bg-slate-200 border border-slate-300 overflow-hidden flex-shrink-0 shadow-sm">
                        {sender?.avatar ? (
                          <img src={sender.avatar} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[10px] text-slate-500 font-bold bg-slate-100">
                            {m.senderName?.charAt(0) || 'A'}
                          </div>
                        )}
                      </div>
                    )}
                    <div className={`max-w-[85%] p-2 rounded-lg text-sm shadow-sm relative ${
                      isOutgoing ? 'bg-[#dcf8c6] text-slate-800 rounded-tr-none' : 'bg-white text-slate-800 rounded-tl-none'
                    }`}>
                      {!isOutgoing && m.role === 'admin' && (
                        <p className="text-[11px] font-bold mb-0.5 text-pink-600">
                          {m.senderName || 'Administrador'}
                        </p>
                      )}
                      <div className="pr-12">
                        {m.text}
                      </div>
                      <div className="absolute bottom-1 right-2 text-[9px] text-slate-400 flex items-center space-x-1">
                        <span>{new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        {isOutgoing && (
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                        )}
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                  <div key={i} className={`flex items-end space-x-2 ${m.role === 'user' ? 'flex-row-reverse space-x-reverse' : 'flex-row'}`}>
                    {m.role === 'user' && (
                      <div className="w-6 h-6 rounded-full bg-blue-100 border border-blue-200 overflow-hidden flex-shrink-0 mb-1">
                        {currentUserAvatar ? (
                          <img src={currentUserAvatar} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[10px] text-blue-600 font-bold">
                            {currentUserName.charAt(0)}
                          </div>
                        )}
                      </div>
                    )}
                    <div 
                      className={`max-w-[80%] p-3 text-sm ${themeConfig.buttonRadius} ${
                        m.role === 'user' ? 'text-white rounded-br-none' 
                        : m.role === 'admin' ? 'bg-indigo-600 text-white rounded-tl-none border-l-4 border-indigo-300'
                        : 'bg-white text-slate-700 shadow-sm border border-slate-100 rounded-tl-none'
                      }`}
                      style={m.role === 'user' ? { backgroundColor: themeConfig.primaryColor } : {}}
                    >
                      {m.role === 'admin' && <p className="text-[10px] font-bold uppercase mb-1 opacity-70">Administrador</p>}
                      {m.text}
                    </div>
                  </div>
              );
            })}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-white p-2 rounded-xl shadow-sm border border-slate-100">
                  <span className="flex space-x-1"><span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"></span><span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-75"></span><span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-150"></span></span>
                </div>
              </div>
            )}
          </div>

          <div className="p-4 bg-white border-t border-slate-100">
            <div className="flex items-center space-x-2">
              <input type="text" value={input} onChange={(e) => setInput(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && handleSend()} placeholder={isHumanSupportActive ? "Escribe al experto..." : "Dudas de comercio exterior..."} className={`flex-1 bg-slate-100 border-none ${themeConfig.buttonRadius} px-4 py-2 text-sm outline-none`} />
              <button 
                onClick={handleSend} 
                disabled={loading} 
                className={`text-white p-2 ${themeConfig.buttonRadius} transition-colors shadow-sm`}
                style={{ backgroundColor: themeConfig.primaryColor }}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
                </svg>
              </button>
            </div>
            {!isHumanSupportActive && (
              <button 
                onClick={handleContact} 
                disabled={contactStatus !== 'idle'} 
                className={`mt-3 w-full text-xs font-bold py-2 ${themeConfig.buttonRadius} transition-all border-2 ${contactStatus === 'sent' ? 'bg-green-100 text-green-700 border-green-200' : 'bg-white border-blue-50 hover:bg-blue-50'}`}
                style={contactStatus === 'idle' ? { color: themeConfig.primaryColor } : {}}
              >
                {contactStatus === 'idle' ? 'Contactar Experto de Normatividad' : contactStatus === 'sending' ? 'Enviando...' : '¡Alerta enviada!'}
              </button>
            )}
          </div>
        </div>
      ) : (
        <div 
          onClick={() => setIsOpen(true)} 
          className="cursor-pointer hover:scale-105 transition-all active:scale-95 group relative flex flex-col items-center no-print"
        >
          {isHumanSupportActive && (
            <span className="absolute top-10 right-4 flex h-6 w-6 z-10">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-6 w-6 bg-orange-500 text-[12px] items-center justify-center text-white font-bold shadow-lg">!</span>
            </span>
          )}
          
          {/* Robot Full Body Figure */}
          <div className="relative">
            <img 
              src="https://picsum.photos/seed/spacerobot/400/800" 
              alt="Robot AI Full Body" 
              className="w-32 sm:w-48 h-auto drop-shadow-[0_20px_20px_rgba(0,0,0,0.2)] group-hover:drop-shadow-[0_25px_25px_rgba(0,51,102,0.3)] transition-all" 
            />
            
            {/* Tooltip/Label */}
            <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 bg-[#004797] text-white text-[10px] font-black px-4 py-1.5 rounded-full shadow-xl opacity-0 group-hover:opacity-100 transition-all transform translate-y-2 group-hover:translate-y-0 uppercase tracking-widest whitespace-nowrap">
              ¿Necesitas ayuda?
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Chatbot;
