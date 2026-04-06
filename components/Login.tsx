
import React, { useState } from 'react';
import { ThemeConfig } from '../types';
import Logo from './Logo';

interface LoginProps {
  onLogin: (credentials: { email: string; pass: string }) => void;
  themeConfig: ThemeConfig;
}

const Login: React.FC<LoginProps> = ({ onLogin, themeConfig }) => {
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLogin({ email, pass });
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ backgroundColor: themeConfig.loginBackgroundImage ? 'transparent' : themeConfig.backgroundColor }}>
      <div className={`w-full max-w-md bg-white ${themeConfig.buttonRadius} shadow-xl overflow-hidden animate-fadeIn`}>
        <div className="p-8 text-center" style={{ backgroundColor: themeConfig.primaryColor }}>
          <div className="inline-flex items-center justify-center mb-4">
            <Logo size="lg" variant="icon" color="white" src={themeConfig.appLogo} />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">SpaceAduanas AI</h1>
          <p className="text-blue-100 text-sm opacity-80 mt-1">Revisión Normativa de Pedimentos</p>
        </div>
        
        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Correo Electrónico</label>
            <input 
              type="email" 
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`w-full px-4 py-3 bg-slate-50 border border-slate-200 ${themeConfig.buttonRadius} outline-none transition-all text-slate-700`}
              style={{ focusRing: themeConfig.primaryColor }}
              placeholder="nombre@spaceaduanas.com"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Contraseña (4 dígitos)</label>
            <input 
              type="password" 
              maxLength={4}
              required
              value={pass}
              onChange={(e) => setPass(e.target.value)}
              className={`w-full px-4 py-3 bg-slate-50 border border-slate-200 ${themeConfig.buttonRadius} outline-none transition-all text-slate-700 tracking-widest text-lg`}
              placeholder="••••"
            />
          </div>
          <button 
            type="submit"
            className={`w-full text-white font-bold py-3 ${themeConfig.buttonRadius} shadow-lg hover:shadow-xl transition-all active:scale-[0.98]`}
            style={{ backgroundColor: themeConfig.primaryColor }}
          >
            Entrar al Portal
          </button>
          
          <div className="text-center">
            <p className="text-xs text-slate-400">
              Uso exclusivo para personal autorizado de SpaceAduanas.
            </p>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Login;
