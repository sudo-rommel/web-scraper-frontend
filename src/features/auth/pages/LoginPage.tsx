import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Lock, User, ShieldCheck, LogIn, AlertTriangle, Eye, Cpu, Shield } from 'lucide-react';
import { useAuth } from '../../../core/auth/AuthContext';

export const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(username, password);
      navigate('/', { replace: true });
    } catch (err: any) {
      setError(err.response?.data?.detail || 'No se pudo autenticar. Verifica el servidor y tus credenciales.');
    } finally {
      setSubmitting(false);
    }
  };

  const quickFill = (u: string, p: string) => {
    setUsername(u);
    setPassword(p);
    setError(null);
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'radial-gradient(circle at top right, rgba(0, 240, 255, 0.08), #050505 55%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '2rem',
    }}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        style={{ width: '100%', maxWidth: '920px', display: 'grid', gridTemplateColumns: '1.1fr 1fr', gap: '2rem' }}
      >
        {/* Formulario Principal */}
        <div className="sharp-panel" style={{ padding: '2.5rem', borderColor: '#262626' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
            <img src="/sw-isologo.webp" alt="Logo" style={{ width: '36px' }} />
            <div>
              <div style={{ fontSize: '1.1rem', fontWeight: 800, letterSpacing: '2px', color: 'var(--accent)' }}>
                CIRION // SCRAPER INTEL
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', letterSpacing: '1px' }}>
                CONTROL DE ACCESO BASADO EN ROLES (RBAC)
              </div>
            </div>
          </div>

          <h1 style={{ fontSize: '1.35rem', marginBottom: '0.4rem', letterSpacing: '1px' }}>INICIAR SESIÓN</h1>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '1.75rem' }}>
            Autenticación validada en tiempo real contra la tabla <code style={{ color: 'var(--accent)' }}>users</code> de PostgreSQL.
          </p>

          {error && (
            <div style={{
              background: 'rgba(255, 51, 51, 0.1)',
              border: '1px solid var(--alert-red)',
              color: '#ff6666',
              padding: '0.75rem 1rem',
              marginBottom: '1.25rem',
              fontSize: '0.82rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem',
            }}>
              <AlertTriangle size={16} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.4rem', letterSpacing: '1px' }}>
                USUARIO O CORREO CORPORATIVO
              </label>
              <div style={{ display: 'flex', alignItems: 'center', background: '#0a0a0a', border: '1px solid var(--border-color)', padding: '0 0.8rem' }}>
                <User size={16} color="var(--accent)" />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin / admin@cirion.com"
                  style={{ width: '100%', background: 'transparent', border: 'none', color: '#fff', padding: '0.8rem', fontFamily: 'monospace', outline: 'none' }}
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.4rem', letterSpacing: '1px' }}>
                CONTRASEÑA
              </label>
              <div style={{ display: 'flex', alignItems: 'center', background: '#0a0a0a', border: '1px solid var(--border-color)', padding: '0 0.8rem' }}>
                <Lock size={16} color="var(--accent)" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  style={{ width: '100%', background: 'transparent', border: 'none', color: '#fff', padding: '0.8rem', fontFamily: 'monospace', outline: 'none' }}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="sharp-btn"
              style={{ justifyContent: 'center', marginTop: '0.5rem', padding: '0.85rem' }}
            >
              <LogIn size={16} />
              {submitting ? 'VALIDANDO EN BASE DE DATOS...' : 'ACCEDER AL SISTEMA'}
            </button>
          </form>
        </div>

        {/* Panel de Roles de Demostración */}
        <div className="sharp-panel" style={{ padding: '2rem', background: '#0a0a0a', borderColor: '#222' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent)', fontWeight: 700, fontSize: '0.85rem', letterSpacing: '1.5px', marginBottom: '1rem' }}>
            <ShieldCheck size={18} /> NIVELES DE ACCESO (DEMO EN VIVO)
          </div>
          <p style={{ fontSize: '0.78rem', color: '#999', marginBottom: '1.25rem', lineHeight: 1.5 }}>
            Haz clic en cualquier perfil para autocompletar las credenciales sembradas en la tabla <code>users</code> y verificar el control de permisos en tiempo real:
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <button
              type="button"
              onClick={() => quickFill('admin', 'Admin123!')}
              style={{
                textAlign: 'left',
                background: 'rgba(0, 240, 255, 0.05)',
                border: '1px solid rgba(0, 240, 255, 0.35)',
                padding: '0.9rem 1rem',
                cursor: 'pointer',
                color: '#fff',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem' }}>
                <span style={{ fontWeight: 700, color: 'var(--accent)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Shield size={15} /> ADMIN (Administrador)
                </span>
                <span style={{ fontFamily: 'monospace', fontSize: '0.72rem', color: '#aaa' }}>admin / Admin123!</span>
              </div>
              <div style={{ fontSize: '0.75rem', color: '#bbb' }}>
                Control total: Gestión de usuarios y roles en tiempo real, horarios de proveedores, scraper manual y alertas.
              </div>
            </button>

            <button
              type="button"
              onClick={() => quickFill('analista', 'Analista123!')}
              style={{
                textAlign: 'left',
                background: 'rgba(255, 183, 77, 0.05)',
                border: '1px solid rgba(255, 183, 77, 0.35)',
                padding: '0.9rem 1rem',
                cursor: 'pointer',
                color: '#fff',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem' }}>
                <span style={{ fontWeight: 700, color: '#ffb74d', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Cpu size={15} /> ANALYST (Analista de Compras)
                </span>
                <span style={{ fontFamily: 'monospace', fontSize: '0.72rem', color: '#aaa' }}>analista / Analista123!</span>
              </div>
              <div style={{ fontSize: '0.75rem', color: '#bbb' }}>
                Operativo: Ejecuta escaneos bajo demanda, gestiona productos y reglas de alerta. Sin acceso a gestión de usuarios ni pausar proveedores.
              </div>
            </button>

            <button
              type="button"
              onClick={() => quickFill('viewer', 'Viewer123!')}
              style={{
                textAlign: 'left',
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid #333',
                padding: '0.9rem 1rem',
                cursor: 'pointer',
                color: '#fff',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem' }}>
                <span style={{ fontWeight: 700, color: '#ccc', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Eye size={15} /> VIEWER (Auditor / Solo Lectura)
                </span>
                <span style={{ fontFamily: 'monospace', fontSize: '0.72rem', color: '#aaa' }}>viewer / Viewer123!</span>
              </div>
              <div style={{ fontSize: '0.75rem', color: '#bbb' }}>
                Solo consulta: Visualiza Dashboard, ofertas, historial de alertas y métricas. No puede modificar datos ni ejecutar scrapers.
              </div>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
