import { useState, useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Lightbulb, Mail, Lock, Eye, EyeOff, ArrowRight, CheckCircle2, Shield } from 'lucide-react';
import { isAuthenticated, login } from '../utils/auth';
import '../styles/Pattern_Login.css';

function LoginPage() {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginMethod, setLoginMethod] = useState('google');

  if (isAuthenticated()) {
    return <Navigate to="/dashboard" replace />;
  }

  useEffect(() => {
    const handleMouseMove = (e) => {
      const root = document.documentElement;
      root.style.setProperty('--glow-x', `${e.clientX}px`);
      root.style.setProperty('--glow-y', `${e.clientY}px`);
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    setTimeout(() => {
      login();
      navigate('/dashboard');
    }, 800);
  };

  const handleEmailLogin = (e) => {
    e.preventDefault();
    if (!email || !password) return;
    setIsLoading(true);
    setTimeout(() => {
      login(email);
      navigate('/dashboard');
    }, 800);
  };

  return (
    <div className="login-page eco-pattern-login">
      {/* Left Side - Info */}
      <div style={{
        flex: 1,
        display: 'none',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '40px',
        color: '#fff',
        background: 'linear-gradient(135deg, #0a1428 0%, #1a2947 100%)',
        position: 'relative',
        overflow: 'hidden',
      }}>

        <div style={{ position: 'relative', zIndex: 2, textAlign: 'center', maxWidth: '500px' }}>
          <div style={{ marginBottom: '32px', display: 'flex', justifyContent: 'center' }}>
            <div style={{
              width: '70px',
              height: '70px',
              borderRadius: '16px',
              background: 'var(--light-yellow)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--base-blue)',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)'
            }}>
              <Lightbulb size={40} strokeWidth={1.5} />
            </div>
          </div>

          <h1 style={{ margin: '0 0 16px', fontSize: '36px', fontWeight: '700', letterSpacing: '-1px' }}>
            PixquiLux
          </h1>
          <p style={{ margin: '0 0 32px', fontSize: '16px', color: 'rgba(255, 255, 255, 0.8)', lineHeight: '1.6', fontWeight: '500' }}>
            Sistema inteligente de monitoreo de alumbrado público con seguridad preventiva
          </p>

          <div style={{ display: 'grid', gap: '20px', marginTop: '40px' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
              <div style={{
                width: '44px',
                height: '44px',
                borderRadius: '10px',
                background: 'rgba(255, 215, 0, 0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}>
                <Lightbulb size={24} style={{ color: 'var(--light-yellow)' }} />
              </div>
              <div style={{ textAlign: 'left' }}>
                <p style={{ margin: '0 0 4px', fontSize: '15px', fontWeight: '600' }}>Monitoreo en Tiempo Real</p>
                <p style={{ margin: 0, fontSize: '13px', color: 'rgba(255, 255, 255, 0.6)' }}>Control completo de luminarias urbanas</p>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
              <div style={{
                width: '44px',
                height: '44px',
                borderRadius: '10px',
                background: 'rgba(255, 215, 0, 0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}>
                <Shield size={24} style={{ color: 'var(--light-yellow)' }} />
              </div>
              <div style={{ textAlign: 'left' }}>
                <p style={{ margin: '0 0 4px', fontSize: '15px', fontWeight: '600' }}>Seguridad Preventiva</p>
                <p style={{ margin: 0, fontSize: '13px', color: 'rgba(255, 255, 255, 0.6)' }}>Detección de anomalías y rutas seguras</p>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
              <div style={{
                width: '44px',
                height: '44px',
                borderRadius: '10px',
                background: 'rgba(255, 215, 0, 0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}>
                <CheckCircle2 size={24} style={{ color: 'var(--light-yellow)' }} />
              </div>
              <div style={{ textAlign: 'left' }}>
                <p style={{ margin: '0 0 4px', fontSize: '15px', fontWeight: '600' }}>Gestión de Mantenimiento</p>
                <p style={{ margin: 0, fontSize: '13px', color: 'rgba(255, 255, 255, 0.6)' }}>Planificación y seguimiento optimizado</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div style={{
        width: '100%',
        maxWidth: '420px',
        background: 'rgba(21, 28, 54, 0.85)',
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
        border: '1px solid var(--line)',
        borderRadius: '16px',
        padding: '40px',
        boxShadow: 'var(--shadow-lg)',
        color: 'var(--text)',
      }}>
        <div style={{ marginBottom: '32px', textAlign: 'center' }}>
          <div style={{ marginBottom: '16px', display: 'flex', justifyContent: 'center' }}>
            <div style={{
              width: '56px',
              height: '56px',
              borderRadius: '12px',
              background: 'var(--light-yellow)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--base-blue)',
            }}>
              <Lightbulb size={32} strokeWidth={1.5} />
            </div>
          </div>
          <h2 style={{ margin: '0 0 8px', fontSize: '28px', fontWeight: '700', color: 'var(--light-yellow)' }}>
            PixquiLux
          </h2>
          <p style={{ margin: 0, fontSize: '14px', color: 'var(--text-muted)' }}>
            Sistema de monitoreo inteligente
          </p>
        </div>

        {/* Tab Buttons */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '12px',
          marginBottom: '28px',
          padding: '4px',
          background: 'rgba(11, 16, 32, 0.6)',
          border: '1px solid var(--line)',
          borderRadius: '10px',
        }}>
          <button
            type="button"
            onClick={() => setLoginMethod('google')}
            style={{
              padding: '10px 16px',
              background: loginMethod === 'google' ? 'var(--surface-2)' : 'transparent',
              border: 'none',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer',
              color: loginMethod === 'google' ? 'var(--text)' : 'var(--text-muted)',
              transition: 'all 200ms ease',
              boxShadow: loginMethod === 'google' ? 'var(--shadow-sm)' : 'none',
            }}
          >
            Google
          </button>
          <button
            type="button"
            onClick={() => setLoginMethod('email')}
            style={{
              padding: '10px 16px',
              background: loginMethod === 'email' ? 'var(--surface-2)' : 'transparent',
              border: 'none',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer',
              color: loginMethod === 'email' ? 'var(--text)' : 'var(--text-muted)',
              transition: 'all 200ms ease',
              boxShadow: loginMethod === 'email' ? 'var(--shadow-sm)' : 'none',
            }}
          >
            Email
          </button>
        </div>

        {/* Google Login */}
        {loginMethod === 'google' && (
          <div>
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isLoading}
              style={{
                width: '100%',
                padding: '14px 16px',
                border: '1px solid var(--line-strong)',
                background: 'var(--surface-2)',
                color: 'var(--text)',
                borderRadius: '10px',
                fontSize: '15px',
                fontWeight: '600',
                cursor: isLoading ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '12px',
                transition: 'all 200ms ease',
                opacity: isLoading ? 0.7 : 1,
                boxShadow: 'var(--shadow-sm)',
              }}
              onMouseEnter={(e) => !isLoading && (e.currentTarget.style.boxShadow = 'var(--shadow-md)')}
              onMouseLeave={(e) => !isLoading && (e.currentTarget.style.boxShadow = 'var(--shadow-sm)')}
            >
              {isLoading ? (
                <>
                  <div style={{
                    width: '18px',
                    height: '18px',
                    border: '2px solid var(--line)',
                    borderTopColor: 'var(--base-blue)',
                    borderRadius: '50%',
                    animation: 'spin 0.6s linear infinite'
                  }} />
                  Conectando...
                </>
              ) : (
                <>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                  </svg>
                  Continuar con Google
                </>
              )}
            </button>
          </div>
        )}

        {/* Email Login */}
        {loginMethod === 'email' && (
          <form onSubmit={handleEmailLogin}>
            <div style={{ marginBottom: '16px' }}>
              <label style={{
                display: 'block',
                fontSize: '13px',
                fontWeight: '600',
                marginBottom: '8px',
                color: 'var(--text-muted)'
              }}>
                Correo electrónico
              </label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <Mail size={18} style={{
                  position: 'absolute',
                  left: '12px',
                  color: 'var(--neutral-gray)',
                  pointerEvents: 'none'
                }} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@ejemplo.com"
                  style={{
                    width: '100%',
                    padding: '12px 12px 12px 40px',
                    border: '1px solid var(--line-strong)',
                    borderRadius: '10px',
                    fontSize: '14px',
                    background: 'rgba(11, 16, 32, 0.6)',
                    color: 'var(--text)',
                    transition: 'all 200ms ease',
                    outline: 'none',
                  }}
                  onFocus={(e) => e.currentTarget.style.borderColor = 'var(--light-yellow)'}
                  onBlur={(e) => e.currentTarget.style.borderColor = 'var(--line-strong)'}
                />
              </div>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label style={{
                display: 'block',
                fontSize: '13px',
                fontWeight: '600',
                marginBottom: '8px',
                color: 'var(--text-muted)'
              }}>
                Contraseña
              </label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <Lock size={18} style={{
                  position: 'absolute',
                  left: '12px',
                  color: 'var(--neutral-gray)',
                  pointerEvents: 'none'
                }} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  style={{
                    width: '100%',
                    padding: '12px 40px 12px 40px',
                    border: '1px solid var(--line-strong)',
                    borderRadius: '10px',
                    fontSize: '14px',
                    background: 'rgba(11, 16, 32, 0.6)',
                    color: 'var(--text)',
                    transition: 'all 200ms ease',
                    outline: 'none',
                  }}
                  onFocus={(e) => e.currentTarget.style.borderColor = 'var(--light-yellow)'}
                  onBlur={(e) => e.currentTarget.style.borderColor = 'var(--line-strong)'}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute',
                    right: '12px',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: '4px',
                    display: 'flex',
                    alignItems: 'center',
                    color: 'var(--neutral-gray)'
                  }}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading || !email || !password}
              style={{
                width: '100%',
                padding: '12px 16px',
                background: !email || !password ? 'rgba(148, 163, 184, 0.25)' : 'var(--light-yellow)',
                color: !email || !password ? 'var(--text-muted)' : '#0a1428',
                border: 'none',
                borderRadius: '10px',
                fontSize: '15px',
                fontWeight: '700',
                cursor: (!email || !password) ? 'not-allowed' : isLoading ? 'wait' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px',
                transition: 'all 200ms ease',
                opacity: (!email || !password) ? 0.7 : 1,
                boxShadow: 'var(--shadow-sm)',
              }}
              onMouseEnter={(e) => !isLoading && email && password && (e.currentTarget.style.boxShadow = 'var(--shadow-md)')}
              onMouseLeave={(e) => !isLoading && email && password && (e.currentTarget.style.boxShadow = 'var(--shadow-sm)')}
            >
              {isLoading ? (
                <>
                  <div style={{
                    width: '16px',
                    height: '16px',
                    border: '2px solid rgba(255, 255, 255, 0.3)',
                    borderTopColor: '#fff',
                    borderRadius: '50%',
                    animation: 'spin 0.6s linear infinite'
                  }} />
                  Conectando...
                </>
              ) : (
                <>
                  Iniciar sesión
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>
        )}

        <p style={{
          textAlign: 'center',
          margin: '24px 0 0',
          fontSize: '13px',
          color: 'var(--text-muted)'
        }}>
          ¿No tienes cuenta?{' '}
          <a href="#" style={{
            color: 'var(--light-yellow)',
            textDecoration: 'none',
            fontWeight: '600'
          }}>
            Registrate aquí
          </a>
        </p>
      </div>

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

export default LoginPage;
