
import React from 'react';
import { User, ThemeConfig } from '../types';
import Logo from './Logo';

interface LayoutProps {
  user: User;
  onLogout: () => void;
  children: React.ReactNode;
  activeTab: 'reviewer' | 'admin' | 'history';
  setActiveTab: (tab: 'reviewer' | 'admin' | 'history') => void;
  onUpdateAvatar: (email: string, avatar: string) => void;
  themeConfig: ThemeConfig;
}

const Layout: React.FC<LayoutProps> = ({ user, onLogout, children, activeTab, setActiveTab, onUpdateAvatar, themeConfig }) => {
  const handleAvatarClick = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (e: any) => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (event: any) => {
          onUpdateAvatar(user.email, event.target.result);
        };
        reader.readAsDataURL(file);
      }
    };
    input.click();
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: themeConfig.appBackgroundImage ? 'transparent' : themeConfig.backgroundColor }}>
      <header 
        className="border-b border-slate-200 px-6 py-4 flex items-center justify-between sticky top-0 z-10"
        style={{ backgroundColor: themeConfig.navbarColor }}
      >
        <div className="flex items-center space-x-3">
          <Logo size="sm" variant="icon" src={themeConfig.appLogo} />
          <div>
            <h1 className="font-bold text-xl tracking-tight text-slate-800">SpaceAduanas <span style={{ color: themeConfig.primaryColor }}>AI</span></h1>
            <p className="text-xs text-slate-500 font-medium">Revisión Inteligente de Pedimentos</p>
          </div>
        </div>

        <nav className="hidden md:flex items-center space-x-1">
          <button 
            onClick={() => setActiveTab('reviewer')}
            className={`px-4 py-2 text-sm font-medium transition-colors ${themeConfig.buttonRadius} ${activeTab === 'reviewer' ? '' : 'text-slate-600 hover:bg-slate-100'}`}
            style={activeTab === 'reviewer' ? { backgroundColor: `${themeConfig.primaryColor}15`, color: themeConfig.primaryColor } : {}}
          >
            Revisor
          </button>
          <button 
            onClick={() => setActiveTab('history')}
            className={`px-4 py-2 text-sm font-medium transition-colors ${themeConfig.buttonRadius} ${activeTab === 'history' ? '' : 'text-slate-600 hover:bg-slate-100'}`}
            style={activeTab === 'history' ? { backgroundColor: `${themeConfig.primaryColor}15`, color: themeConfig.primaryColor } : {}}
          >
            Historial Global
          </button>
          {user.isSuperUser && (
            <button 
              onClick={() => setActiveTab('admin')}
              className={`px-4 py-2 text-sm font-medium transition-colors ${themeConfig.buttonRadius} ${activeTab === 'admin' ? '' : 'text-slate-600 hover:bg-slate-100'}`}
              style={activeTab === 'admin' ? { backgroundColor: `${themeConfig.primaryColor}15`, color: themeConfig.primaryColor } : {}}
            >
              Panel Admin
            </button>
          )}
        </nav>

        <div className="flex items-center space-x-4">
          <div 
            onClick={handleAvatarClick}
            className="w-10 h-10 rounded-full bg-slate-100 border-2 border-slate-200 overflow-hidden cursor-pointer hover:border-blue-400 transition-all group relative"
            title="Cambiar foto de perfil"
          >
            {user.avatar ? (
              <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-400">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
            )}
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
          </div>
          <div className="text-right hidden sm:block">
            <p className="text-sm font-semibold text-slate-700">{user.email}</p>
            <p className="text-xs text-slate-500 capitalize">{user.isSuperUser ? 'Administrador' : 'Usuario'}</p>
          </div>
          <button 
            onClick={onLogout}
            className="p-2 text-slate-400 hover:text-red-500 transition-colors"
            title="Cerrar Sesión"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        </div>
      </header>
      <main className="flex-1 p-6 max-w-7xl mx-auto w-full">
        {children}
      </main>
    </div>
  );
};

export default Layout;
