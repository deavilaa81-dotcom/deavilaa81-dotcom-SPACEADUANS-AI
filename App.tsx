
import React, { useState, useEffect, useCallback } from 'react';
import { User, RevisionReport, AppNotification, NotificationStatus, ChatMessage, ThemeConfig } from './types';
import Login from './components/Login';
import Layout from './components/Layout';
import Reviewer from './components/Reviewer';
import AdminPanel from './components/AdminPanel';
import Chatbot from './components/Chatbot';
import GlobalHistory from './components/GlobalHistory';

const USERS_STORAGE_KEY = 'space_aduanas_users';
const REPORTS_STORAGE_KEY = 'space_aduanas_reports';
const NOTIFICATIONS_STORAGE_KEY = 'space_aduanas_notifications';
const THEME_STORAGE_KEY = 'space_aduanas_theme';
const SESSION_COOKIE_NAME = 'space_session_user';
const CSRF_COOKIE_NAME = 'XSRF-TOKEN-SPACE';

// --- UTILIDADES DE SEGURIDAD Y COOKIES (MULTI-NAVEGADOR) ---
const SecurityUtils = {
  setCookie: (name: string, value: string, days: number) => {
    const date = new Date();
    date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
    const expires = "expires=" + date.toUTCString();
    const isSecure = window.location.protocol === 'https:' ? 'Secure;' : '';
    document.cookie = `${name}=${value};${expires};path=/;SameSite=Lax;${isSecure}`;
  },

  getCookie: (name: string) => {
    const nameEQ = name + "=";
    const ca = document.cookie.split(';');
    for (let i = 0; i < ca.length; i++) {
      let c = ca[i].trim();
      if (c.indexOf(nameEQ) === 0) return c.substring(nameEQ.length, c.length);
    }
    return null;
  },

  deleteCookie: (name: string) => {
    document.cookie = `${name}=; Max-Age=-99999999;path=/;SameSite=Lax`;
  },

  generateCsrfToken: () => {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  }
};

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  
  // Sincronización inicial del token CSRF
  const [csrfToken, setCsrfToken] = useState<string | null>(() => SecurityUtils.getCookie(CSRF_COOKIE_NAME));
  
  const [activeAuditResult, setActiveAuditResult] = useState<any>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  
  const [users, setUsers] = useState<User[]>(() => {
    const saved = localStorage.getItem(USERS_STORAGE_KEY);
    if (saved) return JSON.parse(saved);
    return [
      { name: 'Marco de Avila', email: 'marco.deavila@spaceaduanas.com', password: '3569', isSuperUser: true }
    ];
  });

  const [activeTab, setActiveTab] = useState<'reviewer' | 'admin' | 'history'>('reviewer');
  const [reports, setReports] = useState<RevisionReport[]>(() => {
    const saved = localStorage.getItem(REPORTS_STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  });

  const [notifications, setNotifications] = useState<AppNotification[]>(() => {
    const saved = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  });

  const [themeConfig, setThemeConfig] = useState<ThemeConfig>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved) return JSON.parse(saved);
    return {
      backgroundColor: '#f8fafc',
      primaryColor: '#2563eb',
      buttonRadius: 'rounded-xl',
      navbarColor: '#ffffff',
      loginBackgroundImage: '',
      appBackgroundImage: '',
      appLogo: ''
    };
  });

  // Efecto único de inicialización
  useEffect(() => {
    // 1. Asegurar existencia del token CSRF con resiliencia a bloqueos de cookies
    const cookieToken = SecurityUtils.getCookie(CSRF_COOKIE_NAME);
    
    if (!cookieToken) {
      // Si no hay cookie, solo generamos uno nuevo si el estado también está vacío
      if (!csrfToken) {
        const newToken = SecurityUtils.generateCsrfToken();
        SecurityUtils.setCookie(CSRF_COOKIE_NAME, newToken, 1);
        setCsrfToken(newToken);
      } else {
        // Si ya tenemos token en estado pero no en cookie, intentamos re-establecerla
        // pero NO actualizamos el estado para evitar el bucle infinito si las cookies están bloqueadas
        SecurityUtils.setCookie(CSRF_COOKIE_NAME, csrfToken, 1);
      }
    } else if (csrfToken !== cookieToken) {
      // Sincronizar estado con la cookie existente
      setCsrfToken(cookieToken);
    }

    // 2. Recuperación de sesión persistente
    const sessionEmail = SecurityUtils.getCookie(SESSION_COOKIE_NAME);
    if (sessionEmail) {
      const foundUser = users.find(u => u.email === sessionEmail);
      if (foundUser && foundUser.email !== user?.email) {
        setUser(foundUser);
      }
    }
    
    if (isInitializing) {
      setIsInitializing(false);
    }
  }, [users, csrfToken, user, isInitializing]);

  // Persistencia de datos maestros
  useEffect(() => {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(reports));
  }, [reports]);

  useEffect(() => {
    localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(notifications));
  }, [notifications]);

  useEffect(() => {
    localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(themeConfig));
    
    // Aplicar variables CSS dinámicamente
    const root = document.documentElement;
    root.style.setProperty('--primary-color', themeConfig.primaryColor);
    root.style.setProperty('--bg-color', themeConfig.backgroundColor);
    root.style.setProperty('--navbar-color', themeConfig.navbarColor);
    
    // Mapeo de radios de Tailwind a valores CSS
    const radiusMap: Record<string, string> = {
      'rounded-none': '0px',
      'rounded': '0.25rem',
      'rounded-md': '0.375rem',
      'rounded-lg': '0.5rem',
      'rounded-xl': '0.75rem',
      'rounded-2xl': '1rem',
      'rounded-full': '9999px'
    };
    root.style.setProperty('--btn-radius', radiusMap[themeConfig.buttonRadius] || '0.75rem');
    
    const currentBg = user ? themeConfig.appBackgroundImage : themeConfig.loginBackgroundImage;

    if (currentBg) {
      document.body.style.backgroundImage = `url(${currentBg})`;
      document.body.style.backgroundSize = 'cover';
      document.body.style.backgroundAttachment = 'fixed';
      document.body.style.backgroundPosition = 'center';
    } else {
      document.body.style.backgroundImage = 'none';
      document.body.style.backgroundColor = themeConfig.backgroundColor;
    }
  }, [themeConfig, user]);

  const handleLogin = (credentials: { email: string; pass: string }) => {
    // Validación CSRF dinámica y resiliente
    let currentCookieToken = SecurityUtils.getCookie(CSRF_COOKIE_NAME);
    
    // Si la cookie desapareció por alguna razón, la regeneramos
    if (!currentCookieToken) {
      currentCookieToken = SecurityUtils.generateCsrfToken();
      SecurityUtils.setCookie(CSRF_COOKIE_NAME, currentCookieToken, 1);
      setCsrfToken(currentCookieToken);
    }

    // Si hay un mismatch real entre el estado y la cookie, alertamos y sincronizamos
    if (csrfToken && currentCookieToken !== csrfToken) {
      console.warn("Sincronizando token CSRF detectado mismatch");
      setCsrfToken(currentCookieToken);
    }

    // Proceder con la validación de usuario
    const foundUser = users.find(u => u.email === credentials.email && u.password === credentials.pass);
    if (foundUser) {
      setUser(foundUser);
      SecurityUtils.setCookie(SESSION_COOKIE_NAME, foundUser.email, 1);
    } else {
      alert("Credenciales incorrectas");
    }
  };

  const handleLogout = useCallback(() => {
    // 1. Limpiar cookies críticas de sesión
    SecurityUtils.deleteCookie(SESSION_COOKIE_NAME);
    
    // 2. Opcional: Mantener el CSRF para la siguiente sesión o refrescarlo
    const newToken = SecurityUtils.generateCsrfToken();
    SecurityUtils.setCookie(CSRF_COOKIE_NAME, newToken, 1);
    
    // 3. Resetear estados locales para limpieza profunda
    setUser(null);
    setNotifications([]);
    setActiveAuditResult(null);
    
    // 4. Limpiar historial del chat para el próximo usuario
    localStorage.removeItem(NOTIFICATIONS_STORAGE_KEY);
    
    // 5. Forzar reinicio de la aplicación
    window.location.reload();
  }, []);

  const handleAddUser = (name: string, email: string) => {
    const randomPass = Math.floor(1000 + Math.random() * 9000).toString();
    const newUser = { name, email, password: randomPass, isSuperUser: false };
    setUsers(prev => [...prev, newUser]);
  };

  const handleDeleteUser = (email: string) => {
    if (email === 'marco.deavila@spaceaduanas.com') return;
    if (window.confirm(`¿Estás seguro de eliminar al usuario ${email}?`)) {
      setUsers(prev => prev.filter(u => u.email !== email));
    }
  };

  const handleToggleAdmin = (email: string) => {
    if (email === 'marco.deavila@spaceaduanas.com') return;
    setUsers(prev => prev.map(u => u.email === email ? { ...u, isSuperUser: !u.isSuperUser } : u));
  };

  const handleUpdateAvatar = useCallback((email: string, avatar: string) => {
    setUsers(prev => prev.map(u => u.email === email ? { ...u, avatar } : u));
    if (user?.email === email) {
      setUser(prev => prev ? { ...prev, avatar } : null);
    }
  }, [user]);

  const handleSaveReport = useCallback((report: RevisionReport) => {
    setReports(prev => [report, ...prev]);
  }, []);

  const handleUpdateReport = useCallback((pedimentoNumber: string, userName: string, updatedData: any) => {
    setReports(prev => prev.map(report => {
      if (report.pedimentoNumber === pedimentoNumber && report.userName === userName) {
        const allCorrect = updatedData.validations.every((v: any) => v.status === 'correct');
        const isConforme = updatedData.clientOverride || allCorrect;
        return {
          ...report,
          errors: updatedData.validations,
          isConforme: isConforme,
          totalSavings: updatedData.totalSavings,
          totalRisk: updatedData.totalRisk
        };
      }
      return report;
    }));
  }, []);

  const handleContactAdmin = useCallback((msg: string = "Ayuda técnica") => {
    if (!user) return;
    const newNotification: AppNotification = {
      id: Math.random().toString(36).substr(2, 9),
      userEmail: user.email,
      userName: user.name,
      timestamp: new Date().toISOString(),
      message: msg,
      status: 'pending',
      chatHistory: [{ role: 'user', text: msg, timestamp: new Date() }],
      auditData: activeAuditResult 
    };
    setNotifications(prev => [newNotification, ...prev]);
  }, [user, activeAuditResult]);

  const handleUpdateNotificationStatus = useCallback((id: string, status: NotificationStatus) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, status } : n));
  }, []);

  const handleUpdateNotificationAudit = useCallback((id: string, auditData: any) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, auditData } : n));
  }, []);

  const handleDeleteNotification = useCallback((id: string) => {
    if (window.confirm("¿Eliminar solicitud?")) {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }
  }, []);

  const handleSendAdminMessage = useCallback((notificationId: string, text: string) => {
    if (!user) return;
    const adminMsg: ChatMessage = { 
      role: 'admin', 
      text, 
      timestamp: new Date(),
      senderEmail: user.email,
      senderName: user.name
    };
    setNotifications(prev => prev.map(n => n.id === notificationId ? { ...n, chatHistory: [...(n.chatHistory || []), adminMsg] } : n));
  }, [user]);

  const handleSendUserSupportMessage = useCallback((userEmail: string, text: string) => {
    if (!user) return;
    const userMsg: ChatMessage = { 
      role: 'user', 
      text, 
      timestamp: new Date(),
      senderEmail: user.email,
      senderName: user.name
    };
    setNotifications(prev => prev.map(n => (n.userEmail === userEmail && n.status === 'in_progress') ? { ...n, chatHistory: [...(n.chatHistory || []), userMsg] } : n));
  }, [user]);

  const handleUpdateTheme = (newConfig: ThemeConfig) => {
    setThemeConfig(newConfig);
  };

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-600 border-t-transparent"></div>
      </div>
    );
  }

  if (!user) {
    return <Login onLogin={handleLogin} themeConfig={themeConfig} />;
  }

  return (
    <>
      <Layout 
        user={user} 
        onLogout={handleLogout} 
        activeTab={activeTab} 
        setActiveTab={setActiveTab}
        onUpdateAvatar={handleUpdateAvatar}
        themeConfig={themeConfig}
      >
        {activeTab === 'reviewer' && (
          <Reviewer 
            user={user} 
            onSaveReport={handleSaveReport} 
            onAuditChange={setActiveAuditResult}
            notifications={notifications}
            themeConfig={themeConfig}
          />
        )}
        
        {activeTab === 'admin' && user.isSuperUser && (
          <AdminPanel 
            users={users} 
            onAddUser={handleAddUser} 
            onDeleteUser={handleDeleteUser}
            onToggleAdmin={handleToggleAdmin}
            reports={reports} 
            notifications={notifications}
            onUpdateStatus={handleUpdateNotificationStatus}
            onUpdateAuditData={handleUpdateNotificationAudit}
            onUpdateReport={handleUpdateReport}
            onDeleteNotification={handleDeleteNotification}
            onSendMessage={handleSendAdminMessage}
            themeConfig={themeConfig}
            onUpdateTheme={handleUpdateTheme}
          />
        )}

        {activeTab === 'history' && (
          <GlobalHistory reports={reports} users={users} notifications={notifications} themeConfig={themeConfig} />
        )}
      </Layout>
      <Chatbot 
        onContactAdmin={handleContactAdmin} 
        onSendUserSupportMessage={handleSendUserSupportMessage}
        notifications={notifications}
        currentUserEmail={user.email}
        currentUserName={user.name}
        currentUserAvatar={user.avatar}
        users={users}
        themeConfig={themeConfig}
      />
    </>
  );
};

export default App;
